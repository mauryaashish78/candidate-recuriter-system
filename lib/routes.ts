export const PUBLIC_ROUTES = ['/login']

export const ROLE_ROUTES: Record<string, { allowed: string[]; default: string }> = {
  CEO: {
    allowed: ['/dashboard', '/candidates'],
    default: '/dashboard',
  },
  HR_Manager: {
    allowed: ['/dashboard', '/candidates', '/import'],
    default: '/dashboard',
  },
  Recruiter: {
    allowed: ['/recruiter'],
    default: '/recruiter',
  },
}
