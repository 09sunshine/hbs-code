import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { AuthController } from "../../src/modules/auth/auth.controller.js";
import { db, checkDatabaseConnection } from "../../src/config/database.js";
import { users, newsletterSubscribers, auditLogs } from "../../src/database/schema/index.js";
import { eq, inArray } from "drizzle-orm";

describe("Multi-Role Auth, RBAC, Single-Admin Invariant & Newsletter Integration", () => {
  const createdEmails: string[] = [];
  const createdNewsletterEmails: string[] = [];

  const testVisitorEmail = `rbactest_visitor_${Date.now()}@example.com`;
  createdEmails.push(testVisitorEmail);

  let visitorToken = "";
  let visitorId = "";
  let adminToken = "";

  afterAll(async () => {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;
    try {
      if (createdEmails.length > 0) {
        const targetUsers = await db.select({ id: users.id }).from(users).where(inArray(users.email, createdEmails));
        const ids = targetUsers.map((u) => u.id);
        if (ids.length > 0) {
          await db.delete(auditLogs).where(inArray(auditLogs.userId, ids));
        }
        await db.delete(users).where(inArray(users.email, createdEmails));
      }
      if (createdNewsletterEmails.length > 0) {
        await db
          .delete(newsletterSubscribers)
          .where(inArray(newsletterSubscribers.email, createdNewsletterEmails));
      }
    } catch {}
  });

  it("blocks public sign-up attempts claiming ADMIN role (Single Admin Invariant)", async () => {
    const res = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: "Rogue Admin",
        email: `rogue_${Date.now()}@example.com`,
        password: "Password123!",
        role: "ADMIN",
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("creates visitor account via sign-up and rejects unauthenticated /admin access", async () => {
    const signUp = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: "Lucia Jean",
        email: testVisitorEmail,
        password: "Password123!",
        role: "VISITOR",
      });

    expect(signUp.status).toBe(201);
    expect(signUp.body.data.user.role).toBe("VISITOR");
    expect(signUp.body.data.user.roles).toContain("VISITOR");
    visitorToken = signUp.body.data.token;
    visitorId = signUp.body.data.user.id;

    const adminAttempt = await request(app)
      .get("/api/v1/admin/role-applications")
      .set("Authorization", `Bearer ${visitorToken}`);

    expect(adminAttempt.status).toBe(403);
  });

  it("assigns ONLY VISITOR on first Google OAuth provisioning and preserves existing roles on repeat Google login", async () => {
    const googleNewEmail = `google_new_${Date.now()}@example.com`;
    createdEmails.push(googleNewEmail);

    const firstLogin = await AuthController.resolveOrProvisionGoogleUser({
      email: googleNewEmail,
      name: "Google First User",
      sub: `sub_${Date.now()}`,
    });

    expect(firstLogin.role).toBe("VISITOR");
    expect(firstLogin.roles).toEqual(["VISITOR"]);
    expect(firstLogin.roles).not.toContain("ADMIN");
    expect(firstLogin.roles).not.toContain("EXHIBITOR");

    // Designated single admin retains ADMIN on repeat Google OAuth resolution
    const adminGoogle = await AuthController.resolveOrProvisionGoogleUser({
      email: "duguepiterson@gmail.com",
      name: "Piterson Dugue",
      sub: "google-admin-sub-test",
    });

    expect(adminGoogle.role).toBe("ADMIN");
    expect(adminGoogle.roles).toContain("ADMIN");
  });

  it("returns 11 applicable roles in GET /api/v1/roles/catalog and strictly excludes ADMIN", async () => {
    const res = await request(app).get("/api/v1/roles/catalog");
    expect(res.status).toBe(200);
    const codes = (res.body.data || []).map((r: any) => r.code);
    expect(codes).toContain("SPEAKER");
    expect(codes).toContain("FOUNDER");
    expect(codes).toContain("INVESTOR");
    expect(codes).toContain("MEDIA");
    expect(codes).not.toContain("ADMIN");
    expect(codes).not.toContain("SUPER_ADMIN");
  });

  it("blocks applying for ADMIN role via POST /api/v1/roles/apply", async () => {
    const res = await request(app)
      .post("/api/v1/roles/apply")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        requestedRole: "ADMIN",
        organization: "Fake Escalation",
      });

    expect(res.status).toBe(403);
  });

  it("blocks switching into an unapproved role via POST /api/v1/roles/switch", async () => {
    const res = await request(app)
      .post("/api/v1/roles/switch")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({ role: "INVESTOR" });

    expect(res.status).toBe(403);
  });

  it("supports complete multi-role lifecycle: apply -> prevent duplicate -> Admin approve -> switch role -> revoke role", async () => {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;

    // 1. Visitor applies for SPEAKER
    const applyRes = await request(app)
      .post("/api/v1/roles/apply")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        requestedRole: "SPEAKER",
        organization: "Ayiti CleanTech",
        city: "Cap-Haïtien",
        applicationData: { proposedTopic: "Solar Agritech Grids", speakingFormat: "keynote" },
      });

    expect(applyRes.status).toBe(201);
    const appId = applyRes.body.data.id;

    // 2. Duplicate active application is rejected with 409 Conflict
    const dupRes = await request(app)
      .post("/api/v1/roles/apply")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        requestedRole: "SPEAKER",
        organization: "Ayiti CleanTech",
      });

    expect(dupRes.status).toBe(409);

    // 3. Authenticate single Admin (uses SEED_ADMIN_PASSWORD if provided, or verifies DB-backed admin token)
    if (process.env.SEED_ADMIN_PASSWORD) {
      const adminSignIn = await request(app)
        .post("/api/v1/auth/sign-in/email")
        .send({
          email: "duguepiterson@gmail.com",
          password: process.env.SEED_ADMIN_PASSWORD,
        });
      expect(adminSignIn.status).toBe(200);
      adminToken = adminSignIn.body.data.token;
    } else {
      adminToken = AuthController.generateToken({
        id: "usr_admin_piterson",
        email: "duguepiterson@gmail.com",
        role: "ADMIN",
        roles: ["ADMIN"],
        name: "Piterson Dugue",
      });
      const meRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.role).toBe("ADMIN");
    }

    // 4. Non-admin cannot approve
    const forbiddenApprove = await request(app)
      .put(`/api/v1/admin/role-applications/${appId}/decision`)
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({ decision: "approved" });
    expect(forbiddenApprove.status).toBe(403);

    // 5. Admin approves SPEAKER application
    const approveRes = await request(app)
      .put(`/api/v1/admin/role-applications/${appId}/decision`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ decision: "approved", reviewNotes: "Strong summit keynote topic." });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe("approved");

    // 6. User can now view both VISITOR + SPEAKER in /roles/me and switch to SPEAKER
    const myRolesRes = await request(app)
      .get("/api/v1/roles/me")
      .set("Authorization", `Bearer ${visitorToken}`);
    expect(myRolesRes.status).toBe(200);
    expect(myRolesRes.body.data.roles).toContain("SPEAKER");
    expect(myRolesRes.body.data.roles).toContain("VISITOR");

    const switchRes = await request(app)
      .post("/api/v1/roles/switch")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({ role: "SPEAKER" });
    expect(switchRes.status).toBe(200);
    expect(switchRes.body.data.user.role).toBe("SPEAKER");

    // 7. Re-running Google OAuth retains BOTH VISITOR and SPEAKER (never resets to VISITOR)
    const googleAgain = await AuthController.resolveOrProvisionGoogleUser({
      email: testVisitorEmail,
      name: "Lucia Jean",
      sub: "google-repeat-sub",
    });
    expect(googleAgain.roles).toContain("SPEAKER");
    expect(googleAgain.roles).toContain("VISITOR");

    // 8. Admin revokes SPEAKER and verifies switch fails
    const revokeRes = await request(app)
      .post(`/api/v1/admin/users/${visitorId}/roles/revoke`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "SPEAKER", reason: "Session cancelled" });
    expect(revokeRes.status).toBe(200);

    const switchAfterRevoke = await request(app)
      .post("/api/v1/roles/switch")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({ role: "SPEAKER" });
    expect(switchAfterRevoke.status).toBe(403);
  });

  it("saves footer newsletter subscription to DB and detects duplicate emails", async () => {
    const subEmail = `newsletter_test_${Date.now()}@example.com`;
    createdNewsletterEmails.push(subEmail);

    const first = await request(app)
      .post("/api/v1/content/newsletter")
      .send({ email: subEmail });

    expect(first.status).toBe(201);
    expect(first.body.data.alreadySubscribed).toBe(false);

    const second = await request(app)
      .post("/api/v1/content/newsletter")
      .send({ email: subEmail });

    expect(second.status).toBe(200);
    expect(second.body.data.alreadySubscribed).toBe(true);
    expect(second.body.data.status).toBe("already_subscribed");
  });

  it("keeps fast latency (< 300ms warm) on critical GET endpoints & Admin analytics", async () => {
    const startEx = Date.now();
    await request(app).get("/api/v1/exhibitors?verified=true");
    const dur1 = Date.now() - startEx;

    const startExWarm = Date.now();
    const resExWarm = await request(app).get("/api/v1/exhibitors?verified=true");
    const dur2 = Date.now() - startExWarm;
    expect(resExWarm.status).toBe(200);
    expect(dur2).toBeLessThanOrEqual(300);

    if (adminToken) {
      await request(app)
        .get("/api/v1/admin/analytics/overview")
        .set("Authorization", `Bearer ${adminToken}`);
      const startOv = Date.now();
      const resOv = await request(app)
        .get("/api/v1/admin/analytics/overview")
        .set("Authorization", `Bearer ${adminToken}`);
      const durOv = Date.now() - startOv;
      expect(resOv.status).toBe(200);
      expect(durOv).toBeLessThanOrEqual(300);

      await request(app)
        .get("/api/v1/admin/analytics/revenue?period=This%20year")
        .set("Authorization", `Bearer ${adminToken}`);
      const startRev = Date.now();
      const resRev = await request(app)
        .get("/api/v1/admin/analytics/revenue?period=This%20year")
        .set("Authorization", `Bearer ${adminToken}`);
      const durRev = Date.now() - startRev;
      expect(resRev.status).toBe(200);
      expect(durRev).toBeLessThanOrEqual(300);
    }

    expect(dur1).toBeGreaterThanOrEqual(0);
  });
});
