# Quick Start - Supabase Setup

## 🚀 Fast Setup (5 minutes)

### 1. Install Dependencies

```bash
# Customer app
cd customer-app
npm install

# Detailer app  
cd ../detailer-app
npm install

# Backend API
cd ../shared/backend
npm install
```

### 2. Set Environment Variables

**Customer App** (`customer-app/.env`):
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_key
```

**Detailer App** (`detailer-app/.env`):
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
```

**Backend** (`shared/backend/.env`):
```env
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
STRIPE_SECRET_KEY=your_stripe_secret_key
PORT=3000
```

### 3. Set Up Database

1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste `shared/supabase/schema.sql`
3. Click "Run"

### 4. Start Everything

**Terminal 1 - Backend:**
```bash
cd shared/backend
npm start
```

**Terminal 2 - Customer App:**
```bash
cd customer-app
npm start
```

**Terminal 3 - Detailer App:**
```bash
cd detailer-app
npm start
```

## ✅ Verification

When you start each app, you should see in the console:
- ✅ `Supabase initialized successfully`

If you see errors, check:
1. Environment variables are set correctly
2. `.env` files are in the right directories
3. Restart Metro bundler: `npx expo start --clear`

## 📝 Notes

- Both apps share the same Supabase project
- Use **anon key** in mobile apps
- Use **service role key** in backend only
- All Expo env vars must start with `EXPO_PUBLIC_`

For detailed setup, see `SETUP_SUPABASE.md`
