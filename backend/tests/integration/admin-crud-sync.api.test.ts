import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { AuthController } from "../../src/modules/auth/auth.controller.js";
import { db, pool, checkDatabaseConnection } from "../../src/config/database.js";
import { users } from "../../src/database/schema/index.js";
import { inArray } from "drizzle-orm";

describe("Admin Full CRUD & Bidirectional Account Sync Integration", () => {
  const ts = Date.now();
  const participantEmail = `crud_sync_participant_${ts}@example.com`;
  const exhibitorEmail = `crud_sync_exhibitor_${ts}@example.com`;
  const createdEmails = [participantEmail, exhibitorEmail];

  const adminToken = AuthController.generateToken({
    id: "usr_admin_piterson",
    email: "pitersondugue@gmail.com",
    role: "ADMIN",
    roles: ["ADMIN"],
    name: "Piterson Dugue",
  });

  afterAll(async () => {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;
    try {
      await pool.query(
        `DELETE FROM public.speaker_applications WHERE email = $1`,
        [participantEmail],
      );
      await pool.query(
        `DELETE FROM public.sponsorship_applications WHERE email = $1`,
        [participantEmail],
      );
      await pool.query(
        `DELETE FROM public.volunteer_applications WHERE email = $1`,
        [participantEmail],
      );
      await pool.query(
        `DELETE FROM public.project_submissions WHERE founder_email = $1`,
        [participantEmail],
      );
      const targetUsers = await db
        .select({ id: users.id })
        .from(users)
        .where(inArray(users.email, createdEmails));
      for (const u of targetUsers) {
        await request(app)
          .delete(`/api/v1/admin/users/${encodeURIComponent(u.id)}`)
          .set("Authorization", `Bearer ${adminToken}`);
      }
    } catch {}
  }, 60000);

  it("edits & deletes Participants, Roles, Exhibitors, Speakers, Sponsors, Volunteers & Projects with instant user account sync", async () => {
    // 1. Register Participant & Exhibitor accounts
    const signupPart = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: "Jean Baptiste Test",
        email: participantEmail,
        password: "Password123!",
        role: "VISITOR",
        phone: "+50937001122",
      });
    expect(signupPart.status).toBe(201);
    const participantId = signupPart.body.data.user.id;
    const participantToken = signupPart.body.data.token;

    const signupExh = await request(app)
      .post("/api/v1/auth/sign-up/email")
      .send({
        name: "Marie Claire Test",
        email: exhibitorEmail,
        password: "Password123!",
        role: "EXHIBITOR",
        companyName: "Atelier Test",
        phone: "+50937003344",
      });
    expect(signupExh.status).toBe(201);
    const exhibitorUserId = signupExh.body.data.user.id;
    const exhibitorToken = signupExh.body.data.token;

    // 2. Submit Role Application & Domain Applications as Participant
    const roleAppRes = await request(app)
      .post("/api/v1/roles/apply")
      .set("Authorization", `Bearer ${participantToken}`)
      .send({
        requestedRole: "INVESTOR",
        organization: "Test Capital",
        city: "Port-au-Prince",
        applicationData: { investorType: "Angel", ticketRange: "$25,000", thesis: "Agritech" },
      });
    expect(roleAppRes.status).toBe(201);
    const roleAppId = roleAppRes.body.data.id;

    const spkRes = await request(app)
      .post("/api/v1/speakers/apply")
      .set("Authorization", `Bearer ${participantToken}`)
      .send({
        fullName: "Jean Baptiste Test",
        email: participantEmail,
        phone: "+50937001122",
        city: "Cap-Haïtien",
        organization: "Tech Ayiti",
        position: "CEO",
        proposedTopic: "Scaling Export Startups",
        presentationSummary: "Practical strategies for regional trade.",
        photoUrl: "https://hbssummit.org/images/speaker.webp",
      });
    expect(spkRes.status).toBe(201);
    const speakerId = spkRes.body.data.id;

    const spnRes = await request(app)
      .post("/api/v1/sponsors/apply")
      .set("Authorization", `Bearer ${participantToken}`)
      .send({
        companyName: "Banque Test",
        contactName: "Jean Baptiste Test",
        email: participantEmail,
        phone: "+50937001122",
        tierName: "Gold Sponsor",
        budgetUsd: 10000,
      });
    expect(spnRes.status).toBe(201);
    const sponsorId = spnRes.body.data.id;

    const volRes = await request(app)
      .post("/api/v1/volunteers/apply")
      .set("Authorization", `Bearer ${participantToken}`)
      .send({
        fullName: "Jean Baptiste Test",
        email: participantEmail,
        phone: "+50937001122",
        cityOfResidence: "Cap-Haïtien",
        preferredCity: "Cap-Haïtien",
        skills: "French, Creole, English, Check-in",
        preferredRoles: ["checkin"],
        availability: "Both days",
        motivation: "Community impact",
      });
    expect(volRes.status).toBe(201);
    const volunteerId = volRes.body.data.id;

    const prjRes = await request(app)
      .post("/api/v1/projects/submit")
      .set("Authorization", `Bearer ${participantToken}`)
      .send({
        projectName: "Ayiti Solar Microgrid Test",
        founderName: "Jean Baptiste Test",
        founderEmail: participantEmail,
        founderPhone: "+50937001122",
        industry: "Renewable Energy & Utilities",
        city: "Jacmel",
        businessDescription: "Clean solar hubs for rural merchants",
        problem: "Grid instability",
        proposedSolution: "Modular battery microgrids",
        investmentRequestedUsd: 45000,
        useOfFunds: "Hardware and installation",
      });
    expect(prjRes.status).toBe(201);
    const projectId = prjRes.body.data.id;

    // 3. Edit each domain entity as Admin -> confirm user account roles sync!
    const editRoleApp = await request(app)
      .put(`/api/v1/admin/role-applications/${roleAppId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "approved", organization: "Test Capital Synced", city: "Jacmel" });
    expect(editRoleApp.status).toBe(200);

    const editSpk = await request(app)
      .put(`/api/v1/admin/speakers/${speakerId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ proposedTopic: "Updated Export Keynote", status: "approved" });
    expect(editSpk.status).toBe(200);
    expect(editSpk.body.data.proposedTopic).toBe("Updated Export Keynote");

    const editSpn = await request(app)
      .put(`/api/v1/admin/sponsors/${sponsorId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ budgetUsd: 15000, status: "approved" });
    expect(editSpn.status).toBe(200);
    expect(editSpn.body.data.budgetUsd).toBe(15000);

    const editVol = await request(app)
      .put(`/api/v1/admin/volunteers/${volunteerId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ assignedCity: "Jacmel", assignedRole: "protocol", status: "approved" });
    expect(editVol.status).toBe(200);
    expect(editVol.body.data.assignedCity).toBe("Jacmel");

    const editPrj = await request(app)
      .put(`/api/v1/admin/projects/${projectId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ score: 94, status: "approved" });
    expect(editPrj.status).toBe(200);
    expect(editPrj.body.data.score).toBe(94);

    // Check participant's live /auth/me synced all 5 granted roles automatically
    const partMeAfterApprovals = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${participantToken}`);
    expect(partMeAfterApprovals.status).toBe(200);
    expect(partMeAfterApprovals.body.data.user.roles).toEqual(
      expect.arrayContaining(["VISITOR", "INVESTOR", "SPEAKER", "SPONSOR", "VOLUNTEER", "FOUNDER"]),
    );

    // Edit Participant directly via Admin PUT /users/:userId
    const editUserRes = await request(app)
      .put(`/api/v1/admin/users/${encodeURIComponent(participantId)}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Jean Baptiste Renamed",
        phone: "+50944556677",
        status: "active",
      });
    expect(editUserRes.status).toBe(200);

    const partMeRenamed = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${participantToken}`);
    expect(partMeRenamed.body.data.user.name).toBe("Jean Baptiste Renamed");
    expect(partMeRenamed.body.data.user.phone).toBe("+50944556677");

    // 4. Edit & verify Exhibitor -> syncs with exhibitor user
    const exhListRes = await request(app)
      .get("/api/v1/admin/exhibitors")
      .set("Authorization", `Bearer ${adminToken}`);
    const exhRow = (exhListRes.body.data || []).find((x: any) => x.ownerId === exhibitorUserId);
    expect(exhRow).toBeTruthy();

    const editExhRes = await request(app)
      .put(`/api/v1/admin/exhibitors/${exhRow.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Atelier Test Verified", city: "Jacmel", status: "verified" });
    expect(editExhRes.status).toBe(200);
    expect(editExhRes.body.data.status).toBe("verified");

    // 5. Delete domain records & verify user roles revoke/sync automatically
    expect((await request(app).delete(`/api/v1/admin/speakers/${speakerId}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);
    expect((await request(app).delete(`/api/v1/admin/sponsors/${sponsorId}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);
    expect((await request(app).delete(`/api/v1/admin/volunteers/${volunteerId}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);
    expect((await request(app).delete(`/api/v1/admin/projects/${projectId}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);
    expect((await request(app).delete(`/api/v1/admin/role-applications/${roleAppId}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);
    expect((await request(app).delete(`/api/v1/admin/exhibitors/${exhRow.id}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);

    const partMeAfterDeletes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${participantToken}`);
    expect(partMeAfterDeletes.status).toBe(200);
    expect(partMeAfterDeletes.body.data.user.roles).toEqual(["VISITOR"]);

    const exhMeAfterDelete = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${exhibitorToken}`);
    expect(exhMeAfterDelete.status).toBe(200);
    expect(exhMeAfterDelete.body.data.user.roles).not.toContain("EXHIBITOR");

    // 6. Delete Participant & Exhibitor users permanently -> immediate 401 session revocation
    const delPart = await request(app)
      .delete(`/api/v1/admin/users/${encodeURIComponent(participantId)}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(delPart.status).toBe(200);

    const delExhUser = await request(app)
      .delete(`/api/v1/admin/users/${encodeURIComponent(exhibitorUserId)}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(delExhUser.status).toBe(200);

    const partMeDeleted = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${participantToken}`);
    expect(partMeDeleted.status).toBe(401);
  }, 90000);
});
