import React, { createContext, useState, useEffect, useContext } from 'react';
import { User, Session } from '@supabase/supabase-js';
import supabase from '../configs/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string, phone?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  userProfile: UserProfile | null;
}

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  createdAt: Date;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signUp: async (email: string, password: string, name: string, phone?: string) => {},
  signIn: async () => {},
  signOut: async () => {},
  userProfile: null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if supabase is initialized
    if (!supabase) {
      console.error('❌ Supabase is not initialized. Check your Supabase config.');
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        await loadUserProfile(session.user.id);
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadUserProfile = async (userId: string) => {
    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No profile found
          setUserProfile(null);
        } else {
          console.error('❌ Error loading user profile:', error);
          setUserProfile(null);
        }
      } else if (data) {
        setUserProfile({
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          createdAt: new Date(data.created_at),
        });
      }
    } catch (error: any) {
      console.error('❌ Error loading user profile:', error);
      setUserProfile(null);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to link guest bookings
  const linkGuestBookings = async (email: string, userId: string) => {
    if (!supabase) {
      console.warn('Supabase not initialized, skipping guest booking linking');
      return;
    }

    try {
      console.log(`Attempting to link guest bookings for email: ${email}, userId: ${userId}`);
      
      // Query bookings by email where customerId is null
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('id')
        .eq('customer_email', email)
        .is('customer_id', null);

      if (error) {
        console.error('Error querying bookings:', error);
        return;
      }

      console.log(`Found ${bookings?.length || 0} guest bookings to link`);

      if (!bookings || bookings.length === 0) {
        console.log('No guest bookings to link');
        return;
      }

      // Update all guest bookings with this email to link to the new user
      const { error: updateError } = await supabase
        .from('bookings')
        .update({ 
          customer_id: userId,
          linked_at: new Date().toISOString(),
        })
        .in('id', bookings.map(b => b.id));

      if (updateError) {
        console.error('Error updating bookings:', updateError);
      } else {
        console.log(`✅ Successfully linked ${bookings.length} guest bookings to user ${userId}`);
      }
    } catch (error: any) {
      console.error('❌ Error linking guest bookings:', error);
      // Don't throw - account creation succeeded, this is just a bonus
    }
  };

  const signUp = async (email: string, password: string, name: string, phone?: string) => {
    if (!supabase) {
      throw new Error('Supabase is not initialized. Please check your Supabase configuration.');
    }

    // Sign up the user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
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

    // Create user profile in database
    const { error: profileError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        name,
        email,
        phone: phone || '',
        created_at: new Date().toISOString(),
      });

    if (profileError) {
      console.error('Error creating user profile:', profileError);
      // Don't throw - auth succeeded, profile can be created later
    }

    // Link any existing guest bookings to this new account
    await linkGuestBookings(email, authData.user.id);
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase is not initialized. Please check your Supabase configuration.');
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, userProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
