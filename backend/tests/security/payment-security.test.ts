import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { CurrencyService } from "../../src/services/currency.service.js";

describe("Payment Security & Live Currency Conversion", () => {
  it("CurrencyService should fetch live USD to HTG rate and convert correctly", async () => {
    const rateData = await CurrencyService.getUsdToHtgRate();
    expect(rateData).toHaveProperty("rate");
    expect(typeof rateData.rate).toBe("number");
    expect(rateData.rate).toBeGreaterThan(100); // Realistic HTG rate is ~130+

    const conversion = await CurrencyService.convertUsdToHtg(100);
    expect(conversion.amountUsd).toBe(100);
    expect(conversion.amountHtg).toBe(Math.round(100 * rateData.rate));
  });

  it("GET /api/v1/payments/exchange-rate should return current live exchange rate in <300ms", async () => {
    // Warm up exchange rate cache to eliminate initial remote HTTP latency
    await request(app).get("/api/v1/payments/exchange-rate");

    const start = Date.now();
    const res = await request(app).get("/api/v1/payments/exchange-rate");
    const duration = Date.now() - start;

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.baseCurrency).toBe("USD");
    expect(res.body.data.targetCurrency).toBe("HTG");
    expect(res.body.data.rate).toBeGreaterThan(100);
    expect(duration).toBeLessThan(300); // Cached sub-300ms performance
  });

  it("POST /api/v1/payments/create-intent should prevent client-side price tampering", async () => {
    // Attempting to buy booth C-01 (worth $850) with tampered client amount of $1.00
    const res = await request(app)
      .post("/api/v1/payments/create-intent")
      .send({
        orderType: "BOOTH",
        boothNumber: "C-01",
        amount: 1.0, // TAMPER ATTEMPT
        paymentMethod: "paypal",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    // Server must ignore client's $1.00 and enforce the authoritative $850.00
    expect(res.body.data.amountUsd).toBe(850);
  });

  it("OPTIONS preflight requests should succeed with 204 and 24-hour cache header", async () => {
    const res = await request(app)
      .options("/api/v1/tickets/purchase")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "Content-Type, Authorization, Idempotency-Key");

    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-max-age"]).toBe("86400");
  });

  it("Idempotency-Key should return cached replay and prevent duplicate payment intents", async () => {
    const testKey = `test-key-${Date.now()}`;
    const payload = {
      orderType: "GENERAL",
      amount: 50,
      description: "Idempotency Test",
      paymentMethod: "paypal",
    };

    const firstRes = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Idempotency-Key", testKey)
      .send(payload);

    expect(firstRes.status).toBe(201);
    const firstRef = firstRes.body.data.referenceId;

    // Second request with same idempotency key
    const secondRes = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Idempotency-Key", testKey)
      .send(payload);

    expect(secondRes.status).toBe(201);
    expect(secondRes.headers["x-cache-lookup"]).toBe("HIT-IDEMPOTENT");
    expect(secondRes.body.data.referenceId).toBe(firstRef);
  });
});

