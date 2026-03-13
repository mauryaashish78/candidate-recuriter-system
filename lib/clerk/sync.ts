import { createClient } from '@/lib/supabase'
import type { UserRole, OfficeRegion } from '@/types'

/**
 * Sync Clerk user to Supabase users table
 * Called from Clerk webhook on user.created and user.updated events
 */
export async function syncUserToSupabase(
  clerkUser: {
    id: string
    email_addresses: Array<{ email_address: string }>
    first_name?: string | null
    last_name?: string | null
    public_metadata?: {
      role?: UserRole
      region?: OfficeRegion
      is_national?: boolean
    }
  }
) {
  const supabase = createClient()
  
  const email = clerkUser.email_addresses[0]?.email_address ?? ''
  const name = [clerkUser.first_name, clerkUser.last_name].filter(Boolean).join(' ') || email.split('@')[0]
  
  const userData = {
    id: clerkUser.id,
    email,
    name,
    role: clerkUser.public_metadata?.role ?? 'Recruiter',
    region: clerkUser.public_metadata?.region ?? null,
    is_national: clerkUser.public_metadata?.is_national ?? false,
  }

  // Upsert user (insert or update if exists)
  const { error } = await supabase
    .from('users')
    .upsert(userData, { onConflict: 'id' })
  
  if (error) {
    console.error('Failed to sync user to Supabase:', error)
    throw error
  }
  
  return userData
}

/**
 * Delete user from Supabase when deleted in Clerk
 */
export async function deleteUserFromSupabase(clerkUserId: string) {
  const supabase = createClient()
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', clerkUserId)
  
  if (error) {
    console.error('Failed to delete user from Supabase:', error)
    throw error
  }
}
