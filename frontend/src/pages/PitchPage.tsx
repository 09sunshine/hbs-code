import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, ArrowRight, ShieldCheck, AlertCircle, DollarSign, Lightbulb, MapPin, Search } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";
import { ImageUploaderField, usePublicDirectorySync } from "../components/ImageUploaderField";
import { PaymentMethodHint } from "../components/PaymentMethodHint";

export function PitchPage() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"directory" | "apply">(() =>
    location.pathname.includes("/pitch") || location.pathname.includes("/submit") ? "apply" : "directory",
  );
  const [pitchFeeUsd, setPitchFeeUsd] = useState<number>(10);
  const [submittedProject, setSubmittedProject] = useState<any | null>(null);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [projects, setProjects] = useState<any[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("All sectors");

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

  const loadProjects = useCallback(async (force = false) => {
    try {
      const res: any = await ApiService.getPublicProjects(force);
      if (Array.isArray(res)) setProjects(res);
    } catch {
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    setActiveTab(location.pathname.includes("/pitch") || location.pathname.includes("/submit") ? "apply" : "directory");
  }, [location.pathname]);

  useEffect(() => {
    loadPitchFee(true);
    loadProjects(false);
  }, [loadPitchFee, loadProjects]);

  usePublicDirectorySync(() => {
    loadPitchFee(true);
    loadProjects(true);
  });

  const industries = Array.from(new Set(projects.map((p) => p.industry).filter(Boolean))).sort();

  const filteredProjects = projects.filter((p) => {
    const matchesSector =
      industryFilter === "All sectors" ||
      String(p.industry || "").toLowerCase() === industryFilter.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(p.projectName || "").toLowerCase().includes(q) ||
      String(p.founderName || "").toLowerCase().includes(q) ||
      String(p.companyName || "").toLowerCase().includes(q) ||
      String(p.industry || "").toLowerCase().includes(q) ||
      String(p.city || "").toLowerCase().includes(q);
    return matchesSector && matchesQuery;
  });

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

        {/* Tab Toggle matching Speakers & Volunteers */}
        <div style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "center", gap: 4, background: "#f0ede6", padding: 4, borderRadius: 24, marginTop: 24 }}>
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
            Confirmed Projects
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("apply")}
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
            Pitch Your Project
          </button>
        </div>

        {/* Live Admin-Configured Pitch Fee Banner (visible on Apply tab) */}
        {activeTab === "apply" && (
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                marginTop: 18,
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
        )}
      </div>

      {activeTab === "directory" ? (
        <>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
            <div className="search" style={{ flex: "1 1 260px", maxWidth: 420, background: "#fff", borderRadius: 10 }}>
              <Search size={17} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects by name, founder, or city..."
                aria-label="Search projects"
              />
            </div>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #d7dce3", minWidth: 180, background: "#fff" }}
            >
              <option value="All sectors">All sectors</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>

          {projectsLoading && projects.length === 0 ? (
            <div style={{ textAlign: "center", padding: "50px 0", color: "#666" }}>
              Loading confirmed pitching projects…
            </div>
          ) : filteredProjects.length === 0 ? (
            <div style={{ textAlign: "center", padding: "56px 20px", background: "#faf8f5", borderRadius: 16, border: "1px solid #eae5db" }}>
              <Lightbulb size={38} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
              <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>No confirmed pitching projects published yet</h3>
              <p style={{ color: "#666", fontSize: 14, maxWidth: 480, margin: "0 auto 18px" }}>
                Projects approved and published by the HBS evaluation committee will appear here automatically.
              </p>
              <button type="button" className="button small outline" onClick={() => setActiveTab("apply")}>
                Submit a Project Pitch
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
              {filteredProjects.map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  style={{
                    background: "#fff",
                    border: "1px solid #eae5db",
                    borderRadius: 16,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    color: "inherit",
                  }}
                >
                  <div
                    style={{
                      height: 220,
                      background: "#ffffff",
                      borderBottom: "1px solid #f0ebe1",
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 18,
                    }}
                  >
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.projectName}
                        loading="lazy"
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 72,
                          height: 72,
                          borderRadius: 16,
                          background: "#faf8f5",
                          border: "1px solid #eae5db",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Lightbulb size={32} color="var(--crimson)" />
                      </div>
                    )}
                    <span
                      style={{
                        position: "absolute",
                        left: 12,
                        bottom: 12,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        background: "#f8f5ef",
                        border: "1px solid #eae5db",
                        padding: "5px 10px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--midnight)",
                      }}
                    >
                      <ShieldCheck size={13} color="#137333" /> {String(p.status || "approved").toUpperCase()}
                    </span>
                  </div>

                  <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <small style={{ color: "var(--crimson)", fontWeight: 700, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      {p.industry} · {String(p.developmentStage || "mvp").replace(/_/g, " ")}
                    </small>
                    <h3 style={{ margin: 0, fontSize: 21, color: "var(--midnight)" }}>{p.projectName}</h3>
                    <div style={{ fontSize: 13, color: "#555" }}>
                      Founder: <b>{p.founderName}</b>
                      {p.companyName && p.companyName !== p.projectName ? ` · ${p.companyName}` : ""}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#666" }}>
                      <MapPin size={14} color="var(--crimson)" />
                      <span>{p.city || "Port-au-Prince"}, Haiti</span>
                      <span style={{ marginLeft: "auto", fontWeight: 700, color: "var(--midnight)" }}>
                        Ask: ${Number(p.investmentRequestedUsd || 0).toLocaleString()}
                      </span>
                    </div>
                    <p style={{ margin: "4px 0 8px", fontSize: 13, color: "#555", lineHeight: 1.55, flex: 1 }}>
                      {p.businessDescription}
                    </p>
                    <b style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--crimson)" }}>
                      View project details <ArrowRight size={15} />
                    </b>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : submittedProject && paymentCompleted ? (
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
