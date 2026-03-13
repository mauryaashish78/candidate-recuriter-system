# Webhook Troubleshooting Guide

## Problem: Clerk Webhook Fails / Users Not Created in Supabase

### Root Cause Found
The Supabase `users` table was missing **INSERT policies**, which blocked the webhook from creating new users.

---

## ✅ Quick Fix (Do This First)

### Step 1: Run the Fix SQL Script

1. Go to Supabase Dashboard → **SQL Editor**
2. Click **New Query**
3. Copy and paste the content from `fix-users-policy.sql`
4. Click **Run**

This adds the missing INSERT policy for the `users` table.

### Step 2: Test the Fix

After running the fix script, it will:
- Insert a test user
- Show you the test user
- Delete the test user

If you see the test user in the output, **the fix worked!**

### Step 3: Test Webhook

1. Keep the dev server running: `pnpm dev`
2. In Clerk Dashboard, go to **Webhooks**
3. Click on your webhook endpoint
4. Click **Send Test Event**
5. Check your Next.js console for logs

You should see:
```
=== WEBHOOK RECEIVED ===
✅ Webhook signature verified
📬 Clerk webhook event: user.created
✅ Supabase connection OK
✅ User created successfully: { ... }
```

---

## 🔍 Debug Checklist

### 1. Verify Environment Variables

Check `.env.local` has correct values:

```env
CLERK_WEBHOOK_SECRET=whsec_SRca8YzcmZP1dkx3dGM3z9FyutmgigHF
NEXT_PUBLIC_SUPABASE_URL=https://okfbydwlcimfsunjryja.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **Common Issue**: Webhook secret must match exactly what's in Clerk Dashboard.

### 2. Verify Webhook Configuration in Clerk

1. Go to Clerk Dashboard → **Webhooks**
2. Check endpoint URL: `http://localhost:3000/api/webhooks/clerk`
3. Check events are selected:
   - ✅ `user.created`
   - ✅ `user.updated`
   - ✅ `user.deleted`
4. Check endpoint is **Active**

### 3. Check Webhook Logs in Clerk

1. In Clerk Dashboard → **Webhooks** → Your endpoint
2. Scroll down to **Recent Attempts**
3. Click on a failed attempt to see the error

**Common errors:**
- `400 Bad Request` → Missing svix headers (webhook misconfigured)
- `401 Unauthorized` → Wrong webhook secret
- `500 Internal Error` → Database error (check RLS policies)

### 4. Check Next.js Console Logs

With `pnpm dev` running, watch for webhook logs:

```
=== WEBHOOK RECEIVED ===
Headers received: { svix_id: '...', ... }
✅ Webhook signature verified
📬 Clerk webhook event: user.created
```

If you don't see these logs, the webhook isn't reaching your server.

### 5. Test Supabase Connection

Run this in Supabase SQL Editor:

```sql
-- Test manual insert (simulates webhook)
INSERT INTO public.users (id, email, name, role, region, is_national)
VALUES ('test_123', 'test@test.com', 'Test', 'Recruiter', NULL, false)
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;

-- Should return the test user
SELECT * FROM public.users WHERE id = 'test_123';

-- Clean up
DELETE FROM public.users WHERE id = 'test_123';
```

If this fails, RLS policies are still blocking inserts.

---

## 🛠️ Common Issues & Solutions

### Issue: "Missing svix headers"

**Cause**: Webhook not sending proper headers

**Solution**:
1. Delete webhook in Clerk
2. Create new webhook with correct URL
3. Make sure events are selected

### Issue: "Invalid signature"

**Cause**: Webhook secret doesn't match

**Solution**:
1. In Clerk Dashboard → Webhooks → Your endpoint
2. Copy the **Signing Secret**
3. Update `CLERK_WEBHOOK_SECRET` in `.env.local`
4. Restart dev server: `pnpm dev`

### Issue: "new row violates row-level security policy"

**Cause**: Missing INSERT policy on users table

**Solution**: Run `fix-users-policy.sql` in Supabase SQL Editor

### Issue: "relation 'public.users' does not exist"

**Cause**: Schema wasn't run

**Solution**: Run `supabase-schema.sql` in Supabase SQL Editor

### Issue: Webhook works in Clerk but no logs in Next.js

**Cause**: Webhook can't reach localhost

**Solution**: Use ngrok for local development:

```bash
# Install ngrok
npm install -g ngrok

# In a separate terminal
ngrok http 3000

# Update Clerk webhook URL to the ngrok URL
# Example: https://abc123.ngrok.io/api/webhooks/clerk
```

---

## 📋 Verification Steps

After fixing, verify everything works:

### 1. Check Policies in Supabase

```sql
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'users'
ORDER BY cmd;
```

Should show:
- `users_insert_all` | INSERT
- `users_read_all` | SELECT
- `users_update_all` | UPDATE
- `users_delete_all` | DELETE

### 2. Create Test User in Clerk

1. Go to Clerk Dashboard → **Users**
2. Click **Add user**
3. Fill in email and password
4. Click **Create user**

### 3. Verify User in Supabase

Within 5 seconds, check Supabase:

```sql
SELECT * FROM public.users 
ORDER BY created_at DESC 
LIMIT 1;
```

You should see the new user!

---

## 🎯 Still Not Working?

### Enable Detailed Logging

The webhook route already has debug logging enabled. Check your Next.js console for detailed logs.

### Manual User Creation

If webhook still fails, create user manually:

```sql
-- Get your Clerk user ID from Clerk Dashboard
-- (Users → Click user → Copy User ID)

INSERT INTO public.users (id, email, name, role, region, is_national)
VALUES (
  'user_xxxxx',              -- Clerk User ID
  'your@email.com',
  'Your Name',
  'HR_Manager',
  NULL,
  true
);
```

### Check Supabase Logs

1. Go to Supabase Dashboard → **Logs**
2. Filter by `ERROR`
3. Look for errors around the webhook time

### Contact Support

If all else fails:
- Clerk Support: https://clerk.com/support
- Supabase Support: https://supabase.com/support

---

## ✅ Success Indicators

You'll know it's working when:

1. ✅ Clerk webhook shows "Success" in Recent Attempts
2. ✅ Next.js console logs "User created successfully"
3. ✅ Supabase `users` table has the new user
4. ✅ You can sign in and see the dashboard

---

**Good luck!** 🎉
