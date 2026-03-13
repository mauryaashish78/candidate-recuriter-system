-- ============================================================
-- QUICK START: CREATE FIRST USER MANUALLY
-- Run this in Supabase SQL Editor if webhook isn't working
-- ============================================================

-- Step 1: Get your Clerk User ID from Clerk Dashboard
-- Go to Users > Click on your user > Copy the User ID (user_xxxxx)

-- Step 2: Insert your user manually
-- Replace the values below with your actual Clerk user ID and email
INSERT INTO public.users (id, email, name, role, region, is_national)
VALUES (
  'user_2abc123xyz',           -- ← Replace with your Clerk User ID
  'your@email.com',            -- ← Replace with your email
  'Your Name',                 -- ← Replace with your name
  'HR_Manager',                -- Start as HR Manager
  NULL,                        -- No specific region
  true                         -- National access (all regions)
)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  region = EXCLUDED.region,
  is_national = EXCLUDED.is_national;

-- Step 3: Verify user was created
SELECT id, email, name, role, region, is_national, created_at 
FROM public.users 
WHERE email = 'your@email.com';  -- ← Replace with your email

-- ============================================================
-- ALTERNATIVE: Use the helper function
-- ============================================================

SELECT public.sync_clerk_user(
  'user_2abc123xyz',           -- ← Your Clerk User ID
  'your@email.com',            -- ← Your email
  'Your Name',                 -- ← Your name
  'HR_Manager',                -- Role
  NULL,                        -- Region (NULL = all regions)
  true                         -- Is national (can access all regions)
);

-- ============================================================
-- TROUBLESHOOTING
-- ============================================================

-- Check if user exists in Supabase
SELECT COUNT(*) as user_count FROM public.users;

-- View all users
SELECT id, email, name, role, region, is_national 
FROM public.users 
ORDER BY created_at DESC;

-- Update an existing user to HR Manager
UPDATE public.users 
SET role = 'HR_Manager', is_national = true 
WHERE email = 'your@email.com';  -- ← Replace with your email

-- Delete a user (if needed to start fresh)
-- ⚠️ Only do this if you want to remove the user
DELETE FROM public.users WHERE email = 'your@email.com';

-- ============================================================
-- AFTER RUNNING THIS SCRIPT
-- ============================================================
-- 1. Sign out and sign back in to refresh permissions
-- 2. You should now have access to the dashboard
-- 3. You can create candidates and manage the system
