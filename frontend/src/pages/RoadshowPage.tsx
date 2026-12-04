import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin, CalendarDays, Ticket, ArrowRight, Sparkles, Search } from "lucide-react";
import { ApiService } from "../services/api.service";

const ROADSHOW_CITIES = [
  { name: "Cap-Haïtien", department: "Nord", slug: "cap-haitien", focus: "Tourism, Historic Heritage, Cultural Commerce & Agro-Industry" },
  { name: "Port-au-Prince", department: "Ouest", slug: "port-au-prince", focus: "Financial Services, Tech Innovation, National Retail & Diaspora Investment" },
  { name: "Les Cayes", department: "Sud", slug: "les-cayes", focus: "Agri-Business, Vetiver Essential Oils, Seafood & Port Logistics" },
  { name: "Gonaïves", department: "Artibonite", slug: "gonaives", focus: "Rice Farming, Salt Production, Solar Infrastructure & Distribution Hubs" },
  { name: "Jacmel", department: "Sud-Est", slug: "jacmel", focus: "Artisanal Craft, Coffee Processing, Creative Industries & Eco-Tourism" },
  { name: "Jérémie", department: "Grand'Anse", slug: "jeremie", focus: "Cocoa, Breadfruit Value Addition, Maritime Transport & Fisheries" },
  { name: "Hinche", department: "Centre", slug: "hinche", focus: "Livestock, Renewable Energy, Cross-Border Trade & Food Security" },
  { name: "Fort-Liberté", department: "Nord-Est", slug: "fort-liberte", focus: "Textile Manufacturing, Free Trade Zones, Port Logistics & Clean Power" },
  { name: "Port-de-Paix", department: "Nord-Ouest", slug: "port-de-paix", focus: "Maritime Commerce, Renewable Fishing & Regional Merchant Networks" },
  { name: "Saint-Marc", department: "Artibonite", slug: "saint-marc", focus: "Container Shipping, Commercial Food Processing & Light Manufacturing" },
];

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

  const enrichedCities = ROADSHOW_CITIES.map((c) => {
    const cityEvents = liveEvents.filter(
      (ev) => String(ev.city || "").trim().toLowerCase() === c.name.toLowerCase(),
    );
    return {
      ...c,
      events: cityEvents,
      primaryEvent: cityEvents[0] || null,
    };
  });

  const q = searchQuery.trim().toLowerCase();
  const filtered = enrichedCities.filter((c) => {
    const matchesCity = selectedCity === "All" || c.name === selectedCity;
    if (!matchesCity) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.department.toLowerCase().includes(q) ||
      c.focus.toLowerCase().includes(q) ||
      c.events.some(
        (ev) =>
          String(ev.title || "").toLowerCase().includes(q) ||
          String(ev.venue || "").toLowerCase().includes(q),
      )
    );
  });

  return (
    <div className="subpage-shell">
      <div style={{ textAlign: "center", marginBottom: 42 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", color: "var(--crimson)", textTransform: "uppercase" }}>
          NATIONAL EXPEDITION
        </span>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 48px)", margin: "12px 0 16px", color: "var(--midnight)" }}>
          The 10-City National Roadshow across Haiti.
        </h1>
        <p style={{ maxWidth: 720, margin: "0 auto", fontSize: 17, color: "#666", lineHeight: 1.6 }}>
          HBS travels across Haiti's key economic corridors: Cap-Haïtien, Port-au-Prince, Les Cayes, Gonaïves, Jacmel, Jérémie, Hinche, Fort-Liberté, Port-de-Paix and Saint-Marc. Explore published summit schedules and regional economic tracks directly from live platform records.
        </p>

        {/* Multi-City Spotlight Banner */}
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
                : "City summits are published live as venues open"}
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
            placeholder="Search by city, department, venue, or sector focus..."
            aria-label="Search roadshow cities"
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

      {/* City Filter Chips */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 16, marginBottom: 24 }}>
        <button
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
          All 10 Cities
        </button>
        {ROADSHOW_CITIES.map((c) => (
          <button
            key={c.name}
            onClick={() => setSelectedCity(c.name)}
            style={{
              padding: "8px 16px",
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              border: "1px solid",
              borderColor: selectedCity === c.name ? "var(--crimson)" : "#ddd",
              background: selectedCity === c.name ? "var(--crimson)" : "#fff",
              color: selectedCity === c.name ? "#fff" : "#444",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* City Grid backed by Live DB Events */}
      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="skeleton-card" style={{ minHeight: 230 }} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
          {filtered.map((city) => {
            const ev = city.primaryEvent;
            return (
              <div
                key={city.name}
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
                        Department of {city.department}
                      </span>
                      <h3 style={{ fontSize: 22, margin: "4px 0 0", color: "var(--midnight)" }}>
                        {ev?.title || `HBS ${city.name}`}
                      </h3>
                    </div>
                    <span
                      style={{
                        background: ev ? "#e6f4ea" : "rgba(128, 0, 32, 0.08)",
                        color: ev ? "#137333" : "var(--crimson)",
                        padding: "4px 10px",
                        borderRadius: 12,
                        fontSize: 12,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {ev ? ev.status || "Scheduled" : "Coming Soon"}
                    </span>
                  </div>

                  {ev ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, margin: "16px 0", fontSize: 13, color: "#555" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <CalendarDays size={16} style={{ color: "var(--crimson)" }} />
                        <b>{ev.date || ev.dateDisplay || "Dates Announced"}</b>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <MapPin size={16} style={{ color: "var(--crimson)" }} />
                        <span>{ev.venue || `${city.name}, Haiti`}</span>
                      </div>
                      {ev.exhibitors && (
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Ticket size={16} style={{ color: "var(--crimson)" }} />
                          <span>{ev.exhibitors}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ margin: "14px 0", padding: "10px 12px", background: "#f9f7f2", borderRadius: 10, fontSize: 13, color: "#666" }}>
                      Official summit dates and venue for <b>{city.name}</b> will appear here once published by HBS Operations.
                    </div>
                  )}

                  <div style={{ background: "#faf8f5", borderRadius: 10, padding: 12, fontSize: 13, color: "#666", marginTop: 12 }}>
                    <b style={{ color: "var(--midnight)", display: "block", marginBottom: 4 }}>Regional Economic Focus:</b>
                    {city.focus}
                  </div>
                </div>

                <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #f0ede6", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "var(--midnight)" }}>
                    {ev ? `From ${ev.price || "$25"}` : "Edition in Planning"}
                  </span>
                  {ev ? (
                    <Link to={`/events/${ev.slug}`} className="button small" style={{ textDecoration: "none" }}>
                      View Summit <ArrowRight size={14} />
                    </Link>
                  ) : (
                    <Link to="/contact" className="button small outline" style={{ textDecoration: "none" }}>
                      Partner Inquiry <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 16, border: "1px solid #eae5db" }}>
          <Search size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
          <h3 style={{ margin: "0 0 8px", color: "var(--midnight)" }}>No roadshow cities match "{searchQuery}"</h3>
          <button
            type="button"
            className="button small outline"
            onClick={() => {
              setSearchQuery("");
              setSelectedCity("All");
            }}
          >
            Show all 10 cities
          </button>
        </div>
      )}
    </div>
  );
}
