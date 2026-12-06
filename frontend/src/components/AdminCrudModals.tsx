import React, { useState } from "react";
import { X } from "lucide-react";
import { ApiService } from "../services/api.service";
import { ConfirmActionModal, formatRoleLabel } from "./RolePortalViews";

export type AdminEntityType =
  | "visitor"
  | "exhibitor"
  | "speaker"
  | "partner"
  | "sponsor"
  | "volunteer"
  | "project";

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
  record,
  onClose,
  onSaved,
  notify,
}: {
  entityType: AdminEntityType;
  record: any;
  onClose: () => void;
  onSaved: (updated: any) => void;
  notify: (msg: string, type?: string) => void;
}) {
  const [form, setForm] = useState<any>(() => ({
    ...record,
    roles: Array.isArray(record?.roles) ? [...record.roles] : [record?.role || "VISITOR"],
  }));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const entityLabelMap: Record<AdminEntityType, string> = {
    visitor: "Participant Account",
    exhibitor: "Exhibitor Profile",
    speaker: "Speaker Application",
    partner: "Partner Proposal",
    sponsor: "Sponsor Application",
    volunteer: "Volunteer Application",
    project: "Project Submission",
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
        updated = await ApiService.updateAdminUser(record.id, {
          name: form.name,
          email: form.email,
          phone: form.phone,
          status: form.status || "active",
          role: form.role || "VISITOR",
          roles: form.roles,
        });
      } else if (entityType === "exhibitor") {
        updated = await ApiService.updateAdminExhibitor(record.id, {
          name: form.name,
          city: form.city,
          email: form.email,
          phone: form.phone,
          website: form.website,
          pitch: form.pitch,
          story: form.story ?? form.description,
          status: form.status,
        });
      } else if (entityType === "speaker") {
        updated = await ApiService.editAdminSpeaker(record.id, {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          city: form.city,
          organization: form.organization,
          position: form.position,
          proposedTopic: form.proposedTopic,
          speakingFormat: form.speakingFormat,
          biography: form.biography,
          presentationSummary: form.presentationSummary,
          status: form.status,
          adminNotes: form.adminNotes,
        });
      } else if (entityType === "partner") {
        updated = await ApiService.editAdminPartner(record.id, {
          organizationName: form.organizationName,
          organizationType: form.organizationType,
          contactName: form.contactName,
          email: form.email,
          phone: form.phone,
          city: form.city,
          description: form.description,
          partnershipObjectives: form.partnershipObjectives,
          proposedContribution: form.proposedContribution,
          isPublished: Boolean(form.isPublished),
          status: form.status,
          adminNotes: form.adminNotes,
        });
      } else if (entityType === "sponsor") {
        updated = await ApiService.editAdminSponsor(record.id, {
          companyName: form.companyName,
          contactName: form.contactName,
          email: form.email,
          phone: form.phone,
          tierName: form.tierName,
          budgetUsd: Number(form.budgetUsd || 0),
          brandingAssetsUrl: form.brandingAssetsUrl,
          status: form.status,
          adminNotes: form.adminNotes,
        });
      } else if (entityType === "volunteer") {
        updated = await ApiService.editAdminVolunteer(record.id, {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          preferredCity: form.preferredCity,
          cityOfResidence: form.cityOfResidence,
          assignedCity: form.assignedCity,
          assignedRole: form.assignedRole,
          assignedShift: form.assignedShift,
          availability: form.availability,
          skills: form.skills,
          attendanceStatus: form.attendanceStatus,
          status: form.status,
          adminNotes: form.adminNotes,
        });
      } else {
        updated = await ApiService.editAdminProject(record.id, {
          projectName: form.projectName,
          founderName: form.founderName,
          founderEmail: form.founderEmail,
          founderPhone: form.founderPhone,
          companyName: form.companyName,
          industry: form.industry,
          city: form.city,
          developmentStage: form.developmentStage,
          financingPreference: form.financingPreference,
          investmentRequestedUsd: Number(form.investmentRequestedUsd || 0),
          businessDescription: form.businessDescription,
          score: form.score !== "" && form.score !== null && form.score !== undefined ? Number(form.score) : undefined,
          status: form.status,
          evaluatorNotes: form.evaluatorNotes,
        });
      }

      setConfirmOpen(false);
      onSaved(updated || form);
      window.dispatchEvent(new CustomEvent("hbs:admin-data-mutated", { detail: { entityType } }));
      notify(`${entityLabelMap[entityType]} updated in database and synced to user account.`);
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
                Edit {entityLabelMap[entityType]}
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
              </>
            )}

            {entityType === "exhibitor" && (
              <>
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
                    <select style={INPUT_STYLE} value={form.status || "pending"} onChange={(e) => setForm({ ...form, status: e.target.value })}>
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
              </>
            )}

            {entityType === "speaker" && (
              <>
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
                    <input style={INPUT_STYLE} value={form.organization || ""} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
                  </div>
                  <div>
                    <label style={LABEL_STYLE}>Position / Title</label>
                    <input style={INPUT_STYLE} value={form.position || ""} onChange={(e) => setForm({ ...form, position: e.target.value })} />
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
                    <select style={INPUT_STYLE} value={String(form.status || "submitted").toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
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
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
              </>
            )}

            {entityType === "partner" && (
              <>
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
                <div>
                  <label style={LABEL_STYLE}>Status</label>
                  <select style={INPUT_STYLE} value={String(form.status || "submitted").toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Partnership Objectives</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.partnershipObjectives || ""} onChange={(e) => setForm({ ...form, partnershipObjectives: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
              </>
            )}

            {entityType === "sponsor" && (
              <>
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
                <div>
                  <label style={LABEL_STYLE}>Status</label>
                  <select style={INPUT_STYLE} value={String(form.status || "submitted").toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="payment_pending">Pending Payment</option>
                    <option value="paid">Paid</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
              </>
            )}

            {entityType === "volunteer" && (
              <>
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
                    <select style={INPUT_STYLE} value={String(form.status || "submitted").toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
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
                  <label style={LABEL_STYLE}>Admin Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.adminNotes || ""} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
                </div>
              </>
            )}

            {entityType === "project" && (
              <>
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
                    <label style={LABEL_STYLE}>City</label>
                    <input style={INPUT_STYLE} value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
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
                    <select style={INPUT_STYLE} value={String(form.status || "submitted").toLowerCase()} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="scored">Scored</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Industry Category</label>
                  <input style={INPUT_STYLE} value={form.industry || ""} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Evaluator Notes</label>
                  <textarea rows={2} style={INPUT_STYLE} value={form.evaluatorNotes || ""} onChange={(e) => setForm({ ...form, evaluatorNotes: e.target.value })} />
                </div>
              </>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
              <button type="button" className="button small outline" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="button small">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmActionModal
        open={confirmOpen}
        title={`Confirm ${entityLabelMap[entityType]} Update`}
        message={`Save these changes permanently and synchronize the linked HBS user account?`}
        detail="All changes are written to Supabase immediately, and user roles/profiles across Visitor, Exhibitor, Investor, and Admin dashboards stay in sync."
        confirmLabel="Confirm & Save"
        busy={saving}
        onConfirm={handleConfirmedSave}
        onCancel={() => !saving && setConfirmOpen(false)}
      />
    </>
  );
}
