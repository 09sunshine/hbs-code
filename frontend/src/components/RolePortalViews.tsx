import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  CheckCircle2,
  Clock3,
  XCircle,
  ArrowRight,
  Users,
  Award,
  Briefcase,
  RefreshCw,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";
import { ApiService } from "../services/api.service";

const ASSIGNABLE_ROLE_CODES = [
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
] as const;

export function ConfirmActionModal({
  open,
  title,
  message,
  detail,
  danger = false,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  danger?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10, 17, 40, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 1300,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={() => !busy && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        style={{
          background: "#fff",
          borderRadius: 16,
          padding: 26,
          maxWidth: 460,
          width: "100%",
          boxShadow: "0 24px 60px rgba(0,0,0,0.28)",
          border: danger ? "1px solid #fad2cf" : "1px solid #eae5db",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: danger ? "#fce8e6" : "#fef7e0",
              color: danger ? "#c5221f" : "#b06000",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: danger ? "#c5221f" : "var(--crimson)",
              }}
            >
              Confirmation Required
            </span>
            <h4 style={{ margin: "2px 0 0", fontSize: 18, color: "var(--midnight)" }}>{title}</h4>
          </div>
        </div>

        <p style={{ margin: "0 0 10px", fontSize: 14, color: "#333", lineHeight: 1.5 }}>{message}</p>
        {detail && (
          <div
            style={{
              background: danger ? "#fff5f5" : "#faf8f5",
              border: danger ? "1px solid #fad2cf" : "1px solid #eae5db",
              borderRadius: 10,
              padding: "10px 12px",
              fontSize: 12.5,
              color: "#555",
              marginBottom: 16,
              lineHeight: 1.45,
            }}
          >
            {detail}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
          <button
            type="button"
            className="button small outline"
            disabled={busy}
            onClick={onCancel}
            style={{ minWidth: 96, justifyContent: "center" }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            style={{
              minWidth: 132,
              padding: "10px 18px",
              borderRadius: 10,
              border: "none",
              background: danger ? "#c5221f" : "#a32030",
              backgroundColor: danger ? "#c5221f" : "#a32030",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              cursor: busy ? "wait" : "pointer",
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? "Processing…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SkeletonMetricGrid({ cards = 4 }: { cards?: number }) {
  return (
    <div className="metrics" style={{ marginBottom: 24 }}>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="skeleton-card" style={{ minHeight: 112, padding: 18 }}>
          <div className="skeleton-shimmer" style={{ width: "45%", height: 12, marginBottom: 10 }} />
          <div className="skeleton-shimmer" style={{ width: "60%", height: 28, marginBottom: 8 }} />
          <div className="skeleton-shimmer" style={{ width: "35%", height: 12 }} />
        </div>
      ))}
    </div>
  );
}

export function getRoleDashboardPath(role?: string | null): string {
  const upper = String(role || "VISITOR").toUpperCase();
  if (upper === "ADMIN" || upper === "SUPER_ADMIN") return "/dashboard/admin";
  if (upper === "EXHIBITOR") return "/dashboard/exhibitor";
  if (upper === "VISITOR") return "/dashboard/visitor";
  return `/dashboard/role/${upper.toLowerCase()}`;
}

export function formatRoleLabel(role?: string | null): string {
  const map: Record<string, string> = {
    ADMIN: "Administrator",
    VISITOR: "Visitor",
    EXHIBITOR: "Exhibitor",
    SPEAKER: "Speaker",
    FOUNDER: "Founder / Pitcher",
    INVESTOR: "Investor",
    PARTNER: "Partner",
    SPONSOR: "Sponsor",
    VOLUNTEER: "Volunteer",
    B2B_PARTICIPANT: "B2B Delegate",
    YOUTH: "Youth Innovator",
    COMMUNITY_REP: "Community Rep",
    MEDIA: "Media / Press",
  };
  const upper = String(role || "VISITOR").toUpperCase();
  return map[upper] || upper.replace(/_/g, " ");
}

export function RoleApplicationsHub({
  notify,
  onRolesChanged,
}: {
  notify: (msg: string, type?: string) => void;
  onRolesChanged?: (user: any) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<any>(null);
  const [orgInput, setOrgInput] = useState("");
  const [cityInput, setCityInput] = useState("Port-au-Prince");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadRolesData = async (force = false) => {
    try {
      const res = await ApiService.getMyRoles(force);
      setData(res);
    } catch (err: any) {
      notify(err.message || "Could not load your role profile.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRolesData(false);
    const onSync = () => loadRolesData(true);
    window.addEventListener("hbs:admin-data-mutated", onSync);
    window.addEventListener("focus", onSync);
    return () => {
      window.removeEventListener("hbs:admin-data-mutated", onSync);
      window.removeEventListener("focus", onSync);
    };
  }, []);

  if (loading && !data) {
    return <SkeletonMetricGrid cards={4} />;
  }

  const assignedRoles: string[] = data?.roles || ["VISITOR"];
  const applications: any[] = data?.applications || [];
  const catalog: any[] = data?.catalog || [];

  const handleOpenApply = (roleMeta: any) => {
    setSelectedRole(roleMeta);
    setOrgInput("");
    setCityInput("Port-au-Prince");
    setFieldValues({});
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setSubmitting(true);
    try {
      await ApiService.applyForRole({
        requestedRole: selectedRole.code,
        organization: orgInput || fieldValues.organization || undefined,
        city: cityInput || fieldValues.city || undefined,
        applicationData: fieldValues,
      });
      notify(`Application for ${selectedRole.label} submitted!`);
      setSelectedRole(null);
      await loadRolesData(true);
    } catch (err: any) {
      notify(err.message || "Failed to submit role application.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (id: string) => {
    try {
      await ApiService.withdrawRoleApplication(id);
      notify("Role application withdrawn.");
      await loadRolesData(true);
    } catch (err: any) {
      notify(err.message || "Failed to withdraw application.", "error");
    }
  };

  const handleSwitch = async (roleCode: string) => {
    try {
      const res = await ApiService.switchActiveRole(roleCode);
      if (res?.token) localStorage.setItem("hbs-token", res.token);
      if (res?.user) {
        localStorage.setItem("hbs-user", JSON.stringify(res.user));
        onRolesChanged?.(res.user);
      }
      notify(`Switched workspace to ${formatRoleLabel(roleCode)}.`);
    } catch (err: any) {
      notify(err.message || "Could not switch role.", "error");
    }
  };

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {/* Assigned Roles & Workspace Switcher */}
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 18, color: "var(--midnight)" }}>
          Your Approved HBS Roles & Workspaces
        </h3>
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "#666" }}>
          One HBS account supports multiple approved roles. Switch workspaces anytime without logging out.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {assignedRoles.map((r) => {
            const isActive = (data?.activeRole || "").toUpperCase() === r.toUpperCase();
            return (
              <div
                key={r}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 14px",
                  borderRadius: 10,
                  border: isActive ? "1.5px solid var(--crimson)" : "1px solid #e7ded2",
                  background: isActive ? "#faf8f5" : "#fff",
                }}
              >
                <CheckCircle2 size={15} style={{ color: isActive ? "var(--crimson)" : "#137333" }} />
                <b style={{ fontSize: 13, color: "var(--midnight)" }}>{formatRoleLabel(r)}</b>
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => handleSwitch(r)}
                    style={{
                      background: "var(--navy)",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      padding: "4px 10px",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Switch
                  </button>
                )}
                {isActive && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)" }}>ACTIVE</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Application Status History */}
      {applications.length > 0 && (
        <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 18, color: "var(--midnight)" }}>
            Submitted Role Applications ({applications.length})
          </h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Role Requested</th>
                  <th style={{ padding: "10px 12px" }}>Organization / City</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Reviewer Notes</th>
                  <th style={{ padding: "10px 12px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => {
                  const st = String(app.status || "pending").toLowerCase();
                  return (
                    <tr key={app.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                      <td style={{ padding: 12 }}>
                        <b>{formatRoleLabel(app.requestedRole)}</b>
                        <br />
                        <small style={{ color: "#777" }}>
                          {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : "Recent"}
                        </small>
                      </td>
                      <td style={{ padding: 12 }}>
                        {app.organization || "Individual"}
                        <br />
                        <small style={{ color: "#666" }}>{app.city || "Haiti"}</small>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span
                          style={{
                            background:
                              st === "approved"
                                ? "#e6f4ea"
                                : st === "rejected"
                                  ? "#fce8e6"
                                  : st === "withdrawn"
                                    ? "#f1f3f4"
                                    : "#fef7e0",
                            color:
                              st === "approved"
                                ? "#137333"
                                : st === "rejected"
                                  ? "#c5221f"
                                  : st === "withdrawn"
                                    ? "#5f6368"
                                    : "#b06000",
                            padding: "4px 10px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            textTransform: "uppercase",
                          }}
                        >
                          {st.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td style={{ padding: 12, fontSize: 13, color: "#555" }}>
                        {app.reviewNotes || "—"}
                      </td>
                      <td style={{ padding: 12 }}>
                        {["pending", "under_review"].includes(st) ? (
                          <button
                            type="button"
                            onClick={() => handleWithdraw(app.id)}
                            style={{
                              background: "transparent",
                              border: "1px solid #ddd",
                              color: "#444",
                              borderRadius: 6,
                              padding: "4px 10px",
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            Withdraw
                          </button>
                        ) : st === "approved" ? (
                          <Link
                            to={getRoleDashboardPath(app.requestedRole)}
                            style={{ color: "var(--crimson)", fontWeight: 600, fontSize: 12 }}
                          >
                            Open workspace →
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Available Ecosystem Roles Catalog */}
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 18, color: "var(--midnight)" }}>
          Apply for Additional Ecosystem Roles
        </h3>
        <p style={{ margin: "0 0 18px", fontSize: 13, color: "#666" }}>
          Expand your participation as a Speaker, Founder, Investor, Exhibitor, Partner, Sponsor, Volunteer, B2B Delegate, Youth Innovator, Community Representative, or Accredited Media.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
          {catalog.map((roleMeta) => {
            const alreadyHeld = assignedRoles.includes(roleMeta.code);
            const activeApp = applications.find(
              (a) =>
                a.requestedRole === roleMeta.code &&
                ["pending", "under_review"].includes(String(a.status).toLowerCase()),
            );

            return (
              <div
                key={roleMeta.code}
                style={{
                  border: "1px solid #eae5db",
                  borderRadius: 12,
                  padding: 16,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  background: alreadyHeld ? "#faf8f5" : "#fff",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <b style={{ fontSize: 15, color: "var(--midnight)" }}>{roleMeta.label}</b>
                    {alreadyHeld ? (
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#137333", background: "#e6f4ea", padding: "2px 8px", borderRadius: 6 }}>
                        Approved
                      </span>
                    ) : activeApp ? (
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#b06000", background: "#fef7e0", padding: "2px 8px", borderRadius: 6 }}>
                        Pending
                      </span>
                    ) : null}
                  </div>
                  <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#666", lineHeight: 1.45 }}>
                    {roleMeta.description}
                  </p>
                </div>

                {alreadyHeld ? (
                  <Link
                    to={getRoleDashboardPath(roleMeta.code)}
                    className="button small outline"
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    Open {roleMeta.label} Hub <ArrowRight size={14} />
                  </Link>
                ) : activeApp ? (
                  <button
                    type="button"
                    disabled
                    className="button small outline"
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    Awaiting Admin Review
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button small"
                    onClick={() => handleOpenApply(roleMeta)}
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    Apply for {roleMeta.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Role Application Modal */}
      {selectedRole && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setSelectedRole(null)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 520,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: 28,
              boxShadow: "0 20px 50px rgba(0,0,0,0.22)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
              Role Upgrade Application
            </span>
            <h3 style={{ margin: "4px 0 8px", fontSize: 22, color: "var(--midnight)" }}>
              Apply for {selectedRole.label}
            </h3>
            <p style={{ fontSize: 13, color: "#666", margin: "0 0 18px" }}>{selectedRole.description}</p>

            <form onSubmit={handleSubmitApplication} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="form-grid-2">
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Organization / Venture</label>
                  <input
                    required
                    placeholder="Organization or Personal Brand"
                    value={orgInput}
                    onChange={(e) => setOrgInput(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Primary City</label>
                  <input
                    required
                    placeholder="Port-au-Prince / Cap-Haïtien"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              {(selectedRole.applicationFields || []).map((f: any) => (
                <div key={f.name}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea
                      required={f.required}
                      rows={3}
                      placeholder={f.placeholder || ""}
                      value={fieldValues[f.name] || ""}
                      onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  ) : f.type === "select" ? (
                    <select
                      required={f.required}
                      value={fieldValues[f.name] || f.options?.[0] || ""}
                      onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    >
                      {(f.options || []).map((opt: string) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type === "url" ? "url" : "text"}
                      required={f.required}
                      placeholder={f.placeholder || ""}
                      value={fieldValues[f.name] || ""}
                      onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  )}
                </div>
              ))}

              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="button outline small"
                  onClick={() => setSelectedRole(null)}
                  style={{ flex: 1, justifyContent: "center" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button small"
                  disabled={submitting}
                  style={{ flex: 2, justifyContent: "center" }}
                >
                  {submitting ? "Submitting…" : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function RoleWorkspacePanel({
  roleName,
  notify,
}: {
  roleName: string;
  notify: (msg: string, type?: string) => void;
}) {
  const upperRole = roleName.toUpperCase();
  const [myRolesData, setMyRolesData] = useState<any>(null);
  const [investorProjects, setInvestorProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await ApiService.getMyRoles(false);
        if (!mounted) return;
        setMyRolesData(res);
        const existingProf = (res?.profiles || []).find((p: any) => p.roleName === upperRole);
        if (existingProf) {
          setHeadline(existingProf.profileData?.headline || existingProf.profileData?.organization || "");
          setBio(existingProf.profileData?.bio || existingProf.profileData?.summary || "");
          setIsPublic(Boolean(existingProf.isPublic));
        }
        if (upperRole === "INVESTOR") {
          ApiService.getApprovedProjectsForInvestors()
            .then((projs) => mounted && Array.isArray(projs) && setInvestorProjects(projs))
            .catch(() => {});
        }
      } catch {
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [upperRole]);

  if (loading) {
    return <SkeletonMetricGrid cards={3} />;
  }

  const hasRole = (myRolesData?.roles || []).includes(upperRole);
  if (!hasRole) {
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 36, border: "1px solid #eae5db", textAlign: "center" }}>
        <ShieldCheck size={44} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
        <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>
          {formatRoleLabel(upperRole)} Access Required
        </h3>
        <p style={{ color: "#666", maxWidth: 460, margin: "0 auto 18px", fontSize: 14 }}>
          You do not currently hold an approved <b>{formatRoleLabel(upperRole)}</b> role. Submit an application from your Roles & Applications tab for Admin approval.
        </p>
        <Link to="/dashboard/visitor" className="button small">
          Go to Roles & Applications
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ApiService.updateRoleProfile(upperRole, {
        profileData: { headline, bio },
        isPublic,
      });
      notify(`${formatRoleLabel(upperRole)} workspace profile updated.`);
    } catch (err: any) {
      notify(err.message || "Could not update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
          Approved Role Workspace
        </span>
        <h3 style={{ margin: "4px 0 8px", fontSize: 20, color: "var(--midnight)" }}>
          {formatRoleLabel(upperRole)} Profile & Credentials
        </h3>
        <p style={{ margin: "0 0 18px", fontSize: 13, color: "#666" }}>
          Keep your public headline and role summary up to date for HBS directories and summit coordination.
        </p>

        <form onSubmit={handleSaveProfile} style={{ display: "grid", gap: 14, maxWidth: 640 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Organization / Headline
            </label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={`Your ${formatRoleLabel(upperRole)} title or entity`}
              style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Role Bio / Notes
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your participation goals, focus sector, or summit schedule notes..."
              style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
            />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Show in public HBS participant directory when approved
          </label>
          <button type="submit" className="button small" disabled={saving} style={{ width: "fit-content" }}>
            {saving ? "Saving…" : "Save Role Profile"}
          </button>
        </form>
      </div>

      {upperRole === "INVESTOR" && (
        <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 18, color: "var(--midnight)" }}>
            Vetted Startup Dealflow ({investorProjects.length})
          </h3>
          {investorProjects.length > 0 ? (
            <div style={{ display: "grid", gap: 12 }}>
              {investorProjects.map((p: any) => (
                <div key={p.id} style={{ border: "1px solid #eae5db", borderRadius: 10, padding: 14 }}>
                  <b>{p.projectName}</b> · <span style={{ color: "var(--crimson)" }}>{p.industry}</span>
                  <p style={{ margin: "4px 0", fontSize: 13, color: "#666" }}>{p.businessDescription}</p>
                  <small>Ask: <b>${Number(p.investmentRequestedUsd || 0).toLocaleString()}</b> · {p.city}</small>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: "#666", margin: 0 }}>
              Approved startups will appear here for accredited HBS investors.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminRoleGovernancePanel({
  mode,
  notify,
}: {
  mode: "applications" | "users" | "role-audit";
  notify: (msg: string, type?: string) => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [grantModalUser, setGrantModalUser] = useState<any>(null);
  const [grantRoleName, setGrantRoleName] = useState("SPEAKER");
  const [editApp, setEditApp] = useState<any>(null);
  const [editUser, setEditUser] = useState<any>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    detail?: string;
    danger?: boolean;
    confirmLabel?: string;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      if (mode === "applications") {
        const res = await ApiService.getAdminRoleApplications({ status: statusFilter });
        setItems(Array.isArray(res) ? res : []);
      } else if (mode === "users") {
        const res = await ApiService.getAdminUsers();
        setItems(Array.isArray(res) ? res : []);
      } else {
        const res = await ApiService.getAdminRoleAuditLogs();
        setItems(Array.isArray(res) ? res : []);
      }
    } catch (err: any) {
      notify(err.message || "Failed to load governance records.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [mode, statusFilter]);

  useEffect(() => {
    const onMutated = () => {
      load();
    };
    window.addEventListener("hbs:admin-data-mutated", onMutated);
    return () => window.removeEventListener("hbs:admin-data-mutated", onMutated);
  }, [mode, statusFilter]);

  const executeConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
      window.dispatchEvent(new CustomEvent("hbs:admin-data-mutated"));
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleDecision = (app: any, decision: "approved" | "rejected" | "under_review") => {
    setConfirmState({
      title: decision === "rejected" ? "Reject Role Application?" : "Confirm Role Status Change",
      message: `Set ${app.applicantName}'s request for ${formatRoleLabel(app.requestedRole)} to "${decision.replace(/_/g, " ")}"?`,
      detail: "This updates Supabase permanently and automatically synchronizes role access on the user's account.",
      danger: decision === "rejected",
      confirmLabel: decision === "approved" ? "Confirm Approve" : decision === "rejected" ? "Confirm Reject" : "Confirm Update",
      action: async () => {
        try {
          await ApiService.decideAdminRoleApplication(app.id, decision);
          notify(`Role application ${decision}.`);
          await load();
        } catch (err: any) {
          notify(err.message || "Action failed.", "error");
        }
      },
    });
  };

  const handleDeleteRoleApplication = (app: any) => {
    setConfirmState({
      title: "Delete Role Application Permanently?",
      message: `Delete ${app.applicantName}'s role application for ${formatRoleLabel(app.requestedRole)}?`,
      detail: "This permanently removes the application record from Supabase and revokes that role from the user's account if it was granted by this application.",
      danger: true,
      confirmLabel: "Delete Permanently",
      action: async () => {
        try {
          await ApiService.deleteAdminRoleApplication(app.id);
          notify("Role application deleted and account synced.");
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to delete role application.", "error");
        }
      },
    });
  };

  const handleSaveEditApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editApp) return;
    const snapshot = { ...editApp };
    setConfirmState({
      title: "Confirm Role Application Changes",
      message: `Save changes for ${snapshot.applicantName} (${formatRoleLabel(snapshot.requestedRole)})?`,
      detail: "Saving will permanently update the database and synchronize the linked user's roles, profile, and dashboard access.",
      confirmLabel: "Confirm & Save",
      action: async () => {
        try {
          await ApiService.updateAdminRoleApplication(snapshot.id, {
            requestedRole: snapshot.requestedRole,
            organization: snapshot.organization,
            city: snapshot.city,
            status: snapshot.status,
            reviewNotes: snapshot.reviewNotes,
          });
          notify("Role application updated and account synced.");
          setEditApp(null);
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to update role application.", "error");
        }
      },
    });
  };

  const handleRevoke = (userId: string, roleName: string, userEmail?: string) => {
    setConfirmState({
      title: "Revoke User Role?",
      message: `Revoke ${formatRoleLabel(roleName)} from ${userEmail || "this user"}?`,
      detail: "The user will lose access to this role's workspace immediately and their dashboard will stay synced.",
      danger: true,
      confirmLabel: "Confirm Revoke",
      action: async () => {
        try {
          await ApiService.revokeAdminUserRole(userId, roleName, "Revoked by Admin");
          notify(`Revoked ${formatRoleLabel(roleName)}.`);
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to revoke role.", "error");
        }
      },
    });
  };

  const handleToggleUserStatus = (u: any) => {
    const nextStatus = u.status === "suspended" ? "active" : "suspended";
    setConfirmState({
      title: nextStatus === "suspended" ? "Suspend User Account?" : "Activate User Account?",
      message: `${nextStatus === "suspended" ? "Suspend" : "Activate"} ${u.name} (${u.email})?`,
      detail: nextStatus === "suspended"
        ? "Suspended users are immediately blocked from signing in or accessing protected dashboards."
        : "Activated users regain full access to their approved workspaces.",
      danger: nextStatus === "suspended",
      confirmLabel: nextStatus === "suspended" ? "Confirm Suspend" : "Confirm Activate",
      action: async () => {
        try {
          await ApiService.updateAdminUserStatus(u.id, nextStatus);
          notify(`User account ${nextStatus}.`);
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to update account status.", "error");
        }
      },
    });
  };

  const handleSaveEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    const snapshot = { ...editUser };
    setConfirmState({
      title: "Confirm Account & Role Sync Changes",
      message: `Save account updates for ${snapshot.name} (${snapshot.email})?`,
      detail: "Updates name, email, phone, status, and assigned roles directly in Supabase and syncs the user's live session & dashboards.",
      confirmLabel: "Confirm & Save",
      action: async () => {
        try {
          await ApiService.updateAdminUser(snapshot.id, {
            name: snapshot.name,
            email: snapshot.email,
            phone: snapshot.phone,
            status: snapshot.status,
            role: snapshot.role,
            roles: snapshot.roles,
          });
          notify("Participant account updated and synced.");
          setEditUser(null);
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to update user account.", "error");
        }
      },
    });
  };

  const handleDeleteUser = (u: any) => {
    setConfirmState({
      title: "Delete User Account Permanently?",
      message: `Permanently delete ${u.name} (${u.email}) from HBS?`,
      detail: "This removes their user account, sessions, roles, organizations, and access tokens permanently from Supabase. This cannot be undone.",
      danger: true,
      confirmLabel: "Delete Account",
      action: async () => {
        try {
          await ApiService.deleteAdminUser(u.id);
          notify("Participant account deleted permanently.");
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to delete user account.", "error");
        }
      },
    });
  };

  const handleGrantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantModalUser) return;
    const target = grantModalUser;
    const roleToGrant = grantRoleName;
    setConfirmState({
      title: "Confirm Role Grant",
      message: `Grant ${formatRoleLabel(roleToGrant)} to ${target.name} (${target.email})?`,
      detail: "The user will receive immediate access to this role workspace across their dashboard.",
      confirmLabel: "Confirm Grant",
      action: async () => {
        try {
          await ApiService.grantAdminUserRole(target.id, roleToGrant);
          notify(`Granted ${formatRoleLabel(roleToGrant)} to ${target.email}.`);
          setGrantModalUser(null);
          await load();
        } catch (err: any) {
          notify(err.message || "Failed to grant role.", "error");
        }
      },
    });
  };

  const filteredItems = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return JSON.stringify(item).toLowerCase().includes(q);
  });

  if (loading && items.length === 0) {
    return <SkeletonMetricGrid cards={4} />;
  }

  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>
            {mode === "applications"
              ? "Multi-Role Applications Review"
              : mode === "users"
                ? "Platform Accounts & Assigned Roles"
                : "Role Governance Audit Trail"}
          </h3>
          <small style={{ color: "#666" }}>
            {mode === "users"
              ? "Single designated Admin invariant enforced on pitersondugue@gmail.com"
              : `${filteredItems.length} record(s)`}
          </small>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter records..."
            style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid #d5ccc0", fontSize: 13 }}
          />
          {mode === "applications" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: "7px 10px", borderRadius: 8, border: "1px solid #d5ccc0", fontSize: 13 }}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          )}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 20px" }}>
          <Users size={40} style={{ color: "#888", margin: "0 auto 10px" }} />
          <h4 style={{ margin: "0 0 4px", color: "var(--midnight)" }}>No records found</h4>
          <p style={{ margin: 0, fontSize: 13, color: "#666" }}>Matching entries will appear here live from Supabase.</p>
        </div>
      ) : mode === "applications" ? (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 660, borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                <th style={{ padding: "10px 12px" }}>Applicant</th>
                <th style={{ padding: "10px 12px" }}>Requested Role</th>
                <th style={{ padding: "10px 12px" }}>Organization / City</th>
                <th style={{ padding: "10px 12px" }}>Status</th>
                <th style={{ padding: "10px 12px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((app: any) => (
                <tr key={app.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                  <td style={{ padding: 12 }}>
                    <b>{app.applicantName}</b>
                    <br />
                    <small style={{ color: "#777" }}>{app.applicantEmail}</small>
                  </td>
                  <td style={{ padding: 12 }}>
                    <span style={{ fontWeight: 700, color: "var(--crimson)" }}>
                      {formatRoleLabel(app.requestedRole)}
                    </span>
                  </td>
                  <td style={{ padding: 12 }}>
                    {app.organization || "—"}
                    <br />
                    <small style={{ color: "#666" }}>{app.city || "Haiti"}</small>
                  </td>
                  <td style={{ padding: 12 }}>
                    <span
                      style={{
                        background: app.status === "approved" ? "#e6f4ea" : app.status === "rejected" ? "#fce8e6" : "#fef7e0",
                        color: app.status === "approved" ? "#137333" : app.status === "rejected" ? "#c5221f" : "#b06000",
                        padding: "3px 8px",
                        borderRadius: 4,
                        fontSize: 12,
                        fontWeight: 600,
                        textTransform: "uppercase",
                      }}
                    >
                      {app.status}
                    </span>
                  </td>
                  <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    {app.status !== "approved" && (
                      <button
                        type="button"
                        onClick={() => handleDecision(app, "approved")}
                        style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 9px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                      >
                        Approve
                      </button>
                    )}
                    {app.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => handleDecision(app, "under_review")}
                        style={{ background: "#1a73e8", color: "#fff", border: "none", padding: "4px 9px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                      >
                        Review
                      </button>
                    )}
                    {app.status !== "rejected" && (
                      <button
                        type="button"
                        onClick={() => handleDecision(app, "rejected")}
                        style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                      >
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditApp({ ...app })}
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRoleApplication(app)}
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : mode === "users" ? (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                <th style={{ padding: "10px 12px" }}>User</th>
                <th style={{ padding: "10px 12px" }}>Assigned Roles</th>
                <th style={{ padding: "10px 12px" }}>Account Status</th>
                <th style={{ padding: "10px 12px" }}>Governance Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((u: any) => {
                const isSingleAdmin = String(u.email || "").toLowerCase() === "pitersondugue@gmail.com";
                return (
                  <tr key={u.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12 }}>
                      <b>{u.name}</b> {isSingleAdmin && <span style={{ fontSize: 11, color: "var(--crimson)", fontWeight: 700 }}>(Single Admin)</span>}
                      <br />
                      <small style={{ color: "#777" }}>{u.email}</small>
                    </td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {(u.roles || [u.role]).map((r: string) => (
                          <span
                            key={r}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#faf8f5",
                              border: "1px solid #e7ded2",
                              padding: "2px 8px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 600,
                            }}
                          >
                            {formatRoleLabel(r)}
                            {r !== "ADMIN" && r !== "VISITOR" && (
                              <button
                                type="button"
                                onClick={() => handleRevoke(u.id, r, u.email)}
                                title={`Revoke ${r}`}
                                style={{ background: "none", border: "none", color: "#c5221f", cursor: "pointer", padding: 0, fontWeight: 700 }}
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: 12 }}>
                      <span
                        style={{
                          background: u.status === "suspended" ? "#fce8e6" : "#e6f4ea",
                          color: u.status === "suspended" ? "#c5221f" : "#137333",
                          padding: "3px 8px",
                          borderRadius: 4,
                          fontSize: 12,
                          fontWeight: 600,
                          textTransform: "uppercase",
                        }}
                      >
                        {u.status || "active"}
                      </span>
                    </td>
                    <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          setEditUser({
                            ...u,
                            roles: Array.isArray(u.roles) ? [...u.roles] : [u.role || "VISITOR"],
                          })
                        }
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      {!isSingleAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => setGrantModalUser(u)}
                            style={{ background: "#183f68", color: "#fff", border: "none", padding: "4px 9px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            + Grant Role
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            style={{
                              background: "transparent",
                              border: "1px solid #ddd",
                              color: u.status === "suspended" ? "#137333" : "#c5221f",
                              padding: "4px 9px",
                              borderRadius: 6,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            {u.status === "suspended" ? "Activate" : "Suspend"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 640, borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                <th style={{ padding: "10px 12px" }}>Timestamp</th>
                <th style={{ padding: "10px 12px" }}>Action</th>
                <th style={{ padding: "10px 12px" }}>Role</th>
                <th style={{ padding: "10px 12px" }}>Target User ID</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((log: any) => (
                <tr key={log.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                  <td style={{ padding: 12, fontSize: 12, color: "#666" }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : "Recent"}
                  </td>
                  <td style={{ padding: 12 }}>
                    <code style={{ background: "#f0ede6", padding: "2px 6px", borderRadius: 4, fontSize: 12, fontWeight: 700 }}>
                      {log.action}
                    </code>
                  </td>
                  <td style={{ padding: 12 }}><b>{log.roleName}</b></td>
                  <td style={{ padding: 12, fontSize: 12, color: "#555" }}>{log.targetUserId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {grantModalUser && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
          onClick={() => setGrantModalUser(null)}
        >
          <div style={{ background: "#fff", borderRadius: 14, padding: 24, maxWidth: 400, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <h4 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>Grant Role to {grantModalUser.name}</h4>
            <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#666" }}>Select a platform role (Administrator cannot be granted to a second user).</p>
            <form onSubmit={handleGrantSubmit} style={{ display: "grid", gap: 12 }}>
              <select
                value={grantRoleName}
                onChange={(e) => setGrantRoleName(e.target.value)}
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
              >
                {["EXHIBITOR", "SPEAKER", "FOUNDER", "INVESTOR", "PARTNER", "SPONSOR", "VOLUNTEER", "B2B_PARTICIPANT", "YOUTH", "COMMUNITY_REP", "MEDIA"].map((r) => (
                  <option key={r} value={r}>{formatRoleLabel(r)}</option>
                ))}
              </select>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="button small outline" onClick={() => setGrantModalUser(null)} style={{ flex: 1, justifyContent: "center" }}>Cancel</button>
                <button type="submit" className="button small" style={{ flex: 1, justifyContent: "center" }}>Grant Role</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editApp && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", zIndex: 1050, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
          onClick={() => setEditApp(null)}
        >
          <div style={{ background: "#fff", borderRadius: 16, padding: 26, maxWidth: 480, width: "100%", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h4 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>Edit Role Application</h4>
              <button type="button" onClick={() => setEditApp(null)} style={{ background: "#f5f5f5", border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEditApp} style={{ display: "grid", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Requested Role</label>
                <select
                  value={editApp.requestedRole}
                  onChange={(e) => setEditApp({ ...editApp, requestedRole: e.target.value })}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
                >
                  {ASSIGNABLE_ROLE_CODES.filter((r) => r !== "VISITOR").map((r) => (
                    <option key={r} value={r}>{formatRoleLabel(r)}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Organization</label>
                  <input
                    value={editApp.organization || ""}
                    onChange={(e) => setEditApp({ ...editApp, organization: e.target.value })}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>City</label>
                  <input
                    value={editApp.city || ""}
                    onChange={(e) => setEditApp({ ...editApp, city: e.target.value })}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label>
                <select
                  value={String(editApp.status || "pending").toLowerCase()}
                  onChange={(e) => setEditApp({ ...editApp, status: e.target.value })}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
                >
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Reviewer Notes</label>
                <textarea
                  rows={2}
                  value={editApp.reviewNotes || ""}
                  onChange={(e) => setEditApp({ ...editApp, reviewNotes: e.target.value })}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button type="button" className="button small outline" onClick={() => setEditApp(null)} style={{ flex: 1, justifyContent: "center" }}>Cancel</button>
                <button type="submit" className="button small" style={{ flex: 1, justifyContent: "center" }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editUser && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", zIndex: 1050, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
          onClick={() => setEditUser(null)}
        >
          <div style={{ background: "#fff", borderRadius: 16, padding: 26, maxWidth: 520, width: "100%", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h4 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>Edit User & Assigned Roles</h4>
              <button type="button" onClick={() => setEditUser(null)} style={{ background: "#f5f5f5", border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEditUser} style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Full Name</label>
                  <input
                    required
                    value={editUser.name || ""}
                    onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email Address</label>
                  <input
                    type="email"
                    required
                    disabled={String(editUser.email || "").toLowerCase() === "pitersondugue@gmail.com"}
                    value={editUser.email || ""}
                    onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Phone</label>
                  <input
                    value={editUser.phone || ""}
                    onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Account Status</label>
                  <select
                    disabled={String(editUser.email || "").toLowerCase() === "pitersondugue@gmail.com"}
                    value={editUser.status || "active"}
                    onChange={(e) => setEditUser({ ...editUser, status: e.target.value })}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              {String(editUser.email || "").toLowerCase() !== "pitersondugue@gmail.com" && (
                <>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Assigned Roles</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, background: "#faf8f5", padding: 10, borderRadius: 10, border: "1px solid #eae5db" }}>
                      {ASSIGNABLE_ROLE_CODES.map((rCode) => {
                        const checked = (editUser.roles || []).includes(rCode);
                        const locked = rCode === "VISITOR";
                        return (
                          <label key={rCode} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: locked ? "default" : "pointer" }}>
                            <input
                              type="checkbox"
                              checked={checked || locked}
                              disabled={locked}
                              onChange={() => {
                                const curRoles: string[] = Array.isArray(editUser.roles) ? editUser.roles : ["VISITOR"];
                                const nextRoles = checked
                                  ? curRoles.filter((x) => x !== rCode)
                                  : Array.from(new Set([...curRoles, rCode]));
                                setEditUser({ ...editUser, roles: nextRoles });
                              }}
                            />
                            {formatRoleLabel(rCode)}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Primary Active Role</label>
                    <select
                      value={editUser.role || "VISITOR"}
                      onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}
                      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
                    >
                      {(editUser.roles || ["VISITOR"]).map((rCode: string) => (
                        <option key={rCode} value={rCode}>{formatRoleLabel(rCode)}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button type="button" className="button small outline" onClick={() => setEditUser(null)} style={{ flex: 1, justifyContent: "center" }}>Cancel</button>
                <button type="submit" className="button small" style={{ flex: 1, justifyContent: "center" }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        message={confirmState?.message || ""}
        detail={confirmState?.detail}
        danger={Boolean(confirmState?.danger)}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        busy={confirmBusy}
        onConfirm={executeConfirmed}
        onCancel={() => !confirmBusy && setConfirmState(null)}
      />
    </div>
  );
}
