import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { app } from "../../src/app.js";
import { QRService } from "../../src/services/qr.service.js";
import { env } from "../../src/config/env.js";

const staffToken = jwt.sign(
  { id: "usr_staff_checkin", email: "checkin@hbs.ht", role: "CHECKIN_STAFF", name: "Gate Controller" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

describe("Cryptographic QR Security & Anti-Tampering Tests", () => {
  it("should verify authentic QR token with valid HMAC signature", async () => {
    const { token } = await QRService.generateTicketQR({
      ticketCode: `HBS-AUTH-${Date.now()}`,
      eventId: "cap-haitien-2025",
      attendeeEmail: "valid.attendee@test.com",
    });

    const res = await request(app)
      .post("/api/v1/checkin/verify")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.valid).toBe(true);
  });

  it("should REJECT tampered QR token where payload was modified by an attacker", async () => {
    const { token } = await QRService.generateTicketQR({
      ticketCode: "HBS-ORIGINAL-VIP",
      eventId: "port-au-prince-2025",
      attendeeEmail: "real@test.com",
    });

    const [serializedB64, sigB64] = token.split(".");

    // Attacker modifies ticketCode inside base64 payload to claim a different pass
    const parsedPayload = JSON.parse(Buffer.from(serializedB64, "base64url").toString("utf8"));
    parsedPayload.ticketCode = "HBS-STOLEN-PASS";
    const forgedPayloadB64 = Buffer.from(JSON.stringify(parsedPayload)).toString("base64url");

    // Recombined token with original signature
    const forgedToken = `${forgedPayloadB64}.${sigB64}`;

    const res = await request(app)
      .post("/api/v1/checkin/verify")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token: forgedToken });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should REJECT forged QR token signed with a bogus HMAC secret", async () => {
    const fakeSecret = "completely_wrong_attacker_secret_key_12345678";
    const payloadB64 = Buffer.from(
      JSON.stringify({
        ticketCode: "HBS-COUNTERFEIT-999",
        eventId: "port-au-prince-2025",
        attendeeEmail: "attacker@fake.com",
        issuedAt: Date.now(),
      }),
    ).toString("base64url");

    const forgedSig = crypto
      .createHmac("sha256", fakeSecret)
      .update(payloadB64)
      .digest("base64url");

    const fakeToken = `${payloadB64}.${forgedSig}`;

    const res = await request(app)
      .post("/api/v1/checkin/verify")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token: fakeToken });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should REJECT malformed QR token", async () => {
    const res = await request(app)
      .post("/api/v1/checkin/verify")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token: "invalid.non-base64.token" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("Single-use enforcement: Concurrent check-in scans must allow exactly ONE redemption", async () => {
    const { token } = await QRService.generateTicketQR({
      ticketCode: `HBS-RACE-${Date.now()}`,
      eventId: "port-au-prince-2025",
      attendeeEmail: "race@test.com",
    });

    // Simulate two simultaneous scans from two devices
    const [scanA, scanB] = await Promise.all([
      request(app).post("/api/v1/checkin/redeem").set("Authorization", `Bearer ${staffToken}`).send({ token }),
      request(app).post("/api/v1/checkin/redeem").set("Authorization", `Bearer ${staffToken}`).send({ token }),
    ]);

    const statuses = [scanA.status, scanB.status];
    expect(statuses).toContain(200); // One must succeed
    expect(statuses).toContain(409); // The other must fail with 409 Conflict (already redeemed)
  });
});
