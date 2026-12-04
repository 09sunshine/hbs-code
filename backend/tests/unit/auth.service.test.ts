import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { AuthController } from "../../src/modules/auth/auth.controller.js";

describe("Real Authentication & Account Lifecycle Tests", () => {
  const testEmail = `newuser_${Date.now()}@example.com`;
  const testPassword = "SecurePassword123!";

  it("POST /api/v1/auth/sign-up/email should create a new account and return session token", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: "Marc Antoine",
        email: testEmail,
        password: testPassword,
        role: "VISITOR",
        phone: "+509 3411 2233",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data.user.email).toBe(testEmail);
  });

  it("POST /api/v1/auth/sign-up/email should reject duplicate email registrations with 409 Conflict", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: "Marc Antoine Duplicate",
        email: testEmail,
        password: testPassword,
        role: "VISITOR",
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/sign-in/email should reject wrong password with 401 Unauthorized", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-in/email")
      .send({
        email: testEmail,
        password: "IncorrectPassword!",
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/sign-in/email should sign in verified user and return JWT token", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-in/email")
      .send({
        email: testEmail,
        password: testPassword,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data.user.email).toBe(testEmail);
  });

  it("POST /api/v1/auth/sign-in/email or session check should verify real seeded admin account", async () => {
    if (process.env.SEED_ADMIN_PASSWORD) {
      const res = await request(app)
        .post("/api/v1/auth/sign-in/email")
        .send({
          email: "pitersondugue@gmail.com",
          password: process.env.SEED_ADMIN_PASSWORD,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe("ADMIN");
    } else {
      const token = AuthController.generateToken({
        id: "usr_admin_piterson",
        email: "pitersondugue@gmail.com",
        role: "ADMIN",
        roles: ["ADMIN"],
        name: "Piterson Dugue",
      });
      const res = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe("ADMIN");
    }
  });
});

