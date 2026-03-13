'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { createClient } from '@/lib/supabase'
import type { UserRole } from '@/types'

export default function Home() {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser()
  const router = useRouter()
  const [hasChecked, setHasChecked] = useState(false)

  useEffect(() => {
    if (!isLoaded || hasChecked) return

    const handleAuth = async () => {
      setHasChecked(true)

      if (!isSignedIn || !clerkUser) {
        router.replace('/sign-in')
        return
      }

      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('users')
          .select('role')
          .eq('id', clerkUser.id)
          .maybeSingle()

        if (error || !data) {
          // User not in Supabase - redirect to sign-in with error
          console.error('User not found in Supabase:', error)
          router.replace('/sign-in?error=user_not_found')
          return
        }

        const role = (data.role as UserRole) || 'Recruiter'
        router.replace(role === 'Recruiter' ? '/recruiter' : '/dashboard')
      } catch (error) {
        console.error('Auth error:', error)
        router.replace('/sign-in')
      }
    }

    handleAuth()
  }, [isLoaded, isSignedIn, clerkUser, router, hasChecked])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-600">Loading...</p>
      </div>
    </div>
  )
}
