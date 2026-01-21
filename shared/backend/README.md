# Backend API for BRNNO Platform

This backend replaces Firebase Cloud Functions with a Node.js/Express API that integrates with Supabase.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set environment variables in `.env`:
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
STRIPE_SECRET_KEY=your_stripe_secret_key
PORT=3000
```

3. Run the server:
```bash
npm start
```

## API Endpoints

### Payment Intent
- `POST /api/payment-intent` - Create a Stripe payment intent
  - Body: `{ amount, customerEmail, service, date, address }`
  - Returns: `{ clientSecret, paymentIntentId }`

### Bookings
- `POST /api/bookings` - Create a new booking
  - Body: `{ paymentIntentId, customerName, customerEmail, customerPhone, vehicle, service, servicePrice, date, time, address, location }`
  - Returns: `{ bookingId, success }`

### Jobs (for detailers)
- `POST /api/jobs/:jobId/accept` - Accept a job
  - Requires authentication
  - Returns: `{ success }`

- `POST /api/jobs/:jobId/decline` - Decline a job
  - Requires authentication
  - Returns: `{ success }`

### Detailers
- `PUT /api/detailers/status` - Update online status and location
  - Body: `{ isOnline, location }`
  - Requires authentication
  - Returns: `{ success }`

## Authentication

All endpoints (except public booking creation) require a Bearer token in the Authorization header:
```
Authorization: Bearer <supabase_access_token>
```

The token is validated using Supabase's JWT verification.
