import React, { useState, useEffect } from "react";
import { Mic, CheckCircle2, ArrowRight, Search } from "lucide-react";
import { ApiService } from "../services/api.service";

export function SpeakersPage() {
  const [activeTab, setActiveTab] = useState<"directory" | "apply">("directory");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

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
    cvPortfolioUrl: "",
    linkedinUrl: "",
    availability: "Available for both summit days",
  });

  useEffect(() => {
    let mounted = true;
    ApiService.getApprovedSpeakers()
      .then((res: any) => {
        if (mounted && Array.isArray(res)) {
          setSpeakers(res);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setSpeakersLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filteredSpeakers = speakers.filter((spk) => {
    const matchesFormat =
      formatFilter === "all" ||
      String(spk.speakingFormat || spk.format || "").toLowerCase() === formatFilter;
    if (!matchesFormat) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [spk.fullName, spk.name, spk.organization, spk.position, spk.proposedTopic, spk.topic, spk.city]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFormError("");
    try {
      await ApiService.applySpeaker(formData);
      setSubmitted(true);
    } catch (err: any) {
      setFormError(err.message || "Failed to submit speaker application.");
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
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-card" style={{ minHeight: 300 }} />
              ))}
            </div>
          ) : filteredSpeakers.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
              {filteredSpeakers.map((spk, idx) => (
                <div
                  key={spk.id || idx}
                  style={{
                    background: "#fff",
                    border: "1px solid #eae5db",
                    borderRadius: 16,
                    overflow: "hidden",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.02)",
                  }}
                >
                  <div style={{ height: 240, background: "#f4f1eb", overflow: "hidden" }}>
                    <img
                      src={spk.photoUrl || spk.image || "/images/speaker.webp"}
                      alt={spk.fullName || spk.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                  <div style={{ padding: 20 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
                      {spk.speakingFormat || spk.format || "Keynote"} · {spk.city || "Haiti"}
                    </span>
                    <h3 style={{ fontSize: 19, margin: "6px 0 2px", color: "var(--midnight)" }}>
                      {spk.fullName || spk.name}
                    </h3>
                    <div style={{ fontSize: 13, color: "#777", marginBottom: 12 }}>
                      {spk.position}, <b>{spk.organization}</b>
                    </div>
                    <div style={{ background: "#faf8f5", borderRadius: 8, padding: 12, fontSize: 12, color: "#555", lineHeight: 1.4 }}>
                      <b style={{ color: "var(--midnight)", display: "block", marginBottom: 2 }}>Session Focus:</b>
                      "{spk.proposedTopic || spk.topic}"
                    </div>
                  </div>
                </div>
              ))}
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
            Thank you for applying to speak at the Haitian Business Summit. The national curation committee reviews abstracts on a rolling basis and will reach out regarding schedule placement and session assignment.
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
              Submit your speaking abstract for keynotes, executive panels, and founder masterclasses across Haiti.
            </p>
          </div>

          {formError && (
            <div style={{ background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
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
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>City / Location</label>
                <input
                  required
                  placeholder="Cap-Haïtien, Haiti"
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
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Position / Title</label>
                <input
                  required
                  placeholder="Managing Director"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Speaker Biography</label>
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
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Proposed Session Topic</label>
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
                  placeholder="https://linkedin.com/in/username"
                  value={formData.linkedinUrl}
                  onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>CV / Credentials Link</label>
                <input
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
