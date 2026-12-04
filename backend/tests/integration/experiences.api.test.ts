import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { EntitlementsService } from "../../src/services/entitlements.service.js";

const visitorUser = {
  id: "usr_visitor_exp_test",
  email: "exp_visitor@test.com",
  role: "VISITOR",
  name: "Patrick Desir",
};

const visitorToken = jwt.sign(visitorUser, env.JWT_SECRET, { expiresIn: "1h" });

describe("VIP Experiences, B2B Meetings & Entitlement Isolation Tests", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  let bookedReferenceId = "";

  it("GET /api/v1/experiences should return list of published VIP experiences and after-parties", async () => {
    const res = await request(app).get("/api/v1/experiences");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);

    const first = res.body.data[0];
    expect(first).toHaveProperty("title");
    expect(first).toHaveProperty("priceUsd");
  });

  it("POST /api/v1/experiences/book should stay PENDING and withhold entitlement until Pay'm verifies PAID", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: true,
          transaction_id: "tx_exp_1",
          url: "https://plopplop.solutionip.app/pay/tx_exp_1",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const res = await request(app)
      .post("/api/v1/experiences/book")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        experienceId: "exp_vip_dinner_paup",
        attendeeName: "Patrick Desir",
        attendeeEmail: "exp_visitor@test.com",
        paymentMethod: "moncash",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("bookingReference");
    expect(res.body.data.status).toBe("PENDING");
    bookedReferenceId = res.body.data.referenceId;

    // Entitlement MUST NOT be unlocked yet!
    const hasVipBeforePay = await EntitlementsService.hasEntitlement(visitorUser.id, "VIP_EXPERIENCE");
    expect(hasVipBeforePay).toBe(false);
  });

  it("GET /api/v1/experiences/my-bookings unlocks confirmed passes ONLY after payment verification PAID", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: true,
          trans_status: "ok",
          transaction_id: "tx_exp_1",
          refference_id: bookedReferenceId,
          montant: 19688,
          provider_transac: `prov_exp_${Date.now()}`,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const verifyRes = await request(app)
      .post("/api/v1/payments/verify")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({ referenceId: bookedReferenceId, provider: "PAYM" });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.isPaid).toBe(true);

    const res = await request(app)
      .get("/api/v1/experiences/my-bookings")
      .set("Authorization", `Bearer ${visitorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].attendeeEmail).toBe("exp_visitor@test.com");

    const hasVipAfterPay = await EntitlementsService.hasEntitlement(visitorUser.id, "VIP_EXPERIENCE");
    expect(hasVipAfterPay).toBe(true);
  });

  it("POST /api/v1/experiences/b2b/request should schedule a B2B meeting with an exhibitor", async () => {
    const res = await request(app)
      .post("/api/v1/experiences/b2b/request")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        counterpartId: "org_ayiticorp_01",
        counterpartName: "Lakou Atelier",
        scheduledTime: "Day 1 - 02:30 PM",
        meetingLocation: "B2B Deal Lounge Booth B-14",
        notes: "Discussing distribution of artisanal goods across department stores.",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("CONFIRMED");
    expect(res.body.data.counterpartName).toBe("Lakou Atelier");
  });

  it("GET /api/v1/experiences/b2b/my-meetings should list user's scheduled B2B matchmaking meetings", async () => {
    const res = await request(app)
      .get("/api/v1/experiences/b2b/my-meetings")
      .set("Authorization", `Bearer ${visitorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.some((m: any) => m.counterpartName === "Lakou Atelier")).toBe(true);
  });

  it("Strict Access Entitlement Isolation: Standard ticket must NOT unlock VIP lounges or B2B lounges", async () => {
    const standardUserId = `usr_std_${Date.now()}`;

    // Grant ONLY standard summit admission
    await EntitlementsService.grantEntitlement({
      userId: standardUserId,
      entitlementType: "SUMMIT_ACCESS",
      referenceId: "TICKET-STANDARD-01",
    });

    // Standard user has summit admission
    const hasSummit = await EntitlementsService.hasEntitlement(standardUserId, "SUMMIT_ACCESS");
    expect(hasSummit).toBe(true);

    // Standard user MUST NOT have VIP Lounge or B2B Meetings
    const hasVip = await EntitlementsService.hasEntitlement(standardUserId, "VIP_LOUNGE");
    expect(hasVip).toBe(false);

    const hasB2B = await EntitlementsService.hasEntitlement(standardUserId, "B2B_MEETINGS");
    expect(hasB2B).toBe(false);

    const hasAfterParty = await EntitlementsService.hasEntitlement(standardUserId, "AFTER_PARTY");
    expect(hasAfterParty).toBe(false);
  }, 15000);
});
