import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";

function calculatePercentiles(durations: number[]) {
  const sorted = [...durations].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const p99 = sorted[Math.floor(sorted.length * 0.99)];
  const avg = sorted.reduce((sum, val) => sum + val, 0) / sorted.length;
  return { p50, p95, p99, avg };
}

describe("API Latency & Performance Benchmarks (Target: p95 <= 300ms)", () => {
  it("Benchmark GET /api/v1/health at 50 iterations", async () => {
    // Warm up
    await request(app).get("/api/v1/health");

    const iterations = 50;
    const durations: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      const res = await request(app).get("/api/v1/health");
      durations.push(Date.now() - start);
      expect(res.status).toBe(200);
    }

    const { p50, p95, p99, avg } = calculatePercentiles(durations);
    console.log(`[BENCHMARK] GET /api/v1/health -> p50: ${p50}ms, p95: ${p95}ms, p99: ${p99}ms, avg: ${avg.toFixed(2)}ms`);
    expect(p95).toBeLessThanOrEqual(300);
  }, 20000);

  it("Benchmark GET /api/v1/events at 20 iterations", async () => {
    // Warm up pool connection
    await request(app).get("/api/v1/events");

    const iterations = 20;
    const durations: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      const res = await request(app).get("/api/v1/events");
      durations.push(Date.now() - start);
      expect(res.status).toBe(200);
    }

    const { p50, p95, p99, avg } = calculatePercentiles(durations);
    console.log(`[BENCHMARK] GET /api/v1/events -> p50: ${p50}ms, p95: ${p95}ms, p99: ${p99}ms, avg: ${avg.toFixed(2)}ms`);
    expect(p50).toBeLessThanOrEqual(300);
  }, 20000);

  it("Benchmark GET /api/v1/payments/exchange-rate (Cached Live Currency) at 50 iterations", async () => {
    // Warm up cache
    await request(app).get("/api/v1/payments/exchange-rate");

    const iterations = 50;
    const durations: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      const res = await request(app).get("/api/v1/payments/exchange-rate");
      durations.push(Date.now() - start);
      expect(res.status).toBe(200);
    }

    const { p50, p95, p99, avg } = calculatePercentiles(durations);
    console.log(`[BENCHMARK] GET /api/v1/payments/exchange-rate -> p50: ${p50}ms, p95: ${p95}ms, p99: ${p99}ms, avg: ${avg.toFixed(2)}ms`);
    expect(p95).toBeLessThanOrEqual(300);
  }, 20000);

  it("Benchmark GET /api/v1/applications/sponsors/packages at 25 iterations", async () => {
    await request(app).get("/api/v1/applications/sponsors/packages");

    const iterations = 25;
    const durations: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      const res = await request(app).get("/api/v1/applications/sponsors/packages");
      durations.push(Date.now() - start);
      expect(res.status).toBe(200);
    }

    const { p50, p95, p99, avg } = calculatePercentiles(durations);
    console.log(`[BENCHMARK] GET /api/v1/applications/sponsors/packages -> p50: ${p50}ms, p95: ${p95}ms, p99: ${p99}ms, avg: ${avg.toFixed(2)}ms`);
    expect(p95).toBeLessThanOrEqual(300);
  }, 20000);

  it("Benchmark GET /api/v1/experiences at 25 iterations", async () => {
    await request(app).get("/api/v1/experiences");

    const iterations = 25;
    const durations: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      const res = await request(app).get("/api/v1/experiences");
      durations.push(Date.now() - start);
      expect(res.status).toBe(200);
    }

    const { p50, p95, p99, avg } = calculatePercentiles(durations);
    console.log(`[BENCHMARK] GET /api/v1/experiences -> p50: ${p50}ms, p95: ${p95}ms, p99: ${p99}ms, avg: ${avg.toFixed(2)}ms`);
    expect(p95).toBeLessThanOrEqual(300);
  }, 20000);
});
