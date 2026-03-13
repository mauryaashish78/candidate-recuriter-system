import { NextRequest, NextResponse } from 'next/server'
import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase'

/**
 * Clerk Webhook Handler - DEBUG VERSION
 * This version logs everything to help debug issues
 */
export async function POST(req: NextRequest) {
  console.log('=== WEBHOOK RECEIVED ===')
  
  const headerPayload = await headers()
  const svix_id = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  console.log('Headers received:', {
    svix_id,
    svix_timestamp,
    svix_signature,
  })

  // Verify webhook signature
  if (!svix_id || !svix_timestamp || !svix_signature) {
    console.error('❌ Missing svix headers')
    return NextResponse.json({ error: 'Missing svix headers' }, { status: 400 })
  }

  const body = await req.text()
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET

  console.log('Webhook secret exists:', !!webhookSecret)
  console.log('Webhook secret starts with:', webhookSecret?.substring(0, 10) + '...')
  console.log('Raw body:', body.substring(0, 200) + '...')

  if (!webhookSecret) {
    console.warn('⚠️ CLERK_WEBHOOK_SECRET not set, skipping signature verification')
  } else {
    const wh = new Webhook(webhookSecret)
    try {
      const verifiedPayload = wh.verify(body, {
        'svix-id': svix_id,
        'svix-timestamp': svix_timestamp,
        'svix-signature': svix_signature,
      })
      console.log('✅ Webhook signature verified')
      console.log('Verified payload type:', (verifiedPayload as any).type)
    } catch (err) {
      console.error('❌ Webhook signature verification failed:', err)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
  }

  const payload = JSON.parse(body)
  const eventType = payload.type

  console.log('📬 Clerk webhook event:', eventType)
  console.log('User ID:', payload.data.id)
  console.log('Full payload data:', JSON.stringify(payload.data, null, 2).substring(0, 500))

  try {
    const supabase = createClient()
    
    // Test Supabase connection
    console.log('Testing Supabase connection...')
    const { data: testHealth, error: testError } = await supabase.from('users').select('count').limit(1)
    if (testError) {
      console.error('❌ Supabase connection test failed:', testError)
    } else {
      console.log('✅ Supabase connection OK')
    }

    switch (eventType) {
      case 'user.created': {
        const email = payload.data.email_addresses[0]?.email_address || ''
        const name = payload.data.first_name
          ? [payload.data.first_name, payload.data.last_name].filter(Boolean).join(' ')
          : email.split('@')[0]

        const userData = {
          id: payload.data.id,
          email,
          name: name || 'Unknown',
          role: (payload.data.public_metadata?.role as any) || 'Recruiter',
          region: (payload.data.public_metadata?.region as any) || null,
          is_national: payload.data.public_metadata?.is_national || false,
        }

        console.log('📝 Inserting user:', userData)

        const { data, error } = await supabase
          .from('users')
          .insert(userData)
          .select()
          .single()

        if (error) {
          console.error('❌ Failed to create user:', error)
          console.error('Error details:', JSON.stringify(error, null, 2))
          
          // Check if it's a duplicate
          if (error.code === '23505') {
            console.log('⚠️ User already exists (duplicate), updating...')
            const { data: updatedData, error: updateError } = await supabase
              .from('users')
              .update({ email, name: name || 'Unknown' })
              .eq('id', payload.data.id)
              .select()
              .single()
            
            if (updateError) {
              console.error('❌ Failed to update existing user:', updateError)
              return NextResponse.json({ error: updateError.message }, { status: 500 })
            }
            
            console.log('✅ User updated successfully:', updatedData)
            return NextResponse.json({ success: true, user: updatedData })
          }
          
          return NextResponse.json({ error: error.message }, { status: 500 })
        }

        console.log('✅ User created successfully:', data)
        return NextResponse.json({ success: true, user: data })
      }

      case 'user.updated': {
        const email = payload.data.email_addresses[0]?.email_address || ''
        const name = payload.data.first_name
          ? [payload.data.first_name, payload.data.last_name].filter(Boolean).join(' ')
          : email.split('@')[0]

        const updateData: any = {
          email,
          name: name || 'Unknown',
        }

        if (payload.data.public_metadata?.role) {
          updateData.role = payload.data.public_metadata.role
        }
        if (payload.data.public_metadata?.region) {
          updateData.region = payload.data.public_metadata.region
        }
        if (payload.data.public_metadata?.is_national !== undefined) {
          updateData.is_national = payload.data.public_metadata.is_national
        }

        console.log('📝 Updating user:', updateData)

        const { data, error } = await supabase
          .from('users')
          .update(updateData)
          .eq('id', payload.data.id)
          .select()
          .single()

        if (error) {
          console.error('❌ Failed to update user:', error)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }

        console.log('✅ User updated successfully:', data)
        return NextResponse.json({ success: true, user: data })
      }

      case 'user.deleted': {
        console.log('🗑️ Deleting user:', payload.data.id)
        
        const { error } = await supabase
          .from('users')
          .delete()
          .eq('id', payload.data.id)

        if (error) {
          console.error('❌ Failed to delete user:', error)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }

        console.log('✅ User deleted successfully')
        return NextResponse.json({ success: true })
      }

      default:
        console.log('⚠️ Unhandled webhook event:', eventType)
        return NextResponse.json({ success: true, message: 'Event ignored' })
    }
  } catch (error) {
    console.error('💥 Webhook handler error:', error)
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }
}
