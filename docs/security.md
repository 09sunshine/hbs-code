# Haitian Business Summit — Security Architecture & OWASP Baseline

## 1. Compliance Baseline
HBS implements defense in depth based on the **OWASP Application Security Verification Standard (ASVS 4.0)** and addresses the **OWASP API Security Top 10 (2023)**.

---

## 2. Threat Vector Countermeasures

| Vulnerability Category | Mitigation Architecture | Verification Test |
|---|---|---|
| **API1:2023 Broken Object Level Auth (IDOR)** | Ownership validation in service layer (`booth.organizationId === req.user.orgId`, `ticket.userId === req.user.id`). | `tests/security/owasp.security.test.ts` |
| **API2:2023 Broken Authentication** | Better Auth session engine with HttpOnly, Secure, SameSite=Lax cookies. Brute-force throttling (5 attempts / 15 min). | `tests/unit/auth.middleware.test.ts` |
| **API3:2023 Broken Object Property Level Auth** | Strict Zod input schemas stripping undocumented fields; role-based field sanitization. | `src/middleware/validation.middleware.ts` |
| **API4:2023 Unrestricted Resource Consumption** | Distributed Redis rate limiters: General (120 req/min), Auth (10 req/15min), Scan (60 req/min). | `src/middleware/rate-limiter.middleware.ts` |
| **API5:2023 Broken Function Level Auth (RBAC)** | Role validation middleware (`requireRole`) checking database permissions. `SUPER_ADMIN` segregation. | `tests/security/owasp.security.test.ts` |
| **API6:2023 Unrestricted Access to Sensitive Business Flows** | Distributed locks via Redis (`LockService.withLock`) preventing race condition double-booking. | `tests/unit/lock.service.test.ts` |
| **API7:2023 Server Side Request Forgery (SSRF)** | Explicit gateway client whitelist (`plopplop.solutionip.app`, `api-m.paypal.com`). | `src/integrations/payments/` |
| **API8:2023 Security Misconfiguration** | Helmet security headers (CSP, HSTS 1 year, nosniff, frameguard SAMEORIGIN). | `tests/security/owasp.security.test.ts` |
| **API9:2023 Improper Inventory Management** | Versioned routes under `/api/v1`, OpenAPI documentation. | `src/docs/swagger.ts` |
| **API10:2023 Unsafe Consumption of APIs** | Webhook HMAC-SHA256 signature verification with `crypto.timingSafeEqual`. | `tests/integration/payments.api.test.ts` |

---

## 3. Cryptographic Ticket Validation (Anti-Counterfeiting)
Tickets are not stored as plain numeric IDs in QR codes. Each ticket contains:
1. Base64URL encoded payload: `{ ticketCode, eventId, attendeeEmail, issuedAt }`.
2. HMAC-SHA256 signature generated with server-side private `QR_SIGNING_SECRET`.
3. Check-in scanner validates signature via constant-time comparison before database check.
4. Distributed mutex lock ensures duplicate simultaneous scans cannot redeem a single pass twice.

---

## 4. File Upload Hardening
* Whitelist of allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
* Magic byte file header inspection preventing `.php` or executable disguise.
* Maximum file size: 5MB for photos, 10MB for documents.
* Randomized UUID filenames preventing path traversal and directory overwrite.

