'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { createClient } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import { useCandidates } from '@/lib/queries/candidates'
import { useUpdateCandidate } from '@/lib/mutations/candidates'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { ALL_STATUSES, STATUS_COLORS, REGION_COLORS } from '@/types'
import type { Candidate, CandidateStatus, AppUser } from '@/types'
import { AlertTriangle, Phone, RefreshCw } from 'lucide-react'
import { isToday, isPast, parseISO } from 'date-fns'

export default function RecruiterPage() {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser()
  const router = useRouter()
  const [user, setUser] = useState<AppUser | null>(null)
  const [search, setSearch]     = useState('')
  const [statusTab, setStatusTab] = useState<CandidateStatus | 'all'>('all')
  const [editRow, setEditRow]   = useState<Candidate | null>(null)

  // Fetch user profile
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !clerkUser) return
    const fetchProfile = async () => {
      const supabase = createClient()
      const { data } = await supabase.from('users').select('*').eq('id', clerkUser.id).single()
      if (data) setUser(data as AppUser)
    }
    fetchProfile()
  }, [isLoaded, isSignedIn, clerkUser])

  useEffect(() => {
    if (!isLoaded) return
    if (!isSignedIn || !user) { router.replace('/login'); return }
  }, [isLoaded, isSignedIn, user, router])

  const { data, isLoading, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useCandidates(
    user
      ? { assignedTo: user.id, search, status: statusTab === 'all' ? undefined : statusTab }
      : {}
  )
  const updateCandidate = useUpdateCandidate()
  const rows = data?.pages.flatMap(p => p.data) ?? []
  const total = data?.pages[0]?.count ?? 0

  const overdue = rows.filter(c =>
    c.follow_up_date && c.status === 'Call Later' &&
    isPast(parseISO(c.follow_up_date)) && !isToday(parseISO(c.follow_up_date))
  )
  const dueToday = rows.filter(c =>
    c.follow_up_date && isToday(parseISO(c.follow_up_date))
  )

  // per-status counts
  const counts = Object.fromEntries(ALL_STATUSES.map(s => [s, rows.filter(c => c.status === s).length]))

  async function handleSave() {
    if (!editRow || !user) return
    await updateCandidate.mutateAsync({ ...editRow, userId: user.id })
    setEditRow(null)
  }

  if (!isLoaded || isLoading) return <Spinner />

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">My Candidates</h1>
            <p className="text-sm text-slate-500">Welcome, {user?.name} · {total} assigned</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>

        {/* Overdue banner */}
        {overdue.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm font-semibold text-red-700 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-4 h-4" />
              {overdue.length} overdue follow-up{overdue.length > 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {overdue.map(c => (
                <button key={c.id} onClick={() => setEditRow(c)}
                  className="text-xs px-2.5 py-1 bg-white border border-red-200 rounded-lg text-red-800 hover:bg-red-50 font-medium transition">
                  {c.name} · {c.follow_up_date}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Due today */}
        {dueToday.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p className="text-sm font-semibold text-amber-700 mb-2">📞 Call today ({dueToday.length})</p>
            <div className="flex flex-wrap gap-2">
              {dueToday.map(c => (
                <button key={c.id} onClick={() => setEditRow(c)}
                  className="text-xs px-2.5 py-1 bg-white border border-amber-200 rounded-lg text-amber-800 hover:bg-amber-50 font-medium transition">
                  {c.name} · {c.phone}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Status tabs */}
        <div className="flex flex-wrap gap-2">
          <StatusPill label="All" count={total} active={statusTab === 'all'} onClick={() => setStatusTab('all')} />
          {ALL_STATUSES.map(s => (
            <StatusPill key={s} label={s} count={counts[s] ?? 0} active={statusTab === s} onClick={() => setStatusTab(s === statusTab ? 'all' : s)} />
          ))}
        </div>

        {/* Search */}
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or phone…" className="max-w-xs" />

        {/* Card list */}
        <div className="space-y-2">
          {rows.map(c => {
            const overdueMark = c.follow_up_date && c.status === 'Call Later' && isPast(parseISO(c.follow_up_date)) && !isToday(parseISO(c.follow_up_date))
            const todayMark   = c.follow_up_date && isToday(parseISO(c.follow_up_date))
            return (
              <div key={c.id}
                className={'bg-white border rounded-xl px-4 py-3 flex items-center gap-3 transition ' +
                  (overdueMark ? 'border-red-200' : todayMark ? 'border-amber-200' : 'border-slate-200 hover:border-slate-300')}>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-800">{c.name}</p>
                    <span className={'text-xs px-2 py-0.5 rounded-full border font-medium ' + STATUS_COLORS[c.status]}>{c.status}</span>
                    {c.region && (
                      <span className="text-xs px-1.5 py-0.5 rounded font-medium"
                        style={{ background: REGION_COLORS[c.region] + '22', color: REGION_COLORS[c.region] }}>
                        {c.region}
                      </span>
                    )}
                    {overdueMark && (
                      <span className="text-xs text-red-600 font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Overdue: {c.follow_up_date}
                      </span>
                    )}
                    {todayMark && <span className="text-xs text-amber-600 font-medium">Call today</span>}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-sm text-slate-500 font-mono">{c.phone}</span>
                    {c.source && <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{c.source}</span>}
                  </div>
                  {c.remarks && <p className="text-xs text-slate-400 mt-1 truncate">{c.remarks}</p>}
                </div>
                <Button size="sm" onClick={() => setEditRow(c)}>
                  <Phone className="w-3.5 h-3.5" /> Update
                </Button>
              </div>
            )
          })}

          {hasNextPage && (
            <button onClick={() => fetchNextPage()} disabled={isFetchingNextPage}
              className="w-full py-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium bg-white border border-slate-200 rounded-xl disabled:opacity-50 transition">
              {isFetchingNextPage ? 'Loading…' : 'Load more'}
            </button>
          )}

          {rows.length === 0 && !isLoading && (
            <div className="text-center py-16 text-slate-400">
              <div className="text-4xl mb-3">📞</div>
              <p className="font-medium">No candidates {statusTab !== 'all' ? `with status "${statusTab}"` : 'assigned yet'}</p>
            </div>
          )}
        </div>

        {/* Update dialog */}
        <Dialog open={!!editRow} onOpenChange={(open) => !open && setEditRow(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editRow?.name}</DialogTitle>
              <DialogDescription className="font-mono text-sm">{editRow?.phone}</DialogDescription>
            </DialogHeader>
            {editRow && (
              <div className="px-6 py-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Call outcome</label>
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_STATUSES.filter(s => s !== 'New').map(s => (
                      <button key={s} onClick={() => setEditRow({ ...editRow, status: s })}
                        className={'px-3 py-2 rounded-lg text-sm font-medium border text-left transition ' +
                          (editRow.status === s ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                {editRow.status === 'Call Later' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Follow-up date</label>
                    <Input type="date" value={editRow.follow_up_date ?? ''} min={new Date().toISOString().slice(0, 10)}
                      onChange={e => setEditRow({ ...editRow, follow_up_date: e.target.value })} />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
                  <textarea rows={3} placeholder="Call notes, feedback…"
                    value={editRow.remarks ?? ''}
                    onChange={e => setEditRow({ ...editRow, remarks: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditRow(null)}>Cancel</Button>
              <Button onClick={handleSave} disabled={updateCandidate.isPending}>
                {updateCandidate.isPending ? 'Saving…' : 'Save'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}

function StatusPill({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={'px-3 py-1.5 rounded-lg text-sm font-medium border transition ' +
        (active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300')}>
      {label} ({count})
    </button>
  )
}

function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
