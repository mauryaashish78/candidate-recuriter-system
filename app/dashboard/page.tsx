'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { createClient } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import { useDashboardMetrics, useRegionPerformance, useSourcePerformance, useRecruiterPerformance } from '@/lib/queries/dashboard'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { REGION_COLORS, SOURCE_COLORS } from '@/types'
import { AlertTriangle } from 'lucide-react'
import type { UserRole } from '@/types'

export default function DashboardPage() {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser()
  const router = useRouter()
  const { data: metrics, isLoading } = useDashboardMetrics()
  const { data: regions = [] } = useRegionPerformance()
  const { data: sources = [] } = useSourcePerformance()
  const { data: recruiters = [] } = useRecruiterPerformance()

  useEffect(() => {
    if (!isLoaded) return
    if (!isSignedIn || !clerkUser) { router.replace('/login'); return }

    // Check user role
    const checkRole = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('users')
        .select('role')
        .eq('id', clerkUser.id)
        .single()

      const role = (data?.role as UserRole) ?? 'Recruiter'
      if (role === 'Recruiter') {
        router.replace('/recruiter')
      }
    }

    checkRole()
  }, [isLoaded, isSignedIn, clerkUser, router])

  if (!isLoaded || isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const cards = metrics ? [
    { label: 'Total',         value: metrics.total_candidates,    c: 'text-indigo-700',  bg: 'bg-indigo-50',  b: 'border-indigo-200' },
    { label: 'Called',        value: metrics.called_count,        c: 'text-blue-700',    bg: 'bg-blue-50',    b: 'border-blue-200' },
    { label: 'Interested',    value: metrics.interested_count,    c: 'text-green-700',   bg: 'bg-green-50',   b: 'border-green-200' },
    { label: 'Not Interested',value: metrics.not_interested_count,c: 'text-red-700',     bg: 'bg-red-50',     b: 'border-red-200' },
    { label: 'No Answer',     value: metrics.no_answer_count,     c: 'text-yellow-700',  bg: 'bg-yellow-50',  b: 'border-yellow-200' },
    { label: 'Call Later',    value: metrics.call_later_count,    c: 'text-orange-700',  bg: 'bg-orange-50',  b: 'border-orange-200' },
    { label: 'Wrong Number',  value: metrics.wrong_number_count,  c: 'text-purple-700',  bg: 'bg-purple-50',  b: 'border-purple-200' },
    { label: 'Unassigned',    value: metrics.unassigned_count,    c: 'text-slate-700',   bg: 'bg-slate-50',   b: 'border-slate-200' },
  ] : []

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              Auto-refreshes every 30s
              {(metrics?.overdue_count ?? 0) > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 text-red-600 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {metrics!.overdue_count} overdue follow-ups
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {cards.map(c => (
            <div key={c.label} className={'bg-white rounded-xl border p-3 text-center ' + c.b}>
              <p className={'text-2xl font-bold ' + c.c}>{c.value}</p>
              <p className="text-xs text-slate-500 mt-0.5 leading-tight">{c.label}</p>
            </div>
          ))}
        </div>

        {/* Region + Source charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Region */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-800">Region Performance</h3>
            <p className="text-xs text-slate-400 mb-4 mt-0.5">Conversion rate by office</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={regions} layout="vertical" margin={{ left: 20, right: 40, top: 0, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => v + '%'} domain={[0, 100]} />
                <YAxis type="category" dataKey="region" tick={{ fontSize: 12 }} width={80} />
                <Tooltip formatter={(v) => [`${v}%`, 'Conversion']} />
                <Bar dataKey="conversion_pct" radius={[0, 4, 4, 0]}
                  label={{ position: 'right', fontSize: 11, formatter: (v) => `${v}%` }}>
                  {regions.map(r => <Cell key={r.region} fill={REGION_COLORS[r.region] ?? '#6366f1'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 border-t border-slate-100 pt-4 space-y-1.5">
              {regions.map(r => (
                <div key={r.region} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: REGION_COLORS[r.region] ?? '#6366f1' }} />
                    {r.region}
                  </span>
                  <span className="flex items-center gap-4 text-slate-500">
                    <span>{r.total} total</span>
                    <span className="text-blue-600">{r.called} called</span>
                    <span className="text-green-600">{r.interested} int.</span>
                    <span className={'font-semibold ' + (r.conversion_pct >= 30 ? 'text-green-600' : r.conversion_pct >= 15 ? 'text-yellow-600' : 'text-red-500')}>
                      {r.conversion_pct}%
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Source */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-800">Source Performance</h3>
            <p className="text-xs text-slate-400 mb-4 mt-0.5">Which portal gives best candidates</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sources} margin={{ left: -20, right: 0, top: 0, bottom: 0 }}>
                <XAxis dataKey="source" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" name="Total" radius={[4, 4, 0, 0]}>
                  {sources.map(s => <Cell key={s.source} fill={SOURCE_COLORS[s.source] ?? '#94a3b8'} />)}
                </Bar>
                <Bar dataKey="interested" name="Interested" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 border-t border-slate-100 pt-4 space-y-1.5">
              {sources.map(s => (
                <div key={s.source} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SOURCE_COLORS[s.source] ?? '#94a3b8' }} />
                    {s.source}
                  </span>
                  <span className="flex items-center gap-4 text-slate-500">
                    <span>{s.total} total</span>
                    <span className="text-green-600">{s.interested} int.</span>
                    <span className={'font-semibold ' + (s.conversion_pct >= 30 ? 'text-green-600' : s.conversion_pct >= 15 ? 'text-yellow-600' : 'text-red-500')}>
                      {s.conversion_pct}%
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recruiter leaderboard */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800">Recruiter Leaderboard</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  {['Recruiter','Region','Assigned','Called','Interested','Not Int.','No Ans.','Call Later','Overdue','Conv%'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recruiters.map((r, i) => (
                  <tr key={r.id} className={'border-b border-slate-100 ' + (i % 2 ? 'bg-slate-50/40' : '')}>
                    <td className="px-4 py-3 font-medium text-slate-800">{r.name}</td>
                    <td className="px-4 py-3">
                      {r.region
                        ? <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-indigo-50 text-indigo-700">{r.region}</span>
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.total_assigned}</td>
                    <td className="px-4 py-3 text-blue-600 font-medium">{r.total_called}</td>
                    <td className="px-4 py-3 text-green-600 font-medium">{r.interested}</td>
                    <td className="px-4 py-3 text-red-500">{r.not_interested}</td>
                    <td className="px-4 py-3 text-yellow-600">{r.no_answer}</td>
                    <td className="px-4 py-3 text-orange-500">{r.call_later}</td>
                    <td className="px-4 py-3">
                      {r.overdue > 0
                        ? <span className="flex items-center gap-1 text-red-600 font-medium"><AlertTriangle className="w-3 h-3" />{r.overdue}</span>
                        : <span className="text-slate-300">0</span>}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      <span className={r.conversion_pct >= 30 ? 'text-green-600' : r.conversion_pct >= 15 ? 'text-yellow-600' : 'text-red-500'}>
                        {r.conversion_pct}%
                      </span>
                    </td>
                  </tr>
                ))}
                {recruiters.length === 0 && (
                  <tr><td colSpan={10} className="px-4 py-10 text-center text-slate-400">No data yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
