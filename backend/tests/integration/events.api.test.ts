import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";

describe("Events API Integration", () => {
  it("GET /api/v1/events should return list of published summit events", async () => {
    const res = await request(app).get("/api/v1/events");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("GET /api/v1/events?city=Cap-Haïtien should filter by city", async () => {
    const res = await request(app).get("/api/v1/events?city=Cap-Haïtien");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.every((e: any) => e.city === "Cap-Haïtien")).toBe(true);
  });

  it("GET /api/v1/events/:slug with invalid slug should return 404", async () => {
    const res = await request(app).get("/api/v1/events/non-existent-summit-999");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

