import { useInfiniteQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { queryKeys } from '@/lib/query-keys'
import type { Candidate, CandidateStatus, OfficeRegion, CandidateSource } from '@/types'

export const PAGE_SIZE = 50

export interface CandidateFilters {
  search?: string
  status?: CandidateStatus | 'all'
  region?: OfficeRegion | 'all'
  source?: CandidateSource | 'all'
  assignedTo?: string | 'all' | 'unassigned'
}

export function useCandidates(filters: CandidateFilters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.candidates.list(filters),
    queryFn: async ({ pageParam = 0 }) => {
      const supabase = createClient()
      let q = supabase
        .from('candidates')
        .select('*, assignee:assigned_to(id,name,email,role,region,is_national,created_at)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(pageParam * PAGE_SIZE, pageParam * PAGE_SIZE + PAGE_SIZE - 1)

      if (filters.search) {
        q = q.or(`name.ilike.%${filters.search}%,phone.ilike.%${filters.search}%,email.ilike.%${filters.search}%`)
      }
      if (filters.status && filters.status !== 'all')   q = q.eq('status', filters.status)
      if (filters.region && filters.region !== 'all')   q = q.eq('region', filters.region)
      if (filters.source && filters.source !== 'all')   q = q.eq('source', filters.source)
      if (filters.assignedTo === 'unassigned')          q = q.is('assigned_to', null)
      else if (filters.assignedTo && filters.assignedTo !== 'all') q = q.eq('assigned_to', filters.assignedTo)

      const { data, error, count } = await q
      if (error) throw error
      return { data: (data ?? []) as Candidate[], count: count ?? 0, page: pageParam as number }
    },
    initialPageParam: 0,
    getNextPageParam: (last) => {
      const loaded = (last.page + 1) * PAGE_SIZE
      return loaded < last.count ? last.page + 1 : undefined
    },
  })
}
