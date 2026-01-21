# Migration Guide

## Steps to Restructure

1. **Copy customer app:**
   - Copy all files from `d:\brnno-mobile\` to `d:\brnno-platform\customer-app\`
   - Remove detailer-related files if any remain

2. **Copy detailer app:**
   - Copy all files from `d:\brnno-detailer\` to `d:\brnno-platform\detailer-app\`

3. **Move shared code:**
   - Move `functions/` from customer-app to `shared/functions/`
   - Create `shared/types/` for shared TypeScript types
   - Create `shared/services/` for shared services
   - Create `shared/utils/` for utility functions

4. **Update paths:**
   - Update Firebase config paths if needed
   - Update import paths in both apps
   - Update firebase.json to point to shared/functions

## After Migration

- Both apps will reference `shared/functions/` for backend
- Shared types can be imported from `shared/types/`
- Shared utilities from `shared/utils/`
