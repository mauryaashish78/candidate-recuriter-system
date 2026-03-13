# 🚀 START HERE - Complete Setup in 10 Minutes

## 📌 You Want To: Add 50 Recruiters Without SQL

**Solution:** Use the admin dashboard at `/admin/users`

**But first:** Make yourself CEO (5 minutes, one-time SQL)

---

## ⚡ Quick Setup (Do This Once)

### 1. Sign In (1 minute)
```
1. Go to http://localhost:3000
2. Click "Sign In"
3. Sign in with your email
```

### 2. Make Yourself CEO (2 minutes)

**Go to Supabase** → **SQL Editor** → **New Query**

**Run this** (replace with YOUR email):

```sql
-- Make yourself CEO - Super Admin
UPDATE public.users 
SET role = 'CEO', is_national = true 
WHERE email = 'YOUR-EMAIL@EXAMPLE.COM';  -- ← CHANGE THIS!

-- Verify it worked
SELECT email, role, is_national FROM public.users 
WHERE email = 'YOUR-EMAIL@EXAMPLE.COM';  -- ← CHANGE THIS!
```

**Click Run** ✅

**Expected:** Shows `role: CEO, is_national: true`

### 3. Sign Out & Back In (1 minute)
```
1. Sign out from app
2. Sign in again
3. Go to http://localhost:3000/admin/users
```

✅ **Done! You're now CEO with full access!**

---

## 🎯 Now Add 50 Recruiters (No SQL!)

### For Each Recruiter:

```
1. Go to http://localhost:3000/admin/users
2. Click "+ Add User"
3. Fill form:
   - Name: John Doe
   - Email: john@company.com
   - Role: Recruiter
   - Region: NCR (or their region)
4. Click "Create User"
5. ✅ Done! (30 seconds per recruiter)
```

**Total time for 50 recruiters:** ~25 minutes

---

## 📋 Common Tasks

| Task | How To | Time |
|------|--------|------|
| Add recruiter | `/admin/users` → "+ Add User" | 30 sec |
| Make someone HR Manager | `/admin/users` → "Edit" → Change role | 10 sec |
| Change region | `/admin/users` → "Edit" → Select region | 10 sec |
| Remove user | `/admin/users` → "Delete" | 5 sec |

---

## 🔐 Your Role: CEO (Super Admin)

**You can:**
- ✅ Add/edit/delete any user
- ✅ Promote others to HR Manager or CEO
- ✅ View ALL candidates (all regions)
- ✅ Access all features

**HR Managers can:**
- ✅ Add/edit/delete users
- ✅ View candidates in their region
- ✅ Manage recruiters

**Recruiters can:**
- ✅ View only assigned candidates
- ✅ Update candidate status
- ❌ Cannot access admin panel

---

## 📖 Full Guides

| File | What's Inside |
|------|---------------|
| `CEO_SETUP_GUIDE.md` | Complete CEO setup & powers |
| `USER_MANAGEMENT_GUIDE.md` | How to manage all users |
| `QUICK_REFERENCE.md` | Quick cheat sheet |

---

## 🛠️ If Something Breaks

### Webhook Not Creating Users

**Fix:**
```sql
-- Run in Supabase SQL Editor
DROP POLICY IF EXISTS "users_insert_all" ON public.users;
CREATE POLICY "users_insert_all" ON public.users FOR INSERT WITH CHECK (true);
```

### Can't Access Admin Panel

**Check your role:**
```sql
SELECT role FROM public.users WHERE email = 'your-email@example.com';
```

**Should say:** `CEO`

**If not, run again:**
```sql
UPDATE public.users SET role = 'CEO', is_national = true 
WHERE email = 'your-email@example.com';
```

---

## ✅ Checklist

- [ ] Run SQL to make yourself CEO
- [ ] Sign out and back in
- [ ] Access `/admin/users`
- [ ] Tested adding one user
- [ ] Start adding 50 recruiters!

---

**🎉 You're ready!**

**Admin Panel:** http://localhost:3000/admin/users

**No more SQL after the initial CEO setup!**
