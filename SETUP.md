# Setup Instructions

## Manual Migration Steps

### Step 1: Copy Customer App
```powershell
# From d:\brnno-platform
Copy-Item -Path "..\brnno-mobile\*" -Destination "customer-app\" -Recurse -Exclude "node_modules", ".expo", ".git", "functions"
```

### Step 2: Copy Detailer App  
```powershell
# From d:\brnno-platform
Copy-Item -Path "..\brnno-detailer\*" -Destination "detailer-app\" -Recurse -Exclude "node_modules", ".expo", ".git"
```

### Step 3: Move Functions to Shared
```powershell
# From d:\brnno-platform
Copy-Item -Path "..\brnno-mobile\functions\*" -Destination "shared\functions\" -Recurse
Copy-Item -Path "..\brnno-mobile\firestore.rules" -Destination "shared\"
Copy-Item -Path "..\brnno-mobile\firestore.indexes.json" -Destination "shared\"
```

### Step 4: Update Customer App
Remove `functions/` directory from customer-app (it's now in shared)

### Step 5: Update Firebase Config
The `shared/functions/` directory has its own `firebase.json` pointing to the shared location.

### Step 6: Install Dependencies
```bash
# Customer app
cd customer-app
npm install

# Detailer app  
cd ../detailer-app
npm install

# Functions
cd ../shared/functions
npm install
```

### Step 7: Deploy Functions
```bash
cd shared/functions
firebase deploy --only functions
```

## Structure After Migration

```
brnno-platform/
├── customer-app/
│   ├── app/              # Customer screens
│   ├── components/       # Customer components
│   ├── configs/          # Firebase config
│   ├── contexts/         # Auth context
│   ├── package.json
│   └── app.json
│
├── detailer-app/
│   ├── app/              # Detailer screens
│   ├── components/       # Detailer components
│   ├── configs/          # Firebase config
│   ├── contexts/         # Auth context
│   ├── package.json
│   └── app.json
│
└── shared/
    ├── functions/         # Cloud Functions (backend)
    │   ├── index.js
    │   ├── services/
    │   └── package.json
    ├── types/            # Shared TypeScript types
    ├── services/         # Shared services
    ├── utils/            # Utility functions
    ├── firebase.json
    ├── .firebaserc
    ├── firestore.rules
    └── firestore.indexes.json
```

## Quick Start (After Migration)

1. **Run Customer App:**
   ```bash
   cd customer-app
   npm start
   ```

2. **Run Detailer App (in another terminal):**
   ```bash
   cd detailer-app
   npm start
   ```

3. **Deploy Backend:**
   ```bash
   cd shared/functions
   firebase deploy --only functions
   ```
