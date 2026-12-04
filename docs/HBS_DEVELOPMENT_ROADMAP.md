# Haitian Business Summit (HBS) — Development Roadmap

**Version:** 1.0.0  
**Target Completion:** Production Ready  

---

## Phase 1 — Core Platform & Complete Application Lifecycles (COMPLETED)

### Milestone 1: Database Architecture & Entitlements Engine
- [x] Audit existing database schemas (`auth`, `events`, `organizations`, `booths`, `tickets`, `payments`, `content`).
- [x] Create missing database schema models in `backend/src/database/schema/`:
  - `applications.ts`: `speakerApplications`, `partnerApplications`, `sponsorshipPackages`, `sponsorshipApplications`, `volunteerApplications`, `volunteerShifts`, `projectSubmissions`, `youthApplications`, `communitySubmissions`.
  - `experiences.ts`: `vipExperiences`, `experienceBookings`, `b2bMeetings`.
  - `entitlements.ts`: `entitlements` table for granular access control.
- [x] Export schemas in `backend/src/database/schema/index.ts`.
- [x] Execute database migration/sync script against Supabase PostgreSQL (all 13 tables created & indexed).

### Milestone 2: Backend Modules, Services & Admin REST APIs
- [x] Create application management modules:
  - `speakers`: Public submission + Admin review/assign endpoints.
  - `partners`: Public submission + Admin review/approve endpoints.
  - `sponsors`: Package catalog + Application submission + Admin review/payment tracking.
  - `volunteers`: Public submission + Admin search/filter/shift assignment + Attendance tracking.
  - `projects`: Pitch submission + Evaluator scoring + Admin shortlist.
  - `experiences`: VIP experience & after-party booking + B2B meeting scheduling.
  - `entitlements`: User entitlement verification service.
- [x] Extend `PaymentsController` to handle `SPONSORSHIP`, `B2B_MEETING`, `VIP_EXPERIENCE`, and `WORKSHOP` with automatic entitlement issuance.
- [x] Wire all routes in `backend/src/routes/index.ts`.

### Milestone 3: Frontend Portals & Application Flows (Preserving Design System)
- [x] Add dedicated portals adhering to existing typography, colors, and layout:
  - `/roadshow`: 10-city interactive roadshow hub (Cap-Haïtien, Port-au-Prince, Les Cayes, Gonaïves, Jacmel, Jérémie, Hinche, Fort-Liberté, Port-de-Paix, Saint-Marc).
  - `/speakers`: Speaker directory & `/speakers/apply` application portal.
  - `/partners`: Partner directory & `/partners/apply` application portal.
  - `/sponsors`: Sponsorship packages tier comparison & `/sponsors/apply` application portal.
  - `/volunteer`: Volunteer program overview & `/volunteer/apply` application portal.
  - `/pitch`: Pitch Your Business & Project Submission portal.
  - `/experiences`: VIP experiences, executive dinners & after-parties catalog.
  - `/community`: Community development challenges & youth entrepreneurship submission.
- [x] Update Header and Footer navigation links to route seamlessly to all portals.
- [x] Update `frontend/src/i18n.tsx` with French and Haitian Creole translations for all new portals.

### Milestone 4: Comprehensive Administration Dashboard
- [x] Extend `/dashboard/admin` tabs to provide full lifecycle management:
  - **Overview** (Live metrics & revenue charts)
  - **Events** (Summit builder, thumbnail uploads, schedule manager)
  - **Exhibitors** (Verification reviews & booth allocations)
  - **Speakers** (Application reviews, shortlisting, session assignments)
  - **Partners** (Organization reviews, tier assignment, publishing)
  - **Sponsors** (Corporate commitments, invoice payment marking)
  - **Volunteers** (Candidate vetting, track assignment)
  - **Projects** (Pitch deck scoring 0-100, dealflow featuring)
  - **Visitors** (Real registered attendees directory)
  - **Tickets** (Issued QR digital passes & validation logs)
  - **Payments** (Server-authoritative transactions & reconciliation logs)
  - **Audit logs** (Tamper-evident administrative action history)
  - **Sponsors** (Package applications, invoice tracking, deliverable verification)
  - **Volunteers** (Application vetting, city/role assignment, shift scheduler)
  - **Projects / Pitch** (Founder submissions, evaluator scoring, pitch slots)
  - **Visitors** (Registered attendee registry & export)
  - **Tickets** (Pass registry & refunds)
  - **Payments** (Real-time financial ledger & reconciliation)
  - **Audit Logs** (Administrative action history)

### Milestone 5: User Workspace Integration & Multi-Role Access
- [ ] Update `/dashboard/visitor` with dynamic tabs:
  - My Tickets (HMAC QR passes)
  - My Applications (Real-time status tracking for Speaker, Volunteer, Partner, Pitch submissions)
  - My B2B Meetings & VIP Passes
  - Profile & Language Preferences
- [ ] Add dedicated Volunteer Dashboard view for approved volunteers (Assigned role, city, shift timetable, event briefings).

---

## Phase 2 — Advanced Business Features (Architecture Prepared)
- Automated B2B algorithm matching based on industry categories and buyer preferences.
- Accredited Investor Deal Room with encrypted NDA access for confidential financial models.
- Exhibitor lead capture QR badge scanning system.
- Advanced revenue analytics with cohort retention and city-by-city profitability analysis.

---

## Phase 3 — Permanent National Business Ecosystem
- HBS Business Academy (Masterclasses on-demand).
- Year-round HBS National Business Directory with verified supplier certifications.
- Annual Haitian Entrepreneurship Awards & Community Impact Tracker.
