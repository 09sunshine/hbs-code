import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../../src/app.js";
import { env } from "../../src/config/env.js";

const exhibitorToken = jwt.sign(
  { id: "usr_exhibitor_1", email: "exhibitor@ayiticorp.ht", role: "EXHIBITOR", name: "Lakou Atelier" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

describe("Booths & Reservation API Integration", () => {
  it("GET /api/v1/booths/available should return booth inventory with status", async () => {
    const res = await request(app).get("/api/v1/booths/available?eventSlug=port-au-prince-2025");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    const b14 = res.body.data.find((b: any) => b.boothNumber === "B-14");
    expect(b14).toBeDefined();
    expect(b14.status).toBe("reserved");
  });

  it("POST /api/v1/booths/reserve should reject reservation of already reserved booth", async () => {
    const res = await request(app)
      .post("/api/v1/booths/reserve")
      .set("Authorization", `Bearer ${exhibitorToken}`)
      .send({
        eventSlug: "port-au-prince-2025",
        boothNumber: "B-14",
        companyName: "Contender Corp",
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("POST /api/v1/booths/reserve should create a temporary hold for available booth", async () => {
    const res = await request(app)
      .post("/api/v1/booths/reserve")
      .set("Authorization", `Bearer ${exhibitorToken}`)
      .send({
        eventSlug: "port-au-prince-2025",
        boothNumber: "A-02",
        companyName: "New Haitian Brand",
        paymentMethod: "moncash",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("holdExpiresAt");
    expect(res.body.data.boothNumber).toBe("A-02");
  });
});
