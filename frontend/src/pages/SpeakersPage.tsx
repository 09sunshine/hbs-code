import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Mic, CheckCircle2, ArrowRight, Search, MapPin, ExternalLink } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";
import { ImageUploaderField, safeExternalUrl, usePublicDirectorySync } from "../components/ImageUploaderField";

export function SpeakersPage() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"directory" | "apply">(() =>
    location.pathname.includes("/apply") ? "apply" : "directory",
  );
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [photoError, setPhotoError] = useState("");

  const [speakers, setSpeakers] = useState<any[]>([]);
  const [speakersLoading, setSpeakersLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    country: "Haiti",
    city: "Cap-Haïtien",
    organization: "",
    position: "",
    biography: "",
    expertise: "",
    proposedTopic: "",
    presentationSummary: "",
    speakingFormat: "keynote",
    preferredCities: ["Cap-Haïtien", "Port-au-Prince"],
    photoUrl: "",
    cvPortfolioUrl: "",
    linkedinUrl: "",
    availability: "Available for both summit days",
  });

  useEffect(() => {
    setActiveTab(location.pathname.includes("/apply") ? "apply" : "directory");
  }, [location.pathname]);

  const loadSpeakers = useCallback(async (forceRefresh = false) => {
    try {
      const res: any = await ApiService.getApprovedSpeakers(forceRefresh);
      if (Array.isArray(res)) {
        setSpeakers(res);
      }
    } catch {
    } finally {
      setSpeakersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSpeakers(true);
  }, [loadSpeakers]);

  usePublicDirectorySync(() => loadSpeakers(true));

  const filteredSpeakers = speakers.filter((spk) => {
    const matchesFormat =
      formatFilter === "all" ||
      String(spk.speakingFormat || spk.format || "").toLowerCase() === formatFilter;
    if (!matchesFormat) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [spk.fullName, spk.name, spk.organization, spk.position, spk.biography, spk.proposedTopic, spk.topic, spk.city]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setPhotoError("");

    if (!formData.photoUrl) {
      const msg = translate("Please upload a mandatory professional headshot photo before submitting.", getCurrentLanguage());
      setPhotoError(msg);
      setFormError(msg);
      return;
    }

    setLoading(true);
    try {
      await ApiService.applySpeaker(formData);
      setSubmitted(true);
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        country: "Haiti",
        city: "Cap-Haïtien",
        organization: "",
        position: "",
        biography: "",
        expertise: "",
        proposedTopic: "",
        presentationSummary: "",
        speakingFormat: "keynote",
        preferredCities: ["Cap-Haïtien", "Port-au-Prince"],
        photoUrl: "",
        cvPortfolioUrl: "",
        linkedinUrl: "",
        availability: "Available for both summit days",
      });
    } catch (err: any) {
      setFormError(translate(err.message || "Failed to submit speaker application.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          VOICES OF LEADERSHIP
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Speakers & Thought Leaders.
        </h1>
        <p style={{ maxWidth: 680, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS brings together Haiti's accomplished entrepreneurs, economic analysts, institutional partners, and diaspora investors to spark high-value deals and forward-looking discussions.
        </p>

        {/* Tab Toggle */}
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
            Confirmed Speakers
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
            Become a Speaker
          </button>
        </div>
      </div>

      {activeTab === "directory" ? (
        <>
          {/* Working Search & Format Filter */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
            <div className="search" style={{ flex: "1 1 260px", maxWidth: 420, background: "#fff", borderRadius: 10 }}>
              <Search size={17} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search approved speakers, topics, or cities..."
                aria-label="Search speakers"
              />
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                ["all", "All Formats"],
                ["keynote", "Keynote"],
                ["panel", "Panel"],
                ["workshop", "Masterclass"],
                ["fireside", "Fireside"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFormatFilter(val)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 18,
                    fontSize: 12,
                    fontWeight: 600,
                    border: "1px solid",
                    borderColor: formatFilter === val ? "var(--crimson)" : "#ddd",
                    background: formatFilter === val ? "var(--crimson)" : "#fff",
                    color: formatFilter === val ? "#fff" : "#555",
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {speakersLoading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 24 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-card" style={{ minHeight: 340 }} />
              ))}
            </div>
          ) : filteredSpeakers.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 24 }}>
              {filteredSpeakers.map((spk, idx) => {
                const safeLinkedin = safeExternalUrl(spk.linkedinUrl);
                return (
                  <div
                    key={spk.id || idx}
                    style={{
                      background: "#fff",
                      border: "1px solid #eae5db",
                      borderRadius: 16,
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: "0 4px 15px rgba(0,0,0,0.03)",
                    }}
                  >
                    <div style={{ height: 260, background: "#f4f1eb", overflow: "hidden", position: "relative" }}>
                      <img
                        src={spk.photoUrl || spk.image || "/images/speaker.webp"}
                        alt={spk.fullName || spk.name}
                        loading="lazy"
                        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top" }}
                      />
                      <span
                        style={{
                          position: "absolute",
                          top: 12,
                          right: 12,
                          background: "rgba(10, 17, 40, 0.85)",
                          color: "#fff",
                          padding: "4px 10px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <MapPin size={11} /> {spk.city || "Haiti"}
                      </span>
                    </div>
                    <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          {spk.speakingFormat || spk.format || "Keynote"}
                        </span>
                        <h3 style={{ fontSize: 20, margin: "6px 0 3px", color: "var(--midnight)" }}>
                          {spk.fullName || spk.name}
                        </h3>
                        <div style={{ fontSize: 13.5, color: "#444", fontWeight: 600, marginBottom: 2 }}>
                          {spk.position}
                        </div>
                        <div style={{ fontSize: 13, color: "#777", marginBottom: 12 }}>
                          {spk.organization}
                        </div>
                        {spk.biography && (
                          <p style={{ fontSize: 13, color: "#555", lineHeight: 1.55, margin: "0 0 12px" }}>
                            {spk.biography}
                          </p>
                        )}
                      </div>

                      <div>
                        <div style={{ background: "#faf8f5", borderRadius: 10, padding: 12, fontSize: 12.5, color: "#444", lineHeight: 1.45, border: "1px solid #f0ede6" }}>
                          <b style={{ color: "var(--midnight)", display: "block", marginBottom: 3 }}>Presentation / Panel Topic:</b>
                          "{spk.proposedTopic || spk.topic}"
                        </div>
                        {safeLinkedin && (
                          <a
                            href={safeLinkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 600, color: "var(--crimson)", marginTop: 10, textDecoration: "none" }}
                          >
                            Speaker Profile <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "64px 24px", background: "#fff", borderRadius: 16, border: "1px solid #eae5db" }}>
              <Mic size={44} style={{ color: "var(--crimson)", margin: "0 auto 14px", opacity: 0.85 }} />
              <h3 style={{ fontSize: 20, margin: "0 0 8px", color: "var(--midnight)" }}>
                {speakers.length === 0 ? "Confirmed Speakers Will Be Published Soon" : "No speakers match your filter"}
              </h3>
              <p style={{ color: "#666", maxWidth: 480, margin: "0 auto 22px", fontSize: 14, lineHeight: 1.6 }}>
                {speakers.length === 0
                  ? "Approved summit speakers curated by the HBS team appear here automatically. Have expertise to share across Haiti?"
                  : "Try clearing your search query or selecting all formats."}
              </p>
              {speakers.length === 0 ? (
                <button type="button" className="button small" onClick={() => setActiveTab("apply")}>
                  Apply to Speak <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="button small outline"
                  onClick={() => {
                    setSearchQuery("");
                    setFormatFilter("all");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </>
      ) : submitted ? (
        <div style={{ maxWidth: 560, margin: "40px auto", textAlign: "center", background: "#fff", padding: 40, borderRadius: 16, border: "1px solid #eae5db" }}>
          <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>Speaker Proposal Received</h2>
          <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
            Thank you for applying to speak at the Haitian Business Summit. Once approved by our curation committee, your profile and headshot will appear automatically on our public speakers lineup.
          </p>
          <button type="button" className="button" onClick={() => setSubmitted(false)}>
            Submit Another Proposal
          </button>
        </div>
      ) : (
        <div style={{ maxWidth: 760, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "32px 28px", border: "1px solid #eae5db", boxSizing: "border-box" }}>
          <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 16, marginBottom: 24 }}>
            <h2 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
              Call for Speakers — Share Your Expertise
            </h2>
            <p style={{ color: "#666", fontSize: 14, margin: 0 }}>
              Submit your speaking abstract and professional headshot for keynotes, executive panels, and promotional session materials across Haiti.
            </p>
          </div>

          {formError && (
            <div style={{ background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <ImageUploaderField
              label="Professional Headshot Photo"
              hint="Mandatory high-resolution portrait (PNG, JPG, JPEG, WebP, max 2MB). Used for your public speaker profile and promotional announcements."
              value={formData.photoUrl}
              onChange={(url) => {
                setFormData({ ...formData, photoUrl: url });
                if (url) setPhotoError("");
              }}
              purpose="speaker-headshot"
              required
              shape="portrait"
              errorMessage={photoError}
            />

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Full Name</label>
                <input
                  required
                  placeholder="e.g. Nadia Pierre"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Professional Email</label>
                <input
                  type="email"
                  required
                  placeholder="speaker@company.ht"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Phone Number</label>
                <input
                  required
                  placeholder="+509 3700 0000"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Speaking City / Host Stop</label>
                <input
                  required
                  placeholder="Cap-Haïtien"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Organization / Company</label>
                <input
                  required
                  placeholder="Your organization"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Position / Professional Title</label>
                <input
                  required
                  placeholder="Managing Director"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Short Biography</label>
              <textarea
                required
                rows={3}
                placeholder="Short professional bio highlighting achievements and expertise..."
                value={formData.biography}
                onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
              />
            </div>

            <div className="form-grid-2-1">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Proposed Session / Panel Topic</label>
                <input
                  required
                  placeholder="e.g. Scaling Agritech Distribution in Northern Haiti"
                  value={formData.proposedTopic}
                  onChange={(e) => setFormData({ ...formData, proposedTopic: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Speaking Format</label>
                <select
                  value={formData.speakingFormat}
                  onChange={(e) => setFormData({ ...formData, speakingFormat: e.target.value })}
                >
                  <option value="keynote">Keynote Address (25 min)</option>
                  <option value="panel">Executive Panel Discussion</option>
                  <option value="workshop">Interactive Masterclass</option>
                  <option value="fireside">Founder Fireside Chat</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Presentation Abstract & Key Takeaways</label>
              <textarea
                required
                rows={3}
                placeholder="What actionable insights or commercial opportunities will attendees take away?"
                value={formData.presentationSummary}
                onChange={(e) => setFormData({ ...formData, presentationSummary: e.target.value })}
              />
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>LinkedIn or Portfolio URL</label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/username"
                  value={formData.linkedinUrl}
                  onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>CV / Credentials Link</label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={formData.cvPortfolioUrl}
                  onChange={(e) => setFormData({ ...formData, cvPortfolioUrl: e.target.value })}
                />
              </div>
            </div>

            <button
              type="submit"
              className="button"
              disabled={loading}
              style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
            >
              {loading ? "Submitting Application…" : "Submit Speaker Application"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
