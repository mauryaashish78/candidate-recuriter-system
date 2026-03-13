# 👥 User Management Guide

## ✅ NO MORE SQL SCRIPTS NEEDED!

You can now manage all 50+ recruiters through a **web interface** - no database access required.

---

## 🎯 Quick Start: Add a New Recruiter

### Method 1: Admin Dashboard (Recommended)

1. **Go to Admin Panel**
   - Navigate to: `http://localhost:3000/admin/users`
   - Or click "User Management" in the navbar (if you're admin)

2. **Click "+ Add User"**

3. **Fill in the form:**
   - Name: `John Doe`
   - Email: `john@company.com`
   - Role: Recruiter / HR Manager / CEO
   - Region: Select region (or leave blank for national)
   - National Access: Check if they can access all regions

4. **Click "Create User"**

5. **Done!** 
   - User is created in Clerk
   - User is created in Supabase
   - Invitation email is sent to the user
   - User can sign in immediately

---

## 📋 Managing Users

### View All Users
- Go to `/admin/users`
- See total count, roles breakdown
- View table with all users

### Edit User
1. Click **"Edit"** button on any user row
2. Change role, region, or national access
3. Click **"Save Changes"**

### Delete User
1. Click **"Delete"** button
2. Confirm deletion
3. User is removed from system

### Re-sync User
If webhook failed and user data is out of sync:
1. Click **"Re-sync"** button
2. User data is refreshed from Clerk

---

## 🔐 Access Control

### Who Can Access Admin Panel?

Only these roles can access `/admin/users`:
- **CEO** - Full access
- **HR_Manager** - Full access

**Recruiter** role users will be redirected to dashboard.

### How to Make Someone Admin

1. Go to `/admin/users`
2. Find the user
3. Click **"Edit"**
4. Change Role to **"HR Manager"** or **"CEO"**
5. Save

---

## 🌍 Regional Access

### Understanding Regions

| Setting | Access |
|---------|--------|
| **Region: NCR** | Can see candidates in NCR region only |
| **Region: Kolkata** | Can see candidates in Kolkata region only |
| **National Access: ✅** | Can see ALL candidates (all regions) |

### Examples

**Recruiter - NCR:**
- Role: Recruiter
- Region: NCR
- National: No
- → Sees only candidates assigned to them in NCR

**HR Manager - National:**
- Role: HR_Manager
- Region: (any or null)
- National: Yes ✅
- → Sees ALL candidates in ALL regions

**HR Manager - Specific Region:**
- Role: HR_Manager
- Region: Kolkata
- National: No
- → Sees candidates in Kolkata region only

---

## 🔄 How It Works

### User Creation Flow

```
Admin creates user in dashboard
         ↓
1. API creates user in Clerk
         ↓
2. API creates user in Supabase
         ↓
3. Invitation email sent
         ↓
4. User receives email → Sets password → Signs in
```

### Fallback: If Webhook Fails

If Clerk webhook fails (e.g., network issue):

1. User still created in Clerk ✅
2. Supabase insert might fail ❌
3. **Automatic rollback:** Clerk user is deleted
4. Admin sees error message
5. Can retry or use "Re-sync" button

### Manual Sync (Emergency)

If something goes wrong:

```bash
# Call sync API manually
curl -X POST http://localhost:3000/api/users/sync \
  -H "Content-Type: application/json" \
  -d '{"clerkUserId": "user_2abc123xyz"}'
```

Or just click **"Re-sync"** in the admin panel!

---

## 📊 Bulk Operations

### Import Multiple Recruiters

For adding 50 recruiters at once, use the API:

```typescript
// Example: Bulk create users
const recruiters = [
  { name: 'John', email: 'john@company.com', region: 'NCR' },
  { name: 'Jane', email: 'jane@company.com', region: 'Kolkata' },
  // ... more recruiters
]

for (const recruiter of recruiters) {
  await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...recruiter,
      role: 'Recruiter',
      is_national: false,
    }),
  })
}
```

### CSV Import (Future Feature)

Coming soon: Upload CSV file with recruiter details

---

## 🛠️ API Endpoints

### Create User
```http
POST /api/users
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@company.com",
  "role": "Recruiter",
  "region": "NCR",
  "is_national": false
}
```

### Get All Users
```http
GET /api/users
```

### Sync User (Fallback)
```http
POST /api/users/sync
Content-Type: application/json

{
  "clerkUserId": "user_2abc123xyz"
}
```

---

## 🎨 Admin Dashboard Features

### Current Features
- ✅ View all users
- ✅ Add new users
- ✅ Edit user roles/regions
- ✅ Delete users
- ✅ Re-sync users
- ✅ Stats overview

### Coming Soon
- ⏳ Bulk import (CSV)
- ⏳ User activity logs
- ⏳ Webhook status monitoring
- ⏳ Email invitations management

---

## 🔧 Troubleshooting

### User Can't Sign In

**Problem:** User says "account doesn't exist"

**Solution:**
1. Check if user exists in `/admin/users`
2. If not, create them again
3. Make sure invitation was sent
4. Ask user to check spam folder

### User Has Wrong Role/Region

**Solution:**
1. Go to `/admin/users`
2. Click **"Edit"** on the user
3. Update role/region
4. Save
5. User needs to sign out and back in

### Webhook Failed

**Check Status:**
1. Go to Clerk Dashboard → Webhooks
2. Check "Recent Attempts"
3. Look for failures

**Fix:**
1. Click **"Re-sync"** on the user in admin panel
2. Or check webhook configuration

### User Count Mismatch

**Problem:** Clerk shows 50 users, Supabase shows 48

**Solution:**
1. Go to `/admin/users`
2. Identify missing users
3. Click **"Re-sync"** on each
4. Or run bulk sync (see API docs)

---

## 📖 Best Practices

### 1. Use Admin Dashboard
✅ Always use `/admin/users` instead of SQL scripts

### 2. Set Roles Immediately
✅ Assign role/region when creating user
✅ Don't leave users as default "Recruiter" if they're managers

### 3. Use National Access Wisely
✅ Give national access only to HR Managers and CEOs
✅ Recruiters should have specific regions

### 4. Monitor User Count
✅ Regularly check user count matches between Clerk and Supabase
✅ Use stats in admin dashboard

### 5. Clean Up Inactive Users
✅ Delete users who left the company
✅ Prevents unauthorized access

---

## 🎯 Summary

| Task | How To |
|------|--------|
| Add recruiter | `/admin/users` → "+ Add User" |
| Change role | `/admin/users` → "Edit" → Update role |
| Give national access | `/admin/users` → "Edit" → Check "National Access" |
| Remove recruiter | `/admin/users` → "Delete" |
| Fix sync issues | `/admin/users` → "Re-sync" |

---

**No more SQL scripts! 🎉**

Everything is now managed through a beautiful web interface.

**Access the admin panel:** `http://localhost:3000/admin/users`
