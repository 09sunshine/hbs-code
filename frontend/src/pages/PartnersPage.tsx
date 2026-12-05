import React, { useState } from "react";
import { Handshake, CheckCircle2, ArrowRight, Building, Globe, Mail, Phone } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";

export function PartnersPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    organizationName: "",
    organizationType: "corporate",
    websiteUrl: "",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await ApiService.applyPartner(formData);
      setSubmitted(true);
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit partnership application.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          INSTITUTIONAL & STRATEGIC COLLABORATION
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Partner with the Haitian Business Summit.
        </h1>
        <p style={{ maxWidth: 700, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS collaborates with national chambers of commerce, government ministries, bilateral development agencies, commercial banks, diaspora networks, and media outlets to scale commerce across Haiti.
        </p>
      </div>

      <div className="form-grid-2" style={{ gap: 32, marginBottom: 48 }}>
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
              Approved partners are prominently featured in national press releases, government delegations, official roadshow brochures, and on the public HBS portal.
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
            Thank you for partnering with HBS. An executive director from our National Partnerships Bureau will review your proposal and schedule a formal alignment meeting.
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
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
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
    </div>
  );
}
