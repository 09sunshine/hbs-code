# Haitian Business Summit — Database Schema Specification

## 1. Entity Relationship Design

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "has"
    USERS ||--o{ ACCOUNTS : "has"
    USERS ||--o{ USER_ROLES : "assigned"
    ROLES ||--o{ USER_ROLES : "belongs to"
    ROLES ||--o{ ROLE_PERMISSIONS : "holds"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "contains"
    
    USERS ||--o{ ORGANIZATIONS : "owns"
    ORGANIZATIONS ||--o{ EXHIBITOR_PROFILES : "describes"
    ORGANIZATIONS ||--o{ PRODUCTS : "produces"
    ORGANIZATIONS ||--o{ EXHIBITOR_DOCUMENTS : "submits"
    
    CITIES ||--o{ VENUES : "located in"
    VENUES ||--o{ EVENTS : "hosts"
    EVENTS ||--o{ EVENT_SCHEDULES : "schedules"
    EVENTS ||--o{ EVENT_BOOTHS : "contains"
    BOOTH_TYPES ||--o{ EVENT_BOOTHS : "categorizes"
    
    EVENTS ||--o{ TICKET_TYPES : "offers"
    USERS ||--o{ TICKET_ORDERS : "places"
    TICKET_ORDERS ||--o{ TICKETS : "issues"
    TICKETS ||--o{ TICKET_SCANS : "verified by"
    
    ORGANIZATIONS ||--o{ BOOTH_RESERVATIONS : "reserves"
    EVENT_BOOTHS ||--o{ BOOTH_RESERVATIONS : "allocated"
    
    USERS ||--o{ PAYMENT_ORDERS : "pays"
    PAYMENT_ORDERS ||--o{ PAYMENT_TRANSACTIONS : "records"
    PAYMENT_ORDERS ||--o{ INVOICES : "generates"
```

---

## 2. Table Definitions

### Authentication & Authorization
* **`users`**: Primary identity table.
  - `id` (text, PK)
  - `name` (text, not null)
  - `email` (text, unique, not null)
  - `email_verified` (boolean, default false)
  - `image` (text)
  - `role` (text, default "VISITOR", not null)
  - `phone` (text)
  - `preferred_language` (text, default "en", not null)
  - `created_at`, `updated_at` (timestamp)
* **`sessions`**: HTTP-only session tokens.
  - `id` (text, PK)
  - `token` (text, unique, not null)
  - `user_id` (FK -> users.id)
  - `expires_at` (timestamp, not null)
  - `ip_address`, `user_agent` (text)
* **`roles` & `permissions`**: Granular role-based authorization hierarchy.
  - Roles: `SUPER_ADMIN`, `ADMIN`, `EVENT_MANAGER`, `FINANCE_MANAGER`, `CHECKIN_STAFF`, `EXHIBITOR`, `VISITOR`.

### Organizations & Exhibitors
* **`organizations`**: Business entities participating in HBS.
  - `id` (uuid, PK)
  - `name`, `slug` (text, unique)
  - `tax_id` (text) — Haitian NIF/CIF.
  - `city` (text, not null) — Port-au-Prince, Cap-Haïtien, Les Cayes, etc.
  - `is_verified` (boolean, default false)
* **`exhibitor_profiles`**: Extended public directory data.
  - `organization_id` (FK -> organizations.id)
  - `pitch`, `story`, `founded_year`, `employee_count`
  - `profile_completion` (integer, percentage 0-100)
  - `verification_status` (pending, verified, rejected)
* **`products`**: Exhibitor catalog items.
  - `id`, `organization_id`, `title`, `description`, `price_range`, `image_url`

### Events, Venues & Cities
* **`cities`**: Summit host locations across Haiti's departments.
  - `id`, `name` (unique), `slug`, `department`, `is_active`
* **`venues`**: Convention centers and exhibition pavilions.
  - `id`, `city_id` (FK), `name`, `address`, `capacity`
* **`events`**: Flagship summit editions.
  - `id`, `city_id` (FK), `venue_id` (FK), `title`, `slug` (unique)
  - `date_display`, `start_date`, `end_date`, `hours_display`
  - `price_display`, `visitors_expected`, `live_sessions_count`
  - `status` ("Registration open", "Early access", "Coming soon", "Completed", "Draft")
  - `is_published` (boolean, default true)

### Booths & Reservations
* **`booth_types`**: Dimensional specs & pricing tiers.
  - `id`, `name`, `dimensions` ("3m x 3m", "4m x 3m", "6m x 3m")
  - `base_price_htg` (bigint integer), `base_price_usd` (bigint cents)
  - `amenities` (text array)
* **`event_booths`**: Specific spaces within an event floorplan.
  - `id`, `event_id`, `booth_type_id`, `booth_number` ("B-14", "A-01")
  - `status` ("available", "hold", "reserved", "occupied")
* **`booth_reservations`**: Temporary holds and confirmed booth allocations.
  - `id`, `event_booth_id`, `organization_id`, `user_id`
  - `status` ("hold", "pending_review", "approved", "confirmed", "rejected", "cancelled")
  - `hold_expires_at` (timestamp, 15-minute lock window)
  - `amount_htg`, `amount_usd`, `currency`

### Ticketing & Scans
* **`ticket_types`**: Pass tiers per event.
  - `id`, `event_id`, `name` ("Visitor Pass", "VIP Pass"), `price_htg`, `price_usd`
* **`tickets`**: Cryptographically signed attendee passes.
  - `id`, `order_id`, `event_id`, `user_id`
  - `ticket_code` (text, unique e.g. "HBS-250184")
  - `qr_payload` (text, unique HMAC-SHA256 token)
  - `attendee_name`, `attendee_email`
  - `status` ("active", "used", "cancelled", "refunded")
  - `redeemed_at` (timestamp), `redeemed_by_staff_id` (FK -> users.id)
* **`ticket_scans`**: Historical check-in audit trail.
  - `id`, `ticket_id`, `event_id`, `scanned_by_staff_id`, `result`, `scanned_at`

### Payments & Invoicing
* **`payment_orders`**: Financial orders ledger.
  - `id`, `reference_id` (unique e.g. "CMD-20250001")
  - `order_type` ("TICKET_ORDER" or "BOOTH_RESERVATION")
  - `provider` ("PAYM" or "PAYPAL")
  - `amount` (exact integer), `currency` ("HTG" or "USD")
  - `status` ("pending", "processing", "completed", "failed", "refunded")
* **`payment_transactions`**: Provider transaction traces.
  - `id`, `payment_order_id`, `transaction_id`, `provider_transac`, `method`, `status`
* **`invoices`**: Billing documents.
  - `id`, `invoice_number` (unique e.g. "INV-2026-001"), `amount`, `status`, `pdf_url`

