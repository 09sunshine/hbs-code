import { describe, it, expect } from "vitest";
import { QRService } from "../../src/services/qr.service.js";

describe("QRService Security & Verification", () => {
  it("should generate a valid HMAC-signed QR token and data URL", async () => {
    const { token, qrDataUrl } = await QRService.generateTicketQR({
      ticketCode: "HBS-TEST-001",
      eventId: "port-au-prince-2025",
      attendeeEmail: "visitor@haitianbusinesssummit.com",
    });

    expect(token).toBeDefined();
    expect(token).toContain(".");
    expect(qrDataUrl).toMatch(/^data:image\/png;base64,/);

    const verification = QRService.verifyTicketQR(token);
    expect(verification.valid).toBe(true);
    expect(verification.payload?.ticketCode).toBe("HBS-TEST-001");
    expect(verification.payload?.eventId).toBe("port-au-prince-2025");
  });

  it("should reject forged or tampered QR tokens", () => {
    const forgedToken = "eyJuYW1lIjoiZmFrZSJ9.forged_signature_xyz";
    const result = QRService.verifyTicketQR(forgedToken);
    expect(result.valid).toBe(false);
  });

  it("should reject tokens where payload was altered after signing", async () => {
    const { token } = await QRService.generateTicketQR({
      ticketCode: "HBS-ORIGINAL",
      eventId: "port-au-prince-2025",
      attendeeEmail: "original@hbs.com",
    });

    const [serialized, sig] = token.split(".");
    // Tamper with serialized part
    const tamperedSerialized = serialized.slice(0, -3) + "xyz";
    const tamperedToken = `${tamperedSerialized}.${sig}`;

    const result = QRService.verifyTicketQR(tamperedToken);
    expect(result.valid).toBe(false);
  });
});

