import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../../src/app.js";
import { QRService } from "../../src/services/qr.service.js";
import { env } from "../../src/config/env.js";

const staffToken = jwt.sign(
  { id: "usr_staff_001", email: "staff@hbs.ht", role: "CHECKIN_STAFF", name: "HBS Check-in Staff" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

describe("Staff Ticket Check-In API Integration", () => {
  it("POST /api/v1/checkin/verify should verify a valid generated QR token", async () => {
    const { token } = await QRService.generateTicketQR({
      ticketCode: "HBS-CHECKIN-001",
      eventId: "port-au-prince-2025",
      attendeeEmail: "attendee@test.com",
    });

    const res = await request(app)
      .post("/api/v1/checkin/verify")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.ticketCode).toBe("HBS-CHECKIN-001");
  });

  it("POST /api/v1/checkin/redeem should redeem ticket and prevent duplicate check-in", async () => {
    const { token } = await QRService.generateTicketQR({
      ticketCode: "HBS-REDEEM-DUPE",
      eventId: "port-au-prince-2025",
      attendeeEmail: "dupe@test.com",
    });

    // First scan: should succeed
    const firstRes = await request(app)
      .post("/api/v1/checkin/redeem")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token });

    expect(firstRes.status).toBe(200);
    expect(firstRes.body.success).toBe(true);
    expect(firstRes.body.data.status).toBe("USED");

    // Second scan with same QR: must be rejected with 409 Conflict
    const secondRes = await request(app)
      .post("/api/v1/checkin/redeem")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ token });

    expect(secondRes.status).toBe(409);
    expect(secondRes.body.success).toBe(false);
    expect(secondRes.body.error.code).toBe("CONFLICT");
  });
});
