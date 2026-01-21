# BRNNO Platform

Monorepo structure for BRNNO mobile apps.

## Structure

```
brnno-platform/
├── customer-app/          # BRNNO (customer app)
│   ├── app.json
│   ├── package.json
│   └── src/
│       ├── app/           # Expo Router screens
│       ├── components/
│       ├── configs/
│       └── contexts/
│
├── detailer-app/          # BRNNO Pro (detailer app)
│   ├── app.json
│   ├── package.json
│   └── src/
│       ├── app/           # Expo Router screens
│       ├── components/
│       ├── configs/
│       └── contexts/
│
└── shared/                # Shared code
    ├── functions/         # Firebase Cloud Functions (shared backend)
    ├── types/             # TypeScript types
    ├── services/          # Shared services
    └── utils/            # Utility functions
```

## Setup

### 1. Customer App
```bash
cd customer-app
npm install
npm start
```

### 2. Detailer App
```bash
cd detailer-app
npm install
npm start
```

### 3. Deploy Functions
```bash
cd shared/functions
npm install
firebase deploy --only functions
```

## Shared Backend

The `shared/functions/` directory contains Firebase Cloud Functions used by both apps:
- `createBookingV2` - Customer app
- `acceptJob` - Detailer app
- `declineJob` - Detailer app
- `jobAssignmentService` - Job matching
- `notificationService` - Push notifications
