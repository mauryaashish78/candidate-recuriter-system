# 📘 Complete Intern Guide: Recruitment CRM Setup

## Welcome! This Guide Will Help You Set Up Everything

**Time Required:** 30-45 minutes  
**Skill Level:** Beginner-friendly (just follow the steps)  
**What You'll Do:** Set up the entire CRM system from scratch

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Step 1: Install Dependencies](#step-1-install-dependencies)
3. [Step 2: Set Up Clerk Account](#step-2-set-up-clerk-account)
4. [Step 3: Set Up Supabase Database](#step-3-set-up-supabase-database)
5. [Step 4: Configure Environment Variables](#step-4-configure-environment-variables)
6. [Step 5: Run Database Schema](#step-5-run-database-schema)
7. [Step 6: Configure Clerk Webhook](#step-6-configure-clerk-webhook)
8. [Step 7: Make Yourself CEO](#step-7-make-yourself-ceo)
9. [Step 8: Test the System](#step-8-test-the-system)
10. [Step 9: Add Your First Recruiter](#step-9-add-your-first-recruiter)
11. [Troubleshooting](#troubleshooting)
12. [Next Steps](#next-steps)

---

## Prerequisites

Before starting, make sure you have:

- ✅ **Node.js 20+** installed ([Download here](https://nodejs.org/))
- ✅ **pnpm** installed (`npm install -g pnpm`)
- ✅ **Git** installed
- ✅ A **Clerk** account (free) - [Sign up here](https://clerk.com)
- ✅ A **Supabase** account (free) - [Sign up here](https://supabase.com)
- ✅ A **code editor** (VS Code recommended)

---

## Step 1: Install Dependencies (5 minutes)

### 1.1: Open Terminal in Project Folder

```bash
cd d:\Office\recruitment-crm
```

### 1.2: Install Packages

```bash
pnpm install
```

**Wait for:** `Done in Xs using pnpm`

**Expected Output:**
```
Lockfile is up to date, resolution step is skipped
Packages: +XXX
++++++++++++++++++++++++++++++++++++++++++++++++++++++++
Done in 15.3s using pnpm
```

✅ **Step 1 Complete!**

---

## Step 2: Set Up Clerk Account (10 minutes)

### 2.1: Create Clerk Account

1. Go to https://clerk.com
2. Click **"Sign Up"**
3. Sign up with Google or email
4. Verify your email

### 2.2: Create New Application

1. Click **"Create Application"**
2. Choose **"Use Clerk's predefined templates"**
3. Select **"Email, password, passwordless"**
4. Name it: `Recruitment CRM`
5. Click **"Create application"**

### 2.3: Configure Sign-In Options

1. In left sidebar, click **"User & Authentication"**
2. Click **"Email"**
3. Enable:
   - ✅ **"Email address"**
   - ❌ Disable "Email link" (unless you want passwordless)
4. Click **"Save"**

### 2.4: Get Your API Keys

1. In left sidebar, click **"API Keys"**
2. You'll see two keys:
   - **Publishable key** (starts with `pk_test_`)
   - **Secret key** (starts with `sk_test_`)
3. **Copy both keys** - you'll need them in Step 4

### 2.5: Set Up Webhook (We'll configure it fully in Step 6)

1. In left sidebar, click **"Webhooks"**
2. Click **"Add Endpoint"**
3. For now, just note the page - we'll come back after starting the server

✅ **Step 2 Complete!** Keep Clerk tab open.

---

## Step 3: Set Up Supabase Database (10 minutes)

### 3.1: Create Supabase Account

1. Go to https://supabase.com
2. Click **"Start your project"** or **"Sign Up"**
3. Sign up with GitHub (recommended) or email

### 3.2: Create New Project

1. Click **"New Project"**
2. Fill in:
   - **Name:** `recruitment-crm`
   - **Database Password:** Create a strong password (SAVE THIS!)
   - **Region:** Choose closest to you (e.g., East Asia (Singapore))
3. Click **"Create new project"**

**Wait 2-3 minutes** for project to be created.

### 3.3: Get Your Supabase Credentials

1. In your project dashboard, click **Settings** (gear icon) in left sidebar
2. Click **"API"**
3. You'll see:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key (starts with `eyJ...`)
   - **service_role** key (starts with `eyJ...`) - ⚠️ Keep this secret!
4. **Copy all three** - you'll need them in Step 4

✅ **Step 3 Complete!** Keep Supabase tab open.

---

## Step 4: Configure Environment Variables (3 minutes)

### 4.1: Create `.env.local` File

1. In your project folder (`d:\Office\recruitment-crm`), find `.env.example`
2. Copy it and rename to `.env.local`

**Or run this command:**
```bash
copy .env.example .env.local
```

### 4.2: Edit `.env.local`

Open `.env.local` in your code editor and replace the values:

```env
# ===========================================
# CLERK CONFIGURATION
# ===========================================

# From Clerk Dashboard → API Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_ACTUAL_KEY_HERE
CLERK_SECRET_KEY=sk_test_YOUR_ACTUAL_KEY_HERE

# We'll set this in Step 6
CLERK_WEBHOOK_SECRET=whsec_temporary_will_update_later

# Clerk URLs (keep these as is)
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# ===========================================
# SUPABASE CONFIGURATION
# ===========================================

# From Supabase → Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_KEY_HERE

# Service role key (keep secret!)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_KEY_HERE
```

### 4.3: Replace Placeholders

Replace these with your actual keys:

| Placeholder | Where to Find |
|-------------|---------------|
| `pk_test_YOUR_ACTUAL_KEY_HERE` | Clerk → API Keys → Publishable key |
| `sk_test_YOUR_ACTUAL_KEY_HERE` | Clerk → API Keys → Secret key |
| `https://YOUR_PROJECT_ID.supabase.co` | Supabase → Settings → API → Project URL |
| `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_KEY_HERE` (anon) | Supabase → Settings → API → anon public |
| `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_KEY_HERE` (service) | Supabase → Settings → API → service_role |

✅ **Step 4 Complete!**

---

## Step 5: Run Database Schema (5 minutes)

### 5.1: Go to Supabase SQL Editor

1. In Supabase Dashboard, click **"SQL Editor"** in left sidebar
2. Click **"New Query"**

### 5.2: Copy the Schema

1. Open the file `supabase-schema.sql` in your project
2. **Select All** (Ctrl+A)
3. **Copy** (Ctrl+C)

### 5.3: Run the Schema

1. **Paste** into Supabase SQL Editor
2. Click **"Run"** button (or press Ctrl+Enter)
3. **Wait** for it to complete (30-60 seconds)

**Expected Output:**
```
SUCCESS. No rows returned
```

You might see multiple "SUCCESS" messages - that's normal!

### 5.4: Verify Tables Were Created

1. In Supabase, click **"Table Editor"** in left sidebar
2. You should see these tables:
   - ✅ `users`
   - ✅ `candidates`
   - ✅ `activity_log`
   - ✅ `import_presets`
   - ✅ `webhook_logs`

✅ **Step 5 Complete!**

---

## Step 6: Configure Clerk Webhook (5 minutes)

### 6.1: Start Development Server

In your terminal:

```bash
pnpm dev
```

**Wait for:** `Ready in XXXXms`

You should see:
```
✓ Compiled successfully
✓ Ready in 5.2s
```

### 6.2: Get Webhook URL

Your local webhook URL is:
```
http://localhost:3000/api/webhooks/clerk
```

**Note:** For production, you'll use your actual domain.

### 6.3: Configure Webhook in Clerk

1. Go to Clerk Dashboard → **Webhooks**
2. Click **"Add Endpoint"** (or click on existing one)
3. Fill in:
   - **Endpoint URL:** `http://localhost:3000/api/webhooks/clerk`
   - **Active:** ✅ Checked
4. **Select Events:**
   - ✅ `user.created`
   - ✅ `user.updated`
   - ✅ `user.deleted`
5. Click **"Create"** or **"Save"**

### 6.4: Get Webhook Secret

1. After creating the webhook, you'll see **"Signing Secret"**
2. It starts with `whsec_`
3. **Copy this secret**

### 6.5: Update `.env.local`

Open `.env.local` and replace:

```env
CLERK_WEBHOOK_SECRET=whsec_YOUR_ACTUAL_SECRET_HERE
```

### 6.6: Restart Dev Server

1. In terminal, press `Ctrl+C` to stop server
2. Run again: `pnpm dev`

✅ **Step 6 Complete!**

---

## Step 7: Make Yourself CEO (5 minutes)

This is the **ONLY SQL** you'll ever need to run manually!

### 7.1: Sign In to Your App

1. Open browser: http://localhost:3000
2. Click **"Sign In"**
3. Sign in with your email
4. Complete sign-in process

### 7.2: Run SQL to Make Yourself CEO

1. Go to Supabase → **SQL Editor** → **New Query**
2. Copy and paste this (replace with YOUR email):

```sql
-- Make yourself CEO - Super Admin
UPDATE public.users 
SET role = 'CEO', is_national = true 
WHERE email = 'YOUR-EMAIL@EXAMPLE.COM';  -- ← CHANGE THIS TO YOUR EMAIL!

-- Verify it worked
SELECT email, role, is_national FROM public.users 
WHERE email = 'YOUR-EMAIL@EXAMPLE.COM';  -- ← CHANGE THIS TO YOUR EMAIL!
```

3. Click **"Run"** (or Ctrl+Enter)

**Expected Output:**
```
SUCCESS
1 row returned
| email | role | is_national |
|-------|------|-------------|
| your-email@example.com | CEO | true |
```

### 7.3: Sign Out and Sign Back In

1. In your app, click your profile → **Sign Out**
2. Sign in again with same email
3. This refreshes your role

✅ **Step 7 Complete!** You're now CEO!

---

## Step 8: Test the System (5 minutes)

### 8.1: Access Admin Panel

1. Make sure you're signed in
2. Go to: http://localhost:3000/admin/users

**Expected:** You should see the User Management dashboard with:
- Stats cards (Total Users, CEOs, HR Managers, Recruiters)
- Users table (showing you)

✅ **If you see this, it's working!**

### 8.2: Test Webhook

1. Go to Clerk Dashboard → **Webhooks** → Your endpoint
2. Click **"Send Test Event"**
3. Check your terminal (where `pnpm dev` is running)

**You should see logs like:**
```
=== WEBHOOK RECEIVED ===
Headers received: { svix_id: '...', ... }
✅ Webhook signature verified
📬 Clerk webhook event: user.created
✅ Supabase connection OK
✅ User created successfully: { id: 'user_xxx', ... }
```

✅ **If you see success logs, webhook is working!**

### 8.3: Verify in Supabase

1. Go to Supabase → **SQL Editor**
2. Run:

```sql
SELECT COUNT(*) as total_users FROM public.users;
```

**Should show:** At least 1 (you!)

✅ **Step 8 Complete!** System is working!

---

## Step 9: Add Your First Recruiter (3 minutes)

Now let's add a recruiter using the admin panel (NO SQL!).

### 9.1: Go to Admin Panel

http://localhost:3000/admin/users

### 9.2: Click "+ Add User"

You'll see a popup form.

### 9.3: Fill the Form

```
Name: Test Recruiter
Email: test-recruiter@yourcompany.com  (use a real email)
Role: Recruiter
Region: NCR
National Access: ☐ (leave unchecked)
```

### 9.4: Click "Create User"

**What happens:**
1. User created in Clerk ✅
2. User created in Supabase ✅
3. Invitation email sent to the recruiter ✅

**Expected:** Green toast message: "User created successfully!"

### 9.5: Verify in Table

You should see the new recruiter in the users table.

✅ **Step 9 Complete!** You can now add all 50 recruiters!

---

## Troubleshooting

### Problem: "Missing svix headers"

**Solution:**
1. Check webhook is configured in Clerk
2. Make sure events are selected: `user.created`, `user.updated`, `user.deleted`
3. Restart dev server: `pnpm dev`

### Problem: "Failed to create user"

**Solution:**
1. Run the fix SQL in Supabase:

```sql
DROP POLICY IF EXISTS "users_insert_all" ON public.users;
CREATE POLICY "users_insert_all" ON public.users FOR INSERT WITH CHECK (true);
```

2. Restart dev server
3. Try again

### Problem: Can't access `/admin/users`

**Solution:**
1. Check your role in Supabase:

```sql
SELECT role FROM public.users WHERE email = 'your-email@example.com';
```

2. If not CEO, run again:

```sql
UPDATE public.users SET role = 'CEO', is_national = true 
WHERE email = 'your-email@example.com';
```

3. Sign out and sign back in

### Problem: Webhook not working locally

**Solution:** Use ngrok

```bash
# Install ngrok
npm install -g ngrok

# In a new terminal
ngrok http 3000

# Copy the ngrok URL (e.g., https://abc123.ngrok.io)
# Update Clerk webhook URL to: https://abc123.ngrok.io/api/webhooks/clerk
```

### Problem: TypeScript/Build Errors

**Solution:**

```bash
# Clean install
rm -rf node_modules .next pnpm-lock.yaml
pnpm install
pnpm build
```

---

## Next Steps

### ✅ System is Ready! Now What?

1. **Add 50 Recruiters:**
   - Go to `/admin/users`
   - Click "+ Add User" for each recruiter
   - Takes ~30 seconds per recruiter

2. **Set Up Regions:**
   - Assign recruiters to regions (NCR, Kolkata, Bangalore, Hyderabad)
   - Or give national access to HR managers

3. **Start Adding Candidates:**
   - Go to `/candidates`
   - Add candidates manually or import via Excel

4. **Monitor System:**
   - Check webhook logs in Supabase
   - View dashboard metrics

### 📖 Additional Documentation

| File | What's Inside |
|------|---------------|
| `CEO_SETUP_GUIDE.md` | Complete CEO powers and responsibilities |
| `USER_MANAGEMENT_GUIDE.md` | How to manage all users |
| `QUICK_REFERENCE.md` | Quick cheat sheet for daily tasks |
| `WEBHOOK_TROUBLESHOOTING.md` | Detailed webhook troubleshooting |

### 🎯 Daily Tasks as Admin

| Task | URL | Action |
|------|-----|--------|
| Add recruiter | `/admin/users` | Click "+ Add User" |
| Edit role | `/admin/users` | Click "Edit" → Change role |
| View candidates | `/candidates` | Browse and manage |
| View metrics | `/dashboard` | See performance |

---

## ✅ Final Checklist

Before you're done, make sure:

- [ ] Dependencies installed (`pnpm install`)
- [ ] Clerk account created and configured
- [ ] Supabase project created
- [ ] `.env.local` file configured with all keys
- [ ] Database schema run in Supabase
- [ ] Webhook configured in Clerk
- [ ] You made yourself CEO via SQL
- [ ] Admin panel accessible at `/admin/users`
- [ ] Test recruiter created successfully
- [ ] Webhook logs show success

---

## 🎉 Congratulations!

You've successfully set up the entire Recruitment CRM system!

**What you can do now:**
- ✅ Add unlimited recruiters via web UI
- ✅ Manage users without SQL
- ✅ Track candidates across regions
- ✅ Monitor system health

**Admin Panel:** http://localhost:3000/admin/users

**Need Help?** Check the troubleshooting section or the other documentation files.

---

**Good luck with your recruitment system!** 🚀
