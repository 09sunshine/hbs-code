import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Search, ShieldCheck, Users, Clock } from "lucide-react";
import { ApiService } from "../services/api.service";
import { usePublicDirectorySync } from "../components/ImageUploaderField";

export function VolunteersDirectoryPage() {
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("All cities");

  const load = useCallback((force = false) => {
    ApiService.getPublicVolunteers(force)
      .then((res: any) => {
        if (Array.isArray(res)) setVolunteers(res);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  usePublicDirectorySync(() => load(true));

  const cities = Array.from(
    new Set(volunteers.map((v) => v.assignedCity || v.city).filter(Boolean)),
  ).sort();

  const filtered = volunteers.filter((v) => {
    const vCity = v.assignedCity || v.city || "";
    const matchesCity = cityFilter === "All cities" || vCity.toLowerCase() === cityFilter.toLowerCase();
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(v.fullName || "").toLowerCase().includes(q) ||
      String(v.assignedRole || "").toLowerCase().includes(q) ||
      String(v.skills || "").toLowerCase().includes(q) ||
      vCity.toLowerCase().includes(q);
    return matchesCity && matchesQuery;
  });

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          CONFIRMED HBS VOLUNTEER CORPS
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 14px", color: "var(--midnight)" }}>
          Meet Our Confirmed Summit Volunteers.
        </h1>
        <p style={{ maxWidth: 680, margin: "0 auto 22px", fontSize: 16, color: "#666", lineHeight: 1.6 }}>
          Dedicated leaders, coordinators, and ambassadors powering the Haitian Business Summit across Haiti.
        </p>
        <Link to="/volunteer" className="button small">
          Apply to Volunteer <ArrowRight size={15} />
        </Link>
      </div>

      {/* Filters */}
      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          justifyContent: "center",
          marginBottom: 32,
        }}
      >
        <div style={{ position: "relative", minWidth: 260, flex: "1 1 260px", maxWidth: 400 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#888" }} />
          <input
            placeholder="Search volunteers by name, role, or skills..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 8, border: "1px solid #d7dce3", boxSizing: "border-box" }}
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #d7dce3", minWidth: 160 }}
        >
          <option value="All cities">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading && volunteers.length === 0 ? (
        <div style={{ textAlign: "center", padding: "50px 0", color: "#666" }}>
          Loading confirmed volunteers…
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "56px 20px", background: "#faf8f5", borderRadius: 16, border: "1px solid #eae5db" }}>
          <Users size={38} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
          <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>No confirmed volunteers published yet</h3>
          <p style={{ color: "#666", fontSize: 14, maxWidth: 480, margin: "0 auto 18px" }}>
            Approved volunteers published from the HBS Admin panel will appear here automatically.
          </p>
          <Link to="/volunteer" className="button small outline">
            Join as a Volunteer
          </Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(275px, 1fr))", gap: 22 }}>
          {filtered.map((v) => (
            <article
              key={v.id}
              style={{
                background: "#fff",
                border: "1px solid #eae5db",
                borderRadius: 16,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  height: 240,
                  background: "#f8f5ef",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              >
                {v.photoUrl ? (
                  <img
                    src={v.photoUrl}
                    alt={v.fullName}
                    loading="lazy"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: "50%",
                      background: "var(--midnight)",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 28,
                      fontWeight: 700,
                    }}
                  >
                    {String(v.fullName || "V").slice(0, 1).toUpperCase()}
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
                    background: "#fff",
                    padding: "5px 10px",
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--midnight)",
                    border: "1px solid #eae5db",
                  }}
                >
                  <ShieldCheck size={13} color="#137333" /> Confirmed
                </span>
              </div>

              <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <small style={{ color: "var(--crimson)", fontWeight: 700, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {v.assignedRole || "Summit Operations"}
                </small>
                <h3 style={{ margin: 0, fontSize: 20, color: "var(--midnight)" }}>{v.fullName}</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#666" }}>
                  <MapPin size={14} color="var(--crimson)" />
                  <span>{v.assignedCity || v.city || "Port-au-Prince"}, Haiti</span>
                </div>
                {v.availability && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#666" }}>
                    <Clock size={13} />
                    <span>{v.availability}</span>
                  </div>
                )}
                {v.skills && (
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "#444", lineHeight: 1.5 }}>
                    <b>Skills:</b> {v.skills}
                  </p>
                )}
                {v.motivation && (
                  <p style={{ margin: 0, fontSize: 12.5, color: "#666", lineHeight: 1.5 }}>
                    {v.motivation}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
