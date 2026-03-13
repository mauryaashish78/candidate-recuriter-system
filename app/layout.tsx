import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
import { QueryProvider } from '@/lib/query-client'

export const metadata: Metadata = {
  title: 'Recruitment CRM',
  description: 'Internal recruitment tracking system',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        elements: {
          formButtonPrimary: 'bg-indigo-600 hover:bg-indigo-700',
          card: 'shadow-lg',
          footerActionLink: 'text-indigo-600 hover:text-indigo-700',
        },
      }}
    >
      <html lang="en">
        <body>
          <QueryProvider>{children}</QueryProvider>
        </body>
      </html>
    </ClerkProvider>
  )
}
