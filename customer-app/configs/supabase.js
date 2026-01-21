import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Try multiple ways to get env vars (Expo can be tricky)
const supabaseUrl = 
  process.env.EXPO_PUBLIC_SUPABASE_URL || 
  Constants.expoConfig?.extra?.supabaseUrl ||
  Constants.manifest?.extra?.supabaseUrl;

const supabaseAnonKey = 
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 
  Constants.expoConfig?.extra?.supabaseAnonKey ||
  Constants.manifest?.extra?.supabaseAnonKey;

// Debug logging
if (__DEV__) {
  console.log('🔍 Environment Variable Check:');
  console.log('EXPO_PUBLIC_SUPABASE_URL:', supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : 'MISSING');
  console.log('EXPO_PUBLIC_SUPABASE_ANON_KEY:', supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'MISSING');
  console.log('process.env keys:', Object.keys(process.env).filter(k => k.includes('SUPABASE')));
}

let supabase;

try {
  if (supabaseUrl && supabaseAnonKey) {
    supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    console.log('✅ Supabase initialized successfully');
  } else {
    console.error('❌ Supabase config is missing required environment variables');
    console.error('Missing:', {
      url: !supabaseUrl,
      anonKey: !supabaseAnonKey,
    });
    console.error('💡 Make sure:');
    console.error('   1. .env file exists in customer-app/ directory');
    console.error('   2. Variables start with EXPO_PUBLIC_');
    console.error('   3. Metro bundler restarted with: npx expo start --clear');
  }
} catch (error) {
  console.error('❌ Error initializing Supabase:', error);
  console.error('Error details:', error.message, error.stack);
}

export default supabase;
