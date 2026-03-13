import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { clerkClient } from '@clerk/nextjs/server'

/**
 * Create a new user in both Clerk and Supabase
 * Admin-only endpoint for user management
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, name, role, region, is_national } = body

    if (!email || !name) {
      return NextResponse.json(
        { error: 'Email and name are required' },
        { status: 400 }
      )
    }

    const supabase = createClient()

    // Create user in Clerk
    const clerk = await clerkClient()
    const clerkUser = await clerk.users.createUser({
      emailAddress: [email],
      firstName: name.split(' ')[0],
      lastName: name.split(' ').slice(1).join(' ') || undefined,
      publicMetadata: {
        role,
        region,
        is_national,
      },
    })

    console.log('Clerk user created:', clerkUser.id)

    // Create user in Supabase
    const userData = {
      id: clerkUser.id,
      email,
      name,
      role: role || 'Recruiter',
      region: region || null,
      is_national: is_national || false,
    }

    const { data, error } = await supabase
      .from('users')
      .insert(userData)
      .select()
      .single()

    if (error) {
      console.error('Failed to create user in Supabase:', error)
      
      // Rollback: Delete from Clerk if Supabase fails
      try {
        await clerk.users.deleteUser(clerkUser.id)
      } catch (rollbackError) {
        console.error('Failed to rollback Clerk user:', rollbackError)
      }

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    // Send invitation email
    try {
      await clerk.invitations.createInvitation({
        emailAddress: email,
        redirectUrl: process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL || '/sign-in',
      })
    } catch (inviteError) {
      console.warn('Failed to send invitation:', inviteError)
    }

    return NextResponse.json({
      success: true,
      user: data,
      clerkUserId: clerkUser.id,
    })
  } catch (error: any) {
    console.error('Error creating user:', error)
    
    if (error.errors?.[0]?.code === 'form_identifier_exists') {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create user' },
      { status: 500 }
    )
  }
}

/**
 * Get all users
 */
export async function GET() {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({ users: data })
  } catch (error: any) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
