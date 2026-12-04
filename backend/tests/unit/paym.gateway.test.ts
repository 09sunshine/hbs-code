import { describe, it, expect, vi, afterEach } from "vitest";
import crypto from "crypto";
import { z } from "zod";
import {
  PaymGateway,
  generatePaymReferenceId,
  mapPaymTransStatus,
  normalizeHaitianPhone,
  normalizePaymentProvider,
} from "../../src/integrations/payments/paym/paym.gateway.js";
import { env } from "../../src/config/env.js";

describe("Pay'm Gateway Unit Hardening Tests", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("mapPaymTransStatus should strictly map trans_status variants", () => {
    expect(mapPaymTransStatus("ok")).toBe("PAID");
    expect(mapPaymTransStatus("OK")).toBe("PAID");
    expect(mapPaymTransStatus("success")).toBe("PAID");
    expect(mapPaymTransStatus("succes")).toBe("PAID");
    expect(mapPaymTransStatus("completed")).toBe("PAID");
    expect(mapPaymTransStatus("paid")).toBe("PAID");

    expect(mapPaymTransStatus("failed")).toBe("FAILED");
    expect(mapPaymTransStatus("cancelled")).toBe("FAILED");
    expect(mapPaymTransStatus("canceled")).toBe("FAILED");
    expect(mapPaymTransStatus("error")).toBe("FAILED");

    expect(mapPaymTransStatus("no")).toBe("PENDING");
    expect(mapPaymTransStatus("")).toBe("PENDING");
    expect(mapPaymTransStatus(undefined)).toBe("PENDING");
    expect(mapPaymTransStatus(null)).toBe("PENDING");
  });

  it("normalizePaymentProvider & normalizeHaitianPhone handle aliases and 8-digit numbers", () => {
    expect(normalizePaymentProvider("paym")).toBe("PAYM");
    expect(normalizePaymentProvider("moncash")).toBe("PAYM");
    expect(normalizePaymentProvider("natcash")).toBe("PAYM");
    expect(normalizePaymentProvider("MonCash/NatCash")).toBe("PAYM");
    expect(normalizePaymentProvider("paypal")).toBe("PAYPAL");

    expect(normalizeHaitianPhone("38123456")).toBe("50938123456");
    expect(normalizeHaitianPhone("+509 3812-3456")).toBe("50938123456");
    expect(normalizeHaitianPhone("123")).toBeNull();
  });

  it("verifyPayment NEVER treats API status: true with trans_status: 'no' as PAID", async () => {
    const gateway = new PaymGateway();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: true,
          trans_status: "no",
          transaction_id: "261128296452",
          refference_id: "CMD-UNPAID-1",
          montant: 3250,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const res = await gateway.verifyPayment({ referenceId: "CMD-UNPAID-1" });
    expect(res.isPaid).toBe(false);
    expect(res.status).toBe("PENDING");
  });

  it("verifyPayment marks PAID only when trans_status is ok/success/completed/paid", async () => {
    const gateway = new PaymGateway();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: true,
          trans_status: "ok",
          transaction_id: "261128296452",
          refference_id: "CMD-PAID-1",
          montant: 3250,
          provider_transac: "mc_99887766",
          toPhone: "50938123456",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const res = await gateway.verifyPayment({ referenceId: "CMD-PAID-1" });
    expect(res.isPaid).toBe(true);
    expect(res.status).toBe("PAID");
    expect(res.providerTransactionId).toBe("mc_99887766");
  });

  it("verifyWebhook validates HMAC-SHA256 across header casings and flat/nested payloads", async () => {
    const gateway = new PaymGateway();

    const nestedPayload = JSON.stringify({
      event: "transaction.created",
      data: {
        transaction: {
          transaction_id: "998877",
          refference_id: "CMD-NESTED-1",
          status: "no",
          amount: 1000,
        },
      },
    });
    const sig1 = crypto.createHmac("sha256", env.PAYM_CLIENT_SECRET).update(nestedPayload).digest("hex");

    const r1 = await gateway.verifyWebhook(nestedPayload, { "x-signature": sig1 });
    expect(r1.isValid).toBe(true);
    expect(r1.newStatus).toBe("PENDING");
    expect(r1.referenceId).toBe("CMD-NESTED-1");

    const flatPayload = JSON.stringify({
      event: "transaction.status_changed",
      data: {
        transaction_id: "998878",
        reference_id: "CMD-FLAT-1",
        new_status: "ok",
        provider_transac: "prov_flat_1",
      },
    });
    const sig2 = crypto.createHmac("sha256", env.PAYM_CLIENT_SECRET).update(flatPayload).digest("hex");

    const r2 = await gateway.verifyWebhook(flatPayload, { Signature: `sha256=${sig2}` });
    expect(r2.isValid).toBe(true);
    expect(r2.newStatus).toBe("PAID");
    expect(r2.providerPaymentId).toBe("prov_flat_1");

    // Missing or tampered signature must ALWAYS be rejected
    const rInvalid = await gateway.verifyWebhook(flatPayload, {});
    expect(rInvalid.isValid).toBe(false);

    const rTampered = await gateway.verifyWebhook(flatPayload + " ", { "X-Webhook-Signature": sig2 });
    expect(rTampered.isValid).toBe(false);
  });

  it("createPaymentIntent enforces 20 HTG min & sends return_url/lien_retour/redirect_url on moncash", async () => {
    const gateway = new PaymGateway();

    await expect(
      gateway.createPaymentIntent({
        amount: 15,
        currency: "HTG",
        referenceId: "CMD-LOW",
        paymentMethod: "moncash",
      }),
    ).rejects.toThrow(/20 HTG/);

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: true,
          transaction_id: "tx_moncash_1",
          url: "https://plopplop.solutionip.app/checkout/tx_moncash_1",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const res = await gateway.createPaymentIntent({
      amount: 500,
      currency: "HTG",
      referenceId: generatePaymReferenceId("CMD"),
      paymentMethod: "moncash",
    });

    expect(res.redirectUrl).toContain("tx_moncash_1");
    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(sentBody.return_url).toBeDefined();
    expect(sentBody.lien_retour).toBeDefined();
    expect(sentBody.redirect_url).toBeDefined();
  });

  it("createPaymentIntent falls back from failing natcash redirect to natcash_ussd with fresh ref & no return_url", async () => {
    const gateway = new PaymGateway();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response("<html><title>403 Forbidden</title></html>", {
          status: 403,
          headers: { "content-type": "text/html" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: true,
            transaction_id: "tx_ussd_99",
            message: "USSD prompt initiated",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const originalRef = "CMD-ORIG-NC-1";
    const res = await gateway.createPaymentIntent({
      amount: 500,
      currency: "HTG",
      referenceId: originalRef,
      paymentMethod: "natcash",
      phoneNumber: "38123456",
    });

    expect(res.isUssd).toBe(true);
    expect(res.effectivePaymentMethod).toBe("natcash_ussd");
    expect(res.referenceId).toBeDefined();
    expect(res.referenceId).not.toBe(originalRef);
    expect(res.previousReferenceId).toBe(originalRef);
    expect(res.redirectUrl).toBeNull();

    const secondPayload = JSON.parse(String(fetchSpy.mock.calls[1][1]?.body));
    expect(secondPayload.payment_method).toBe("natcash_ussd");
    expect(secondPayload.phone_number).toBe("50938123456");
    expect(secondPayload.return_url).toBeUndefined();
    expect(secondPayload.lien_retour).toBeUndefined();
    expect(secondPayload.redirect_url).toBeUndefined();
  });

  it("createPaymentIntent sanitizes upstream HTML 403 on natcash without phone into 503 AppError", async () => {
    const gateway = new PaymGateway();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("<html><body><h1>403 Forbidden</h1></body></html>", {
        status: 403,
        headers: { "content-type": "text/html" },
      }),
    );

    await expect(
      gateway.createPaymentIntent({
        amount: 500,
        currency: "HTG",
        referenceId: "CMD-NC-NOPHONE",
        paymentMethod: "natcash",
      }),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "NATCASH_GATEWAY_UNAVAILABLE",
    });
  });

  it("Zod return URL schema safely coerces numeric Pay'm params and preserves unknown params", async () => {
    const { parsePaymReturnParams, hasPaymReturnQuery } = await import(
      "../../../frontend/src/utils/paymentReturn.js"
    );

    const parsedNumeric = parsePaymReturnParams({
      statut: "ok",
      id_transaction: 261128296452,
      montant: 3250,
      refference_id: 987654321,
      extra_custom: "abc",
    } as any);

    expect(parsedNumeric.statut).toBe("ok");
    expect(parsedNumeric.transactionId).toBe("261128296452");
    expect(parsedNumeric.montant).toBe("3250");
    expect(parsedNumeric.referenceId).toBe("987654321");
    expect((parsedNumeric.raw as any).extra_custom).toBe("abc");

    const parsedQuery = parsePaymReturnParams("?statut=no&id_transaction=261128296452&refference_id=CMD-TEST-99");
    expect(parsedQuery.statut).toBe("no");
    expect(parsedQuery.transactionId).toBe("261128296452");
    expect(parsedQuery.referenceId).toBe("CMD-TEST-99");

    expect(hasPaymReturnQuery("?id_transaction=261128296452&statut=ok")).toBe(true);
    expect(hasPaymReturnQuery("?foo=bar")).toBe(false);
  });
});
