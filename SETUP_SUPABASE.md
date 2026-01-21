# Supabase Setup Checklist

Use this checklist to verify Supabase is properly configured for both apps.

## ✅ Prerequisites

- [ ] Supabase project created at [supabase.com](https://supabase.com)
- [ ] Project URL and anon key obtained from Settings → API

## 📱 Customer App Setup

### 1. Environment Variables

Create or update `.env` file in `customer-app/` directory:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=your-stripe-key
```

### 2. Verify Configuration

1. Start the app: `cd customer-app && npm start`
2. Check console logs for:
   - ✅ `Supabase initialized successfully`
   - ❌ If you see errors, check environment variables

### 3. Test Connection

You can add this to any screen temporarily to test:

```typescript
import { checkSupabaseConnection } from '../utils/checkSupabase';

// In a useEffect or button press
await checkSupabaseConnection();
```

## 🔧 Detailer App Setup

### 1. Environment Variables

Create or update `.env` file in `detailer-app/` directory:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
```

### 2. Verify Configuration

1. Start the app: `cd detailer-app && npm start`
2. Check console logs for:
   - ✅ `Supabase initialized successfully`
   - ❌ If you see errors, check environment variables

## 🗄️ Database Setup

### 1. Run Schema

1. Go to Supabase Dashboard → SQL Editor
2. Copy contents of `shared/supabase/schema.sql`
3. Run the SQL script
4. Verify tables are created:
   - `users`
   - `detailers`
   - `bookings`

### 2. Verify RLS Policies

In Supabase Dashboard → Authentication → Policies, verify:
- Users can read/update their own profile
- Bookings have proper access rules
- Detailers can read their own data

## 🔌 Backend API Setup

### 1. Environment Variables

Create `.env` file in `shared/backend/`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
STRIPE_SECRET_KEY=your-stripe-secret-key
PORT=3000
```

**Important:** Use the **service role key** (not anon key) for the backend!

### 2. Start Backend

```bash
cd shared/backend
npm install
npm start
```

You should see: `Server running on port 3000`

## ✅ Verification Steps

### Test Customer App

1. **Sign Up**: Create a new account
2. **Sign In**: Login with credentials
3. **Create Booking**: Go through booking flow
4. **View Profile**: Check if profile loads
5. **View Bookings**: Check if bookings list loads

### Test Detailer App

1. **Sign In**: Login as detailer
2. **Go Online**: Toggle online status
3. **Accept Job**: Test job acceptance (if jobs available)

### Test Backend API

```bash
# Test payment intent creation
curl -X POST http://localhost:3000/api/payment-intent \
  -H "Content-Type: application/json" \
  -d '{"amount": 100, "customerEmail": "test@example.com", "service": "test", "date": "2024-01-01", "address": "test"}'
```

## 🐛 Troubleshooting

### "Supabase not initialized" Error

- Check `.env` file exists in app directory
- Verify variable names are correct (EXPO_PUBLIC_ prefix required)
- Restart Metro bundler: `npx expo start --clear`

### "Missing environment variables" Error

- Ensure both `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set
- Check for typos in variable names
- Restart the app

### Database Connection Errors

- Verify schema.sql was run successfully
- Check RLS policies are enabled
- Verify table names match (snake_case in Supabase)

### Backend API Errors

- Verify service role key (not anon key) is used
- Check backend is running on correct port
- Verify `EXPO_PUBLIC_API_BASE_URL` matches backend URL

## 📝 Notes

- Both apps use the **same Supabase project** (shared database)
- Use **anon key** in mobile apps
- Use **service role key** in backend API only
- Environment variables must start with `EXPO_PUBLIC_` for Expo apps

## 🚀 Next Steps

Once everything is verified:
1. Test end-to-end booking flow
2. Test detailer job acceptance
3. Deploy backend API to production
4. Update `EXPO_PUBLIC_API_BASE_URL` to production URL
