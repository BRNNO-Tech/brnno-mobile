# Firebase to Supabase Migration Guide

This document outlines the complete migration from Firebase to Supabase for the BRNNO platform.

## Overview

The migration replaces:
- **Firebase Auth** → **Supabase Auth**
- **Firestore** → **Supabase PostgreSQL**
- **Firebase Cloud Functions** → **Node.js/Express Backend API**

## Setup Instructions

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your project URL and anon key from Settings → API

### 2. Set Up Database Schema

1. Go to SQL Editor in your Supabase dashboard
2. Run the SQL script from `shared/supabase/schema.sql`
3. This creates:
   - `users` table
   - `detailers` table
   - `bookings` table
   - Row Level Security (RLS) policies
   - Indexes for performance

### 3. Environment Variables

Update your `.env` files in both `customer-app` and `detailer-app`:

```env
# Remove Firebase variables
# EXPO_PUBLIC_FIREBASE_API_KEY=...
# EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
# etc.

# Add Supabase variables
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Backend API (for both apps)
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
# Or your deployed backend URL
```

### 4. Install Dependencies

In both `customer-app` and `detailer-app`:

```bash
npm install
```

This will install:
- `@supabase/supabase-js`
- `react-native-url-polyfill`

### 5. Set Up Backend API

1. Navigate to `shared/backend`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` file:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   STRIPE_SECRET_KEY=your-stripe-secret-key
   PORT=3000
   ```
4. Start the server:
   ```bash
   npm start
   ```

## Key Changes

### Authentication

**Before (Firebase):**
```typescript
import { signInWithEmailAndPassword } from 'firebase/auth';
await signInWithEmailAndPassword(auth, email, password);
```

**After (Supabase):**
```typescript
import supabase from '../configs/supabase';
await supabase.auth.signInWithPassword({ email, password });
```

### Database Queries

**Before (Firestore):**
```typescript
import { collection, query, where, getDocs } from 'firebase/firestore';
const q = query(collection(db, 'bookings'), where('customerId', '==', userId));
const snapshot = await getDocs(q);
```

**After (Supabase):**
```typescript
import supabase from '../configs/supabase';
const { data } = await supabase
  .from('bookings')
  .select('*')
  .eq('customer_id', userId);
```

### Real-time Subscriptions

**Before (Firestore):**
```typescript
const unsubscribe = onSnapshot(doc(db, 'bookings', id), (snapshot) => {
  // handle update
});
```

**After (Supabase):**
```typescript
const channel = supabase
  .channel('booking-updates')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'bookings',
    filter: `id=eq.${id}`,
  }, (payload) => {
    // handle update
  })
  .subscribe();
```

### Cloud Functions → Backend API

**Before (Firebase Functions):**
```typescript
import { httpsCallable } from 'firebase/functions';
const createBooking = httpsCallable(functions, 'createBookingV2');
const result = await createBooking(data);
```

**After (Backend API):**
```typescript
import { api } from '../services/api';
const result = await api.createBooking(data);
```

## Database Schema Mapping

| Firestore Collection | Supabase Table | Notes |
|----------------------|----------------|-------|
| `users/{userId}` | `users` | Extends auth.users |
| `detailers/{detailerId}` | `detailers` | Extends auth.users |
| `bookings/{bookingId}` | `bookings` | Main booking data |

### Field Name Changes

Firestore uses camelCase, Supabase uses snake_case:
- `customerId` → `customer_id`
- `customerEmail` → `customer_email`
- `scheduledDate` → `scheduled_date`
- `createdAt` → `created_at`
- etc.

## Security

Row Level Security (RLS) policies replace Firestore security rules:

- Users can only read/update their own profile
- Users can read their own bookings
- Detailers can read bookings assigned to them
- Public booking creation is allowed (for guest bookings)

## Testing

1. Test authentication (sign up, sign in, sign out)
2. Test booking creation
3. Test real-time updates (detailer acceptance)
4. Test profile updates
5. Test booking queries

## Deployment

### Backend API

Deploy the backend API to:
- Vercel
- Railway
- Heroku
- AWS Lambda
- Or any Node.js hosting

Update `EXPO_PUBLIC_API_BASE_URL` in your apps to point to the deployed URL.

### Mobile Apps

No changes needed - just ensure environment variables are set correctly.

## Rollback Plan

If you need to rollback:
1. Keep Firebase config files (they're still in the repo)
2. Revert package.json changes
3. Restore original Firebase imports

## Support

For issues:
1. Check Supabase dashboard logs
2. Check backend API logs
3. Verify environment variables
4. Check RLS policies in Supabase

## Next Steps

1. ✅ Database schema created
2. ✅ Authentication migrated
3. ✅ Database queries migrated
4. ✅ Backend API created
5. ⏳ Deploy backend API
6. ⏳ Test end-to-end
7. ⏳ Remove Firebase files (optional)
