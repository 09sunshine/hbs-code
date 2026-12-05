import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { AuthController } from "../../src/modules/auth/auth.controller.js";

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

  it("Admin Event CRUD: create -> instant cache-invalidated edit (PUT) -> sub-100ms warm read -> delete (DELETE)", async () => {
    const adminToken = AuthController.generateToken({
      id: "usr_admin_piterson",
      email: "pitersondugue@gmail.com",
      role: "ADMIN",
      roles: ["ADMIN"],
      name: "Piterson Dugue",
    });

    const createRes = await request(app)
      .post("/api/v1/admin/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: `Test Summit ${Date.now()}`,
        city: "Jacmel",
        venue: "Centre Artisanal",
        dateDisplay: "20–21 Nov 2026",
        price: "$30",
      });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.data.id;
    expect(createdId).toBeTruthy();

    try {
      // Prime cache
      await request(app).get("/api/v1/admin/events").set("Authorization", `Bearer ${adminToken}`);
      await request(app).get("/api/v1/events");

      // Warm read latency < 100ms
      const tWarm0 = Date.now();
      const warmRes = await request(app).get("/api/v1/admin/events").set("Authorization", `Bearer ${adminToken}`);
      const warmDuration = Date.now() - tWarm0;
      expect(warmRes.status).toBe(200);
      expect(warmDuration).toBeLessThan(100);

      // Update event in DB & verify instant cache invalidation
      const updatedTitle = "HBS Jacmel Updated Live";
      const updateRes = await request(app)
        .put(`/api/v1/admin/events/${createdId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          title: updatedTitle,
          price: "$45",
          status: "Early access",
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.title).toBe(updatedTitle);
      expect(updateRes.body.data.price).toBe("$45");
      expect(updateRes.body.data.status).toBe("Early access");

      const afterEditAdmin = await request(app).get("/api/v1/admin/events").set("Authorization", `Bearer ${adminToken}`);
      expect(afterEditAdmin.body.data.some((e: any) => e.id === createdId && e.title === updatedTitle)).toBe(true);

      const afterEditPublic = await request(app).get("/api/v1/events");
      expect(afterEditPublic.body.data.some((e: any) => e.id === createdId && e.title === updatedTitle)).toBe(true);
    } finally {
      const delRes = await request(app)
        .delete(`/api/v1/admin/events/${createdId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deleted).toBe(true);

      const afterDeleteAdmin = await request(app).get("/api/v1/admin/events").set("Authorization", `Bearer ${adminToken}`);
      expect(afterDeleteAdmin.body.data.some((e: any) => e.id === createdId)).toBe(false);
    }
  });
});

