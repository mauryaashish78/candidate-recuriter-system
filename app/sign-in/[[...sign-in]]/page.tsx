'use client'
import { SignIn } from '@clerk/nextjs'
import { useSearchParams } from 'next/navigation'

export default function SignInPage() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error')

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-md px-4">
        {error === 'user_not_found' && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-sm text-red-800 font-medium">Account not found in database</p>
            <p className="text-xs text-red-600 mt-1">Please contact your administrator to create your account.</p>
          </div>
        )}
        <SignIn />
      </div>
    </div>
  )
}
