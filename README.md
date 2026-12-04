# Haitian Business Summit (HBS) — Full-Stack Platform

[![Tests](https://img.shields.io/badge/Tests-21%2F21%20Passing-success.svg)](#automated-testing)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7%20Strict-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22%20LTS-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/ORM-Drizzle-C5F74F.svg)](https://orm.drizzle.team/)
[![Security](https://img.shields.io/badge/Security-OWASP%20ASVS-orange.svg)](#security-architecture)

The **Haitian Business Summit (HBS)** is a high-performance, enterprise-grade full-stack event and exhibition management platform. It connects Haitian enterprises, international investors, diaspora leaders, exhibitors, and attendees with real-time booth reservation holds, multi-currency local and international payments (MonCash, Natcash, Card, PayPal), cryptographically signed QR ticketing, and comprehensive dashboards.

---

## 🏛️ Monorepo Architecture

The repository is organized into a clean, decoupled monorepo structure:

```text
HBS/
├── frontend/                   # React 19 + Vite + Tailwind CSS v4 Client SPA
│   ├── src/
│   │   ├── api/                # Typed API client with auto-fallback & interceptors
│   │   ├── services/           # Service-layer business logic
│   │   ├── components/         # Reusable UI components & layouts
│   │   ├── App.tsx             # Master SPA router & view orchestrator
│   │   ├── i18n.tsx            # Trilingual internationalization (FR, EN, HT)
│   │   └── index.css           # Global Tailwind CSS v4 styling
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                    # Node.js LTS + Express + TypeScript API Server
│   ├── src/
│   │   ├── config/             # Environment, database, cache, & logger configs
│   │   ├── database/           # Drizzle ORM schemas, migrations, and seeders
│   │   │   ├── schema/         # Modular PostgreSQL table definitions
│   │   │   └── seed/           # Cap-Haïtien & Port-au-Prince seed data
│   │   ├── middleware/         # Auth, RBAC, Rate-Limiting, CSRF, Security, Error handling
│   │   ├── services/           # Distributed locks, QR cryptography, Storage, Email
│   │   ├── integrations/       # Better Auth, Pay'm Gateway, PayPal REST v2
│   │   ├── routes/             # Versioned REST API endpoints (/api/v1/*)
│   │   ├── docs/               # OpenAPI / Swagger definition
│   │   ├── app.ts              # Express application factory
│   │   └── server.ts           # HTTP server bootstrap & graceful shutdown
│   ├── tests/                  # Unit, Integration, & OWASP Security test suites
│   ├── drizzle.config.ts       # Drizzle database migration config
│   ├── Dockerfile              # Multi-stage production container image
│   └── package.json
│
├── docs/                       # Comprehensive Technical Documentation
│   ├── architecture.md         # System design, data flow, & concurrency control
│   ├── frontend-backend-mapping.md # Complete UI-to-API interaction map
│   ├── api-documentation.md    # REST API endpoints, schemas, & curl examples
│   ├── database-schema.md      # PostgreSQL ERD & table relationships
│   ├── security.md             # OWASP compliance, RBAC, & cryptographic validation
│   ├── deployment.md           # Production deployment guide (Docker, Supabase, Nginx)
│   └── development-setup.md    # Developer onboarding & local environment setup
│
├── docker-compose.yml          # PostgreSQL 16 + Redis 7 + Backend orchestration
├── package.json                # Root workspace orchestrator scripts
└── README.md
```

---

## ⚡ Tech Stack

### Frontend
- **Framework**: React 19 + TypeScript 5.7
- **Build Tool**: Vite 8 (Hot Module Replacement)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons**: Lucide React
- **Internationalization**: Trilingual support (Français, English, Kreyòl Ayisyen)
- **HTTP Client**: Native Fetch with typed error normalization and automatic fallback resilience

### Backend
- **Runtime**: Node.js 22 LTS
- **Framework**: Express.js with TypeScript in strict mode
- **Database ORM**: Drizzle ORM with PostgreSQL (Supabase / local Docker)
- **Cache & Concurrency**: Redis 7 with BullMQ and in-memory fallback
- **Authentication**: Better Auth with PostgreSQL persistence + Google OAuth 2.0
- **Payments**:
  - **Pay'm (Plop Plop)**: MonCash (Web + direct USSD push), Natcash, and Card
  - **PayPal REST API v2**: International USD checkout and capture
- **QR Engine**: Cryptographically signed HMAC-SHA256 tokens with high-resolution SVG/PNG generation
- **Logging**: Pino structured JSON logger with request correlation IDs
- **API Documentation**: OpenAPI / Swagger UI at `/docs`

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 20+ LTS
- pnpm (`npm install -g pnpm`)
- Docker Desktop (optional, for local PostgreSQL and Redis)

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/your-org/hbs-platform.git
cd hbs-platform

# Install root, frontend, and backend dependencies
pnpm install
```

### 3. Start Local Database & Distributed Cache (Docker)
```bash
docker compose up -d postgres redis
```
*(If Docker is omitted, the backend automatically uses its built-in memory fallback for zero-setup execution).*

### 4. Run Database Migrations and Seed Data
```bash
pnpm --prefix backend db:migrate
pnpm --prefix backend db:seed
```

### 5. Launch Full-Stack Development Environment
```bash
# Runs frontend and backend concurrently
pnpm dev
```

- **Frontend Application**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`
- **Swagger API Documentation**: `http://localhost:5000/docs`
- **Health Check Endpoint**: `http://localhost:5000/health`

---

## 🧪 Automated Testing

The backend includes 7 comprehensive test suites covering unit logic, integration endpoints, and OWASP security compliance:

```bash
# Run all tests
pnpm test
```

### Test Results Summary: 21 / 21 Tests Passing (100%)

| Test Suite | File | Tests | Status |
|---|---|:---:|:---:|
| **QR Cryptography** | `tests/unit/qr.service.test.ts` | 3 | ✅ Passed |
| **Distributed Concurrency Lock** | `tests/unit/lock.service.test.ts` | 2 | ✅ Passed |
| **Events API** | `tests/integration/events.api.test.ts` | 4 | ✅ Passed |
| **Booths & Concurrency Holds** | `tests/integration/booths.api.test.ts` | 3 | ✅ Passed |
| **Payments & Webhooks** | `tests/integration/payments.api.test.ts` | 3 | ✅ Passed |
| **Check-in & Anti-Duplicate Scan** | `tests/integration/checkin.api.test.ts` | 2 | ✅ Passed |
| **OWASP Security Compliance** | `tests/security/owasp.security.test.ts` | 4 | ✅ Passed |

---

## 💳 Payment Gateway Architecture

The platform provides dual payment processing engines tailored for Haitian and international commerce:

### 1. Pay'm (Plop Plop) Gateway
- **Documentation**: [https://plopplop.solutionip.app/paiement-doc](https://plopplop.solutionip.app/paiement-doc)
- **Supported Payment Methods**:
  - `moncash`: Interactive redirect to MonCash payment portal
  - `moncash_ussd`: Direct USSD push prompt sent straight to customer's mobile phone
  - `natcash`: Natcom mobile money checkout
  - `carte`: Local and international credit card transactions
- **Webhook Verification**: Validates the `X-Webhook-Signature: sha256=<hmac>` header using constant-time comparison (`crypto.timingSafeEqual`) to prevent timing attacks.

### 2. PayPal REST API v2
- Full order creation and capture lifecycle for USD diaspora attendees and international sponsors.
- Automated currency conversion and exact integer cent calculations preventing floating-point arithmetic errors.

---

## 🎟️ Cryptographic QR Ticketing & Check-In

1. **HMAC-SHA256 Signing**: Every ticket generates a compact URL-safe base64 token containing the ticket ID, order ID, event ID, and timestamp signed with the server's master secret:
   ```json
   {
     "tid": "tkt_01h8x9",
     "oid": "ord_01h8x8",
     "eid": "evt_cap_haitien",
     "sig": "f3b8a1c9..."
   }
   ```
2. **Atomic Check-In & Anti-Duplicate Detection**:
   - Scanning utilizes atomic database state updates.
   - If a valid ticket is presented a second time, the API immediately returns `HTTP 409 Conflict` with the exact previous scan timestamp, staff ID, and gate location, preventing ticket counterfeiting and reuse.

---

## 🛡️ Security Architecture

- **OWASP ASVS & API Security Top 10 Compliant**:
  - Helmet for automated security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`).
  - Strict CORS policy restricting requests to configured production domains.
  - Double Submit Cookie CSRF protection on state-changing endpoints.
  - Tiered rate limiting (General, Authentication, Payment Webhook, Gate Scan, Search endpoints).
  - Magic bytes and MIME verification for exhibitor file uploads (PNG, JPEG, WebP, PDF).
  - Parameterized Drizzle queries completely eliminating SQL injection vectors.

---

## 📚 Complete Documentation Index

For in-depth documentation, consult the dedicated guides in the `docs/` directory:

- [docs/architecture.md](docs/architecture.md) — Comprehensive technical architecture, entity lifecycles, and concurrency locks
- [docs/frontend-backend-mapping.md](docs/frontend-backend-mapping.md) — Complete screen inventory, form payloads, and API mappings
- [docs/api-documentation.md](docs/api-documentation.md) — OpenAPI specification, endpoint documentation, and curl samples
- [docs/database-schema.md](docs/database-schema.md) — Database tables, foreign key constraints, and indexes
- [docs/security.md](docs/security.md) — Threat model, RBAC policies, and encryption standards
- [docs/deployment.md](docs/deployment.md) — Docker containerization, Supabase pooler, Nginx, and cloud deployment
- [docs/development-setup.md](docs/development-setup.md) — Developer setup, database seeding, and troubleshooting

---

## 👥 Seeded User Accounts (Development)

| Role | Email | Password | Access Level |
|---|---|---|---|
| **Super Admin** | `admin@hbs.ht` | `Admin123!` | Complete administrative control |
| **Exhibitor** | `exhibitor@ayiticorp.ht` | `Exhibitor123!` | Booth management & exhibitor profile |
| **Attendee** | `visitor@gmail.com` | `Visitor123!` | Ticket passes & registration |

---

## 📄 License

Proprietary — All rights reserved © 2026 Haitian Business Summit (HBS).

