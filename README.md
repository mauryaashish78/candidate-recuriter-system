# Recruitment CRM

A modern internal talent tracking system built with Next.js 16, designed for recruitment teams to manage candidates, track hiring progress, and streamline the recruitment workflow.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38B2AC?logo=tailwind-css)
![Clerk](https://img.shields.io/badge/Clerk-Auth-6B4CFF?logo=clerk)
![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?logo=supabase)

## Features

- 🔐 **Authentication** - Secure login with Clerk
- 👥 **Role-Based Access** - CEO, HR_Manager, and Recruiter dashboards
- 📊 **Dashboard** - Visual analytics and recruitment metrics
- 📋 **Candidate Management** - Track and manage candidate profiles
- 📁 **Bulk Import** - Import candidate data via Excel/CSV
- 🎨 **Modern UI** - Beautiful design with shadcn/ui components
- 🌓 **Dark Mode** - Theme support with next-themes
- 📱 **Responsive** - Works on desktop and mobile devices

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| UI Library | React 19 |
| Styling | Tailwind CSS 4 |
| Components | shadcn/ui, Base UI, Radix UI |
| Authentication | Clerk |
| Database | Supabase (PostgreSQL) |
| Charts | Recharts |
| Notifications | Sonner |
| Excel Support | XLSX |

## Prerequisites

- Node.js 20+
- pnpm (recommended) or npm
- [Clerk](https://clerk.com) account (free tier works)
- [Supabase](https://supabase.com) account (free tier works)

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Environment Setup

Create a `.env.local` file (copy from `.env.example`):

```bash
cp .env.example .env.local
```

Fill in your credentials:

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
CLERK_WEBHOOK_SECRET=whsec_xxx

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx
```

### 3. Database Setup

1. Go to Supabase **SQL Editor**
2. Run the complete schema from `supabase-schema.sql`
3. Verify tables are created: `users`, `candidates`, `activity_log`, `import_presets`

### 4. Clerk Webhook Setup

1. In Clerk Dashboard, go to **Webhooks**
2. Add endpoint: `http://localhost:3000/api/webhooks/clerk`
3. Subscribe to events: `user.created`, `user.updated`, `user.deleted`
4. Copy the signing secret to `CLERK_WEBHOOK_SECRET`

### 5. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

📖 **Full setup instructions**: See [SETUP_GUIDE.md](./SETUP_GUIDE.md)

## Project Structure

```
recruitment-crm/
├── app/
│   ├── api/
│   │   └── webhooks/clerk/    # Clerk webhook handler
│   ├── candidates/            # Candidate management
│   ├── dashboard/             # Admin dashboard
│   ├── import/                # Bulk import functionality
│   ├── login/                 # Login redirect page
│   ├── recruiter/             # Recruiter dashboard
│   ├── sign-in/               # Clerk sign-in
│   ├── sign-up/               # Clerk sign-up
│   ├── layout.tsx             # Root layout with Clerk provider
│   └── page.tsx               # Home page
├── components/
│   └── ui/                    # Reusable UI components
├── lib/
│   ├── supabase/              # Supabase client
│   └── query-client.ts        # React Query client
├── middleware.ts              # Clerk middleware for auth
├── supabase-schema.sql        # Database schema
├── SETUP_GUIDE.md             # Detailed setup guide
└── README.md                  # This file
```

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   Clerk     │─────▶│  Next.js App │─────▶│  Supabase   │
│  (Auth)     │      │  (Frontend)  │      │  (Database) │
└─────────────┘      └──────────────┘      └─────────────┘
       │                    │                     │
       └────────────────────┴─────────────────────┘
                    JWT Claims + RLS
```

### How It Works

1. **Authentication**: Clerk handles user sign-up/sign-in
2. **User Sync**: Clerk webhooks create/update users in Supabase `users` table
3. **Authorization**: Supabase RLS policies filter data based on user role
4. **Data Access**: App queries Supabase with Clerk user ID in JWT

## User Roles

| Role | Permissions |
|------|-------------|
| **CEO** | Full access to all candidates, metrics, and logs |
| **HR_Manager** | Access to candidates in their region (or all if national) |
| **Recruiter** | Access only to assigned candidates |

### Setting User Roles

After creating your first user, update their role in Supabase:

```sql
-- Find your user
SELECT id, email, name, role FROM public.users 
WHERE email = 'your@email.com';

-- Update to HR Manager with national access
UPDATE public.users 
SET role = 'HR_Manager', is_national = true 
WHERE email = 'your@email.com';
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |

## Database Schema

The application uses the following Supabase tables:

### Users
Stores user information synced from Clerk.

### Candidates
Stores candidate profiles with status, assignment, and tracking.

### Activity Log
Audit trail of all candidate changes.

### Import Presets
Saved import configurations for bulk uploads.

See `supabase-schema.sql` for complete schema details.

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import repository to [Vercel](https://vercel.com)
3. Add environment variables
4. Deploy

### Environment Variables for Production

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `CLERK_WEBHOOK_SECRET`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Update Webhook URL

In Clerk Dashboard, update webhook URL to:
```
https://your-domain.com/api/webhooks/clerk
```

## Common Issues

### Users not being created in Supabase

1. Check webhook is configured in Clerk
2. Verify `CLERK_WEBHOOK_SECRET` is correct
3. Check Next.js server logs for webhook events

### Can't see candidates data

1. Verify user role is set in Supabase
2. Check RLS policies are enabled
3. For recruiters: ensure candidates are assigned to them

### Webhook not working locally

Use ngrok to expose your local server:
```bash
ngrok http 3000
# Update Clerk webhook URL to use ngrok URL
```

## Contributing

This is a private project. For questions or issues, contact the development team.

## License

Proprietary and confidential. All rights reserved.

---

**Recruitment CRM** - Streamlining talent acquisition, one candidate at a time.
