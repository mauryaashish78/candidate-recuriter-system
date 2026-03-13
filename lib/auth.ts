'use client'
import { useUser } from '@clerk/nextjs'
import { useMemo } from 'react'
import { createClient } from '@/lib/supabase'
import type { AppUser } from '@/types'

/**
 * Custom hook that combines Clerk auth with Supabase user profile
 * Returns unified user object with both auth and profile data
 */
export function useAuth() {
  const { user: clerkUser, isLoaded, isSignedIn } = useUser()

  // Fetch Supabase profile when Clerk user is loaded
  const supabaseUser = useMemo<AppUser | null>(() => {
    if (!clerkUser) return null
    
    // Map Clerk user to AppUser
    // Note: Role and region come from Clerk metadata or Supabase
    return {
      id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? '',
      name: clerkUser.fullName ?? clerkUser.primaryEmailAddress?.emailAddress.split('@')[0] ?? '',
      role: (clerkUser.publicMetadata?.role as any) ?? 'Recruiter',
      region: (clerkUser.publicMetadata?.region as any) ?? null,
      is_national: (clerkUser.publicMetadata?.is_national as boolean) ?? false,
      created_at: clerkUser.createdAt?.toISOString() ?? new Date().toISOString(),
    }
  }, [clerkUser])

  return {
    user: supabaseUser,
    loading: !isLoaded,
    isSignedIn: !!isSignedIn,
    
    // Sign out via Clerk
    signOut: async () => {
      window.location.href = '/sign-in'
    },
    
    // Refresh user data (reload from Clerk)
    refreshUser: async () => {
      // Clerk handles this automatically, but we can force a reload if needed
      await clerkUser?.reload()
    },
  }
}

/**
 * Get server-side auth (for server components)
 */
export async function getAuth() {
  const { auth } = await import('@clerk/nextjs/server')
  const { userId } = await auth()
  
  if (!userId) {
    return { user: null, isSignedIn: false }
  }
  
  // Fetch profile from Supabase
  const supabase = createClient()
  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single()
  
  return {
    user: data as AppUser | null,
    isSignedIn: true,
  }
}
