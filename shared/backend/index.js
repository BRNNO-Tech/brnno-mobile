require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Middleware
app.use(cors());
app.use(express.json());

// Auth middleware
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Create payment intent
app.post('/api/payment-intent', async (req, res) => {
  try {
    const { amount, customerEmail, service, date, address } = req.body;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: 'usd',
      receipt_email: customerEmail,
      metadata: {
        service,
        date,
        address,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    console.error('Payment intent creation failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create booking
app.post('/api/bookings', async (req, res) => {
  try {
    const {
      paymentIntentId,
      customerName,
      customerEmail,
      customerPhone,
      vehicle,
      service,
      servicePrice,
      date,
      time,
      address,
      location,
    } = req.body;

    // Get user ID if authenticated
    let customerId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) {
        customerId = user.id;
      }
    }

    // Convert location to PostGIS point format if provided
    let locationPoint = null;
    if (location && location.lat && location.lng) {
      locationPoint = `(${location.lng},${location.lat})`; // PostGIS uses (lng, lat)
    }

    const { data: booking, error } = await supabase
      .from('bookings')
      .insert({
        customer_id: customerId,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        vehicle: vehicle,
        service: service,
        service_price: servicePrice,
        scheduled_date: date,
        scheduled_time: time,
        address: address,
        location: locationPoint,
        payment_intent_id: paymentIntentId,
        status: 'pending',
        assignment_attempts: [],
      })
      .select()
      .single();

    if (error) {
      console.error('Booking creation failed:', error);
      return res.status(500).json({ error: error.message });
    }

    // TODO: Trigger job assignment to detailers
    // This would be done via a database trigger or a separate service

    res.json({
      bookingId: booking.id,
      success: true,
    });
  } catch (error) {
    console.error('Booking creation failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Accept job
app.post('/api/jobs/:jobId/accept', authenticate, async (req, res) => {
  try {
    const { jobId } = req.params;
    const detailerId = req.user.id;

    // Update booking status
    const { error } = await supabase
      .from('bookings')
      .update({
        status: 'accepted',
        detailer_id: detailerId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .eq('assigned_detailer_id', detailerId);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // TODO: Notify customer
    // TODO: Update detailer stats

    res.json({ success: true });
  } catch (error) {
    console.error('Job acceptance failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Decline job
app.post('/api/jobs/:jobId/decline', authenticate, async (req, res) => {
  try {
    const { jobId } = req.params;
    const detailerId = req.user.id;

    // Update assignment attempt
    const { data: booking } = await supabase
      .from('bookings')
      .select('assignment_attempts')
      .eq('id', jobId)
      .single();

    if (booking) {
      const attempts = booking.assignment_attempts || [];
      const updatedAttempts = attempts.map(attempt => {
        if (attempt.detailer_id === detailerId) {
          return { ...attempt, status: 'declined', responded_at: new Date().toISOString() };
        }
        return attempt;
      });

      await supabase
        .from('bookings')
        .update({
          assignment_attempts: updatedAttempts,
          assigned_detailer_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);
    }

    // TODO: Pass to next detailer in queue
    // TODO: Update detailer stats

    res.json({ success: true });
  } catch (error) {
    console.error('Job decline failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update detailer status
app.put('/api/detailers/status', authenticate, async (req, res) => {
  try {
    const { isOnline, location } = req.body;
    const detailerId = req.user.id;

    let locationPoint = null;
    if (location && location.lat && location.lng) {
      locationPoint = `(${location.lng},${location.lat})`;
    }

    const { error } = await supabase
      .from('detailers')
      .upsert({
        id: detailerId,
        is_online: isOnline,
        location: locationPoint,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'id',
      });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Status update failed:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
