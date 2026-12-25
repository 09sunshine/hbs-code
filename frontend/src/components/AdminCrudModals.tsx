import React, { useEffect, useState } from "react";
import { CalendarClock, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { ApiService } from "../services/api.service";
import { ConfirmActionModal, formatRoleLabel } from "./RolePortalViews";
import { ImageUploaderField } from "./ImageUploaderField";

export type AdminEntityType =
  | "visitor"
  | "exhibitor"
  | "speaker"
  | "partner"
  | "sponsor"
  | "volunteer"
  | "project"
  | "staff";

const ROLE_CODES = [
  "VISITOR",
  "EXHIBITOR",
  "SPEAKER",
  "FOUNDER",
  "INVESTOR",
  "PARTNER",
  "SPONSOR",
  "VOLUNTEER",
  "B2B_PARTICIPANT",
  "YOUTH",
  "COMMUNITY_REP",
  "MEDIA",
];

const INPUT_STYLE: React.CSSProperties = {
  width: "100%",
  padding: 10,
  borderRadius: 8,
  border: "1px solid #ccc",
  boxSizing: "border-box",
};

const LABEL_STYLE: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 600,
  marginBottom: 4,
};

export function AdminEntityEditor({
  entityType,
  mode = "edit",
  record,
  onClose,
  onSaved,
  notify,
}: {
  entityType: AdminEntityType;
  mode?: "create" | "edit";
  record: any;
  onClose: () => void;
  onSaved: (updated: any) => void;
  notify: (msg: string, type?: string) => void;
}) {
  const isCreate = mode === "create";
  const [form, setForm] = useState<any>(() => ({
    ...record,
    isPublished: record?.isPublished !== undefined ? Boolean(record.isPublished) : isCreate,
    roles: Array.isArray(record?.roles) ? [...record.roles] : [record?.role || "VISITOR"],
  }));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const entityLabelMap: Record<AdminEntityType, string> = {
    visitor: "Participant Account",
    exhibitor: "Exhibitor Profile",
    speaker: "Speaker Profile",
    partner: "Partner Organization",
    sponsor: "Sponsor Profile",
    volunteer: "Volunteer Member",
    project: "Project Submission",
    staff: "HBS Staff Member",
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmOpen(true);
  };

  const handleConfirmedSave = async () => {
    setSaving(true);
    try {
      let updated: any;
      if (entityType === "visitor") {
        const payload = {
          name: form.name,
          email: form.email,
          phone: form.phone,
          status: form.status || "active",
          role: form.role || "VISITOR",
          roles: form.roles,
          ...(isCreate && form.password ? { password: form.password } : {}),
        };
        updated = isCreate
          ? await ApiService.createAdminUser(payload)
          : await ApiService.updateAdminUser(record.id, payload);
      } else if (entityType === "exhibitor") {
        const payload = {
          name: form.name,
          city: form.city || "Port-au-Prince",
          email: form.email,
          phone: form.phone,
          website: form.website,
          logoUrl: form.logoUrl,
          pitch: form.pitch,
          story: form.story ?? form.description,
          status: form.status || (isCreate ? "verified" : undefined),
          isPublished: Boolean(form.isPublished),
        };
        updated = isCreate
          ? await ApiService.createAdminExhibitor(payload)
          : await ApiService.updateAdminExhibitor(record.id, payload);
      } else if (entityType === "speaker") {
        const payload = {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          city: form.city || "Port-au-Prince",
          organization: form.organization,
          position: form.position,
          proposedTopic: form.proposedTopic,
          speakingFormat: form.speakingFormat || "keynote",
          biography: form.biography,
          presentationSummary: form.presentationSummary,
          photoUrl: form.photoUrl,
          linkedinUrl: form.linkedinUrl,
          isPublished: Boolean(form.isPublished),
          status: form.status || (isCreate ? "approved" : undefined),
          adminNotes: form.adminNotes,
        };
        updated = isCreate
          ? await ApiService.createAdminSpeaker(payload)
          : await ApiService.editAdminSpeaker(record.id, payload);
      } else if (entityType === "partner") {
        const payload = {
          organizationName: form.organizationName,
          organizationType: form.organizationType || "corporate",
          websiteUrl: form.websiteUrl,
          logoUrl: form.logoUrl,
          contactName: form.contactName,
          email: form.email,
          phone: form.phone,
          city: form.city || "Port-au-Prince",
          description: form.description,
          partnershipObjectives: form.partnershipObjectives,
          proposedContribution: form.proposedContribution,
          isPublished: Boolean(form.isPublished),
          status: form.status || (isCreate ? "approved" : undefined),
          adminNotes: form.adminNotes,
        };
        updated = isCreate
          ? await ApiService.createAdminPartner(payload)
          : await ApiService.editAdminPartner(record.id, payload);
      } else if (entityType === "sponsor") {
        const payload = {
          companyName: form.companyName,
          contactName: form.contactName,
          email: form.email,
          phone: form.phone,
          tierName: form.tierName || "Gold Sponsor",
          budgetUsd: Number(form.budgetUsd || 0),
          logoUrl: form.logoUrl,
          websiteUrl: form.websiteUrl,
          brandingAssetsUrl: form.brandingAssetsUrl || form.logoUrl,
          isPublished: Boolean(form.isPublished),
          status: form.status || (isCreate ? "approved" : undefined),
          adminNotes: form.adminNotes,
        };
        updated = isCreate
          ? await ApiService.createAdminSponsor(payload)
          : await ApiService.editAdminSponsor(record.id, payload);
      } else if (entityType === "volunteer") {
        const payload = {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          preferredCity: form.preferredCity || "Cap-Haïtien",
          cityOfResidence: form.cityOfResidence || form.preferredCity || "Cap-Haïtien",
          assignedCity: form.assignedCity,
          assignedRole: form.assignedRole,
          assignedShift: form.assignedShift,
          availability: form.availability || "Full Summit",
          skills: form.skills || "Event operations",
          biography: form.biography,
          photoUrl: form.photoUrl,
          orderIndex: form.orderIndex !== undefined && form.orderIndex !== "" ? Number(form.orderIndex) : 0,
          isPublished: Boolean(form.isPublished),
          attendanceStatus: form.attendanceStatus || "registered",
          status: form.status || (isCreate ? "approved" : undefined),
          adminNotes: form.adminNotes,
        };
        updated = isCreate
          ? await ApiService.createAdminVolunteer(payload)
          : await ApiService.editAdminVolunteer(record.id, payload);
      } else if (entityType === "staff") {
        const payload = {
          fullName: form.fullName,
          roleTitle: form.roleTitle,
          department: form.department,
          email: form.email,
          phone: form.phone,
          photoUrl: form.photoUrl,
          bio: form.bio,
          orderIndex: form.orderIndex !== undefined ? Number(form.orderIndex) : 0,
          isPublished: form.isPublished !== undefined ? Boolean(form.isPublished) : true,
        };
        updated = isCreate
          ? await ApiService.createAdminStaff(payload)
          : await ApiService.updateAdminStaff(record.id, payload);
      } else {
        const payload = {
          projectName: form.projectName,
          founderName: form.founderName,
          founderEmail: form.founderEmail,
          founderPhone: form.founderPhone,
          companyName: form.companyName,
          industry: form.industry || "Technology",
          city: form.city || "Port-au-Prince",
          developmentStage: form.developmentStage || "mvp",
          financingPreference: form.financingPreference || "equity",
          investmentRequestedUsd: Number(form.investmentRequestedUsd || 0),
          useOfFunds: form.useOfFunds,
          businessDescription: form.businessDescription,
          problem: form.problem,
          proposedSolution: form.proposedSolution,
          targetMarket: form.targetMarket,
          revenueModel: form.revenueModel,
          imageUrl: form.imageUrl,
          isPublished: form.isPublished !== undefined ? Boolean(form.isPublished) : undefined,
          submissionFeeUsd: form.submissionFeeUsd !== undefined ? Number(form.submissionFeeUsd) : undefined,
          paymentStatus: form.paymentStatus || "pending",
          score: form.score !== "" && form.score !== null && form.score !== undefined ? Number(form.score) : undefined,
          status: form.status || (isCreate ? "approved" : undefined),
          evaluatorNotes: form.evaluatorNotes,
        };
        updated = isCreate
          ? await ApiService.createAdminProject(payload)
          : await ApiService.editAdminProject(record.id, payload);
      }

      setConfirmOpen(false);
      onSaved(updated || form);
      window.dispatchEvent(new CustomEvent("hbs:admin-data-mutated", { detail: { entityType, mode } }));
      notify(`${entityLabelMap[entityType]} ${isCreate ? "added" : "updated"} in database and synchronized.`);
      onClose();
    } catch (err: any) {
      setConfirmOpen(false);
      notify(err?.message || "Failed to save changes.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(4px)",
          zIndex: 1050,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
        onClick={onClose}
      >
        <div
          style={{
            background: "#fff",
            borderRadius: 16,
            padding: 26,
            maxWidth: 560,
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0ede6", paddingBottom: 12, marginBottom: 16 }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
                Admin Operations
              </span>
              <h4 style={{ margin: "2px 0 0", fontSize: 19, color: "var(--midnight)" }}>
                {isCreate ? `Add New ${entityLabelMap[entityType]}` : `Edit ${entityLabelMap[entityType]}`}
              </h4>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{ background: "#f5f5f5", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
            {entityType === "visitor" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Full Name</label>
                    <input required style={INPUT_STYLE} value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Email Address</label>
                    <input type="email" required style={INPUT_STYLE} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Phone</label>
                    <input style={INPUT_STYLE} value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Account Status</label>
                    <select style={INPUT_STYLE} value={form.status || "active"} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Assigned Roles</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, background: "#faf8f5", padding: 10, borderRadius: 10, border: "1px solid #eae5db" }}>
                    {ROLE_CODES.map((rCode) => {
                      const checked = (form.roles || []).includes(rCode);
                      const locked = rCode === "VISITOR";
                      return (
                        <label key={rCode} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: locked ? "default" : "pointer" }}>
                          <input
                            type="checkbox"
                            checked={checked || locked}
                            disabled={locked}
                            onChange={() => {
                              const cur: string[] = Array.isArray(form.roles) ? form.roles : ["VISITOR"];
                              const next = checked ? cur.filter((x) => x !== rCode) : Array.from(new Set([...cur, rCode]));
                              setForm({ ...form, roles: next });
                            }}
                          />
                          {formatRoleLabel(rCode)}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Primary Active Role</label>
                  <select style={INPUT_STYLE} value={form.role || "VISITOR"} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    {(form.roles || ["VISITOR"]).map((rCode: string) => (
                      <option key={rCode} value={rCode}>{formatRoleLabel(rCode)}</option>
                    ))}
                  </select>
                </div>
                {isCreate && (
                  <div>
                    <label style={LABEL_STYLE}>Initial Password (Optional)</label>
                    <input
                      type="password"
                      minLength={8}
                      placeholder="Leave blank to auto-generate secure password"
                      style={INPUT_STYLE}
                      value={form.password || ""}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                )}
              </>
            )}

            {entityType === "exhibitor" && (
              <>
                <ImageUploaderField
                  label="Exhibitor Logo"
                  value={form.logoUrl || ""}
                  onChange={(url) => setForm({ ...form, logoUrl: url })}
                  adminFolder="exhibitor-logos"
                  shape="logo"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Organization Name</label>
                    <input required style={INPUT_STYLE} value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>City</label>
                    <input required style={INPUT_STYLE} value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Email Address</label>
                    <input type="email" required style={INPUT_STYLE} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Phone</label>
                    <input style={INPUT_STYLE} value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Verification Status</label>
                    <select style={INPUT_STYLE} value={form.status || (isCreate ? "verified" : "pending")} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Website</label>
                    <input style={INPUT_STYLE} value={form.website || ""} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Short Pitch</label>
                  <input style={INPUT_STYLE} value={form.pitch || ""} onChange={(e) => setForm({ ...form, pitch: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Story / Pitch</label>
                  <textarea rows={3} style={INPUT_STYLE} value={form.story ?? form.description ?? ""} onChange={(e) => setForm({ ...form, story: e.target.value, description: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPublished)}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Publish on Public Website
                </label>
              </>
            )}

            {entityType === "speaker" && (
              <>
                <ImageUploaderField
                  label="Professional Headshot Photo"
                  value={form.photoUrl || ""}
                  onChange={(url) => setForm({ ...form, photoUrl: url })}
                  adminFolder="speaker-headshots"
                  shape="portrait"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Full Name</label>
                    <input required style={INPUT_STYLE} value={form.fullName || ""} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Email</label>
                    <input type="email" required style={INPUT_STYLE} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Phone</label>
                    <input style={INPUT_STYLE} value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>City</label>
                    <input style={INPUT_STYLE} value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Organization</label>
                    <input required style={INPUT_STYLE} value={form.organization || ""} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Position / Title</label>
                    <input required style={INPUT_STYLE} value={form.position || ""} onChange={(e) => setForm({ ...form, position: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Proposed Session Topic</label>
                  <input required style={INPUT_STYLE} value={form.proposedTopic || ""} onChange={(e) => setForm({ ...form, proposedTopic: e.target.value })} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Speaking Format</label>
                    <select style={INPUT_STYLE} value={form.speakingFormat || "keynote"} onChange={(e) => setForm({ ...form, speakingFormat: e.target.value })}>
                      <option value="keynote">Keynote</option>
                      <option value="panel">Panel</option>
                      <option value="workshop">Masterclass</option>
                      <option value="fireside">Fireside</option>
                    </select>
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Status</label>
                    <select style={INPUT_STYLE} value={String(form.status || (isCreate ? "approved" : "submitted")).toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Speaker Biography</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.biography || ""} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>LinkedIn / Profile URL</label>
                  <input style={INPUT_STYLE} placeholder="https://linkedin.com/in/..." value={form.linkedinUrl || ""} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Short Biography</label>
                  <textarea rows={2} style={INPUT_STYLE} placeholder="Displayed on Confirmed Volunteers card..." value={form.biography || ""} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPublished)}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Publish on Public Website
                </label>
              </>
            )}

            {entityType === "partner" && (
              <>
                <ImageUploaderField
                  label="Organization Logo"
                  value={form.logoUrl || ""}
                  onChange={(url) => setForm({ ...form, logoUrl: url })}
                  adminFolder="partner-logos"
                  shape="logo"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Organization Name</label>
                    <input required style={INPUT_STYLE} value={form.organizationName || ""} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Organization Type</label>
                    <select style={INPUT_STYLE} value={form.organizationType || "corporate"} onChange={(e) => setForm({ ...form, organizationType: e.target.value })}>
                      <option value="corporate">Corporate / Private Enterprise</option>
                      <option value="government">Government / Public Agency</option>
                      <option value="chamber_of_commerce">Chamber of Commerce</option>
                      <option value="ngo">NGO / International Development</option>
                      <option value="university">University / Academic Institution</option>
                      <option value="media">Media / Press Syndicate</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Contact Person Name</label>
                    <input required style={INPUT_STYLE} value={form.contactName || ""} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Email</label>
                    <input type="email" required style={INPUT_STYLE} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Phone</label>
                    <input style={INPUT_STYLE} value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>City</label>
                    <input style={INPUT_STYLE} value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Website</label>
                    <input style={INPUT_STYLE} placeholder="https://www.organization.ht" value={form.websiteUrl || ""} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Status</label>
                    <select style={INPUT_STYLE} value={String(form.status || (isCreate ? "approved" : "submitted")).toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Organization Description</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Partnership Objectives</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.partnershipObjectives || ""} onChange={(e) => setForm({ ...form, partnershipObjectives: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Short Biography</label>
                  <textarea rows={2} style={INPUT_STYLE} placeholder="Displayed on Confirmed Volunteers card..." value={form.biography || ""} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPublished)}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Publish on Public Website
                </label>
              </>
            )}

            {entityType === "sponsor" && (
              <>
                <ImageUploaderField
                  label="Sponsor Logo"
                  value={form.logoUrl || ""}
                  onChange={(url) => setForm({ ...form, logoUrl: url })}
                  adminFolder="sponsor-logos"
                  shape="logo"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Company Name</label>
                    <input required style={INPUT_STYLE} value={form.companyName || ""} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Contact Person</label>
                    <input required style={INPUT_STYLE} value={form.contactName || ""} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Email</label>
                    <input type="email" required style={INPUT_STYLE} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Phone</label>
                    <input style={INPUT_STYLE} value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Sponsorship Package Tier</label>
                    <input required style={INPUT_STYLE} value={form.tierName || ""} onChange={(e) => setForm({ ...form, tierName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Budget (USD $)</label>
                    <input type="number" style={INPUT_STYLE} value={form.budgetUsd ?? 0} onChange={(e) => setForm({ ...form, budgetUsd: Number(e.target.value) })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Website</label>
                    <input style={INPUT_STYLE} placeholder="https://..." value={form.websiteUrl || ""} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Status</label>
                    <select style={INPUT_STYLE} value={String(form.status || (isCreate ? "approved" : "submitted")).toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="approved">Approved</option>
                      <option value="payment_pending">Pending Payment</option>
                      <option value="paid">Paid</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Short Biography</label>
                  <textarea rows={2} style={INPUT_STYLE} placeholder="Displayed on Confirmed Volunteers card..." value={form.biography || ""} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPublished)}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Publish on Public Website
                </label>
              </>
            )}

            {entityType === "volunteer" && (
              <>
                <ImageUploaderField
                  label="Volunteer Photo"
                  value={form.photoUrl || ""}
                  onChange={(url) => setForm({ ...form, photoUrl: url })}
                  adminFolder="volunteer-photos"
                  shape="portrait"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Full Name</label>
                    <input required style={INPUT_STYLE} value={form.fullName || ""} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Email</label>
                    <input type="email" required style={INPUT_STYLE} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Phone</label>
                    <input style={INPUT_STYLE} value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Preferred Host City</label>
                    <input style={INPUT_STYLE} value={form.preferredCity || ""} onChange={(e) => setForm({ ...form, preferredCity: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Assigned Role</label>
                    <input style={INPUT_STYLE} value={form.assignedRole || ""} onChange={(e) => setForm({ ...form, assignedRole: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Assigned City</label>
                    <input style={INPUT_STYLE} value={form.assignedCity || ""} onChange={(e) => setForm({ ...form, assignedCity: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Status</label>
                    <select style={INPUT_STYLE} value={String(form.status || (isCreate ? "approved" : "submitted")).toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Attendance Status</label>
                    <select style={INPUT_STYLE} value={form.attendanceStatus || "registered"} onChange={(e) => setForm({ ...form, attendanceStatus: e.target.value })}>
                      <option value="registered">Registered</option>
                      <option value="checked_in">Checked In</option>
                      <option value="completed">Completed</option>
                      <option value="no_show">No Show</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Card Display Order (Position)</label>
                  <input
                    type="number"
                    min={0}
                    style={INPUT_STYLE}
                    placeholder="0 = first card"
                    value={form.orderIndex ?? 0}
                    onChange={(e) => setForm({ ...form, orderIndex: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)) })}
                  />
                  <small style={{ color: "#666", fontSize: 11 }}>
                    Lower numbers appear first on Confirmed Volunteers (0, 1, 2...)
                  </small>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Short Biography</label>
                  <textarea rows={2} style={INPUT_STYLE} placeholder="Displayed on Confirmed Volunteers card..." value={form.biography || ""} onChange={(e) => setForm({ ...form, biography: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPublished)}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Publish on Public Volunteers Page
                </label>
              </>
            )}

            {entityType === "project" && (
              <>
                <ImageUploaderField
                  label="Project Logo / Cover Image"
                  value={form.imageUrl || ""}
                  onChange={(url) => setForm({ ...form, imageUrl: url })}
                  adminFolder="project-images"
                  shape="logo"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Project Name</label>
                    <input required style={INPUT_STYLE} value={form.projectName || ""} onChange={(e) => setForm({ ...form, projectName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Founder Full Name</label>
                    <input required style={INPUT_STYLE} value={form.founderName || ""} onChange={(e) => setForm({ ...form, founderName: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Founder Email</label>
                    <input type="email" required style={INPUT_STYLE} value={form.founderEmail || ""} onChange={(e) => setForm({ ...form, founderEmail: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Founder Phone</label>
                    <input style={INPUT_STYLE} value={form.founderPhone || ""} onChange={(e) => setForm({ ...form, founderPhone: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>City</label>
                    <input style={INPUT_STYLE} value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Industry Category</label>
                    <input style={INPUT_STYLE} value={form.industry || ""} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Ask (USD)</label>
                    <input type="number" style={INPUT_STYLE} value={form.investmentRequestedUsd ?? 0} onChange={(e) => setForm({ ...form, investmentRequestedUsd: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Score (0-100)</label>
                    <input type="number" min={0} max={100} style={INPUT_STYLE} value={form.score ?? ""} onChange={(e) => setForm({ ...form, score: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Status</label>
                    <select style={INPUT_STYLE} value={String(form.status || (isCreate ? "approved" : "submitted")).toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="scored">Scored</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Pitch Fee (USD $)</label>
                    <input type="number" min={0} style={INPUT_STYLE} value={form.submissionFeeUsd ?? 10} onChange={(e) => setForm({ ...form, submissionFeeUsd: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Payment Status</label>
                    <select style={INPUT_STYLE} value={String(form.paymentStatus || "pending").toLowerCase()} onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}>
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="waived">Waived</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Development Stage</label>
                    <select style={INPUT_STYLE} value={form.developmentStage || "mvp"} onChange={(e) => setForm({ ...form, developmentStage: e.target.value })}>
                      <option value="idea">Concept / Prototype</option>
                      <option value="mvp">MVP</option>
                      <option value="early_traction">Early Revenue & Customers</option>
                      <option value="scaling">Growth & Scaling</option>
                      <option value="profitable">Established & Profitable</option>
                    </select>
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Financing Preference</label>
                    <select style={INPUT_STYLE} value={form.financingPreference || "equity"} onChange={(e) => setForm({ ...form, financingPreference: e.target.value })}>
                      <option value="equity">Equity Investment</option>
                      <option value="debt">Debt / Revenue-Based Loan</option>
                      <option value="convertible">Convertible Note / SAFE</option>
                      <option value="grant">Grant / Impact Award</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>One-Sentence Pitch</label>
                  <input style={INPUT_STYLE} value={form.businessDescription || ""} onChange={(e) => setForm({ ...form, businessDescription: e.target.value })} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>The Problem</label>
                    <textarea rows={2} style={INPUT_STYLE} value={form.problem || ""} onChange={(e) => setForm({ ...form, problem: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Proposed Solution</label>
                    <textarea rows={2} style={INPUT_STYLE} value={form.proposedSolution || ""} onChange={(e) => setForm({ ...form, proposedSolution: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Use of Funds Breakdown</label>
                  <input style={INPUT_STYLE} value={form.useOfFunds || ""} onChange={(e) => setForm({ ...form, useOfFunds: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Evaluator Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.evaluatorNotes || ""} onChange={(e) => setForm({ ...form, evaluatorNotes: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isPublished)}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Publish on Public Pitching Projects Page
                </label>
              </>
            )}

            {entityType === "staff" && (
              <>
                <ImageUploaderField
                  label="Staff Portrait Photo"
                  value={form.photoUrl || ""}
                  onChange={(url) => setForm({ ...form, photoUrl: url })}
                  adminFolder="staff-photos"
                  shape="portrait"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Full Name *</label>
                    <input required style={INPUT_STYLE} value={form.fullName || ""} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Position / Role Title *</label>
                    <input required style={INPUT_STYLE} placeholder="e.g. Operations Director" value={form.roleTitle || ""} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Email Address *</label>
                    <input type="email" required style={INPUT_STYLE} placeholder="staff@hbssummit.org" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Contact Phone *</label>
                    <input required style={INPUT_STYLE} placeholder="+509 XXXX XXXX" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 10 }}>
                  <div>
                    <label style={LABEL_STYLE}>Department / Unit</label>
                    <input style={INPUT_STYLE} placeholder="e.g. Executive Team" value={form.department || ""} onChange={(e) => setForm({ ...form, department: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Display Order</label>
                    <input type="number" style={INPUT_STYLE} value={form.orderIndex ?? 0} onChange={(e) => setForm({ ...form, orderIndex: Number(e.target.value) })} />
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Short Bio</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.bio || ""} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={form.isPublished !== undefined ? Boolean(form.isPublished) : true}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Show on Public About Page (Staff Section)
                </label>
              </>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
              <button type="button" className="button small outline" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="button small">
                {isCreate ? "Create & Save" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmActionModal
        open={confirmOpen}
        title={isCreate ? `Confirm New ${entityLabelMap[entityType]}` : `Confirm ${entityLabelMap[entityType]} Update`}
        message={
          isCreate
            ? "Add this record permanently to Supabase and synchronize across dashboards and public directories?"
            : "Save these changes permanently and synchronize the linked HBS user account?"
        }
        detail="All changes are written to Supabase immediately, and user roles/profiles across Visitor, Exhibitor, Investor, and Admin dashboards stay in sync."
        confirmLabel={isCreate ? "Confirm & Create" : "Confirm & Save"}
        busy={saving}
        onConfirm={handleConfirmedSave}
        onCancel={() => !saving && setConfirmOpen(false)}
      />
    </>
  );
}

export function EventProgramVenueModal({
  event,
  onClose,
  onMutated,
  notify,
}: {
  event: any;
  onClose: () => void;
  onMutated: () => void;
  notify: (msg: string, type?: "success" | "error") => void;
}) {
  const [loading, setLoading] = useState(true);
  const [venueName, setVenueName] = useState(event?.venue || "Convention Center");
  const [venueAddress, setVenueAddress] = useState(event?.venueAddress || `${event?.city || "Port-au-Prince"}, Haiti`);
  const [venueCapacity, setVenueCapacity] = useState("2500");
  const [venuePhone, setVenuePhone] = useState("");
  const [savingVenue, setSavingVenue] = useState(false);

  const [schedules, setSchedules] = useState<any[]>([]);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [dayNumber, setDayNumber] = useState("1");
  const [timeSlot, setTimeSlot] = useState("09:00");
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionLocation, setSessionLocation] = useState("Grand Hall");
  const [savingSession, setSavingSession] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    detail?: string;
    danger?: boolean;
    confirmLabel: string;
    run: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadProgram = async () => {
    if (!event?.id) return;
    setLoading(true);
    try {
      const data: any = await ApiService.getAdminEventProgram(event.id);
      if (data?.venue) {
        setVenueName(data.venue.name || "");
        setVenueAddress(data.venue.address || "");
        setVenueCapacity(String(data.venue.capacity ?? 2500));
        setVenuePhone(data.venue.contactPhone || "");
      }
      setSchedules(Array.isArray(data?.schedules) ? data.schedules : []);
    } catch (err: any) {
      notify(err.message || "Failed to load summit program & venue.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProgram();
  }, [event?.id]);

  const handleSaveVenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!venueName.trim() || !venueAddress.trim()) {
      notify("Venue name and full address are required.", "error");
      return;
    }
    setConfirmState({
      title: "Confirm Venue & Location Update",
      message: `Update venue for "${event.title}" to "${venueName.trim()}" (${venueAddress.trim()})?`,
      detail: "This updates the Venue & Location section on the public summit page immediately.",
      confirmLabel: "Save Venue",
      run: async () => {
        setSavingVenue(true);
        try {
          await ApiService.updateAdminEventVenue(event.id, {
            name: venueName.trim(),
            address: venueAddress.trim(),
            capacity: Number(venueCapacity) || 2500,
            contactPhone: venuePhone.trim() || undefined,
          });
          notify("Summit venue & location saved.");
          await loadProgram();
          onMutated();
        } catch (err: any) {
          notify(err.message || "Failed to save venue.", "error");
        } finally {
          setSavingVenue(false);
        }
      },
    });
  };

  const resetSessionForm = () => {
    setEditingScheduleId(null);
    setDayNumber("1");
    setTimeSlot("09:00");
    setSessionTitle("");
    setSessionLocation("Grand Hall");
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeSlot.trim() || !sessionTitle.trim()) {
      notify("Session time and title are required.", "error");
      return;
    }
    setSavingSession(true);
    try {
      if (editingScheduleId) {
        await ApiService.updateAdminEventSchedule(event.id, editingScheduleId, {
          dayNumber: Math.max(1, Number(dayNumber) || 1),
          timeSlot: timeSlot.trim(),
          title: sessionTitle.trim(),
          location: sessionLocation.trim() || "Grand Hall",
        });
        notify("Program session updated.");
      } else {
        await ApiService.createAdminEventSchedule(event.id, {
          dayNumber: Math.max(1, Number(dayNumber) || 1),
          timeSlot: timeSlot.trim(),
          title: sessionTitle.trim(),
          location: sessionLocation.trim() || "Grand Hall",
        });
        notify("Program session added.");
      }
      resetSessionForm();
      await loadProgram();
      onMutated();
    } catch (err: any) {
      notify(err.message || "Failed to save program session.", "error");
    } finally {
      setSavingSession(false);
    }
  };

  const handleDeleteSession = (s: any) => {
    setConfirmState({
      title: "Delete Program Session?",
      message: `Remove "${s.timeSlot} — ${s.title}" from "${event.title}"?`,
      detail: "This permanently deletes the session from Supabase and removes it from the public Event Programme.",
      danger: true,
      confirmLabel: "Delete Session",
      run: async () => {
        try {
          await ApiService.deleteAdminEventSchedule(event.id, s.id);
          if (editingScheduleId === s.id) resetSessionForm();
          notify("Program session deleted.");
          await loadProgram();
          onMutated();
        } catch (err: any) {
          notify(err.message || "Failed to delete session.", "error");
        }
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.run();
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(10, 17, 40, 0.65)",
          backdropFilter: "blur(4px)",
          zIndex: 1200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
        onClick={onClose}
      >
        <div
          style={{
            background: "#fff",
            borderRadius: 16,
            padding: 26,
            maxWidth: 740,
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            boxShadow: "0 24px 60px rgba(0,0,0,0.28)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--crimson)" }}>
                SUMMIT OPERATIONS
              </span>
              <h3 style={{ margin: "4px 0 0", fontSize: 20, color: "var(--midnight)" }}>
                Program & Venue — {event.title}
              </h3>
            </div>
            <button type="button" onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
              <X size={20} color="#666" />
            </button>
          </div>

          {loading ? (
            <p style={{ color: "#666", padding: "20px 0" }}>Loading summit program & venue…</p>
          ) : (
            <div style={{ display: "grid", gap: 22 }}>
              {/* Venue & Location Section */}
              <form
                onSubmit={handleSaveVenue}
                style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 12, padding: 18 }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <MapPin size={17} color="var(--crimson)" />
                  <h4 style={{ margin: 0, fontSize: 15, color: "var(--midnight)" }}>Venue & Location</h4>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Venue Name *</label>
                    <input
                      required
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="e.g. Brise de Mer"
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Full Street Address *</label>
                    <input
                      required
                      value={venueAddress}
                      onChange={(e) => setVenueAddress(e.target.value)}
                      placeholder="e.g. Boulevard du Cap, Cap-Haïtien, Haiti"
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Venue Capacity</label>
                    <input
                      type="number"
                      min={10}
                      max={500000}
                      value={venueCapacity}
                      onChange={(e) => setVenueCapacity(e.target.value)}
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Venue Contact Phone</label>
                    <input
                      value={venuePhone}
                      onChange={(e) => setVenuePhone(e.target.value)}
                      placeholder="+509 ..."
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                  <button type="submit" className="button small" disabled={savingVenue}>
                    {savingVenue ? "Saving…" : "Save Venue"}
                  </button>
                </div>
              </form>

              {/* Event Program Section */}
              <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 12, padding: 18 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <CalendarClock size={17} color="var(--crimson)" />
                    <h4 style={{ margin: 0, fontSize: 15, color: "var(--midnight)" }}>
                      Event Programme ({schedules.length} {schedules.length === 1 ? "session" : "sessions"})
                    </h4>
                  </div>
                </div>

                {/* Add / Edit Session Form */}
                <form
                  onSubmit={handleSaveSession}
                  className="program-session-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "80px 110px 1fr 140px auto",
                    gap: 8,
                    alignItems: "end",
                    background: "#f8f9fb",
                    padding: 12,
                    borderRadius: 10,
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 3 }}>Day</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={dayNumber}
                      onChange={(e) => setDayNumber(e.target.value)}
                      style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 3 }}>Time *</label>
                    <input
                      required
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      placeholder="09:00"
                      style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 3 }}>Session Title *</label>
                    <input
                      required
                      value={sessionTitle}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      placeholder="e.g. Doors open & welcome coffee"
                      style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 3 }}>Room / Hall</label>
                    <input
                      value={sessionLocation}
                      onChange={(e) => setSessionLocation(e.target.value)}
                      placeholder="Grand Hall"
                      style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="submit" className="button small" disabled={savingSession} style={{ padding: "8px 12px" }}>
                      <Plus size={14} /> {editingScheduleId ? "Update" : "Add"}
                    </button>
                    {editingScheduleId && (
                      <button type="button" className="button small outline" onClick={resetSessionForm} style={{ padding: "8px 10px" }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                {schedules.length === 0 ? (
                  <p style={{ color: "#777", fontSize: 13, margin: "8px 0 0" }}>
                    No program sessions added yet for this summit. Use the form above to add sessions.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {schedules.map((s) => (
                      <div
                        key={s.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: editingScheduleId === s.id ? "1.5px solid var(--crimson)" : "1px solid #ece7dd",
                          background: "#fff",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, background: "#f3f5f8", color: "var(--midnight)", padding: "3px 7px", borderRadius: 5 }}>
                            Day {s.dayNumber || 1}
                          </span>
                          <b style={{ color: "var(--crimson)", minWidth: 52 }}>{s.timeSlot}</b>
                          <span style={{ fontWeight: 600, color: "var(--midnight)" }}>{s.title}</span>
                          <small style={{ color: "#666" }}>· {s.location}</small>
                        </div>
                        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingScheduleId(s.id);
                              setDayNumber(String(s.dayNumber || 1));
                              setTimeSlot(s.timeSlot || "09:00");
                              setSessionTitle(s.title || "");
                              setSessionLocation(s.location || "Grand Hall");
                            }}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(s)}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmActionModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        message={confirmState?.message || ""}
        detail={confirmState?.detail}
        danger={Boolean(confirmState?.danger)}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        busy={confirmBusy}
        onConfirm={executeConfirm}
        onCancel={() => !confirmBusy && setConfirmState(null)}
      />
    </>
  );
}
