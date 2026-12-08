import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../../src/app.js";
import { env } from "../../src/config/env.js";

const adminToken = jwt.sign(
  { id: "usr_admin_piterson", email: "pitersondugue@gmail.com", role: "ADMIN", name: "Piterson Dugue" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

const visitorToken = jwt.sign(
  { id: "usr_visitor_test", email: "visitor_applicant@test.com", role: "VISITOR", name: "Jean Baptiste" },
  env.JWT_SECRET,
  { expiresIn: "1h" },
);

describe("Complete Applications Lifecycle Integration Tests", () => {
  let createdSpeakerId: string;
  let createdPartnerId: string;
  let createdSponsorId: string;
  let createdVolunteerId: string;
  let createdProjectId: string;

  // 1. Speaker Lifecycle
  it("POST /api/v1/applications/speakers/apply should submit candidate keynote proposal", async () => {
    const res = await request(app)
      .post("/api/v1/applications/speakers/apply")
      .send({
        fullName: "Dr. Claudine Pierre",
        email: "claudine.pierre@test.com",
        phone: "+509 3700 1122",
        organization: "Haiti Clean Tech Institute",
        jobTitle: "Chief Research Scientist",
        topicTitle: "Solar Micro-Grids for Provincial Enterprises",
        preferredCity: "Cap-Haïtien",
        track: "Technology & Infrastructure",
        bio: "Pioneer in renewable decentralized energy systems across Northern Haiti.",
        photoUrl: "https://hbssummit.org/images/speaker.webp",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.status).toBe("SUBMITTED");
    createdSpeakerId = res.body.data.id;
  });

  it("PUT /api/v1/admin/speakers/:id/status should allow Admin to approve & publish speaker", async () => {
    expect(createdSpeakerId).toBeDefined();

    const res = await request(app)
      .put(`/api/v1/admin/speakers/${createdSpeakerId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        status: "APPROVED",
        isPublished: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("APPROVED");
    expect(res.body.data.isPublished).toBe(true);
  });

  it("GET /api/v1/applications/speakers should list approved public speakers", async () => {
    const res = await request(app).get("/api/v1/applications/speakers");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // 2. Partner Lifecycle
  it("POST /api/v1/applications/partners/apply should submit institutional partnership request", async () => {
    const res = await request(app)
      .post("/api/v1/applications/partners/apply")
      .send({
        organizationName: "Chambre de Commerce du Nord",
        organizationType: "Chamber of Commerce",
        contactName: "Jean-Robert Noel",
        contactEmail: "jr.noel@ccnord.ht",
        contactPhone: "+509 3822 4455",
        pillar: "Regional Business Chambers",
        scopeOfCollaboration: "Co-hosting regional enterprise roadshow sessions and exhibitor mobilization.",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("id");
    createdPartnerId = res.body.data.id;
  });

  it("PUT /api/v1/admin/partners/:id/status should allow Admin to approve partner proposal", async () => {
    expect(createdPartnerId).toBeDefined();

    const res = await request(app)
      .put(`/api/v1/admin/partners/${createdPartnerId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        status: "APPROVED",
        isPublished: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("APPROVED");
  });

  // 3. Sponsor Packages & Lifecycle
  it("GET /api/v1/applications/sponsors/packages should return the 11 official HBS corporate packages", async () => {
    const res = await request(app).get("/api/v1/applications/sponsors/packages");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(10);
  });

  it("POST /api/v1/applications/sponsors/apply should submit corporate sponsor package commitment", async () => {
    const res = await request(app)
      .post("/api/v1/applications/sponsors/apply")
      .send({
        companyName: "Banque Nationale de Crédit Partner",
        contactName: "Marie Valery",
        contactEmail: "mvalery@bnc.ht",
        packageTier: "Silver Partner",
        amountUsd: 10000,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reviewStatus).toBe("SUBMITTED");
    createdSponsorId = res.body.data.id;
  });

  it("PUT /api/v1/admin/sponsors/:id/status should allow Admin to approve sponsor and mark invoice paid", async () => {
    expect(createdSponsorId).toBeDefined();

    const res = await request(app)
      .put(`/api/v1/admin/sponsors/${createdSponsorId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        reviewStatus: "APPROVED",
        paymentStatus: "PAID",
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reviewStatus).toBe("APPROVED");
    expect(res.body.data.paymentStatus).toBe("PAID");
  });

  // 4. Volunteer Lifecycle
  it("POST /api/v1/applications/volunteers/apply should submit volunteer application", async () => {
    const res = await request(app)
      .post("/api/v1/applications/volunteers/apply")
      .send({
        fullName: "Fabiola Dorismond",
        email: "fabiola.d@test.com",
        phone: "+509 3411 9988",
        city: "Port-au-Prince",
        preferredTrack: "Registration & VIP Welcome",
        languages: ["Haitian Creole", "French", "English"],
        availability: "Full 2 Days",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("SUBMITTED");
    createdVolunteerId = res.body.data.id;
  });

  it("PUT /api/v1/admin/volunteers/:id/status should allow Admin to approve volunteer & assign track", async () => {
    expect(createdVolunteerId).toBeDefined();

    const res = await request(app)
      .put(`/api/v1/admin/volunteers/${createdVolunteerId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        status: "APPROVED",
        assignedTrack: "VIP Executive Lounge Protocol",
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("APPROVED");
  });

  // 5. Entrepreneur Pitch Project Lifecycle
  it("POST /api/v1/applications/projects/submit should submit startup pitch deck for investor dealflow", async () => {
    const res = await request(app)
      .post("/api/v1/applications/projects/submit")
      .set("Authorization", `Bearer ${visitorToken}`)
      .send({
        projectTitle: "Kafou Logistics API",
        founderName: "Jean Baptiste",
        contactEmail: "visitor_applicant@test.com",
        sector: "Fintech & Logistics",
        targetCity: "Port-au-Prince",
        fundingGoalUsd: 75000,
        pitchSummary: "Unified last-mile courier routing API connecting Haitian eCommerce retailers with local drivers.",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("SUBMITTED");
    createdProjectId = res.body.data.id;
  });

  it("PUT /api/v1/admin/projects/:id/score should score pitch deck (0-100) and shortlist for stage", async () => {
    expect(createdProjectId).toBeDefined();

    const res = await request(app)
      .put(`/api/v1/admin/projects/${createdProjectId}/score`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        evaluationScore: 94,
        status: "ACCEPTED",
        feedbackNotes: "Outstanding unit economics and technical execution.",
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.evaluationScore).toBe(94);
    expect(res.body.data.status).toBe("ACCEPTED");
  });

  // 6. Youth Challenge & Civic Initiatives
  it("POST /api/v1/applications/youth/apply should submit youth entrepreneurship challenge entry", async () => {
    const res = await request(app)
      .post("/api/v1/applications/youth/apply")
      .send({
        teamName: "EcoBrik Haïti",
        leadName: "Samuel Cadet",
        leadAge: 21,
        leadEmail: "samuel.cadet@test.com",
        schoolOrAffiliation: "Université d'État d'Haïti (Campus Limonade)",
        city: "Cap-Haïtien",
        projectSummary: "Upcycling urban plastic waste into low-cost construction pavers.",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("SUBMITTED");
  });

  it("POST /api/v1/applications/community/submit should submit community civic challenge", async () => {
    const res = await request(app)
      .post("/api/v1/applications/community/submit")
      .send({
        initiativeTitle: "Port-de-Paix Clean Harbor Alliance",
        submitterName: "Regine Delva",
        submitterEmail: "regine.delva@test.com",
        city: "Port-de-Paix",
        category: "Environmental Sanitation",
        description: "Community-driven coastal waste management and solar lighting network.",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("SUBMITTED");
  });
});
