import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin, CalendarDays, Ticket, ArrowRight, Sparkles, Search } from "lucide-react";
import { ApiService } from "../services/api.service";

export function RoadshowPage() {
  const [selectedCity, setSelectedCity] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    ApiService.getEvents()
      .then((res: any) => {
        if (mounted && Array.isArray(res)) {
          setLiveEvents(res);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const availableCities = Array.from(
    new Set(liveEvents.map((ev) => String(ev.city || "").trim()).filter(Boolean)),
  );

  const q = searchQuery.trim().toLowerCase();
  const filtered = liveEvents.filter((ev) => {
    const cityName = String(ev.city || "").trim();
    const matchesCity = selectedCity === "All" || cityName.toLowerCase() === selectedCity.toLowerCase();
    if (!matchesCity) return false;
    if (!q) return true;
    return [ev.title, ev.city, ev.venue, ev.venueAddress, ev.description, ev.leadStory, ev.status]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q));
  });

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 42 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          NATIONAL EXPEDITION
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          The National Roadshow across Haiti.
        </h1>
        <p style={{ maxWidth: 720, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS travels across Haiti&apos;s key economic corridors. Explore every officially published roadshow stop and regional summit directly from live platform database records.
        </p>

        {/* Live Summit Schedule Banner */}
        <div
          style={{
            marginTop: 32,
            background: "linear-gradient(135deg, #0a1128 0%, #1c2b54 100%)",
            borderRadius: 16,
            padding: "24px 32px",
            color: "#fff",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            textAlign: "left",
          }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#d4af37", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              <Sparkles size={16} /> National Summit Schedule
            </div>
            <h3 style={{ fontSize: 22, margin: "6px 0", color: "#fff" }}>
              {liveEvents.length > 0
                ? `${liveEvents.length} published summit${liveEvents.length > 1 ? "s" : ""} currently open across Haiti`
                : "New roadshow stops will appear here once published by HBS"}
            </h3>
            <p style={{ margin: 0, fontSize: 14, color: "#c5d1ea", maxWidth: 560 }}>
              Reserve official tickets, exhibitor booths, and VIP experiences for any active summit city directly through HBS.
            </p>
          </div>
          <Link to="/events" className="button" style={{ background: "#800020", color: "#fff", border: "none" }}>
            Explore Live Summits <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* Search & City Filter Bar */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div className="search" style={{ flex: "1 1 280px", maxWidth: 420, background: "#fff", borderRadius: 10 }}>
          <Search size={17} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by city, summit title, or venue..."
            aria-label="Search roadshow summits"
          />
        </div>
        {(searchQuery || selectedCity !== "All") && (
          <button
            type="button"
            className="button small outline"
            onClick={() => {
              setSearchQuery("");
              setSelectedCity("All");
            }}
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Dynamic City Filter Chips from DB */}
      {availableCities.length > 0 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 16, marginBottom: 24 }}>
          <button
            type="button"
            onClick={() => setSelectedCity("All")}
            style={{
              padding: "8px 16px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              border: "1px solid",
              borderColor: selectedCity === "All" ? "var(--crimson)" : "#ddd",
              background: selectedCity === "All" ? "var(--crimson)" : "#fff",
              color: selectedCity === "All" ? "#fff" : "#444",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            All Cities ({liveEvents.length})
          </button>
          {availableCities.map((cityName) => (
            <button
              type="button"
              key={cityName}
              onClick={() => setSelectedCity(cityName)}
              style={{
                padding: "8px 16px",
                borderRadius: 20,
                fontSize: 13,
                fontWeight: 600,
                border: "1px solid",
                borderColor: selectedCity === cityName ? "var(--crimson)" : "#ddd",
                background: selectedCity === cityName ? "var(--crimson)" : "#fff",
                color: selectedCity === cityName ? "#fff" : "#444",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {cityName}
            </button>
          ))}
        </div>
      )}

      {/* Roadshow Grid strictly backed by Live DB Events */}
      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="skeleton-card" style={{ minHeight: 230 }} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {filtered.map((ev) => (
            <div
              key={ev.id || ev.slug}
              style={{
                background: "#fff",
                border: "1px solid #eae5db",
                borderRadius: 16,
                padding: 24,
                boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, gap: 8 }}>
                  <div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "var(--crimson)", textTransform: "uppercase" }}>
                      {ev.city || "Haiti"}
                    </span>
                    <h3 style={{ fontSize: 22, margin: "4px 0 0", color: "var(--midnight)" }}>
                      {ev.title}
                    </h3>
                  </div>
                  <span
                    style={{
                      background: "#e6f4ea",
                      color: "#137333",
                      padding: "4px 10px",
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {ev.status || "Published"}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, margin: "16px 0", fontSize: 13, color: "#555" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <CalendarDays size={16} style={{ color: "var(--crimson)" }} />
                    <b>{ev.date || ev.dateDisplay || "Dates Announced"}</b>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <MapPin size={16} style={{ color: "var(--crimson)" }} />
                    <span>{ev.venue || `${ev.city || "Haiti"}`}</span>
                  </div>
                  {ev.exhibitors && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Ticket size={16} style={{ color: "var(--crimson)" }} />
                      <span>{ev.exhibitors}</span>
                    </div>
                  )}
                </div>

                {(ev.leadStory || ev.description) && (
                  <div style={{ background: "#faf8f5", borderRadius: 10, padding: 12, fontSize: 13, color: "#666", marginTop: 12 }}>
                    {ev.leadStory || ev.description}
                  </div>
                )}
              </div>

              <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #f0ede6", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: "var(--midnight)" }}>
                  {ev.price ? `From ${ev.price}` : "Open"}
                </span>
                <Link to={`/events/${ev.slug}`} className="button small" style={{ textDecoration: "none" }}>
                  View Summit <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 16, border: "1px solid #eae5db" }}>
          <Search size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
          <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>
            {liveEvents.length === 0
              ? "No Roadshow Summits Published Yet"
              : `No roadshow summits match "${searchQuery || selectedCity}"`}
          </h3>
          <p style={{ color: "#666", fontSize: 14, maxWidth: 480, margin: "0 auto 18px" }}>
            {liveEvents.length === 0
              ? "Roadshow dates and host cities appear here automatically as summits are published in HBS Operations."
              : "Try clearing the search query or selecting another city."}
          </p>
          {liveEvents.length > 0 ? (
            <button
              type="button"
              className="button small outline"
              onClick={() => {
                setSearchQuery("");
                setSelectedCity("All");
              }}
            >
              Reset filters
            </button>
          ) : (
            <Link to="/contact" className="button small outline" style={{ textDecoration: "none" }}>
              Host or Partner Inquiry <ArrowRight size={14} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
