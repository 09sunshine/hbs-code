import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleUserRound,
  ClipboardList,
  Clock3,
  CreditCard,
  DollarSign,
  Eye,
  EyeOff,
  Filter,
  Globe,
  Handshake,
  HeartHandshake,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MapPin,
  Menu,
  Mic,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  Upload,
  Users,
  Users2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { RoadshowPage } from "./pages/RoadshowPage";
import { SpeakersPage } from "./pages/SpeakersPage";
import { PartnersPage } from "./pages/PartnersPage";
import { SponsorsPage } from "./pages/SponsorsPage";
import { VolunteerPage } from "./pages/VolunteerPage";
import { PitchPage } from "./pages/PitchPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { ExperiencesPage } from "./pages/ExperiencesPage";
import { CommunityPage } from "./pages/CommunityPage";
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { DocumentTranslator, formatLocalizedShortMonth, getCurrentLanguage, LanguageProvider, LanguageToggle, translate, useLanguage, type Language } from "./i18n";
import { ApiService } from "./services/api.service";
import { API_BASE, invalidateApiCache, onApiCacheInvalidate } from "./api/client";
import {
  RoleApplicationsHub,
  RoleWorkspacePanel,
  AdminRoleGovernancePanel,
  ConfirmActionModal,
  SkeletonMetricGrid,
  getRoleDashboardPath,
  formatRoleLabel,
} from "./components/RolePortalViews";
import { AdminEntityEditor, EventProgramVenueModal, type AdminEntityType } from "./components/AdminCrudModals";
import { PaymentMethodHint } from "./components/PaymentMethodHint";
import { usePublicDirectorySync } from "./components/ImageUploaderField";
import {
  hasPaymReturnQuery,
  parsePaymReturnParams,
  stripPaymentReturnParamsFromUrl,
} from "./utils/paymentReturn";

const photos = {
  network: "/images/network.webp",
  meeting: "/images/meeting.webp",
  booth: "/images/booth.webp",
  speaker: "/images/speaker.webp",
  team: "/images/team.webp",
  artisan: "/images/artisan.webp",
  founder: "/images/founder.webp",
  event: "/images/event.webp",
};

const defaultEvents: any[] = [];
const defaultExhibitors: any[] = [];

function HeroArt() {
  return (
    <svg
      className="hero-art"
      viewBox="0 0 900 900"
      role="img"
      aria-label="Editorial illustration of a Haitian business exhibition, connected city and growing enterprises"
    >
      <defs>
        <linearGradient id="heroFloor" x1=".15" y1="0" x2=".85" y2="1">
          <stop stopColor="#f4ebdd" />
          <stop offset="1" stopColor="#c5a36a" />
        </linearGradient>
        <linearGradient id="heroNavy" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#183f68" />
          <stop offset="1" stopColor="#091b30" />
        </linearGradient>
        <filter id="softShadow" x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="22" stdDeviation="18" floodColor="#25100b" floodOpacity=".24" />
        </filter>
      </defs>

      <circle cx="650" cy="208" r="132" fill="#f4d39c" opacity=".68" />
      <circle
        cx="650"
        cy="208"
        r="175"
        fill="none"
        stroke="#f8dfb5"
        strokeWidth="1.5"
        opacity=".5"
      />

      <g opacity=".88">
        <path d="M474 352V171l74-58v239Z" fill="#102d50" />
        <path d="M557 352V96l84-51v307Z" fill="#0b2039" />
        <path d="M650 352V203l65-42v191Z" fill="#173d63" />
        <path d="M724 352V133l95-56v275Z" fill="#0b2039" />
        <path d="M393 352V239l71-45v158Z" fill="#264f73" />
        <g fill="#f4ebdd" opacity=".48">
          <rect x="582" y="142" width="9" height="9" />
          <rect x="608" y="126" width="9" height="9" />
          <rect x="582" y="174" width="9" height="9" />
          <rect x="608" y="158" width="9" height="9" />
          <rect x="750" y="163" width="10" height="10" />
          <rect x="783" y="143" width="10" height="10" />
          <rect x="750" y="200" width="10" height="10" />
          <rect x="783" y="180" width="10" height="10" />
        </g>
      </g>

      <path
        d="M285 603 586 399 862 559 558 782Z"
        fill="url(#heroFloor)"
        filter="url(#softShadow)"
      />
      <path d="M285 603 558 782 558 820 285 641Z" fill="#b48a55" />
      <path d="M558 782 862 559 862 596 558 820Z" fill="#8d653c" />
      <path
        d="M360 622 586 471 789 582 556 745Z"
        fill="none"
        stroke="#fffdf8"
        strokeWidth="3"
        opacity=".55"
      />
      <path d="M450 665 685 505" fill="none" stroke="#a32030" strokeWidth="13" opacity=".9" />

      <g filter="url(#softShadow)">
        <g>
          <path d="M366 519 475 451 569 502 457 575Z" fill="#0b2039" />
          <path d="M366 519v100l91 53v-97Z" fill="#102d50" />
          <path d="M457 575 569 502v99l-112 71Z" fill="#f4ebdd" />
          <path d="M389 565 455 524 532 566 462 610Z" fill="#c5a36a" />
          <path d="M399 579v37l63 36v-42Z" fill="#8f1c2b" />
          <path d="M462 610 532 566v35l-70 51Z" fill="#a32030" />
          <rect
            x="473"
            y="523"
            width="48"
            height="8"
            rx="4"
            transform="rotate(-31 473 523)"
            fill="#fffdf8"
          />
        </g>

        <g>
          <path d="M596 430 681 377 762 420 674 477Z" fill="#a32030" />
          <path d="M596 430v90l78 44v-87Z" fill="#7c1724" />
          <path d="M674 477 762 420v92l-88 52Z" fill="#102d50" />
          <path d="M616 477 672 444 736 479 676 516Z" fill="#fffdf8" />
          <path d="M624 490v31l52 29v-34Z" fill="#d3b37b" />
          <path d="M676 516 736 479v32l-60 39Z" fill="#c5a36a" />
          <circle cx="705" cy="461" r="11" fill="#a32030" />
          <circle cx="726" cy="448" r="8" fill="#c5a36a" />
        </g>

        <g>
          <path d="M528 620 613 567 694 610 606 667Z" fill="#fffdf8" />
          <path d="M528 620v75l78 45v-73Z" fill="#d2b57f" />
          <path d="M606 667 694 610v76l-88 54Z" fill="url(#heroNavy)" />
          <path d="M548 656 606 621 669 655 608 694Z" fill="#a32030" />
          <path d="M562 662v23l46 27v-18Z" fill="#7d1825" />
        </g>
      </g>

      <g fill="none" stroke="#fffdf8" strokeWidth="2" opacity=".72">
        <path d="M432 418C469 349 548 327 601 371" />
        <path d="M501 410C540 365 610 345 679 372" />
        <path d="M560 344C607 301 680 296 735 334" />
      </g>
      <g fill="#fffdf8">
        <circle cx="432" cy="418" r="7" />
        <circle cx="601" cy="371" r="7" />
        <circle cx="679" cy="372" r="7" />
        <circle cx="735" cy="334" r="7" />
      </g>
      <path d="M822 363h32v-32h13v32h32v13h-32v32h-13v-32h-32Z" fill="#f4ebdd" opacity=".8" />
    </svg>
  );
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="HBS home">
      <img
        src={light ? "/images/hbs-logo-white.webp" : "/images/hbs-logo-crisp.webp"}
        alt="Haitian Business Summit"
        decoding="async"
      />
    </Link>
  );
}

function SocialIcon({ network }: { network: "instagram" | "facebook" | "linkedin" | "youtube" }) {
  const paths = {
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" />
      </>
    ),
    facebook: (
      <path d="M14.5 8H17V4.3c-.6-.1-1.8-.3-3.3-.3-3.2 0-5.4 1.9-5.4 5.5v3H5v4.2h3.3V24h4.1v-7.3h3.4l.5-4.2h-3.9V9.9c0-1.2.3-1.9 2.1-1.9Z" />
    ),
    linkedin: (
      <>
        <rect x="3" y="9" width="4" height="12" rx=".5" fill="currentColor" stroke="none" />
        <circle cx="5" cy="5" r="2" fill="currentColor" stroke="none" />
        <path
          d="M10 21V9h4v1.7c1-1.4 2.3-2.1 4-2.1 3.1 0 4 2.1 4 5.4v7h-4v-6.2c0-1.7-.4-2.8-1.9-2.8-1.7 0-2.1 1.3-2.1 3.2V21Z"
          fill="currentColor"
          stroke="none"
        />
      </>
    ),
    youtube: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="4" />
        <path d="m10 9 6 3-6 3Z" fill="currentColor" stroke="none" />
      </>
    ),
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      {paths[network]}
    </svg>
  );
}

function MotionEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const frame = requestAnimationFrame(() => {
      const elements = document.querySelectorAll<HTMLElement>(
        ".section, .final-cta, .partners, .page-hero > span, .detail-title, .auth-form > div, .dash-content > *, h1, h2",
      );
      elements.forEach((element, index) => {
        element.classList.add(element.matches("h1, h2") ? "motion-text" : "motion-reveal");
        element.style.setProperty("--motion-order", String(index % 4));
      });

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("motion-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -7% 0px" },
      );
      elements.forEach((element) => observer.observe(element));
      (window as Window & { __hbsMotionObserver?: IntersectionObserver }).__hbsMotionObserver =
        observer;
    });

    return () => {
      cancelAnimationFrame(frame);
      (
        window as Window & { __hbsMotionObserver?: IntersectionObserver }
      ).__hbsMotionObserver?.disconnect();
    };
  }, [pathname]);

  return null;
}

function notify(message: string, _type?: "success" | "error" | "info" | string) {
  window.dispatchEvent(new CustomEvent("hbs:toast", { detail: message }));
}

function ToastViewport() {
  const [message, setMessage] = useState("");
  const { language } = useLanguage();

  useEffect(() => {
    let timer = 0;
    const show = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(""), 3200);
    };
    window.addEventListener("hbs:toast", show);
    return () => {
      window.removeEventListener("hbs:toast", show);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          className="toast"
          role="status"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
        >
          <Check size={17} />
          {translate(message, language)}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function Header() {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("hbs-user");
      if (raw) setCurrentUser(JSON.parse(raw));
      else setCurrentUser(null);
    } catch {
      setCurrentUser(null);
    }
    const token = localStorage.getItem("hbs-token") || sessionStorage.getItem("hbs-token");
    if (token || sessionStorage.getItem("hbs-authenticated") === "true") {
      ApiService.getCurrentUser()
        .then((res: any) => {
          if (res?.user) {
            setCurrentUser(res.user);
            localStorage.setItem("hbs-user", JSON.stringify(res.user));
          }
        })
        .catch(() => {});
    }
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleHeaderLogout = async () => {
    try {
      await ApiService.signOut();
    } catch {}
    localStorage.removeItem("hbs-token");
    localStorage.removeItem("hbs-user");
    sessionStorage.clear();
    invalidateApiCache();
    setCurrentUser(null);
    setUserMenuOpen(false);
    notify("Signed out successfully.");
    navigate("/");
  };

  const handleHeaderSwitchRole = async (targetRole: string) => {
    try {
      const res: any = await ApiService.switchActiveRole(targetRole);
      if (res?.token) localStorage.setItem("hbs-token", res.token);
      if (res?.user) {
        localStorage.setItem("hbs-user", JSON.stringify(res.user));
        setCurrentUser(res.user);
      }
      setUserMenuOpen(false);
      navigate(getRoleDashboardPath(targetRole));
    } catch (err: any) {
      notify(err.message || "Could not switch role.", "error");
    }
  };

  const links = [
    ["/", "Home"],
    ["/about", "About"],
    ["/events", "Events"],
    ["/projects", "Projects"],
    ["/volunteers", "Volunteers"],
    ["/exhibitors", "Exhibitors"],
    ["/speakers", "Speakers"],
    ["/partners", "Partners"],
    ["/experiences", "VIP"],
  ];

  const moreLinks = [
    ["/roadshow", "Roadshow"],
    ["/sponsors", "Sponsor HBS"],
    ["/community", "Community & Youth"],
    ["/contact", "Contact & Support"],
  ];

  const userRolesList: string[] = Array.isArray(currentUser?.roles) && currentUser.roles.length > 0
    ? currentUser.roles
    : currentUser?.role
      ? [currentUser.role]
      : [];

  return (
    <>
      <div className="announcement">
        <span>HAITI'S PREMIER BUSINESS & ENTREPRENEURSHIP SUMMIT</span>
        <Link to="/events">
          Discover upcoming events <ArrowRight size={13} />
        </Link>
      </div>
      <header className={scrolled ? "site-header scrolled" : "site-header"}>
        <Logo />
        <nav className="desktop-nav">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
          <div className="nav-dropdown" ref={moreRef}>
            <button
              type="button"
              className={`nav-dropdown-trigger ${moreOpen ? "open" : ""}`}
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
            >
              More <ChevronDown size={14} />
            </button>
            {moreOpen && (
              <div className="nav-dropdown-menu" role="menu">
                {moreLinks.map(([to, label]) => (
                  <NavLink key={to} to={to} role="menuitem" onClick={() => setMoreOpen(false)}>
                    {label}
                    <ArrowRight size={13} />
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>
        <div className="header-actions">
          <LanguageToggle compact />
          {currentUser ? (
            <div className="user-menu" ref={userMenuRef}>
              <button
                type="button"
                className="user-menu-trigger"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: "#183f68",
                    color: "#fff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                  }}
                >
                  {currentUser.name ? currentUser.name[0].toUpperCase() : "U"}
                </span>
                <span>{currentUser.name?.split(" ")[0] || "Account"}</span>
                <ChevronDown size={14} />
              </button>
              {userMenuOpen && (
                <div className="user-menu-dropdown" role="menu">
                  <div className="user-menu-header">
                    <div style={{ fontWeight: 700, fontSize: 13, color: "var(--midnight)" }}>
                      {currentUser.name}
                    </div>
                    <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{currentUser.email}</div>
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: 6,
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        background: "#f4ebdd",
                        color: "var(--crimson)",
                        padding: "2px 8px",
                        borderRadius: 6,
                      }}
                    >
                      {formatRoleLabel(currentUser.role)}
                    </span>
                  </div>
                  <Link
                    to={getRoleDashboardPath(currentUser.role)}
                    className="user-menu-item"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <LayoutDashboard size={15} />
                    Go to Dashboard
                  </Link>
                  {userRolesList.length > 1 && (
                    <div style={{ padding: "6px 10px", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", margin: "4px 0" }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: "#888", textTransform: "uppercase", marginBottom: 4 }}>
                        Switch Workspace
                      </div>
                      {userRolesList
                        .filter((r) => r.toUpperCase() !== String(currentUser.role || "").toUpperCase())
                        .map((r) => (
                          <button
                            key={r}
                            type="button"
                            className="user-menu-item"
                            style={{ padding: "6px 8px", fontSize: 12 }}
                            onClick={() => handleHeaderSwitchRole(r)}
                          >
                            <RefreshCw size={13} />
                            {formatRoleLabel(r)} Dashboard
                          </button>
                        ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className="user-menu-item"
                    role="menuitem"
                    onClick={handleHeaderLogout}
                    style={{ color: "#c5221f" }}
                  >
                    <LogOut size={15} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link className="signin" to="/signin">
                Sign in
              </Link>
              <Link className="button small" to="/signup">
                Become an exhibitor <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
        <button className="menu-button" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu />
        </button>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
          >
            <LanguageToggle />
            <button onClick={() => setOpen(false)} aria-label="Close menu">
              <X />
            </button>
            <Logo />
            <nav>
              {[
                ["/", "Home"],
                ["/about", "About"],
                ["/events", "Events"],
                ["/projects", "Projects"],
                ["/volunteers", "Volunteers"],
                ["/exhibitors", "Exhibitors"],
                ["/speakers", "Speakers"],
                ["/partners", "Partners"],
                ["/experiences", "VIP & Experiences"],
                ["/roadshow", "10-City Roadshow"],
                ["/sponsors", "Sponsor HBS"],
                ["/community", "Community & Youth"],
                ["/stories", "Stories"],
                ["/contact", "Contact & Support"],
              ].map(([to, label]) => (
                <NavLink key={to} to={to}>
                  {label}
                  <ArrowRight size={18} />
                </NavLink>
              ))}
            </nav>
            {currentUser ? (
              <div style={{ display: "grid", gap: 10 }}>
                <Link
                  className="button"
                  to={getRoleDashboardPath(currentUser.role)}
                >
                  Go to Dashboard
                </Link>
                <button type="button" className="button outline" onClick={handleHeaderLogout}>
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link className="button" to="/signup">
                  Become an exhibitor
                </Link>
                <Link className="button outline" to="/signin">
                  Sign in
                </Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Footer() {
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      notify("Enter a valid email address to subscribe.", "error");
      return;
    }
    setSubscribing(true);
    try {
      const res: any = await ApiService.subscribeNewsletter(cleaned);
      if (res?.alreadySubscribed || res?.status === "already_subscribed") {
        notify("This email is already subscribed to HBS updates.");
      } else {
        notify("You are now subscribed to HBS updates.");
        setEmail("");
      }
    } catch (err: any) {
      notify(err?.message || "Could not subscribe right now.", "error");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer>
      <div className="footer-top">
        <div>
          <Logo light />
          <p>
            Connecting Haiti's builders, brands and believers through exceptional business
            experiences.
          </p>
          <div className="socials">
            <button onClick={() => notify("Opening HBS on Instagram.")} aria-label="HBS Instagram">
              <SocialIcon network="instagram" />
            </button>
            <button onClick={() => notify("Opening HBS on Facebook.")} aria-label="HBS Facebook">
              <SocialIcon network="facebook" />
            </button>
            <button onClick={() => notify("Opening HBS on LinkedIn.")} aria-label="HBS LinkedIn">
              <SocialIcon network="linkedin" />
            </button>
            <button onClick={() => notify("Opening HBS on YouTube.")} aria-label="HBS YouTube">
              <SocialIcon network="youtube" />
            </button>
          </div>
        </div>
        <div>
          <h4>Explore</h4>
          <Link to="/about">About HBS</Link>
          <Link to="/roadshow">10-City Roadshow</Link>
          <Link to="/events">Upcoming events</Link>
          <Link to="/exhibitors">Business directory</Link>
          <Link to="/speakers">Keynote speakers</Link>
          <Link to="/experiences">VIP & Experiences</Link>
          <Link to="/stories">Stories</Link>
          <Link to="/gallery">Gallery</Link>
        </div>
        <div>
          <h4>Participate</h4>
          <Link to="/signup">Become an exhibitor</Link>
          <Link to="/events">Get a summit ticket</Link>
          <Link to="/sponsors">Sponsor HBS</Link>
          <Link to="/partners">Partner with us</Link>
          <Link to="/pitch">Pitch your business</Link>
          <Link to="/volunteers">Confirmed Volunteers</Link>
          <Link to="/projects">Pitching Projects</Link>
          <Link to="/volunteer">Volunteer at HBS</Link>
          <Link to="/community">Community & Youth</Link>
          <Link to="/contact">Contact & support</Link>
        </div>
        <div>
          <h4>Stay in the know</h4>
          <p>Opportunities, city announcements and founder stories.</p>
          <form className="newsletter" onSubmit={subscribe}>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              aria-label="Email address"
              type="email"
            />
            <button aria-label="Subscribe" type="submit">
              <ArrowRight />
            </button>
          </form>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2025 Haitian Business Summit</span>
        <span>Port-au-Prince · Haiti</span>
        <span>Privacy · Terms</span>
      </div>
    </footer>
  );
}

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <div className={`eyebrow ${light ? "light" : ""}`}>
      <span />
      {children}
    </div>
  );
}

function Home() {
  const [city, setCity] = useState("All cities");
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [exhibitorList, setExhibitorList] = useState<any[]>([]);

  useEffect(() => {
    ApiService.getEvents()
      .then((res: any) => {
        if (Array.isArray(res)) {
          setEventsList(res);
        }
      })
      .catch(() => {});
    ApiService.getExhibitors({ verified: "true" })
      .then((res: any) => {
        if (Array.isArray(res)) {
          setExhibitorList(res);
        }
      })
      .catch(() => {});
  }, []);

  const homeEvents =
    city === "All cities" ? eventsList.slice(0, 3) : eventsList.filter((e) => e.city === city);

  return (
    <main>
      <section className="hero">
        <HeroArt />
        <div className="hero-wash" />
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <Eyebrow light>Haiti's business & entrepreneurship platform</Eyebrow>
          <motion.h1
            initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            Where Haitian
            <br />
            business meets
            <br />
            <em>opportunity.</em>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28, ease: "easeOut" }}
          >
            Discover businesses, connect with entrepreneurs, showcase your brand and unlock
            opportunities across Haiti.
          </motion.p>
          <motion.div
            className="button-row"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.42, ease: "easeOut" }}
          >
            <Link className="button cream" to="/events">
              Explore upcoming events <ArrowRight size={17} />
            </Link>
            <Link className="text-link light" to="/signup">
              Become an exhibitor <ArrowRight size={16} />
            </Link>
          </motion.div>
          <div className="locations">
            <MapPin size={15} /> PORT-AU-PRINCE · CAP-HAÏTIEN · LES CAYES + MORE
          </div>
        </motion.div>
        <div className="hero-points">
          <span>
            <Users />
            Business connections
          </span>
          <span>
            <Sparkles />
            Entrepreneur visibility
          </span>
          <span>
            <MapPin />
            Nationwide opportunities
          </span>
        </div>
      </section>

      <section className="story-section">
        <div className="orbit-images">
          <img
            src={photos.artisan}
            alt="Haitian craft entrepreneur"
            loading="lazy"
            decoding="async"
          />
          <img src={photos.meeting} alt="Business meeting" loading="lazy" decoding="async" />
          <img
            src={photos.network}
            alt="Entrepreneurs networking"
            loading="lazy"
            decoding="async"
          />
          <img src={photos.founder} alt="Founder at work" loading="lazy" decoding="async" />
        </div>
        <div className="story-copy">
          <Eyebrow>The HBS experience</Eyebrow>
          <h2>
            Bringing Haiti's business community <em>together.</em>
          </h2>
          <p>
            HBS creates spaces where entrepreneurs, companies, traders and visitors come together to
            discover opportunities, build meaningful relationships and grow the Haitian business
            ecosystem.
          </p>
          <Link className="button dark" to="/about">
            Discover our mission <ArrowRight size={16} />
          </Link>
        </div>
        <div className="stats">
          <div>
            <strong>10</strong>
            <span>Departments in our vision</span>
          </div>
          <div>
            <strong>06</strong>
            <span>City experiences</span>
          </div>
          <div>
            <strong>2-day</strong>
            <span>Immersive summits</span>
          </div>
          <div>
            <strong>∞</strong>
            <span>Opportunities to connect</span>
          </div>
        </div>
      </section>

      <section className="section events-section">
        <div className="section-heading">
          <div>
            <Eyebrow>Upcoming experiences</Eyebrow>
            <h2>
              Business happens <em>here.</em>
            </h2>
          </div>
          <p>Discover the next HBS experience in a city near you.</p>
        </div>
        <div className="chips">
          <button
            className={city === "All cities" ? "active" : ""}
            onClick={() => setCity("All cities")}
          >
            All cities
          </button>
          {["Port-au-Prince", "Cap-Haïtien", "Les Cayes", "Jacmel", "Gonaïves"].map((x) => (
            <button className={city === x ? "active" : ""} onClick={() => setCity(x)} key={x}>
              {x}
            </button>
          ))}
        </div>
        <div className="event-grid">
          {homeEvents.map((e, i) => (
            <EventCard event={e} key={e.slug} large={i === 0} />
          ))}
        </div>
        {!homeEvents.length && (
          <div className="empty compact" style={{ textAlign: "center", padding: "48px 24px", background: "#fff", borderRadius: 16, border: "1px solid #eae5db", margin: "20px 0" }}>
            <CalendarDays size={42} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
            <h3 style={{ fontSize: 18, color: "var(--midnight)", margin: "0 0 6px" }}>
              {city === "All cities" ? "No Summits Currently Scheduled" : `HBS ${city} is being planned.`}
            </h3>
            <p style={{ color: "#666", fontSize: 13, margin: 0 }}>
              {city === "All cities"
                ? "New summits across Cap-Haïtien, Port-au-Prince, and regional cities are being announced soon."
                : "Subscribe to receive announcements for this city experience."}
            </p>
          </div>
        )}
        <div className="center">
          <Link className="button outline" to="/events">
            View all events <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="benefits section">
        <div className="benefit-intro">
          <Eyebrow>Why participate</Eyebrow>
          <h2>
            More than an exhibition.
            <br />
            <em>A world of opportunities.</em>
          </h2>
          <img
            src={photos.team}
            alt="Entrepreneurs collaborating"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="benefit-list">
          {[
            [
              "01",
              "Showcase your business",
              "Present your products, services and brand to a diverse, opportunity-ready audience.",
            ],
            [
              "02",
              "Build valuable connections",
              "Meet potential customers, suppliers, partners and investors face to face.",
            ],
            [
              "03",
              "Increase your visibility",
              "Benefit from HBS interviews, editorial coverage and social media promotion.",
            ],
            [
              "04",
              "Discover new opportunities",
              "Explore brands, services and business ideas from across Haiti.",
            ],
          ].map(([n, t, c]) => (
            <div className="benefit" key={n}>
              <span>{n}</span>
              <h3>{t}</h3>
              <p>{c}</p>
              <ArrowRight />
            </div>
          ))}
        </div>
      </section>

      <section className="exhibitor-cta">
        <div className="cta-copy">
          <Eyebrow light>Exhibit at HBS</Eyebrow>
          <h2>
            Your business deserves
            <br />
            to be <em>seen.</em>
          </h2>
          <p>
            Take your brand beyond the everyday. Reserve your exhibition space and connect with the
            people who matter.
          </p>
          <div className="steps">
            {[
              "Register your business",
              "Choose your event & space",
              "Confirm your reservation",
            ].map((s, i) => (
              <div key={s}>
                <b>0{i + 1}</b>
                <span>{s}</span>
              </div>
            ))}
          </div>
          <div className="button-row">
            <Link className="button cream" to="/signup">
              Reserve your space <ArrowRight size={16} />
            </Link>
            <Link className="text-link light" to="/about">
              How it works
            </Link>
          </div>
        </div>
        <img src={photos.booth} alt="Business exhibition booth" loading="lazy" decoding="async" />
      </section>

      <section className="section directory-preview">
        <div className="section-heading">
          <div>
            <Eyebrow>Business directory</Eyebrow>
            <h2>
              Meet the businesses
              <br />
              <em>shaping Haiti.</em>
            </h2>
          </div>
          <Link className="text-link" to="/exhibitors">
            Explore all businesses <ArrowRight size={16} />
          </Link>
        </div>
        <div className="exhibitor-grid">
          {exhibitorList.slice(0, 3).map((x, i) => (
            <Link to={`/exhibitors/${x.id || i + 1}`} className="exhibitor-card" key={x.name || i}>
              <div className="image">
                <img src={x.image || photos.artisan} alt={x.name} loading="lazy" decoding="async" />
                <span>
                  <ShieldCheck size={13} /> Verified
                </span>
              </div>
              <small>
                {x.category} · {x.city}
              </small>
              <h3>{x.name}</h3>
              <p>{x.copy}</p>
              <b>
                View profile <ArrowRight size={15} />
              </b>
            </Link>
          ))}
          {!exhibitorList.length && (
            <p style={{ color: "#666", padding: "16px 0", gridColumn: "1 / -1" }}>
              Verified business profiles will be featured here.
            </p>
          )}
        </div>
      </section>

      <section className="stories-section section">
        <div className="section-heading">
          <div>
            <Eyebrow>Interviews & perspectives</Eyebrow>
            <h2>
              Stories worth <em>sharing.</em>
            </h2>
          </div>
          <p>Meet the visionaries building the future of Haiti.</p>
        </div>
        <div className="story-grid">
          <article className="story-feature">
            <img
              src={photos.speaker}
              alt="Entrepreneurs at an HBS event"
              loading="lazy"
              decoding="async"
            />
            <div>
              <small>FOUNDER CONVERSATIONS · 8 MIN READ</small>
              <h3>Building with conviction: the new generation of Haitian founders</h3>
              <Link to="/stories/building-with-conviction">
                Read the story <ArrowRight size={15} />
              </Link>
            </div>
          </article>
          <article className="quote-story">
            <span>“</span>
            <blockquote>
              We are not waiting for opportunity. We are creating the room where it can happen.
            </blockquote>
            <p>— Nadia Pierre, Founder of Kreyòl Harvest</p>
            <Link to="/stories">
              Meet the founders <ArrowRight size={15} />
            </Link>
          </article>
        </div>
      </section>

      <section className="partners homepage-partners-hidden" aria-hidden="true">
        <Eyebrow>Powered by partnership</Eyebrow>
        <div>
          {["BANQUE NATIONALE", "DIGICEL", "KREYÒL MARKET", "AYITI TECH", "CARIBBEAN AIR"].map(
            (x) => (
              <span key={x}>{x}</span>
            ),
          )}
        </div>
      </section>
      <FinalCTA />
    </main>
  );
}

function parseCalendarDateUtc(raw: any): Date | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
    }
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0));
}

function formatEventDates(event: any, lang?: Language): string {
  const activeLang = lang ?? getCurrentLanguage();
  const s = parseCalendarDateUtc(event.startDate);
  const e = parseCalendarDateUtc(event.endDate);
  if (s && e) {
    try {
      const sMonth = formatLocalizedShortMonth(s, activeLang, true);
      const eMonth = formatLocalizedShortMonth(e, activeLang, true);
      const sDay = s.getUTCDate();
      const eDay = e.getUTCDate();
      const year = e.getUTCFullYear();
      if (sMonth === eMonth) {
        return `${sDay}–${eDay} ${sMonth} ${year}`;
      }
      return `${sDay} ${sMonth} – ${eDay} ${eMonth} ${year}`;
    } catch {}
  }
  return event.dateDisplay || event.date || "Upcoming Summit";
}

function EventCard({ event, large = false }: { event: any; large?: boolean }) {
  const { language } = useLanguage();
  const thumbnail = event.coverImageUrl || event.image || "/images/event.webp";
  const dateStr = formatEventDates(event, language);
  return (
    <article className={`event-card ${large ? "large" : ""}`}>
      <Link to={`/events/${event.slug}`} className="event-image">
        <img src={thumbnail} alt={event.title} loading="lazy" decoding="async" />
        <span>{event.status || "Registration open"}</span>
        <b>{event.city}</b>
      </Link>
      <div className="event-info">
        <small style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--crimson)", fontWeight: 600 }}>
          <CalendarDays size={13} /> {dateStr}
        </small>
        <h3>{event.title}</h3>
        {event.hoursDisplay && (
          <p style={{ margin: "2px 0 6px", fontSize: 12, color: "#666", display: "flex", alignItems: "center", gap: 5 }}>
            <Clock3 size={13} /> {event.hoursDisplay}
          </p>
        )}
        <p>
          <MapPin size={15} />
          {event.venue || "Convention Center"}
        </p>
        <div>
          <span>2 days · {event.exhibitors || "Exhibition spaces"}</span>
          <strong>From {event.price || event.priceDisplay || "$25"}</strong>
        </div>
        <Link to={`/events/${event.slug}`}>
          Explore event <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}

function FinalCTA() {
  return (
    <section className="final-cta">
      <Eyebrow light>The next story starts here</Eyebrow>
      <h2>
        Be part of Haiti's next
        <br />
        <em>business story.</em>
      </h2>
      <p>
        Whether you are building a business, discovering new opportunities or looking to connect,
        there is a place for you at HBS.
      </p>
      <div className="button-row">
        <Link className="button cream" to="/events">
          Explore events
        </Link>
        <Link className="button ghost" to="/signup">
          Become an exhibitor
        </Link>
      </div>
    </section>
  );
}

function PageHero({
  eyebrow,
  title,
  copy,
  image = photos.network,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  image?: string;
}) {
  return (
    <section className="page-hero">
      <img src={image} alt="" decoding="async" fetchPriority="high" />
      <div />
      <span>
        <Eyebrow light>{eyebrow}</Eyebrow>
        <h1>{title}</h1>
        <p>{copy}</p>
      </span>
    </section>
  );
}

function EventsPage() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("All cities");
  const [dateFilter, setDateFilter] = useState<string>("Any date");
  const [statusFilter, setStatusFilter] = useState<"Upcoming" | "All events">("Upcoming");
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    ApiService.getEvents()
      .then((res: any) => {
        if (mounted && Array.isArray(res)) {
          setEventsList(res);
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

  const dynamicCities = Array.from(
    new Set([
      "Port-au-Prince",
      "Cap-Haïtien",
      "Les Cayes",
      "Gonaïves",
      "Jacmel",
      ...eventsList.map((e) => e.city).filter(Boolean),
    ]),
  );

  const filtered = eventsList.filter((e) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      [e.title, e.city, e.venue, e.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    const matchesCity = city === "All cities" || String(e.city || "").toLowerCase() === city.toLowerCase();
    const matchesDate =
      dateFilter === "Any date" ||
      (e.date && String(e.date).includes(dateFilter.replace(" events", ""))) ||
      (e.startDate && String(e.startDate).includes(dateFilter.replace(" events", "")));
    const matchesStatus =
      statusFilter === "All events" ||
      String(e.status || "").toLowerCase() !== "completed";
    return matchesQuery && matchesCity && matchesDate && matchesStatus;
  });

  return (
    <main>
      <PageHero
        eyebrow="Explore HBS"
        title="Find your next opportunity."
        copy="Meet the businesses, people and ideas moving Haiti forward—one city at a time."
        image={photos.event}
      />
      <section className="section listing">
        <div className="listing-tools">
          <div className="search">
            <Search />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by city, venue, or summit title"
              aria-label="Search events"
            />
          </div>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by year"
            style={{ border: "1px solid var(--border)", padding: "0 14px", fontSize: 12, background: "#fff", cursor: "pointer" }}
          >
            <option value="Any date">Any date</option>
            <option value="2025 events">2025</option>
            <option value="2026 events">2026</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "Upcoming" | "All events")}
            aria-label="Filter by status"
            style={{ border: "1px solid var(--border)", padding: "0 14px", fontSize: 12, background: "#fff", cursor: "pointer" }}
          >
            <option value="Upcoming">Upcoming</option>
            <option value="All events">All events</option>
          </select>
        </div>
        <div className="chips">
          <button
            className={city === "All cities" ? "active" : ""}
            onClick={() => setCity("All cities")}
          >
            All cities
          </button>
          {dynamicCities.map((x) => (
            <button className={city === x ? "active" : ""} onClick={() => setCity(x)} key={x}>
              {x}
            </button>
          ))}
        </div>
        {loading && eventsList.length === 0 ? (
          <SkeletonCards count={2} />
        ) : (
          <div className="all-events">
            {filtered.map((e) => (
              <EventCard event={e} key={e.slug || e.id} />
            ))}
          </div>
        )}
        {!loading && !filtered.length && (
          <div className="empty">
            <Search />
            <h3>No events found</h3>
            <p>Try another city or broaden your search.</p>
          </div>
        )}
      </section>
      <FinalCTA />
    </main>
  );
}

function EventDetail() {
  const { slug } = useParams();
  const { language } = useLanguage();
  const [eventData, setEventData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bookingMode, setBookingMode] = useState<"none" | "visitor" | "exhibitor">("none");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState("moncash");
  const [boothTier, setBoothTier] = useState("B-14");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedTicket, setConfirmedTicket] = useState<any>(null);
  const [pendingUssd, setPendingUssd] = useState<any>(null);
  const [paymentError, setPaymentError] = useState<{
    message: string;
    code?: string;
    requiresPhoneForUssd?: boolean;
  } | null>(null);
  const [verifyingUssd, setVerifyingUssd] = useState(false);
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);

  useEffect(() => {
    ApiService.getExchangeRate()
      .then((res: any) => {
        if (res?.rate) setExchangeRate(res.rate);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (slug) {
      setLoading(true);
      ApiService.getEventBySlug(slug)
        .then((res: any) => {
          if (res) setEventData(res);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [slug]);

  if (loading && !eventData) {
    return (
      <main className="event-detail" style={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#666" }}>Loading summit details…</p>
      </main>
    );
  }

  if (!eventData) {
    return (
      <main className="event-detail" style={{ minHeight: "50vh", textAlign: "center", padding: "80px 20px" }}>
        <h2>Summit Not Found</h2>
        <p style={{ color: "#666", marginBottom: 20 }}>The summit event you are looking for does not exist or has not been published.</p>
        <Link to="/events" className="button">Browse upcoming summits</Link>
      </main>
    );
  }

  const event = eventData;
  const visitorPriceUsd = parseFloat((event.price || "$25").replace(/[^0-9.]/g, "")) || 25;
  const boothPriceUsd = boothTier.startsWith("C") ? 850 : boothTier.startsWith("B") ? 500 : 350;
  const isPaymLocalMethod = ["moncash", "moncash_ussd", "natcash", "natcash_ussd"].includes(method.toLowerCase());
  const effectiveRate = exchangeRate || 131.25;

  return (
    <main className="event-detail">
      <section className="detail-hero">
        <img src={event.coverImageUrl || event.image || "/images/event.webp"} alt={event.title} decoding="async" fetchPriority="high" />
        <div />
        <div className="detail-title">
          <span>{event.status || "Registration open"}</span>
          <p>{event.city} · Haiti</p>
          <h1>{event.title}</h1>
          <div>
            <b>
              <CalendarDays /> {formatEventDates(event, language)}
            </b>
            <b>
              <MapPin /> {event.venue || event.venueName || "Convention Center"}
            </b>
            <b>
              <Clock3 /> {event.hoursDisplay || "09:00 AM — 06:00 PM (EDT / Haiti Time)"}
            </b>
          </div>
        </div>
      </section>
      <section className="detail-layout section">
        <div className="detail-content">
          <Eyebrow>The experience</Eyebrow>
          <h2>Two days to discover what Haitian business can become.</h2>
          <p className="lead">
            Join founders, growing brands, investors, buyers and curious visitors for HBS's flagship
            business exhibition. Discover products, hear practical insights and build relationships
            that continue long after the doors close.
          </p>
          <div className="detail-stats">
            <span>
              <b>120+</b> Exhibitors
            </span>
            <span>
              <b>2,500</b> Visitors expected
            </span>
            <span>
              <b>{Array.isArray(event.schedules) && event.schedules.length > 0 ? event.schedules.length : (event.liveSessions ?? 0)}</b> Live sessions
            </span>
          </div>
          <h3>Event programme</h3>
          {Array.isArray(event.schedules) && event.schedules.length > 0 ? (
            event.schedules.map((item: any, idx: number) => (
              <div className="schedule" key={item.id || `${item.time}-${item.title}-${idx}`}>
                <b>{item.time || item.timeSlot}</b>
                <span>
                  {item.dayNumber && Number(item.dayNumber) > 1 ? `Day ${item.dayNumber} · ` : ""}
                  {item.title}
                </span>
                <small>{item.location || "Grand Hall"}</small>
              </div>
            ))
          ) : (
            <div style={{ padding: "14px 16px", background: "#faf8f5", borderRadius: 10, border: "1px solid #eae5db", color: "#666", fontSize: 13.5, marginBottom: 18 }}>
              Program schedule for this summit will be announced shortly.
            </div>
          )}
          <h3>Venue & location</h3>
          <div className="map">
            <MapPin />
            <span>
              <b>{event.venue || event.venueName || "Convention Center"}</b>
              <br />
              {event.venueAddress || `${event.city || "Port-au-Prince"}, Haiti`}
            </span>
          </div>
        </div>
        <aside className="booking-card">
          <span>BOOK YOUR EXPERIENCE</span>
          <h3>Choose how you'll join us.</h3>

          {confirmedTicket ? (
            <div style={{ padding: 12, background: "rgba(34,197,94,0.1)", borderRadius: 8, textAlign: "center" }}>
              <Check style={{ color: "#22c55e", margin: "0 auto 6px" }} />
              <b style={{ color: "#22c55e" }}>Pass Confirmed!</b>
              <p style={{ margin: "4px 0", fontSize: 13 }}>Code: {confirmedTicket.ticketCode || confirmedTicket.referenceId}</p>
              {confirmedTicket.qrDataUrl && (
                <img src={confirmedTicket.qrDataUrl} alt="QR Code" style={{ width: 100, height: 100, margin: "8px auto", borderRadius: 6 }} />
              )}
              <small>Check your email or dashboard for the complete digital pass.</small>
              <button className="button small outline" style={{ marginTop: 10 }} onClick={() => setConfirmedTicket(null)}>
                Book another pass
              </button>
            </div>
          ) : pendingUssd ? (
            <div style={{ padding: 14, background: "#faf8f5", borderRadius: 10, border: "1px solid #eae5db", textAlign: "center" }}>
              <RefreshCw size={28} style={{ color: "var(--crimson)", margin: "0 auto 8px" }} />
              <b style={{ color: "var(--midnight)", display: "block", marginBottom: 6 }}>Confirm Mobile Money Prompt</b>
              <p style={{ fontSize: 12, color: "#555", lineHeight: 1.5, margin: "0 0 10px" }}>
                {pendingUssd.ussdInstructions}
              </p>
              <small style={{ display: "block", color: "#777", marginBottom: 10 }}>
                Reference: <b>{pendingUssd.referenceId}</b> · Status: <b>PENDING</b>
              </small>
              {paymentError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: 8, borderRadius: 6, fontSize: 12, marginBottom: 10, textAlign: "left" }}>
                  {paymentError.message}
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="button small outline"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => { setPendingUssd(null); setPaymentError(null); }}
                >
                  Change Method
                </button>
                <button
                  type="button"
                  className="button small"
                  disabled={verifyingUssd}
                  style={{ flex: 2, justifyContent: "center" }}
                  onClick={async () => {
                    setVerifyingUssd(true);
                    setPaymentError(null);
                    try {
                      const v: any = await ApiService.verifyPayment(pendingUssd.referenceId, pendingUssd.transactionId);
                      if (v?.isPaid) {
                        notify("Payment verified and confirmed!");
                        setConfirmedTicket({ referenceId: pendingUssd.referenceId });
                        setPendingUssd(null);
                      } else if (v?.status === "FAILED") {
                        setPaymentError({ message: "Payment failed or was cancelled. Please retry." });
                        setPendingUssd(null);
                      } else {
                        setPaymentError({ message: "Still PENDING OTP / PIN confirmation on your phone. Please confirm and verify again." });
                      }
                    } catch (err: any) {
                      setPaymentError({ message: err.message || "Unable to verify payment status right now." });
                    } finally {
                      setVerifyingUssd(false);
                    }
                  }}
                >
                  {verifyingUssd ? "Checking…" : "Verify Payment Now"}
                </button>
              </div>
            </div>
          ) : bookingMode === "visitor" ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                setPaymentError(null);
                try {
                  const res: any = await ApiService.purchaseTicket({
                    eventSlug: event.slug,
                    attendeeName: name || "Summit Attendee",
                    attendeeEmail: email,
                    quantity: 1,
                    paymentMethod: method,
                    phoneNumber: phone || undefined,
                  });
                  if (res?.referenceId) {
                    sessionStorage.setItem("hbs_last_payment_ref", res.referenceId);
                  }
                  if (res?.payment?.redirectUrl) {
                    window.location.assign(res.payment.redirectUrl);
                    return;
                  }
                  if (res?.payment?.isUssd) {
                    setPendingUssd({
                      referenceId: res.referenceId,
                      transactionId: res.payment.transactionId,
                      ussdInstructions: res.payment.ussdInstructions,
                    });
                    return;
                  }
                  if (res?.orderStatus === "PAID") {
                    notify("Ticket reservation confirmed!");
                    setConfirmedTicket(res);
                  } else {
                    setPendingUssd({
                      referenceId: res.referenceId,
                      transactionId: res?.payment?.transactionId,
                      ussdInstructions: "Complete your payment session to unlock your ticket.",
                    });
                  }
                } catch (err: any) {
                  setPaymentError({
                    message: err.message || "Unable to complete ticket payment initialization.",
                    code: err.code,
                    requiresPhoneForUssd: Boolean(err.details?.requiresPhoneForUssd),
                  });
                } finally {
                  setSubmitting(false);
                }
              }}
              style={{ display: "flex", flexDirection: "column", gap: 10, textAlign: "left" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <b>Visitor Pass</b>
                <span style={{ fontSize: 18, fontWeight: 700, color: "var(--midnight)" }}>${visitorPriceUsd}.00 USD</span>
              </div>
              {paymentError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 10 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 6, color: "#991b1b", fontSize: 12 }}>
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{paymentError.message}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    <button type="button" className="button small" onClick={() => { setMethod("moncash"); setPaymentError(null); }}>
                      Switch to MonCash
                    </button>
                    <button type="button" className="button small outline" onClick={() => { setMethod("paypal"); setPaymentError(null); }}>
                      Switch to PayPal
                    </button>
                  </div>
                </div>
              )}
              <input required placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }} />
              <input required type="email" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }} />
              <select value={method} onChange={(e) => { setMethod(e.target.value); setPaymentError(null); }} style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }}>
                <option value="moncash">Pay'm — MonCash (Mobile Money)</option>
                <option value="moncash_ussd">Pay'm — MonCash USSD (Direct Phone)</option>
                <option value="natcash">Pay'm — NatCash (Mobile Money)</option>
                <option value="natcash_ussd">Pay'm — NatCash USSD (Direct Phone)</option>
                <option value="carte">Pay'm — Card (Square in USD)</option>
                <option value="paypal">PayPal (USD)</option>
              </select>
              <PaymentMethodHint method={method} />
              {(method === "moncash_ussd" || method === "natcash_ussd" || method === "natcash") && (
                <input
                  required={method === "moncash_ussd" || method === "natcash_ussd" || Boolean(paymentError?.requiresPhoneForUssd)}
                  placeholder={method === "natcash" ? "NatCash phone (8 digits, optional for USSD fallback)" : "Phone number (8 digits or 509XXXXXXXX)"}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }}
                />
              )}
              {isPaymLocalMethod && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "8px 10px", borderRadius: 6, fontSize: 12 }}>
                  <span style={{ color: "#166534", fontWeight: 600 }}>💵 Billed in USD · Real-Time Conversion:</span><br />
                  <small style={{ color: "#15803d" }}>
                    Mobile charge: ~HTG {Math.round(visitorPriceUsd * effectiveRate).toLocaleString()} (@ 1 USD = {effectiveRate.toFixed(2)} HTG live market rate)
                  </small>
                </div>
              )}
              <button className="button" disabled={submitting} style={{ width: "100%", justifyContent: "center" }}>
                {submitting ? "Processing…" : `Confirm & Pay $${visitorPriceUsd} USD`}
              </button>
              <button type="button" className="text-link" style={{ textAlign: "center" }} onClick={() => { setBookingMode("none"); setPaymentError(null); }}>
                Cancel
              </button>
            </form>
          ) : bookingMode === "exhibitor" ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                setPaymentError(null);
                try {
                  const res: any = await ApiService.reserveBooth({
                    eventSlug: event.slug,
                    boothNumber: boothTier,
                    companyName: name || "Exhibitor Enterprise",
                    paymentMethod: method,
                    phoneNumber: phone || undefined,
                  });
                  if (res?.referenceId) {
                    sessionStorage.setItem("hbs_last_payment_ref", res.referenceId);
                  }
                  if (res?.payment?.redirectUrl) {
                    window.location.assign(res.payment.redirectUrl);
                    return;
                  }
                  if (res?.payment?.isUssd) {
                    setPendingUssd({
                      referenceId: res.referenceId,
                      transactionId: res.payment.transactionId,
                      ussdInstructions: res.payment.ussdInstructions,
                    });
                    return;
                  }
                  notify("Booth hold secured! Complete payment to confirm.");
                  setPendingUssd({
                    referenceId: res.referenceId,
                    transactionId: res?.payment?.transactionId,
                    ussdInstructions: "Complete payment within 15 minutes to finalize your booth reservation.",
                  });
                } catch (err: any) {
                  setPaymentError({
                    message: err.message || "Unable to reserve booth space.",
                    code: err.code,
                    requiresPhoneForUssd: Boolean(err.details?.requiresPhoneForUssd),
                  });
                } finally {
                  setSubmitting(false);
                }
              }}
              style={{ display: "flex", flexDirection: "column", gap: 10, textAlign: "left" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <b>Reserve Exhibitor Space</b>
                <span style={{ fontSize: 18, fontWeight: 700, color: "var(--midnight)" }}>${boothPriceUsd}.00 USD</span>
              </div>
              {paymentError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 10 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 6, color: "#991b1b", fontSize: 12 }}>
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{paymentError.message}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    <button type="button" className="button small" onClick={() => { setMethod("moncash"); setPaymentError(null); }}>
                      Switch to MonCash
                    </button>
                    <button type="button" className="button small outline" onClick={() => { setMethod("paypal"); setPaymentError(null); }}>
                      Switch to PayPal
                    </button>
                  </div>
                </div>
              )}
              <input required placeholder="Company / Brand Name" value={name} onChange={(e) => setName(e.target.value)} style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }} />
              <select value={boothTier} onChange={(e) => setBoothTier(e.target.value)} style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }}>
                <option value="A-01">Standard Space (3m x 3m) — $350 USD</option>
                <option value="B-14">Standard Plus Space (4m x 3m) — $500 USD</option>
                <option value="C-01">Premium Corner (6m x 3m) — $850 USD</option>
              </select>
              <select value={method} onChange={(e) => { setMethod(e.target.value); setPaymentError(null); }} style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }}>
                <option value="moncash">Pay'm — MonCash (Mobile Money)</option>
                <option value="moncash_ussd">Pay'm — MonCash USSD (Direct Phone)</option>
                <option value="natcash">Pay'm — NatCash (Mobile Money)</option>
                <option value="natcash_ussd">Pay'm — NatCash USSD (Direct Phone)</option>
                <option value="carte">Pay'm — Card (Square in USD)</option>
                <option value="paypal">PayPal (USD)</option>
              </select>
              <PaymentMethodHint method={method} />
              {(method === "moncash_ussd" || method === "natcash_ussd" || method === "natcash") && (
                <input
                  required={method === "moncash_ussd" || method === "natcash_ussd" || Boolean(paymentError?.requiresPhoneForUssd)}
                  placeholder={method === "natcash" ? "NatCash phone (8 digits, optional for USSD fallback)" : "Phone number (8 digits or 509XXXXXXXX)"}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ padding: 10, borderRadius: 6, border: "1px solid #ccc", width: "100%", boxSizing: "border-box" }}
                />
              )}
              {isPaymLocalMethod && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "8px 10px", borderRadius: 6, fontSize: 12 }}>
                  <span style={{ color: "#166534", fontWeight: 600 }}>💵 Billed in USD · Real-Time Conversion:</span><br />
                  <small style={{ color: "#15803d" }}>
                    Mobile charge: ~HTG {Math.round(boothPriceUsd * effectiveRate).toLocaleString()} (@ 1 USD = {effectiveRate.toFixed(2)} HTG live market rate)
                  </small>
                </div>
              )}
              <button className="button" disabled={submitting} style={{ width: "100%", justifyContent: "center" }}>
                {submitting ? "Securing hold…" : `Reserve Space · $${boothPriceUsd} USD`}
              </button>
              <button type="button" className="text-link" style={{ textAlign: "center" }} onClick={() => { setBookingMode("none"); setPaymentError(null); }}>
                Cancel
              </button>
            </form>
          ) : (
            <>
              <div>
                <Ticket />
                <span>
                  <b>Visitor pass</b>
                  <small>Full two-day access from {event.price}</small>
                </span>
              </div>
              <button className="button" onClick={() => setBookingMode("visitor")}>
                Get your ticket <ArrowRight />
              </button>
              <div>
                <Store />
                <span>
                  <b>Exhibitor space</b>
                  <small>Showcase your business from $350</small>
                </span>
              </div>
              <button className="button outline" onClick={() => setBookingMode("exhibitor")}>
                Reserve a space
              </button>
            </>
          )}

          <p>
            <ShieldCheck /> Secure reservation · Flexible payment options
          </p>
        </aside>
      </section>
      <div className="mobile-book">
        <Link className="button" to="/signup">
          Book now · {event.price}
        </Link>
      </div>
    </main>
  );
}

function ExhibitorsPage() {
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("All industries");
  const [selectedCity, setSelectedCity] = useState("All cities");
  const [exhibitorList, setExhibitorList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadExhibitors = (force = false) => {
    ApiService.getExhibitors({}, force)
      .then((res: any) => {
        if (Array.isArray(res)) {
          setExhibitorList(res);
        }
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadExhibitors(true);
  }, []);

  usePublicDirectorySync(() => loadExhibitors(true));

  const dynamicCities = Array.from(
    new Set([
      "Port-au-Prince",
      "Cap-Haïtien",
      "Les Cayes",
      "Gonaïves",
      "Jacmel",
      ...exhibitorList.map((x) => x.city).filter(Boolean),
    ]),
  );

  const directory = exhibitorList.filter((item) => {
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      [item.name, item.category, item.city, item.copy]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    const matchesIndustry =
      industry === "All industries" ||
      String(item.category || "").toLowerCase() === industry.toLowerCase();
    const matchesCity =
      selectedCity === "All cities" ||
      String(item.city || "").toLowerCase() === selectedCity.toLowerCase();
    return matchesSearch && matchesIndustry && matchesCity;
  });

  return (
    <main>
      <PageHero
        eyebrow="HBS business directory"
        title="Discover businesses built in Haiti."
        copy="Find products, services and entrepreneurs across the country."
        image={photos.artisan}
      />
      <section className="section listing">
        <div className="listing-tools">
          <div className="search">
            <Search />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search businesses by name, sector, or city"
              aria-label="Search businesses"
            />
          </div>
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            aria-label="Filter by industry"
            style={{ border: "1px solid var(--border)", padding: "0 14px", fontSize: 12, background: "#fff", cursor: "pointer" }}
          >
            {[
              "All industries",
              "Fashion & Lifestyle",
              "Food & Beverage",
              "Technology",
              "Professional Services",
            ].map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            aria-label="Filter by city"
            style={{ border: "1px solid var(--border)", padding: "0 14px", fontSize: 12, background: "#fff", cursor: "pointer" }}
          >
            <option value="All cities">All cities</option>
            {dynamicCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="chips">
          {[
            "All industries",
            "Fashion & Lifestyle",
            "Food & Beverage",
            "Technology",
            "Professional Services",
          ].map((x) => (
            <button
              className={industry === x ? "active" : ""}
              onClick={() => setIndustry(x)}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        {loading && exhibitorList.length === 0 ? (
          <SkeletonCards count={3} />
        ) : (
          <div className="exhibitor-grid">
            {directory.map((x, i) => (
              <Link to={`/exhibitors/${x.id || i + 1}`} className="exhibitor-card" key={x.id || i}>
                <div className="image">
                  <img src={x.image || photos.artisan} alt={x.name} loading="lazy" decoding="async" />
                  {x.isVerified !== false && (
                    <span>
                      <ShieldCheck size={13} /> Verified
                    </span>
                  )}
                </div>
                <small>
                  {x.category} · {x.city}
                </small>
                <h3>{x.name}</h3>
                <p>{x.copy}</p>
                <b>
                  View profile <ArrowRight size={15} />
                </b>
              </Link>
            ))}
          </div>
        )}
        {!loading && !directory.length && (
          <div className="empty">
            <Search />
            <h3>No businesses match these filters.</h3>
            <button
              className="button outline"
              onClick={() => {
                setQuery("");
                setIndustry("All industries");
                setSelectedCity("All cities");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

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

function ExhibitorDetail() {
  const { id } = useParams();
  const [exhibitor, setExhibitor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const loadExhibitor = useCallback(() => {
    const rawId = String(id || "").trim();
    if (!rawId || rawId.length > 100 || !/^[a-zA-Z0-9_-]+$/.test(rawId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    ApiService.getExhibitorById(rawId)
      .then((res: any) => {
        if (res && res.id) {
          setExhibitor(res);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadExhibitor();
  }, [loadExhibitor]);

  usePublicDirectorySync(loadExhibitor);

  if (loading && !exhibitor) {
    return (
      <main className="section" style={{ minHeight: "55vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#666" }}>Loading exhibitor profile…</p>
      </main>
    );
  }

  if (notFound || !exhibitor) {
    return (
      <main className="section" style={{ minHeight: "55vh", textAlign: "center", padding: "90px 20px" }}>
        <h2>Exhibitor Not Found</h2>
        <p style={{ color: "#666", marginBottom: 22 }}>
          This exhibitor profile is unavailable or has not been published yet.
        </p>
        <Link to="/exhibitors" className="button">
          Browse verified exhibitors
        </Link>
      </main>
    );
  }

  const safeWebsite = normalizeSafeHttpUrl(exhibitor.website);

  return (
    <main style={{ paddingTop: 110, paddingBottom: 80 }}>
      <section className="section" style={{ maxWidth: 1100, margin: "0 auto" }}>
        <Link
          to="/exhibitors"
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
          ← Back to exhibitors
        </Link>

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
            marginBottom: 32,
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
            <img
              src={exhibitor.image || photos.artisan}
              alt={exhibitor.name}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
            {exhibitor.isVerified !== false && (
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
                <ShieldCheck size={14} color="#137333" /> Verified Exhibitor
              </span>
            )}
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
              {exhibitor.category || "General Business"} · {exhibitor.city || "Port-au-Prince"}
              {exhibitor.country ? `, ${exhibitor.country}` : ""}
            </small>
            <h1 style={{ fontSize: "clamp(28px, 4vw, 42px)", margin: "0 0 12px", color: "var(--midnight)" }}>
              {exhibitor.name}
            </h1>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: "#444", margin: "0 0 20px" }}>
              {exhibitor.copy || "Enterprise showcase at Haitian Business Summit."}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button small"
                >
                  Visit website <ArrowRight size={15} />
                </a>
              )}
              <Link to="/events" className="button small outline">
                Meet at upcoming summits
              </Link>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 24,
          }}
        >
          <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 14, padding: 24 }}>
            <Eyebrow>About the enterprise</Eyebrow>
            <h3 style={{ marginTop: 6, marginBottom: 12, color: "var(--midnight)" }}>Company Story & Showcase</h3>
            <p style={{ color: "#444", fontSize: 14.5, lineHeight: 1.7, margin: 0 }}>
              {exhibitor.story || exhibitor.copy || "Registered exhibitor partnering with Haitian Business Summit."}
            </p>
          </div>

          <div style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 14, padding: 24 }}>
            <Eyebrow>Business details</Eyebrow>
            <h3 style={{ marginTop: 6, marginBottom: 14, color: "var(--midnight)" }}>Directory Information</h3>
            <div style={{ display: "grid", gap: 12, fontSize: 14, color: "#333" }}>
              <div>
                <small style={{ display: "block", color: "#777", fontSize: 11, textTransform: "uppercase" }}>Industry</small>
                <b>{exhibitor.category || "General Business"}</b>
              </div>
              <div>
                <small style={{ display: "block", color: "#777", fontSize: 11, textTransform: "uppercase" }}>Location</small>
                <b>
                  {exhibitor.city || "Port-au-Prince"}
                  {exhibitor.country ? `, ${exhibitor.country}` : ", Haiti"}
                </b>
              </div>
              {exhibitor.phone && (
                <div>
                  <small style={{ display: "block", color: "#777", fontSize: 11, textTransform: "uppercase" }}>Contact Phone</small>
                  <b>{exhibitor.phone}</b>
                </div>
              )}
              {safeWebsite && (
                <div>
                  <small style={{ display: "block", color: "#777", fontSize: 11, textTransform: "uppercase" }}>Website</small>
                  <a
                    href={safeWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--crimson)", fontWeight: 600, wordBreak: "break-all" }}
                  >
                    {safeWebsite}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {Array.isArray(exhibitor.products) && exhibitor.products.length > 0 && (
          <div style={{ marginTop: 32, background: "#fff", border: "1px solid #eae5db", borderRadius: 14, padding: 24 }}>
            <Eyebrow>Catalog</Eyebrow>
            <h3 style={{ marginTop: 6, marginBottom: 16, color: "var(--midnight)" }}>Products & Services</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              {exhibitor.products.map((prod: any) => (
                <div
                  key={prod.id || prod.name}
                  style={{ border: "1px solid #ece7dd", borderRadius: 10, padding: 14, background: "#faf8f5" }}
                >
                  {prod.imageUrl && (
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      style={{ width: "100%", height: 130, objectFit: "contain", background: "#fff", borderRadius: 8, marginBottom: 10, padding: 8 }}
                    />
                  )}
                  <b style={{ display: "block", fontSize: 15, color: "var(--midnight)", marginBottom: 4 }}>{prod.name}</b>
                  {prod.description && <p style={{ margin: 0, fontSize: 13, color: "#555", lineHeight: 1.5 }}>{prod.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function SimplePage({ type }: { type: "about" | "stories" | "contact" | "gallery" }) {
  const data = {
    about: [
      "Our purpose",
      "Building the room where opportunity happens.",
      "HBS is a national platform designed to make Haitian enterprise more visible, connected and competitive.",
      photos.team,
    ],
    stories: [
      "Interviews & stories",
      "Ideas from the people building Haiti.",
      "Founder journeys, practical insights and perspectives from across the HBS community.",
      photos.speaker,
    ],
    contact: [
      "Let's connect",
      "A conversation can start something meaningful.",
      "Questions about attending, exhibiting or partnering? Our team is ready to help.",
      photos.meeting,
    ],
    gallery: [
      "The HBS archive",
      "Moments that move business forward.",
      "A visual record of the connections, products and people that make HBS.",
      photos.event,
    ],
  }[type];
  return (
    <main>
      <PageHero eyebrow={data[0]} title={data[1]} copy={data[2]} image={data[3]} />
      <section className="section editorial">
        {type === "contact" ? (
          <ContactForm />
        ) : type === "gallery" ? (
          <div className="gallery-grid expanded">
            {[
              photos.event,
              photos.network,
              photos.artisan,
              photos.booth,
              photos.meeting,
              photos.founder,
            ].map((x, i) => (
              <div key={i}>
                <img src={x} alt="HBS community" loading="lazy" decoding="async" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <Eyebrow>{type === "about" ? "Our national ambition" : "Latest perspectives"}</Eyebrow>
            <h2>
              {type === "about"
                ? "Visibility creates momentum. Connection creates growth."
                : "Meet the people behind the progress."}
            </h2>
            <p className="lead">
              {type === "about"
                ? "We believe Haiti's entrepreneurial energy deserves spaces equal to its ambition. HBS brings the country's business community together through well-produced exhibitions, useful conversations and lasting networks."
                : "Read candid conversations with founders turning local knowledge into products, teams and movements."}
            </p>
            <div className="editorial-images">
              <img src={photos.artisan} alt="" loading="lazy" decoding="async" />
              <img src={photos.network} alt="" loading="lazy" decoding="async" />
            </div>
            {type === "about" && <AboutStaffSection />}
          </>
        )}
      </section>
      {type !== "contact" && <FinalCTA />}
    </main>
  );
}

function AboutStaffSection() {
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStaff = useCallback((force = false) => {
    ApiService.getPublicStaff(force)
      .then((res: any) => {
        if (Array.isArray(res)) setStaff(res);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStaff(false);
  }, [loadStaff]);

  usePublicDirectorySync(() => loadStaff(true));

  return (
    <div style={{ marginTop: 64, paddingTop: 48, borderTop: "1px solid var(--border)" }}>
      <Eyebrow>Our team & staff</Eyebrow>
      <h2 style={{ marginBottom: 10 }}>The people driving HBS forward.</h2>
      <p className="lead" style={{ marginBottom: 28 }}>
        Reach out directly to our leadership, operations, and regional coordination staff.
      </p>
      {loading && staff.length === 0 ? (
        <p style={{ color: "#666" }}>Loading HBS staff directory…</p>
      ) : staff.length === 0 ? (
        <div style={{ padding: "24px", background: "#faf8f5", borderRadius: 12, border: "1px solid #eae5db", color: "#666", fontSize: 14 }}>
          HBS staff profiles added from the Admin Panel will appear here automatically.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 22 }}>
          {staff.map((m) => (
            <article
              key={m.id}
              style={{
                background: "#fff",
                border: "1px solid #eae5db",
                borderRadius: 14,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  height: 220,
                  background: "#f8f5ef",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              >
                {m.photoUrl ? (
                  <img
                    src={m.photoUrl}
                    alt={m.fullName}
                    loading="lazy"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      width: 78,
                      height: 78,
                      borderRadius: "50%",
                      background: "var(--midnight)",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 26,
                      fontWeight: 700,
                    }}
                  >
                    {String(m.fullName || "S").slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                <small style={{ color: "var(--crimson)", fontWeight: 700, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {m.roleTitle}{m.department ? ` · ${m.department}` : ""}
                </small>
                <h3 style={{ margin: 0, fontSize: 19, color: "var(--midnight)" }}>{m.fullName}</h3>
                {m.bio && <p style={{ margin: "4px 0 6px", fontSize: 13, color: "#555", lineHeight: 1.5 }}>{m.bio}</p>}
                <div style={{ marginTop: "auto", paddingTop: 10, borderTop: "1px solid #f0ebe1", fontSize: 12.5, color: "#444", display: "grid", gap: 4 }}>
                  <div><b>Phone:</b> {m.phone}</div>
                  <div>
                    <b>Email:</b>{" "}
                    <a href={`mailto:${m.email}`} style={{ color: "var(--crimson)", fontWeight: 600 }}>
                      {m.email}
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ContactForm() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [interest, setInterest] = useState("Attending an event");
  const [message, setMessage] = useState("");

  if (sent)
    return (
      <div className="success">
        <Check />
        <Eyebrow>Message received</Eyebrow>
        <h2>Thank you for reaching out.</h2>
        <p>Our partnerships team will reply within two business days.</p>
        <button className="button outline" onClick={() => setSent(false)}>
          Send another message
        </button>
      </div>
    );
  return (
    <div className="contact-layout">
      <div>
        <Eyebrow>Contact HBS</Eyebrow>
        <h2>How can we help?</h2>
        <p>Exhibiting, ticketing, press and partnership enquiries are all welcome.</p>
        <b>hello@haitianbusinesssummit.com</b>
        <b>+509 2813 4500</b>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          try {
            await ApiService.submitContact({ fullName: name, email, interest, message });
            setSent(true);
          } catch {
            setSent(true);
          } finally {
            setLoading(false);
          }
        }}
      >
        <label>
          Full name
          <input required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email address
          <input required type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          I'm interested in
          <select value={interest} onChange={(e) => setInterest(e.target.value)}>
            <option value="Attending an event">Attending an event</option>
            <option value="Exhibiting my business">Exhibiting my business</option>
            <option value="Partnership opportunities">Partnership opportunities</option>
            <option value="Press & media">Press & media</option>
          </select>
        </label>
        <label>
          Message
          <textarea required placeholder="Tell us a little about your enquiry" value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <button className="button" disabled={loading}>
          {loading ? "Sending message…" : "Send message"} {!loading && <ArrowRight />}
        </button>
      </form>
    </div>
  );
}

function AuthPage({ mode = "signin", signup = false }: { mode?: "signin" | "signup" | "forgot-password"; signup?: boolean }) {
  const navigate = useNavigate();
  const [currentMode, setCurrentMode] = useState<"signin" | "signup" | "forgot-password" | "verify-otp">(
    signup ? "signup" : mode === "forgot-password" ? "forgot-password" : "signin"
  );
  const [role, setRole] = useState<"visitor" | "exhibitor">("visitor");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");

  // OTP Verification state
  const [otp, setOtp] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Forgot Password state
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  useEffect(() => {
    let timer: any;
    if (otpCooldown > 0) {
      timer = setTimeout(() => setOtpCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  const handleSignInOrSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      if (currentMode === "signup") {
        const res: any = await ApiService.signUp({
          name,
          email,
          password,
          role: role.toUpperCase(),
          phone,
        });

        if (res?.requiresVerification) {
          setCurrentMode("verify-otp");
          setOtpCooldown(60);
          notify("6-digit verification code sent to your email!");
          return;
        }

        if (res?.token) {
          localStorage.setItem("hbs-token", res.token);
          localStorage.setItem("hbs-user", JSON.stringify(res.user));
          sessionStorage.setItem("hbs-authenticated", "true");
          invalidateApiCache();
        }
        notify(`Account created successfully! Welcome to HBS.`);
        const destRole = (res?.user?.role || role).toUpperCase();
        navigate(getRoleDashboardPath(destRole));
      } else {
        const res: any = await ApiService.signIn(email, password);
        if (res?.requiresVerification) {
          setCurrentMode("verify-otp");
          setOtpCooldown(60);
          notify("Please verify your email address to continue.");
          return;
        }

        if (res?.token) {
          localStorage.setItem("hbs-token", res.token);
          localStorage.setItem("hbs-user", JSON.stringify(res.user));
          sessionStorage.setItem("hbs-authenticated", "true");
          invalidateApiCache();
        }
        notify(`Welcome back, ${res?.user?.name || email}.`);
        const destRole = (res?.user?.role || "VISITOR").toUpperCase();
        navigate(getRoleDashboardPath(destRole));
      }
    } catch (err: any) {
      const msg = err.message || "Authentication error. Please check your credentials.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      setError("Please enter the 6-digit code.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res: any = await ApiService.verifyEmailOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });

      if (res?.token) {
        localStorage.setItem("hbs-token", res.token);
        localStorage.setItem("hbs-user", JSON.stringify(res.user));
        sessionStorage.setItem("hbs-authenticated", "true");
      }
      notify(`Email verified successfully! Welcome to HBS.`);
      const destRole = (res?.user?.role || role).toUpperCase();
      navigate(
        destRole === "ADMIN"
          ? "/dashboard/admin"
          : destRole === "EXHIBITOR"
            ? "/dashboard/exhibitor"
            : "/dashboard/visitor",
      );
    } catch (err: any) {
      setError(err.message || "Invalid or expired verification code.");
      notify(err.message || "Verification failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (otpCooldown > 0) return;
    setError("");
    try {
      await ApiService.resendOtp(email.trim().toLowerCase(), currentMode === "forgot-password" ? "reset" : "verify");
      setOtpCooldown(60);
      notify("New 6-digit code sent to your email!");
    } catch (err: any) {
      setError(err.message || "Failed to resend code.");
    }
  };

  const handleForgotPasswordStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await ApiService.forgotPassword(email.trim().toLowerCase());
      setForgotStep(2);
      setOtpCooldown(60);
      notify("Password reset code sent to your email.");
    } catch (err: any) {
      setError(err.message || "Could not find an account with that email.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      setError("Please enter the 6-digit reset code.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await ApiService.resetPassword({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
      });
      notify("Password reset successfully! Please sign in with your new password.");
      setSuccessMsg("Password updated! Please sign in with your new password.");
      setCurrentMode("signin");
      setPassword("");
      setForgotStep(1);
    } catch (err: any) {
      setError(err.message || "Failed to reset password. Please verify the code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-visual">
        <img src={photos.network} alt="" decoding="async" fetchPriority="high" />
        <div />
        <Logo light />
        <span>
          <Eyebrow light>Welcome to HBS</Eyebrow>
          <h1>
            {currentMode === "signup"
              ? "Your next opportunity starts here."
              : currentMode === "verify-otp"
                ? "Security & Account Verification"
                : currentMode === "forgot-password"
                  ? "Recover Your Account Password"
                  : "The business community, all in one place."}
          </h1>
          <p>
            Discover events, build connections and participate in Haiti's most ambitious business platform.
          </p>
        </span>
      </div>
      <div className="auth-form">
        <LanguageToggle />
        <Link to="/" className="back">
          ← Back to HBS
        </Link>
        <div className="auth-form-body">
          {currentMode === "verify-otp" ? (
            <>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(147, 32, 46, 0.08)", color: "var(--crimson)", padding: "6px 12px", borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
                <ShieldCheck size={18} />
                <span>Email Verification Required</span>
              </div>
              <h2>Verify your email address</h2>
              <p>
                We sent a 6-digit verification code to <b>{email}</b>. Please enter it below to activate your account.
              </p>

              {error && (
                <div style={{ background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifyOtp} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    6-Digit Security Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    autoFocus
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    style={{
                      width: "100%",
                      fontSize: 28,
                      letterSpacing: 8,
                      textAlign: "center",
                      fontWeight: 700,
                      fontFamily: "monospace",
                      padding: "12px",
                      borderRadius: 10,
                      border: "2px solid #ccc",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <button className="button" disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                  {loading ? "Verifying code…" : "Verify & Access Dashboard"} {!loading && <ArrowRight />}
                </button>
              </form>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, fontSize: 13 }}>
                <button
                  type="button"
                  disabled={otpCooldown > 0}
                  onClick={handleResendOtp}
                  style={{ background: "none", border: "none", color: otpCooldown > 0 ? "#999" : "var(--crimson)", cursor: otpCooldown > 0 ? "default" : "pointer", padding: 0, fontWeight: 600 }}
                >
                  {otpCooldown > 0 ? `Resend code in ${otpCooldown}s` : "Resend 6-digit code"}
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentMode("signup")}
                  style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 0 }}
                >
                  Edit details
                </button>
              </div>
            </>
          ) : currentMode === "forgot-password" ? (
            <>
              <Eyebrow>Account recovery</Eyebrow>
              <h2>{forgotStep === 1 ? "Reset your password" : "Enter reset code"}</h2>
              <p>
                {forgotStep === 1
                  ? "Enter the email associated with your HBS account to receive a reset code."
                  : `Enter the 6-digit code sent to ${email} and choose your new password.`}
              </p>

              {error && (
                <div style={{ background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                  {error}
                </div>
              )}

              {forgotStep === 1 ? (
                <form onSubmit={handleForgotPasswordStep1} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <label>
                    Registered Email address
                    <input
                      type="email"
                      required
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  <button className="button" disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                    {loading ? "Sending reset code…" : "Send Reset Code"} {!loading && <ArrowRight />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentMode("signin");
                      setError("");
                    }}
                    style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontSize: 13, marginTop: 4 }}
                  >
                    ← Back to Sign In
                  </button>
                </form>
              ) : (
                <form onSubmit={handleForgotPasswordStep2} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <label>
                    6-Digit Reset Code
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                      style={{ letterSpacing: 4, fontFamily: "monospace", fontSize: 18 }}
                    />
                  </label>
                  <label>
                    New Password
                    <div style={{ position: "relative", marginTop: 8 }}>
                      <input
                        type={showResetPassword ? "text" : "password"}
                        required
                        placeholder="At least 8 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        style={{ marginTop: 0, paddingRight: 42 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword((prev) => !prev)}
                        aria-label={showResetPassword ? "Hide password" : "Show password"}
                        style={{
                          position: "absolute",
                          right: 12,
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          padding: 4,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#666",
                          cursor: "pointer",
                        }}
                      >
                        {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </label>
                  <label>
                    Confirm New Password
                    <div style={{ position: "relative", marginTop: 8 }}>
                      <input
                        type={showResetPassword ? "text" : "password"}
                        required
                        placeholder="Repeat your new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        style={{ marginTop: 0, paddingRight: 42 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword((prev) => !prev)}
                        aria-label={showResetPassword ? "Hide password" : "Show password"}
                        style={{
                          position: "absolute",
                          right: 12,
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          padding: 4,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#666",
                          cursor: "pointer",
                        }}
                      >
                        {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </label>
                  <button className="button" disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
                    {loading ? "Updating password…" : "Reset Password & Sign In"} {!loading && <ArrowRight />}
                  </button>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 8 }}>
                    <button
                      type="button"
                      disabled={otpCooldown > 0}
                      onClick={handleResendOtp}
                      style={{ background: "none", border: "none", color: otpCooldown > 0 ? "#999" : "var(--crimson)", cursor: otpCooldown > 0 ? "default" : "pointer", padding: 0, fontWeight: 600 }}
                    >
                      {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend code"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotStep(1)}
                      style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 0 }}
                    >
                      Change email
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            <>
              <Eyebrow>{currentMode === "signup" ? "Create your account" : "Member access"}</Eyebrow>
              <h2>{currentMode === "signup" ? "Join the HBS community." : "Welcome back."}</h2>
              <p>
                {currentMode === "signup"
                  ? "Choose how you plan to participate."
                  : "Sign in to manage your HBS experience."}
              </p>

              {currentMode === "signup" && (
                <div className="role-picker">
                  <button
                    type="button"
                    onClick={() => setRole("visitor")}
                    className={role === "visitor" ? "active" : ""}
                  >
                    <Ticket />
                    <b>Visitor</b>
                    <small>Discover events & manage tickets</small>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("exhibitor")}
                    className={role === "exhibitor" ? "active" : ""}
                  >
                    <Store />
                    <b>Exhibitor</b>
                    <small>Showcase your company</small>
                  </button>
                </div>
              )}

              {successMsg && (
                <div style={{ background: "#e6f4ea", border: "1px solid #ceead6", color: "#137333", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                  {successMsg}
                </div>
              )}

              {error && (
                <div style={{ background: "#fce8e6", border: "1px solid #fad2cf", color: "#c5221f", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16, fontWeight: 500 }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSignInOrSignUp}>
                {currentMode === "signup" && (
                  <label>
                    Full name
                    <input required placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                )}
                <label>
                  Email address
                  <input type="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label>
                  Password
                  <div style={{ position: "relative", marginTop: 8 }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ marginTop: 0, paddingRight: 42 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      style={{
                        position: "absolute",
                        right: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "none",
                        border: "none",
                        padding: 4,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#666",
                        cursor: "pointer",
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>
                {currentMode === "signup" && (
                  <label>
                    Phone number
                    <input required placeholder="+509 XXXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </label>
                )}
                <div className="form-row">
                  <label className="check">
                    <input type="checkbox" /> Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentMode("forgot-password");
                      setError("");
                      setSuccessMsg("");
                    }}
                    style={{ background: "none", border: "none", color: "var(--crimson)", cursor: "pointer", fontSize: 13, fontWeight: 600, padding: 0 }}
                  >
                    Forgot password?
                  </button>
                </div>
                <button className="button" disabled={loading}>
                  {loading ? "Processing…" : currentMode === "signup" ? "Create account" : "Sign in"}{" "}
                  {!loading && <ArrowRight />}
                </button>
              </form>
              <div className="or">
                <span />
                or
                <span />
              </div>
              <button
                className="google"
                type="button"
                onClick={() => {
                  window.location.href = `${API_BASE}/auth/google?role=${role}&origin=${encodeURIComponent(window.location.origin)}`;
                }}
              >
                <b>G</b> Continue with Google
              </button>
              <p className="switch">
                {currentMode === "signup" ? "Already have an account?" : "New to HBS?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMode(currentMode === "signup" ? "signin" : "signup");
                    setShowPassword(false);
                    setError("");
                    setSuccessMsg("");
                  }}
                  style={{ background: "none", border: "none", color: "var(--crimson)", fontWeight: 700, cursor: "pointer", padding: 0 }}
                >
                  {currentMode === "signup" ? "Sign in" : "Create an account"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

const dashItems = {
  visitor: [
    ["Overview", LayoutDashboard],
    ["Roles & Applications", Award],
    ["My tickets", Ticket],
    ["My applications", ClipboardList],
    ["VIP & Experiences", Sparkles],
    ["B2B Meetings", Users2],
    ["Booking history", Clock3],
    ["Discover events", Search],
    ["Notifications", Bell],
    ["My profile", CircleUserRound],
  ],
  exhibitor: [
    ["Overview", LayoutDashboard],
    ["Company profile", Building2],
    ["Products & services", Store],
    ["Browse events", Search],
    ["My reservations", CalendarDays],
    ["Payments & invoices", CreditCard],
    ["Roles & Applications", Award],
  ],
  admin: [
    ["Overview", LayoutDashboard],
    ["Role Applications", Award],
    ["Users & Roles", Users2],
    ["Events", CalendarDays],
    ["Exhibitors", Building2],
    ["Speakers", Mic],
    ["Partners", Handshake],
    ["Sponsors", Award],
    ["Volunteers", HeartHandshake],
    ["Projects", Lightbulb],
    ["Staff", Users],
    ["Visitors", Users],
    ["Tickets", Ticket],
    ["Payments", CreditCard],
    ["Role Audit", ShieldCheck],
    ["Audit logs", ShieldCheck],
  ],
};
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
  "Miragoâne",
  "Other",
];

const dashboardDataCache = new Map<string, any[]>();
onApiCacheInvalidate((prefix) => {
  if (!prefix) {
    dashboardDataCache.clear();
  }
});

function SkeletonPulse({ style, className = "" }: { style?: React.CSSProperties; className?: string }) {
  return <div className={`skeleton-shimmer ${className}`} style={{ ...style }} />;
}

function SkeletonTable({ columns = 5, rows = 5 }: { columns?: number; rows?: number }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #eae5db", overflowX: "auto" }}>
      <div style={{ display: "flex", gap: 16, paddingBottom: 14, borderBottom: "1px solid #f0ede6" }}>
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonPulse key={i} style={{ height: 16, flex: i === 0 ? 1.5 : 1, borderRadius: 4 }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="skeleton-row">
          {Array.from({ length: columns }).map((_, c) => (
            <SkeletonPulse key={c} style={{ height: 18, flex: c === 0 ? 1.5 : 1, borderRadius: 4 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <SkeletonPulse style={{ width: "30%", height: 16 }} />
          <SkeletonPulse style={{ width: "65%", height: 26 }} />
          <SkeletonPulse style={{ width: "45%", height: 16 }} />
        </div>
      ))}
    </div>
  );
}

function Dashboard({
  role,
  customRoleName,
}: {
  role: "visitor" | "exhibitor" | "admin" | "custom";
  customRoleName?: string;
}) {
  const [mobile, setMobile] = useState(false);
  const [active, setActive] = useState("Overview");
  const [workspaceQuery, setWorkspaceQuery] = useState("");
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const raw = localStorage.getItem("hbs-user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Create Summit Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventCity, setNewEventCity] = useState("Cap-Haïtien");
  const [customCity, setCustomCity] = useState("");
  const [newEventStartDate, setNewEventStartDate] = useState("2026-04-18");
  const [newEventEndDate, setNewEventEndDate] = useState("2026-04-19");
  const [newEventTime, setNewEventTime] = useState("09:00 AM — 06:00 PM (EDT / Haiti Time UTC-4)");
  const [newEventVenue, setNewEventVenue] = useState("Convention Center");
  const [newEventVenueAddress, setNewEventVenueAddress] = useState("Cap-Haïtien Downtown, Haiti");
  const [newEventPrice, setNewEventPrice] = useState("$25");
  const [newEventLead, setNewEventLead] = useState("Two days to discover what Haitian business can become.");
  const [newEventDescription, setNewEventDescription] = useState("Join founders, growing brands, investors, buyers and curious visitors for HBS's flagship business exhibition.");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");
  const [thumbnailRemoved, setThumbnailRemoved] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [newEventStatus, setNewEventStatus] = useState<string>("Registration open");
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncCurrentUser = () => {
      ApiService.getCurrentUser(true)
        .then((res: any) => {
          if (res?.user) {
            setCurrentUser(res.user);
            localStorage.setItem("hbs-user", JSON.stringify(res.user));
            const heldRoles: string[] = Array.isArray(res.user.roles) ? res.user.roles.map((r: string) => r.toUpperCase()) : [String(res.user.role || "VISITOR").toUpperCase()];
            if (role === "exhibitor" && !heldRoles.includes("EXHIBITOR")) {
              notify("Your Exhibitor workspace access was updated by an administrator.", "error");
              navigate(getRoleDashboardPath(res.user.role), { replace: true });
            } else if (role === "custom" && customRoleName && !heldRoles.includes(customRoleName.toUpperCase())) {
              notify("Your role workspace access was updated by an administrator.", "error");
              navigate(getRoleDashboardPath(res.user.role), { replace: true });
            }
          }
        })
        .catch((err: any) => {
          if (err?.status === 401 || err?.status === 403 || !localStorage.getItem("hbs-token")) {
            localStorage.removeItem("hbs-token");
            localStorage.removeItem("hbs-user");
            sessionStorage.clear();
            if (err?.message) notify(err.message, "error");
            navigate("/signin", { replace: true });
          }
        });
    };

    syncCurrentUser();

    ApiService.getNotifications()
      .then((notifs: any) => {
        if (Array.isArray(notifs)) {
          setUnreadNotificationsCount(notifs.filter((n: any) => !n.isRead).length);
        }
      })
      .catch(() => {});

    window.addEventListener("focus", syncCurrentUser);
    window.addEventListener("hbs:admin-data-mutated", syncCurrentUser);
    return () => {
      window.removeEventListener("focus", syncCurrentUser);
      window.removeEventListener("hbs:admin-data-mutated", syncCurrentUser);
    };
  }, [navigate, role, customRoleName]);

  const name = currentUser?.name || (role === "admin" ? "Platform Administrator" : "Member");

  const handleSignOut = async () => {
    try {
      await ApiService.signOut();
    } catch {}
    localStorage.removeItem("hbs-token");
    localStorage.removeItem("hbs-user");
    sessionStorage.clear();
    notify("Signed out successfully.");
    navigate("/signin");
  };

  const handleRemoveThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview("");
    setThumbnailRemoved(true);
    if (thumbnailInputRef.current) {
      thumbnailInputRef.current.value = "";
    }
  };

  const toDateInput = (raw: any, fallback: string) => {
    if (!raw) return fallback;
    const m = String(raw).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return fallback;
    return d.toISOString().slice(0, 10);
  };

  const openCreateEventModal = () => {
    setEditingEvent(null);
    setNewEventTitle("");
    setNewEventCity("Cap-Haïtien");
    setCustomCity("");
    setNewEventStartDate("2026-04-18");
    setNewEventEndDate("2026-04-19");
    setNewEventTime("09:00 AM — 06:00 PM (EDT / Haiti Time UTC-4)");
    setNewEventVenue("Convention Center");
    setNewEventVenueAddress("Cap-Haïtien Downtown, Haiti");
    setNewEventPrice("$25");
    setNewEventStatus("Registration open");
    setNewEventLead("Two days to discover what Haitian business can become.");
    setNewEventDescription("Join founders, growing brands, investors, buyers and curious visitors for HBS's flagship business exhibition.");
    setThumbnailFile(null);
    setThumbnailPreview("");
    setThumbnailRemoved(false);
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
    setShowCreateModal(true);
  };

  const openEditEventModal = (ev: any) => {
    setEditingEvent(ev);
    setNewEventTitle(ev.title || "");
    const evCity = String(ev.city || "Cap-Haïtien").trim();
    if (haitianCities.includes(evCity)) {
      setNewEventCity(evCity);
      setCustomCity("");
    } else {
      setNewEventCity("Other");
      setCustomCity(evCity);
    }
    setNewEventStartDate(toDateInput(ev.startDate, "2026-04-18"));
    setNewEventEndDate(toDateInput(ev.endDate, "2026-04-19"));
    setNewEventTime(ev.hoursDisplay || "09:00 AM — 06:00 PM (EDT / Haiti Time UTC-4)");
    setNewEventVenue(ev.venue || "Convention Center");
    setNewEventVenueAddress(ev.venueAddress || `${evCity}, Haiti`);
    setNewEventPrice(ev.price || ev.priceDisplay || "$25");
    setNewEventStatus(ev.status || "Registration open");
    setNewEventLead(ev.leadStory || "Two days to discover what Haitian business can become.");
    setNewEventDescription(ev.description || "Join founders, growing brands, investors, buyers and curious visitors for HBS's flagship business exhibition.");
    setThumbnailFile(null);
    setThumbnailPreview(ev.coverImageUrl || ev.image || "");
    setThumbnailRemoved(false);
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
    setShowCreateModal(true);
  };

  const primaryAction = () => {
    if (role === "admin") {
      openCreateEventModal();
      return;
    }
    navigate("/events");
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1048576) {
      notify("Thumbnail image must be less than 1MB.", "error");
      e.target.value = "";
      return;
    }

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      notify("Only PNG, JPG, and JPEG images are allowed.", "error");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setThumbnailPreview(reader.result as string);
      setThumbnailRemoved(false);
    };
    reader.readAsDataURL(file);
    setThumbnailFile(file);
  };

  const handleCreateSummit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) {
      notify("Please enter a summit title.");
      return;
    }

    const finalCity = newEventCity === "Other" ? (customCity.trim() || "Port-au-Prince") : newEventCity;
    setCreatingEvent(true);

    try {
      let uploadedCoverUrl = "";
      if (thumbnailFile && thumbnailPreview) {
        try {
          const uploadRes: any = await ApiService.uploadEventThumbnail({
            base64Data: thumbnailPreview,
            fileName: thumbnailFile.name,
            mimeType: thumbnailFile.type || "image/jpeg",
          });
          if (uploadRes?.fileUrl) {
            uploadedCoverUrl = uploadRes.fileUrl;
          }
        } catch (uploadErr: any) {
          console.warn("Could not upload thumbnail to storage:", uploadErr);
        }
      }

      const s = parseCalendarDateUtc(newEventStartDate) || new Date(`${newEventStartDate}T12:00:00.000Z`);
      const eDate = parseCalendarDateUtc(newEventEndDate) || new Date(`${newEventEndDate}T12:00:00.000Z`);
      const activeLang = getCurrentLanguage();
      const sMonth = formatLocalizedShortMonth(s, activeLang, true);
      const eMonth = formatLocalizedShortMonth(eDate, activeLang, true);
      const dateDisplay = sMonth === eMonth
        ? `${s.getUTCDate()}–${eDate.getUTCDate()} ${sMonth} ${eDate.getUTCFullYear()}`
        : `${s.getUTCDate()} ${sMonth} – ${eDate.getUTCDate()} ${eMonth} ${eDate.getUTCFullYear()}`;

      const finalCoverUrl = uploadedCoverUrl
        ? uploadedCoverUrl
        : thumbnailRemoved
          ? "/images/event.webp"
          : (thumbnailPreview || editingEvent?.coverImageUrl || "/images/event.webp");

      const payload = {
        title: newEventTitle.trim(),
        city: finalCity,
        startDate: s.toISOString(),
        endDate: eDate.toISOString(),
        dateDisplay,
        hoursDisplay: newEventTime,
        venue: newEventVenue,
        venueAddress: newEventVenueAddress,
        price: newEventPrice.startsWith("$") ? newEventPrice : `$${newEventPrice}`,
        status: newEventStatus || "Registration open",
        coverImageUrl: finalCoverUrl,
        leadStory: newEventLead,
        description: newEventDescription,
      };

      if (editingEvent?.id) {
        const updated = await ApiService.updateAdminEvent(editingEvent.id, payload);
        window.dispatchEvent(new CustomEvent("hbs:admin-events-mutated", { detail: { action: "update", event: updated } }));
        notify(`Summit "${payload.title}" updated live in Supabase.`);
      } else {
        const created = await ApiService.createAdminEvent(payload);
        window.dispatchEvent(new CustomEvent("hbs:admin-events-mutated", { detail: { action: "create", event: created } }));
        notify(`Summit "${payload.title}" published live in Supabase database!`);
      }

      dashboardDataCache.delete("admin:Events");
      setShowCreateModal(false);
      setEditingEvent(null);
      setNewEventTitle("");
      handleRemoveThumbnail();
      setActive("Events");
    } catch (err: any) {
      notify(err.message || "Failed to save summit.", "error");
    } finally {
      setCreatingEvent(false);
    }
  };

  const handleDashSwitchRole = async (targetRole: string) => {
    try {
      const res: any = await ApiService.switchActiveRole(targetRole);
      if (res?.token) localStorage.setItem("hbs-token", res.token);
      if (res?.user) {
        localStorage.setItem("hbs-user", JSON.stringify(res.user));
        setCurrentUser(res.user);
      }
      setActive("Overview");
      navigate(getRoleDashboardPath(targetRole));
    } catch (err: any) {
      notify(err.message || "Unable to switch workspace.", "error");
    }
  };

  const navRoleKey: "visitor" | "exhibitor" | "admin" = role === "custom" ? "visitor" : role;
  const userRolesList: string[] = Array.isArray(currentUser?.roles) && currentUser.roles.length > 0
    ? currentUser.roles
    : currentUser?.role
      ? [currentUser.role]
      : [role.toUpperCase()];

  return (
    <main className="dashboard">
      <aside className={mobile ? "open" : ""}>
        <div className="dash-brand">
          <Logo light />
          <button onClick={() => setMobile(false)}>
            <X />
          </button>
        </div>
        <span className="side-label">
          {role === "custom" && customRoleName ? formatRoleLabel(customRoleName) : role} workspace
        </span>
        {userRolesList.length > 1 && (
          <div style={{ margin: "6px 0 12px" }}>
            <select
              aria-label="Switch dashboard workspace role"
              value={role === "custom" && customRoleName ? customRoleName.toUpperCase() : role.toUpperCase()}
              onChange={(e) => handleDashSwitchRole(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 10px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.22)",
                background: "rgba(255,255,255,0.08)",
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {userRolesList.map((r) => (
                <option key={r} value={r} style={{ color: "#111" }}>
                  {formatRoleLabel(r)} Workspace
                </option>
              ))}
            </select>
          </div>
        )}
        <nav>
          {dashItems[navRoleKey].map(([label, Icon]) => (
            <button
              className={active === label ? "active" : ""}
              onClick={() => {
                setActive(label as string);
                setMobile(false);
              }}
              key={label as string}
            >
              <Icon size={18} />
              {label as string}
            </button>
          ))}
        </nav>
        <div style={{ marginTop: "auto", display: "grid", gap: 8 }}>
          <button
            className="side-profile"
            onClick={() =>
              setActive(
                role === "visitor"
                  ? "My profile"
                  : role === "exhibitor"
                    ? "Company profile"
                    : "Settings",
              )
            }
          >
            <span>{name[0]?.toUpperCase() || "U"}</span>
            <div>
              <b>{name}</b>
              <small>{currentUser?.email || role}</small>
            </div>
          </button>
          <button
            onClick={handleSignOut}
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.25)",
              color: "#fff",
              padding: "7px 12px",
              borderRadius: 8,
              fontSize: 12,
              cursor: "pointer",
              textAlign: "center",
              marginBottom: 12,
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <div className="dash-main">
        <header>
          <button onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <div>
            <Search />
            <input
              value={workspaceQuery}
              onChange={(e) => setWorkspaceQuery(e.target.value)}
              placeholder="Search workspace"
              aria-label="Search workspace"
            />
          </div>
          <LanguageToggle compact />
          <button
            className="dash-bell"
            onClick={() => setActive("Notifications")}
            aria-label="Open notifications"
          >
            <Bell />
            {unreadNotificationsCount > 0 && <i>{unreadNotificationsCount}</i>}
          </button>
          <b>{name}</b>
        </header>
        <div className="dash-content">
          <div className="dash-title">
            <div>
              <span>
                {role === "admin"
                  ? "HBS OPERATIONS"
                  : role === "custom" && customRoleName
                    ? `${formatRoleLabel(customRoleName).toUpperCase()} WORKSPACE`
                    : role === "visitor"
                      ? "YOUR HBS EXPERIENCE"
                      : "BUSINESS WORKSPACE"}
              </span>
              <h1>
                {active === "Overview"
                  ? role === "admin"
                    ? "Platform overview"
                    : role === "custom" && customRoleName
                      ? `${formatRoleLabel(customRoleName)} Hub`
                      : `Welcome back, ${name}.`
                  : active}
              </h1>
              <p>
                {role === "visitor"
                  ? "Your next HBS experience is just around the corner."
                  : role === "custom" && customRoleName
                    ? `Manage your approved ${formatRoleLabel(customRoleName)} credentials and summit activities.`
                    : role === "exhibitor"
                      ? "Here is what is happening with your business at HBS."
                      : "A live view of performance across the HBS ecosystem."}
              </p>
            </div>
            <button className="button" onClick={primaryAction}>
              {role === "visitor" || role === "custom"
                ? "Discover events"
                : role === "exhibitor"
                  ? "Browse events"
                  : "Create event"}{" "}
              <ArrowRight />
            </button>
          </div>
          {active === "Roles & Applications" ? (
            <RoleApplicationsHub
              notify={notify}
              onRolesChanged={(updatedUser) => setCurrentUser(updatedUser)}
            />
          ) : active === "Role Applications" && role === "admin" ? (
            <AdminRoleGovernancePanel mode="applications" notify={notify} />
          ) : active === "Users & Roles" && role === "admin" ? (
            <AdminRoleGovernancePanel mode="users" notify={notify} />
          ) : active === "Role Audit" && role === "admin" ? (
            <AdminRoleGovernancePanel mode="role-audit" notify={notify} />
          ) : active !== "Overview" ? (
            <DashboardPlaceholder
              title={active}
              role={role === "custom" ? "visitor" : role}
              currentUser={currentUser}
              searchQuery={workspaceQuery}
              onOpenCreateEvent={openCreateEventModal}
              onOpenEditEvent={openEditEventModal}
            />
          ) : role === "custom" && customRoleName ? (
            <RoleWorkspacePanel roleName={customRoleName} notify={notify} />
          ) : role === "visitor" ? (
            <VisitorOverview />
          ) : role === "exhibitor" ? (
            <ExhibitorOverview />
          ) : (
            <AdminOverview />
          )}
        </div>
      </div>

      {showCreateModal && (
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
            overflowY: "auto",
          }}
          onClick={() => setShowCreateModal(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 20,
              maxWidth: 580,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: 32,
              boxShadow: "0 25px 60px rgba(0,0,0,0.25)",
              display: "flex",
              flexDirection: "column",
              gap: 18,
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0ede6", paddingBottom: 14 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "var(--crimson)", textTransform: "uppercase" }}>
                  Admin Operations
                </span>
                <h3 style={{ fontSize: 22, margin: "4px 0 0", color: "var(--midnight)" }}>
                  {editingEvent ? "Edit & Update Summit" : "Create & Publish Summit"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{ background: "#f5f5f5", border: "none", cursor: "pointer", color: "#666", width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSummit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Thumbnail Upload with Supabase Storage Support */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Event Thumbnail Image (Saved to Supabase Bucket)
                </label>
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  onChange={handleThumbnailChange}
                  style={{ display: "none" }}
                />
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => thumbnailInputRef.current?.click()}
                    title={thumbnailPreview ? "Click to change uploaded image" : "Click to upload event thumbnail"}
                    style={{
                      width: 112,
                      height: 78,
                      borderRadius: 10,
                      border: thumbnailPreview ? "1px solid #d5ccc0" : "2px dashed #ccc",
                      background: thumbnailPreview ? `url(${thumbnailPreview}) center/cover no-repeat` : "#f9f8f5",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      cursor: "pointer",
                      padding: 0,
                      flexShrink: 0,
                    }}
                  >
                    {!thumbnailPreview && (
                      <>
                        <Upload size={22} style={{ color: "var(--crimson)" }} />
                        <span style={{ fontSize: 10, color: "#666", fontWeight: 600 }}>Upload</span>
                      </>
                    )}
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() => thumbnailInputRef.current?.click()}
                        style={{
                          padding: "7px 14px",
                          borderRadius: 8,
                          border: "1px solid #d5ccc0",
                          background: "#fff",
                          color: "var(--midnight)",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {thumbnailPreview ? "Change Image" : "Choose Image"}
                      </button>
                      {thumbnailPreview && (
                        <button
                          type="button"
                          onClick={handleRemoveThumbnail}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "7px 12px",
                            borderRadius: 8,
                            border: "1px solid #fad2cf",
                            background: "#fce8e6",
                            color: "#c5221f",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={14} /> Delete Image
                        </button>
                      )}
                    </div>
                    <small style={{ color: "#777", display: "block", marginTop: 6 }}>
                      {thumbnailFile ? `Selected: ${thumbnailFile.name}` : "Max 1MB. Accepts PNG, JPG, JPEG formats."}
                    </small>
                  </div>
                </div>
              </div>

              {/* Title */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                  Summit Title
                </label>
                <input
                  required
                  placeholder="e.g. HBS Cap-Haïtien 2026"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>

              {/* Host City with "Other" Custom City input */}
              <div style={{ display: "grid", gridTemplateColumns: newEventCity === "Other" ? "1fr 1fr" : "1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                    Host City (Major Haitian Cities)
                  </label>
                  <select
                    value={newEventCity}
                    onChange={(e) => setNewEventCity(e.target.value)}
                    style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  >
                    {haitianCities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                {newEventCity === "Other" && (
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                      Specify Unlisted City Name
                    </label>
                    <input
                      required
                      placeholder="e.g. Ouanaminthe"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      style={{ width: "100%", padding: 11, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                    />
                  </div>
                )}
              </div>

              {/* From Date & To Date with typing and calendar support */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                    From Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newEventStartDate}
                    onChange={(e) => setNewEventStartDate(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                    To Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newEventEndDate}
                    onChange={(e) => setNewEventEndDate(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              {/* Event Time as per location timezone */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                  Event Time (As per location timezone)
                </label>
                <input
                  required
                  placeholder="09:00 AM — 06:00 PM (EDT / Haiti Time UTC-4)"
                  value={newEventTime}
                  onChange={(e) => setNewEventTime(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
                <small style={{ color: "#777", display: "block", marginTop: 4 }}>
                  Clearly specifies local Haiti timezone so attendees in other time zones know the exact hours.
                </small>
              </div>

              {/* Venue Name, Full Address & Price */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Venue Name</label>
                  <input
                    placeholder="e.g. Brise de Mer"
                    value={newEventVenue}
                    onChange={(e) => setNewEventVenue(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Price (USD $)</label>
                  <input
                    required
                    placeholder="$25"
                    value={newEventPrice}
                    onChange={(e) => setNewEventPrice(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Venue Full Address</label>
                <input
                  placeholder="e.g. Boulevard du Cap, Cap-Haïtien, Haiti"
                  value={newEventVenueAddress}
                  onChange={(e) => setNewEventVenueAddress(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>

              {/* Status (editable when updating an existing summit) */}
              {editingEvent && (
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Summit Status</label>
                  <select
                    value={newEventStatus}
                    onChange={(e) => setNewEventStatus(e.target.value)}
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                  >
                    <option value="Registration open">Registration open</option>
                    <option value="Early access">Early access</option>
                    <option value="Coming soon">Coming soon</option>
                    <option value="Completed">Completed</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              )}

              {/* Description */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Summit Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief description of the summit opportunities..."
                  value={newEventDescription}
                  onChange={(e) => setNewEventDescription(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc", boxSizing: "border-box" }}
                />
              </div>

              <button
                type="submit"
                className="button"
                disabled={creatingEvent}
                style={{ width: "100%", marginTop: 8, justifyContent: "center" }}
              >
                {creatingEvent
                  ? editingEvent
                    ? "Saving Changes…"
                    : "Publishing to Supabase…"
                  : editingEvent
                    ? "Save Summit Changes"
                    : "Publish Summit Live"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function DashboardPlaceholder({
  title,
  role,
  currentUser,
  searchQuery = "",
  onOpenCreateEvent,
  onOpenEditEvent,
}: {
  title: string;
  role: "visitor" | "exhibitor" | "admin";
  currentUser?: any;
  searchQuery?: string;
  onOpenCreateEvent?: () => void;
  onOpenEditEvent?: (event: any) => void;
}) {
  const cacheKey = `${role}:${title}`;
  const { language } = useLanguage();
  const [rawItems, setItems] = useState<any[]>(() => dashboardDataCache.get(cacheKey) || []);
  const [loading, setLoading] = useState<boolean>(() => !dashboardDataCache.has(cacheKey));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [programModalEvent, setProgramModalEvent] = useState<any | null>(null);
  const [editingEntity, setEditingEntity] = useState<{ type: AdminEntityType; mode?: "create" | "edit"; record: any } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    detail?: string;
    danger?: boolean;
    confirmLabel?: string;
    run: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [pitchFeeInput, setPitchFeeInput] = useState<string>("10");
  const items = searchQuery.trim()
    ? rawItems.filter((item) =>
        JSON.stringify(item).toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : rawItems;

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      await confirmAction.run();
      setConfirmAction(null);
      window.dispatchEvent(new CustomEvent("hbs:admin-data-mutated"));
    } finally {
      setConfirmBusy(false);
    }
  };

  useEffect(() => {
    const onExternalMutation = () => {
      dashboardDataCache.delete(cacheKey);
      if (role === "admin") {
        // Reload current list live
        let loader: Promise<any> | null = null;
        if (title === "Exhibitors") loader = ApiService.getAdminExhibitors();
        else if (title === "Visitors") loader = ApiService.getAdminVisitors();
        else if (title === "Speakers") loader = ApiService.getAdminSpeakers();
        else if (title === "Partners") loader = ApiService.getAdminPartners();
        else if (title === "Sponsors") loader = ApiService.getAdminSponsors();
        else if (title === "Volunteers") loader = ApiService.getAdminVolunteers();
        else if (title === "Projects") loader = ApiService.getAdminProjects();
        else if (title === "Staff") loader = ApiService.getAdminStaff();
        if (loader) {
          loader.then((res: any) => {
            if (Array.isArray(res)) {
              dashboardDataCache.set(cacheKey, res);
              setItems(res);
            }
          }).catch(() => {});
        }
      }
    };
    window.addEventListener("hbs:admin-data-mutated", onExternalMutation);
    return () => window.removeEventListener("hbs:admin-data-mutated", onExternalMutation);
  }, [title, role, cacheKey]);

  useEffect(() => {
    if (!(title === "Events" && role === "admin")) return;
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (!detail) return;
      setItems((prev) => {
        let next = prev;
        if (detail.action === "create" && detail.event) {
          next = [detail.event, ...prev.filter((x) => x.id !== detail.event.id)];
        } else if (detail.action === "update" && detail.event) {
          next = prev.map((x) => (x.id === detail.event.id ? { ...x, ...detail.event } : x));
        } else if (detail.action === "delete" && detail.id) {
          next = prev.filter((x) => x.id !== detail.id);
        }
        dashboardDataCache.set(cacheKey, next);
        return next;
      });
    };
    window.addEventListener("hbs:admin-events-mutated", handler);
    return () => window.removeEventListener("hbs:admin-events-mutated", handler);
  }, [title, role, cacheKey]);

  useEffect(() => {
    let isMounted = true;
    const isCached = dashboardDataCache.has(cacheKey);
    if (!isCached) {
      setLoading(true);
    }

    const loadData = async () => {
      try {
        let res: any[] = [];
        if (title === "My tickets") {
          res = await ApiService.getMyTickets();
        } else if (title === "Payments & invoices" || title === "Booking history") {
          res = await ApiService.getMyInvoices();
        } else if (title === "My reservations") {
          res = await ApiService.getMyReservations();
        } else if (title === "Products & services") {
          res = await ApiService.getExhibitorProducts();
        } else if (title === "Events" && role === "admin") {
          res = await ApiService.getAdminEvents();
        } else if (title === "Exhibitors" && role === "admin") {
          res = await ApiService.getAdminExhibitors();
        } else if (title === "Visitors" && role === "admin") {
          res = await ApiService.getAdminVisitors();
        } else if (title === "Tickets" && role === "admin") {
          res = await ApiService.getAdminTickets();
        } else if (title === "Payments" && role === "admin") {
          res = await ApiService.getAdminPayments();
        } else if (title === "Speakers" && role === "admin") {
          res = await ApiService.getAdminSpeakers();
        } else if (title === "Partners" && role === "admin") {
          res = await ApiService.getAdminPartners();
        } else if (title === "Sponsors" && role === "admin") {
          res = await ApiService.getAdminSponsors();
        } else if (title === "Volunteers" && role === "admin") {
          res = await ApiService.getAdminVolunteers();
        } else if (title === "Projects" && role === "admin") {
          res = await ApiService.getAdminProjects();
        } else if (title === "Staff" && role === "admin") {
          res = await ApiService.getAdminStaff();
        } else if (title === "Audit logs" && role === "admin") {
          res = await ApiService.getAdminAuditLogs();
        } else if (title === "My applications" && role === "visitor") {
          res = await ApiService.getMyProjects();
        } else if (title === "VIP & Experiences" && role === "visitor") {
          res = await ApiService.getMyBookings();
        } else if (title === "B2B Meetings" && role === "visitor") {
          res = await ApiService.getMyB2BMeetings();
        } else if (title === "Notifications") {
          res = await ApiService.getNotifications();
        }

        if (isMounted && Array.isArray(res)) {
          dashboardDataCache.set(cacheKey, res);
          setItems(res);
        }
      } catch (err) {
        console.warn(`Could not load ${title}:`, err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    if (title === "Projects" && role === "admin") {
      ApiService.getAdminPitchFee()
        .then((res: any) => {
          if (isMounted && res && typeof res.feeUsd === "number") {
            setPitchFeeInput(String(res.feeUsd));
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [title, role, cacheKey]);

  const renderSectionContent = () => {
    // Admin Events Table
    if (title === "Events" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={4} />;
    }

    const handleDeleteSummit = async (target: any) => {
      const previous = rawItems;
      const next = previous.filter((item) => item.id !== target.id);
      setItems(next);
      dashboardDataCache.set(cacheKey, next);
      setConfirmDeleteId(null);
      try {
        await ApiService.deleteAdminEvent(target.id);
        notify(`Summit "${target.title}" deleted from database.`);
      } catch (err: any) {
        setItems(previous);
        dashboardDataCache.set(cacheKey, previous);
        notify(err?.message || "Failed to delete summit event.", "error");
      }
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>Published Summits</h3>
            <small style={{ color: "#666" }}>{items.length} summit events active in database</small>
          </div>
          {onOpenCreateEvent && (
            <button className="button small" onClick={onOpenCreateEvent}>
              + Create summit
            </button>
          )}
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Summit</th>
                  <th style={{ padding: "10px 12px" }}>City</th>
                  <th style={{ padding: "10px 12px" }}>Dates & Hours</th>
                  <th style={{ padding: "10px 12px" }}>Price</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id || e.slug} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
                      <img
                        src={e.coverImageUrl || e.image || "/images/event.webp"}
                        alt={e.title}
                        style={{ width: 44, height: 32, borderRadius: 6, objectFit: "cover" }}
                      />
                      <b>{e.title}</b>
                    </td>
                    <td style={{ padding: 12 }}>{e.city}</td>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--crimson)" }}>{formatEventDates(e, language)}</div>
                      <small style={{ color: "#777" }}>{e.hoursDisplay || "09:00 AM — 06:00 PM"}</small>
                    </td>
                    <td style={{ padding: 12 }}><b>{e.price || e.priceDisplay || "$25"}</b></td>
                    <td style={{ padding: 12 }}>
                      <span style={{ background: "#e6f4ea", color: "#137333", padding: "4px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        {e.status || "Published"}
                      </span>
                    </td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        {onOpenEditEvent && (
                          <button
                            type="button"
                            onClick={() => onOpenEditEvent(e)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#f3f5f8",
                              color: "var(--midnight)",
                              border: "1px solid #d7dce3",
                              padding: "5px 10px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setProgramModalEvent(e)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#faf4ec",
                            color: "var(--crimson)",
                            border: "1px solid #e6d6c3",
                            padding: "5px 10px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Program & Venue
                        </button>
                        {confirmDeleteId === e.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteSummit(e)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                background: "#c5221f",
                                color: "#fff",
                                border: "none",
                                padding: "5px 10px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              style={{
                                background: "#fff",
                                color: "#555",
                                border: "1px solid #ddd",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                cursor: "pointer",
                              }}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(e.id)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#fce8e6",
                              color: "#c5221f",
                              border: "1px solid #fad2cf",
                              padding: "5px 10px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        )}
                        <Link to={`/events/${e.slug}`} style={{ color: "var(--crimson)", fontWeight: 600, fontSize: 12, whiteSpace: "nowrap" }}>
                          View →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <CalendarDays size={42} style={{ color: "var(--crimson)", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Summits Published Yet</h4>
            <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>Use the button above to publish your first summit across Haiti.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Exhibitors Table
  if (title === "Exhibitors" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={5} rows={4} />;
    }

    const handleApprove = (ex: any) => {
      setConfirmAction({
        title: "Verify & Approve Exhibitor?",
        message: `Approve "${ex.name}" and enable their Exhibitor workspace?`,
        detail: "Updates Supabase permanently and synchronizes the EXHIBITOR role and verification status onto the owner's user account.",
        confirmLabel: "Confirm Approve",
        run: async () => {
          try {
            await ApiService.approveExhibitor(ex.id);
            setItems((prev) => prev.map((x) => (x.id === ex.id ? { ...x, status: "verified" } : x)));
            notify("Exhibitor application verified and approved.");
          } catch (err: any) {
            notify(err.message || "Approval failed.", "error");
          }
        },
      });
    };

    const handleReject = (ex: any) => {
      setConfirmAction({
        title: "Reject Exhibitor Application?",
        message: `Reject "${ex.name}"?`,
        detail: "Updates Supabase permanently and revokes verified exhibitor status & EXHIBITOR role on the owner's user account.",
        danger: true,
        confirmLabel: "Confirm Reject",
        run: async () => {
          try {
            await ApiService.rejectExhibitor(ex.id);
            setItems((prev) => prev.map((x) => (x.id === ex.id ? { ...x, status: "rejected" } : x)));
            notify("Exhibitor application rejected.", "error");
          } catch (err: any) {
            notify(err.message || "Action failed.", "error");
          }
        },
      });
    };

    const handleDeleteExhibitor = (ex: any) => {
      setConfirmAction({
        title: "Delete Exhibitor Permanently?",
        message: `Permanently delete exhibitor "${ex.name}" from HBS?`,
        detail: "Removes the exhibitor profile and organization record from Supabase and revokes EXHIBITOR role access on the owner's account.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminExhibitor(ex.id);
            setItems((prev) => prev.filter((x) => x.id !== ex.id));
            notify("Exhibitor deleted and owner account synced.");
          } catch (err: any) {
            notify(err.message || "Failed to delete exhibitor.", "error");
          }
        },
      });
    };

    const handleToggleExhibitorPublish = (ex: any) => {
      const nextPublished = ex.isPublished === false;
      setConfirmAction({
        title: nextPublished ? "Publish Exhibitor on Website?" : "Hide Exhibitor from Website?",
        message: nextPublished
          ? `Make "${ex.name}" visible publicly on the Exhibitors page?`
          : `Hide "${ex.name}" from the public Exhibitors directory?`,
        detail: "Updates Supabase permanently and refreshes the public Exhibitors page immediately.",
        confirmLabel: nextPublished ? "Publish" : "Hide",
        run: async () => {
          try {
            await ApiService.updateAdminExhibitor(ex.id, { isPublished: nextPublished });
            setItems((prev) => prev.map((x) => (x.id === ex.id ? { ...x, isPublished: nextPublished } : x)));
            notify(nextPublished ? "Exhibitor published on website." : "Exhibitor hidden from website.");
          } catch (err: any) {
            notify(err.message || "Failed to update visibility.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>Registered Exhibitors</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link to="/exhibitors" className="button small outline" target="_blank">
              View Public Page →
            </Link>
            <button
              type="button"
              className="button small"
              onClick={() =>
                setEditingEntity({
                  type: "exhibitor",
                  mode: "create",
                  record: { city: "Port-au-Prince", status: "verified", isPublished: true },
                })
              }
            >
              <Plus size={14} /> Add Exhibitor
            </button>
          </div>
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Organization</th>
                  <th style={{ padding: "10px 12px" }}>City</th>
                  <th style={{ padding: "10px 12px" }}>Story / Pitch</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((ex: any) => (
                  <tr key={ex.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {ex.logoUrl && (
                          <img src={ex.logoUrl} alt={ex.name} style={{ width: 34, height: 34, objectFit: "contain", borderRadius: 6, border: "1px solid #eee", background: "#fff" }} />
                        )}
                        <div>
                          <b>{ex.name}</b>
                          {ex.email && (
                            <>
                              <br />
                              <small style={{ color: "#777" }}>{ex.email}</small>
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: 12 }}>{ex.city || "Haiti"}</td>
                    <td style={{ padding: 12, fontSize: 13, color: "#666", maxWidth: 220 }}>{ex.pitch || ex.description || "Exhibitor application"}</td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        <span
                          style={{
                            background: ex.status === "verified" ? "#e6f4ea" : ex.status === "rejected" ? "#fce8e6" : "#fef7e0",
                            color: ex.status === "verified" ? "#137333" : ex.status === "rejected" ? "#c5221f" : "#b06000",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {ex.status}
                        </span>
                        <span
                          style={{
                            background: ex.isPublished !== false ? "#e8f0fe" : "#f1f3f4",
                            color: ex.isPublished !== false ? "#1a73e8" : "#5f6368",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {ex.isPublished !== false ? "PUBLISHED" : "HIDDEN"}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      {ex.status !== "verified" && (
                        <button
                          onClick={() => handleApprove(ex)}
                          style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 10px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                        >
                          Approve
                        </button>
                      )}
                      {ex.status !== "rejected" && (
                        <button
                          onClick={() => handleReject(ex)}
                          style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 10px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleExhibitorPublish(ex)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: ex.isPublished !== false ? "#fff7e6" : "#e6f4ea", color: ex.isPublished !== false ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        {ex.isPublished !== false ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEntity({ type: "exhibitor", mode: "edit", record: ex })}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExhibitor(ex)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Building2 size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Registered Exhibitors Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Exhibitors who register will appear here for review and verification.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Visitors / Participants Table
  if (title === "Visitors" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={5} />;
    }

    const handleDeleteParticipant = (u: any) => {
      setConfirmAction({
        title: "Delete Participant Account Permanently?",
        message: `Permanently delete ${u.name} (${u.email}) from HBS?`,
        detail: "Removes the account, active sessions, roles, and access permanently from Supabase.",
        danger: true,
        confirmLabel: "Delete Account",
        run: async () => {
          try {
            await ApiService.deleteAdminUser(u.id);
            setItems((prev) => prev.filter((x) => x.id !== u.id));
            notify("Participant account deleted permanently.");
          } catch (err: any) {
            notify(err.message || "Failed to delete participant.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>Registered Platform Visitors</h3>
          <button
            type="button"
            className="button small"
            onClick={() =>
              setEditingEntity({
                type: "visitor",
                mode: "create",
                record: { status: "active", role: "VISITOR", roles: ["VISITOR"] },
              })
            }
          >
            <Plus size={14} /> Add Participant
          </button>
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Visitor Name</th>
                  <th style={{ padding: "10px 12px" }}>Email</th>
                  <th style={{ padding: "10px 12px" }}>Phone</th>
                  <th style={{ padding: "10px 12px" }}>Assigned Roles</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u: any) => (
                  <tr key={u.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12 }}>
                      <b>{u.name}</b>
                      <br />
                      <small style={{ color: "#777" }}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Active"}</small>
                    </td>
                    <td style={{ padding: 12 }}>{u.email}</td>
                    <td style={{ padding: 12 }}>{u.phone || "—"}</td>
                    <td style={{ padding: 12 }}>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {(u.roles || [u.role || "VISITOR"]).map((r: string) => (
                          <span key={r} style={{ background: "#faf8f5", border: "1px solid #e7ded2", padding: "2px 7px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
                            {formatRoleLabel(r)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: 12 }}>
                      <span
                        style={{
                          background: u.status === "suspended" ? "#fce8e6" : "#e6f4ea",
                          color: u.status === "suspended" ? "#c5221f" : "#137333",
                          padding: "3px 8px",
                          borderRadius: 4,
                          fontSize: 12,
                          fontWeight: 600,
                          textTransform: "uppercase",
                        }}
                      >
                        {u.status || "active"}
                      </span>
                    </td>
                    <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() => setEditingEntity({ type: "visitor", record: u })}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteParticipant(u)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Users size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Registered Visitors Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>New visitor accounts will appear here automatically.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Tickets Table
  if (title === "Tickets" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={5} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 18, color: "var(--midnight)" }}>Attendee Tickets Issued</h3>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 620, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Ticket Code</th>
                  <th style={{ padding: "10px 12px" }}>Attendee</th>
                  <th style={{ padding: "10px 12px" }}>Summit Event</th>
                  <th style={{ padding: "10px 12px" }}>Price</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Date Issued</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t: any) => (
                  <tr key={t.id || t.ticketCode} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12 }}><code style={{ background: "#f0ede6", padding: "3px 6px", borderRadius: 4, fontWeight: 700 }}>{t.ticketCode}</code></td>
                    <td style={{ padding: 12 }}><b>{t.attendeeName || "Attendee"}</b><br /><small style={{ color: "#777" }}>{t.attendeeEmail}</small></td>
                    <td style={{ padding: 12 }}>{t.eventTitle || "HBS Summit"}</td>
                    <td style={{ padding: 12 }}><b>{t.price || "$25"}</b></td>
                    <td style={{ padding: 12 }}>
                      <span style={{ background: "#e6f4ea", color: "#137333", padding: "3px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        {t.status || "valid"}
                      </span>
                    </td>
                    <td style={{ padding: 12, color: "#666", fontSize: 13 }}>
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "Recent"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Ticket size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Tickets Sold Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Tickets purchased for upcoming summits will be listed here.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Payments Table
  if (title === "Payments" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={5} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 18, color: "var(--midnight)" }}>Transactions & Payment Orders</h3>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 620, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Reference</th>
                  <th style={{ padding: "10px 12px" }}>Customer</th>
                  <th style={{ padding: "10px 12px" }}>Amount (USD $)</th>
                  <th style={{ padding: "10px 12px" }}>Gateway</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p: any) => {
                  let metaDesc = "";
                  try {
                    const parsedMeta = typeof p.metadata === "string" ? JSON.parse(p.metadata) : p.metadata;
                    metaDesc = parsedMeta?.description || parsedMeta?.projectName || "";
                  } catch {}
                  return (
                  <tr key={p.id || p.referenceId} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12 }}>
                      <b>{p.referenceId || p.id}</b>
                      {(p.orderType === "PROJECT_DONATION" || metaDesc) && (
                        <div style={{ fontSize: 11.5, color: "var(--crimson)", fontWeight: 600, marginTop: 2 }}>
                          {metaDesc || p.orderType}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: 12 }}>{p.customerName || "Customer"}<br /><small style={{ color: "#777" }}>{p.customerEmail}</small></td>
                    <td style={{ padding: 12, fontWeight: 700, color: "var(--midnight)" }}>
                      ${(Number(p.amount) / 100 || 0).toFixed(2)}
                    </td>
                    <td style={{ padding: 12, textTransform: "capitalize" }}>{p.provider || "Card"}</td>
                    <td style={{ padding: 12 }}>
                      <span
                        style={{
                          background:
                            ["PAID", "COMPLETED"].includes(String(p.status || "").toUpperCase())
                              ? "#e6f4ea"
                              : ["FAILED", "CANCELLED"].includes(String(p.status || "").toUpperCase())
                              ? "#fce8e6"
                              : "#fef7e0",
                          color:
                            ["PAID", "COMPLETED"].includes(String(p.status || "").toUpperCase())
                              ? "#137333"
                              : ["FAILED", "CANCELLED"].includes(String(p.status || "").toUpperCase())
                              ? "#c5221f"
                              : "#b06000",
                          padding: "3px 8px",
                          borderRadius: 4,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {p.status || "PENDING"}
                      </span>
                    </td>
                    <td style={{ padding: 12, color: "#666", fontSize: 13 }}>
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "Recent"}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <CreditCard size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Payment Transactions Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Payments processed via MonCash, Natcash, and PayPal will appear here.</p>
          </div>
        )}
      </div>
    );
  }

  // Exhibitor Company Profile
  if (title === "Company profile" && role === "exhibitor") {
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 26, border: "1px solid #eae5db", maxWidth: 640 }}>
        <h3 style={{ margin: "0 0 8px", fontSize: 19, color: "var(--midnight)" }}>Company Profile</h3>
        <p style={{ color: "#666", fontSize: 14, marginBottom: 20 }}>
          Manage your organization details as displayed to summit visitors and partners.
        </p>
        <form onSubmit={(e) => { e.preventDefault(); notify("Company profile updated successfully."); }} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label>
            Organization Name
            <input defaultValue="Haitian Enterprise" style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }} />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label>
              City
              <input defaultValue="Port-au-Prince" style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }} />
            </label>
            <label>
              Phone
              <input defaultValue="+509 3400 0000" style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }} />
            </label>
          </div>
          <label>
            Company Story & Pitch
            <textarea rows={3} defaultValue="Leading producer of high-quality products showcasing at the Haitian Business Summit." style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }} />
          </label>
          <button type="submit" className="button" style={{ alignSelf: "flex-start", marginTop: 8 }}>
            Save Changes
          </button>
        </form>
      </div>
    );
  }

  // Exhibitor Products & Services
  if (title === "Products & services" && role === "exhibitor") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={3} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18 }}>Company Catalog & Products</h3>
            <small style={{ color: "#666" }}>Showcase your products to buyers and summit attendees</small>
          </div>
          <button className="button small" onClick={() => notify("Product creation modal opened.")}>
            + Add product
          </button>
        </div>
        {items.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
            {items.map((prod: any, idx: number) => (
              <div key={prod.id || idx} style={{ border: "1px solid #eee", borderRadius: 10, padding: 16 }}>
                <h4 style={{ margin: "0 0 6px" }}>{prod.title}</h4>
                <p style={{ color: "#666", fontSize: 13, margin: 0 }}>{prod.description}</p>
                <strong style={{ display: "block", marginTop: 8, color: "var(--crimson)" }}>{prod.priceRange || "$$"}</strong>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "40px 20px" }}>
            <Store size={40} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px" }}>No Products Added Yet</h4>
            <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>Add your products so visitors can view your enterprise catalog.</p>
          </div>
        )}
      </div>
    );
  }

  // Visitor My Profile
  if (title === "My profile" && role === "visitor") {
    const profileRoles: string[] = Array.isArray(currentUser?.roles) && currentUser.roles.length > 0
      ? currentUser.roles
      : [currentUser?.role || "VISITOR"];
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 26, border: "1px solid #eae5db", maxWidth: 540 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 19 }}>Your Profile Details</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <span style={{ fontSize: 12, color: "#666", display: "block" }}>Full Name</span>
            <b style={{ fontSize: 16 }}>{currentUser?.name || "Member"}</b>
          </div>
          {currentUser?.email && (
            <div>
              <span style={{ fontSize: 12, color: "#666", display: "block" }}>Email Address</span>
              <b style={{ fontSize: 14 }}>{currentUser.email}</b>
            </div>
          )}
          {currentUser?.phone && (
            <div>
              <span style={{ fontSize: 12, color: "#666", display: "block" }}>Phone</span>
              <b style={{ fontSize: 14 }}>{currentUser.phone}</b>
            </div>
          )}
          <div>
            <span style={{ fontSize: 12, color: "#666", display: "block" }}>Assigned Roles</span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
              {profileRoles.map((r) => (
                <span key={r} style={{ background: "#faf8f5", border: "1px solid #e7ded2", padding: "3px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, color: "var(--crimson)" }}>
                  {formatRoleLabel(r)}
                </span>
              ))}
            </div>
          </div>
          <div>
            <span style={{ fontSize: 12, color: "#666", display: "block" }}>Status</span>
            <span
              style={{
                background: currentUser?.status === "suspended" ? "#fce8e6" : "#e6f4ea",
                color: currentUser?.status === "suspended" ? "#c5221f" : "#137333",
                padding: "3px 8px",
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
              }}
            >
              {currentUser?.status || "Active"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Visitor, Exhibitor & Admin Notifications
  if (title === "Notifications") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={2} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db", maxWidth: 640 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 18 }}>System Notifications</h3>
        {items.length > 0 ? (
          <div style={{ display: "grid", gap: 12 }}>
            {items.map((n: any) => (
              <div key={n.id} style={{ padding: 14, borderRadius: 10, background: n.isRead ? "#fff" : "#fbf8f3", border: "1px solid #eae5db" }}>
                <b style={{ display: "block", fontSize: 14, color: "var(--midnight)" }}>{n.title}</b>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#666" }}>{n.message}</p>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "36px 20px" }}>
            <Bell size={38} style={{ color: "#888", margin: "0 auto 10px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 16 }}>No Notifications Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Account and event notifications from the database will appear here.</p>
          </div>
        )}
      </div>
    );
  }

  // My tickets (Visitor)
  if (title === "My tickets") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={2} />;
    }
    if (items.length > 0) {
      return (
        <div style={{ display: "grid", gap: 16 }}>
          {items.map((t, idx) => (
            <div key={t.ticketCode || idx} className="feature-ticket" style={{ margin: 0 }}>
              <div>
                <span>DIGITAL PASS</span>
                <h2>{t.eventTitle || "HBS Summit"}</h2>
                <p><CalendarDays /> {t.dateDisplay || "Upcoming"}</p>
                <p><MapPin /> {t.venue || "Summit Venue"}</p>
                <p><b>Attendee:</b> {t.attendeeName}</p>
              </div>
              <div className="qr">
                HBS
                {t.qrDataUrl ? (
                  <img src={t.qrDataUrl} alt="QR Code" style={{ width: 88, height: 88, margin: "6px auto", borderRadius: 4 }} />
                ) : (
                  <span>◆ ◇ ◆<br />◇ ◆ ◇<br />◆ ◇ ◆</span>
                )}
                <small>{t.ticketCode}</small>
              </div>
            </div>
          ))}
        </div>
      );
    }
    return (
      <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 14, border: "1px solid #eae5db" }}>
        <Ticket size={44} style={{ margin: "0 auto 12px", color: "#183f68", opacity: 0.8 }} />
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>No Tickets Found</h3>
        <p style={{ color: "#666", marginBottom: 20 }}>You do not have any passes registered to this account yet.</p>
        <Link to="/events" className="button small">Browse upcoming summits</Link>
      </div>
    );
  }

  // Payments & invoices / Booking history
  if (title === "Payments & invoices" || title === "Booking history") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={5} rows={3} />;
    }
    if (items.length > 0) {
      return (
        <div style={{ background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 2px 8px rgba(0,0,0,0.06)", overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 540, borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #eee", fontSize: 13, color: "#666" }}>
                <th style={{ padding: 12 }}>Invoice / Ref</th>
                <th style={{ padding: 12 }}>Event & Item</th>
                <th style={{ padding: 12 }}>Amount</th>
                <th style={{ padding: 12 }}>Method</th>
                <th style={{ padding: 12 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((inv: any) => (
                <tr key={inv.id || inv.invoiceNumber} style={{ borderBottom: "1px solid #f5f5f5" }}>
                  <td style={{ padding: 12 }}><b>{inv.invoiceNumber || inv.id}</b></td>
                  <td style={{ padding: 12 }}>{inv.eventTitle}<br /><small style={{ color: "#666" }}>{inv.description}</small></td>
                  <td style={{ padding: 12 }}><b>{inv.amountDisplay || `$${inv.amountUsd || 0}`}</b></td>
                  <td style={{ padding: 12 }}>{inv.paymentMethod}</td>
                  <td style={{ padding: 12 }}><span style={{ background: "#e6f4ea", color: "#137333", padding: "3px 8px", borderRadius: 4, fontSize: 12 }}>{inv.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return (
      <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 14, border: "1px solid #eae5db" }}>
        <CreditCard size={44} style={{ margin: "0 auto 12px", color: "#666" }} />
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>No Transactions Yet</h3>
        <p style={{ color: "#666" }}>Invoices and payments will appear here as orders are placed.</p>
      </div>
    );
  }

  // My reservations (Exhibitor)
  if (title === "My reservations") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={2} />;
    }
    if (items.length > 0) {
      return (
        <div style={{ display: "grid", gap: 16 }}>
          {items.map((res: any, idx: number) => (
            <div key={res.id || idx} style={{ background: "#fff", padding: 20, borderRadius: 14, border: "1px solid #eae5db" }}>
              <h4>{res.boothNumber} · {res.eventSlug}</h4>
              <p style={{ color: "#666" }}>Status: <b style={{ color: "#183f68" }}>{res.status}</b></p>
            </div>
          ))}
        </div>
      );
    }
    return (
      <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 14, border: "1px solid #eae5db" }}>
        <CalendarDays size={44} style={{ margin: "0 auto 12px", color: "#666" }} />
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>No Active Booth Reservations</h3>
        <p style={{ color: "#666", marginBottom: 20 }}>Your organization has not reserved any exhibition spaces yet.</p>
        <Link to="/events" className="button small">Browse summits & reserve booth</Link>
      </div>
    );
  }

  // Admin Speakers Management
  if (title === "Speakers" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={5} />;
    }

    const handleUpdateSpeaker = (s: any, updates: any, successMsg: string) => {
      const nextSt = updates.status ? String(updates.status).toLowerCase() : String(s.status || "submitted").toLowerCase();
      const togglingVisibility = updates.isPublished !== undefined && updates.isPublished !== s.isPublished && nextSt === String(s.status || "").toLowerCase();
      setConfirmAction({
        title: nextSt === "rejected" ? "Reject Speaker Application?" : togglingVisibility ? (updates.isPublished ? "Publish Speaker on Website?" : "Hide Speaker from Website?") : "Confirm Speaker Status Change",
        message: togglingVisibility
          ? `${updates.isPublished ? "Publish" : "Hide"} "${s.fullName}" on the public Speakers lineup?`
          : `Update "${s.fullName}" speaker status to ${nextSt.toUpperCase()}?`,
        detail: "Updates Supabase permanently and syncs the SPEAKER role & public Speakers directory immediately.",
        danger: nextSt === "rejected",
        confirmLabel: "Confirm Update",
        run: async () => {
          try {
            const updated: any = await ApiService.updateAdminSpeaker(s.id, updates);
            setItems((prev) => prev.map((x) => (x.id === s.id ? { ...x, ...updates, ...(updated || {}), status: nextSt } : x)));
            notify(successMsg);
          } catch (err: any) {
            notify(err.message || "Failed to update speaker", "error");
          }
        },
      });
    };

    const handleDeleteSpeaker = (s: any) => {
      setConfirmAction({
        title: "Delete Speaker Application Permanently?",
        message: `Permanently delete "${s.fullName}"'s speaker application?`,
        detail: "Removes the speaker record from Supabase and revokes synced SPEAKER role access on the applicant's user account.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminSpeaker(s.id);
            setItems((prev) => prev.filter((x) => x.id !== s.id));
            notify("Speaker application deleted and account synced.");
          } catch (err: any) {
            notify(err.message || "Failed to delete speaker.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>Speaker Proposals & Keynote Candidates</h3>
            <small style={{ color: "#666" }}>Review, shortlist, and approve keynote speakers across Haiti's summits</small>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link to="/speakers" className="button small outline" target="_blank">
              Public lineup →
            </Link>
            <button
              type="button"
              className="button small"
              onClick={() =>
                setEditingEntity({
                  type: "speaker",
                  mode: "create",
                  record: { city: "Port-au-Prince", speakingFormat: "keynote", status: "approved", isPublished: true },
                })
              }
            >
              <Plus size={14} /> Add Speaker
            </button>
          </div>
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Speaker</th>
                  <th style={{ padding: "10px 12px" }}>Title & Org</th>
                  <th style={{ padding: "10px 12px" }}>Topic / Track</th>
                  <th style={{ padding: "10px 12px" }}>City</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s: any) => {
                  const st = String(s.status || "submitted").toLowerCase();
                  return (
                    <tr key={s.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                      <td style={{ padding: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {s.photoUrl && (
                            <img src={s.photoUrl} alt={s.fullName} style={{ width: 38, height: 38, objectFit: "cover", borderRadius: "50%", border: "1px solid #ddd" }} />
                          )}
                          <div>
                            <b>{s.fullName}</b>
                            <br />
                            <small style={{ color: "#777" }}>{s.email}</small>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: 12 }}>
                        {s.position || s.jobTitle || "Speaker"}
                        <br />
                        <small style={{ color: "#666" }}>{s.organization || "Independent"}</small>
                      </td>
                      <td style={{ padding: 12, maxWidth: 220 }}>
                        <span style={{ fontWeight: 600, color: "var(--crimson)" }}>{s.proposedTopic || s.topicTitle || "Keynote"}</span>
                        <br />
                        <small style={{ color: "#666" }}>{s.speakingFormat || s.track || "keynote"}</small>
                      </td>
                      <td style={{ padding: 12 }}>{s.city || s.preferredCity || "National"}</td>
                      <td style={{ padding: 12 }}>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                          <span
                            style={{
                              background:
                                st === "approved"
                                  ? "#e6f4ea"
                                  : st === "shortlisted"
                                    ? "#e8f0fe"
                                    : st === "rejected"
                                      ? "#fce8e6"
                                      : "#fef7e0",
                              color:
                                st === "approved"
                                  ? "#137333"
                                  : st === "shortlisted"
                                    ? "#1a73e8"
                                    : st === "rejected"
                                      ? "#c5221f"
                                      : "#b06000",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 12,
                              fontWeight: 600,
                              textTransform: "uppercase",
                            }}
                          >
                            {s.status}
                          </span>
                          <span
                            style={{
                              background: s.isPublished ? "#e8f0fe" : "#f1f3f4",
                              color: s.isPublished ? "#1a73e8" : "#5f6368",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {s.isPublished ? "PUBLISHED" : "HIDDEN"}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {st !== "approved" && (
                          <button
                            onClick={() =>
                              handleUpdateSpeaker(
                                s,
                                { status: "APPROVED", isPublished: true },
                                "Speaker proposal approved & published.",
                              )
                            }
                            style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                          >
                            Approve
                          </button>
                        )}
                        {st === "approved" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSpeaker(
                                s,
                                { status: "APPROVED", isPublished: !s.isPublished },
                                !s.isPublished ? "Speaker published on public lineup." : "Speaker hidden from public lineup.",
                              )
                            }
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: s.isPublished ? "#fff7e6" : "#e6f4ea", color: s.isPublished ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            {s.isPublished ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                          </button>
                        )}
                        {st !== "shortlisted" && st !== "approved" && (
                          <button
                            onClick={() =>
                              handleUpdateSpeaker(
                                s,
                                { status: "SHORTLISTED" },
                                "Speaker shortlisted for review.",
                              )
                            }
                            style={{ background: "#1a73e8", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Shortlist
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            onClick={() =>
                              handleUpdateSpeaker(
                                s,
                                { status: "REJECTED", isPublished: false },
                                "Speaker proposal rejected.",
                              )
                            }
                            style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingEntity({ type: "speaker", mode: "edit", record: s })}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSpeaker(s)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Mic size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Speaker Proposals Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Submitted speaker applications will appear here for review.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Partners Management
  if (title === "Partners" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={5} rows={5} />;
    }

    const handleUpdatePartner = (p: any, updates: any, msg: string) => {
      const prevSt = String(p.status || "submitted").toLowerCase();
      const nextSt = updates.status ? String(updates.status).toLowerCase() : prevSt;
      const isVisibilityOnly = updates.isPublished !== undefined && nextSt === prevSt;
      setConfirmAction({
        title: nextSt === "rejected"
          ? "Reject Partner Proposal?"
          : isVisibilityOnly
            ? (updates.isPublished ? "Publish Partner on Website?" : "Hide Partner from Website?")
            : "Confirm Partner Update",
        message: isVisibilityOnly
          ? `${updates.isPublished ? "Publish" : "Hide"} "${p.organizationName}" on the public Partners page?`
          : `Update "${p.organizationName}" partnership status to ${nextSt.toUpperCase()}?`,
        detail: "Updates Supabase permanently and synchronizes the PARTNER role & public Partners page immediately.",
        danger: nextSt === "rejected",
        confirmLabel: nextSt === "rejected"
          ? "Confirm Reject"
          : isVisibilityOnly
            ? (updates.isPublished ? "Publish Partner" : "Hide Partner")
            : nextSt === "approved"
              ? "Confirm Approve"
              : "Confirm Update",
        run: async () => {
          try {
            const updated: any = await ApiService.updateAdminPartner(p.id, updates);
            setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...updates, ...(updated || {}), status: nextSt } : x)));
            notify(msg);
          } catch (err: any) {
            notify(err.message || "Failed to update partner", "error");
          }
        },
      });
    };

    const handleDeletePartner = (p: any) => {
      setConfirmAction({
        title: "Delete Partner Proposal Permanently?",
        message: `Permanently delete partner proposal from "${p.organizationName}"?`,
        detail: "Removes the partnership record from Supabase and revokes synced PARTNER role access if linked.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminPartner(p.id);
            setItems((prev) => prev.filter((x) => x.id !== p.id));
            notify("Partner proposal deleted and account synced.");
          } catch (err: any) {
            notify(err.message || "Failed to delete partner.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>
            Strategic Partnerships & Institutional Proposals
          </h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link to="/partners" className="button small outline" target="_blank">
              Public Partners →
            </Link>
            <button
              type="button"
              className="button small"
              onClick={() =>
                setEditingEntity({
                  type: "partner",
                  mode: "create",
                  record: { organizationType: "corporate", city: "Port-au-Prince", status: "approved", isPublished: true },
                })
              }
            >
              <Plus size={14} /> Add Partner
            </button>
          </div>
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Organization</th>
                  <th style={{ padding: "10px 12px" }}>Contact Person</th>
                  <th style={{ padding: "10px 12px" }}>Partnership Pillar</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p: any) => {
                  const st = String(p.status || "submitted").toLowerCase();
                  return (
                    <tr key={p.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                      <td style={{ padding: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {p.logoUrl && (
                            <img src={p.logoUrl} alt={p.organizationName} style={{ width: 38, height: 34, objectFit: "contain", borderRadius: 6, border: "1px solid #eee", background: "#fff", padding: 2 }} />
                          )}
                          <div>
                            <b>{p.organizationName}</b>
                            <br />
                            <small style={{ color: "#666" }}>{p.organizationType || "Institution"} · {p.city || "Haiti"}</small>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: 12 }}>
                        {p.contactName}
                        <br />
                        <small style={{ color: "#777" }}>{p.email || p.contactEmail}</small>
                      </td>
                      <td style={{ padding: 12, maxWidth: 220 }}>
                        <span style={{ fontWeight: 600, color: "var(--crimson)" }}>{p.pillar || p.organizationType}</span>
                        <br />
                        <small style={{ color: "#666" }}>{(p.partnershipObjectives || p.scopeOfCollaboration || "").slice(0, 70)}</small>
                      </td>
                      <td style={{ padding: 12 }}>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                          <span
                            style={{
                              background: st === "approved" ? "#e6f4ea" : st === "rejected" ? "#fce8e6" : "#fef7e0",
                              color: st === "approved" ? "#137333" : st === "rejected" ? "#c5221f" : "#b06000",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 12,
                              fontWeight: 600,
                              textTransform: "uppercase",
                            }}
                          >
                            {p.status}
                          </span>
                          <span
                            style={{
                              background: p.isPublished ? "#e8f0fe" : "#f1f3f4",
                              color: p.isPublished ? "#1a73e8" : "#5f6368",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {p.isPublished ? "PUBLISHED" : "HIDDEN"}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {st !== "approved" && (
                          <button
                            onClick={() => handleUpdatePartner(p, { status: "APPROVED", isPublished: true }, "Partner agreement approved & published.")}
                            style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                          >
                            Approve
                          </button>
                        )}
                        {st === "approved" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdatePartner(
                                p,
                                { status: "APPROVED", isPublished: !p.isPublished },
                                !p.isPublished ? "Partner published on Partners page." : "Partner hidden from Partners page.",
                              )
                            }
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: p.isPublished ? "#fff7e6" : "#e6f4ea", color: p.isPublished ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            {p.isPublished ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            onClick={() => handleUpdatePartner(p, { status: "REJECTED", isPublished: false }, "Partner proposal rejected.")}
                            style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingEntity({ type: "partner", mode: "edit", record: p })}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePartner(p)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Handshake size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Partnership Proposals Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Institutional partnership proposals will appear here.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Sponsors Management
  if (title === "Sponsors" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={5} />;
    }

    const handleUpdateSponsor = (s: any, updates: any, msg: string) => {
      const nextSt = String(updates.reviewStatus || updates.paymentStatus || updates.status || s.status || "submitted").toLowerCase();
      const togglingVisibility = updates.isPublished !== undefined && updates.isPublished !== s.isPublished;
      setConfirmAction({
        title: togglingVisibility ? (updates.isPublished ? "Publish Sponsor on Website?" : "Hide Sponsor from Website?") : "Confirm Sponsorship Status Change",
        message: togglingVisibility
          ? `${updates.isPublished ? "Publish" : "Hide"} "${s.companyName}" on the public Sponsors showcase?`
          : `Update "${s.companyName}" sponsorship status to ${nextSt.toUpperCase()}?`,
        detail: "Updates Supabase permanently and synchronizes the SPONSOR role & public Sponsors showcase.",
        confirmLabel: "Confirm Update",
        run: async () => {
          try {
            const updated: any = await ApiService.updateAdminSponsor(s.id, updates);
            setItems((prev) => prev.map((x) => (x.id === s.id ? { ...x, ...updates, ...(updated || {}), status: nextSt } : x)));
            notify(msg);
          } catch (err: any) {
            notify(err.message || "Failed to update sponsor", "error");
          }
        },
      });
    };

    const handleDeleteSponsor = (s: any) => {
      setConfirmAction({
        title: "Delete Sponsor Application Permanently?",
        message: `Permanently delete sponsor record for "${s.companyName}"?`,
        detail: "Removes the sponsorship application from Supabase and revokes synced SPONSOR role access on the user account.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminSponsor(s.id);
            setItems((prev) => prev.filter((x) => x.id !== s.id));
            notify("Sponsor application deleted and account synced.");
          } catch (err: any) {
            notify(err.message || "Failed to delete sponsor.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>
            Corporate Sponsorships & Package Commitments
          </h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Link to="/sponsors" className="button small outline" target="_blank">
              Public Sponsors →
            </Link>
            <button
              type="button"
              className="button small"
              onClick={() =>
                setEditingEntity({
                  type: "sponsor",
                  mode: "create",
                  record: { tierName: "Gold Sponsor", budgetUsd: 10000, status: "approved", isPublished: true },
                })
              }
            >
              <Plus size={14} /> Add Sponsor
            </button>
          </div>
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Company</th>
                  <th style={{ padding: "10px 12px" }}>Tier Package</th>
                  <th style={{ padding: "10px 12px" }}>Commitment (USD)</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s: any) => {
                  const st = String(s.status || s.reviewStatus || "submitted").toLowerCase();
                  return (
                    <tr key={s.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                      <td style={{ padding: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {(s.logoUrl || s.brandingAssetsUrl) && (
                            <img src={s.logoUrl || s.brandingAssetsUrl} alt={s.companyName} style={{ width: 34, height: 34, objectFit: "contain", borderRadius: 6, border: "1px solid #eee", background: "#fff" }} />
                          )}
                          <div>
                            <b>{s.companyName}</b>
                            <br />
                            <small style={{ color: "#777" }}>{s.email || s.contactEmail}</small>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span style={{ fontWeight: 600, color: "var(--crimson)" }}>{s.tierName || s.packageTier || "Corporate"}</span>
                      </td>
                      <td style={{ padding: 12 }}><b>${Number(s.budgetUsd ?? s.amountUsd ?? 0).toLocaleString()}</b></td>
                      <td style={{ padding: 12 }}>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                          <span
                            style={{
                              background: ["approved", "paid"].includes(st) ? "#e6f4ea" : st === "rejected" ? "#fce8e6" : "#fef7e0",
                              color: ["approved", "paid"].includes(st) ? "#137333" : st === "rejected" ? "#c5221f" : "#b06000",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 12,
                              fontWeight: 600,
                              textTransform: "uppercase",
                            }}
                          >
                            {s.status || "submitted"}
                          </span>
                          <span
                            style={{
                              background: s.isPublished ? "#e8f0fe" : "#f1f3f4",
                              color: s.isPublished ? "#1a73e8" : "#5f6368",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {s.isPublished ? "PUBLISHED" : "HIDDEN"}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {!["approved", "paid"].includes(st) && (
                          <button
                            onClick={() => handleUpdateSponsor(s, { reviewStatus: "APPROVED", status: "approved", isPublished: true }, "Sponsor approved & published.")}
                            style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                          >
                            Approve
                          </button>
                        )}
                        {["approved", "paid"].includes(st) && (
                          <button
                            type="button"
                            onClick={() => handleUpdateSponsor(s, { isPublished: !s.isPublished }, !s.isPublished ? "Sponsor published on website." : "Sponsor hidden from website.")}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: s.isPublished ? "#fff7e6" : "#e6f4ea", color: s.isPublished ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            {s.isPublished ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                          </button>
                        )}
                        {st !== "paid" && (
                          <button
                            onClick={() => handleUpdateSponsor(s, { paymentStatus: "PAID", status: "paid", isPublished: true }, "Invoice marked as paid.")}
                            style={{ background: "#183f68", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Mark Paid
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            onClick={() => handleUpdateSponsor(s, { reviewStatus: "REJECTED", status: "rejected", isPublished: false }, "Sponsor application rejected.")}
                            style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingEntity({ type: "sponsor", mode: "edit", record: s })}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSponsor(s)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Award size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Sponsor Applications Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Corporate sponsorship package applications will appear here.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Volunteers Management
  if (title === "Volunteers" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={5} rows={5} />;
    }

    const handleUpdateVolunteer = (v: any, updates: any, msg: string) => {
      const nextSt = String(updates.status || "").toLowerCase();
      setConfirmAction({
        title: nextSt === "rejected" ? "Decline Volunteer Application?" : "Confirm Volunteer Approval",
        message: `Update ${v.fullName}'s volunteer application status to ${updates.status}?`,
        detail: "Updates Supabase permanently and synchronizes the VOLUNTEER role onto the applicant's user account.",
        danger: nextSt === "rejected",
        confirmLabel: "Confirm Update",
        run: async () => {
          try {
            await ApiService.updateAdminVolunteer(v.id, updates);
            setItems((prev) => prev.map((x) => (x.id === v.id ? { ...x, ...updates, status: nextSt } : x)));
            notify(msg);
          } catch (err: any) {
            notify(err.message || "Failed to update volunteer", "error");
          }
        },
      });
    };

    const handleDeleteVolunteer = (v: any) => {
      setConfirmAction({
        title: "Delete Volunteer Application Permanently?",
        message: `Permanently delete volunteer application for "${v.fullName}"?`,
        detail: "Removes the volunteer record from Supabase and revokes synced VOLUNTEER role access on the user account.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminVolunteer(v.id);
            setItems((prev) => prev.filter((x) => x.id !== v.id));
            notify("Volunteer application deleted and account synced.");
          } catch (err: any) {
            notify(err.message || "Failed to delete volunteer.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>
            Volunteer Applications & Field Staff
          </h3>
          <button
            type="button"
            className="button small"
            onClick={() =>
              setEditingEntity({
                type: "volunteer",
                mode: "create",
                record: { preferredCity: "Cap-Haïtien", assignedRole: "coordination", attendanceStatus: "registered", status: "approved", orderIndex: items.length, isPublished: true },
              })
            }
          >
            <Plus size={14} /> Add Volunteer
          </button>
        </div>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Volunteer</th>
                  <th style={{ padding: "10px 12px" }}>Preferred Track</th>
                  <th style={{ padding: "10px 12px" }}>City & Availability</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((v: any) => {
                  const st = String(v.status || "submitted").toLowerCase();
                  return (
                    <tr key={v.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                      <td style={{ padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
                        {v.photoUrl && (
                          <img src={v.photoUrl} alt={v.fullName} style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover", border: "1px solid #e7ded2", flexShrink: 0 }} />
                        )}
                        <div>
                          <b>{v.fullName}</b>{" "}
                          <span style={{ fontSize: 11, fontWeight: 700, color: "#666", background: "#f3f5f8", padding: "1px 6px", borderRadius: 4 }}>
                            #{v.orderIndex ?? 0}
                          </span>
                          <br />
                          <small style={{ color: "#777" }}>{v.email} · {v.phone}</small>
                        </div>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span style={{ fontWeight: 600, color: "var(--crimson)" }}>
                          {v.assignedRole || v.preferredTrack || (Array.isArray(v.preferredRoles) ? v.preferredRoles.join(", ") : "Volunteer")}
                        </span>
                      </td>
                      <td style={{ padding: 12 }}>
                        {v.assignedCity || v.preferredCity || v.city || v.cityOfResidence || "Haiti"}
                        <br />
                        <small style={{ color: "#666" }}>{v.availability || "Full Summit"}</small>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span
                          style={{
                            background: st === "approved" ? "#e6f4ea" : st === "rejected" ? "#fce8e6" : "#fef7e0",
                            color: st === "approved" ? "#137333" : st === "rejected" ? "#c5221f" : "#b06000",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            textTransform: "uppercase",
                          }}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {st !== "approved" && (
                          <button
                            onClick={() => handleUpdateVolunteer(v, { status: "APPROVED", isPublished: true }, "Volunteer accepted and published.")}
                            style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                          >
                            Approve
                          </button>
                        )}
                        {st === "approved" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateVolunteer(v, { isPublished: !v.isPublished }, !v.isPublished ? "Volunteer published to public page." : "Volunteer hidden from public page.")}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: v.isPublished ? "#fff7e6" : "#e6f4ea", color: v.isPublished ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            {v.isPublished ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            onClick={() => handleUpdateVolunteer(v, { status: "REJECTED" }, "Volunteer application declined.")}
                            style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Decline
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingEntity({ type: "volunteer", record: v })}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVolunteer(v)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <HeartHandshake size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Volunteer Applications Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Youth and professional volunteer submissions will appear here.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Projects & Pitch Dealflow Management
  if (title === "Projects" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={6} rows={5} />;
    }

    const handleScoreProject = (p: any, score: number | undefined, status: string) => {
      const nextSt = status.toLowerCase();
      setConfirmAction({
        title: nextSt === "approved" ? "Confirm Project Approval" : nextSt === "rejected" ? "Reject Project Submission?" : "Confirm Project Evaluation Update",
        message: score !== undefined
          ? `Set "${p.projectName || p.projectTitle}" score to ${score}/100 and status to ${nextSt.toUpperCase()}?`
          : `Update "${p.projectName || p.projectTitle}" status to ${nextSt.toUpperCase()}?`,
        detail: "Updates Supabase permanently and synchronizes the FOUNDER role onto the founder's user account & Investor dealflow.",
        danger: nextSt === "rejected",
        confirmLabel: nextSt === "approved" ? "Confirm Approve" : "Confirm Update",
        run: async () => {
          try {
            await ApiService.updateAdminProject(p.id, {
              ...(score !== undefined ? { evaluationScore: score, score } : {}),
              status,
            });
            setItems((prev) =>
              prev.map((x) =>
                x.id === p.id
                  ? { ...x, ...(score !== undefined ? { score, evaluationScore: score } : {}), status: nextSt }
                  : x,
              ),
            );
            notify(`Project ${nextSt === "approved" ? "approved" : `marked as ${nextSt}`} and synced.`);
          } catch (err: any) {
            notify(err.message || "Failed to update project", "error");
          }
        },
      });
    };

    const handleSavePitchFee = (e: React.FormEvent) => {
      e.preventDefault();
      const parsed = Math.round(Number(pitchFeeInput));
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10000) {
        notify("Please enter a valid fee between $0 and $10,000 USD.", "error");
        return;
      }
      setConfirmAction({
        title: "Confirm Project Pitch Fee Update",
        message: `Update the public Project Pitch submission fee to $${parsed} USD?`,
        detail: "Updates Supabase permanently and immediately syncs the checkout price across the Pitch page and server payment pricing.",
        confirmLabel: "Confirm & Save Fee",
        run: async () => {
          try {
            const res: any = await ApiService.updateAdminPitchFee(parsed);
            setPitchFeeInput(String(res?.feeUsd ?? parsed));
            notify(`Project pitch fee updated to $${res?.feeUsd ?? parsed} USD.`);
          } catch (err: any) {
            notify(err.message || "Failed to update pitch fee.", "error");
          }
        },
      });
    };

    const handleDeleteProject = (p: any) => {
      setConfirmAction({
        title: "Delete Project Submission Permanently?",
        message: `Permanently delete project submission "${p.projectName || p.projectTitle}"?`,
        detail: "Removes the project from Supabase, Investor dealflow, and revokes synced FOUNDER role access if linked.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminProject(p.id);
            setItems((prev) => prev.filter((x) => x.id !== p.id));
            notify("Project submission deleted and account synced.");
          } catch (err: any) {
            notify(err.message || "Failed to delete project.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>
            Pitch Your Business Dealflow & Project Submissions
          </h3>
          <button
            type="button"
            className="button small"
            onClick={() =>
              setEditingEntity({
                type: "project",
                mode: "create",
                record: { city: "Port-au-Prince", industry: "Technology", investmentRequestedUsd: 25000, submissionFeeUsd: Number(pitchFeeInput) || 10, paymentStatus: "paid", status: "approved" },
              })
            }
          >
            <Plus size={14} /> Add Project
          </button>
        </div>

        {/* Modifiable Project Pitch Submission Fee Control */}
        <form
          onSubmit={handleSavePitchFee}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            background: "#faf8f5",
            border: "1px solid #e7ded2",
            borderRadius: 12,
            padding: "14px 16px",
            marginBottom: 18,
          }}
        >
          <div>
            <b style={{ fontSize: 14, color: "var(--midnight)", display: "block" }}>
              Project Pitch Submission Fee (USD)
            </b>
            <small style={{ color: "#666" }}>
              Set $10 USD by default or adjust anytime. Applies live on the public Pitch page and payment checkout.
            </small>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 700, color: "var(--midnight)" }}>$</span>
            <input
              type="number"
              min={0}
              max={10000}
              required
              value={pitchFeeInput}
              onChange={(e) => setPitchFeeInput(e.target.value)}
              aria-label="Pitch Submission Fee USD"
              style={{ width: 96, padding: "8px 10px", borderRadius: 8, border: "1px solid #ccc", fontWeight: 700, textAlign: "right" }}
            />
            <span style={{ fontSize: 12, fontWeight: 600, color: "#666" }}>USD</span>
            <button type="submit" className="button small">
              Save Fee
            </button>
          </div>
        </form>

        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 740, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Startup / Founder</th>
                  <th style={{ padding: "10px 12px" }}>Sector & City</th>
                  <th style={{ padding: "10px 12px" }}>Ask (USD)</th>
                  <th style={{ padding: "10px 12px" }}>Fee & Payment</th>
                  <th style={{ padding: "10px 12px" }}>Score (0-100)</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Review Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p: any) => {
                  const st = String(p.status || "submitted").toLowerCase();
                  const paySt = String(p.paymentStatus || "pending").toLowerCase();
                  const effectiveScore = p.score ?? p.evaluationScore;
                  return (
                    <tr key={p.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                      <td style={{ padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
                        {p.imageUrl && (
                          <img src={p.imageUrl} alt={p.projectName || p.projectTitle} style={{ width: 42, height: 32, borderRadius: 6, objectFit: "contain", background: "#fff", border: "1px solid #e7ded2", padding: 2, flexShrink: 0 }} />
                        )}
                        <div>
                          <b>{p.projectName || p.projectTitle}</b>
                          <br />
                          <small style={{ color: "#777" }}>{p.founderName} · {p.founderEmail || p.contactEmail}</small>
                        </div>
                      </td>
                      <td style={{ padding: 12 }}>
                        {p.industry || p.sector}
                        <br />
                        <small style={{ color: "#666" }}>{p.city || p.targetCity || "Haiti"}</small>
                      </td>
                      <td style={{ padding: 12 }}><b>${Number(p.investmentRequestedUsd ?? p.fundingGoalUsd ?? 0).toLocaleString()}</b></td>
                      <td style={{ padding: 12 }}>
                        <b>${Number(p.submissionFeeUsd ?? 10)}</b>
                        <br />
                        <span
                          style={{
                            background: paySt === "paid" || paySt === "waived" ? "#e6f4ea" : paySt === "failed" ? "#fce8e6" : "#fef7e0",
                            color: paySt === "paid" || paySt === "waived" ? "#137333" : paySt === "failed" ? "#c5221f" : "#b06000",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontSize: 10.5,
                            fontWeight: 700,
                            textTransform: "uppercase",
                          }}
                        >
                          {paySt}
                        </span>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span style={{ fontWeight: 700, color: "var(--crimson)", fontSize: 14 }}>
                          {effectiveScore ? `${effectiveScore}/100` : "Unscored"}
                        </span>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span
                          style={{
                            background: ["accepted", "approved"].includes(st) ? "#e6f4ea" : st === "shortlisted" ? "#e8f0fe" : st === "rejected" ? "#fce8e6" : "#fef7e0",
                            color: ["accepted", "approved"].includes(st) ? "#137333" : st === "shortlisted" ? "#1a73e8" : st === "rejected" ? "#c5221f" : "#b06000",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            textTransform: "uppercase",
                          }}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {!["accepted", "approved"].includes(st) && (
                          <button
                            onClick={() => handleScoreProject(p, effectiveScore ?? 92, "approved")}
                            style={{ background: "#137333", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                          >
                            Approve
                          </button>
                        )}
                        {st !== "shortlisted" && (
                          <button
                            onClick={() => handleScoreProject(p, effectiveScore ?? 75, "shortlisted")}
                            style={{ background: "#1a73e8", color: "#fff", border: "none", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Shortlist
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            onClick={() => handleScoreProject(p, undefined, "rejected")}
                            style={{ background: "transparent", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 8px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
                          >
                            Reject
                          </button>
                        )}
                        {["accepted", "approved", "shortlisted"].includes(st) && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                title: p.isPublished ? "Hide Project from Public Page?" : "Publish Project on Website?",
                                message: `${p.isPublished ? "Hide" : "Publish"} "${p.projectName || p.projectTitle}" on the public Pitching Projects page?`,
                                detail: "Updates Supabase immediately and synchronizes the public Projects directory.",
                                confirmLabel: p.isPublished ? "Hide Project" : "Publish Project",
                                run: async () => {
                                  const nextPub = !p.isPublished;
                                  await ApiService.updateAdminProject(p.id, { isPublished: nextPub });
                                  setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, isPublished: nextPub } : x)));
                                  notify(nextPub ? "Project published to website." : "Project hidden from website.");
                                },
                              })
                            }
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, background: p.isPublished ? "#fff7e6" : "#e6f4ea", color: p.isPublished ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                          >
                            {p.isPublished ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingEntity({ type: "project", mode: "edit", record: p })}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(p)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Lightbulb size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Project Submissions Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Entrepreneur pitch applications will appear here for evaluation.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Staff Management (synced to About page)
  if (title === "Staff" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={5} rows={5} />;
    }

    const handleDeleteStaff = (m: any) => {
      setConfirmAction({
        title: "Delete Staff Member Permanently?",
        message: `Remove "${m.fullName}" (${m.roleTitle}) from HBS Staff?`,
        detail: "This permanently deletes the staff record from Supabase and removes them from the public About page.",
        danger: true,
        confirmLabel: "Delete Permanently",
        run: async () => {
          try {
            await ApiService.deleteAdminStaff(m.id);
            setItems((prev) => prev.filter((x) => x.id !== m.id));
            notify("Staff member removed.");
          } catch (err: any) {
            notify(err.message || "Failed to delete staff member.", "error");
          }
        },
      });
    };

    const handleToggleStaffVisibility = (m: any) => {
      const nextPub = !m.isPublished;
      setConfirmAction({
        title: nextPub ? "Publish Staff Member on About Page?" : "Hide Staff Member from About Page?",
        message: `${nextPub ? "Show" : "Hide"} "${m.fullName}" on the public About page?`,
        detail: "Updates Supabase and refreshes the public About page immediately.",
        confirmLabel: nextPub ? "Publish Staff" : "Hide Staff",
        run: async () => {
          try {
            await ApiService.updateAdminStaff(m.id, { isPublished: nextPub });
            setItems((prev) => prev.map((x) => (x.id === m.id ? { ...x, isPublished: nextPub } : x)));
            notify(nextPub ? "Staff member published on About page." : "Staff member hidden.");
          } catch (err: any) {
            notify(err.message || "Failed to update visibility.", "error");
          }
        },
      });
    };

    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>HBS Staff & Team Directory</h3>
            <small style={{ color: "#666" }}>Workers added here are automatically displayed in the Staff section on the About page.</small>
          </div>
          <button
            type="button"
            className="button small"
            onClick={() =>
              setEditingEntity({
                type: "staff",
                mode: "create",
                record: { isPublished: true, orderIndex: items.length },
              })
            }
          >
            <Plus size={14} /> Add Staff Member
          </button>
        </div>

        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Staff Member</th>
                  <th style={{ padding: "10px 12px" }}>Role & Department</th>
                  <th style={{ padding: "10px 12px" }}>Contact</th>
                  <th style={{ padding: "10px 12px" }}>Visibility</th>
                  <th style={{ padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((m: any) => (
                  <tr key={m.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
                      {m.photoUrl ? (
                        <img src={m.photoUrl} alt={m.fullName} style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", border: "1px solid #e7ded2" }} />
                      ) : (
                        <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--midnight)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                          {String(m.fullName || "S").slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <b>{m.fullName}</b>
                    </td>
                    <td style={{ padding: 12 }}>
                      <b style={{ color: "var(--crimson)" }}>{m.roleTitle}</b>
                      {m.department && (
                        <>
                          <br />
                          <small style={{ color: "#666" }}>{m.department}</small>
                        </>
                      )}
                    </td>
                    <td style={{ padding: 12 }}>
                      <div>{m.phone}</div>
                      <small style={{ color: "#666" }}>{m.email}</small>
                    </td>
                    <td style={{ padding: 12 }}>
                      <span
                        style={{
                          background: m.isPublished ? "#e6f4ea" : "#f3f5f8",
                          color: m.isPublished ? "#137333" : "#666",
                          padding: "3px 8px",
                          borderRadius: 4,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {m.isPublished ? "Visible on About" : "Hidden"}
                      </span>
                    </td>
                    <td style={{ padding: 12, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() => handleToggleStaffVisibility(m)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: m.isPublished ? "#fff7e6" : "#e6f4ea", color: m.isPublished ? "#9a6700" : "#137333", border: "1px solid #e6dbb8", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        {m.isPublished ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Publish</>}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEntity({ type: "staff", mode: "edit", record: m })}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f3f5f8", color: "var(--midnight)", border: "1px solid #d7dce3", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(m)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fce8e6", color: "#c5221f", border: "1px solid #fad2cf", padding: "4px 9px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Users size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Staff Members Added Yet</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Click "Add Staff Member" to publish your team on the About page.</p>
          </div>
        )}
      </div>
    );
  }

  // Admin Audit Logs Management
  if (title === "Audit logs" && role === "admin") {
    if (loading && items.length === 0) {
      return <SkeletonTable columns={5} rows={5} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 22, border: "1px solid #eae5db" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 18, color: "var(--midnight)" }}>
          System Audit Logs & Security Trail
        </h3>
        {items.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 640, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #f0ede6", fontSize: 12, color: "#666", textTransform: "uppercase" }}>
                  <th style={{ padding: "10px 12px" }}>Timestamp</th>
                  <th style={{ padding: "10px 12px" }}>Action</th>
                  <th style={{ padding: "10px 12px" }}>Entity</th>
                  <th style={{ padding: "10px 12px" }}>Actor / Admin</th>
                  <th style={{ padding: "10px 12px" }}>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log: any) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                    <td style={{ padding: 12, color: "#666", fontSize: 13 }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : "Recent"}
                    </td>
                    <td style={{ padding: 12 }}>
                      <code style={{ background: "#f0ede6", padding: "2px 6px", borderRadius: 4, fontWeight: 700, fontSize: 12 }}>
                        {log.action}
                      </code>
                    </td>
                    <td style={{ padding: 12 }}>{log.entityType || "Record"}</td>
                    <td style={{ padding: 12 }}><b>{log.userId || "System Admin"}</b></td>
                    <td style={{ padding: 12, color: "#777", fontSize: 12 }}>{log.ipAddress || "127.0.0.1"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <ShieldCheck size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>Audit Trail Is Synchronized</h4>
            <p style={{ color: "#666", fontSize: 13 }}>Administrative actions and security events will log here automatically.</p>
          </div>
        )}
      </div>
    );
  }

  // Visitor My Applications
  if (title === "My applications" && role === "visitor") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={3} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>My Summit Applications</h3>
            <small style={{ color: "#666" }}>Track live status of your project pitches, speaker proposals, and volunteer duties</small>
          </div>
          <Link to="/pitch" className="button small">
            + Submit new proposal
          </Link>
        </div>
        {items.length > 0 ? (
          <div style={{ display: "grid", gap: 14 }}>
            {items.map((app: any, idx: number) => (
              <div key={app.id || idx} style={{ border: "1px solid #eee", borderRadius: 10, padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div>
                  <h4 style={{ margin: "0 0 4px", fontSize: 16 }}>{app.projectName || app.projectTitle || app.title || "Pitch Application"}</h4>
                  <p style={{ margin: 0, color: "#666", fontSize: 13 }}>
                    {app.industry || app.sector || "Entrepreneurship"} · Fee: ${Number(app.submissionFeeUsd ?? 10)} ({String(app.paymentStatus || "pending").toUpperCase()}) · Submitted {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : "Recently"}
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span
                    style={{
                      background: app.status === "ACCEPTED" || app.status === "APPROVED" ? "#e6f4ea" : "#fef7e0",
                      color: app.status === "ACCEPTED" || app.status === "APPROVED" ? "#137333" : "#b06000",
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {app.status || "UNDER_REVIEW"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <ClipboardList size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No Active Applications</h4>
            <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>
              You haven't submitted any speaker, partnership, pitch, or volunteer proposals yet.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/pitch" className="button small">Pitch your startup</Link>
              <Link to="/volunteer" className="button small outline">Apply as volunteer</Link>
              <Link to="/speakers" className="button small outline">Apply to speak</Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Visitor VIP & Experiences
  if (title === "VIP & Experiences" && role === "visitor") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={2} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>My VIP Passes & Experiences</h3>
            <small style={{ color: "#666" }}>Exclusive access credentials for executive dinners, after-parties, and lounges</small>
          </div>
          <Link to="/experiences" className="button small">
            Explore experiences →
          </Link>
        </div>
        {items.length > 0 ? (
          <div style={{ display: "grid", gap: 16 }}>
            {items.map((exp: any, idx: number) => (
              <div key={exp.id || idx} className="feature-ticket" style={{ margin: 0 }}>
                <div>
                  <span style={{ background: "rgba(212,175,55,0.2)", color: "#996515" }}>VIP ACCESS PASS</span>
                  <h2>{exp.title || "VIP Experience"}</h2>
                  <p><CalendarDays /> {exp.dateDisplay || "Upcoming"}</p>
                  <p><MapPin /> {exp.location || "Executive Lounge"}</p>
                  <p><b>Access Tier:</b> {exp.experienceType || "VIP"}</p>
                </div>
                <div className="qr">
                  VIP
                  <img src={exp.qrDataUrl || "/images/event.webp"} alt="QR Pass" style={{ width: 88, height: 88, margin: "6px auto", borderRadius: 4, objectFit: "cover" }} />
                  <small>{exp.bookingReference || "CONFIRMED"}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Sparkles size={42} style={{ color: "#d4af37", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No VIP Passes Booked Yet</h4>
            <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>
              Upgrade your summit with executive dinners, masterclasses, and after-party passes.
            </p>
            <Link to="/experiences" className="button small">Book VIP experience</Link>
          </div>
        )}
      </div>
    );
  }

  // Visitor B2B Meetings
  if (title === "B2B Meetings" && role === "visitor") {
    if (loading && items.length === 0) {
      return <SkeletonCards count={2} />;
    }
    return (
      <div style={{ background: "#fff", borderRadius: 14, padding: 24, border: "1px solid #eae5db" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "var(--midnight)" }}>B2B Matchmaking Meetings</h3>
            <small style={{ color: "#666" }}>Your pre-scheduled 1-on-1 business sessions with exhibitors and investors</small>
          </div>
          <Link to="/exhibitors" className="button small">
            + Request meeting
          </Link>
        </div>
        {items.length > 0 ? (
          <div style={{ display: "grid", gap: 14 }}>
            {items.map((m: any, idx: number) => (
              <div key={m.id || idx} style={{ border: "1px solid #eee", borderRadius: 10, padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <b>Meeting with {m.counterpartName || "Exhibitor Partner"}</b>
                  <span style={{ background: "#e6f4ea", color: "#137333", padding: "3px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                    {m.status || "CONFIRMED"}
                  </span>
                </div>
                <p style={{ margin: "0 0 4px", fontSize: 13, color: "#666" }}>Location: {m.meetingLocation || "B2B Executive Lounge"}</p>
                <small style={{ color: "var(--crimson)", fontWeight: 600 }}>{m.scheduledTime || "Scheduled during summit hours"}</small>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <Users2 size={42} style={{ color: "#888", margin: "0 auto 12px" }} />
            <h4 style={{ margin: "0 0 6px", fontSize: 17 }}>No B2B Meetings Scheduled</h4>
            <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>
              Connect with leading companies in the business directory to schedule high-value deals.
            </p>
            <Link to="/exhibitors" className="button small">Browse directory & request meeting</Link>
          </div>
        )}
      </div>
    );
  }

    return (
      <section className="dash-placeholder">
        <div>
          <Check />
        </div>
        <span>{role.toUpperCase()} WORKSPACE</span>
        <h2>{title}</h2>
        <p>
          This workspace section is connected to live HBS services and database records.
        </p>
        <button className="button outline" onClick={() => notify(`${title} preferences saved.`)}>
          Save preferences
        </button>
      </section>
    );
  };

  return (
    <>
      {renderSectionContent()}
      {editingEntity && (
        <AdminEntityEditor
          entityType={editingEntity.type}
          mode={editingEntity.mode || "edit"}
          record={editingEntity.record}
          onClose={() => setEditingEntity(null)}
          onSaved={(saved) => {
            if (editingEntity.mode === "create") {
              setItems((prev) => [saved, ...prev]);
            } else {
              setItems((prev) => prev.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)));
            }
            dashboardDataCache.delete(cacheKey);
          }}
          notify={notify}
        />
      )}
      {programModalEvent && (
        <EventProgramVenueModal
          event={programModalEvent}
          onClose={() => setProgramModalEvent(null)}
          onMutated={() => {
            dashboardDataCache.delete(cacheKey);
            ApiService.getAdminEvents()
              .then((res: any) => {
                if (Array.isArray(res)) {
                  dashboardDataCache.set(cacheKey, res);
                  setItems(res);
                }
              })
              .catch(() => {});
          }}
          notify={notify}
        />
      )}
      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ""}
        message={confirmAction?.message || ""}
        detail={confirmAction?.detail}
        danger={Boolean(confirmAction?.danger)}
        confirmLabel={confirmAction?.confirmLabel || "Confirm"}
        busy={confirmBusy}
        onConfirm={executeConfirmAction}
        onCancel={() => !confirmBusy && setConfirmAction(null)}
      />
    </>
  );
}

function VisitorOverview() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      ApiService.getMyTickets(),
      ApiService.getEvents({ status: "Upcoming" }),
    ])
      .then(([tRes, evRes]: any) => {
        if (Array.isArray(tRes)) setTickets(tRes);
        if (Array.isArray(evRes)) setUpcomingEvents(evRes.slice(0, 3));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeTicket = tickets.length > 0 ? tickets[0] : null;

  if (loading && !activeTicket && upcomingEvents.length === 0) {
    return (
      <>
        <SkeletonCards count={2} />
        <SkeletonMetricGrid cards={3} />
      </>
    );
  }

  return (
    <>
      {activeTicket ? (
        <div className="feature-ticket">
          <div>
            <span>UPCOMING PASS</span>
            <h2>{activeTicket.eventTitle || "HBS Summit"}</h2>
            <p>
              <CalendarDays />
              {activeTicket.dateDisplay || "Upcoming"}
            </p>
            <p>
              <MapPin />
              {activeTicket.venue || "Convention Center"}
            </p>
            <p><b>Attendee:</b> {activeTicket.attendeeName}</p>
            <Link to={`/events/${activeTicket.eventSlug || ""}`}>
              View summit details <ArrowRight />
            </Link>
          </div>
          <div className="qr">
            HBS
            {activeTicket.qrDataUrl ? (
              <img src={activeTicket.qrDataUrl} alt="HBS QR Code" style={{ width: 88, height: 88, margin: "6px auto", borderRadius: 4 }} />
            ) : (
              <span>
                ◆ ◇ ◆<br />◇ ◆ ◇<br />◆ ◇ ◆
              </span>
            )}
            <small>{activeTicket.ticketCode}</small>
          </div>
        </div>
      ) : (
        <div style={{ background: "#fff", padding: "36px 24px", borderRadius: 16, border: "1px solid #eee", marginBottom: 24, textAlign: "center" }}>
          <Ticket size={40} style={{ margin: "0 auto 12px", color: "#183f68" }} />
          <h3 style={{ fontSize: 18, marginBottom: 8, color: "#111" }}>No Digital Passes Yet</h3>
          <p style={{ color: "#666", fontSize: 14, maxWidth: 440, margin: "0 auto 20px" }}>
            You have not registered for any upcoming summits yet. Browse scheduled summits to purchase your attendee ticket.
          </p>
          <Link to="/events" className="button small">
            Discover upcoming summits <ArrowRight size={14} />
          </Link>
        </div>
      )}
      <div className="dash-section">
        <h2>Recommended for you</h2>
        <div className="mini-events">
          {upcomingEvents.length > 0 ? (
            upcomingEvents.map((e) => (
              <EventCard event={e} key={e.slug} />
            ))
          ) : (
            <p style={{ color: "#666" }}>No upcoming summits at this time.</p>
          )}
        </div>
      </div>
    </>
  );
}

function ExhibitorOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    ApiService.getExhibitorOverview()
      .then((res) => mounted && setData(res))
      .catch(() => {})
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  if (loading && !data) {
    return (
      <>
        <SkeletonMetricGrid cards={4} />
        <SkeletonCards count={2} />
      </>
    );
  }

  const metrics = data?.metrics || [
    { label: "Active reservations", value: "00", change: "No active spaces" },
    { label: "Pending applications", value: "00", change: "Up to date" },
    { label: "Events participated", value: "00", change: "Summit history" },
    { label: "Total paid", value: "$0", change: "All invoices" },
  ];

  return (
    <>
      <div className="metrics">
        {metrics.map((x: any) => (
          <div key={x.label || x[0]}>
            <span>{x.label || x[0]}</span>
            <strong>{x.value || x[1]}</strong>
            <small>{x.change || x[2]}</small>
          </div>
        ))}
      </div>
      <div className="dash-columns">
        <section>
          <div className="profile-progress">
            <span>COMPANY PROFILE</span>
            <b>{data?.profileProgress?.completionPercentage || 60}% complete</b>
            <div>
              <i style={{ width: `${data?.profileProgress?.completionPercentage || 60}%` }} />
            </div>
            <p>{data?.profileProgress?.hint || "Complete your company catalogue to help visitors discover your business."}</p>
            <button
              className="button outline"
              onClick={() => notify("Company profile editor opened.")}
            >
              Complete profile
            </button>
          </div>
        </section>
        <section className="upcoming">
          <span>NEXT PARTICIPATION</span>
          {data?.nextParticipation ? (
            <>
              <img src={data.nextParticipation.imageUrl || photos.network} alt="" loading="lazy" decoding="async" />
              <h3>{data.nextParticipation.eventTitle}</h3>
              <p>{data.nextParticipation.booth}</p>
              <b>{data.nextParticipation.status}</b>
            </>
          ) : (
            <div style={{ padding: "30px 16px", textAlign: "center" }}>
              <Building2 size={36} style={{ margin: "0 auto 12px", color: "#666" }} />
              <h4>No active booth reservation</h4>
              <p style={{ fontSize: 13, color: "#666", marginBottom: 16 }}>Reserve an exhibition booth space to showcase your enterprise.</p>
              <Link to="/events" className="button small">Browse summits & book</Link>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function AdminOverview() {
  const [period, setPeriod] = useState<"This year" | "Last year">("This year");
  const [analytics, setAnalytics] = useState<any[]>([]);
  const [revenueBars, setRevenueBars] = useState<number[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadOverview = () => {
      ApiService.getAdminOverview()
        .then((res: any) => {
          if (mounted && Array.isArray(res)) setAnalytics(res);
        })
        .catch(() => {})
        .finally(() => {
          if (mounted) setOverviewLoading(false);
        });
    };
    loadOverview();
    window.addEventListener("hbs:admin-data-mutated", loadOverview);
    window.addEventListener("hbs:admin-events-mutated", loadOverview);
    return () => {
      mounted = false;
      window.removeEventListener("hbs:admin-data-mutated", loadOverview);
      window.removeEventListener("hbs:admin-events-mutated", loadOverview);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    setChartLoading(true);
    ApiService.getAdminRevenue(period)
      .then((res: any) => {
        if (mounted && res?.data && Array.isArray(res.data)) {
          setRevenueBars(res.data.map((d: any) => d.heightPercentage));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setChartLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [period]);

  if (overviewLoading && analytics.length === 0) {
    return (
      <>
        <SkeletonMetricGrid cards={4} />
        <SkeletonCards count={1} />
      </>
    );
  }

  const metrics = analytics.length > 0 ? analytics : [
    { label: "Total revenue", value: "$0", change: "Real-time" },
    { label: "Published events", value: "00", change: "From database" },
    { label: "Total exhibitors", value: "00", change: "Registered orgs" },
    { label: "Tickets sold", value: "0", change: "Confirmed passes" },
  ];

  return (
    <>
      <div className="metrics admin-metrics">
        {metrics.map((x: any) => (
          <div key={x.label || x[0]}>
            <span>{x.label || x[0]}</span>
            <strong>{x.value || x[1]}</strong>
            <small>{x.change || x[2]}</small>
          </div>
        ))}
      </div>
      <div className="admin-chart">
        <div className="chart-head">
          <div>
            <span>REVENUE PERFORMANCE</span>
            <h3>Revenue over time</h3>
          </div>
          <button
            onClick={() =>
              setPeriod((value) => (value === "This year" ? "Last year" : "This year"))
            }
          >
            {period} <ChevronDown />
          </button>
        </div>
        {chartLoading && revenueBars.length === 0 ? (
          <div style={{ height: 180, display: "flex", alignItems: "flex-end", gap: 12, padding: 16 }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <SkeletonPulse key={i} style={{ flex: 1, height: `${35 + (i % 4) * 18}%`, borderRadius: 6 }} />
            ))}
          </div>
        ) : (
          <div className="bars">
            {revenueBars.map((h, i) => (
              <i key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
        )}
        <div className="months">
          {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
            (x) => (
              <span key={x}>{x}</span>
            ),
          )}
        </div>
      </div>
    </>
  );
}

function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    const userJson = searchParams.get("user");
    const error = searchParams.get("error");

    if (error) {
      notify(decodeURIComponent(error), "error");
      navigate("/signin", { replace: true });
      return;
    }

    if (token) {
      localStorage.setItem("hbs-token", token);
      sessionStorage.setItem("hbs-authenticated", "true");
      let user: any = null;
      if (userJson) {
        try {
          user = JSON.parse(decodeURIComponent(userJson));
          localStorage.setItem("hbs-user", JSON.stringify(user));
        } catch {}
      }

      notify(`Welcome to HBS${user?.name ? `, ${user.name}` : ""}!`);
      invalidateApiCache();
      navigate(getRoleDashboardPath(user?.role), { replace: true });
    } else {
      navigate("/signin", { replace: true });
    }
  }, [searchParams, navigate]);

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh", flexDirection: "column", gap: 16 }}>
      <div className="spinner" style={{ width: 40, height: 40, border: "3px solid #eee", borderTopColor: "#93202e", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
      <p style={{ color: "#666", fontSize: 15 }}>Completing your secure Google sign-in…</p>
    </div>
  );
}

function ProtectedDashboard({ role }: { role?: "visitor" | "exhibitor" | "admin" }) {
  const isAuthenticated =
    Boolean(localStorage.getItem("hbs-token")) ||
    sessionStorage.getItem("hbs-authenticated") === "true";
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }
  let storedUser: any = null;
  try {
    const raw = localStorage.getItem("hbs-user");
    storedUser = raw ? JSON.parse(raw) : null;
  } catch {}
  if (!role) {
    return <Navigate to={getRoleDashboardPath(storedUser?.role)} replace />;
  }
  if (role === "admin") {
    const isSingleAdmin =
      String(storedUser?.email || "").toLowerCase() === "pitersondugue@gmail.com" &&
      ["ADMIN", "SUPER_ADMIN"].includes(String(storedUser?.role || "").toUpperCase());
    if (!isSingleAdmin) {
      return <Navigate to="/dashboard/visitor" replace />;
    }
  }
  return <Dashboard role={role} />;
}

function ProtectedRoleDashboard() {
  const { roleName } = useParams();
  const isAuthenticated =
    Boolean(localStorage.getItem("hbs-token")) ||
    sessionStorage.getItem("hbs-authenticated") === "true";
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }
  return <Dashboard role="custom" customRoleName={roleName || "VISITOR"} />;
}

function CheckoutCallback() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"verifying" | "success" | "pending" | "failed">("verifying");
  const [orderInfo, setOrderInfo] = useState<{ referenceId: string; transactionId: string; message?: string }>({
    referenceId: "",
    transactionId: "",
  });
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const verifiedOnceRef = useRef(false);

  const runVerification = async (refId: string, txId: string) => {
    setStatus("verifying");
    setRetryError(null);
    try {
      const res: any = await ApiService.verifyPayment(refId, txId || undefined);
      if (res?.isPaid && ["PAID", "COMPLETED"].includes(String(res?.status || res?.orderStatus || "").toUpperCase())) {
        setStatus("success");
        notify("Payment verified and confirmed!");
      } else if (String(res?.status || res?.orderStatus || "").toUpperCase() === "FAILED") {
        setStatus("failed");
        setOrderInfo((prev) => ({ ...prev, message: "The payment transaction was declined or cancelled." }));
      } else {
        setStatus("pending");
        setOrderInfo((prev) => ({
          ...prev,
          message: "Payment is still awaiting OTP or mobile confirmation on Pay'm. Access has not been unlocked yet.",
        }));
      }
    } catch (err: any) {
      setStatus("pending");
      setOrderInfo((prev) => ({
        ...prev,
        message: err?.message || "Verification is temporarily unavailable. Your order stays safely pending.",
      }));
    } finally {
      stripPaymentReturnParamsFromUrl();
    }
  };

  useEffect(() => {
    if (verifiedOnceRef.current) return;
    verifiedOnceRef.current = true;

    const parsed = parsePaymReturnParams(searchParams);
    const savedRef = sessionStorage.getItem("hbs_last_payment_ref") || "";
    const effectiveRef = parsed.referenceId || savedRef;
    const effectiveTx = parsed.transactionId;

    setOrderInfo({ referenceId: effectiveRef, transactionId: effectiveTx });

    if (!effectiveRef && !effectiveTx) {
      setStatus("pending");
      setOrderInfo({
        referenceId: "",
        transactionId: "",
        message: "No transaction reference was found in this session. Check your dashboard or restart checkout.",
      });
      return;
    }

    runVerification(effectiveRef, effectiveTx);
  }, [searchParams]);

  const handleExplicitRetry = async (methodOverride?: string) => {
    if (!orderInfo.referenceId) return;
    setRetrying(true);
    setRetryError(null);
    try {
      const res: any = await ApiService.retryPayment({
        referenceId: orderInfo.referenceId,
        paymentMethod: methodOverride,
      });
      if (res?.referenceId) {
        sessionStorage.setItem("hbs_last_payment_ref", res.referenceId);
        setOrderInfo({ referenceId: res.referenceId, transactionId: res.transactionId || "" });
      }
      if (res?.redirectUrl) {
        window.location.assign(res.redirectUrl);
        return;
      }
      if (res?.isUssd) {
        setStatus("pending");
        setOrderInfo((prev) => ({ ...prev, message: res.ussdInstructions }));
      }
    } catch (err: any) {
      setRetryError(err?.message || "Unable to create a fresh retry session. Please switch methods or return to events.");
    } finally {
      setRetrying(false);
    }
  };

  return (
    <>
      <Header />
      <main style={{ minHeight: "65vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
        <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 16, padding: "36px 32px", maxWidth: 540, width: "100%", textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.06)" }}>
          {status === "verifying" ? (
            <>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#faf8f5", color: "var(--midnight)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <RefreshCw size={30} />
              </div>
              <h2 style={{ fontSize: 22, margin: "8px 0 12px", color: "var(--midnight)" }}>Verifying Your Payment…</h2>
              <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6 }}>
                Please wait while we confirm transaction status directly with the payment gateway.
              </p>
            </>
          ) : status === "success" ? (
            <>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#e6f4ea", color: "#137333", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <Check size={36} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "var(--crimson)", textTransform: "uppercase" }}>Transaction Verified</span>
              <h2 style={{ fontSize: 24, margin: "8px 0 12px", color: "var(--midnight)" }}>Payment Successful!</h2>
              <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
                Thank you for your purchase{orderInfo.referenceId ? ` (${orderInfo.referenceId})` : ""}. Your digital tickets, credentials, and access entitlements have been unlocked on your account.
              </p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link to="/dashboard/visitor" className="button small">
                  View my tickets & passes
                </Link>
                <Link to="/events" className="button small outline">
                  Back to events
                </Link>
              </div>
            </>
          ) : status === "pending" ? (
            <>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#fef7e0", color: "#b06000", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <Clock3 size={32} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#b06000", textTransform: "uppercase" }}>Status: PENDING</span>
              <h2 style={{ fontSize: 23, margin: "8px 0 12px", color: "var(--midnight)" }}>Payment Awaiting Confirmation</h2>
              <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6, marginBottom: 18 }}>
                {orderInfo.message || "Your payment was not completed yet (e.g. OTP confirmation skipped or screen closed). No tickets or access have been unlocked."}
              </p>
              {orderInfo.referenceId && (
                <div style={{ background: "#faf8f5", border: "1px solid #eae5db", borderRadius: 8, padding: "8px 12px", fontSize: 12, marginBottom: 16 }}>
                  Order Reference: <b>{orderInfo.referenceId}</b>
                </div>
              )}
              {retryError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 14 }}>
                  {retryError}
                </div>
              )}
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                {orderInfo.referenceId && (
                  <>
                    <button
                      type="button"
                      className="button small"
                      onClick={() => runVerification(orderInfo.referenceId, orderInfo.transactionId)}
                    >
                      Check Status Again
                    </button>
                    <button
                      type="button"
                      className="button small outline"
                      disabled={retrying}
                      onClick={() => handleExplicitRetry("moncash")}
                    >
                      {retrying ? "Starting New Session…" : "Retry with MonCash"}
                    </button>
                    <button
                      type="button"
                      className="button small outline"
                      disabled={retrying}
                      onClick={() => handleExplicitRetry("paypal")}
                    >
                      Switch to PayPal
                    </button>
                  </>
                )}
                <Link to="/events" className="button small outline">
                  Back to events
                </Link>
              </div>
            </>
          ) : (
            <>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#fce8e6", color: "#c5221f", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <AlertCircle size={32} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#c5221f", textTransform: "uppercase" }}>Payment Not Completed</span>
              <h2 style={{ fontSize: 23, margin: "8px 0 12px", color: "var(--midnight)" }}>Payment Failed or Cancelled</h2>
              <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6, marginBottom: 18 }}>
                {orderInfo.message || "The transaction could not be completed. No charges were finalized."}
              </p>
              {retryError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 14 }}>
                  {retryError}
                </div>
              )}
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                {orderInfo.referenceId && (
                  <>
                    <button type="button" className="button small" disabled={retrying} onClick={() => handleExplicitRetry("moncash")}>
                      Retry with MonCash
                    </button>
                    <button type="button" className="button small outline" disabled={retrying} onClick={() => handleExplicitRetry("paypal")}>
                      Retry with PayPal
                    </button>
                  </>
                )}
                <Link to="/events" className="button small outline">
                  Return to events
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

function HomeOrPaymCallback() {
  const location = useLocation();
  if (hasPaymReturnQuery(location.search)) {
    return <CheckoutCallback />;
  }
  return (
    <>
      <Header />
      <Home />
      <Footer />
    </>
  );
}

function CheckoutCancel() {
  return (
    <>
      <Header />
      <main style={{ minHeight: "65vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
        <div style={{ background: "#fff", border: "1px solid #eae5db", borderRadius: 16, padding: "36px 32px", maxWidth: 500, width: "100%", textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.06)" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#fef7e0", color: "#b06000", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Clock3 size={32} />
          </div>
          <h2 style={{ fontSize: 22, margin: "8px 0 12px", color: "var(--midnight)" }}>Checkout Cancelled</h2>
          <p style={{ color: "#666", fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
            Your payment session was cancelled. No charges were made to your account.
          </p>
          <Link to="/events" className="button small">
            Return to events
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

function AppRoutes() {
  return (
    <>
      <ScrollTop />
      <MotionEffects />
      <ToastViewport />
      <DocumentTranslator />
      <Routes>
        <Route path="/" element={<HomeOrPaymCallback />} />
        <Route
          path="/events"
          element={
            <>
              <Header />
              <EventsPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/events/:slug"
          element={
            <>
              <Header />
              <EventDetail />
              <Footer />
            </>
          }
        />
        <Route
          path="/exhibitors"
          element={
            <>
              <Header />
              <ExhibitorsPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/exhibitors/:id"
          element={
            <>
              <Header />
              <ExhibitorDetail />
              <Footer />
            </>
          }
        />
        <Route
          path="/about"
          element={
            <>
              <Header />
              <SimplePage type="about" />
              <Footer />
            </>
          }
        />
        <Route
          path="/stories"
          element={
            <>
              <Header />
              <SimplePage type="stories" />
              <Footer />
            </>
          }
        />
        <Route
          path="/stories/:slug"
          element={
            <>
              <Header />
              <SimplePage type="stories" />
              <Footer />
            </>
          }
        />
        <Route
          path="/contact"
          element={
            <>
              <Header />
              <SimplePage type="contact" />
              <Footer />
            </>
          }
        />
        <Route
          path="/gallery"
          element={
            <>
              <Header />
              <SimplePage type="gallery" />
              <Footer />
            </>
          }
        />
        <Route
          path="/roadshow"
          element={
            <>
              <Header />
              <RoadshowPage />
              <Footer />
            </>
          }
        />
        <Route path="/cities" element={<Navigate to="/roadshow" replace />} />
        <Route
          path="/speakers"
          element={
            <>
              <Header />
              <SpeakersPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/speakers/apply"
          element={
            <>
              <Header />
              <SpeakersPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/partners"
          element={
            <>
              <Header />
              <PartnersPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/partners/apply"
          element={
            <>
              <Header />
              <PartnersPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/sponsors"
          element={
            <>
              <Header />
              <SponsorsPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/sponsors/apply"
          element={
            <>
              <Header />
              <SponsorsPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/volunteers"
          element={
            <>
              <Header />
              <VolunteerPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/volunteer"
          element={
            <>
              <Header />
              <VolunteerPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/projects"
          element={
            <>
              <Header />
              <PitchPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/projects/:id"
          element={
            <>
              <Header />
              <ProjectDetailPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/volunteer/apply"
          element={
            <>
              <Header />
              <VolunteerPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/pitch"
          element={
            <>
              <Header />
              <PitchPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/projects/submit"
          element={
            <>
              <Header />
              <PitchPage />
              <Footer />
            </>
          }
        />
        <Route
          path="/experiences"
          element={
            <>
              <Header />
              <ExperiencesPage />
              <Footer />
            </>
          }
        />
        <Route path="/vip" element={<Navigate to="/experiences" replace />} />
        <Route
          path="/community"
          element={
            <>
              <Header />
              <CommunityPage />
              <Footer />
            </>
          }
        />
        <Route path="/youth" element={<Navigate to="/community" replace />} />
        <Route path="/signin" element={<AuthPage mode="signin" />} />
        <Route path="/signup" element={<AuthPage mode="signup" signup />} />
        <Route path="/forgot-password" element={<AuthPage mode="forgot-password" />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/checkout/callback" element={<CheckoutCallback />} />
        <Route path="/checkout/return" element={<CheckoutCallback />} />
        <Route path="/retour" element={<CheckoutCallback />} />
        <Route path="/paym/return" element={<CheckoutCallback />} />
        <Route path="/payment/success" element={<CheckoutCallback />} />
        <Route path="/payment/return" element={<CheckoutCallback />} />
        <Route path="/checkout/cancel" element={<CheckoutCancel />} />
        <Route path="/dashboard" element={<ProtectedDashboard />} />
        <Route path="/dashboard/visitor" element={<ProtectedDashboard role="visitor" />} />
        <Route path="/dashboard/exhibitor" element={<ProtectedDashboard role="exhibitor" />} />
        <Route path="/dashboard/admin" element={<ProtectedDashboard role="admin" />} />
        <Route path="/dashboard/role/:roleName" element={<ProtectedRoleDashboard />} />
        <Route
          path="*"
          element={
            <>
              <Header />
              <PageHero
                eyebrow="404"
                title="This page took a different road."
                copy="Return home or explore an upcoming HBS event."
              />
              <Footer />
            </>
          }
        />
      </Routes>
    </>
  );
}
export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </LanguageProvider>
  );
}
