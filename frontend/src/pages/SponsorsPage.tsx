import React, { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, ArrowRight, Sparkles, DollarSign, ExternalLink } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";
import { ImageUploaderField, safeExternalUrl, usePublicDirectorySync } from "../components/ImageUploaderField";

export function SponsorsPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedTier, setSelectedTier] = useState<string>("PLATINUM_SPONSOR");
  const [publishedSponsors, setPublishedSponsors] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    tierName: "Platinum Sponsor ($15,000 USD)",
    customProposalRequested: false,
    budgetUsd: 15000,
    brandingAssetsUrl: "",
    logoUrl: "",
  });

  const loadSponsors = useCallback(async (forceRefresh = false) => {
    try {
      const res: any = await ApiService.getApprovedSponsors(forceRefresh);
      if (Array.isArray(res)) setPublishedSponsors(res);
    } catch {}
  }, []);

  useEffect(() => {
    loadSponsors(true);
  }, [loadSponsors]);

  usePublicDirectorySync(() => loadSponsors(true));

  const packages = [
    {
      tier: "TITLE_SPONSOR",
      name: "Title Sponsor (Official Presenting Partner)",
      price: "$25,000 USD",
      priceNum: 25000,
      badge: "Exclusive (1 Available)",
      description: "Highest level of brand integration with official summit co-naming, island exhibition pavilion, and opening keynote address.",
      benefits: [
        "Official 'Presented by [Your Brand]' in all marketing",
        "10 VIP All-Access Roadshow passes across Haiti",
        "Exclusive Island Pavilion (6m x 6m) prime center",
        "15-Minute Main Stage Opening Keynote address",
        "Full-page feature in national Summit Program",
        "Dedicated corporate interview in HBS Stories",
      ],
    },
    {
      tier: "PLATINUM_SPONSOR",
      name: "Platinum Sponsor",
      price: "$15,000 USD",
      priceNum: 15000,
      badge: "Premier Leadership",
      description: "Executive branding, prime exhibition corner booth, and senior leadership panel placement across roadshow summits.",
      benefits: [
        "Prominent logo placement on main stage backdrop",
        "6 VIP All-Access Roadshow passes",
        "Prime Corner Exhibition Booth (4m x 3m)",
        "Executive seat on flagship economic panel",
        "Half-page feature in official Summit Program",
        "Social media spotlight campaign (50k+ reach)",
      ],
    },
    {
      tier: "GOLD_SPONSOR",
      name: "Gold Sponsor",
      price: "$10,000 USD",
      priceNum: 10000,
      badge: "Strategic Partner",
      description: "Strategic commercial alignment with dedicated standard plus booth and official B2B deal room sponsorship credit.",
      benefits: [
        "Gold logo placement on website and venue signage",
        "4 VIP All-Access passes",
        "Standard Plus Exhibition Booth (3m x 3m)",
        "Co-branding of the official B2B Deal Lounge",
        "Quarter-page feature in Summit Program",
      ],
    },
    {
      tier: "SILVER_SPONSOR",
      name: "Silver Sponsor",
      price: "$5,000 USD",
      priceNum: 5000,
      badge: "Corporate Patron",
      description: "Ideal for growing enterprises seeking nationwide brand exposure and qualified commercial foot traffic.",
      benefits: [
        "Silver logo placement on event materials",
        "2 VIP passes + 4 General Admission passes",
        "Standard Exhibition Booth (3m x 3m)",
        "Directory profile in HBS Business Guide",
      ],
    },
    {
      tier: "BRONZE_SPONSOR",
      name: "Bronze Sponsor",
      price: "$2,500 USD",
      priceNum: 2500,
      badge: "Supporter",
      description: "Entry-level institutional patron supporting Haitian entrepreneurship and local business empowerment.",
      benefits: [
        "Bronze logo placement on sponsor wall",
        "2 General Admission passes",
        "Listing in official HBS printed directory",
      ],
    },
    {
      tier: "CITY_SPONSOR",
      name: "City Sponsor (Host City Partner)",
      price: "$3,500 USD",
      priceNum: 3500,
      badge: "Regional Focus",
      description: "Exclusive sponsorship for a specific host city (Cap-Haïtien, Port-au-Prince, Les Cayes, Gonaïves, Jacmel, etc.).",
      benefits: [
        "City edition headline banner integration",
        "3 VIP passes for the local summit edition",
        "Host city opening remarks slot",
        "Preferred localized exhibition space",
      ],
    },
    {
      tier: "YOUTH_SPONSOR",
      name: "Youth Entrepreneurship Sponsor",
      price: "$4,000 USD",
      priceNum: 4000,
      badge: "Empowerment",
      description: "Funds student access grants, youth founder pitch competitions, and vocational workshops.",
      benefits: [
        "Naming rights to the HBS Youth Innovation Track",
        "Judge seat on the Youth Pitch Competition",
        "Branded grant awards presented on main stage",
      ],
    },
    {
      tier: "INNOVATION_SPONSOR",
      name: "Innovation & Tech Pavilion Sponsor",
      price: "$3,000 USD",
      priceNum: 3000,
      badge: "Technology",
      description: "Showcase partner for the digital innovation pavilion, fintech startups, and renewable tech demonstrations.",
      benefits: [
        "Naming credit for the Tech Demo Stage",
        "Demo slot for digital solutions and services",
        "Tech track marketing integration",
      ],
    },
  ];

  const handleSelectPackage = (pkg: any) => {
    setSelectedTier(pkg.tier);
    setFormData({
      ...formData,
      tierName: `${pkg.name} (${pkg.price})`,
      budgetUsd: pkg.priceNum,
    });
    // Scroll down to form
    const el = document.getElementById("sponsor-form");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await ApiService.applySponsor(formData);
      setSubmitted(true);
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit sponsorship application.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 44 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          COMMERCIAL SPONSORSHIP PACKAGES
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Align Your Brand with Haitian Economic Growth.
        </h1>
        <p style={{ maxWidth: 740, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS sponsorship delivers unmatched brand equity, executive B2B networking, and direct visibility across 10 major Haitian cities and diaspora investor channels.
        </p>
      </div>

      {/* Package Cards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24, marginBottom: 56 }}>
        {packages.map((pkg) => {
          const isSelected = selectedTier === pkg.tier;
          return (
            <div
              key={pkg.tier}
              style={{
                background: isSelected ? "#faf8f5" : "#fff",
                border: isSelected ? "2px solid var(--crimson)" : "1px solid #eae5db",
                borderRadius: 16,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: isSelected ? "0 8px 30px rgba(128, 0, 32, 0.12)" : "0 4px 15px rgba(0,0,0,0.02)",
                position: "relative",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
                    {pkg.badge}
                  </span>
                  {isSelected && (
                    <span style={{ background: "var(--crimson)", color: "#fff", fontSize: 11, padding: "2px 8px", borderRadius: 10, fontWeight: 700 }}>
                      Selected
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: 19, margin: "4px 0", color: "var(--midnight)" }}>
                  {pkg.name}
                </h3>
                <div style={{ fontSize: 24, fontWeight: 800, color: "var(--midnight)", margin: "10px 0" }}>
                  {pkg.price}
                </div>
                <p style={{ fontSize: 13, color: "#666", lineHeight: 1.5, marginBottom: 16 }}>
                  {pkg.description}
                </p>

                <div style={{ borderTop: "1px solid #f0ede6", paddingTop: 14, marginBottom: 16 }}>
                  <b style={{ fontSize: 12, textTransform: "uppercase", color: "var(--midnight)", display: "block", marginBottom: 8 }}>
                    Package Deliverables:
                  </b>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "#555" }}>
                    {pkg.benefits.map((b, i) => (
                      <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
                        <CheckCircle2 size={14} style={{ color: "var(--crimson)", flexShrink: 0, marginTop: 2 }} />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                className={`button small ${isSelected ? "" : "outline"}`}
                onClick={() => handleSelectPackage(pkg)}
                style={{ width: "100%", justifyContent: "center" }}
              >
                {isSelected ? "Package Selected" : "Select Package"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Published Corporate Sponsors Showcase (Synced Live with Admin) */}
      {publishedSponsors.length > 0 && (
        <div style={{ marginBottom: 48 }}>
          <h2 style={{ textAlign: "center", fontSize: 24, margin: "0 0 20px", color: "var(--midnight)" }}>
            Official Summit Sponsors
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 18 }}>
            {publishedSponsors.map((sp: any, i: number) => {
              const safeSite = safeExternalUrl(sp.websiteUrl);
              return (
                <div
                  key={sp.id || i}
                  style={{
                    background: "#fff",
                    border: "1px solid #eae5db",
                    borderRadius: 14,
                    padding: 18,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "center",
                    gap: 10,
                  }}
                >
                  {(sp.logoUrl || sp.brandingAssetsUrl) ? (
                    <img
                      src={sp.logoUrl || sp.brandingAssetsUrl}
                      alt={sp.companyName}
                      style={{ height: 64, maxWidth: "100%", objectFit: "contain" }}
                    />
                  ) : (
                    <div style={{ width: 54, height: 54, borderRadius: 12, background: "#0a1128", color: "#d4af37", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18 }}>
                      {String(sp.companyName || "S").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <b style={{ fontSize: 15, color: "var(--midnight)" }}>{sp.companyName}</b>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
                    {sp.tierName}
                  </span>
                  {safeSite && (
                    <a href={safeSite} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "var(--midnight)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      Website <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sponsorship Application Form */}
      <div id="sponsor-form" style={{ maxWidth: 760, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "36px 32px", border: "1px solid #eae5db" }}>
        {submitted ? (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
            <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>Sponsorship Application Submitted</h2>
            <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
              Thank you for your interest in sponsoring HBS. An executive sponsorship director will reach out within 24 hours with package confirmation, agreement documentation, and wire transfer/card instructions.
            </p>
            <button className="button" onClick={() => setSubmitted(false)}>
              Submit Another Inquiry
            </button>
          </div>
        ) : (
          <>
            <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 16, marginBottom: 24 }}>
              <h2 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
                Apply for Corporate Sponsorship
              </h2>
              <p style={{ color: "#666", fontSize: 14, margin: 0 }}>
                Selected Tier: <b>{formData.tierName}</b>. Fill in your corporate details to confirm package reservation or request a tailored proposal.
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="form-grid-2">
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Company / Organization Name</label>
                  <input
                    required
                    placeholder="e.g. Banque Nationale de Crédit"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Contact Person Name & Title</label>
                  <input
                    required
                    placeholder="Full name & title"
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Executive Email</label>
                  <input
                    type="email"
                    required
                    placeholder="executive@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Direct Telephone / WhatsApp</label>
                  <input
                    required
                    placeholder="+509 XXXX XXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div className="form-grid-2-1">
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Sponsorship Package Tier</label>
                  <input
                    required
                    value={formData.tierName}
                    onChange={(e) => setFormData({ ...formData, tierName: e.target.value })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Budget (USD $)</label>
                  <input
                    type="number"
                    value={formData.budgetUsd}
                    onChange={(e) => setFormData({ ...formData, budgetUsd: Number(e.target.value) })}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <ImageUploaderField
                label="Company Logo"
                hint="Upload your official corporate logo (PNG, JPG, JPEG, WebP, max 2MB)."
                value={formData.logoUrl}
                onChange={(url) => setFormData({ ...formData, logoUrl: url, brandingAssetsUrl: url || formData.brandingAssetsUrl })}
                purpose="sponsor-logo"
                shape="logo"
              />

              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Company Branding Assets / Logo URL</label>
                <input
                  placeholder="https://company.com/logo.png or Google Drive link"
                  value={formData.brandingAssetsUrl}
                  onChange={(e) => setFormData({ ...formData, brandingAssetsUrl: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "6px 0" }}>
                <input
                  type="checkbox"
                  id="customProp"
                  checked={formData.customProposalRequested}
                  onChange={(e) => setFormData({ ...formData, customProposalRequested: e.target.checked })}
                  style={{ width: 16, height: 16 }}
                />
                <label htmlFor="customProp" style={{ fontSize: 13, color: "#444", cursor: "pointer" }}>
                  Request a customized corporate proposal incorporating specific CSR or trade priorities
                </label>
              </div>

              <button
                type="submit"
                className="button"
                disabled={loading}
                style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
              >
                {loading ? "Submitting Application…" : "Submit Sponsorship Application"} {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
