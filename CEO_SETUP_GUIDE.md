# 👑 CEO Setup Guide - Make Yourself Super Admin

## Role Hierarchy

```
👑 CEO (Super Admin)
   └─ 📋 HR_Manager (Regional Admin)
      └─ 👤 Recruiter (Standard User)
```

---

## 🎯 Make Yourself CEO (5 minutes)

### Step 1: Sign In

1. Go to http://localhost:3000
2. Click **Sign In**
3. Sign in with your email

### Step 2: Run SQL to Make Yourself CEO

**This is the ONLY SQL you'll ever need to run!**

1. Go to **Supabase Dashboard** → **SQL Editor**
2. Click **New Query**
3. Copy and paste this (replace with YOUR email):

```sql
-- ============================================================
-- MAKE YOURSELF CEO - SUPER ADMIN
-- Replace 'your-email@example.com' with YOUR actual email
-- ============================================================

UPDATE public.users 
SET role = 'CEO', is_national = true 
WHERE email = 'your-email@example.com';  -- ← CHANGE THIS!

-- Verify
SELECT email, role, is_national, region 
FROM public.users 
WHERE email = 'your-email@example.com';  -- ← CHANGE THIS!
```

4. Click **Run** (or Ctrl+Enter)

**Expected Result:**
```
SUCCESS
1 row returned
| email | role | is_national | region |
|-------|------|-------------|--------|
| your-email@example.com | CEO | true | null |
```

### Step 3: Sign Out and Sign Back In

1. Click your profile icon → **Sign Out**
2. Sign in again with same email
3. Your role is now updated

### Step 4: Access Admin Panel

Navigate to: **http://localhost:3000/admin/users**

✅ **You should now see the full admin dashboard!**

---

## 👑 CEO Powers (Super Admin)

As CEO, you can:

### User Management
- ✅ Add new users (recruiters, HR managers)
- ✅ Edit any user's role, region, permissions
- ✅ Delete users
- ✅ Promote others to HR Manager or CEO
- ✅ View all users in system

### Candidate Management
- ✅ View ALL candidates (all regions)
- ✅ Assign/unassign candidates to recruiters
- ✅ Change candidate status
- ✅ View all candidate data

### System Access
- ✅ Access to `/admin/users` - User management
- ✅ Access to `/dashboard` - Full metrics
- ✅ Access to `/candidates` - All candidates
- ✅ Access to `/import` - Bulk import
- ✅ View all activity logs
- ✅ Manage import presets

---

## 📋 Make Others Admin (HR Managers)

Once you're CEO, you can make others admin via web UI:

### Method 1: Via Admin Dashboard

1. Go to http://localhost:3000/admin/users
2. Find the user
3. Click **"Edit"**
4. Change Role to **"HR Manager"**
5. (Optional) Check "National Access" if they should see all regions
6. Click **"Save Changes"**
7. ✅ Done!

### Method 2: When Creating New User

1. Click **"+ Add User"**
2. Fill in details
3. Select Role: **"HR Manager"**
4. Click **"Create User"**
5. ✅ Done!

---

## 🎯 Promote Someone to CEO

You can make others CEO too:

1. Go to `/admin/users`
2. Click **"Edit"** on the user
3. Change Role to **"CEO"**
4. Check **"National Access"** (automatic for CEO)
5. Click **"Save Changes"**
6. ✅ Now they're also Super Admin!

---

## 🔐 Role Comparison

| Feature | CEO | HR_Manager | Recruiter |
|---------|-----|------------|-----------|
| **User Management** | ✅ Full | ✅ Full | ❌ None |
| **View All Candidates** | ✅ All | ✅ Regional/National | ❌ Assigned Only |
| **Edit Candidates** | ✅ All | ✅ Regional | ✅ Assigned Only |
| **Delete Users** | ✅ Yes | ✅ Yes | ❌ No |
| **Promote Users** | ✅ Any Role | ✅ To HR Manager | ❌ No |
| **View Logs** | ✅ All | ✅ All | ❌ Own Only |
| **National Access** | ✅ Always | ✅ Optional | ❌ Never |
| **Admin Dashboard** | ✅ Full | ✅ Full | ❌ Redirected |

---

## 🛠️ Common CEO Tasks

### Add New Recruiter
```
1. Go to /admin/users
2. Click "+ Add User"
3. Fill: Name, Email, Role: Recruiter, Region
4. Click "Create User"
```

### Promote Recruiter to HR Manager
```
1. Go to /admin/users
2. Click "Edit" on recruiter
3. Change Role to "HR Manager"
4. Click "Save Changes"
```

### Give Regional Access
```
1. Go to /admin/users
2. Click "Edit" on user
3. Select Region (NCR/Kolkata/Bangalore/Hyderabad)
4. OR check "National Access" for all regions
5. Click "Save Changes"
```

### Remove User
```
1. Go to /admin/users
2. Click "Delete" on user
3. Confirm deletion
```

---

## 📊 CEO Dashboard Views

### Stats You Can See

At `/admin/users`:
- Total Users
- CEO Count
- HR Manager Count
- Recruiter Count

At `/dashboard`:
- Total Candidates
- New Candidates
- Interested Candidates
- Conversion Rates
- Region Performance
- Source Performance
- Recruiter Performance

---

## 🔒 Security Notes

### CEO Best Practices

1. **Limit CEO Accounts**
   - Only 1-2 people should be CEO
   - Usually founder/owner only

2. **Use HR Managers for Operations**
   - Promote trusted staff to HR Manager
   - They can manage day-to-day operations
   - You retain oversight

3. **Recruiters Stay Regional**
   - Keep recruiters on specific regions
   - Prevents data overload
   - Better focus

4. **Audit Regularly**
   - Check `/admin/users` monthly
   - Remove inactive users
   - Review role assignments

---

## 🎯 Quick Reference

### Your CEO Email
```
Email: your-email@example.com
Role: CEO
Access: Full (All regions, all users, all features)
```

### Admin Panel URL
```
http://localhost:3000/admin/users
```

### Make Someone CEO
```sql
UPDATE public.users 
SET role = 'CEO', is_national = true 
WHERE email = 'their-email@example.com';
```

### Make Someone HR Manager
```sql
UPDATE public.users 
SET role = 'HR_Manager', is_national = true 
WHERE email = 'their-email@example.com';
```

### Demote to Recruiter
```sql
UPDATE public.users 
SET role = 'Recruiter', region = 'NCR', is_national = false 
WHERE email = 'their-email@example.com';
```

---

## ✅ Checklist

- [ ] Signed in to your account
- [ ] Ran SQL to make yourself CEO
- [ ] Signed out and back in
- [ ] Accessed `/admin/users`
- [ ] Verified you can see all users
- [ ] Tested adding a user
- [ ] Ready to manage system!

---

**🎉 You're now the CEO/Super Admin!**

No more SQL needed after this. Everything is managed via web UI.

**Start managing:** http://localhost:3000/admin/users
