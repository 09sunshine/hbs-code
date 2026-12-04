# HBS Platform — Development Setup Guide

Welcome to the Haitian Business Summit (HBS) Full-Stack Platform developer setup guide. This document provides step-by-step instructions for getting your local development environment configured and running smoothly.

---

## 1. Prerequisites

Before getting started, ensure you have the following installed on your workstation:

- **Node.js**: v20.x or v22.x LTS ([nodejs.org](https://nodejs.org/))
- **pnpm**: v9.x or v10.x (`npm install -g pnpm`)
- **Docker & Docker Compose**: Docker Desktop (Windows/macOS) or Docker Engine (Linux)
- **Git**: v2.40+

Verify versions:
```bash
node -v   # Expected: v20.x or higher
pnpm -v   # Expected: v9.x or v10.x
docker --version
docker compose version
```

---

## 2. Quickstart with Docker Compose

The fastest way to spin up the local database (PostgreSQL 16) and distributed lock store (Redis 7) is using Docker Compose at the project root:

```bash
# 1. Clone the repository
git clone https://github.com/your-org/hbs-platform.git
cd hbs-platform

# 2. Start PostgreSQL and Redis in the background
docker compose up -d postgres redis

# 3. Verify the containers are running healthy
docker compose ps
```

This starts:
- **PostgreSQL 16**: Port `5432` (Username: `postgres`, Password: `postgrespassword`, Database: `hbs_db`)
- **Redis 7**: Port `6379` (No authentication required in local dev)

---

## 3. Environment Configuration

### 3.1 Backend Configuration

Navigate to `backend/` and copy `.env.example` to `.env`:

```bash
cd backend
cp .env.example .env
```

Review key development settings in `backend/.env`:
```env
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1
CORS_ORIGIN=http://localhost:5173,http://localhost:3000,http://localhost:8443

# Local Docker PostgreSQL connection
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/hbs_db

# Local Docker Redis connection
REDIS_URL=redis://localhost:6379

# Development secrets
SESSION_SECRET=dev_session_secret_at_least_32_characters_long_for_security
QR_SIGNING_SECRET=dev_qr_hmac_secret_32_characters_long_for_signing
BETTER_AUTH_SECRET=dev_better_auth_secret_key_32_chars_minimum
BETTER_AUTH_URL=http://localhost:5000

# Pay'm Sandbox / Test Credentials
PAYM_API_URL=https://plopplop.solutionip.app
PAYM_CLIENT_ID=dev_client_id
PAYM_CLIENT_SECRET=dev_client_secret
PAYM_WEBHOOK_SECRET=dev_webhook_secret

# PayPal Sandbox
PAYPAL_MODE=sandbox
PAYPAL_CLIENT_ID=dev_paypal_client_id
PAYPAL_CLIENT_SECRET=dev_paypal_client_secret
```

*Note:* If Docker is not running or Redis is omitted, the backend automatically activates its internal `MemoryCacheFallback` and in-memory mock datasets without crashing.

### 3.2 Frontend Configuration

Navigate to `frontend/`:

```bash
cd ../frontend
```

Create `frontend/.env` if you need custom API URLs (defaults to proxying to `http://localhost:5000/api/v1`):
```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

## 4. Install Dependencies & Build

Install dependencies across the monorepo from the root:

```bash
cd ..
pnpm install
```

Build both packages to verify TypeScript compilation:
```bash
pnpm build
```

---

## 5. Database Migration & Seeding

Run Drizzle database schema migrations and seed initial summit data:

```bash
# Push schema or run migrations
pnpm --prefix backend db:migrate

# Seed demo data (Cap-Haïtien & Port-au-Prince events, booths, ticket tiers, exhibitors)
pnpm --prefix backend db:seed
```

### Seeded Demo Accounts

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Platform Admin** | `admin@hbs.ht` | `Admin123!` | Full superadmin access to all summits, booths, and finances |
| **Exhibitor User** | `exhibitor@ayiticorp.ht` | `Exhibitor123!` | Manage exhibitor profile, booth reservations, products |
| **Visitor User** | `visitor@gmail.com` | `Visitor123!` | Browse summits, purchase tickets, view QR passes |

---

## 6. Running Development Servers

### Option A: Run Both Services Concurrently (Recommended)

From the project root:
```bash
pnpm dev
```
This runs:
- **Frontend**: `http://localhost:5173` (or port assigned by Vite)
- **Backend API**: `http://localhost:5000`
- **Swagger Documentation**: `http://localhost:5000/docs`
- **Health Check**: `http://localhost:5000/health`

### Option B: Run Services Separately

Terminal 1 (Backend):
```bash
pnpm dev:backend
```

Terminal 2 (Frontend):
```bash
pnpm dev:frontend
```

---

## 7. Automated Testing

The backend includes a comprehensive test suite (Unit, Integration, Security/OWASP):

```bash
# Run all tests
pnpm test

# Run backend test suite directly
pnpm --prefix backend test

# Run tests in watch mode
pnpm --prefix backend test:watch

# Run test coverage report
pnpm --prefix backend test:coverage
```

### Verified Test Suites

- `tests/unit/qr.service.test.ts`: Cryptographic HMAC-SHA256 generation, verification, and tamper detection.
- `tests/unit/lock.service.test.ts`: Concurrency-safe distributed locking with auto-release TTL.
- `tests/integration/events.api.test.ts`: Event listings, slug resolution, and city filtering.
- `tests/integration/booths.api.test.ts`: Booth queries and concurrency-safe reservation holds.
- `tests/integration/payments.api.test.ts`: Checkout session creation, payment verification, and webhooks.
- `tests/integration/checkin.api.test.ts`: Gate entry QR verification and atomic duplicate scan prevention.
- `tests/security/owasp.security.test.ts`: Security headers, malformed payload rejection, rate limiting, and SQL injection prevention.

---

## 8. Simulating Local Payments

### 8.1 Pay'm (MonCash Web Redirect)
1. In the frontend event detail page, select **1-Day Visitor Pass**.
2. Select **MonCash (Web)** as the payment method.
3. Click **Proceed to Payment**.
4. The backend initiates the Pay'm session and redirects to the payment page. In local testing mode with mock credentials, it returns an approval URL or initiates simulation.

### 8.2 Pay'm (MonCash USSD Push)
1. Select **MonCash (USSD)**.
2. Enter a test Haitian phone number: `+509 3412 3456`.
3. The backend makes an API call to `api/paiement-marchand` with `payment_method: "moncash_ussd"`. An interactive USSD push prompt is dispatched directly to the handset.

### 8.3 Simulating Pay'm Webhook Callback
You can test the asynchronous webhook handler using `curl`:

```bash
curl -X POST http://localhost:5000/api/v1/payments/paym/webhook \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: sha256=test_signature" \
  -d '{
    "refference_id": "test_ref_123",
    "trans_id": "TRX_987654",
    "trans_status": "ok",
    "montant": "5000",
    "payment_method": "moncash"
  }'
```

---

## 9. Testing Gate Check-in & QR Verification

1. Purchase a ticket through the UI or query an existing ticket in the database.
2. The generated QR code encodes a base64url JSON payload containing:
   `{ "tid": "ticket_id", "oid": "order_id", "eid": "event_id", "sig": "hmac_sha256" }`
3. Test gate scanning via the Check-in API:
   ```bash
   curl -X POST http://localhost:5000/api/v1/checkin/scan \
     -H "Content-Type: application/json" \
     -d '{
       "qrData": "<COPIED_QR_DATA_STRING>",
       "gate": "Main North Gate",
       "scannedBy": "Staff Agent 01"
     }'
   ```
4. Scanning the same QR a second time immediately returns:
   `HTTP 409 Conflict: "Ticket has already been scanned"` with previous scan timestamp and gate information.

---

## 10. Troubleshooting

### Port 5000 or 5173 Already in Use
- Check active ports:
  - Windows: `netstat -ano | findstr :5000`
  - macOS/Linux: `lsof -i :5000`
- Kill the conflicting process or change `PORT=5001` in `backend/.env`.

### Redis Connection Refused
- If Docker is not running, the application gracefully activates `MemoryCacheFallback`.
- To enable real Redis, ensure Docker Desktop is started and run `docker compose up -d redis`.

### Database Schema Out of Sync
- Run `pnpm --prefix backend db:generate` followed by `pnpm --prefix backend db:migrate` to reconcile Drizzle schemas.

