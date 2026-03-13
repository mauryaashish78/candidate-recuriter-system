'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { createClient } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import ExcelImporter from '@/components/import/ExcelImporter'
import { Button } from '@/components/ui/button'
import * as XLSX from 'xlsx'
import { Download } from 'lucide-react'
import type { AppUser } from '@/types'

export default function ImportPage() {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser()
  const router = useRouter()
  const [user, setUser] = useState<AppUser | null>(null)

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
    if (user.role !== 'HR_Manager') { router.replace('/dashboard'); return }
  }, [isLoaded, isSignedIn, user, router])

  function downloadTemplate() {
    const ws = XLSX.utils.aoa_to_sheet([
      ['name', 'phone', 'email', 'source', 'region'],
      ['Rahul Sharma', '9876543210', 'rahul@example.com', 'Naukri', 'NCR'],
      ['Priya Singh',  '9123456789', 'priya@example.com', 'LinkedIn', 'Kolkata'],
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Candidates')
    XLSX.writeFile(wb, 'candidate_import_template.xlsx')
  }

  if (!isLoaded) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Import Candidates</h1>
            <p className="text-sm text-slate-500 mt-1">Any Excel format — map columns once, save as preset for reuse</p>
          </div>
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="w-4 h-4" /> Template
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: '📤', t: 'Any format', d: 'Naukri, Apna, LinkedIn all work' },
            { icon: '🗂️', t: 'Map once',   d: 'Save presets, auto-apply next time' },
            { icon: '🛡️', t: 'Deduplication', d: 'Duplicate phone/email auto-skipped' },
          ].map(i => (
            <div key={i.t} className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-2xl mb-2">{i.icon}</div>
              <p className="text-sm font-semibold text-slate-800">{i.t}</p>
              <p className="text-xs text-slate-400 mt-0.5">{i.d}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          {user && (
            <ExcelImporter
              userId={user.id}
              defaultRegion={user.region ?? undefined}
              onDone={() => router.push('/candidates')}
            />
          )}
        </div>
      </main>
    </div>
  )
}
