import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { queryKeys } from '@/lib/query-keys'
import type { AppUser, ImportPreset } from '@/types'

export function useRecruiters() {
  return useQuery({
    queryKey: queryKeys.users.recruiters,
    queryFn: async () => {
      const { data, error } = await createClient().from('users').select('*').eq('role', 'Recruiter').order('name')
      if (error) throw error
      return (data ?? []) as AppUser[]
    },
    staleTime: 5 * 60_000,
  })
}

export function useImportPresets() {
  return useQuery({
    queryKey: queryKeys.presets.all,
    queryFn: async () => {
      const { data, error } = await createClient().from('import_presets').select('*').order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as ImportPreset[]
    },
  })
}
