'use client'
import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { createClient } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import { useCandidates, type CandidateFilters } from '@/lib/queries/candidates'
import { useRecruiters } from '@/lib/queries/users'
import { useUpdateCandidate, useBulkAssign } from '@/lib/mutations/candidates'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useVirtualizer } from '@tanstack/react-virtual'
import { ALL_STATUSES, ALL_REGIONS, ALL_SOURCES, STATUS_COLORS, REGION_COLORS } from '@/types'
import type { Candidate, CandidateStatus, OfficeRegion, AppUser } from '@/types'
import * as XLSX from 'xlsx'
import {
  Download,
  RefreshCw,
  AlertTriangle,
  Users,
  Search,
  Filter,
  UserPlus,
  Inbox,
  Edit3,
  Phone,
  Mail,
  Calendar,
  MapPin,
  Tag,
  UserCheck,
  FileText,
} from 'lucide-react'

export default function CandidatesPage() {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser()
  const router = useRouter()
  const parentRef = useRef<HTMLDivElement>(null)
  const [user, setUser] = useState<AppUser | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [region, setRegion] = useState('all')
  const [source, setSource] = useState('all')
  const [assignedTo, setAssignedTo] = useState('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkRecruiter, setBulkRecruiter] = useState('')
  const [editRow, setEditRow] = useState<Candidate | null>(null)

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

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    if (!isLoaded) return
    if (!isSignedIn || !user) { router.replace('/login'); return }
    if (user.role === 'Recruiter') {
      router.replace('/recruiter')
      return
    }
  }, [isLoaded, isSignedIn, user, router])

  const filters: CandidateFilters = {
    search,
    status: status as any,
    region: region as any,
    source: source as any,
    assignedTo,
  }
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch, isFetched } =
    useCandidates(filters)
  const { data: recruiters = [] } = useRecruiters()
  const updateCandidate = useUpdateCandidate()
  const bulkAssign = useBulkAssign()

  const rows = data?.pages.flatMap((p) => p.data) ?? []
  const totalCount = data?.pages[0]?.count ?? 0

  // Determine if we should show loading state
  // Only show loading on initial load when we actually expect data
  const isInitialLoading = isLoading && !isFetched && rows.length === 0

  // TanStack Virtual
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56,
    overscan: 10,
  })

  // Infinite scroll trigger
  const handleScroll = useCallback(() => {
    const el = parentRef.current
    if (!el || !hasNextPage || isFetchingNextPage) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 300) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })
  }

  async function handleBulkAssign() {
    if (!bulkRecruiter || !selected.size || !user) return
    await bulkAssign.mutateAsync({
      candidateIds: [...selected],
      assignedTo: bulkRecruiter,
      userId: user.id,
    })
    setSelected(new Set())
    setBulkRecruiter('')
  }

  async function handleSaveEdit() {
    if (!editRow || !user) return
    await updateCandidate.mutateAsync({ ...editRow, userId: user.id })
    setEditRow(null)
  }

  function handleExport() {
    const out = rows.map((c) => ({
      Name: c.name,
      Phone: c.phone,
      Email: c.email ?? '',
      Source: c.source,
      Region: c.region ?? '',
      Status: c.status,
      'Assigned To': (c.assignee as any)?.name ?? '',
      Remarks: c.remarks ?? '',
      'Follow Up': c.follow_up_date ?? '',
      Created: new Date(c.created_at).toLocaleDateString('en-IN'),
    }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(out), 'Candidates')
    XLSX.writeFile(wb, `candidates_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  // Check if filters are active
  const hasActiveFilters = search || status !== 'all' || region !== 'all' || source !== 'all' || assignedTo !== 'all'

  // Loading state
  if (!isLoaded || isLoading) return <PageSpinner />

  const COLS = '40px 1.5fr 120px 100px 100px 130px 150px 1fr 110px 80px'

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-200">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Candidates</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {totalCount.toLocaleString()} total · {rows.length} loaded
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={rows.length === 0}
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-44">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, phone, email…"
              className="pl-9 h-9"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {ALL_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Regions</SelectItem>
                {ALL_REGIONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {ALL_SOURCES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue placeholder="Recruiter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Recruiters</SelectItem>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {recruiters.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setStatus('all')
                  setRegion('all')
                  setSource('all')
                  setAssignedTo('all')
                }}
                className="text-slate-500"
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {/* Bulk assign bar */}
        {selected.size > 0 && (
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap shadow-sm">
            <span className="text-sm font-semibold text-indigo-700 flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                {selected.size}
              </div>
              selected
            </span>
            <Select value={bulkRecruiter} onValueChange={setBulkRecruiter}>
              <SelectTrigger className="w-52 h-8 bg-white text-xs">
                <SelectValue placeholder="Assign to recruiter…" />
              </SelectTrigger>
              <SelectContent>
                {recruiters.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                    {r.region ? ` (${r.region})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              onClick={handleBulkAssign}
              disabled={!bulkRecruiter || bulkAssign.isPending}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {bulkAssign.isPending ? (
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Assigning…
                </span>
              ) : (
                'Assign'
              )}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        )}

        {/* Virtual table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden flex-1">
          {/* Header row */}
          <div
            className="grid items-center px-4 py-3 bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wide shrink-0"
            style={{ gridTemplateColumns: COLS }}
          >
            <input
              type="checkbox"
              onChange={(e) =>
                setSelected(
                  e.target.checked ? new Set(rows.map((r) => r.id)) : new Set()
                )
              }
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="flex items-center gap-2">
              <UserPlus className="w-3.5 h-3.5" /> Name
            </span>
            <span className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5" /> Phone
            </span>
            <span className="flex items-center gap-2">
              <Tag className="w-3.5 h-3.5" /> Source
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5" /> Region
            </span>
            <span className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5" /> Status
            </span>
            <span className="flex items-center gap-2">
              <UserCheck className="w-3.5 h-3.5" /> Assigned
            </span>
            <span className="flex items-center gap-2">
              <Edit3 className="w-3.5 h-3.5" /> Remarks
            </span>
            <span className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" /> Follow-up
            </span>
            <span>Action</span>
          </div>

          {/* Scroll body */}
          <div
            ref={parentRef}
            className="overflow-auto"
            style={{ height: rows.length > 0 || isInitialLoading ? 520 : 'auto' }}
            onScroll={handleScroll}
          >
            {/* Initial loading state - only shows on first load with no data */}
            {isInitialLoading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-200 mb-3">
                  <Users className="w-5 h-5 text-white animate-pulse" />
                </div>
                <p className="text-sm font-medium text-slate-600">Loading candidates…</p>
              </div>
            ) : rows.length === 0 ? (
              <NoData
                hasFilters={Boolean(hasActiveFilters)}
                onClearFilters={() => {
                  setSearchInput('')
                  setStatus('all')
                  setRegion('all')
                  setSource('all')
                  setAssignedTo('all')
                }}
              />
            ) : (
              <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
                {virtualizer.getVirtualItems().map((vi) => {
                  const c = rows[vi.index]
                  if (!c) return null
                  const overdue =
                    c.follow_up_date &&
                    new Date(c.follow_up_date) < new Date() &&
                    c.status === 'Call Later'
                  return (
                    <div
                      key={c.id}
                      data-index={vi.index}
                      ref={virtualizer.measureElement}
                      style={{
                        position: 'absolute',
                        top: vi.start,
                        left: 0,
                        right: 0,
                      }}
                      className={`grid items-center px-4 border-b border-slate-100 text-sm transition hover:bg-gradient-to-r hover:from-indigo-50/50 hover:to-transparent ${
                        overdue ? 'bg-red-50/30' : ''
                      }`}
                    >
                      <div
                        className="grid items-center py-3.5"
                        style={{ gridTemplateColumns: COLS, gap: '0 8px' }}
                      >
                        <input
                          type="checkbox"
                          checked={selected.has(c.id)}
                          onChange={() => toggleSelect(c.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="font-medium text-slate-800 truncate">
                          {c.name}
                        </span>
                        <span className="font-mono text-xs text-slate-600 truncate">
                          {c.phone}
                        </span>
                        <span className="text-xs text-slate-600">{c.source}</span>
                        <span>
                          {c.region && (
                            <span
                              className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md font-medium"
                              style={{
                                background: REGION_COLORS[c.region] + '15',
                                color: REGION_COLORS[c.region],
                              }}
                            >
                              <MapPin className="w-2.5 h-2.5" />
                              {c.region}
                            </span>
                          )}
                        </span>
                        <span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-medium ${STATUS_COLORS[c.status]}`}
                          >
                            {c.status}
                          </span>
                        </span>
                        <span className="text-xs text-slate-600 truncate">
                          {(c.assignee as any)?.name ?? (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </span>
                        <span className="text-xs text-slate-500 truncate max-w-[150px]">
                          {c.remarks || <span className="text-slate-300">—</span>}
                        </span>
                        <span
                          className={`text-xs flex items-center gap-1.5 ${
                            overdue ? 'text-red-600 font-medium' : 'text-slate-600'
                          }`}
                        >
                          {overdue && (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          )}
                          {c.follow_up_date ?? <span className="text-slate-400">—</span>}
                        </span>
                        <button
                          onClick={() => setEditRow(c)}
                          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition whitespace-nowrap"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </div>
                  )
                })}
                {/* Loading more indicator at the end */}
                {isFetchingNextPage && (
                  <div
                    className="flex items-center justify-center py-6 border-b border-slate-100"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                    }}
                  >
                    <span className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mr-2" />
                    <span className="text-sm text-slate-500 font-medium">Loading more candidates…</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          {rows.length > 0 && (
            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span>
                Showing {rows.length} of {totalCount.toLocaleString()} candidates
              </span>
              {hasNextPage && (
                <button
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="inline-flex items-center gap-1.5 text-indigo-600 font-medium hover:text-indigo-700 disabled:opacity-50 transition"
                >
                  {isFetchingNextPage ? (
                    <>
                      <span className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                      Loading…
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Load more
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Edit dialog */}
        <Dialog open={!!editRow} onOpenChange={(open) => !open && setEditRow(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit3 className="w-4 h-4" />
                Edit Candidate — {editRow?.name}
              </DialogTitle>
            </DialogHeader>
            {editRow && (
              <div className="px-2 py-4 grid grid-cols-2 gap-4">
                {(['name', 'phone', 'email'] as const).map((k) => (
                  <div key={k}>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5 capitalize">
                      {k}
                    </label>
                    <Input
                      value={(editRow as any)[k] ?? ''}
                      onChange={(e) =>
                        setEditRow({ ...editRow, [k]: e.target.value })
                      }
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Status
                  </label>
                  <Select
                    value={editRow.status}
                    onValueChange={(v) =>
                      setEditRow({ ...editRow, status: v as CandidateStatus })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Region
                  </label>
                  <Select
                    value={editRow.region ?? ''}
                    onValueChange={(v) =>
                      setEditRow({ ...editRow, region: v as OfficeRegion })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select…" />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_REGIONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Assign To
                  </label>
                  <Select
                    value={editRow.assigned_to ?? ''}
                    onValueChange={(v) =>
                      setEditRow({ ...editRow, assigned_to: v || undefined })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Unassigned</SelectItem>
                      {recruiters.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                          {r.region ? ` (${r.region})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Follow-up Date
                  </label>
                  <Input
                    type="date"
                    value={editRow.follow_up_date ?? ''}
                    onChange={(e) =>
                      setEditRow({ ...editRow, follow_up_date: e.target.value })
                    }
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={editRow.remarks ?? ''}
                    onChange={(e) =>
                      setEditRow({ ...editRow, remarks: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
              </div>
            )}
            <DialogFooter className="px-2">
              <Button variant="outline" onClick={() => setEditRow(null)}>
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={updateCandidate.isPending}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                {updateCandidate.isPending ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving…
                  </span>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}

// No Data Component
function NoData({
  hasFilters,
  onClearFilters,
}: {
  hasFilters: boolean
  onClearFilters: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      {/* Illustration */}
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
          <Inbox className="w-10 h-10 text-indigo-400" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg">
          <Users className="w-4 h-4 text-white" />
        </div>
      </div>

      {/* Text Content */}
      <h3 className="text-lg font-semibold text-slate-900 mb-2 text-center">
        {hasFilters ? 'No candidates found' : 'No candidates yet'}
      </h3>
      <p className="text-sm text-slate-500 text-center max-w-sm mb-6 leading-relaxed">
        {hasFilters
          ? "Try adjusting your search or filter criteria to find what you're looking for."
          : 'Start by importing candidates from Excel or adding them manually to build your pipeline.'}
      </p>

      {/* Actions */}
      {hasFilters ? (
        <Button onClick={onClearFilters} variant="outline" size="sm" className="gap-2">
          <Filter className="w-4 h-4" />
          Clear all filters
        </Button>
      ) : (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => {}}>
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      )}
    </div>
  )
}

function PageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-200">
          <Users className="w-6 h-6 text-white" />
        </div>
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading candidates…</p>
      </div>
    </div>
  )
}
