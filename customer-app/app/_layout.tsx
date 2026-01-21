import { Stack } from 'expo-router';
import { StripeProvider } from '@stripe/stripe-react-native';
import { AuthProvider } from '../contexts/AuthContext';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import supabase from '../configs/supabase';

export default function RootLayout() {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const [isReady, setIsReady] = useState(false);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);

  // Debug: Log Stripe key status
  if (__DEV__) {
    console.log('Stripe Publishable Key:', publishableKey ? `${publishableKey.substring(0, 10)}...` : 'MISSING');
    console.log('Supabase initialized:', !!supabase);
  }

  useEffect(() => {
    // Check Supabase initialization - use a timeout to prevent hanging
    const checkSupabase = () => {
      // If supabase is initialized, we're good (it handles its own errors)
      if (supabase) {
        setIsReady(true);
        return;
      }

      // If not initialized, check why
      const missingVars = [];
      if (!process.env.EXPO_PUBLIC_SUPABASE_URL) missingVars.push('EXPO_PUBLIC_SUPABASE_URL');
      if (!process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) missingVars.push('EXPO_PUBLIC_SUPABASE_ANON_KEY');
      
      if (missingVars.length > 0) {
        setSupabaseError(`Missing Supabase environment variables: ${missingVars.join(', ')}`);
      } else {
        setSupabaseError('Supabase failed to initialize. Check your configuration.');
      }
      
      setIsReady(true);
    };

    // Always set ready after a short delay, even if there are errors
    const timer = setTimeout(checkSupabase, 500);
    return () => clearTimeout(timer);
  }, []);

  if (!publishableKey) {
    console.error('⚠️ EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY is missing from .env file!');
  }

  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Show error screen if Supabase isn't configured
  if (supabaseError) {
    return (
      <View style={styles.errorContainer}>
        <ScrollView contentContainerStyle={styles.errorContent}>
          <Text style={styles.errorTitle}>⚠️ Configuration Error</Text>
          <Text style={styles.errorText}>{supabaseError}</Text>
          <Text style={styles.errorInstructions}>
            To fix this:{'\n\n'}
            1. Create a `.env` file in the project root{'\n'}
            2. Add your Supabase environment variables:{'\n\n'}
            EXPO_PUBLIC_SUPABASE_URL=your_supabase_url{'\n'}
            EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key{'\n\n'}
            3. Restart Metro bundler: npx expo start --clear
          </Text>
        </ScrollView>
      </View>
    );
  }

  const content = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#fff' }
      }}
    />
  );

  return (
    <AuthProvider>
      <StripeProvider publishableKey={publishableKey || ''}>
        {content}
      </StripeProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  errorContent: {
    padding: 20,
    paddingTop: 60,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#DC2626',
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 24,
    lineHeight: 24,
  },
  errorInstructions: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'monospace',
    lineHeight: 20,
  },
});
