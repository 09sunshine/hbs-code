import React, { useState } from "react";
import { Link } from "react-router-dom";
import { HeartHandshake, CheckCircle2, ArrowRight, ShieldCheck, Award, Users, Clock, Sparkles } from "lucide-react";
import { ApiService } from "../services/api.service";
import { getCurrentLanguage, translate } from "../i18n";
import { ImageUploaderField } from "../components/ImageUploaderField";

export function VolunteerPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    cityOfResidence: "Cap-Haïtien",
    preferredCity: "Cap-Haïtien",
    skills: "",
    experience: "",
    languages: ["fr", "ht"],
    preferredRoles: ["reception", "checkin"],
    availability: "Available for both summit days (Full time)",
    motivation: "",
    cvUrl: "",
    photoUrl: "",
  });

  const availableRoles = [
    { id: "coordination", title: "Event Coordination", desc: "Assist stage managers, coordinate session timing, and support main hall proceedings." },
    { id: "reception", title: "Guest Reception & Protocol", desc: "Welcome VIPs, dignitaries, international delegations, and guide attendee traffic." },
    { id: "checkin", title: "Registration & Badge Check-in", desc: "Scan cryptographic QR tickets, distribute official attendee passes, and verify entry." },
    { id: "exhibitor_support", title: "Exhibitor Support", desc: "Assist company booths with setup, technical amenities, and booth visitor inquiries." },
    { id: "speaker_assistance", title: "Speaker Assistance", desc: "Guide keynote speakers, manage presentation slides, and coordinate stage microphones." },
    { id: "logistics", title: "Logistics & Operations", desc: "Manage materials distribution, signage, seating arrangements, and equipment inventory." },
    { id: "media", title: "Photography & Social Media", desc: "Capture summit highlights, photograph founder interviews, and publish live roadshow updates." },
    { id: "tech", title: "Technical Support & IT", desc: "Support audiovisual equipment, live streaming feeds, power stations, and WiFi coverage." },
    { id: "translation", title: "Translation & Language Concierge", desc: "Provide real-time Haitian Creole, French, and English assistance for international delegates." },
  ];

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

  const handleRoleToggle = (roleId: string) => {
    setFormData((prev) => {
      const exists = prev.preferredRoles.includes(roleId);
      return {
        ...prev,
        preferredRoles: exists
          ? prev.preferredRoles.filter((r) => r !== roleId)
          : [...prev.preferredRoles, roleId],
      };
    });
  };

  const handleLanguageToggle = (lang: string) => {
    setFormData((prev) => {
      const exists = prev.languages.includes(lang);
      return {
        ...prev,
        languages: exists
          ? prev.languages.filter((l) => l !== lang)
          : [...prev.languages, lang],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.preferredRoles.length === 0) {
      alert(translate("Please select at least one preferred volunteer role.", getCurrentLanguage()));
      return;
    }
    setLoading(true);
    try {
      await ApiService.applyVolunteer(formData);
      setSubmitted(true);
    } catch (err: any) {
      alert(translate(err.message || "Failed to submit volunteer application.", getCurrentLanguage()));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 44 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          COMMUNITY & YOUTH EMPOWERMENT
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          Become an HBS National Summit Volunteer.
        </h1>
        <p style={{ maxWidth: 720, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          Join the operational backbone of the Haitian Business Summit. Gain hands-on leadership experience, build relationships with top executives, and contribute to Haiti's most ambitious economic roadshow.
        </p>
        <div style={{ marginTop: 18 }}>
          <Link to="/volunteers" className="button small outline">
            View Confirmed Volunteers <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* Volunteer Benefits Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20, marginBottom: 50 }}>
        <div style={{ background: "#faf8f5", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
          <Award size={28} style={{ color: "var(--crimson)", marginBottom: 12 }} />
          <h4 style={{ margin: "0 0 6px", fontSize: 17, color: "var(--midnight)" }}>Official HBS Certificate</h4>
          <p style={{ margin: 0, fontSize: 13, color: "#666", lineHeight: 1.5 }}>
            Receive an accredited Certificate of Event Leadership signed by the HBS National Board.
          </p>
        </div>

        <div style={{ background: "#faf8f5", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
          <Users size={28} style={{ color: "var(--crimson)", marginBottom: 12 }} />
          <h4 style={{ margin: "0 0 6px", fontSize: 17, color: "var(--midnight)" }}>High-Value Networking</h4>
          <p style={{ margin: 0, fontSize: 13, color: "#666", lineHeight: 1.5 }}>
            Work shoulder-to-shoulder with visiting investors, prominent founders, and corporate directors.
          </p>
        </div>

        <div style={{ background: "#faf8f5", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
          <Sparkles size={28} style={{ color: "var(--crimson)", marginBottom: 12 }} />
          <h4 style={{ margin: "0 0 6px", fontSize: 17, color: "var(--midnight)" }}>Free Summit All-Access Pass</h4>
          <p style={{ margin: 0, fontSize: 13, color: "#666", lineHeight: 1.5 }}>
            Enjoy complimentary access to keynote presentations, masterclasses, and exhibition pavilions.
          </p>
        </div>

        <div style={{ background: "#faf8f5", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
          <ShieldCheck size={28} style={{ color: "var(--crimson)", marginBottom: 12 }} />
          <h4 style={{ margin: "0 0 6px", fontSize: 17, color: "var(--midnight)" }}>Official Uniform & Meals</h4>
          <p style={{ margin: 0, fontSize: 13, color: "#666", lineHeight: 1.5 }}>
            Summit badge, official HBS polo shirt, and full catering provided during your shifts.
          </p>
        </div>
      </div>

      {submitted ? (
        <div style={{ maxWidth: 560, margin: "40px auto", textAlign: "center", background: "#fff", padding: 40, borderRadius: 16, border: "1px solid #eae5db" }}>
          <CheckCircle2 size={56} style={{ color: "var(--crimson)", margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: 24, margin: "0 0 10px", color: "var(--midnight)" }}>Volunteer Application Received!</h2>
          <p style={{ color: "#666", lineHeight: 1.6, fontSize: 15, marginBottom: 24 }}>
            Thank you for applying to volunteer with HBS in <b>{formData.preferredCity}</b>. Our volunteer coordinators are reviewing applications and will reach out with training schedules and role confirmations.
          </p>
          <button className="button" onClick={() => setSubmitted(false)}>
            Submit Another Application
          </button>
        </div>
      ) : (
        <div style={{ maxWidth: 780, margin: "0 auto", background: "#fff", borderRadius: 16, padding: "36px 32px", border: "1px solid #eae5db" }}>
          <div style={{ borderBottom: "1px solid #f0ede6", paddingBottom: 16, marginBottom: 24 }}>
            <h2 style={{ fontSize: 22, margin: "0 0 6px", color: "var(--midnight)" }}>
              Volunteer Application Form
            </h2>
            <p style={{ color: "#666", fontSize: 14, margin: 0 }}>
              Volunteers must be at least 18 years old and available for the duration of the 2-day summit in their selected city.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <ImageUploaderField
              label="Volunteer Photo"
              hint="Upload your photo (PNG/JPG/WebP, max 2MB). Stored in Supabase and displayed when confirmed."
              value={formData.photoUrl}
              onChange={(url) => setFormData({ ...formData, photoUrl: url })}
              purpose="volunteer-photo"
              shape="portrait"
            />
            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Full Name</label>
                <input
                  required
                  placeholder="e.g. Samuel Pierre"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="samuel.pierre@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Phone Number / WhatsApp</label>
                <input
                  required
                  placeholder="+509 XXXX XXXX"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>City of Residence</label>
                <input
                  required
                  placeholder="Current city where you live"
                  value={formData.cityOfResidence}
                  onChange={(e) => setFormData({ ...formData, cityOfResidence: e.target.value })}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Preferred Summit Host City</label>
              <select
                value={formData.preferredCity}
                onChange={(e) => setFormData({ ...formData, preferredCity: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              >
                {haitianCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Role Selection */}
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                Preferred Volunteer Roles (Select at least one)
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                {availableRoles.map((role) => {
                  const checked = formData.preferredRoles.includes(role.id);
                  return (
                    <div
                      key={role.id}
                      onClick={() => handleRoleToggle(role.id)}
                      style={{
                        border: checked ? "1.5px solid var(--crimson)" : "1px solid #ddd",
                        background: checked ? "#faf8f5" : "#fff",
                        borderRadius: 10,
                        padding: 12,
                        cursor: "pointer",
                        display: "flex",
                        gap: 8,
                        alignItems: "flex-start",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {}}
                        style={{ marginTop: 3 }}
                      />
                      <div>
                        <b style={{ fontSize: 13, display: "block", color: "var(--midnight)" }}>{role.title}</b>
                        <small style={{ color: "#777", display: "block", lineHeight: 1.3 }}>{role.desc}</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Languages */}
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Languages Spoken</label>
              <div style={{ display: "flex", gap: 12 }}>
                {[
                  ["ht", "Haitian Creole"],
                  ["fr", "French"],
                  ["en", "English"],
                  ["es", "Spanish"],
                ].map(([code, label]) => {
                  const checked = formData.languages.includes(code);
                  return (
                    <label key={code} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleLanguageToggle(code)}
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Skills & Relevant Background</label>
              <textarea
                required
                rows={2}
                placeholder="Detail any previous event, customer service, technical, or leadership experience..."
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Why do you want to volunteer with HBS?</label>
              <textarea
                required
                rows={2}
                placeholder="Share your motivation and what you hope to contribute to the summit..."
                value={formData.motivation}
                onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>CV / Resume Link (Optional)</label>
              <input
                placeholder="https://drive.google.com/..."
                value={formData.cvUrl}
                onChange={(e) => setFormData({ ...formData, cvUrl: e.target.value })}
                style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
              />
            </div>

            <button
              type="submit"
              className="button"
              disabled={loading}
              style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
            >
              {loading ? "Submitting Application…" : "Submit Volunteer Application"} {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
