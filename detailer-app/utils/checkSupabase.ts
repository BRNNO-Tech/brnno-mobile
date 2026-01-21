/**
 * Utility to check if Supabase is properly initialized
 * Use this in development to verify setup
 */
import supabase from '../configs/supabase';

export async function checkSupabaseConnection() {
  if (!supabase) {
    console.error('❌ Supabase client is not initialized');
    return false;
  }

  try {
    // Try a simple query to verify connection
    const { data, error } = await supabase.from('detailers').select('count').limit(1);
    
    if (error) {
      // If it's a permission error, that's actually OK - it means Supabase is connected
      if (error.code === 'PGRST301' || error.message.includes('permission')) {
        console.log('✅ Supabase is connected (RLS policies are working)');
        return true;
      }
      console.error('❌ Supabase connection error:', error);
      return false;
    }

    console.log('✅ Supabase is connected and working');
    return true;
  } catch (error: any) {
    console.error('❌ Supabase connection failed:', error);
    return false;
  }
}

// Check auth status
export async function checkAuthStatus() {
  if (!supabase) {
    return { authenticated: false, user: null };
  }

  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error) {
    console.error('❌ Auth check error:', error);
    return { authenticated: false, user: null };
  }

  return {
    authenticated: !!session,
    user: session?.user || null,
  };
}
