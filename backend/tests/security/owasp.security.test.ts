import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../../src/app.js";
import { env, validateProductionEnv } from "../../src/config/env.js";
import { isOriginAllowed, resolvePrimaryFrontendUrl } from "../../src/middleware/security.middleware.js";

const visitorToken = jwt.sign(
  { id: "usr_visitor_001", email: "visitor@gmail.com", role: "VISITOR", name: "Summit Visitor" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

describe("OWASP & Application Security Tests", () => {
  it("should include secure HTTP headers via Helmet", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.headers).toHaveProperty("x-content-type-options", "nosniff");
    expect(res.headers).toHaveProperty("x-frame-options", "SAMEORIGIN");
    expect(res.headers).toHaveProperty("content-security-policy");
  });

  it("should enforce Role-Based Access Control (RBAC) and prevent privilege escalation", async () => {
    // Visitor attempting to access admin analytics overview
    const res = await request(app)
      .get("/api/v1/admin/analytics/overview")
      .set("Authorization", `Bearer ${visitorToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("should reject unauthenticated requests to protected exhibitor workspace", async () => {
    const res = await request(app).get("/api/v1/exhibitors/me/overview");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should handle invalid JSON payloads gracefully without exposing stack traces", async () => {
    const res = await request(app)
      .post("/api/v1/content/contact")
      .set("Content-Type", "application/json")
      .send("{ invalid json syntax");

    expect(res.status).toBe(400);
  });

  it("should reject arbitrary *.vercel.app and localhost origins when NODE_ENV is production", () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevFrontend = process.env.FRONTEND_URL;
    try {
      process.env.NODE_ENV = "production";
      process.env.FRONTEND_URL = "https://hbs-official.vercel.app";

      expect(isOriginAllowed("https://attacker-clone.vercel.app")).toBe(false);
      expect(isOriginAllowed("https://attacker-clone.onrender.com")).toBe(false);
      expect(isOriginAllowed("http://localhost:8443")).toBe(false);
      expect(isOriginAllowed("https://hbs-official.vercel.app")).toBe(true);
      expect(isOriginAllowed("https://hbs.ht")).toBe(true);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.FRONTEND_URL = prevFrontend;
    }
  });

  it("should reject external untrusted returnUrl to prevent open redirects", async () => {
    const res = await request(app)
      .post("/api/v1/tickets/purchase")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        eventSlug: "port-au-prince-2025",
        attendeeEmail: "visitor@gmail.com",
        quantity: 1,
        paymentMethod: "moncash",
        returnUrl: "https://evil-phishing.example.com/steal",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should reject PayPal webhooks missing cryptographic transmission headers", async () => {
    const res = await request(app)
      .post("/api/v1/payments/webhook/paypal")
      .send({
        id: "WH-FAKE-001",
        event_type: "PAYMENT.CAPTURE.COMPLETED",
        resource: { id: "CAP-FAKE", custom_id: "CMD-HBS-FAKE" },
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("should restrict /uploads/event-thumbnail strictly to ADMIN role", async () => {
    const res = await request(app)
      .post("/api/v1/uploads/event-thumbnail")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        base64Data: "iVBORw0KGgo=",
        fileName: "thumb.png",
        mimeType: "image/png",
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("should reject insecure default secrets and localhost database URLs during production env validation", () => {
    expect(() =>
      validateProductionEnv({
        ...env,
        NODE_ENV: "production",
        JWT_SECRET: "hbs_super_secret_jwt_signing_key_2026_production_grade",
      }),
    ).toThrow(/Invalid production environment configuration/);

    expect(() =>
      validateProductionEnv({
        ...env,
        NODE_ENV: "production",
        DATABASE_URL: "postgres://user:pass@localhost:5432/hbs_db",
      }),
    ).toThrow(/Invalid production environment configuration/);
  });

  it("should resolve a clean single frontend origin for OAuth redirects even when FRONTEND_URL is comma-separated", () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevFrontend = process.env.FRONTEND_URL;
    try {
      process.env.NODE_ENV = "production";
      process.env.FRONTEND_URL = "hbssummit.org,www.hbssummit.org,https://hbs-code.vercel.app,https://hbssummit.org";

      expect(resolvePrimaryFrontendUrl()).toBe("https://hbs-code.vercel.app");
      expect(resolvePrimaryFrontendUrl("https://hbssummit.org")).toBe("https://hbssummit.org");
      expect(resolvePrimaryFrontendUrl("https://evil.example.com")).toBe("https://hbs-code.vercel.app");
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.FRONTEND_URL = prevFrontend;
    }
  });
});
