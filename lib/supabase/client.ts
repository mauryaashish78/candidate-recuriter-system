import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Create Supabase client (database only, no auth)
 * Clerk handles authentication, Supabase is used purely for data storage
 */
export function createClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        // Disable auto-refresh to prevent multi-tab conflicts
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
