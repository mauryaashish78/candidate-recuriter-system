'use client'
import { useState, useRef, useMemo, useCallback } from 'react'
import * as XLSX from 'xlsx'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useImportPresets } from '@/lib/queries/users'
import { useSavePreset, useDeletePreset, useImportCandidates } from '@/lib/mutations/candidates'
import { HEADER_SUGGESTIONS, CRM_FIELDS, ALL_SOURCES, ALL_REGIONS } from '@/types'
import type { CandidateSource, OfficeRegion } from '@/types'
import {
  Upload,
  Save,
  Trash2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Columns,
  SkipForward,
  Map as MapIcon,
  RefreshCw,
  Settings,
} from 'lucide-react'

interface ParsedFile {
  headers: string[]
  rows: Record<string, string>[]
  fileName: string
  totalRows: number
  detectedFormat?: 'Concentrix' | 'Apna' | 'Naukri' | 'LinkedIn' | 'Generic'
}

type ColumnMapping = Record<string, string>
type MappedColumn = { fileHeader: string; crmField: string; sample: string }

interface ImportResult { success: number; duplicate: number; error: number }

interface Props {
  userId: string
  defaultRegion?: OfficeRegion
  onDone?: () => void
}

/**
 * Detect Excel format based on column headers
 */
function detectExcelFormat(headers: string[]): 'Concentrix' | 'Apna' | 'Naukri' | 'LinkedIn' | 'Generic' {
  const headerStr = headers.join('|').toLowerCase()
  
  if (headerStr.includes('job title') && headerStr.includes('date of application')) {
    return 'Concentrix'
  }
  if (headerStr.includes('s no') && headerStr.includes('full name')) {
    return 'Apna'
  }
  if (headerStr.includes('candidate name') && headerStr.includes('experience')) {
    return 'Naukri'
  }
  if (headerStr.includes('linkedin') || headerStr.includes('profile url')) {
    return 'LinkedIn'
  }
  
  return 'Generic'
}

/**
 * Clean and normalize phone numbers
 */
function cleanPhone(phone: string): string {
  if (!phone) return ''
  // Remove all non-numeric characters except +
  let cleaned = phone.replace(/[^\d+]/g, '')
  // Remove leading +91 or 91 if present (we'll add it back if needed)
  cleaned = cleaned.replace(/^(\+91|91)/, '')
  // Remove leading 0
  cleaned = cleaned.replace(/^0/, '')
  // Ensure 10 digits for Indian numbers
  if (cleaned.length === 10) {
    return '+91' + cleaned
  }
  return phone.trim()
}

/**
 * Clean email addresses
 */
function cleanEmail(email: string): string {
  if (!email) return ''
  // Take first email if multiple (comma separated)
  const first = email.split(',')[0].trim()
  return first.toLowerCase()
}

/**
 * Extract region from location text
 */
function extractRegion(location: string): OfficeRegion | null {
  if (!location) return null
  
  const loc = location.toLowerCase()
  
  // NCR (Delhi, Noida, Gurgaon, Faridabad, Ghaziabad)
  if (loc.includes('delhi') || loc.includes('ncr') || loc.includes('noida') || 
      loc.includes('gurgaon') || loc.includes('gurugram') || loc.includes('faridabad') ||
      loc.includes('ghaziabad')) {
    return 'NCR'
  }
  
  // Kolkata
  if (loc.includes('kolkata') || loc.includes('calcutta')) {
    return 'Kolkata'
  }
  
  // Bangalore
  if (loc.includes('bangalore') || loc.includes('bengaluru')) {
    return 'Bangalore'
  }
  
  // Hyderabad
  if (loc.includes('hyderabad')) {
    return 'Hyderabad'
  }
  
  return null
}

/**
 * Detect source from file format or data
 */
function detectSource(format: string, rowData: Record<string, string>): CandidateSource {
  const sourceField = rowData['Source'] || rowData['Portal'] || rowData['Channel']
  
  if (sourceField) {
    const src = sourceField.toLowerCase()
    if (src.includes('naukri')) return 'Naukri'
    if (src.includes('linkedin')) return 'LinkedIn'
    if (src.includes('apna')) return 'Apna'
    if (src.includes('referral')) return 'Referral'
  }
  
  if (format === 'Concentrix') return 'Naukri'
  if (format === 'Apna') return 'Apna'
  
  return 'Other'
}

export default function ExcelImporter({ userId, defaultRegion, onDone }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<ParsedFile | null>(null)
  const [mapping, setMapping] = useState<ColumnMapping>({})
  const [showSkipped, setShowSkipped] = useState(false)
  const [presetName, setPresetName] = useState('')
  const [importRegion, setImportRegion] = useState<OfficeRegion | ''>(defaultRegion ?? '')
  const [importSource, setImportSource] = useState<CandidateSource | ''>('')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [step, setStep] = useState<'upload' | 'map' | 'done'>('upload')
  const [expandedSection, setExpandedSection] = useState<'mapped' | 'skipped'>('mapped')
  const [dataQuality, setDataQuality] = useState<{ valid: number; invalid: number; missing: number } | null>(null)

  const { data: presets = [] } = useImportPresets()
  const savePreset = useSavePreset()
  const deletePreset = useDeletePreset()
  const importMutation = useImportCandidates()

  // Enhanced auto-map with format detection
  const autoMap = useCallback((headers: string[], format: string): ColumnMapping => {
    const m: ColumnMapping = {}
    
    for (const h of headers) {
      const lower = h.toLowerCase().trim()
      
      // Direct match from suggestions
      if (HEADER_SUGGESTIONS[lower]) {
        m[h] = HEADER_SUGGESTIONS[lower]
        continue
      }
      
      // Format-specific mappings
      if (format === 'Concentrix') {
        if (lower === 'name') m[h] = 'name'
        else if (lower === 'phone number') m[h] = 'phone'
        else if (lower === 'email id') m[h] = 'email'
        else if (lower === 'current location' || lower === 'preferred locations') m[h] = 'region'
        else m[h] = 'skip'
      } else if (format === 'Apna') {
        if (lower === 'full name') m[h] = 'name'
        else if (lower === 'phone number') m[h] = 'phone'
        else if (lower === 'email') m[h] = 'email'
        else if (lower === 'current city' || lower === 'preferred location') m[h] = 'region'
        else m[h] = 'skip'
      } else {
        // Generic fuzzy matching
        m[h] = HEADER_SUGGESTIONS[lower] ?? 'skip'
      }
    }
    
    return m
  }, [])

  // Analyze data quality
  const analyzeDataQuality = useCallback((rows: Record<string, string>[], mapping: ColumnMapping) => {
    let valid = 0
    let invalid = 0
    let missing = 0
    
    for (const row of rows) {
      const name = row[Object.keys(mapping).find(k => mapping[k] === 'name') || '']
      const phone = row[Object.keys(mapping).find(k => mapping[k] === 'phone') || '']
      
      if (!name || !phone) {
        missing++
      } else if (!phone.match(/^[\d+]{10,}$/)) {
        invalid++
      } else {
        valid++
      }
    }
    
    setDataQuality({ valid, invalid, missing })
  }, [])

  // Parse Excel file with enhanced processing
  const parseFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target?.result, { type: 'array', cellDates: true })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const json = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '', raw: false })
        
        if (!json.length) {
          alert('Excel file is empty!')
          return
        }

        const headers = Object.keys(json[0])
        const format = detectExcelFormat(headers)
        
        setParsed({
          headers,
          rows: json.slice(0, 5), // Show 5 samples for better preview
          totalRows: json.length,
          fileName: file.name,
          detectedFormat: format,
        })
        
        const initialMapping = autoMap(headers, format)
        setMapping(initialMapping)
        analyzeDataQuality(json, initialMapping)
        setStep('map')
      } catch (err) {
        console.error('Failed to parse file:', err)
        alert('Failed to parse Excel file. Please check if the file is corrupted.')
      }
    }
    reader.readAsArrayBuffer(file)
  }, [autoMap, analyzeDataQuality])

  // Apply preset mapping
  const applyPreset = useCallback((preset: { mapping: Record<string, string> }) => {
    if (!parsed) return
    const m: ColumnMapping = {}
    for (const h of parsed.headers) {
      m[h] = preset.mapping[h] ?? HEADER_SUGGESTIONS[h.toLowerCase().trim()] ?? 'skip'
    }
    setMapping(m)
  }, [parsed])

  // Save preset
  const handleSavePreset = async () => {
    if (!presetName.trim()) return
    await savePreset.mutateAsync({
      name: presetName.trim(),
      source: (importSource as CandidateSource) || 'Other',
      mapping,
      created_by: userId,
    })
    setPresetName('')
  }

  // Enhanced import with data cleaning
  const handleImport = async () => {
    if (!parsed) return

    // Re-read full file for actual import
    const input = fileRef.current
    const file = input?.files?.[0]
    if (!file) return

    const fullData = await new Promise<Record<string, string>[]>((res) => {
      const r = new FileReader()
      r.onload = (e) => {
        const wb = XLSX.read(e.target?.result, { type: 'array', cellDates: true })
        const ws = wb.Sheets[wb.SheetNames[0]]
        res(XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '', raw: false }))
      }
      r.readAsArrayBuffer(file)
    })

    // Transform, clean and filter rows
    const rows = fullData
      .map((row) => {
        const mapped: Record<string, string> = {}
        for (const [fh, cf] of Object.entries(mapping)) {
          if (cf !== 'skip' && cf) {
            let value = (row[fh] || '').trim()
            
            // Clean phone numbers
            if (cf === 'phone') {
              value = cleanPhone(value)
            }
            // Clean emails
            else if (cf === 'email') {
              value = cleanEmail(value)
            }
            // Extract region from location
            else if (cf === 'region' && !importRegion) {
              const extracted = extractRegion(value)
              value = extracted || value
            }
            
            mapped[cf] = value
          }
        }
        return mapped
      })
      .filter((r) => {
        // Must have name and valid phone
        if (!r.name || !r.phone) return false
        // Phone must be at least 10 digits
        if (!r.phone.replace(/[^\d]/g, '').match(/^\d{10,}$/)) return false
        return true
      })
      .map((r) => ({
        name: r.name,
        phone: r.phone,
        email: r.email || undefined,
        source: ((importSource as CandidateSource) || r.source || detectSource(parsed.detectedFormat || 'Generic', {})) as CandidateSource,
        region: ((importRegion || r.region) as OfficeRegion) || undefined,
      }))

    const res = await importMutation.mutateAsync({ rows, userId })
    setResult(res)
    setStep('done')
  }

  // Memoized column statistics
  const columnStats = useMemo(() => {
    if (!parsed) return { mapped: 0, skipped: 0, required: 0 }
    const mappedCols = parsed.headers.filter((h) => mapping[h] && mapping[h] !== 'skip')
    const skippedCols = parsed.headers.filter((h) => !mapping[h] || mapping[h] === 'skip')
    const hasName = mappedCols.some((h) => mapping[h] === 'name')
    const hasPhone = mappedCols.some((h) => mapping[h] === 'phone')
    return {
      mapped: mappedCols.length,
      skipped: skippedCols.length,
      required: (hasName ? 1 : 0) + (hasPhone ? 1 : 0),
    }
  }, [parsed, mapping])

  // Memoized mapped and skipped columns with samples
  const mappedColumns = useMemo(() => {
    if (!parsed) return []
    return parsed.headers
      .filter((h) => mapping[h] && mapping[h] !== 'skip')
      .map((h) => ({
        fileHeader: h,
        crmField: mapping[h],
        sample: parsed.rows[0]?.[h] || '',
      }))
  }, [parsed, mapping])

  const skippedColumns = useMemo(() => {
    if (!parsed) return []
    return parsed.headers
      .filter((h) => !mapping[h] || mapping[h] === 'skip')
      .map((h) => ({
        fileHeader: h,
        crmField: 'skip',
        sample: parsed.rows[0]?.[h] || '',
      }))
  }, [parsed, mapping])

  const canImport = columnStats.mapped >= 2 && columnStats.required === 2

  // Handle column mapping change
  const handleMappingChange = (fileHeader: string, crmField: string) => {
    setMapping((m) => ({ ...m, [fileHeader]: crmField }))
  }

  // Quick map all required fields
  const quickMapRequired = () => {
    if (!parsed) return
    const newMapping = { ...mapping }
    let hasName = false
    let hasPhone = false

    // Find name and phone columns
    for (const h of parsed.headers) {
      const lower = h.toLowerCase().trim()
      if (!hasName && (lower.includes('name') || lower.includes('candidate') || lower.includes('full name'))) {
        newMapping[h] = 'name'
        hasName = true
      }
      if (!hasPhone && (lower.includes('phone') || lower.includes('mobile') || lower.includes('contact'))) {
        newMapping[h] = 'phone'
        hasPhone = true
      }
    }
    setMapping(newMapping)
  }

  return (
    <div className="space-y-5">
      {/* STEP 1 — UPLOAD */}
      {step === 'upload' && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            const f = e.dataTransfer.files[0]
            if (f) parseFile(f)
          }}
          onClick={() => fileRef.current?.click()}
          className={
            'border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition select-none ' +
            (dragOver ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-white')
          }
        >
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center mb-4 shadow-lg">
              <FileSpreadsheet className="w-8 h-8 text-white" />
            </div>
            <p className="text-lg font-semibold text-slate-800 mb-1">
              Drop your Excel file here
            </p>
            <p className="text-sm text-slate-500 mb-2">
              Auto-detects format: Concentrix, Apna, Naukri, LinkedIn
            </p>
            <p className="text-xs text-slate-400">
              .xlsx • .xls • .csv
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) parseFile(f)
            }}
          />
        </div>
      )}

      {/* STEP 2 — MAP COLUMNS */}
      {step === 'map' && parsed && (
        <>
          {/* File info bar */}
          <div className="flex items-center justify-between flex-wrap gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-800">{parsed.fileName}</p>
                  {parsed.detectedFormat && (
                    <Badge variant="success" className="text-xs px-2 py-0.5">
                      {parsed.detectedFormat}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-semibold text-indigo-600">{parsed.totalRows}</span> rows •{' '}
                  <span className="font-semibold text-indigo-600">{parsed.headers.length}</span> columns •{' '}
                  <span className="font-semibold text-green-600">{columnStats.mapped}</span> mapped •{' '}
                  <span className="font-semibold text-slate-500">{columnStats.skipped}</span> skipped
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {presets.length > 0 && (
                <Select
                  onValueChange={(val) => {
                    const p = presets.find((x) => x.id === val)
                    if (p) applyPreset(p)
                  }}
                >
                  <SelectTrigger className="w-48 h-8 text-xs">
                    <SelectValue placeholder="Load preset..." />
                  </SelectTrigger>
                  <SelectContent>
                    {presets.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <span className="flex items-center gap-2 w-full">
                          <span className="flex-1">{p.name}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deletePreset.mutate(p.id)
                            }}
                            className="text-slate-300 hover:text-red-500 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <button
                onClick={() => {
                  setParsed(null)
                  setStep('upload')
                  setDataQuality(null)
                }}
                className="text-xs text-slate-400 hover:text-slate-600 underline"
              >
                Change file
              </button>
            </div>
          </div>

          {/* Data Quality Summary */}
          {dataQuality && (
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-green-700">{dataQuality.valid}</p>
                <p className="text-xs text-green-600 mt-0.5">Valid rows</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-amber-700">{dataQuality.invalid}</p>
                <p className="text-xs text-amber-600 mt-0.5">Invalid phone</p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-red-700">{dataQuality.missing}</p>
                <p className="text-xs text-red-600 mt-0.5">Missing data</p>
              </div>
            </div>
          )}

          {/* Source + Region */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Source (all rows)
              </label>
              <Select
                value={importSource}
                onValueChange={(v) => setImportSource(v as CandidateSource)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pick source..." />
                </SelectTrigger>
                <SelectContent>
                  {ALL_SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Region (all rows)
              </label>
              <Select
                value={importRegion}
                onValueChange={(v) => setImportRegion(v as OfficeRegion)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pick region..." />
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
          </div>

          {/* Quick actions */}
          {columnStats.required < 2 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-800">
                  Required fields missing
                </p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Map at least <strong>Name</strong> and <strong>Phone</strong> columns to continue
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={quickMapRequired}
                className="shrink-0"
              >
                Auto-map required
              </Button>
            </div>
          )}

          {/* Column mapping */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-slate-500" />
                <p className="text-sm font-medium text-slate-700">Map columns</p>
              </div>
              <Badge variant={canImport ? 'success' : 'warning'}>
                {canImport
                  ? 'Ready to import'
                  : 'Map Name + Phone to continue'}
              </Badge>
            </div>

            {/* Mapped columns */}
            {mappedColumns.length > 0 && (
              <div className="border-b border-slate-100">
                <button
                  onClick={() =>
                    setExpandedSection(expandedSection === 'mapped' ? 'skipped' : 'mapped')
                  }
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-slate-700">
                      Mapped ({mappedColumns.length})
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      expandedSection === 'mapped' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expandedSection === 'mapped' && (
                  <div className="divide-y divide-slate-100 max-h-96 overflow-auto">
                    {mappedColumns.map((col) => (
                      <ColRow
                        key={col.fileHeader}
                        header={col.fileHeader}
                        value={col.crmField}
                        preview={col.sample}
                        onChange={(v) => handleMappingChange(col.fileHeader, v)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Skipped columns */}
            {skippedColumns.length > 0 && (
              <div>
                <button
                  onClick={() =>
                    setExpandedSection(expandedSection === 'skipped' ? 'mapped' : 'skipped')
                  }
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2">
                    <SkipForward className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600">
                      Skipped ({skippedColumns.length})
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      expandedSection === 'skipped' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expandedSection === 'skipped' && (
                  <div className="divide-y divide-slate-100 max-h-64 overflow-auto">
                    {skippedColumns.map((col) => (
                      <ColRow
                        key={col.fileHeader}
                        header={col.fileHeader}
                        value={col.crmField}
                        preview={col.sample}
                        onChange={(v) => handleMappingChange(col.fileHeader, v)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Save preset */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Save className="w-4 h-4 text-slate-500" />
              <p className="text-sm font-medium text-slate-700">Save as preset (optional)</p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="e.g., Concentrix Kolkata Walk-in"
                className="flex-1 h-9"
              />
              <Button
                size="sm"
                onClick={handleSavePreset}
                disabled={!presetName.trim() || savePreset.isPending}
              >
                {savePreset.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setParsed(null)
                setStep('upload')
                setDataQuality(null)
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={!canImport || importMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {importMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Importing…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Import {parsed.totalRows} candidates
                </span>
              )}
            </Button>
          </div>
        </>
      )}

      {/* STEP 3 — DONE */}
      {step === 'done' && result && (
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Import Complete!
          </h3>
          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto mb-6">
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-xl font-bold text-green-700">{result.success}</p>
              <p className="text-xs text-green-600">Imported</p>
            </div>
            <div className="bg-amber-50 rounded-lg p-3">
              <p className="text-xl font-bold text-amber-700">{result.duplicate}</p>
              <p className="text-xs text-amber-600">Duplicates</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <p className="text-xl font-bold text-red-700">{result.error}</p>
              <p className="text-xs text-red-600">Errors</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setParsed(null)
                setStep('upload')
                setResult(null)
                setDataQuality(null)
              }}
            >
              Import More
            </Button>
            <Button
              onClick={onDone}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              View Candidates
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// Optimized Column Row Component
function ColRow({
  header,
  value,
  preview,
  onChange,
}: {
  header: string
  value: string
  preview: string
  onChange: (v: string) => void
}) {
  return (
    <div className="grid grid-cols-12 gap-3 px-4 py-3 items-center hover:bg-slate-50 transition">
      {/* File header */}
      <div className="col-span-5 min-w-0">
        <p className="text-sm font-medium text-slate-700 truncate" title={header}>
          {header}
        </p>
        {preview && (
          <p className="text-xs text-slate-400 truncate mt-0.5" title={preview}>
            {preview || <span className="italic">Empty</span>}
          </p>
        )}
      </div>

      {/* CRM field select */}
      <div className="col-span-7">
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CRM_FIELDS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
