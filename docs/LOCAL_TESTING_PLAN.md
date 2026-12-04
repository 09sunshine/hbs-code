# Haitian Business Summit (HBS) — Local QA & Testing Plan

**Document Version:** 1.0.0  
**Target Environment:** Local Full-Stack Development & Isolated Testing  
**Platforms Covered:** React 19 / Vite Frontend, Node.js / Express Backend, Supabase PostgreSQL, In-Memory Caching Engine, MonCash / PayPal Sandbox  

---

## 1. Executive Summary & Testing Objectives

This testing plan defines the comprehensive verification, quality assurance, API security audit, and performance benchmarking framework for the **Haitian Business Summit (HBS)** application. 

The primary objectives are:
1. **Frontend Preservation:** Verify all existing pages, forms, and responsive components without altering established UI/UX, typography, or brand palettes (`#800020`, `#0A1128`, `#FAF8F5`).
2. **End-to-End Authentication & RBAC:** Verify session management, Google OAuth callback contracts, email verification, and role-based permissions (`ADMIN`, `EXHIBITOR`, `VISITOR`).
3. **Application Lifecycles:** Verify end-to-end multi-city submissions for Keynote Speakers, Institutional Partners, Corporate Sponsors, Volunteers, Startups/Pitch Decks, Youth Innovation, and Civic Initiatives.
4. **Decoupled Access Entitlements:** Enforce strict business isolation ensuring summit tickets never grant automatic access to VIP Experiences, B2B Deal Lounges, or After-Parties without discrete entitlements.
5. **Tamper-Proof QR & Check-In:** Validate HMAC-SHA256 signature verification, timing-attack resistance, expiration checks, and single-use redemption.
6. **Sub-300ms API Latency:** Benchmark core endpoints to guarantee p95 response times under 300ms.
7. **Zero Fake Accounts:** Ensure persistent database state only contains authentic user accounts with zero mock or demo records.

---

## 2. Architecture & Environment Configuration

| Component | Local Config | Port / Protocol | Mock / Sandbox Status |
| :--- | :--- | :--- | :--- |
| **Frontend** | React 19 + Vite + Tailwind CSS v4 | `http://localhost:8443` | Live preview / HMR enabled |
| **Backend API** | Node.js (v25) + Express ESM | `http://localhost:5000` | REST API v1 |
| **Database** | Supabase Managed PostgreSQL | `ca-central-1` (TLS Pooler) | 13 Synchronized Tables |
| **Cache & Locks** | `MemoryCacheEngine` (Redis-compatible) | In-process memory store | Zero external Redis server dependency |
| **Payment: MonCash / Pay'm** | SolutionIP Sandbox Gateway | REST / Webhook | Live sandbox simulation |
| **Payment: PayPal** | PayPal Sandbox Orders v2 | REST / Webhook | Live sandbox simulation |
| **QR Signing** | HMAC-SHA256 cryptographic secret | 256-bit entropy | High-error-correction (Level H) |

---

## 3. Testing Scope & Methodology

### Domain 1: Authentication & Multi-Role Permissions
- **User Registration & Login:** Email/password creation, password hashing with bcrypt, JWT generation.
- **Admin Authentication:** Verification of authentic credentials (`duguepiterson@gmail.com`).
- **Rate Limiting:** Auth limiter verification (70 requests per 15-minute window).
- **Unauthorized Access:** Non-admin users attempting to access `/api/v1/admin/*` receive HTTP 403 Forbidden.

### Domain 2: Application Lifecycles & Administrative Approvals
- **Keynote Speakers:** Submission of speech proposals, topic categorization, admin review, status transition to `APPROVED`, and public catalog publishing.
- **Institutional Partners:** Submission of partnership proposals, scope of collaboration, admin review, and public listing.
- **Corporate Sponsorship:** 8 package tiers (Title, Platinum, Gold, Silver, Bronze, City, Youth, Innovation), corporate commitment, admin invoice verification.
- **Volunteers:** Multi-city track selection, skill allocation, shift assignment, and confirmation.
- **Pitch Your Business:** Entrepreneur funding deck submission, stage shortlisting, and 0–100 scoring matrix.
- **Youth & Civic Initiatives:** Student challenge entries and municipal infrastructure proposals.

### Domain 3: Payments, Ticketing & Entitlements
- **MonCash & PayPal Webhooks:** Idempotency verification, signature verification, duplicate webhook rejection.
- **Access Entitlement Decoupling:** Verification that a `SUMMIT_ACCESS` entitlement explicitly fails checks for `VIP_LOUNGE`, `B2B_MEETINGS`, and `AFTER_PARTY`.
- **Dynamic Currency Conversion:** Real-time exchange rate caching (`USD` to `HTG`) via external currency provider.

### Domain 4: QR Code Integrity & Check-In
- **Authentic Signature:** High-entropy HMAC-SHA256 generation.
- **Tamper Rejection:** Validation that modified attendee email, ticket code, or altered payload is rejected immediately.
- **Single-Use Check-In:** Concurrency lock ensures a ticket cannot be checked in more than once.

### Domain 5: Performance & Latency Benchmarks
- **p50, p95, p99 Percentile Calculations:** 20–50 consecutive iterations measured against live endpoints.
- **Database Connection Caching:** In-memory connection state caching to eliminate remote cross-region TLS handshake penalties.
- **Threshold Enforcement:** Automated test failure if p95 exceeds 300ms.

---

## 4. Test Execution Commands

```bash
# 1. Run Complete Backend Automated Vitest Suite (61 tests across 14 test files)
npm --prefix backend run test

# 2. Run Latency Benchmarks (Target: p95 <= 300ms)
npx --prefix backend vitest run tests/performance/api-benchmarks.test.ts

# 3. Run Security & QR Tamper Tests
npx --prefix backend vitest run tests/security/qr-tamper.security.test.ts tests/security/csrf.security.test.ts tests/security/rate-limit.security.test.ts

# 4. Verify Frontend Production Build & TypeScript Typecheck
npm --prefix frontend run build
node frontend/node_modules/typescript/bin/tsc --project frontend/tsconfig.json --noEmit
```
