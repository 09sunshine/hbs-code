import crypto from "crypto";
import QRCode from "qrcode";
import { env } from "../config/env.js";

export interface TicketQRPayload {
  ticketCode: string;
  eventId: string;
  attendeeEmail: string;
  issuedAt: number;
}

export class QRService {
  private static secret = env.QR_SIGNING_SECRET;

  /**
   * Generates a tamper-proof HMAC-SHA256 signed payload and a QR image Data URL
   */
  static async generateTicketQR(payload: Omit<TicketQRPayload, "issuedAt">): Promise<{
    token: string;
    qrDataUrl: string;
  }> {
    const fullPayload: TicketQRPayload = {
      ...payload,
      issuedAt: Date.now(),
    };

    const serialized = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
    const signature = crypto
      .createHmac("sha256", this.secret)
      .update(serialized)
      .digest("base64url");

    const token = `${serialized}.${signature}`;

    const qrDataUrl = await QRCode.toDataURL(token, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 400,
      color: {
        dark: "#091b30",
        light: "#fbf8f3",
      },
    });

    return { token, qrDataUrl };
  }

  /**
   * Verifies the HMAC-SHA256 signature of a scanned QR token
   */
  static verifyTicketQR(token: string): { valid: boolean; payload?: TicketQRPayload } {
    try {
      const parts = token.split(".");
      if (parts.length !== 2) return { valid: false };

      const [serialized, receivedSig] = parts;
      const expectedSig = crypto
        .createHmac("sha256", this.secret)
        .update(serialized)
        .digest("base64url");

      const receivedBuf = Buffer.from(receivedSig);
      const expectedBuf = Buffer.from(expectedSig);

      if (receivedBuf.length !== expectedBuf.length) {
        return { valid: false };
      }

      const isValid = crypto.timingSafeEqual(receivedBuf, expectedBuf);
      if (!isValid) return { valid: false };

      const jsonStr = Buffer.from(serialized, "base64url").toString("utf8");
      const payload: TicketQRPayload = JSON.parse(jsonStr);

      return { valid: true, payload };
    } catch {
      return { valid: false };
    }
  }
}

