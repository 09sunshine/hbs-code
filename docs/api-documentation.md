# Haitian Business Summit — API Specification (v1)

Base URL: `/api/v1`  
Interactive Swagger Docs: `/api-docs`

---

## 1. Authentication Endpoints

### `POST /api/v1/auth/sign-in/email`
Authenticates a user and sets an HTTP-only session cookie.
* **Request:**
  ```json
  {
    "email": "visitor@example.com",
    "password": "SecurePassword123!"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "user": {
      "id": "usr_123",
      "email": "visitor@example.com",
      "name": "Nadia Pierre",
      "role": "VISITOR"
    }
  }
  ```

### `POST /api/v1/auth/sign-up/email`
Registers a new visitor or exhibitor.
* **Request:**
  ```json
  {
    "name": "Lakou Atelier",
    "email": "contact@lakouatelier.com",
    "password": "SecurePassword123!",
    "role": "EXHIBITOR",
    "phone": "+509 3812 4500"
  }
  ```

---

## 2. Events Endpoints

### `GET /api/v1/events`
Returns summit events with optional filters.
* **Query Params:**
  - `search` (string): Query in title or city.
  - `city` (string): "Port-au-Prince", "Cap-Haïtien", "Les Cayes", "Gonaïves".
  - `status` (string): "Upcoming" | "All events".
  - `featured` (boolean): `true` for homepage highlights.

### `GET /api/v1/events/:slug`
Returns event details, schedule programmes, and venue coordinates.

---

## 3. Booth Reservation Endpoints

### `GET /api/v1/booths/available?eventSlug=port-au-prince-2025`
Returns floorplan booth inventory with live status (`available`, `hold`, `reserved`).

### `POST /api/v1/booths/reserve`
Creates a concurrency-safe 15-minute distributed reservation hold.
* **Headers:** `Authorization` or Session Cookie
* **Request:**
  ```json
  {
    "eventSlug": "port-au-prince-2025",
    "boothNumber": "B-14",
    "companyName": "Lakou Atelier",
    "paymentMethod": "moncash",
    "phoneNumber": "50938123456"
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "referenceId": "CMD-BOOTH-829141",
      "boothNumber": "B-14",
      "holdExpiresAt": "2026-11-06T15:25:00.000Z",
      "payment": {
        "transactionId": "173763124912345",
        "redirectUrl": "https://redirect-paiement..."
      }
    }
  }
  ```

---

## 4. Ticketing & Check-In Endpoints

### `POST /api/v1/tickets/purchase`
Issues digital tickets with HMAC-SHA256 signatures.
* **Request:**
  ```json
  {
    "eventSlug": "port-au-prince-2025",
    "attendeeName": "Nadia Pierre",
    "attendeeEmail": "nadia@example.com",
    "quantity": 1,
    "paymentMethod": "moncash_ussd",
    "phoneNumber": "50912345678"
  }
  ```

### `POST /api/v1/checkin/verify`
Staff verification of scanned QR token.
* **Request:** `{ "token": "<HMAC_QR_TOKEN>" }`
* **Response:**
  ```json
  {
    "success": true,
    "data": {
      "valid": true,
      "isRedeemed": false,
      "ticketCode": "HBS-250184",
      "attendeeName": "Nadia Pierre",
      "eventTitle": "HBS Port-au-Prince"
    }
  }
  ```

### `POST /api/v1/checkin/redeem`
Atomic one-time redemption of ticket. Returns HTTP 409 Conflict if scanned previously.

---

## 5. Pay'm & PayPal Integration Endpoints

### `POST /api/v1/payments/create-intent`
Initializes transaction with Pay'm (`/api/paiement-marchand`) or PayPal (`/v2/checkout/orders`).

### `POST /api/v1/payments/verify`
Server-side confirmation via Pay'm (`/api/paiement-verify`) or PayPal capture.

### `POST /api/v1/payments/webhook/paym`
Secured webhook listener verifying `X-Webhook-Signature: sha256=<hmac>` using merchant `client_secret`.
* **Events Processed:**
  - `transaction.created`
  - `transaction.status_changed` (`new_status: "ok"`)

