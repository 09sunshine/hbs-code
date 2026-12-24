import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Lightbulb, MapPin, Search, ShieldCheck } from "lucide-react";
import { ApiService } from "../services/api.service";
import { usePublicDirectorySync } from "../components/ImageUploaderField";

export function ProjectsDirectoryPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("All sectors");

  const load = useCallback((force = false) => {
    ApiService.getPublicProjects(force)
      .then((res: any) => {
        if (Array.isArray(res)) setProjects(res);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  usePublicDirectorySync(() => load(true));

  const industries = Array.from(
    new Set(projects.map((p) => p.industry).filter(Boolean)),
  ).sort();

  const filtered = projects.filter((p) => {
    const matchesSector =
      industryFilter === "All sectors" ||
      String(p.industry || "").toLowerCase() === industryFilter.toLowerCase();
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(p.projectName || "").toLowerCase().includes(q) ||
      String(p.founderName || "").toLowerCase().includes(q) ||
      String(p.companyName || "").toLowerCase().includes(q) ||
      String(p.industry || "").toLowerCase().includes(q) ||
      String(p.city || "").toLowerCase().includes(q);
    return matchesSector && matchesQuery;
  });

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          CONFIRMED PITCHING PROJECTS
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 14px", color: "var(--midnight)" }}>
          Ventures Pitching at HBS.
        </h1>
        <p style={{ maxWidth: 680, margin: "0 auto 22px", fontSize: 16, color: "#666", lineHeight: 1.6 }}>
          Explore confirmed and shortlisted Haitian startups and enterprises selected to pitch at the Haitian Business Summit.
        </p>
        <Link to="/pitch" className="button small">
          Pitch Your Project <ArrowRight size={15} />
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
            placeholder="Search projects by name, founder, or city..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: "100%", padding: "10px 12px 10px 36px", borderRadius: 8, border: "1px solid #d7dce3", boxSizing: "border-box" }}
          />
        </div>
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #d7dce3", minWidth: 180 }}
        >
          <option value="All sectors">All sectors</option>
          {industries.map((ind) => (
            <option key={ind} value={ind}>{ind}</option>
          ))}
        </select>
      </div>

      {loading && projects.length === 0 ? (
        <div style={{ textAlign: "center", padding: "50px 0", color: "#666" }}>
          Loading confirmed pitching projects…
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "56px 20px", background: "#faf8f5", borderRadius: 16, border: "1px solid #eae5db" }}>
          <Lightbulb size={38} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
          <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>No confirmed pitching projects published yet</h3>
          <p style={{ color: "#666", fontSize: 14, maxWidth: 480, margin: "0 auto 18px" }}>
            Projects approved and published by the HBS evaluation committee will appear here automatically.
          </p>
          <Link to="/pitch" className="button small outline">
            Submit a Project Pitch
          </Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
          {filtered.map((p) => (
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
    </div>
  );
}
