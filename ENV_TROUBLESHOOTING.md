# Environment Variables Troubleshooting

If you're seeing "anon key missing" errors even though it's in your `.env` file, try these solutions:

## ✅ Quick Fixes

### 1. Check `.env` File Location
The `.env` file must be in the **root of each app directory**:
- `customer-app/.env` (not in parent directory)
- `detailer-app/.env` (not in parent directory)

### 2. Check File Format
Make sure your `.env` file has:
- No spaces around the `=` sign
- No quotes around values (unless the value itself contains spaces)
- Each variable on its own line

**✅ Correct:**
```env
EXPO_PUBLIC_SUPABASE_URL=https://abc123.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**❌ Wrong:**
```env
EXPO_PUBLIC_SUPABASE_URL = https://abc123.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 3. Restart Metro Bundler
**This is critical!** After adding/changing `.env` files:

```bash
# Stop Metro (Ctrl+C)
# Then restart with cache clear:
npx expo start --clear
```

### 4. Check Variable Names
Must start with `EXPO_PUBLIC_`:
- ✅ `EXPO_PUBLIC_SUPABASE_URL`
- ✅ `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- ❌ `SUPABASE_URL` (missing EXPO_PUBLIC_)
- ❌ `EXPO_SUPABASE_URL` (missing PUBLIC)

### 5. Verify in Console
When you start the app, check the console for:
```
🔍 Environment Variable Check:
EXPO_PUBLIC_SUPABASE_URL: https://abc123.supabase...
EXPO_PUBLIC_SUPABASE_ANON_KEY: eyJhbGciOiJIUzI1NiIs...
```

If you see "MISSING", the env vars aren't being loaded.

## 🔧 Advanced Solutions

### Option 1: Use app.json (Alternative)
If `.env` files aren't working, you can add to `app.json`:

**customer-app/app.json:**
```json
{
  "expo": {
    "extra": {
      "supabaseUrl": "https://your-project.supabase.co",
      "supabaseAnonKey": "your-anon-key"
    }
  }
}
```

Then update `configs/supabase.js` to read from `Constants.expoConfig.extra`.

### Option 2: Install dotenv Package
```bash
cd customer-app
npm install react-native-dotenv
```

Then configure babel to use it.

### Option 3: Check for .env.local
Sometimes Expo reads `.env.local` instead of `.env`. Try:
- Rename `.env` to `.env.local`
- Or create both files

## 🐛 Common Issues

### Issue: "Variable is undefined"
**Solution:** Restart Metro with `--clear` flag

### Issue: "Works in one app but not the other"
**Solution:** Each app needs its own `.env` file in its directory

### Issue: "Works on web but not mobile"
**Solution:** Make sure you're using `EXPO_PUBLIC_` prefix

### Issue: "Variables show in console but still error"
**Solution:** Check for typos in variable names (case-sensitive!)

## 📝 Verification Checklist

- [ ] `.env` file exists in app root directory
- [ ] Variables start with `EXPO_PUBLIC_`
- [ ] No spaces around `=` in `.env`
- [ ] Metro bundler restarted with `--clear`
- [ ] Console shows env vars (check debug logs)
- [ ] No typos in variable names

## 🆘 Still Not Working?

1. Check the console output - it will show exactly which variables are missing
2. Try creating a test variable:
   ```env
   EXPO_PUBLIC_TEST=hello
   ```
   Then in code: `console.log(process.env.EXPO_PUBLIC_TEST)`
3. If test variable works but Supabase vars don't, check for:
   - Special characters in the key
   - Line breaks in the value
   - Hidden characters (copy/paste from Supabase dashboard)
