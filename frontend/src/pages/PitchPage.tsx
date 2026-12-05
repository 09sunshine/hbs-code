import React, { useState } from "react";
import { Lightbulb, CheckCircle2, ArrowRight, DollarSign, TrendingUp, ShieldCheck } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";

export function PitchPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    projectName: "",
    founderName: "",
    founderEmail: "",
    founderPhone: "",
    companyName: "",
    industry: "Technology & Software",
    city: "Cap-Haïtien",
    businessDescription: "",
    problem: "",
    proposedSolution: "",
    targetMarket: "",
    revenueModel: "",
    developmentStage: "mvp",
    achievements: "",
    teamSummary: "",
    investmentRequestedUsd: 25000,
    useOfFunds: "",
    financingPreference: "equity",
    pitchDeckUrl: "",
    businessPlanUrl: "",
    financialProjectionsUrl: "",
    videoUrl: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await ApiService.submitProject(formData);
      setSubmitted(true);
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit project pitch.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 44 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          FOUNDER CAPITAL & INVESTMENT PORTAL
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Pitch Your Business to Haitian & Diaspora Investors.
        </h1>
        <p style={{ maxWidth: 740, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS connects ambitious Haitian startups and growing SMEs with accredited angel investors, venture capital funds, and diaspora syndicates. Selected founders pitch live on the main stage during the National Roadshow.
        </p>
      </div>

      {submitted ? (
        <div style={{ maxWidth: 560, margin: "40px auto", textAlign: "center", background: "#fff", padding: 40, borderRadius: 16, border: "1px solid #eae5db" }}>
          <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>Project Submitted for Investment Review</h2>
          <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
            Your proposal has entered the HBS Dealflow Evaluation pipeline. Our investment committee evaluates submissions based on market size, revenue viability, team execution, and civic impact. You will receive an evaluation score and pitch invitation status via email.
          </p>
          <button className="button" onClick={() => setSubmitted(false)}>
            Submit Another Project
          </button>
        </div>
      ) : (
        <div style={{ maxWidth: 800, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "36px 32px", border: "1px solid #eae5db" }}>
          <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 16, marginBottom: 24 }}>
            <h2 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
              Founder Project Submission Form
            </h2>
            <p style={{ color: "#666", fontSize: 14, margin: 0 }}>
              All financial models and pitch decks submitted are kept strictly confidential and shared only with accredited HBS investment partners.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Project / Brand Name</label>
                <input
                  required
                  placeholder="e.g. Kreyòl Solar Grid"
                  value={formData.projectName}
                  onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Industry Category</label>
                <select
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                >
                  <option value="Technology & Software">Technology & Software</option>
                  <option value="Agribusiness & Food Processing">Agribusiness & Food Processing</option>
                  <option value="Renewable Energy & Utilities">Renewable Energy & Utilities</option>
                  <option value="Logistics, Freight & Distribution">Logistics, Freight & Distribution</option>
                  <option value="Fashion, Textiles & Craft">Fashion, Textiles & Craft</option>
                  <option value="Financial Services & Fintech">Financial Services & Fintech</option>
                  <option value="Healthcare & Sanitation">Healthcare & Sanitation</option>
                  <option value="Construction & Real Estate">Construction & Real Estate</option>
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Founder Full Name</label>
                <input
                  required
                  placeholder="Full name"
                  value={formData.founderName}
                  onChange={(e) => setFormData({ ...formData, founderName: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Founder Email</label>
                <input
                  type="email"
                  required
                  placeholder="founder@company.ht"
                  value={formData.founderEmail}
                  onChange={(e) => setFormData({ ...formData, founderEmail: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Founder Phone / WhatsApp</label>
                <input
                  required
                  placeholder="+509 XXXX XXXX"
                  value={formData.founderPhone}
                  onChange={(e) => setFormData({ ...formData, founderPhone: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Operating City in Haiti</label>
                <input
                  required
                  placeholder="Cap-Haïtien / Port-au-Prince / Les Cayes / etc."
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>One-Sentence Pitch</label>
              <input
                required
                placeholder="What does your company do, for whom, and why does it matter?"
                value={formData.businessDescription}
                onChange={(e) => setFormData({ ...formData, businessDescription: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>The Problem in Haiti</label>
                <textarea
                  required
                  rows={3}
                  placeholder="What friction, shortage or inefficiency does your market face?"
                  value={formData.problem}
                  onChange={(e) => setFormData({ ...formData, problem: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Your Proposed Solution</label>
                <textarea
                  required
                  rows={3}
                  placeholder="How does your product or service solve this profitably?"
                  value={formData.proposedSolution}
                  onChange={(e) => setFormData({ ...formData, proposedSolution: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Development Stage</label>
                <select
                  value={formData.developmentStage}
                  onChange={(e) => setFormData({ ...formData, developmentStage: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                >
                  <option value="idea">Concept / Prototype</option>
                  <option value="mvp">MVP (Minimum Viable Product)</option>
                  <option value="early_traction">Early Revenue & Customers</option>
                  <option value="scaling">Growth & Scaling</option>
                  <option value="profitable">Established & Profitable</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Financing Preference</label>
                <select
                  value={formData.financingPreference}
                  onChange={(e) => setFormData({ ...formData, financingPreference: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                >
                  <option value="equity">Equity Investment</option>
                  <option value="debt">Debt / Revenue-Based Loan</option>
                  <option value="convertible">Convertible Note / SAFE</option>
                  <option value="grant">Grant / Impact Award</option>
                </select>
              </div>
            </div>

            <div className="form-grid-1-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Investment Ask (USD $)</label>
                <input
                  type="number"
                  required
                  placeholder="25000"
                  value={formData.investmentRequestedUsd}
                  onChange={(e) => setFormData({ ...formData, investmentRequestedUsd: Number(e.target.value) })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Use of Funds Breakdown</label>
                <input
                  required
                  placeholder="e.g. 40% equipment, 30% working capital inventory, 30% sales distribution"
                  value={formData.useOfFunds}
                  onChange={(e) => setFormData({ ...formData, useOfFunds: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Pitch Deck Link (PDF / Slides)</label>
                <input
                  placeholder="https://drive.google.com/..."
                  value={formData.pitchDeckUrl}
                  onChange={(e) => setFormData({ ...formData, pitchDeckUrl: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Financial Projections Link (Excel / PDF)</label>
                <input
                  placeholder="https://drive.google.com/..."
                  value={formData.financialProjectionsUrl}
                  onChange={(e) => setFormData({ ...formData, financialProjectionsUrl: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="button"
              disabled={loading}
              style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
            >
              {loading ? "Submitting Proposal to Dealflow…" : "Submit Pitch Proposal"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
