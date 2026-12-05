import React, { useState } from "react";
import { CheckCircle2, ArrowRight, Lightbulb, Users, Building, ShieldCheck } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";

export function CommunityPage() {
  const [activeTab, setActiveTab] = useState<"community" | "youth">("community");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [communityForm, setCommunityForm] = useState({
    city: "Cap-Haïtien",
    category: "Agribusiness & Food Security",
    title: "",
    problemDescription: "",
    communityImpact: "",
    proposedSolution: "",
    requiredResources: "",
    businessOpportunities: "",
  });

  const [youthForm, setYouthForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    city: "Port-au-Prince",
    age: 21,
    track: "PITCH_COMPETITION",
    projectTitle: "",
    description: "",
  });

  const haitianCities = [
    "Cap-Haïtien",
    "Port-au-Prince",
    "Les Cayes",
    "Gonaïves",
    "Jacmel",
    "Jérémie",
    "Hinche",
    "Fort-Liberté",
    "Port-de-Paix",
    "Saint-Marc",
  ];

  const handleCommunitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await ApiService.submitCommunity(communityForm);
      setSubmitted(true);
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit community initiative.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  const handleYouthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await ApiService.applyYouth(youthForm);
      setSubmitted(true);
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit youth application.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          GRASSROOTS ECONOMIC EMPOWERMENT
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Community Development & HBS Youth.
        </h1>
        <p style={{ maxWidth: 720, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS is not merely a conference—it is a national vehicle for local economic transformation. Citizens, students, and municipal innovators submit local civic challenges and youth startup projects for debate, grant funding, and investor mentorship.
        </p>

        {/* Tab Toggle */}
        <div style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "center", gap: 4, background: "#f0ede6", padding: 4, borderRadius: 24, marginTop: 24 }}>
          <button
            onClick={() => {
              setActiveTab("community");
              setSubmitted(false);
            }}
            style={{
              padding: "9px 24px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              border: "none",
              background: activeTab === "community" ? "#fff" : "transparent",
              color: activeTab === "community" ? "var(--midnight)" : "#666",
              cursor: "pointer",
              boxShadow: activeTab === "community" ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
            }}
          >
            Community Development Challenges
          </button>
          <button
            onClick={() => {
              setActiveTab("youth");
              setSubmitted(false);
            }}
            style={{
              padding: "9px 24px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              border: "none",
              background: activeTab === "youth" ? "var(--crimson)" : "transparent",
              color: activeTab === "youth" ? "#fff" : "#666",
              cursor: "pointer",
            }}
          >
            HBS Youth Innovation Challenge
          </button>
        </div>
      </div>

      {submitted ? (
        <div style={{ maxWidth: 560, margin: "40px auto", textAlign: "center", background: "#fff", padding: 40, borderRadius: 16, border: "1px solid #eae5db" }}>
          <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>
            {activeTab === "community" ? "Community Challenge Submitted" : "Youth Application Received"}
          </h2>
          <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
            {activeTab === "community"
              ? "Your proposal has been registered for the local summit's roundtable session. Municipal leaders and private sector sponsors evaluate community initiatives to allocate funding and operational resources."
              : "Thank you for applying to the HBS Youth Innovation Track. Finalists will be selected to pitch on the main stage and receive dedicated mentorship from national business founders."}
          </p>
          <button className="button" onClick={() => setSubmitted(false)}>
            Submit Another Proposal
          </button>
        </div>
      ) : activeTab === "community" ? (
        <div style={{ maxWidth: 760, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "36px 32px", border: "1px solid #eae5db" }}>
          <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 16, marginBottom: 24 }}>
            <h2 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
              Submit a Municipal or Community Challenge
            </h2>
            <p style={{ color: "#666", fontSize: 14, margin: 0 }}>
              Highlight an urgent infrastructure, agricultural, energy or employment problem in your city that Haitian enterprise can solve.
            </p>
          </div>

          <form onSubmit={handleCommunitySubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Host City</label>
                <select
                  value={communityForm.city}
                  onChange={(e) => setCommunityForm({ ...communityForm, city: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                >
                  {haitianCities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Sector Category</label>
                <select
                  value={communityForm.category}
                  onChange={(e) => setCommunityForm({ ...communityForm, category: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                >
                  <option value="Agribusiness & Food Security">Agribusiness & Food Security</option>
                  <option value="Decentralized Energy & Clean Water">Decentralized Energy & Clean Water</option>
                  <option value="Municipal Waste & Recycling">Municipal Waste & Recycling</option>
                  <option value="Port Logistics & Transport">Port Logistics & Transport</option>
                  <option value="Vocational Education & Youth Jobs">Vocational Education & Youth Jobs</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Challenge Title</label>
              <input
                required
                placeholder="e.g. Modernizing Cold Storage for Cap-Haïtien Fisheries"
                value={communityForm.title}
                onChange={(e) => setCommunityForm({ ...communityForm, title: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Problem Description</label>
              <textarea
                required
                rows={3}
                placeholder="Describe what is causing this bottleneck and how it impacts local families and merchants..."
                value={communityForm.problemDescription}
                onChange={(e) => setCommunityForm({ ...communityForm, problemDescription: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Proposed Enterprise Solution</label>
              <textarea
                required
                rows={3}
                placeholder="What business model or private-public collaboration can solve this sustainably?"
                value={communityForm.proposedSolution}
                onChange={(e) => setCommunityForm({ ...communityForm, proposedSolution: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Required Resources & Capital</label>
              <input
                required
                placeholder="Estimated funding, equipment, land or municipal approvals required..."
                value={communityForm.requiredResources}
                onChange={(e) => setCommunityForm({ ...communityForm, requiredResources: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <button
              type="submit"
              className="button"
              disabled={loading}
              style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
            >
              {loading ? "Submitting Challenge…" : "Submit Community Initiative"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      ) : (
        <div style={{ maxWidth: 760, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "36px 32px", border: "1px solid #eae5db" }}>
          <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 16, marginBottom: 24 }}>
            <h2 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
              HBS Youth Innovation Challenge (Ages 18–29)
            </h2>
            <p style={{ color: "#666", fontSize: 14, margin: 0 }}>
              Apply to present your early-stage venture, prototype, or digital solution on the main stage to win cash grants and founder mentorship.
            </p>
          </div>

          <form onSubmit={handleYouthSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="form-grid-2-1">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Full Name</label>
                <input
                  required
                  placeholder="Applicant name"
                  value={youthForm.fullName}
                  onChange={(e) => setYouthForm({ ...youthForm, fullName: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Age</label>
                <input
                  type="number"
                  min={18}
                  max={29}
                  required
                  value={youthForm.age}
                  onChange={(e) => setYouthForm({ ...youthForm, age: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="youth.founder@example.com"
                  value={youthForm.email}
                  onChange={(e) => setYouthForm({ ...youthForm, email: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Phone Number</label>
                <input
                  required
                  placeholder="+509 XXXX XXXX"
                  value={youthForm.phone}
                  onChange={(e) => setYouthForm({ ...youthForm, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>City</label>
                <input
                  required
                  placeholder="Your city"
                  value={youthForm.city}
                  onChange={(e) => setYouthForm({ ...youthForm, city: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Competition Track</label>
                <select
                  value={youthForm.track}
                  onChange={(e) => setYouthForm({ ...youthForm, track: e.target.value })}
                >
                  <option value="PITCH_COMPETITION">Youth Pitch Competition (Cash Grant)</option>
                  <option value="INNOVATION_CHALLENGE">Digital Innovation & Prototype Track</option>
                  <option value="MENTORSHIP_PROGRAM">Diaspora Executive Mentorship Cohort</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Project / Idea Title</label>
              <input
                required
                placeholder="e.g. Solar-Powered Irrigation for Artibonite Rice Farmers"
                value={youthForm.projectTitle}
                onChange={(e) => setYouthForm({ ...youthForm, projectTitle: e.target.value })}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Project Description & Impact</label>
              <textarea
                required
                rows={3}
                placeholder="What is your innovation, who does it serve, and how will HBS support help you launch?"
                value={youthForm.description}
                onChange={(e) => setYouthForm({ ...youthForm, description: e.target.value })}
              />
            </div>

            <button
              type="submit"
              className="button"
              disabled={loading}
              style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
            >
              {loading ? "Submitting Youth Application…" : "Submit Youth Application"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
