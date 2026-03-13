export type UserRole = 'CEO' | 'HR_Manager' | 'Recruiter'
export type CandidateStatus =
  | 'New' | 'Called' | 'No Answer' | 'Interested'
  | 'Not Interested' | 'Call Later' | 'Wrong Number'
export type OfficeRegion = 'NCR' | 'Kolkata' | 'Bangalore' | 'Hyderabad'
export type CandidateSource = 'Naukri' | 'LinkedIn' | 'Apna' | 'Referral' | 'Other'

export interface AppUser {
  id: string
  email: string
  name: string
  role: UserRole
  region: OfficeRegion | null
  is_national: boolean
  created_at: string
}

export interface Candidate {
  id: string
  name: string
  phone: string
  email?: string
  source: CandidateSource
  region?: OfficeRegion
  status: CandidateStatus
  assigned_to?: string
  remarks?: string
  follow_up_date?: string
  created_at: string
  updated_at: string
  created_by?: string
  updated_by?: string
  assignee?: AppUser
}

export interface DashboardMetrics {
  total_candidates: number
  new_count: number
  called_count: number
  interested_count: number
  not_interested_count: number
  no_answer_count: number
  wrong_number_count: number
  call_later_count: number
  unassigned_count: number
  overdue_count: number
}

export interface RegionPerformance {
  region: string
  total: number
  called: number
  interested: number
  not_interested: number
  no_answer: number
  wrong_number: number
  conversion_pct: number
}

export interface SourcePerformance {
  source: string
  total: number
  called: number
  interested: number
  not_interested: number
  no_answer: number
  conversion_pct: number
}

export interface RecruiterPerformance {
  id: string
  name: string
  email: string
  region: string
  total_assigned: number
  total_called: number
  interested: number
  not_interested: number
  no_answer: number
  wrong_number: number
  call_later: number
  overdue: number
  conversion_pct: number
}

export interface ImportPreset {
  id: string
  name: string
  source: CandidateSource
  mapping: Record<string, string>
  created_by: string
  created_at: string
}

// ── Constants ───────────────────────────────────────────────
export const ALL_STATUSES: CandidateStatus[] = [
  'New', 'Called', 'No Answer', 'Interested',
  'Not Interested', 'Call Later', 'Wrong Number',
]
export const ALL_REGIONS: OfficeRegion[] = ['NCR', 'Kolkata', 'Bangalore', 'Hyderabad']
export const ALL_SOURCES: CandidateSource[] = ['Naukri', 'LinkedIn', 'Apna', 'Referral', 'Other']

export const STATUS_COLORS: Record<CandidateStatus, string> = {
  'New':            'bg-slate-100 text-slate-700 border-slate-200',
  'Called':         'bg-blue-100 text-blue-700 border-blue-200',
  'No Answer':      'bg-yellow-100 text-yellow-700 border-yellow-200',
  'Interested':     'bg-green-100 text-green-700 border-green-200',
  'Not Interested': 'bg-red-100 text-red-700 border-red-200',
  'Call Later':     'bg-orange-100 text-orange-700 border-orange-200',
  'Wrong Number':   'bg-purple-100 text-purple-700 border-purple-200',
}

export const REGION_COLORS: Record<string, string> = {
  NCR:        '#6366f1',
  Kolkata:    '#22c55e',
  Bangalore:  '#f59e0b',
  Hyderabad:  '#ef4444',
  Unassigned: '#94a3b8',
}

export const SOURCE_COLORS: Record<string, string> = {
  Naukri:   '#0066cc',
  LinkedIn: '#0077b5',
  Apna:     '#ff6b00',
  Referral: '#16a34a',
  Other:    '#94a3b8',
}

// CRM target fields for import mapping
export const CRM_FIELDS = [
  { value: 'name',   label: 'Name *',   required: true  },
  { value: 'phone',  label: 'Phone *',  required: true  },
  { value: 'email',  label: 'Email',    required: false },
  { value: 'source', label: 'Source',   required: false },
  { value: 'region', label: 'Region',   required: false },
  { value: 'skip',   label: '— Skip —', required: false },
] as const

// Fuzzy auto-suggest: file header → CRM field
export const HEADER_SUGGESTIONS: Record<string, string> = {
  // Name variations
  'name': 'name', 'candidate name': 'name', 'full name': 'name',
  'candidate': 'name', 'applicant name': 'name', 'applicant': 'name',

  // Phone variations
  'phone': 'phone', 'mobile': 'phone', 'contact': 'phone',
  'phone number': 'phone', 'mobile number': 'phone', 'contact number': 'phone',
  'mob': 'phone', 'mobile no': 'phone', 'mobile no.': 'phone',
  'phone no': 'phone', 'phone no.': 'phone', 'cell': 'phone',

  // Email variations
  'email': 'email', 'email address': 'email', 'email id': 'email',
  'mail': 'email', 'e-mail': 'email',

  // Source variations
  'source': 'source', 'portal': 'source', 'platform': 'source', 'channel': 'source',

  // Region/Location variations
  'region': 'region', 'location': 'region', 'city': 'region',
  'current city': 'region', 'current location': 'region',
  'preferred location': 'region', 'preferred locations': 'region',
  'office': 'region',
}
