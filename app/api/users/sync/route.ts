import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { clerkClient } from '@clerk/nextjs/server'

/**
 * Sync a Clerk user to Supabase
 * Fallback endpoint when webhook fails
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { clerkUserId } = body

    if (!clerkUserId) {
      return NextResponse.json(
        { error: 'Clerk user ID is required' },
        { status: 400 }
      )
    }

    const supabase = createClient()
    const clerk = await clerkClient()

    // Fetch user from Clerk
    const clerkUser = await clerk.users.getUser(clerkUserId)

    if (!clerkUser) {
      return NextResponse.json(
        { error: 'User not found in Clerk' },
        { status: 404 }
      )
    }

    const email = clerkUser.emailAddresses[0]?.emailAddress || ''
    const name = clerkUser.firstName
      ? [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ')
      : email.split('@')[0]

    // Check if user exists in Supabase
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('id', clerkUserId)
      .single()

    const userData = {
      id: clerkUserId,
      email,
      name: name || 'Unknown',
      role: (clerkUser.publicMetadata?.role as any) || 'Recruiter',
      region: (clerkUser.publicMetadata?.region as any) || null,
      is_national: (clerkUser.publicMetadata?.is_national as boolean) || false,
    }

    let data
    let error

    if (existingUser) {
      // Update existing user
      const result = await supabase
        .from('users')
        .update(userData)
        .eq('id', clerkUserId)
        .select()
        .single()
      
      data = result.data
      error = result.error
    } else {
      // Insert new user
      const result = await supabase
        .from('users')
        .insert(userData)
        .select()
        .single()
      
      data = result.data
      error = result.error
    }

    if (error) {
      console.error('Failed to sync user:', error)
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      user: data,
      action: existingUser ? 'updated' : 'created',
    })
  } catch (error: any) {
    console.error('Error syncing user:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to sync user' },
      { status: 500 }
    )
  }
}
