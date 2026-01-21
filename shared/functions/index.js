const { onCall } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");
// TEMPORARY: Commented out for sanity check
// const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

// Stripe secret key from environment variable
// Set STRIPE_SECRET_KEY in your .env file or Firebase Functions config
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';

// Initialize Firebase Admin with explicit project BEFORE requiring services
// Check if already initialized (e.g., in emulator or if called multiple times)
try {
  admin.app();
} catch (e) {
  // App doesn't exist, initialize it
  admin.initializeApp({
    projectId: 'brnno-1b216'
  });
}

// Now require services after admin is initialized
const jobAssignmentService = require("./services/jobAssignmentService");

// Set global options for Gen 2 functions
setGlobalOptions({
  maxInstances: 10,
  region: "us-central1",
});

// Create payment intent - PUBLIC ACCESS
exports.createPaymentIntentV2 = onCall(
  {
    // TEMPORARY: Commented out for sanity check
    // secrets: [stripeSecretKey],
    invoker: "public", // THIS IS KEY - allows unauthenticated calls
  },
  async (request) => {
    if (!STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY environment variable is not set");
    }
    const stripe = require("stripe")(STRIPE_SECRET_KEY);
    const { data, auth } = request;
    const { amount, customerEmail, service, date, address } = data;

    try {
      logger.info("Creating payment intent", { amount, customerEmail });

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        receipt_email: customerEmail,
        metadata: {
          service,
          date,
          address,
          customerId: auth && auth.uid ? auth.uid : "guest",
        },
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error) {
      logger.error("Payment intent creation failed", error);
      throw new Error(error.message);
    }
  }
);

// Save booking - PUBLIC ACCESS
exports.createBookingV2 = onCall(
  {
    invoker: "public", // THIS IS KEY
  },
  async (request) => {
    const { data, auth } = request;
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
      location, // { lat, lng } - should be passed from client
    } = data;

    try {
      logger.info("Creating booking", { paymentIntentId, customerEmail });
      logger.info("Booking data received:", JSON.stringify(data, null, 2));

      // Log what we're about to write
      const bookingData = {
        customerId: auth && auth.uid ? auth.uid : null,
        customerName,
        customerEmail,
        customerPhone,
        vehicle,
        service,
        servicePrice,
        scheduledDate: date,
        scheduledTime: time,
        address,
        location: location || null, // Store lat/lng if provided
        paymentIntentId,
        status: "pending",
        detailerId: null,
        assignmentAttempts: [],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      logger.info("Booking data to write:", JSON.stringify(bookingData, null, 2));

      const bookingRef = await admin
        .firestore()
        .collection("bookings")
        .add(bookingData);

      logger.info("Booking created successfully", { bookingId: bookingRef.id });

      // Trigger job assignment to detailers
      try {
        await jobAssignmentService.assignJobToDetailer(bookingRef.id);
        logger.info("Job assignment triggered for booking", { bookingId: bookingRef.id });
      } catch (assignmentError) {
        // Log error but don't fail the booking creation
        logger.error("Job assignment failed (non-critical):", assignmentError);
      }

      return {
        bookingId: bookingRef.id,
        success: true,
      };
    } catch (error) {
      logger.error("Booking creation failed", {
        error: error.message,
        code: error.code,
        stack: error.stack,
        data: JSON.stringify(data, null, 2)
      });
      throw new Error(`Booking creation failed: ${error.message}`);
    }
  }
);

// Accept job - called by detailer app
// Note: No invoker: "public" needed since we require authentication
exports.acceptJob = onCall(
  async (request) => {
    const { data, auth } = request;
    const { jobId } = data;

    if (!auth || !auth.uid) {
      throw new Error("Authentication required");
    }

    const detailerId = auth.uid;

    try {
      logger.info("Detailer accepting job", { jobId, detailerId });
      await jobAssignmentService.handleJobAcceptance(jobId, detailerId);
      return { success: true };
    } catch (error) {
      logger.error("Error accepting job:", error);
      throw new Error(`Failed to accept job: ${error.message}`);
    }
  }
);

// Decline job - called by detailer app
// Note: No invoker: "public" needed since we require authentication
exports.declineJob = onCall(
  async (request) => {
    const { data, auth } = request;
    const { jobId } = data;

    if (!auth || !auth.uid) {
      throw new Error("Authentication required");
    }

    const detailerId = auth.uid;

    try {
      logger.info("Detailer declining job", { jobId, detailerId });
      await jobAssignmentService.handleJobDecline(jobId, detailerId);
      return { success: true };
    } catch (error) {
      logger.error("Error declining job:", error);
      throw new Error(`Failed to decline job: ${error.message}`);
    }
  }
);