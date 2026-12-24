import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { app } from "../../src/app.js";
import { env } from "../../src/config/env.js";

const userAToken = jwt.sign(
  { id: "usr_pay_user_a", email: "usera@hbs.ht", role: "VISITOR", name: "User A" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

const userBToken = jwt.sign(
  { id: "usr_pay_user_b", email: "userb@hbs.ht", role: "VISITOR", name: "User B" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

describe("Payments API Hardening Integration Tests (Pay'm & Security)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("POST /api/v1/payments/create-intent creates PENDING order and enforces strict validation", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url: any) => {
      if (String(url).includes("plopplop")) {
        return new Response(
          JSON.stringify({
            status: true,
            transaction_id: "tx_init_001",
            url: "https://plopplop.solutionip.app/pay/tx_init_001",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ rates: { HTG: 131.25 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    const res = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        amount: 250,
        currency: "HTG",
        provider: "PAYM",
        paymentMethod: "moncash",
        phoneNumber: "38123456",
        description: "Hardened Ticket Order",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("referenceId");
    expect(res.body.data).toHaveProperty("transactionId", "tx_init_001");
    expect(res.body.data.orderStatus).toBe("PENDING");

    // Strict schema rejects injected isPaid field
    const tampered = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        amount: 250,
        currency: "HTG",
        isPaid: true,
      });
    expect(tampered.status).toBe(400);
    expect(tampered.body.error.code).toBe("VALIDATION_ERROR");

    // Rejects amount < 20 HTG for Pay'm
    const tooLow = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        amount: 10,
        currency: "HTG",
        paymentMethod: "moncash",
      });
    expect(tooLow.status).toBe(400);
  });

  it("Abandoned checkout retry creates a fresh unique referenceId & archived references still verify", async () => {
    const runId = Date.now();
    let callCount = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url: any) => {
      const u = String(url);
      if (!u.includes("plopplop")) {
        return new Response(JSON.stringify({ rates: { HTG: 131.25 } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      callCount++;
      if (u.includes("paiement-verify")) {
        return new Response(
          JSON.stringify({ status: true, trans_status: "no", transaction_id: `tx_retry_${runId}_2` }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          status: true,
          transaction_id: `tx_retry_${runId}_${callCount}`,
          url: `https://paym.test/${callCount}`,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    // Initial checkout
    const initRes = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ amount: 500, currency: "HTG", paymentMethod: "moncash" });

    expect(initRes.status).toBe(201);
    const firstRef = initRes.body.data.referenceId;

    // Explicit retry after abandoned checkout
    const retryRes = await request(app)
      .post("/api/v1/payments/retry")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ referenceId: firstRef, paymentMethod: "moncash" });

    expect(retryRes.status).toBe(201);
    const secondRef = retryRes.body.data.referenceId;
    expect(secondRef).not.toBe(firstRef);
    expect(retryRes.body.data.previousReferences).toContain(firstRef);

    // IDOR: User B cannot read status or retry User A's order
    const idorRes = await request(app)
      .get(`/api/v1/payments/status/${secondRef}`)
      .set("Authorization", `Bearer ${userBToken}`);
    expect(idorRes.status).toBe(403);

    // Verify with trans_status="no" MUST keep status PENDING
    const verifyPending = await request(app)
      .post("/api/v1/payments/verify")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ referenceId: firstRef, provider: "PAYM" }); // using archived ref!

    expect(verifyPending.status).toBe(200);
    expect(verifyPending.body.data.isPaid).toBe(false);
    expect(verifyPending.body.data.status).toBe("PENDING");

    // Late webhook referencing ARCHIVED firstRef transitions order to PAID
    const webhookBody = JSON.stringify({
      event: "transaction.status_changed",
      data: {
        transaction: {
          transaction_id: `tx_retry_${runId}_1`,
          refference_id: firstRef,
          provider_transac: `prov_retry_${runId}`,
          new_status: "ok",
          amount: 500,
        },
      },
    });
    const sig = crypto.createHmac("sha256", env.PAYM_CLIENT_SECRET).update(webhookBody).digest("hex");

    const webhookRes = await request(app)
      .post("/paym/webhook")
      .set("Content-Type", "application/json")
      .set("x-webhook-signature", `sha256=${sig}`)
      .send(webhookBody);

    expect(webhookRes.status).toBe(200);

    // Status endpoint now reflects PAID (and never creates a new checkout session)
    const statusRes = await request(app)
      .get(`/api/v1/payments/status/${secondRef}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.isPaid).toBe(true);
    expect(statusRes.body.data.status).toBe("PAID");
  });

  it("Webhooks handle transaction.created (status 'no') as PENDING, reject invalid signatures & block replay", async () => {
    const runId = Date.now();
    let whIdx = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url: any) => {
      const u = String(url);
      if (!u.includes("plopplop")) {
        return new Response(JSON.stringify({ rates: { HTG: 131.25 } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      whIdx++;
      return new Response(
        JSON.stringify({ status: true, transaction_id: `tx_wh_${runId}_${whIdx}`, url: `https://paym.test/w${whIdx}` }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const o1 = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ amount: 300, currency: "HTG", paymentMethod: "moncash" });
    const o2 = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ amount: 300, currency: "HTG", paymentMethod: "moncash" });

    const ref1 = o1.body.data.referenceId;
    const ref2 = o2.body.data.referenceId;

    // 1. Reject unsigned webhook
    const unsignedRes = await request(app)
      .post("/webhook/paym")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ event: "transaction.status_changed", transaction: { reference_id: ref1, new_status: "ok" } }));
    expect(unsignedRes.status).toBe(401);

    // 2. transaction.created with status "no" must leave order PENDING
    const createdBody = JSON.stringify({
      event: "transaction.created",
      transaction_id: `tx_wh_${runId}_1`,
      refference_id: ref1,
      status: "no",
    });
    const createdSig = crypto.createHmac("sha256", env.PAYM_CLIENT_SECRET).update(createdBody).digest("hex");
    const createdRes = await request(app)
      .post("/api/v1/payments/webhook/paym")
      .set("Content-Type", "application/json")
      .set("x-signature", createdSig)
      .send(createdBody);
    expect(createdRes.status).toBe(200);

    const checkPending = await request(app)
      .get(`/api/v1/payments/status/${ref1}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(checkPending.body.data.isPaid).toBe(false);
    expect(checkPending.body.data.status).toBe("PENDING");

    // 3. Verified PAID webhook settles ref1
    const sharedProviderId = `unique_prov_${runId}`;
    const paidBody = JSON.stringify({
      event: "transaction.status_changed",
      transaction: {
        transaction_id: `tx_wh_${runId}_1`,
        reference_id: ref1,
        provider_transac: sharedProviderId,
        new_status: "ok",
        amount: 300,
      },
    });
    const paidSig = crypto.createHmac("sha256", env.PAYM_CLIENT_SECRET).update(paidBody).digest("hex");
    const paidRes = await request(app)
      .post("/api/v1/payments/paym/webhook")
      .set("Content-Type", "application/json")
      .set("X-Webhook-Signature", `sha256=${paidSig}`)
      .send(paidBody);
    expect(paidRes.status).toBe(200);

    // 4. Replay attack: using the SAME provider_transac on ref2 must be blocked (409)
    const replayBody = JSON.stringify({
      event: "transaction.status_changed",
      transaction: {
        transaction_id: `tx_wh_${runId}_2`,
        reference_id: ref2,
        provider_transac: sharedProviderId,
        new_status: "ok",
        amount: 300,
      },
    });
    const replaySig = crypto.createHmac("sha256", env.PAYM_CLIENT_SECRET).update(replayBody).digest("hex");
    const replayRes = await request(app)
      .post("/api/v1/payments/webhook/paym")
      .set("Content-Type", "application/json")
      .set("X-Webhook-Signature", replaySig)
      .send(replayBody);
    expect(replayRes.status).toBe(409);

    const checkRef2 = await request(app)
      .get(`/api/v1/payments/status/${ref2}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(checkRef2.body.data.isPaid).toBe(false);
    expect(checkRef2.body.data.status).toBe("PENDING");
  });
});
