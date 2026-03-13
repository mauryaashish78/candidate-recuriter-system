import { UserManagement } from '@/components/dashboard/UserManagement'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default async function AdminUsersPage() {
  const { userId } = await auth()
  
  if (!userId) {
    redirect('/sign-in')
  }

  // Check if user is admin
  const supabase = createClient()
  const { data: user } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .single()

  if (user?.role !== 'CEO' && user?.role !== 'HR_Manager') {
    redirect('/dashboard')
  }

  return <UserManagement />
}
