import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { AuthController } from "../../src/modules/auth/auth.controller.js";
import { checkDatabaseConnection, db, pool } from "../../src/config/database.js";
import { users } from "../../src/database/schema/index.js";
import { inArray } from "drizzle-orm";

// Valid 1x1 PNG pixel in base64 (starts with PNG magic bytes 89 50 4E 47)
const TINY_PNG_BASE64 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("Public Directories, Mandatory Photos, Manual Admin Add, Hide/Publish & Security", () => {
  const ts = Date.now();
  const partnerEmail = `partner_dir_${ts}@example.com`;
  const manualPartnerEmail = `manual_partner_${ts}@example.com`;
  const speakerEmail = `speaker_dir_${ts}@example.com`;
  const manualSpeakerEmail = `manual_speaker_${ts}@example.com`;
  const manualExhibitorEmail = `manual_exhibitor_${ts}@example.com`;
  const manualVolunteerEmail = `manual_volunteer_${ts}@example.com`;
  const manualSponsorEmail = `manual_sponsor_${ts}@example.com`;
  const manualParticipantEmail = `manual_participant_${ts}@example.com`;

  const adminToken = AuthController.generateToken({
    id: "usr_admin_piterson",
    email: "pitersondugue@gmail.com",
    role: "ADMIN",
    roles: ["ADMIN"],
    name: "Piterson Dugue",
  });

  const nonAdminToken = AuthController.generateToken({
    id: "usr_non_admin_test",
    email: `nonadmin_${ts}@example.com`,
    role: "VISITOR",
    roles: ["VISITOR"],
    name: "Regular Visitor",
  });

  const createdIds = {
    partners: [] as string[],
    speakers: [] as string[],
    exhibitors: [] as string[],
    volunteers: [] as string[],
    sponsors: [] as string[],
    emails: [
      manualExhibitorEmail,
      manualParticipantEmail,
    ],
  };

  afterAll(async () => {
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) return;
    try {
      for (const id of createdIds.partners) {
        await request(app).delete(`/api/v1/admin/partners/${id}`).set("Authorization", `Bearer ${adminToken}`);
      }
      for (const id of createdIds.speakers) {
        await request(app).delete(`/api/v1/admin/speakers/${id}`).set("Authorization", `Bearer ${adminToken}`);
      }
      for (const id of createdIds.exhibitors) {
        await request(app).delete(`/api/v1/admin/exhibitors/${id}`).set("Authorization", `Bearer ${adminToken}`);
      }
      for (const id of createdIds.volunteers) {
        await request(app).delete(`/api/v1/admin/volunteers/${id}`).set("Authorization", `Bearer ${adminToken}`);
      }
      for (const id of createdIds.sponsors) {
        await request(app).delete(`/api/v1/admin/sponsors/${id}`).set("Authorization", `Bearer ${adminToken}`);
      }
      await pool.query(`DELETE FROM public.partner_applications WHERE email = ANY($1)`, [[partnerEmail, manualPartnerEmail]]);
      await pool.query(`DELETE FROM public.speaker_applications WHERE email = ANY($1)`, [[speakerEmail, manualSpeakerEmail]]);
      const uRows = await db.select({ id: users.id }).from(users).where(inArray(users.email, createdIds.emails));
      for (const u of uRows) {
        await request(app).delete(`/api/v1/admin/users/${encodeURIComponent(u.id)}`).set("Authorization", `Bearer ${adminToken}`);
      }
    } catch {}
  }, 60000);

  it("enforces security on uploads, mandatory speaker headshots, XSS URLs & Admin RBAC", async () => {
    // 1. Reject spoofed SVG payload on application media upload
    const svgUpload = await request(app)
      .post("/api/v1/uploads/application-media")
      .send({
        purpose: "partner-logo",
        fileName: "evil.svg",
        mimeType: "image/svg+xml",
        base64Data: "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+",
      });
    expect(svgUpload.status).toBe(400);

    // 2. Reject invalid magic bytes disguised as image/png
    const fakePng = await request(app)
      .post("/api/v1/uploads/application-media")
      .send({
        purpose: "speaker-headshot",
        fileName: "script.png",
        mimeType: "image/png",
        base64Data: Buffer.from("<script>alert(1)</script>").toString("base64"),
      });
    expect(fakePng.status).toBe(400);

    // 3. Require mandatory headshot on /speakers/apply
    const spkNoPhoto = await request(app)
      .post("/api/v1/speakers/apply")
      .send({
        fullName: "Speaker Missing Photo",
        email: speakerEmail,
        phone: "+509 3700 1111",
        city: "Cap-Haïtien",
        organization: "Test Org",
        position: "Director",
        biography: "Experienced founder.",
        proposedTopic: "Scaling Exports",
        presentationSummary: "Actionable insights.",
      });
    expect(spkNoPhoto.status).toBe(400);

    // 4. Reject javascript: XSS photoUrl / linkedinUrl
    const spkXss = await request(app)
      .post("/api/v1/speakers/apply")
      .send({
        fullName: "XSS Speaker",
        email: speakerEmail,
        phone: "+509 3700 1111",
        city: "Cap-Haïtien",
        organization: "Test Org",
        position: "Director",
        biography: "Experienced founder.",
        proposedTopic: "Scaling Exports",
        presentationSummary: "Actionable insights.",
        photoUrl: "javascript:alert(1)",
      });
    expect(spkXss.status).toBe(400);

    // 5. Block non-admin from manual Admin creation endpoints
    const nonAdminCreate = await request(app)
      .post("/api/v1/admin/partners")
      .set("Authorization", `Bearer ${nonAdminToken}`)
      .send({ organizationName: "Unauthorized Corp", email: partnerEmail });
    expect(nonAdminCreate.status).toBe(403);
  }, 45000);

  it("uploads logos/headshots, auto-syncs approved applications & Admin manual create/hide/publish to public APIs", async () => {
    // 1. Upload Partner Logo & Speaker Headshot via application-media endpoint
    const partnerLogoUpload = await request(app)
      .post("/api/v1/uploads/application-media")
      .send({
        purpose: "partner-logo",
        fileName: "logo.png",
        mimeType: "image/png",
        base64Data: TINY_PNG_BASE64,
      });
    expect(partnerLogoUpload.status).toBe(201);
    const partnerLogoUrl = partnerLogoUpload.body.data.fileUrl;
    expect(partnerLogoUrl).toBeTruthy();

    const speakerPhotoUpload = await request(app)
      .post("/api/v1/uploads/application-media")
      .send({
        purpose: "speaker-headshot",
        fileName: "headshot.png",
        mimeType: "image/png",
        base64Data: TINY_PNG_BASE64,
      });
    expect(speakerPhotoUpload.status).toBe(201);
    const speakerPhotoUrl = speakerPhotoUpload.body.data.fileUrl;

    // 2. Submit Partner Application with logo -> verify NOT public before approval
    const prtApply = await request(app)
      .post("/api/v1/partners/apply")
      .send({
        organizationName: `Ayiti Chamber ${ts}`,
        organizationType: "chamber_of_commerce",
        websiteUrl: "https://chamber.ht",
        logoUrl: partnerLogoUrl,
        contactName: "Claire Denis",
        email: partnerEmail,
        phone: "+509 3700 2222",
        city: "Cap-Haïtien",
        description: "Promoting provincial SME commerce.",
        partnershipObjectives: "Regional exhibitor network expansion.",
        proposedContribution: "Venue mobilization",
      });
    expect(prtApply.status).toBe(201);
    const prtId = prtApply.body.data.id;
    createdIds.partners.push(prtId);

    const publicPartnersBefore = await request(app).get("/api/v1/partners");
    expect((publicPartnersBefore.body.data || []).some((p: any) => p.id === prtId)).toBe(false);

    // 3. Admin approves partner WITHOUT needing explicit isPublished flag -> auto-published to public directory!
    const approvePrt = await request(app)
      .put(`/api/v1/admin/partners/${prtId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "APPROVED" });
    expect(approvePrt.status).toBe(200);
    expect(approvePrt.body.data.isPublished).toBe(true);

    const publicPartnersAfter = await request(app).get("/api/v1/partners");
    const foundPartner = (publicPartnersAfter.body.data || []).find((p: any) => p.id === prtId);
    expect(foundPartner).toBeTruthy();
    expect(foundPartner.logoUrl).toBe(partnerLogoUrl);
    expect(foundPartner.websiteUrl).toBe("https://chamber.ht/");
    // Privacy: sensitive fields must NOT leak publicly
    expect(foundPartner.phone).toBeUndefined();
    expect(foundPartner.email).toBeUndefined();

    // 4. Submit Speaker Application with headshot & biography -> approve -> verify all 7 profile fields returned
    const spkApply = await request(app)
      .post("/api/v1/speakers/apply")
      .send({
        fullName: `Dr. Marc Jean ${ts}`,
        email: speakerEmail,
        phone: "+509 3700 3333",
        city: "Jacmel",
        organization: "Haiti Export Council",
        position: "Chief Economist",
        biography: "Author of Caribbean Trade Flows and advisor to 40+ Haitian exporters.",
        proposedTopic: "Financing Agro-Exports in Southern Haiti",
        presentationSummary: "Practical export credit strategies.",
        speakingFormat: "keynote",
        photoUrl: speakerPhotoUrl,
      });
    expect(spkApply.status).toBe(201);
    const spkId = spkApply.body.data.id;
    createdIds.speakers.push(spkId);

    const approveSpk = await request(app)
      .put(`/api/v1/admin/speakers/${spkId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "APPROVED" });
    expect(approveSpk.status).toBe(200);

    const publicSpeakers = await request(app).get("/api/v1/speakers");
    const foundSpk = (publicSpeakers.body.data || []).find((s: any) => s.id === spkId);
    expect(foundSpk).toBeTruthy();
    expect(foundSpk.photoUrl).toBe(speakerPhotoUrl);
    expect(foundSpk.fullName).toBe(`Dr. Marc Jean ${ts}`);
    expect(foundSpk.position).toBe("Chief Economist");
    expect(foundSpk.organization).toBe("Haiti Export Council");
    expect(foundSpk.biography).toContain("Caribbean Trade Flows");
    expect(foundSpk.proposedTopic).toBe("Financing Agro-Exports in Southern Haiti");
    expect(foundSpk.city).toBe("Jacmel");
    expect(foundSpk.email).toBeUndefined();
    expect(foundSpk.phone).toBeUndefined();

    // 5. Admin Hide & Re-publish on Partner & Speaker
    await request(app)
      .put(`/api/v1/admin/partners/${prtId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isPublished: false });
    const hiddenPrtList = await request(app).get("/api/v1/partners");
    expect((hiddenPrtList.body.data || []).some((p: any) => p.id === prtId)).toBe(false);

    await request(app)
      .put(`/api/v1/admin/speakers/${spkId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isPublished: false });
    const hiddenSpkList = await request(app).get("/api/v1/speakers");
    expect((hiddenSpkList.body.data || []).some((s: any) => s.id === spkId)).toBe(false);

    // 6. Manual Admin Addition across Partner, Speaker, Exhibitor, Volunteer, Sponsor, Participant
    const manPrt = await request(app)
      .post("/api/v1/admin/partners")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        organizationName: `Manual Bank Partner ${ts}`,
        email: manualPartnerEmail,
        logoUrl: partnerLogoUrl,
        city: "Port-au-Prince",
        isPublished: true,
      });
    expect(manPrt.status).toBe(201);
    createdIds.partners.push(manPrt.body.data.id);

    const manSpk = await request(app)
      .post("/api/v1/admin/speakers")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: `Manual Speaker ${ts}`,
        email: manualSpeakerEmail,
        organization: "HBS Labs",
        position: "Partner",
        proposedTopic: "Fintech Infrastructure",
        photoUrl: speakerPhotoUrl,
        city: "Gonaïves",
      });
    expect(manSpk.status).toBe(201);
    createdIds.speakers.push(manSpk.body.data.id);

    const manExh = await request(app)
      .post("/api/v1/admin/exhibitors")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: `Manual Exhibitor Co ${ts}`,
        email: manualExhibitorEmail,
        city: "Cap-Haïtien",
        logoUrl: partnerLogoUrl,
        pitch: "Quality Haitian crafts",
        isPublished: true,
      });
    expect(manExh.status).toBe(201);
    const manExhId = manExh.body.data.id;
    createdIds.exhibitors.push(manExhId);

    const pubExh = await request(app).get("/api/v1/exhibitors");
    expect((pubExh.body.data || []).some((x: any) => x.id === manExhId)).toBe(true);

    // Hide exhibitor -> disappears from public /exhibitors immediately
    await request(app)
      .put(`/api/v1/admin/exhibitors/${manExhId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isPublished: false });
    const pubExhHidden = await request(app).get("/api/v1/exhibitors");
    expect((pubExhHidden.body.data || []).some((x: any) => x.id === manExhId)).toBe(false);

    const manVol = await request(app)
      .post("/api/v1/admin/volunteers")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ fullName: "Volunteer Manual", email: manualVolunteerEmail, preferredCity: "Jacmel" });
    expect(manVol.status).toBe(201);
    createdIds.volunteers.push(manVol.body.data.id);

    const manSpn = await request(app)
      .post("/api/v1/admin/sponsors")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ companyName: `Sponsor Manual ${ts}`, email: manualSponsorEmail, tierName: "Platinum Sponsor", logoUrl: partnerLogoUrl, isPublished: true });
    expect(manSpn.status).toBe(201);
    createdIds.sponsors.push(manSpn.body.data.id);

    const manUser = await request(app)
      .post("/api/v1/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Participant Manual", email: manualParticipantEmail, roles: ["VISITOR", "INVESTOR"] });
    expect(manUser.status).toBe(201);
    expect(manUser.body.data.roles).toEqual(expect.arrayContaining(["VISITOR", "INVESTOR"]));
  }, 90000);

  it("supports configurable $10 Pitch Fee, authoritative PITCH_SUBMISSION checkout pricing & full Admin project editing", async () => {
    const initialFeeRes = await request(app).get("/api/v1/projects/fee");
    expect(initialFeeRes.status).toBe(200);
    expect(typeof initialFeeRes.body.data.feeUsd).toBe("number");
    const originalFee = initialFeeRes.body.data.feeUsd;

    // Non-admin blocked from modifying pitch fee
    const unauthFeeEdit = await request(app)
      .put("/api/v1/admin/settings/pitch-fee")
      .set("Authorization", `Bearer ${nonAdminToken}`)
      .send({ feeUsd: 99 });
    expect(unauthFeeEdit.status).toBe(403);

    // Admin updates fee to $20 -> public GET /projects/fee updates immediately
    const setFeeRes = await request(app)
      .put("/api/v1/admin/settings/pitch-fee")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ feeUsd: 20 });
    expect(setFeeRes.status).toBe(200);
    expect(setFeeRes.body.data.feeUsd).toBe(20);

    const updatedFeeRes = await request(app).get("/api/v1/projects/fee");
    expect(updatedFeeRes.status).toBe(200);
    expect(updatedFeeRes.body.data.feeUsd).toBe(20);

    // Submit project -> gets submissionFeeUsd: 20, paymentStatus: "pending"
    const projRes = await request(app)
      .post("/api/v1/projects/submit")
      .send({
        projectName: `Pitch Paid Test ${ts}`,
        founderName: "Jean Pitch",
        founderEmail: `pitch_fee_${ts}@example.com`,
        founderPhone: "+509 3700 8899",
        industry: "Technology & Software",
        city: "Port-au-Prince",
        businessDescription: "Solar fintech platform",
        investmentRequestedUsd: 35000,
      });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body.data.id;
    expect(projRes.body.data.submissionFeeUsd).toBe(20);
    expect(projRes.body.data.paymentStatus).toBe("pending");

    // Authoritative server-side payment pricing ignores tampered client amount ($1)
    const intentRes = await request(app)
      .post("/api/v1/payments/create-intent")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        orderType: "PITCH_SUBMISSION",
        projectId,
        provider: "PAYPAL",
        paymentMethod: "paypal",
        amount: 1,
      });
    expect(intentRes.status).toBe(201);
    expect(intentRes.body.data.amountUsd).toBe(20);

    // Admin edits & approves project application permanently
    const editProjRes = await request(app)
      .put(`/api/v1/admin/projects/${projectId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        projectName: `Pitch Edited ${ts}`,
        submissionFeeUsd: 20,
        paymentStatus: "paid",
        status: "approved",
        score: 95,
      });
    expect(editProjRes.status).toBe(200);
    expect(editProjRes.body.data.projectName).toBe(`Pitch Edited ${ts}`);
    expect(editProjRes.body.data.paymentStatus).toBe("paid");
    expect(editProjRes.body.data.status).toBe("approved");

    // Cleanup project, order, and restore pitch fee back to original ($10)
    await request(app).delete(`/api/v1/admin/projects/${projectId}`).set("Authorization", `Bearer ${adminToken}`);
    await pool.query(`DELETE FROM public.payment_orders WHERE target_id = $1`, [projectId]).catch(() => {});
    await request(app)
      .put("/api/v1/admin/settings/pitch-fee")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ feeUsd: originalFee || 10 });
  }, 60000);
});
