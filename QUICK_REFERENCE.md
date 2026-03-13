# 🚀 Quick Reference: User Management

## 📌 Adding a New Recruiter (30 seconds)

```
1. Go to http://localhost:3000/admin/users
2. Click "+ Add User"
3. Fill in:
   - Name: John Doe
   - Email: john@company.com
   - Role: Recruiter
   - Region: NCR (or their region)
4. Click "Create User"
5. ✅ Done! User gets invitation email
```

---

## 🎯 Common Tasks

| Task | URL | Action |
|------|-----|--------|
| **Add User** | `/admin/users` | Click "+ Add User" |
| **Edit Role** | `/admin/users` | Click "Edit" → Change role → Save |
| **Delete User** | `/admin/users` | Click "Delete" → Confirm |
| **Fix Sync** | `/admin/users` | Click "Re-sync" |
| **View All** | `/admin/users` | Just open the page |

---

## 🔐 Admin Access

**Who can access `/admin/users`?**
- ✅ CEO
- ✅ HR_Manager
- ❌ Recruiter (redirected to dashboard)

**Make someone admin:**
1. Go to `/admin/users`
2. Click "Edit" on their profile
3. Change Role to "HR Manager"
4. Save

---

## 🌍 Regional Access

| Role | Region | National | Can See |
|------|--------|----------|---------|
| Recruiter | NCR | No | NCR candidates only (assigned to them) |
| HR Manager | Any | Yes ✅ | ALL candidates (all regions) |
| HR Manager | Kolkata | No | Kolkata candidates only |
| CEO | Any | Yes ✅ | ALL candidates (all regions) |

---

## 🛠️ If Something Goes Wrong

### Webhook Failed
```
1. Check Clerk Dashboard → Webhooks
2. Run fix-users-policy.sql in Supabase
3. Use "Re-sync" button in admin panel
```

### User Can't Sign In
```
1. Check user exists in /admin/users
2. Resend invitation from Clerk Dashboard
3. Or delete and recreate user
```

### Data Out of Sync
```
1. Go to /admin/users
2. Click "Re-sync" on affected users
```

---

## 📊 Quick Stats

```sql
-- Total users
SELECT COUNT(*) FROM public.users;

-- Users by role
SELECT role, COUNT(*) FROM public.users GROUP BY role;

-- Recent webhook failures
SELECT * FROM public.webhook_failures LIMIT 10;
```

---

## 📁 Important Files

| File | Purpose |
|------|---------|
| `fix-users-policy.sql` | Fix webhook issues |
| `supabase-webhook-logs.sql` | Add monitoring |
| `USER_MANAGEMENT_GUIDE.md` | Full documentation |

---

## 🎯 URLs

- **Admin Panel:** `http://localhost:3000/admin/users`
- **Dashboard:** `http://localhost:3000/dashboard`
- **Sign In:** `http://localhost:3000/sign-in`

---

## ✅ Checklist for New Recruiters

- [ ] Create user in `/admin/users`
- [ ] Set correct role (Recruiter/HR Manager)
- [ ] Assign region
- [ ] Check "National Access" if needed
- [ ] User receives invitation email
- [ ] User signs in and verifies account

---

**💡 Tip:** Bookmark `/admin/users` for quick access!

**🎉 No SQL scripts needed anymore!**
