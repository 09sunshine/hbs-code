import React, { useState, useEffect } from "react";
import { Sparkles, CalendarDays, MapPin, Ticket, CheckCircle2, ArrowRight, CreditCard, ShieldCheck, AlertCircle, RefreshCw, Search } from "lucide-react";
import { ApiService } from "../services/api.service";
import { PaymentMethodHint } from "../components/PaymentMethodHint";

import { formatLocalizedDateTime, getCurrentLanguage, translate, useLanguage } from "../i18n";

export function ExperiencesPage() {
  const { language } = useLanguage();
  const [experiences, setExperiences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [selectedExp, setSelectedExp] = useState<any | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookedPass, setBookedPass] = useState<any | null>(null);
  const [pendingUssd, setPendingUssd] = useState<any | null>(null);
  const [paymentError, setPaymentError] = useState<{ message: string; code?: string; requiresPhoneForUssd?: boolean } | null>(null);
  const [verifyingUssd, setVerifyingUssd] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("moncash");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    let mounted = true;
    ApiService.getExperiences()
      .then((res: any) => {
        if (mounted && Array.isArray(res)) setExperiences(res);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleBook = async (e: React.FormEvent, overrideMethod?: string) => {
    e.preventDefault();
    if (!selectedExp) return;
    const activeMethod = overrideMethod || paymentMethod;
    setBookingLoading(true);
    setPaymentError(null);
    try {
      const res: any = await ApiService.bookExperience({
        experienceId: selectedExp.id || selectedExp.slug,
        paymentMethod: activeMethod,
        phoneNumber: phone || undefined,
      });

      const refId = res?.referenceId;
      if (refId) {
        sessionStorage.setItem("hbs_last_payment_ref", refId);
      }

      if (res?.payment?.redirectUrl) {
        window.location.assign(res.payment.redirectUrl);
        return;
      }

      if (res?.payment?.isUssd) {
        setPendingUssd({
          referenceId: refId,
          transactionId: res.payment.transactionId,
          ussdInstructions: res.payment.ussdInstructions,
          bookingReference: res.bookingReference,
        });
        return;
      }

      if (res?.status === "CONFIRMED" || res?.orderStatus === "PAID") {
        setBookedPass(res);
      } else {
        setPendingUssd({
          referenceId: refId,
          transactionId: res?.payment?.transactionId,
          ussdInstructions: "Complete your payment to unlock this VIP pass.",
          bookingReference: res?.bookingReference,
        });
      }
    } catch (err: any) {
      setPaymentError({
        message: err.message || "Failed to initialize experience payment.",
        code: err.code,
        requiresPhoneForUssd: Boolean(err.details?.requiresPhoneForUssd),
      });
    } finally {
      setBookingLoading(false);
    }
  };

  const handleVerifyPendingPass = async () => {
    if (!pendingUssd?.referenceId) return;
    setVerifyingUssd(true);
    setPaymentError(null);
    try {
      const verifyRes: any = await ApiService.verifyPayment(pendingUssd.referenceId, pendingUssd.transactionId);
      if (verifyRes?.isPaid) {
        setBookedPass({
          ticketCode: pendingUssd.bookingReference,
          referenceId: pendingUssd.referenceId,
        });
        setPendingUssd(null);
      } else if (verifyRes?.status === "FAILED") {
        setPaymentError({ message: "Payment failed or was cancelled. Please retry with another payment method." });
        setPendingUssd(null);
      } else {
        setPaymentError({ message: "Payment is still PENDING confirmation. Complete your mobile prompt and try verifying again." });
      }
    } catch (err: any) {
      setPaymentError({ message: err.message || "Unable to verify payment status right now." });
    } finally {
      setVerifyingUssd(false);
    }
  };

  const filteredExperiences = experiences.filter((exp) => {
    const matchesType = typeFilter === "ALL" || String(exp.type || "").toUpperCase() === typeFilter;
    if (!matchesType) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [exp.title, exp.description, exp.venueName, exp.address, exp.type]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 34 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          CURATED ACCESS & EXCLUSIVE EXPERIENCES
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          VIP Dinners, After-Parties & Masterclasses.
        </h1>
        <p style={{ maxWidth: 720, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          Summit general admission gives access to exhibition floors and public panels. Premium masterclasses, executive founder dinners, and the official summit after-party require discrete VIP entitlements.
        </p>
      </div>

      {/* Search & Category Filter */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div className="search" style={{ flex: "1 1 260px", maxWidth: 400, background: "#fff", borderRadius: 10 }}>
          <Search size={17} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search VIP experiences, venues..."
            aria-label="Search experiences"
          />
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            ["ALL", "All Experiences"],
            ["VIP_DINNER", "VIP Dinners"],
            ["AFTER_PARTY", "After-Parties"],
            ["MASTERCLASS", "Masterclasses"],
            ["LOUNGE", "VIP Lounge"],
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

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton-card" style={{ minHeight: 260 }} />
          ))}
        </div>
      ) : filteredExperiences.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {filteredExperiences.map((exp) => (
            <div
              key={exp.id || exp.slug}
              style={{
                background: "#fff",
                border: "1px solid #eae5db",
                borderRadius: 16,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span
                    style={{
                      background: exp.type === "AFTER_PARTY" ? "rgba(128, 0, 32, 0.1)" : "rgba(10, 17, 40, 0.08)",
                      color: exp.type === "AFTER_PARTY" ? "var(--crimson)" : "var(--midnight)",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 12,
                      textTransform: "uppercase",
                    }}
                  >
                    {exp.type?.replace("_", " ")}
                  </span>
                  <span style={{ fontSize: 12, color: "#666" }}>Capacity: {exp.capacity}</span>
                </div>

                <h3 style={{ fontSize: 20, margin: "4px 0 8px", color: "var(--midnight)" }}>
                  {exp.title}
                </h3>
                <p style={{ fontSize: 13, color: "#666", lineHeight: 1.5, marginBottom: 16 }}>
                  {exp.description}
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13, color: "#555", margin: "14px 0" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <MapPin size={16} style={{ color: "var(--crimson)" }} />
                    <span>{exp.venueName} · {exp.address}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <CalendarDays size={16} style={{ color: "var(--crimson)" }} />
                    <span>{formatLocalizedDateTime(new Date(exp.scheduledAt), language)}</span>
                  </div>
                </div>
              </div>

              <div style={{ borderTop: "1px solid #f0ede6", paddingTop: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <small style={{ display: "block", color: "#888", fontSize: 11, textTransform: "uppercase" }}>Price per person</small>
                  <b style={{ fontSize: 22, color: "var(--midnight)" }}>${exp.priceUsd} USD</b>
                </div>
                <button
                  className="button small"
                  onClick={() => {
                    setSelectedExp(exp);
                    setBookedPass(null);
                    setPendingUssd(null);
                    setPaymentError(null);
                  }}
                >
                  Reserve Pass <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 16, border: "1px solid #eae5db" }}>
          <Sparkles size={40} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
          <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>No matching VIP experiences found</h3>
          <button
            type="button"
            className="button small outline"
            onClick={() => {
              setSearchQuery("");
              setTypeFilter("ALL");
            }}
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Booking Modal */}
      {selectedExp && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(6px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setSelectedExp(null)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 20,
              maxWidth: 520,
              width: "100%",
              padding: 32,
              boxShadow: "0 25px 60px rgba(0,0,0,0.25)",
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {bookedPass ? (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={54} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
                  VIP Pass Issued!
                </h3>
                <p style={{ color: "#666", fontSize: 14, margin: "0 0 18px" }}>
                  Your cryptographic access pass for <b>{selectedExp.title}</b> is active.
                </p>

                <div style={{ background: "#faf8f5", borderRadius: 12, padding: 18, border: "1px solid #eae5db", display: "inline-block", margin: "0 auto 20px" }}>
                  <div style={{ fontSize: 12, color: "#888", textTransform: "uppercase", letterSpacing: "0.08em" }}>Pass Ticket Code</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "var(--crimson)", letterSpacing: 2, margin: "4px 0" }}>
                    {bookedPass.ticketCode}
                  </div>
                  <div style={{ fontSize: 11, color: "#666" }}>HMAC Cryptographically Verified Entitlement</div>
                </div>

                <button className="button" onClick={() => setSelectedExp(null)} style={{ width: "100%", justifyContent: "center" }}>
                  Done & View Workspace
                </button>
              </div>
            ) : pendingUssd ? (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <RefreshCw size={40} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: 20, margin: "0 0 8px", color: "var(--midnight)" }}>
                  Confirm Mobile Money Prompt
                </h3>
                <p style={{ color: "#555", fontSize: 13, lineHeight: 1.5, margin: "0 0 14px" }}>
                  {pendingUssd.ussdInstructions}
                </p>
                <div style={{ background: "#faf8f5", borderRadius: 10, padding: "10px 14px", border: "1px solid #eae5db", fontSize: 12, marginBottom: 14 }}>
                  Reference: <b>{pendingUssd.referenceId}</b> · Status: <b>PENDING</b>
                </div>
                {paymentError && (
                  <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 12, textAlign: "left" }}>
                    {paymentError.message}
                  </div>
                )}
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    className="button outline"
                    onClick={() => setPendingUssd(null)}
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    Switch Method
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled={verifyingUssd}
                    onClick={handleVerifyPendingPass}
                    style={{ flex: 2, justifyContent: "center" }}
                  >
                    {verifyingUssd ? "Checking…" : "Verify Payment Now"}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 12, marginBottom: 18 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
                    Checkout & Entitlement Issuance
                  </span>
                  <h3 style={{ fontSize: 20, margin: "4px 0 0", color: "var(--midnight)" }}>
                    {selectedExp.title}
                  </h3>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", background: "#faf8f5", padding: "12px 16px", borderRadius: 10, marginBottom: 18 }}>
                  <span style={{ color: "#555", fontSize: 14 }}>Authoritative Price:</span>
                  <b style={{ color: "var(--midnight)", fontSize: 16 }}>${selectedExp.priceUsd} USD</b>
                </div>

                {paymentError && (
                  <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: 12, marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 8, color: "#991b1b", fontSize: 13 }}>
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{paymentError.message}</span>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="button small"
                        onClick={() => { setPaymentMethod("moncash"); setPaymentError(null); }}
                      >
                        Switch to MonCash
                      </button>
                      <button
                        type="button"
                        className="button small outline"
                        onClick={() => { setPaymentMethod("paypal"); setPaymentError(null); }}
                      >
                        Switch to PayPal
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleBook} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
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
                          onClick={() => { setPaymentMethod(id); setPaymentError(null); }}
                          style={{
                            border: paymentMethod === id ? "2px solid var(--crimson)" : "1px solid #ccc",
                            background: paymentMethod === id ? "#faf8f5" : "#fff",
                            borderRadius: 8,
                            padding: 10,
                            cursor: "pointer",
                            fontSize: 12,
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

                  {(paymentMethod === "moncash" || paymentMethod === "moncash_ussd" || paymentMethod === "natcash" || paymentMethod === "natcash_ussd") && (
                    <div>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                        Mobile Money Number {paymentMethod === "natcash_ussd" || paymentMethod === "moncash_ussd" ? "(Required)" : "(Recommended for NatCash USSD fallback)"}
                      </label>
                      <input
                        required={paymentMethod === "natcash_ussd" || paymentMethod === "moncash_ussd" || Boolean(paymentError?.requiresPhoneForUssd)}
                        placeholder="+509 XXXX XXXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                      />
                    </div>
                  )}

                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#777", marginTop: 4 }}>
                    <ShieldCheck size={16} style={{ color: "var(--crimson)" }} />
                    <span>Server-side verified pricing & anti-tamper enforcement</span>
                  </div>

                  <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                    <button
                      type="button"
                      className="button outline"
                      onClick={() => setSelectedExp(null)}
                      style={{ flex: 1, justifyContent: "center" }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="button"
                      disabled={bookingLoading}
                      style={{ flex: 2, justifyContent: "center" }}
                    >
                      {bookingLoading ? "Authorizing Payment…" : `Pay $${selectedExp.priceUsd} USD`}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
