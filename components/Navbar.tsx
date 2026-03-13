'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { createClient } from '@/lib/supabase'
import {
  LayoutDashboard,
  Users,
  FileUp,
  LogOut,
  Building2,
  ChevronDown,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import type { AppUser } from '@/types'

export default function Navbar() {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser()
  const pathname = usePathname()
  const router = useRouter()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [user, setUser] = useState<AppUser | null>(null)

  // Fetch user profile from Supabase
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !clerkUser) return

    const fetchProfile = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('id', clerkUser.id)
        .single()

      if (data) {
        setUser(data as AppUser)
      }
    }

    fetchProfile()
  }, [isLoaded, isSignedIn, clerkUser])

  if (!isLoaded || !user) return null

  async function handleSignOut() {
    window.location.href = '/sign-in'
  }

  const isHRorCEO = user.role === 'CEO' || user.role === 'HR_Manager'

  const links = isHRorCEO
    ? [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/candidates', label: 'Candidates', icon: Users },
        ...(user.role === 'HR_Manager' ? [{ href: '/import', label: 'Import', icon: FileUp }] : []),
      ]
    : [{ href: '/recruiter', label: 'My Candidates', icon: Users }]

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left Section - Logo + Nav Links */}
          <div className="flex items-center gap-6">
            {/* Logo */}
            <Link
              href={isHRorCEO ? '/dashboard' : '/recruiter'}
              className="flex items-center gap-2.5 group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-200 transition-transform group-hover:scale-105">
                R
              </div>
              <div className="hidden sm:block">
                <span className="font-bold text-slate-900 text-base tracking-tight">
                  RecruitCRM
                </span>
                <p className="text-[10px] text-slate-500 -mt-0.5 font-medium">
                  Recruitment Management
                </p>
              </div>
            </Link>

            {/* Navigation Links */}
            <div className="flex items-center gap-1 ml-2">
              {links.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`
                    relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all
                    ${
                      pathname.startsWith(href)
                        ? 'text-indigo-700 bg-indigo-50'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }
                  `}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">{label}</span>
                  {pathname.startsWith(href) && (
                    <span className="absolute inset-x-1 -bottom-px h-px bg-gradient-to-r from-indigo-500/50 to-indigo-500/0" />
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Section - User Menu */}
          <div className="flex items-center gap-3">
            {/* User Info Pill */}
            <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200">
              {/* Avatar */}
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-semibold shadow-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>

              {/* User Details */}
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-slate-800 leading-tight">
                  {user.name}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  {user.role.replace('_', ' ')}
                  {user.region && (
                    <span className="inline-flex items-center gap-1 ml-1">
                      <span className="text-slate-300">•</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Building2 className="w-2.5 h-2.5" />
                        {user.region}
                      </span>
                    </span>
                  )}
                </span>
              </div>

              {/* Dropdown Indicator */}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>

            {/* Sign Out Button */}
            <button
              onClick={handleSignOut}
              className="
                group flex items-center gap-2 px-3.5 py-2 rounded-lg
                text-sm font-medium text-slate-600
                hover:text-red-600 hover:bg-red-50
                border border-transparent hover:border-red-200
                transition-all duration-200
              "
              title="Sign out"
            >
              <LogOut className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Border Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
    </nav>
  )
}
