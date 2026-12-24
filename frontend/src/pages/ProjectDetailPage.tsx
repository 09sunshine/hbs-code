import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Heart, Lightbulb, Lock, MapPin, RefreshCw, ShieldCheck } from "lucide-react";
import { ApiService } from "../services/api.service";
import { usePublicDirectorySync } from "../components/ImageUploaderField";
import { PaymentMethodHint } from "../components/PaymentMethodHint";
import { getCurrentLanguage, translate } from "../i18n";

function normalizeSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const trimmed = raw.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {}
  return null;
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Auth & Donation State
  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const raw = localStorage.getItem("hbs-user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [donationAmount, setDonationAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("moncash");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [exchangeRate, setExchangeRate] = useState<number>(131.25);
  const [submitting, setSubmitting] = useState(false);
  const [donationError, setDonationError] = useState("");
  const [pendingUssd, setPendingUssd] = useState<{ referenceId: string; instructions: string } | null>(null);
  const [verifyingUssd, setVerifyingUssd] = useState(false);
  const [donationConfirmed, setDonationConfirmed] = useState<{ referenceId: string; amountUsd: number } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("hbs-token") || sessionStorage.getItem("hbs-token");
    if (token || sessionStorage.getItem("hbs-authenticated") === "true") {
      ApiService.getCurrentUser()
        .then((res: any) => {
          if (res?.user) setCurrentUser(res.user);
        })
        .catch(() => {});
    }
    ApiService.getExchangeRate()
      .then((res: any) => {
        if (res?.rate) setExchangeRate(Number(res.rate));
      })
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    const rawId = String(id || "").trim();
    if (!rawId || rawId.length > 100 || !/^[a-zA-Z0-9_-]+$/.test(rawId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    ApiService.getPublicProjectById(rawId)
      .then((res: any) => {
        if (res && res.id) {
          setProject(res);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  usePublicDirectorySync(load);

  if (loading && !project) {
    return (
      <main className="section" style={{ minHeight: "55vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#666" }}>Loading project profile…</p>
      </main>
    );
  }

  if (notFound || !project) {
    return (
      <main className="section" style={{ minHeight: "55vh", textAlign: "center", padding: "90px 20px" }}>
        <h2>Project Not Found</h2>
        <p style={{ color: "#666", marginBottom: 22 }}>
          This pitching project profile is unavailable or has not been published yet.
        </p>
        <Link to="/projects" className="button">
          Browse confirmed projects
        </Link>
      </main>
    );
  }

  const safeVideoUrl = normalizeSafeHttpUrl(project.videoUrl);
  const parsedAmountUsd = Number(donationAmount);
  const isValidAmount = Number.isFinite(parsedAmountUsd) && parsedAmountUsd >= 1 && parsedAmountUsd <= 100000;
  const isLocalPaymMethod = ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(paymentMethod.toLowerCase());

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonationError("");
    if (!currentUser) {
      setDonationError(translate("Please sign in to donate to this project.", getCurrentLanguage()));
      return;
    }
    if (!isValidAmount) {
      setDonationError(translate("Please enter a valid donation amount between $1 and $100,000 USD.", getCurrentLanguage()));
      return;
    }
    setSubmitting(true);
    try {
      const res: any = await ApiService.createPaymentIntent({
        orderType: "PROJECT_DONATION",
        projectId: project.id,
        amount: Number(parsedAmountUsd.toFixed(2)),
        currency: "USD",
        provider: "PAYM",
        paymentMethod,
        phoneNumber: phoneNumber.trim() || undefined,
        description: `Donation to Project: ${project.projectName}`,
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
            "Approve the USSD prompt on your phone, then click Verify Donation.",
        });
      }
    } catch (err: any) {
      setDonationError(translate(err?.message || "Failed to initialize Pay'm donation.", getCurrentLanguage()));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyUssdDonation = async () => {
    if (!pendingUssd?.referenceId) return;
    setVerifyingUssd(true);
    setDonationError("");
    try {
      const verifyRes: any = await ApiService.verifyPayment(pendingUssd.referenceId, undefined, "PAYM");
      if (verifyRes?.isPaid || verifyRes?.status === "PAID") {
        setDonationConfirmed({
          referenceId: pendingUssd.referenceId,
          amountUsd: Number(parsedAmountUsd.toFixed(2)),
        });
        setPendingUssd(null);
        setDonationAmount("");
      } else {
        setDonationError(
          translate(
            "Payment is still pending confirmation on your phone. Please complete the prompt and verify again.",
            getCurrentLanguage(),
          ),
        );
      }
    } catch (err: any) {
      setDonationError(translate(err?.message || "Donation verification failed.", getCurrentLanguage()));
    } finally {
      setVerifyingUssd(false);
    }
  };

  return (
    <main style={{ paddingTop: 110, paddingBottom: 80 }}>
      <section className="section" style={{ maxWidth: 1100, margin: "0 auto" }}>
        <Link
          to="/projects"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: "var(--crimson)",
            marginBottom: 24,
          }}
        >
          ← Back to pitching projects
        </Link>

        {/* Hero Card */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 32,
            alignItems: "center",
            background: "#fff",
            border: "1px solid #eae5db",
            borderRadius: 16,
            padding: 28,
            marginBottom: 28,
          }}
        >
          <div
            style={{
              height: 280,
              background: "#ffffff",
              border: "1px solid #f0ebe1",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 24,
              position: "relative",
            }}
          >
            {project.imageUrl ? (
              <img
                src={project.imageUrl}
                alt={project.projectName}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <Lightbulb size={56} color="var(--crimson)" />
            )}
            <span
              style={{
                position: "absolute",
                left: 14,
                bottom: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#f8f5ef",
                border: "1px solid #e7ded2",
                padding: "6px 10px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 600,
                color: "var(--midnight)",
              }}
            >
              <ShieldCheck size={14} color="#137333" /> {String(project.status || "approved").toUpperCase()} PITCH
            </span>
          </div>

          <div>
            <small
              style={{
                color: "var(--crimson)",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                display: "block",
                marginBottom: 8,
              }}
            >
              {project.industry} · {String(project.developmentStage || "mvp").replace(/_/g, " ")}
            </small>
            <h1 style={{ fontSize: "clamp(28px, 4vw, 42px)", margin: "0 0 10px", color: "var(--midnight)" }}>
              {project.projectName}
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", fontSize: 14, color: "#555", marginBottom: 14 }}>
              <span>
                Founder: <b>{project.founderName}</b>
              </span>
              {project.companyName && project.companyName !== project.projectName && (
                <span>
                  Company: <b>{project.companyName}</b>
                </span>
              )}
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <MapPin size={14} color="var(--crimson)" /> {project.city || "Port-au-Prince"}, Haiti
              </span>
            </div>
            <p style={{ fontSize: 15.5, lineHeight: 1.65, color: "#444", margin: "0 0 20px" }}>
              {project.businessDescription}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
              <div style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 10, padding: "10px 16px" }}>
                <small style={{ display: "block", fontSize: 11, color: "#777", textTransform: "uppercase" }}>Capital Requested</small>
                <b style={{ fontSize: 18, color: "var(--midnight)" }}>
                  ${Number(project.investmentRequestedUsd || 0).toLocaleString()} USD
                </b>
              </div>
              <div style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 10, padding: "10px 16px" }}>
                <small style={{ display: "block", fontSize: 11, color: "#777", textTransform: "uppercase" }}>Financing</small>
                <b style={{ fontSize: 16, color: "var(--crimson)", textTransform: "capitalize" }}>
                  {String(project.financingPreference || "equity").replace(/_/g, " ")}
                </b>
              </div>
              {safeVideoUrl && (
                <a href={safeVideoUrl} target="_blank" rel="noopener noreferrer" className="button small">
                  Watch Pitch Video <ArrowRight size={15} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
          <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 14, padding: 22 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 17, color: "var(--midnight)" }}>The Problem</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#444" }}>{project.problem}</p>
          </div>
          <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 14, padding: 22 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 17, color: "var(--midnight)" }}>Proposed Solution</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#444" }}>{project.proposedSolution}</p>
          </div>
          <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 14, padding: 22 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 17, color: "var(--midnight)" }}>Target Market</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#444" }}>{project.targetMarket}</p>
          </div>
          <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 14, padding: 22 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 17, color: "var(--midnight)" }}>Revenue Model</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#444" }}>{project.revenueModel}</p>
          </div>
          <div style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 14, padding: 22 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 17, color: "var(--midnight)" }}>Use of Funds</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#444" }}>{project.useOfFunds}</p>
          </div>
          {(project.achievements || project.teamSummary) && (
            <div style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 14, padding: 22 }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 17, color: "var(--midnight)" }}>Traction & Team</h3>
              {project.achievements && (
                <p style={{ margin: "0 0 8px", fontSize: 14, lineHeight: 1.6, color: "#444" }}>
                  <b>Traction:</b> {project.achievements}
                </p>
              )}
              {project.teamSummary && (
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#444" }}>
                  <b>Team:</b> {project.teamSummary}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Donate to This Project via Pay'm (USD Only, Login Required) */}
        <div
          style={{
            marginTop: 32,
            background: "#fff",
            border: "1px solid #e7ded2",
            borderRadius: 16,
            padding: 28,
            boxShadow: "0 10px 30px rgba(11, 32, 57, 0.05)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Heart size={20} color="var(--crimson)" />
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "var(--crimson)", textTransform: "uppercase" }}>
              SUPPORT THIS VENTURE
            </span>
          </div>
          <h2 style={{ margin: "0 0 8px", fontSize: 24, color: "var(--midnight)" }}>
            Donate to {project.projectName}
          </h2>
          <p style={{ margin: "0 0 20px", fontSize: 14.5, color: "#555", lineHeight: 1.6 }}>
            Back this Haitian enterprise directly in USD via Pay'm. All completed donations are logged transparently in the HBS Admin financial ledger.
          </p>

          {!currentUser ? (
            <div
              style={{
                background: "#faf8f5",
                border: "1px solid #e7ded2",
                borderRadius: 12,
                padding: 22,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Lock size={22} color="var(--crimson)" />
                <div>
                  <b style={{ display: "block", fontSize: 15, color: "var(--midnight)" }}>Sign in required to make a donation</b>
                  <small style={{ color: "#666", fontSize: 13 }}>
                    For payment security, you must be signed in to your HBS account before initiating a Pay'm transaction.
                  </small>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link to="/signin" className="button small">
                  Sign in to Donate <ArrowRight size={15} />
                </Link>
                <Link to="/signup" className="button small outline">
                  Create Account
                </Link>
              </div>
            </div>
          ) : donationConfirmed ? (
            <div style={{ padding: 24, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, textAlign: "center" }}>
              <CheckCircle2 size={42} color="#15803d" style={{ margin: "0 auto 10px" }} />
              <h3 style={{ margin: "0 0 6px", color: "#166534" }}>Thank You for Your Donation!</h3>
              <p style={{ margin: "0 0 14px", fontSize: 14, color: "#15803d" }}>
                Your <b>${donationConfirmed.amountUsd.toFixed(2)} USD</b> contribution to <b>{project.projectName}</b> is confirmed (Ref: {donationConfirmed.referenceId}).
              </p>
              <button
                type="button"
                className="button small outline"
                onClick={() => setDonationConfirmed(null)}
              >
                Make Another Donation
              </button>
            </div>
          ) : pendingUssd ? (
            <div style={{ padding: 22, background: "#faf8f5", border: "1px solid #e7ded2", borderRadius: 12, textAlign: "center" }}>
              <RefreshCw size={28} color="var(--crimson)" style={{ margin: "0 auto 8px" }} />
              <b style={{ display: "block", fontSize: 16, color: "var(--midnight)", marginBottom: 6 }}>
                Confirm Mobile Money Prompt on Your Phone
              </b>
              <p style={{ fontSize: 13.5, color: "#555", margin: "0 0 12px" }}>{pendingUssd.instructions}</p>
              {donationError && (
                <p style={{ color: "#c5221f", fontSize: 13, marginBottom: 10 }}>{donationError}</p>
              )}
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="button small"
                  disabled={verifyingUssd}
                  onClick={handleVerifyUssdDonation}
                >
                  {verifyingUssd ? "Verifying…" : "Verify Donation"}
                </button>
                <button
                  type="button"
                  className="button small outline"
                  onClick={() => {
                    setPendingUssd(null);
                    setDonationError("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDonateSubmit} style={{ display: "grid", gap: 16 }}>
              {donationError && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 12px", borderRadius: 8, fontSize: 13 }}>
                  <AlertCircle size={16} />
                  <span>{donationError}</span>
                </div>
              )}

              <div className="form-grid-2">
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 5 }}>
                    Donation Amount (USD $) *
                  </label>
                  <div style={{ position: "relative" }}>
                    <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontWeight: 700, color: "var(--midnight)" }}>
                      $
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      step="0.01"
                      required
                      placeholder="Enter amount in USD"
                      value={donationAmount}
                      onChange={(e) => {
                        setDonationAmount(e.target.value);
                        setDonationError("");
                      }}
                      style={{ width: "100%", padding: "11px 52px 11px 28px", borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box", fontWeight: 600 }}
                    />
                    <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 700, color: "#666" }}>
                      USD
                    </span>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 5 }}>
                    Pay'm Payment Method *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => {
                      setPaymentMethod(e.target.value);
                      setDonationError("");
                    }}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  >
                    <option value="moncash">Pay'm — MonCash (Mobile Money)</option>
                    <option value="moncash_ussd">Pay'm — MonCash USSD (Direct Phone)</option>
                    <option value="natcash">Pay'm — NatCash (Mobile Money)</option>
                    <option value="natcash_ussd">Pay'm — NatCash USSD (Direct Phone)</option>
                    <option value="carte">Pay'm — Card (Square in USD)</option>
                  </select>
                </div>
              </div>

              <PaymentMethodHint method={paymentMethod} />

              {(paymentMethod === "moncash_ussd" || paymentMethod === "natcash_ussd" || paymentMethod === "natcash") && (
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 5 }}>
                    Mobile Money Number {paymentMethod === "moncash_ussd" || paymentMethod === "natcash_ussd" ? "*" : "(Recommended for NatCash USSD fallback)"}
                  </label>
                  <input
                    required={paymentMethod === "moncash_ussd" || paymentMethod === "natcash_ussd"}
                    placeholder="Phone number (8 digits or 509XXXXXXXX)"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              )}

              {isLocalPaymMethod && isValidAmount && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "9px 12px", borderRadius: 8, fontSize: 12.5 }}>
                  <span style={{ color: "#166534", fontWeight: 600 }}>
                    Billed in USD · Real-Time Conversion: ~HTG {Math.round(parsedAmountUsd * exchangeRate).toLocaleString()} (@ 1 USD = {exchangeRate.toFixed(2)} HTG)
                  </span>
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#666" }}>
                  <ShieldCheck size={15} color="var(--crimson)" />
                  Authenticated Pay'm checkout · Signed in as {currentUser.email}
                </span>
                <button type="submit" className="button" disabled={submitting}>
                  {submitting
                    ? "Connecting to Pay'm…"
                    : isValidAmount
                      ? `Donate $${parsedAmountUsd.toFixed(2)} USD via Pay'm`
                      : "Donate via Pay'm"}{" "}
                  {!submitting && <ArrowRight size={16} />}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
