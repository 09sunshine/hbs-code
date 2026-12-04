# HBS Platform — Production Deployment Guide

This guide details the complete production deployment architecture, security configuration, container orchestration, environment variables, database management, and operational procedures for the Haitian Business Summit (HBS) full-stack platform.

---

## 1. Production Architecture Overview

```text
                               ┌────────────────────────────────────────────────────────┐
                               │                    Cloudflare CDN / WAF                │
                               │  - Edge SSL/TLS Termination                            │
                               │  - DDoS Layer 3/4/7 Protection                         │
                               │  - Web Application Firewall & Geo-fencing              │
                               └──────────────────────────┬─────────────────────────────┘
                                                          │
                                         HTTPS / 443      │
                                                          ▼
                               ┌────────────────────────────────────────────────────────┐
                               │              Reverse Proxy (Nginx / ALB)               │
                               │  - Real client IP header forwarding                    │
                               │  - Security headers & Content-Security-Policy          │
                               │  - Strict SSL cipher suites (TLSv1.3)                  │
                               └──────────────┬──────────────────────────┬──────────────┘
                                              │                          │
                        /api/v1/*, /api/auth  │                          │ /* (SPA routes)
                                              ▼                          ▼
                   ┌──────────────────────────────────┐        ┌────────────────────────┐
                   │    HBS Backend Container Cluster │        │   Frontend Static Host │
                   │   Node.js 22 LTS / Express / TS   │        │   Vercel / Cloudflare  │
                   │   - Stateless REST API Instances  │        │   Pages / AWS S3+CF    │
                   │   - Better Auth + Drizzle ORM    │        └────────────────────────┘
                   └──────────────┬───────────────────┘
                                  │
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
┌──────────────────┐    ┌──────────────────┐    ┌───────────────────────────┐
│ Supabase PgBouncer│    │   Upstash / AWS  │    │  Third-Party Integrations │
│ Transaction Pool │    │   ElastiCache    │    │  - Pay'm (MonCash/Natcash)│
│ (Port 6543, SSL) │    │  Redis 7 Cluster │    │  - PayPal REST API v2     │
│ PostgreSQL 16    │    │ (Locks, RateLim) │    │  - Google OAuth 2.0       │
└──────────────────┘    └──────────────────┘    │  - Resend / SendGrid      │
                                                │  - Supabase S3 Storage    │
                                                └───────────────────────────┘
```

---

## 2. Infrastructure Requirements & Sizing

| Component | Minimum Spec (Staging) | Recommended Spec (Production) | High Traffic Summit Day |
|---|---|---|---|
| **API Web Nodes** | 1 instance (1 vCPU, 1 GB RAM) | 2–3 instances (2 vCPU, 2 GB RAM each) | 4–6 auto-scaled instances |
| **PostgreSQL Database** | Supabase Pro (Micro / 2 vCPU) | Supabase Pro (Small / 2 vCPU, 4 GB RAM) | Medium (4 vCPU, 8 GB RAM, Read Replicas) |
| **Redis Cache & Locks** | Upstash Serverless / 256 MB | Managed Redis 7 (1 GB memory, Multi-AZ) | Managed Redis 7 (2 GB, Cluster mode) |
| **Object Storage** | Supabase Storage / AWS S3 | S3 Standard + CloudFront CDN | S3 Standard + Accelerated Uploads |

---

## 3. Environment Variables & Secrets Configuration

All secrets must be injected into the container environment through your cloud platform's secret manager (e.g., AWS Secrets Manager, Doppler, Vault, or Railway/Render Environment Variables). **Never commit production `.env` files to source control.**

### Backend Production Configuration (`backend/.env`)

```env
# Server Runtime
NODE_ENV=production
PORT=5000
API_PREFIX=/api/v1

# Security & CORS (Comma-separated allowed production origins)
CORS_ORIGIN=https://haitianbusinesssummit.com,https://admin.haitianbusinesssummit.com
TRUST_PROXY=true
SESSION_SECRET=a_cryptographically_secure_random_64_byte_hex_string
QR_SIGNING_SECRET=another_cryptographically_secure_random_64_byte_hex_string

# Database (Supabase PostgreSQL via Transaction Pooler)
# IMPORTANT: Use Supabase Transaction Pooler (Port 6543) for serverless/container scaling
DATABASE_URL=postgresql://postgres.yourprojectref:[PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true
# Direct connection URL used exclusively for Drizzle schema migrations
DIRECT_DATABASE_URL=postgresql://postgres.yourprojectref:[PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require

# Distributed Cache & Concurrency Locks (Redis)
REDIS_URL=rediss://default:your-redis-auth-token@your-redis-host.upstash.io:6379

# Better Auth Configuration
BETTER_AUTH_SECRET=generate_with_openssl_rand_hex_32
BETTER_AUTH_URL=https://api.haitianbusinesssummit.com
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret

# Pay'm (Plop Plop) Production Payment Gateway
PAYM_API_URL=https://plopplop.solutionip.app
PAYM_CLIENT_ID=your_production_paym_client_id
PAYM_CLIENT_SECRET=your_production_paym_client_secret
PAYM_WEBHOOK_SECRET=your_production_paym_webhook_hmac_secret
PAYM_REDIRECT_URL=https://haitianbusinesssummit.com/payment/callback

# PayPal REST v2 Production
PAYPAL_MODE=live
PAYPAL_CLIENT_ID=your_paypal_live_client_id
PAYPAL_CLIENT_SECRET=your_paypal_live_client_secret
PAYPAL_API_BASE=https://api-m.paypal.com

# Supabase Storage / S3
SUPABASE_URL=https://yourprojectref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_jwt_secret
STORAGE_BUCKET_NAME=hbs-production-documents

# Transactional Email (Resend / SendGrid / SMTP)
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=resend
SMTP_PASS=re_your_resend_api_key
EMAIL_FROM="Haitian Business Summit <no-reply@haitianbusinesssummit.com>"

# Observability & Monitoring
LOG_LEVEL=info
```

### Frontend Production Configuration (`frontend/.env.production`)

```env
VITE_API_URL=https://api.haitianbusinesssummit.com/api/v1
VITE_AUTH_URL=https://api.haitianbusinesssummit.com/api/auth
```

---

## 4. Multi-Stage Docker Containerization

The backend utilizes an optimized multi-stage `Dockerfile` producing a lightweight (~180 MB), non-root container image with minimal attack surface.

### Build and Test the Image Locally

```bash
# 1. Build the production backend image
docker build -t hbs-backend:latest -f backend/Dockerfile backend

# 2. Test running the image with local environment variables
docker run --rm -p 5000:5000 --env-file backend/.env.production hbs-backend:latest
```

---

## 5. Database Setup & Migration Strategy

### 5.1 Supabase Connection Pooling
PostgreSQL connections are managed through Supabase PgBouncer connection pooler:
- **Port `6543`**: PgBouncer transaction mode pooler. Used for application queries in `DATABASE_URL`. Handles high concurrency without exhausting backend connections.
- **Port `5432`**: Direct PostgreSQL connection. Used in `DIRECT_DATABASE_URL` strictly for schema migrations and DDL statements.

### 5.2 Automated CI/CD Database Migration Pipeline
Before deploying new container versions, execute database migrations:

```bash
# In CI/CD runner:
cd backend
pnpm install --frozen-lockfile
pnpm db:migrate
```

*Note:* Drizzle migrations run transactionally. If any migration fails, the transaction rolls back, preventing partial schema states.

---

## 6. Pay'm (Plop Plop) Payment Gateway Production Setup

### 6.1 Merchant Credentials Verification
1. Sign in to your merchant dashboard on [https://plopplop.solutionip.app](https://plopplop.solutionip.app).
2. Obtain your live `client_id` and `client_secret`.
3. Set your live Webhook Notification URL:
   ```text
   https://api.haitianbusinesssummit.com/api/v1/payments/paym/webhook
   ```

### 6.2 Webhook Signature & Security
- Pay'm delivers webhooks with header:
  `X-Webhook-Signature: sha256=<hmac_hash>`
- The backend verifies this using constant-time cryptographic comparison (`crypto.timingSafeEqual`) against the raw payload and `PAYM_WEBHOOK_SECRET`.
- Ensure your reverse proxy (Nginx / Cloudflare) forwards the raw request body unmodified and does not strip custom headers beginning with `X-`.

---

## 7. Nginx Reverse Proxy & SSL Configuration

Deploy Nginx on your ingress tier with strict TLS configuration and security headers:

```nginx
# /etc/nginx/sites-available/api.haitianbusinesssummit.com

upstream hbs_backend_upstream {
    server 127.0.0.1:5000 max_fails=3 fail_timeout=10s;
    keepalive 32;
}

server {
    listen 80;
    server_name api.haitianbusinesssummit.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.haitianbusinesssummit.com;

    # SSL Certificates (Let's Encrypt or Custom CA)
    ssl_certificate /etc/letsencrypt/live/api.haitianbusinesssummit.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.haitianbusinesssummit.com/privkey.pem;

    # SSL Ciphers and Protocols
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    # Security Headers
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;

    # Request Body Size (Permit PDF/Image exhibitor uploads up to 10MB)
    client_max_body_size 10M;

    # Gzip Compression
    gzip on;
    gzip_types application/json text/plain text/css application/javascript;

    location / {
        proxy_pass http://hbs_backend_upstream;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts for long polling / payment webhook verifications
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Health check bypass for load balancer probes
    location /health {
        proxy_pass http://hbs_backend_upstream/health;
        access_log off;
    }
}
```

---

## 8. Cloud Deployment Step-by-Step

### Option A: Railway / Render (Fastest & Managed)
1. Fork or push repository to GitHub.
2. Link the repository to Railway/Render:
   - **Root directory:** `/`
   - **Backend Service:**
     - Build Command: `pnpm --prefix backend build`
     - Start Command: `pnpm --prefix backend start`
     - Health Check Path: `/health`
     - Injected Variables: See Section 3 above.
   - **Frontend Service:**
     - Build Command: `pnpm --prefix frontend build`
     - Publish Directory: `frontend/dist`
     - Injected Variables: `VITE_API_URL=https://api.yourdomain.com/api/v1`

### Option B: AWS ECS Fargate / GCP Cloud Run (Enterprise Scalable)
1. Push Docker image to Amazon ECR or Google Artifact Registry:
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
   docker tag hbs-backend:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/hbs-backend:v1.0.0
   docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/hbs-backend:v1.0.0
   ```
2. Provision ECS Task Definition with:
   - CPU: `1024` (1 vCPU), Memory: `2048` (2 GB).
   - Container port: `5000`.
   - Health check command: `CMD-SHELL, curl -f http://localhost:5000/health || exit 1`.
   - Logging driver: `awslogs` forwarding to CloudWatch.
3. Configure Application Load Balancer target group pointing to port 5000.

---

## 9. Observability, Health Checks & Incident Response

### 9.1 Health Check Endpoints
- **Liveness & Readiness probe:** `GET /health`
  - Response:
    ```json
    {
      "status": "ok",
      "timestamp": "2026-11-06T15:00:00.000Z",
      "uptime": 12450.2,
      "environment": "production"
    }
    ```
- Use this endpoint for AWS ALB target group health checks, Kubernetes liveness probes, or UptimeRobot / BetterStack pingers.

### 9.2 Centralized Logging
- **Pino Structured Logs:** Logs are output as JSON containing `timestamp`, `level`, `req.id`, `method`, `url`, `status`, and `durationMs`. Stream directly to Datadog, AWS CloudWatch, or Grafana Loki with automated masking of sensitive PII (passwords, tokens, cards).

---

## 10. Disaster Recovery & Backup Strategy

1. **Database Automated Backups:** Supabase provides daily physical backups and point-in-time recovery (PITR) up to 7 days.
2. **Encrypted S3 Backups:** Nightly pg_dump cron jobs execute:
   ```bash
   pg_dump "$DIRECT_DATABASE_URL" | gzip | aws s3 cp - s3://hbs-db-backups/daily/$(date +%Y-%m-%d).sql.gz --sse AES256
   ```
3. **Recovery Time Objective (RTO):** < 15 minutes.
4. **Recovery Point Objective (RPO):** < 1 hour.

