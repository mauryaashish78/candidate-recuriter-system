import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { queryKeys } from '@/lib/query-keys'
import type { DashboardMetrics, RegionPerformance, SourcePerformance, RecruiterPerformance } from '@/types'

export function useDashboardMetrics() {
  return useQuery({
    queryKey: queryKeys.dashboard.metrics,
    queryFn: async () => {
      const { data, error } = await createClient().from('dashboard_metrics').select('*').single()
      if (error) throw error
      return data as DashboardMetrics
    },
    refetchInterval: 30_000,
  })
}

export function useRegionPerformance() {
  return useQuery({
    queryKey: queryKeys.dashboard.region,
    queryFn: async () => {
      const { data, error } = await createClient().from('region_performance').select('*').order('conversion_pct', { ascending: false })
      if (error) throw error
      return (data ?? []) as RegionPerformance[]
    },
    refetchInterval: 30_000,
  })
}

export function useSourcePerformance() {
  return useQuery({
    queryKey: queryKeys.dashboard.source,
    queryFn: async () => {
      const { data, error } = await createClient().from('source_performance').select('*').order('total', { ascending: false })
      if (error) throw error
      return (data ?? []) as SourcePerformance[]
    },
    refetchInterval: 30_000,
  })
}

export function useRecruiterPerformance() {
  return useQuery({
    queryKey: queryKeys.dashboard.recruiters,
    queryFn: async () => {
      const { data, error } = await createClient().from('recruiter_performance').select('*').order('total_called', { ascending: false })
      if (error) throw error
      return (data ?? []) as RecruiterPerformance[]
    },
    refetchInterval: 30_000,
  })
}
