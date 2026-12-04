export const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "Haitian Business Summit (HBS) Production API",
    version: "1.0.0",
    description: "Production-ready REST API for the Haitian Business Summit platform. Handles multi-city events, exhibitor booths, ticketing with HMAC QR verification, Pay'm / PayPal payments, and admin administration.",
    contact: {
      name: "HBS Engineering Team",
      email: "hello@haitianbusinesssummit.com",
    },
  },
  servers: [
    {
      url: "/api/v1",
      description: "API v1 Endpoint",
    },
  ],
  paths: {
    "/auth/sign-in/email": {
      post: {
        summary: "Sign in with email and password",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string" },
                },
                required: ["email", "password"],
              },
            },
          },
        },
        responses: {
          "200": { description: "Session created with secure HTTP-only cookie" },
          "401": { description: "Invalid credentials" },
        },
      },
    },
    "/events": {
      get: {
        summary: "List summit events with optional search, city, and status filters",
        tags: ["Events"],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "city", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "List of published events" },
        },
      },
    },
    "/events/{slug}": {
      get: {
        summary: "Retrieve full event information, schedules and pricing by slug",
        tags: ["Events"],
        parameters: [
          { name: "slug", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Event details" },
          "404": { description: "Event not found" },
        },
      },
    },
    "/exhibitors": {
      get: {
        summary: "Search and filter verified Haitian businesses directory",
        tags: ["Exhibitors"],
        responses: {
          "200": { description: "Exhibitor business directory" },
        },
      },
    },
    "/booths/reserve": {
      post: {
        summary: "Reserve an exhibition booth space with race-condition-safe distributed hold",
        tags: ["Booths"],
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  eventSlug: { type: "string" },
                  boothNumber: { type: "string" },
                  paymentMethod: { type: "string", enum: ["moncash", "moncash_ussd", "carte", "paypal"] },
                  phoneNumber: { type: "string" },
                },
                required: ["eventSlug", "boothNumber"],
              },
            },
          },
        },
        responses: {
          "201": { description: "Temporary 15-minute booth hold created" },
          "409": { description: "Booth already reserved or currently locked" },
        },
      },
    },
    "/tickets/purchase": {
      post: {
        summary: "Purchase attendee tickets and generate cryptographic HMAC QR tickets",
        tags: ["Tickets"],
        responses: {
          "201": { description: "Tickets issued with payment intent" },
        },
      },
    },
    "/checkin/verify": {
      post: {
        summary: "Verify authenticity of QR ticket token and check event match",
        tags: ["Check-in"],
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Ticket status and attendee verification" },
        },
      },
    },
    "/checkin/redeem": {
      post: {
        summary: "Redeem ticket atomically preventing duplicate scans",
        tags: ["Check-in"],
        security: [{ cookieAuth: [] }],
        responses: {
          "200": { description: "Ticket redeemed successfully" },
          "409": { description: "Ticket already redeemed" },
        },
      },
    },
    "/payments/webhook/paym": {
      post: {
        summary: "Pay'm / Plop Plop transaction notification webhook (HMAC signed)",
        tags: ["Payments"],
        responses: {
          "200": { description: "Webhook verified and processed" },
          "401": { description: "Invalid HMAC signature" },
        },
      },
    },
  },
};

