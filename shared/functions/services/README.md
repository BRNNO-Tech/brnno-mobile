# Job Assignment Service

This service implements an "Uber-style" job assignment system for matching detailers with customer bookings.

## Overview

When a customer creates a booking, the system:
1. Finds available detailers within a 20-mile radius
2. Sorts them by priority (distance, acceptance rate, rating)
3. Sends job request to the highest priority detailer
4. If declined or timeout (5 minutes), moves to next detailer
5. Continues until a detailer accepts or all detailers are exhausted

## Files

- `jobAssignmentService.js` - Main service handling job assignment logic
- `notificationService.js` - Handles push notifications via Firebase Cloud Messaging

## Setup

### 1. Firestore Collections

You'll need these collections:

#### `bookings`
```javascript
{
  customerId: string,
  customerName: string,
  customerEmail: string,
  customerPhone: string,
  vehicle: { year, make, model, color },
  service: string,
  servicePrice: number,
  scheduledDate: string,
  scheduledTime: string,
  address: string,
  location: { lat: number, lng: number }, // IMPORTANT: Required for distance calculation
  paymentIntentId: string,
  status: 'pending' | 'assigned' | 'accepted' | 'in_progress' | 'completed' | 'cancelled',
  detailerId: string | null,
  assignmentAttempts: [
    {
      detailerId: string,
      sentAt: Timestamp,
      status: 'pending' | 'accepted' | 'declined' | 'timeout',
      respondedAt: Timestamp
    }
  ],
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

#### `detailers`
```javascript
{
  name: string,
  email: string,
  isOnline: boolean,
  location: { lat: number, lng: number }, // Current location
  rating: number, // 0-5
  acceptanceRate: number, // 0-100
  currentJobCount: number,
  stats: {
    totalOffers: number,
    totalAccepted: number,
    totalDeclined: number,
    totalTimeout: number
  },
  updatedAt: Timestamp
}
```

#### `users`
```javascript
{
  fcmToken: string, // Firebase Cloud Messaging token for push notifications
  // ... other user data
}
```

### 2. Geocoding Addresses

**IMPORTANT**: The service requires `location: { lat, lng }` for both bookings and detailers.

You need to geocode addresses when:
- Creating a booking (pass `location` in `createBookingV2`)
- Updating detailer location (when they go online)

You can use:
- Google Maps Geocoding API
- Mapbox Geocoding API
- Or store lat/lng from your mobile app's location picker

### 3. Push Notifications Setup

1. Enable Firebase Cloud Messaging in your Firebase console
2. Users need to register their FCM tokens:
   ```javascript
   // In your mobile app
   import * as Notifications from 'expo-notifications';
   import { getMessaging, getToken } from 'firebase/messaging';
   
   const token = await getToken(messaging);
   await updateDoc(doc(db, 'users', userId), { fcmToken: token });
   ```

## Usage

### Creating a Booking (Automatic Assignment)

When you call `createBookingV2`, job assignment is automatically triggered:

```javascript
const result = await createBooking({
  // ... booking data
  location: { lat: 40.3456, lng: -111.9876 }, // REQUIRED
});
```

### Detailer Accepts Job

```javascript
import { httpsCallable } from 'firebase/functions';

const acceptJob = httpsCallable(functions, 'acceptJob');
await acceptJob({ jobId: 'BOOKING_ID' });
```

### Detailer Declines Job

```javascript
const declineJob = httpsCallable(functions, 'declineJob');
await declineJob({ jobId: 'BOOKING_ID' });
```

## Priority Algorithm

Detailers are sorted by weighted score:
- **50%** - Distance (closer = better)
- **30%** - Acceptance rate (higher = better)
- **20%** - Rating (higher = better)

## Response Window

Detailers have **5 minutes** to respond. If no response:
- Job is marked as "timeout"
- Automatically moves to next detailer
- Detailer's timeout count is incremented

## Tracking

The service automatically tracks:
- Assignment attempts (who was offered, when, response)
- Detailer stats (acceptance rate, total offers, etc.)
- Job status updates

## Error Handling

- If no detailers available: Job status set to `pending` with `noDetailersAvailable: true`
- If all detailers decline: Job status set to `pending` with `allDetailersDeclined: true`
- Notification failures: Logged but don't block assignment process

## Next Steps

1. **Geocoding**: Implement address geocoding in your booking flow
2. **Detailer App**: Update detailer dashboard to call `acceptJob`/`declineJob`
3. **Real-time Updates**: Use Firestore listeners to update UI when job status changes
4. **Retry Logic**: Add logic to retry assignment after expanding search radius
5. **Customer Notifications**: Notify customer when detailer is assigned
