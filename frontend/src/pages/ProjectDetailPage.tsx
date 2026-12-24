import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Lightbulb, MapPin, ShieldCheck } from "lucide-react";
import { ApiService } from "../services/api.service";
import { usePublicDirectorySync } from "../components/ImageUploaderField";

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
      </section>
    </main>
  );
}
