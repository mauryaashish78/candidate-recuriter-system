import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
  '/',
  '/login',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks/clerk',
])

// Define API routes that should be protected
const isApiRoute = createRouteMatcher(['/api(.*)'])

export default clerkMiddleware(async (auth, req) => {
  // Skip protection for public routes
  if (isPublicRoute(req)) {
    return NextResponse.next()
  }

  // Protect all other routes
  await auth.protect()

  // For API routes, inject user info into headers for Supabase RLS
  if (isApiRoute(req)) {
    const { userId } = await auth()
    const requestHeaders = new Headers(req.headers)
    
    if (userId) {
      // Set Clerk user ID for Supabase RLS policies
      requestHeaders.set('x-clerk-user-id', userId)
    }

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    })
  }
})

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
