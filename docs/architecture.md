# Haitian Business Summit (HBS) — System Architecture

## 1. Architectural Overview
The Haitian Business Summit platform is designed as a high-performance **modular monolith** with clean separation between the user-facing web client (`frontend/`) and the core application services (`backend/`).

```mermaid
graph TD
    Client[Browser / Mobile Client] -->|HTTPS / WSS| Ingress[Reverse Proxy / Nginx / Cloudflare]
    Ingress -->|Static Assets| Frontend[React 19 + Vite Frontend SPA]
    Ingress -->|REST API /api/v1| Express[Express.js Modular Monolith]
    
    subgraph Express Backend
        MW[Security Headers Helmet, CORS, CSRF, Rate Limiting]
        AuthMod[Better Auth + Google OAuth]
        EventMod[Events & Scheduling Module]
        BoothMod[Booth Concurrency & Locking Module]
        TicketMod[HMAC QR Ticketing Module]
        PayMod[Payment Orchestrator Pay'm & PayPal]
        AdminMod[Admin & Analytics Engine]
    end

    MW --> AuthMod
    MW --> EventMod
    MW --> BoothMod
    MW --> TicketMod
    MW --> PayMod
    MW --> AdminMod

    BoothMod -->|Distributed Locks & Cache| Redis[(Redis 7)]
    TicketMod -->|HMAC-SHA256 Signatures| QRGen[QR Engine]
    PayMod -->|HTTPS REST & Webhooks| PaymAPI[Pay'm / Plop Plop MonCash/Natcash]
    PayMod -->|REST API v2| PayPalAPI[PayPal Gateway]
    
    AuthMod -->|Drizzle ORM Connection Pool| Postgres[(Supabase PostgreSQL 16)]
    EventMod --> Postgres
    BoothMod --> Postgres
    TicketMod --> Postgres
    PayMod --> Postgres
    AdminMod --> Postgres
```

---

## 2. Directory Structure

```text
HBS/
├── frontend/                     # React 19 + Vite + Tailwind CSS v4 Client
│   ├── public/                   # WebP imagery, summit photography & logos
│   ├── src/
│   │   ├── api/client.ts         # Centralized HTTP Client with credentials
│   │   ├── services/api.service.ts # Strongly-typed endpoint methods
│   │   ├── App.tsx               # Primary UI router, pages, components, dashboards
│   │   ├── i18n.tsx              # Trilingual translation engine (EN, FR, HT)
│   │   ├── index.css             # Design tokens & typography
│   │   └── main.tsx              # App bootstrap entrypoint
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/                      # Node.js LTS + Express + TypeScript Monolith
│   ├── src/
│   │   ├── config/               # Env validation, DB pools, Redis, Pino Logger
│   │   ├── database/
│   │   │   ├── schema/           # Normalized Drizzle ORM schemas
│   │   │   ├── migrations/       # SQL migration history
│   │   │   └── seed/             # Seed scripts for roles, cities, events
│   │   ├── modules/
│   │   │   ├── auth/             # Better Auth & Google OAuth
│   │   │   ├── events/           # Summit discovery, scheduling, venues
│   │   │   ├── exhibitors/       # Directory, company profiles, products
│   │   │   ├── booths/           # Concurrency-safe booth reservation
│   │   │   ├── tickets/          # Digital ticketing & HMAC QR generation
│   │   │   ├── checkin/          # Atomic scan redemption engine
│   │   │   ├── payments/         # Pay'm & PayPal adapters & webhooks
│   │   │   ├── content/          # Interviews, gallery, contact, newsletter
│   │   │   ├── admin/            # Platform analytics, management actions
│   │   │   └── uploads/          # Safe MIME & magic-bytes file uploads
│   │   ├── middleware/           # Security headers, CSRF, rate limiters, RBAC
│   │   ├── integrations/         # Pay'm gateway, PayPal, Better Auth, Email
│   │   ├── services/             # QR signatures, distributed locks, storage
│   │   ├── utils/                # Response envelopes, currency calculation
│   │   ├── errors/               # Standardized AppError hierarchy
│   │   ├── app.ts                # Express application assembly
│   │   └── server.ts             # Process lifecycle & graceful shutdown
│   ├── tests/
│   │   ├── unit/                 # QR verification & lock tests
│   │   ├── integration/          # Events, booths, payments, checkin APIs
│   │   └── security/             # OWASP headers, CSRF, RBAC checks
│   ├── drizzle.config.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
│
├── docs/                         # Master system documentation
├── docker-compose.yml            # Multi-service local & production stack
└── package.json                  # Root monorepo orchestration scripts
```

---

## 3. Technology Stack Justification

| Layer | Technology | Decision Rational |
|---|---|---|
| **Runtime** | Node.js 22+ LTS | Native fetch support, high throughput asynchronous I/O, enterprise stability. |
| **Language** | TypeScript 5.7+ Strict | Complete end-to-end type safety, preventing null pointer and type coercion bugs. |
| **Web Framework** | Express 4.21+ | Battle-tested HTTP routing, helmet security integration, predictable middleware pipeline. |
| **Authentication** | Better Auth | Modern cookie-based authentication, PostgreSQL persistence, RFC 6749 Google OAuth 2.0. |
| **Database** | PostgreSQL 16 (Supabase) | Relational integrity, ACID transactions, row locking (`FOR UPDATE`), UUID keys. |
| **ORM** | Drizzle ORM | Zero-overhead SQL generation, TypeScript type inference, explicit migrations. |
| **Caching & Locking** | High-Speed In-Memory Cache | Microsecond atomic locking for booth reservation holds and ticket deduplication. |
| **Local Payment Gateway** | Pay'm (Plop Plop) | Official MonCash and Natcash Haitian mobile money aggregator, USSD direct push, Square in USD. |
| **Global Payment Gateway**| PayPal REST API v2 | International card processing and USD remittance. |
| **Observability** | Pino Structured Logging | High-performance structured JSON logging with automated redaction of sensitive credentials. |

