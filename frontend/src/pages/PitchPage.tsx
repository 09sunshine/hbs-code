import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ArrowRight, ShieldCheck, AlertCircle, DollarSign } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";
import { ImageUploaderField, usePublicDirectorySync } from "../components/ImageUploaderField";
import { PaymentMethodHint } from "../components/PaymentMethodHint";

export function PitchPage() {
  const [pitchFeeUsd, setPitchFeeUsd] = useState<number>(10);
  const [submittedProject, setSubmittedProject] = useState<any | null>(null);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Payment Checkout State
  const [paymentMethod, setPaymentMethod] = useState("moncash");
  const [paymentPhone, setPaymentPhone] = useState("");
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string>("");
  const [pendingUssd, setPendingUssd] = useState<{ referenceId: string; instructions: string } | null>(null);
  const [verifyingUssd, setVerifyingUssd] = useState(false);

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
    imageUrl: "",
  });

  const loadPitchFee = useCallback(async (force = false) => {
    try {
      const res: any = await ApiService.getPitchFee(force);
      if (res && typeof res.feeUsd === "number") {
        setPitchFeeUsd(res.feeUsd);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadPitchFee(true);
  }, [loadPitchFee]);

  usePublicDirectorySync(() => loadPitchFee(true));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setPaymentError("");
    try {
      const created: any = await ApiService.submitProject(formData);
      setSubmittedProject(created);
      const effectiveFee = Number(created?.submissionFeeUsd ?? pitchFeeUsd);
      setPaymentPhone(formData.founderPhone || "");
      if (effectiveFee <= 0 || created?.paymentStatus === "paid" || created?.paymentStatus === "waived") {
        setPaymentCompleted(true);
      } else {
        setPaymentCompleted(false);
      }
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit project pitch.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  const handlePayPitchFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittedProject) return;
    setPaying(true);
    setPaymentError("");
    try {
      const provider = paymentMethod === "paypal" ? "PAYPAL" : "PAYM";
      const res: any = await ApiService.createPaymentIntent({
        orderType: "PITCH_SUBMISSION",
        projectId: submittedProject.id,
        provider,
        paymentMethod,
        phoneNumber: paymentPhone || undefined,
        description: `HBS Project Pitch Fee — ${submittedProject.projectName || formData.projectName}`,
        returnUrl: `${window.location.origin}/checkout/callback`,
      });
      if (res?.referenceId) {
        sessionStorage.setItem("hbs_last_payment_ref", res.referenceId);
      }
      if (res?.redirectUrl) {
        window.location.assign(res.redirectUrl);
        return;
      }
      if (res?.isUssd) {
        setPendingUssd({
          referenceId: res.referenceId,
          instructions:
            res.ussdInstructions ||
            "Dial *202# on your NatCash line to approve this payment, then click Verify Payment.",
        });
      }
    } catch (err: any) {
      setPaymentError(translate(err.message || "Failed to initialize payment session.", getCurrentLanguage()));
    } finally {
      setPaying(false);
    }
  };

  const handleVerifyUssdPayment = async () => {
    if (!pendingUssd?.referenceId) return;
    setVerifyingUssd(true);
    setPaymentError("");
    try {
      const verifyRes: any = await ApiService.verifyPayment(pendingUssd.referenceId, undefined, "PAYM");
      if (verifyRes?.isPaid || verifyRes?.status === "PAID") {
        setPendingUssd(null);
        setPaymentCompleted(true);
      } else {
        setPaymentError(
          translate(
            "Payment is still pending confirmation on your phone. Please complete the prompt and verify again.",
            getCurrentLanguage(),
          ),
        );
      }
    } catch (err: any) {
      setPaymentError(translate(err.message || "Payment verification failed.", getCurrentLanguage()));
    } finally {
      setVerifyingUssd(false);
    }
  };

  const resetAll = () => {
    setSubmittedProject(null);
    setPaymentCompleted(false);
    setPendingUssd(null);
    setPaymentError("");
  };

  const activeFee = Number(submittedProject?.submissionFeeUsd ?? pitchFeeUsd);

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          FOUNDER CAPITAL & INVESTMENT PORTAL
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Pitch Your Business to Haitian & Diaspora Investors.
        </h1>
        <p style={{ maxWidth: 740, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS connects ambitious Haitian startups and growing SMEs with accredited angel investors, venture capital funds, and diaspora syndicates. Selected founders pitch live on the main stage during the National Roadshow.
        </p>

        {/* Live Admin-Configured Pitch Fee Banner */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            marginTop: 20,
            background: "#faf8f5",
            border: "1px solid #e6dfd3",
            padding: "8px 18px",
            borderRadius: 24,
            fontSize: 13.5,
            color: "var(--midnight)",
            fontWeight: 600,
          }}
        >
          <DollarSign size={16} style={{ color: "var(--crimson)" }} />
          {pitchFeeUsd > 0 ? (
            <span>Pitch Submission Fee: ${pitchFeeUsd} USD</span>
          ) : (
            <span>Pitch Submission Fee: Free / Waived</span>
          )}
        </div>
      </div>

      {submittedProject && paymentCompleted ? (
        <div style={{ maxWidth: 580, margin: "40px auto", textAlign: "center", background: "#fff", padding: 40, borderRadius: 16, border: "1px solid #eae5db" }}>
          <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>Project Submitted for Investment Review</h2>
          <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
            Your proposal for <b>{submittedProject.projectName}</b> has entered the HBS Dealflow Evaluation pipeline. Our investment committee evaluates submissions based on market size, revenue viability, team execution, and civic impact.
          </p>
          <button className="button" onClick={resetAll}>
            Submit Another Project
          </button>
        </div>
      ) : submittedProject && !paymentCompleted ? (
        <div style={{ maxWidth: 560, margin: "32px auto", background: "#fff", borderRadius: 16, padding: "32px 28px", border: "1px solid #eae5db", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
          <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 14, marginBottom: 18 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
              Step 2 of 2 · Pitch Application Payment
            </span>
            <h2 style={{ fontSize: 22, margin: "4px 0 0", color: "var(--midnight)" }}>
              Complete Your Project Pitch Fee
            </h2>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#faf8f5", padding: "14px 16px", borderRadius: 10, marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 13, color: "#666" }}>Project Application</div>
              <b style={{ color: "var(--midnight)", fontSize: 15 }}>{submittedProject.projectName}</b>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, color: "#666" }}>Submission Fee</div>
              <b style={{ color: "var(--crimson)", fontSize: 20 }}>${activeFee} USD</b>
            </div>
          </div>

          {paymentError && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: 12, marginBottom: 14, display: "flex", gap: 8, color: "#991b1b", fontSize: 13 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{paymentError}</span>
            </div>
          )}

          {pendingUssd ? (
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ background: "#fff8eb", border: "1px solid #f0d799", borderRadius: 10, padding: 16, fontSize: 14, color: "#5c4308", lineHeight: 1.5 }}>
                {pendingUssd.instructions}
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="button small outline" onClick={() => setPendingUssd(null)} style={{ flex: 1, justifyContent: "center" }}>
                  Switch Method
                </button>
                <button type="button" className="button small" disabled={verifyingUssd} onClick={handleVerifyUssdPayment} style={{ flex: 2, justifyContent: "center" }}>
                  {verifyingUssd ? "Checking…" : "Verify Payment Now"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePayPitchFee} style={{ display: "grid", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Select Payment Provider
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[
                    ["moncash", "Pay'm — MonCash"],
                    ["natcash", "Pay'm — NatCash"],
                    ["natcash_ussd", "NatCash USSD"],
                    ["paypal", "PayPal (USD)"],
                  ].map(([id, label]) => (
                    <div
                      key={id}
                      onClick={() => {
                        setPaymentMethod(id);
                        setPaymentError("");
                      }}
                      style={{
                        border: paymentMethod === id ? "2px solid var(--crimson)" : "1px solid #ccc",
                        background: paymentMethod === id ? "#faf8f5" : "#fff",
                        borderRadius: 8,
                        padding: 10,
                        cursor: "pointer",
                        fontSize: 12.5,
                        fontWeight: 600,
                        textAlign: "center",
                      }}
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
              <PaymentMethodHint method={paymentMethod} />

              {paymentMethod !== "paypal" && (
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                    Mobile Money Number
                  </label>
                  <input
                    required={paymentMethod === "natcash_ussd" || paymentMethod === "moncash_ussd"}
                    placeholder="+509 XXXX XXXX"
                    value={paymentPhone}
                    onChange={(e) => setPaymentPhone(e.target.value)}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#777" }}>
                <ShieldCheck size={16} style={{ color: "var(--crimson)" }} />
                <span>Server-side verified pricing & anti-tamper enforcement</span>
              </div>

              <button type="submit" className="button" disabled={paying} style={{ width: "100%", justifyContent: "center" }}>
                {paying ? "Authorizing Payment…" : `Pay $${activeFee} USD`} {!paying && <ArrowRight size={16} />}
              </button>
            </form>
          )}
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
              <ImageUploaderField
                label="Project Logo or Cover Image"
                hint="Upload your project logo or product image (PNG/JPG/WebP, max 2MB). Stored in Supabase and displayed on the Projects showcase."
                value={formData.imageUrl}
                onChange={(url) => setFormData({ ...formData, imageUrl: url })}
                purpose="project-image"
                shape="logo"
              />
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
              {loading
                ? "Submitting Proposal to Dealflow…"
                : pitchFeeUsd > 0
                  ? `Continue to Payment ($${pitchFeeUsd} USD)`
                  : "Submit Pitch Proposal"}{" "}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
