'use client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { ReactNode, useState } from 'react'

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        // Keep data fresh for 5 minutes (reduces unnecessary refetches)
        staleTime: 5 * 60_000,
        // Cache for 30 minutes (faster navigation between tabs)
        gcTime: 30 * 60_000,
        // Only retry once on failure
        retry: 1,
        // Don't refetch when window regains focus (prevents unnecessary loading)
        refetchOnWindowFocus: false,
        // Don't refetch on reconnect unless data is stale
        refetchOnReconnect: false,
        // Use placeholder data from cache while fetching in background
        placeholderData: (previousData: any) => previousData,
      },
      mutations: {
        // Retry mutations once
        retry: 1,
      },
    },
  }))

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  )
}
