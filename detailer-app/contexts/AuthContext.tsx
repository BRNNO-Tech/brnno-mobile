import React, { createContext, useState, useContext, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import supabase from '../configs/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string, phone?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  detailerProfile: any | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  signUp: async () => {},
  signIn: async () => {},
  signOut: async () => {},
  detailerProfile: null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [detailerProfile, setDetailerProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      console.error('❌ Supabase is not initialized. Check your Supabase config.');
      setLoading(false);
      return;
    }

    let mounted = true;

    // Get initial session with timeout
    const timeoutId = setTimeout(() => {
      if (mounted) {
        console.warn('Session check timeout, setting loading to false');
        setLoading(false);
      }
    }, 5000);

    supabase.auth.getSession().then(({ data: { session } }) => {
      clearTimeout(timeoutId);
      if (!mounted) return;
      
      setUser(session?.user ?? null);
      
      // Load profile - we need it for the app to work
      if (session?.user) {
        loadDetailerProfile(session.user.id);
      } else {
        setLoading(false);
      }
    }).catch((error) => {
      clearTimeout(timeoutId);
      if (!mounted) return;
      console.error('Error getting session:', error);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      
      setUser(session?.user ?? null);
      
      if (session?.user) {
        // Load profile - we need it
        loadDetailerProfile(session.user.id);
      } else {
        setDetailerProfile(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadDetailerProfile = async (userId: string) => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    
    try {
      console.log('🔍 Loading detailer profile for user:', userId);
      
      // The profile is in the businesses table with owner_id
      console.log('🔍 Loading profile from businesses table with owner_id');
      const startTime = Date.now();
      
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', userId)
        .maybeSingle();
      
      const duration = Date.now() - startTime;
      console.log(`⏱️ Query took ${duration}ms`);
      
      if (error) {
        console.error('❌ Error loading profile:', error);
        setDetailerProfile(null);
        setLoading(false);
        return;
      }
      
      if (data) {
        console.log('✅ Profile loaded from businesses table');
        setDetailerProfile(data);
        setLoading(false);
      } else {
        console.warn('⚠️ No profile found in businesses table');
        setDetailerProfile(null);
        setLoading(false);
      }
      
    } catch (error: any) {
      console.error('❌ Fatal error loading detailer profile:', error);
      setDetailerProfile(null);
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, name: string, phone?: string) => {
    if (!supabase) {
      throw new Error('Supabase is not initialized. Please check your Supabase configuration.');
    }

    // Sign up the user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.toLowerCase().trim(),
      password,
      options: {
        data: {
          name,
          phone: phone || '',
        },
      },
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Failed to create user');

    // Create business profile in database (detailers use businesses table)
    const { error: profileError } = await supabase
      .from('businesses')
      .insert({
        owner_id: authData.user.id,
        name: name,
        email: email.toLowerCase().trim(),
        phone: phone || '',
        created_at: new Date().toISOString(),
      });

    if (profileError) {
      console.error('Error creating detailer profile:', profileError);
      // Don't throw - auth succeeded, profile can be created later
    }
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase is not initialized. Please check your Supabase configuration.');
    }

    console.log('🔐 signIn called for:', email);
    const startTime = Date.now();

    // Test connection first
    try {
      console.log('🔍 Testing Supabase connection...');
      const testStart = Date.now();
      const testResponse = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/rest/v1/`, {
        method: 'HEAD',
        headers: {
          'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
        },
      });
      const testDuration = Date.now() - testStart;
      console.log(`🔍 Connection test took ${testDuration}ms, status: ${testResponse.status}`);
    } catch (testError) {
      console.warn('⚠️ Connection test failed, but continuing:', testError);
    }

    // Add timeout to prevent hanging - shorter timeout
    let timeoutId: NodeJS.Timeout | null = null;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        const duration = Date.now() - startTime;
        console.error(`⏱️ Sign-in timeout after ${duration}ms`);
        reject(new Error('Connection timeout. Please check your internet connection and try again.'));
      }, 15000); // 15 second timeout
    });

    try {
      console.log('📡 Calling supabase.auth.signInWithPassword...');
      const signInPromise = supabase.auth.signInWithPassword({
        email: email.toLowerCase().trim(),
        password,
      });

      const result = await Promise.race([signInPromise, timeoutPromise]);
      if (timeoutId) clearTimeout(timeoutId);
      
      const duration = Date.now() - startTime;
      console.log(`✅ Sign-in completed in ${duration}ms`);
      
      const { error } = result as { error: any };

      if (error) {
        console.error('❌ Sign-in error:', error);
        throw error;
      }
      
      console.log('✅ Sign-in successful');
    } catch (error: any) {
      if (timeoutId) clearTimeout(timeoutId);
      const duration = Date.now() - startTime;
      console.error(`❌ Sign-in failed after ${duration}ms:`, error);
      
      // Re-throw timeout errors or Supabase errors
      if (error.message?.includes('timeout') || error.message) {
        throw error;
      }
      throw new Error('Login failed. Please try again.');
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, detailerProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
