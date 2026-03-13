import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { queryKeys } from '@/lib/query-keys'
import type { Candidate, CandidateStatus, OfficeRegion, CandidateSource, ImportPreset } from '@/types'

export function useUpdateCandidate() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, userId, ...updates }: Partial<Candidate> & { id: string; userId: string }) => {
      const { data, error } = await createClient()
        .from('candidates')
        .update({ ...updates, updated_by: userId })
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Candidate
    },
    onMutate: async ({ id, ...updates }) => {
      await qc.cancelQueries({ queryKey: queryKeys.candidates.all })
      const prev = qc.getQueriesData({ queryKey: queryKeys.candidates.all })
      qc.setQueriesData({ queryKey: queryKeys.candidates.all }, (old: unknown) => {
        const o = old as { pages: Array<{ data: Candidate[] }> } | undefined
        if (!o?.pages) return old
        return {
          ...o,
          pages: o.pages.map(page => ({
            ...page,
            data: page.data.map((c: Candidate) => c.id === id ? { ...c, ...updates } : c),
          })),
        }
      })
      return { prev }
    },
    onError: (_e, _v, ctx) => {
      ctx?.prev.forEach(([key, data]) => qc.setQueryData(key, data))
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.candidates.all })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard.metrics })
    },
  })
}

export function useBulkAssign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ candidateIds, assignedTo, userId }: { candidateIds: string[]; assignedTo: string; userId: string }) => {
      const { error } = await createClient()
        .from('candidates')
        .update({ assigned_to: assignedTo, updated_by: userId })
        .in('id', candidateIds)
      if (error) throw error
    },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.candidates.all }),
  })
}

export function useImportCandidates() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ rows, userId }: {
      rows: Array<{ name: string; phone: string; email?: string; source?: CandidateSource; region?: OfficeRegion }>
      userId: string
    }) => {
      const supabase = createClient()
      let success = 0, duplicate = 0, errorCount = 0

      // Process rows one by one to handle duplicates properly
      for (const row of rows) {
        try {
          // Normalize phone for duplicate check (remove +91 prefix for comparison)
          const phoneForCheck = row.phone.replace(/^(\+91|91)/, '')

          // Check for duplicate by phone or email
          let existing
          if (row.email) {
            const { data: byPhone } = await supabase
              .from('candidates')
              .select('id')
              .eq('phone', row.phone)
              .or(`phone.eq.${phoneForCheck},email.eq.${row.email}`)
              .maybeSingle()

            existing = byPhone
          } else {
            const { data: byPhone } = await supabase
              .from('candidates')
              .select('id')
              .eq('phone', row.phone)
              .maybeSingle()

            existing = byPhone
          }

          if (existing) {
            duplicate++
            continue
          }

          // Insert new candidate
          const { error } = await supabase
            .from('candidates')
            .insert({
              name: row.name,
              phone: row.phone,
              email: row.email || null,
              source: row.source || 'Other',
              region: row.region || null,
              status: 'New' as CandidateStatus,
              created_by: userId,
            })

          if (error) {
            // Check if it's a unique constraint violation (duplicate)
            if (error.code === '23505') {
              duplicate++
            } else {
              console.error('Insert error:', error)
              errorCount++
            }
          } else {
            success++
          }
        } catch (err) {
          console.error('Unexpected error:', err)
          errorCount++
        }
      }

      return { success, duplicate, error: errorCount }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.candidates.all })
      qc.invalidateQueries({ queryKey: queryKeys.dashboard.metrics })
    },
  })
}

export function useSavePreset() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (preset: Omit<ImportPreset, 'id' | 'created_at'>) => {
      const { data, error } = await createClient().from('import_presets').insert(preset).select().single()
      if (error) throw error
      return data as ImportPreset
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.presets.all }),
  })
}

export function useDeletePreset() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await createClient().from('import_presets').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.presets.all }),
  })
}
