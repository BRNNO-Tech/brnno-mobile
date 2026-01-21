# Project Structure - Two Apps, One Backend

## Overview

You now have two separate apps sharing one backend:

```
d:\
├── brnno-mobile/          # Customer App
│   ├── app/               # Customer screens (booking, profile, etc.)
│   ├── components/        # Customer components
│   ├── configs/           # Firebase config
│   ├── contexts/          # Auth context
│   └── functions/        # ⭐ SHARED BACKEND
│       ├── index.js       # Cloud Functions
│       └── services/      # Job assignment service
│
└── brnno-detailer/        # Detailer App (NEW)
    ├── app/               # Detailer screens (dashboard, jobs, etc.)
    ├── components/        # Detailer components
    ├── configs/           # Firebase config (same project)
    └── contexts/           # Auth context
```

## What's Been Done

### ✅ Customer App (`brnno-mobile`)
- Cleaned up - removed all detailer screens
- Kept customer booking flow
- Kept profile, login, signup
- Backend functions remain here (shared)

### ✅ Detailer App (`brnno-detailer`)
- Created new app structure
- Set up Firebase config
- Created Auth context
- Created login screen
- Basic app layout

### ⚠️ Still Needed for Detailer App
- Dashboard screen (with job notifications)
- Job notification component
- Settings screen
- Job details screen
- Sign up screen

## Backend (Shared)

The `functions/` directory in `brnno-mobile` contains:
- `createBookingV2` - Creates bookings (customer app)
- `acceptJob` - Accepts jobs (detailer app)
- `declineJob` - Declines jobs (detailer app)
- `jobAssignmentService` - Job matching logic
- `notificationService` - Push notifications

Both apps use the same Firebase project and these functions.

## Next Steps

1. Complete detailer app screens
2. Install dependencies: `cd brnno-detailer && npm install`
3. Copy `.env` file from customer app
4. Test both apps separately
