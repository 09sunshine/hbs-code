# HBS Multi-Role Authentication, RBAC & Performance Guide

## Overview
The Haitian Business Summit (HBS) platform supports a unified multi-role authentication and authorization architecture backed by PostgreSQL (Supabase), Express middleware, and React/Vite frontend workspaces while preserving the existing HBS design system.

## Single Administrator Invariant
- **Designated Platform Administrator:** `duguepiterson@gmail.com` (`ADMIN`).
- Public registration (`POST /api/v1/auth/sign-up/email`), role applications (`POST /api/v1/roles/apply`), Google OAuth provisioning, and Admin direct role grants strictly **forbid** creating, requesting, or assigning a second `ADMIN` or `SUPER_ADMIN` account.
- All `/api/v1/admin/*` endpoints verify both database role membership (`ADMIN`) and the single-admin email guard via `requireRole(["ADMIN"])` (`backend/src/middleware/rbac.middleware.ts`).

## Supported Ecosystem Roles
Every user receives baseline **`VISITOR`** access on sign-up or first-time Google OAuth login, and can hold multiple approved roles simultaneously via `user_roles`:
1. `ADMIN` (Single designated administrator only)
2. `VISITOR` (Default attendee role — passes, B2B requests, VIP experiences)
3. `EXHIBITOR` (Business showcase, products, booth reservations)
4. `SPEAKER` (Keynote, panel, and masterclass speakers)
5. `FOUNDER` (Startup founders and business pitch applicants)
6. `INVESTOR` (Accredited investors accessing vetted deal flow)
7. `PARTNER` (Institutional, chamber, NGO, and academic partners)
8. `SPONSOR` (Commercial sponsorship package patrons)
9. `VOLUNTEER` (City summit volunteers & field protocol teams)
10. `B2B_PARTICIPANT` (Trade matchmaking buyers and suppliers)
11. `YOUTH` (HBS Youth Innovation Challenge & mentorship cohorts)
12. `COMMUNITY_REP` (Municipal & civic development roundtables)
13. `MEDIA` (Accredited press, broadcast, and editorial coverage)

## Google OAuth Role Provisioning Flow
1. **First-Time Google Login:** `AuthController.resolveOrProvisionGoogleUser` creates a single user account assigned **only `VISITOR`** in `users` and `user_roles` (regardless of any query parameter).
2. **Existing Users (Email/Password or Google):** Logging in with Google looks up the user by email, links the Google provider in `accounts` if absent, verifies `users.status !== 'suspended'`, merges all active roles from `user_roles`, and **never** resets or downgrades existing roles back to `VISITOR`.

## Role Application Lifecycle & Multi-Role Workspace Switching
- **User APIs (`/api/v1/roles`):**
  - `GET /catalog` — Applicable roles catalog (`ADMIN` excluded)
  - `GET /me` — Current user's assigned roles, `role_applications`, and `role_profiles`
  - `POST /apply` — Submit a role application (`pending`), preventing duplicates via partial unique index `role_apps_unique_active_idx`
  - `PUT /applications/:id/withdraw` — Withdraw caller's own active application
  - `PUT /profiles/:roleName` — Save role-specific directory metadata
  - `POST /switch` — Switch active workspace context only to an already-approved role on the caller's account
- **Admin Governance APIs (`/api/v1/admin`):**
  - `GET /role-applications` & `PUT /role-applications/:id/decision` (`approved` | `rejected` | `under_review`)
  - `GET /users`, `POST /users/:userId/roles/grant`, `POST /users/:userId/roles/revoke`, `PUT /users/:userId/status` (`active` | `suspended`)
  - `GET /role-audit-logs`

## Database Schema & Migration
- Forward migration & RLS script: `backend/src/database/migrations/sync_multi_role_auth.ts`
- Run migration against Supabase:
  ```bash
  npx --prefix backend tsx backend/src/database/migrations/sync_multi_role_auth.ts
  ```
- Exported `ROLLBACK_MIGRATION_SQL` in the same file cleanly reverts `role_audit_logs`, `role_profiles`, `role_applications`, `user_roles.assigned_*`, and `users.status`.

## Performance & Caching Optimizations
- Remote DB connection health check cached for 60s with background keep-alive (`backend/src/config/database.ts`), eliminating per-request `SELECT 1` WAN overhead.
- `auth/sign-in/email`: Single `LEFT JOIN` query (`users` + `accounts`) run concurrently with `user_roles` lookup and background rehash from legacy cost-12 bcrypt to cost-10.
- Short-TTL `redisClient` (in-memory) caching for `/auth/me` (`auth:user:<id>`), `/exhibitors`, `/admin/analytics/overview`, `/admin/analytics/revenue` with `Promise.all` concurrent SQL aggregation and versioned invalidation (`cache:v:*`).
- Frontend `apiRequest` GET cache (45s TTL) + in-flight request deduplication with automatic invalidation on mutations (`frontend/src/api/client.ts`).
