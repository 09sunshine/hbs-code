import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Handshake, CheckCircle2, ArrowRight, Search, Globe, MapPin, Building2, ExternalLink } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";
import { ImageUploaderField, safeExternalUrl, usePublicDirectorySync } from "../components/ImageUploaderField";

const PARTNER_TYPE_LABELS: Record<string, string> = {
  corporate: "Corporate",
  government: "Government",
  chamber_of_commerce: "Chamber of Commerce",
  ngo: "NGO & Development",
  university: "University & Research",
  media: "Media Partner",
};

export function PartnersPage() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"directory" | "apply">(() =>
    location.pathname.includes("/apply") ? "apply" : "directory",
  );
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [logoError, setLogoError] = useState("");

  const [partners, setPartners] = useState<any[]>([]);
  const [partnersLoading, setPartnersLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [formData, setFormData] = useState({
    organizationName: "",
    organizationType: "corporate",
    websiteUrl: "",
    logoUrl: "",
    contactName: "",
    email: "",
    phone: "",
    city: "Port-au-Prince",
    description: "",
    partnershipObjectives: "",
    proposedContribution: "",
    preferredCities: ["Port-au-Prince", "Cap-Haïtien"],
    documentsUrl: "",
  });

  useEffect(() => {
    setActiveTab(location.pathname.includes("/apply") ? "apply" : "directory");
  }, [location.pathname]);

  const loadPartners = useCallback(async (forceRefresh = false) => {
    try {
      const res: any = await ApiService.getApprovedPartners(forceRefresh);
      if (Array.isArray(res)) {
        setPartners(res);
      }
    } catch {
    } finally {
      setPartnersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPartners(true);
  }, [loadPartners]);

  usePublicDirectorySync(() => loadPartners(true));

  const filteredPartners = partners.filter((p) => {
    const pType = String(p.organizationType || "corporate").toLowerCase();
    if (typeFilter !== "all" && pType !== typeFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [p.organizationName, p.organizationType, p.city, p.description, p.partnershipObjectives]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setLogoError("");

    if (!formData.logoUrl) {
      const msg = translate("Please upload your organization's logo before submitting.", getCurrentLanguage());
      setLogoError(msg);
      setFormError(msg);
      return;
    }

    setLoading(true);
    try {
      await ApiService.applyPartner(formData);
      setSubmitted(true);
      setFormData({
        organizationName: "",
        organizationType: "corporate",
        websiteUrl: "",
        logoUrl: "",
        contactName: "",
        email: "",
        phone: "",
        city: "Port-au-Prince",
        description: "",
        partnershipObjectives: "",
        proposedContribution: "",
        preferredCities: ["Port-au-Prince", "Cap-Haïtien"],
        documentsUrl: "",
      });
    } catch (err: any) {
      setFormError(translate(err.message || "Failed to submit partnership application.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          INSTITUTIONAL & STRATEGIC COLLABORATION
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Partner with the Haitian Business Summit.
        </h1>
        <p style={{ maxWidth: 700, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS collaborates with national chambers of commerce, government ministries, bilateral development agencies, commercial banks, diaspora networks, and media outlets to scale commerce across Haiti.
        </p>

        {/* Tab Switcher */}
        <div style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "center", gap: 4, background: "#f0ede6", padding: 4, borderRadius: 24, marginTop: 28 }}>
          <button
            type="button"
            onClick={() => setActiveTab("directory")}
            style={{
              padding: "9px 24px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              border: "none",
              background: activeTab === "directory" ? "#fff" : "transparent",
              color: activeTab === "directory" ? "var(--midnight)" : "#666",
              cursor: "pointer",
              boxShadow: activeTab === "directory" ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
            }}
          >
            Official Partners
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("apply");
              setFormError("");
            }}
            style={{
              padding: "9px 24px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              border: "none",
              background: activeTab === "apply" ? "var(--crimson)" : "transparent",
              color: activeTab === "apply" ? "#fff" : "#666",
              cursor: "pointer",
            }}
          >
            Become a Partner
          </button>
        </div>
      </div>

      {activeTab === "directory" ? (
        <div>
          {/* Filter & Search Bar */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
            <div className="search" style={{ flex: "1 1 260px", maxWidth: 420, background: "#fff", borderRadius: 10 }}>
              <Search size={17} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search official partners by organization or city..."
                aria-label="Search partners"
              />
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {[
                ["all", "All Partners"],
                ["corporate", "Corporate"],
                ["chamber_of_commerce", "Chambers"],
                ["government", "Government"],
                ["ngo", "NGO"],
                ["university", "Academic"],
                ["media", "Media"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTypeFilter(val)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 18,
                    fontSize: 12,
                    fontWeight: 600,
                    border: "1px solid",
                    borderColor: typeFilter === val ? "var(--crimson)" : "#ddd",
                    background: typeFilter === val ? "var(--crimson)" : "#fff",
                    color: typeFilter === val ? "#fff" : "#555",
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {partnersLoading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 24 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-card" style={{ minHeight: 260 }} />
              ))}
            </div>
          ) : filteredPartners.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
              {filteredPartners.map((partner: any, idx: number) => {
                const safeSite = safeExternalUrl(partner.websiteUrl);
                const typeLabel = PARTNER_TYPE_LABELS[String(partner.organizationType || "").toLowerCase()] || partner.organizationType || "Official Partner";
                return (
                  <div
                    key={partner.id || idx}
                    style={{
                      background: "#fff",
                      border: "1px solid #eae5db",
                      borderRadius: 16,
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: "0 4px 16px rgba(10,17,40,0.03)",
                    }}
                  >
                    <div
                      style={{
                        height: 150,
                        background: "#faf8f5",
                        borderBottom: "1px solid #f0ede6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 20,
                      }}
                    >
                      {partner.logoUrl ? (
                        <img
                          src={partner.logoUrl}
                          alt={partner.organizationName}
                          loading="lazy"
                          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 68,
                            height: 68,
                            borderRadius: 14,
                            background: "var(--midnight)",
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 24,
                            fontWeight: 800,
                          }}
                        >
                          {String(partner.organizationName || "P").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                            {typeLabel}
                          </span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, color: "#666" }}>
                            <MapPin size={12} /> {partner.city || "Haiti"}
                          </span>
                        </div>
                        <h3 style={{ fontSize: 19, margin: "0 0 8px", color: "var(--midnight)" }}>
                          {partner.organizationName}
                        </h3>
                        <p style={{ fontSize: 13.5, color: "#555", lineHeight: 1.55, margin: "0 0 10px" }}>
                          {partner.description}
                        </p>
                        {partner.partnershipObjectives && (
                          <div style={{ background: "#faf8f5", borderRadius: 8, padding: 10, fontSize: 12.5, color: "#444", lineHeight: 1.45 }}>
                            <b style={{ color: "var(--midnight)", display: "block", marginBottom: 2 }}>Collaboration Focus</b>
                            {partner.partnershipObjectives}
                          </div>
                        )}
                      </div>

                      {safeSite && (
                        <a
                          href={safeSite}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--crimson)",
                            textDecoration: "none",
                            marginTop: 4,
                          }}
                        >
                          <Globe size={14} /> Visit Website <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "64px 24px", background: "#fff", borderRadius: 16, border: "1px solid #eae5db", marginBottom: 32 }}>
              <Building2 size={44} style={{ color: "var(--crimson)", margin: "0 auto 14px", opacity: 0.85 }} />
              <h3 style={{ fontSize: 20, margin: "0 0 8px", color: "var(--midnight)" }}>
                {partners.length === 0 ? "Official Partners Will Be Published Soon" : "No partners match your filter"}
              </h3>
              <p style={{ color: "#666", maxWidth: 480, margin: "0 auto 22px", fontSize: 14, lineHeight: 1.6 }}>
                {partners.length === 0
                  ? "Approved institutional and strategic partners curated by the HBS team appear here automatically with their organization logos."
                  : "Try clearing your search query or choosing all partner types."}
              </p>
              {partners.length === 0 ? (
                <button type="button" className="button small" onClick={() => setActiveTab("apply")}>
                  Apply to Partner <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="button small outline"
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("all");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}

          {/* Bottom Partnership CTA */}
          <div style={{ marginTop: 40, background: "#0a1128", borderRadius: 16, padding: "28px 32px", color: "#fff", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#d4af37", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                OFFICIAL RECOGNITION
              </span>
              <h3 style={{ fontSize: 22, margin: "6px 0 6px", color: "#fff" }}>
                Join Haiti's National Business Ecosystem
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: "#c5d1ea" }}>
                Submit your organization logo and partnership proposal to collaborate across all HBS summits.
              </p>
            </div>
            <button type="button" className="button" onClick={() => setActiveTab("apply")}>
              Become a Partner <ArrowRight size={15} />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="form-grid-2" style={{ gap: 32, marginBottom: 40 }}>
            <div style={{ background: "#faf8f5", borderRadius: 16, padding: 32, border: "1px solid #eae5db" }}>
              <h3 style={{ fontSize: 20, margin: "0 0 16px", color: "var(--midnight)" }}>Partnership Pillars</h3>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 14 }}>
                <li style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--crimson)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 13, fontWeight: 700 }}>1</div>
                  <div>
                    <b style={{ color: "var(--midnight)", display: "block" }}>Economic Development & Export Promotion</b>
                    <span style={{ fontSize: 13, color: "#666" }}>Promote regional supply chains and connect Haitian producers with institutional buyers.</span>
                  </div>
                </li>
                <li style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--crimson)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 13, fontWeight: 700 }}>2</div>
                  <div>
                    <b style={{ color: "var(--midnight)", display: "block" }}>Knowledge Transfer & Technical Training</b>
                    <span style={{ fontSize: 13, color: "#666" }}>Host specialized masterclasses on customs, taxation, packaging standards, and digital finance.</span>
                  </div>
                </li>
                <li style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--crimson)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 13, fontWeight: 700 }}>3</div>
                  <div>
                    <b style={{ color: "var(--midnight)", display: "block" }}>Diaspora Bridge & Investment Dealflow</b>
                    <span style={{ fontSize: 13, color: "#666" }}>Facilitate direct capital placement into audited Haitian businesses through secure deal rooms.</span>
                  </div>
                </li>
              </ul>
            </div>

            <div style={{ background: "#0a1128", borderRadius: 16, padding: 32, color: "#fff", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#d4af37", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  OFFICIAL RECOGNITION
                </span>
                <h3 style={{ fontSize: 24, margin: "8px 0 12px", color: "#fff" }}>
                  National Platform Visibility
                </h3>
                <p style={{ fontSize: 14, color: "#c5d1ea", lineHeight: 1.6 }}>
                  Approved partners are prominently featured with their organization logos on the dedicated HBS Partners page, roadshow brochures, and press announcements.
                </p>
              </div>
              <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 12, padding: 16, fontSize: 13 }}>
                <b>Partnership Team Direct Inquiries:</b>
                <div style={{ marginTop: 4, color: "#d4af37" }}>partnerships@haitianbusinesssummit.com</div>
              </div>
            </div>
          </div>

          {submitted ? (
            <div style={{ maxWidth: 560, margin: "40px auto", textAlign: "center", background: "#fff", padding: 40, borderRadius: 16, border: "1px solid #eae5db" }}>
              <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
              <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>Partnership Proposal Received</h2>
              <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
                Thank you for partnering with HBS. Once approved by our administration team, your organization logo and partnership profile will be published automatically on our Official Partners directory.
              </p>
              <button className="button" onClick={() => setSubmitted(false)}>
                Submit Another Proposal
              </button>
            </div>
          ) : (
            <div style={{ maxWidth: 760, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "36px 32px", border: "1px solid #eae5db" }}>
              <h2 style={{ fontSize: 22, margin: "0 0 16px", color: "var(--midnight)", borderBottom: "1px solid #f0ede6", paddingBottom: 14 }}>
                Become an Official Partner
              </h2>

              {formError && (
                <div style={{ background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <ImageUploaderField
                  label="Organization Logo"
                  hint="Upload your official organization logo (PNG, JPG, JPEG, WebP, max 2MB). Displayed automatically once your partnership is approved."
                  value={formData.logoUrl}
                  onChange={(url) => {
                    setFormData({ ...formData, logoUrl: url });
                    if (url) setLogoError("");
                  }}
                  purpose="partner-logo"
                  required
                  shape="logo"
                  errorMessage={logoError}
                />

                <div className="form-grid-2">
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Organization Name</label>
                    <input
                      required
                      placeholder="e.g. Chamber of Commerce of the North"
                      value={formData.organizationName}
                      onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Organization Type</label>
                    <select
                      value={formData.organizationType}
                      onChange={(e) => setFormData({ ...formData, organizationType: e.target.value })}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    >
                      <option value="corporate">Corporate / Private Enterprise</option>
                      <option value="government">Government / Public Agency</option>
                      <option value="chamber_of_commerce">Chamber of Commerce / Industry Association</option>
                      <option value="ngo">NGO / International Development</option>
                      <option value="university">University / Academic Institution</option>
                      <option value="media">Media / Press Syndicate</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Contact Person Name</label>
                    <input
                      required
                      placeholder="Full name"
                      value={formData.contactName}
                      onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Official Email</label>
                    <input
                      type="email"
                      required
                      placeholder="contact@organization.ht"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Phone Number</label>
                    <input
                      required
                      placeholder="+509 XXXX XXXX"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Headquarters City</label>
                    <input
                      required
                      placeholder="Port-au-Prince / Cap-Haïtien / etc."
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Organization Website URL</label>
                  <input
                    type="url"
                    placeholder="https://www.organization.ht"
                    value={formData.websiteUrl}
                    onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Organization Description</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Brief background on your mandate, operations, and network..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Partnership Objectives</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="What do you seek to accomplish in partnership with HBS?"
                    value={formData.partnershipObjectives}
                    onChange={(e) => setFormData({ ...formData, partnershipObjectives: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Proposed Contribution / Value Exchange</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="e.g. Co-hosting regional tracks, providing technical facilities, granting micro-loans, media coverage..."
                    value={formData.proposedContribution}
                    onChange={(e) => setFormData({ ...formData, proposedContribution: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>

                <button
                  type="submit"
                  className="button"
                  disabled={loading}
                  style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
                >
                  {loading ? "Submitting Proposal…" : "Submit Partnership Proposal"} {!loading && <ArrowRight size={16} />}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
