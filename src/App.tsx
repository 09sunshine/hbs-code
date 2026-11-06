import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  CircleUserRound,
  Clock3,
  CreditCard,
  Filter,
  LayoutDashboard,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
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
} from "react-router-dom";
import { DocumentTranslator, LanguageProvider, LanguageToggle } from "./i18n";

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

const events = [
  {
    slug: "port-au-prince-2025",
    city: "Port-au-Prince",
    title: "HBS Port-au-Prince",
    date: "18–19 Oct 2025",
    venue: "Karibe Convention Center",
    price: "$25",
    exhibitors: "120+ exhibitors",
    image: photos.network,
    status: "Registration open",
  },
  {
    slug: "cap-haitien-2025",
    city: "Cap-Haïtien",
    title: "HBS Cap-Haïtien",
    date: "06–07 Dec 2025",
    venue: "Hôtel Roi Henri Christophe",
    price: "$18",
    exhibitors: "80+ exhibitors",
    image: photos.event,
    status: "Early access",
  },
  {
    slug: "les-cayes-2026",
    city: "Les Cayes",
    title: "HBS Les Cayes",
    date: "14–15 Feb 2026",
    venue: "Gabion Events Pavilion",
    price: "$15",
    exhibitors: "60+ exhibitors",
    image: photos.meeting,
    status: "Coming soon",
  },
  {
    slug: "gonaives-2026",
    city: "Gonaïves",
    title: "HBS Gonaïves",
    date: "25–26 Apr 2026",
    venue: "Place d'Armes Forum",
    price: "$15",
    exhibitors: "50+ exhibitors",
    image: photos.booth,
    status: "Coming soon",
  },
];

const exhibitors = [
  {
    name: "Lakou Atelier",
    category: "Fashion & Lifestyle",
    city: "Port-au-Prince",
    image: photos.artisan,
    copy: "Contemporary Haitian craft made for modern living.",
  },
  {
    name: "Kreyòl Harvest",
    category: "Food & Beverage",
    city: "Cap-Haïtien",
    image: photos.founder,
    copy: "Locally sourced pantry goods with national ambition.",
  },
  {
    name: "Nati Digital",
    category: "Technology",
    city: "Pétion-Ville",
    image: photos.meeting,
    copy: "Digital products that help Haitian businesses scale.",
  },
];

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

function notify(message: string) {
  window.dispatchEvent(new CustomEvent("hbs:toast", { detail: message }));
}

function ToastViewport() {
  const [message, setMessage] = useState("");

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
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo({ top: 0 }), [pathname]);
  return null;
}

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [location.pathname]);
  const links = [
    ["/", "Home"],
    ["/about", "About"],
    ["/events", "Events"],
    ["/exhibitors", "Exhibitors"],
    ["/stories", "Stories"],
    ["/contact", "Contact"],
  ];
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
        </nav>
        <div className="header-actions">
          <LanguageToggle compact />
          <Link className="signin" to="/signin">
            Sign in
          </Link>
          <Link className="button small" to="/signup">
            Become an exhibitor <ArrowRight size={15} />
          </Link>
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
              {links.map(([to, label]) => (
                <NavLink key={to} to={to}>
                  {label}
                  <ArrowRight size={18} />
                </NavLink>
              ))}
            </nav>
            <Link className="button" to="/signup">
              Become an exhibitor
            </Link>
            <Link className="button outline" to="/signin">
              Sign in
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Footer() {
  const [email, setEmail] = useState("");
  const subscribe = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      notify("Enter a valid email address to subscribe.");
      return;
    }
    notify("You are subscribed to HBS updates.");
    setEmail("");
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
          <Link to="/events">Upcoming events</Link>
          <Link to="/exhibitors">Business directory</Link>
          <Link to="/stories">Stories</Link>
        </div>
        <div>
          <h4>Participate</h4>
          <Link to="/signup">Become an exhibitor</Link>
          <Link to="/events">Get a ticket</Link>
          <Link to="/contact">Partner with us</Link>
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
  const homeEvents =
    city === "All cities" ? events.slice(0, 3) : events.filter((e) => e.city === city);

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
          <div className="empty compact">
            <MapPin />
            <h3>HBS {city} is being planned.</h3>
            <p>Subscribe for the first city announcement.</p>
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
          {exhibitors.map((x, i) => (
            <Link to={`/exhibitors/${i + 1}`} className="exhibitor-card" key={x.name}>
              <div className="image">
                <img src={x.image} alt={x.name} loading="lazy" decoding="async" />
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

function EventCard({ event, large = false }: { event: (typeof events)[0]; large?: boolean }) {
  return (
    <article className={`event-card ${large ? "large" : ""}`}>
      <Link to={`/events/${event.slug}`} className="event-image">
        <img src={event.image} alt={event.title} loading="lazy" decoding="async" />
        <span>{event.status}</span>
        <b>{event.city}</b>
      </Link>
      <div className="event-info">
        <small>{event.date}</small>
        <h3>{event.title}</h3>
        <p>
          <MapPin size={15} />
          {event.venue}
        </p>
        <div>
          <span>2 days · {event.exhibitors}</span>
          <strong>From {event.price}</strong>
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
  const [dateFilter, setDateFilter] = useState<"Any date" | "2025 events">("Any date");
  const [statusFilter, setStatusFilter] = useState<"Upcoming" | "All events">("Upcoming");
  const filtered = events.filter(
    (e) =>
      (e.title + e.city).toLowerCase().includes(query.toLowerCase()) &&
      (city === "All cities" || e.city === city) &&
      (dateFilter === "Any date" || e.date.includes("2025")),
  );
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
              placeholder="Search by city or event"
            />
          </div>
          <button
            onClick={() =>
              setDateFilter((value) => (value === "Any date" ? "2025 events" : "Any date"))
            }
          >
            <CalendarDays /> {dateFilter} <ChevronDown />
          </button>
          <button
            onClick={() =>
              setStatusFilter((value) => (value === "Upcoming" ? "All events" : "Upcoming"))
            }
          >
            <Filter /> {statusFilter} <ChevronDown />
          </button>
        </div>
        <div className="chips">
          <button
            className={city === "All cities" ? "active" : ""}
            onClick={() => setCity("All cities")}
          >
            All cities
          </button>
          {["Port-au-Prince", "Cap-Haïtien", "Les Cayes", "Gonaïves"].map((x) => (
            <button className={city === x ? "active" : ""} onClick={() => setCity(x)} key={x}>
              {x}
            </button>
          ))}
        </div>
        <div className="all-events">
          {filtered.map((e) => (
            <EventCard event={e} key={e.slug} />
          ))}
        </div>
        {!filtered.length && (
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
  const event = events.find((e) => e.slug === slug) || events[0];
  return (
    <main className="event-detail">
      <section className="detail-hero">
        <img src={event.image} alt={event.title} decoding="async" fetchPriority="high" />
        <div />
        <div className="detail-title">
          <span>{event.status}</span>
          <p>{event.city} · Haiti</p>
          <h1>{event.title}</h1>
          <div>
            <b>
              <CalendarDays /> {event.date}
            </b>
            <b>
              <MapPin /> {event.venue}
            </b>
            <b>
              <Clock3 /> 9:00 AM — 6:00 PM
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
              <b>18</b> Live sessions
            </span>
          </div>
          <h3>Event programme</h3>
          {[
            ["09:00", "Doors open & welcome coffee"],
            ["10:30", "The State of Haitian Entrepreneurship"],
            ["12:00", "Marketplace tours & product showcases"],
            ["15:00", "Founder conversations: Building to last"],
            ["17:00", "Business connections reception"],
          ].map((x) => (
            <div className="schedule" key={x[0] + x[1]}>
              <b>{x[0]}</b>
              <span>{x[1]}</span>
              <small>Grand Hall</small>
            </div>
          ))}
          <h3>Venue & location</h3>
          <div className="map">
            <MapPin />
            <span>
              <b>{event.venue}</b>
              <br />
              Juvenat 7, Pétion-Ville, Haiti
            </span>
          </div>
        </div>
        <aside className="booking-card">
          <span>BOOK YOUR EXPERIENCE</span>
          <h3>Choose how you'll join us.</h3>
          <div>
            <Ticket />
            <span>
              <b>Visitor pass</b>
              <small>Full two-day access from {event.price}</small>
            </span>
          </div>
          <Link className="button" to="/signup?role=visitor">
            Get your ticket <ArrowRight />
          </Link>
          <div>
            <Store />
            <span>
              <b>Exhibitor space</b>
              <small>Showcase your business from $350</small>
            </span>
          </div>
          <Link className="button outline" to="/signup?role=exhibitor">
            Reserve a space
          </Link>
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
  const [cityOnly, setCityOnly] = useState(false);
  const directory = [...exhibitors, ...exhibitors].filter(
    (item) =>
      (item.name + item.category + item.city).toLowerCase().includes(query.toLowerCase()) &&
      (industry === "All industries" || item.category === industry) &&
      (!cityOnly || item.city === "Port-au-Prince"),
  );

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
              placeholder="Search businesses"
            />
          </div>
          <button
            onClick={() =>
              setIndustry(industry === "All industries" ? "Technology" : "All industries")
            }
          >
            <Building2 /> {industry === "All industries" ? "Industry" : industry} <ChevronDown />
          </button>
          <button onClick={() => setCityOnly((value) => !value)}>
            <MapPin /> {cityOnly ? "Port-au-Prince" : "City"} <ChevronDown />
          </button>
        </div>
        <div className="chips">
          {[
            "All industries",
            "Fashion & Lifestyle",
            "Food & Beverage",
            "Technology",
            "Professional Services",
          ].map((x, i) => (
            <button
              className={industry === x ? "active" : ""}
              onClick={() => setIndustry(x)}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="exhibitor-grid">
          {directory.map((x, i) => (
            <Link to={`/exhibitors/${i + 1}`} className="exhibitor-card" key={i}>
              <div className="image">
                <img src={x.image} alt={x.name} loading="lazy" decoding="async" />
                {i !== 4 && (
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
        {!directory.length && (
          <div className="empty">
            <Search />
            <h3>No businesses match these filters.</h3>
            <button
              className="button outline"
              onClick={() => {
                setQuery("");
                setIndustry("All industries");
                setCityOnly(false);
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
          </>
        )}
      </section>
      {type !== "contact" && <FinalCTA />}
    </main>
  );
}

function ContactForm() {
  const [sent, setSent] = useState(false);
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
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
        }}
      >
        <label>
          Full name
          <input required placeholder="Your name" />
        </label>
        <label>
          Email address
          <input required type="email" placeholder="you@company.com" />
        </label>
        <label>
          I'm interested in
          <select>
            <option>Attending an event</option>
            <option>Exhibiting my business</option>
            <option>Partnership opportunities</option>
            <option>Press & media</option>
          </select>
        </label>
        <label>
          Message
          <textarea required placeholder="Tell us a little about your enquiry" />
        </label>
        <button className="button">
          Send message <ArrowRight />
        </button>
      </form>
    </div>
  );
}

function AuthPage({ signup = false }: { signup?: boolean }) {
  const navigate = useNavigate();
  const [role, setRole] = useState<"visitor" | "exhibitor">("visitor");
  const [loading, setLoading] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      sessionStorage.setItem("hbs-authenticated", "true");
      sessionStorage.setItem("hbs-account-role", role);
      navigate(role === "visitor" ? "/dashboard/visitor" : "/dashboard/exhibitor");
    }, 800);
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
            {signup
              ? "Your next opportunity starts here."
              : "The business community, all in one place."}
          </h1>
          <p>
            Discover events, build connections and participate in Haiti's most ambitious business
            platform.
          </p>
        </span>
      </div>
      <div className="auth-form">
        <LanguageToggle />
        <Link to="/" className="back">
          ← Back to HBS
        </Link>
        <div>
          <Eyebrow>{signup ? "Create your account" : "Member access"}</Eyebrow>
          <h2>{signup ? "Join the HBS community." : "Welcome back."}</h2>
          <p>
            {signup
              ? "Choose how you plan to participate."
              : "Sign in to manage your HBS experience."}
          </p>
          {signup && (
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
          <form onSubmit={submit}>
            {signup && (
              <label>
                Full name
                <input required placeholder="Your full name" />
              </label>
            )}
            <label>
              Email address
              <input type="email" required placeholder="you@company.com" />
            </label>
            <label>
              Password
              <input type="password" required placeholder="At least 8 characters" />
            </label>
            {signup && (
              <label>
                Phone number
                <input required placeholder="+509 XXXX XXXX" />
              </label>
            )}
            <div className="form-row">
              <label className="check">
                <input type="checkbox" /> Remember me
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
            <button className="button" disabled={loading}>
              {loading ? "Signing you in…" : signup ? "Create account" : "Sign in"}{" "}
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
            onClick={() => notify("Google sign-in is ready for backend integration.")}
          >
            <b>G</b> Continue with Google
          </button>
          <p className="switch">
            {signup ? "Already have an account?" : "New to HBS?"}{" "}
            <Link to={signup ? "/signin" : "/signup"}>
              {signup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

const dashItems = {
  visitor: [
    ["Overview", LayoutDashboard],
    ["My tickets", Ticket],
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
  ],
  admin: [
    ["Overview", LayoutDashboard],
    ["Events", CalendarDays],
    ["Exhibitors", Building2],
    ["Visitors", Users],
    ["Tickets", Ticket],
    ["Payments", CreditCard],
  ],
};
function Dashboard({ role }: { role: "visitor" | "exhibitor" | "admin" }) {
  const [mobile, setMobile] = useState(false);
  const [active, setActive] = useState("Overview");
  const navigate = useNavigate();
  const name =
    role === "visitor" ? "Nadia" : role === "exhibitor" ? "Lakou Atelier" : "Administrator";
  const primaryAction = () => {
    if (role === "admin") {
      notify("A new event draft has been created.");
      return;
    }
    navigate("/events");
  };
  return (
    <main className="dashboard">
      <aside className={mobile ? "open" : ""}>
        <div className="dash-brand">
          <Logo light />
          <button onClick={() => setMobile(false)}>
            <X />
          </button>
        </div>
        <span className="side-label">{role} workspace</span>
        <nav>
          {dashItems[role].map(([label, Icon], i) => (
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
          <span>{name[0]}</span>
          <div>
            <b>{name}</b>
            <small>View account</small>
          </div>
        </button>
      </aside>
      <div className="dash-main">
        <header>
          <button onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <div>
            <Search />
            <input
              placeholder="Search workspace"
              onKeyDown={(event) => {
                if (event.key === "Enter" && event.currentTarget.value.trim()) {
                  notify(`Searching for “${event.currentTarget.value.trim()}”`);
                }
              }}
            />
          </div>
          <LanguageToggle compact />
          <button
            className="dash-bell"
            onClick={() => setActive("Notifications")}
            aria-label="Open notifications"
          >
            <Bell />
            <i>3</i>
          </button>
          <b>{name}</b>
        </header>
        <div className="dash-content">
          <div className="dash-title">
            <div>
              <span>
                {role === "admin"
                  ? "HBS OPERATIONS"
                  : role === "visitor"
                    ? "YOUR HBS EXPERIENCE"
                    : "BUSINESS WORKSPACE"}
              </span>
              <h1>
                {active === "Overview"
                  ? role === "admin"
                    ? "Platform overview"
                    : `Welcome back, ${name}.`
                  : active}
              </h1>
              <p>
                {role === "visitor"
                  ? "Your next HBS experience is just around the corner."
                  : role === "exhibitor"
                    ? "Here is what is happening with your business at HBS."
                    : "A live view of performance across the HBS ecosystem."}
              </p>
            </div>
            <button className="button" onClick={primaryAction}>
              {role === "visitor"
                ? "Discover events"
                : role === "exhibitor"
                  ? "Browse events"
                  : "Create event"}{" "}
              <ArrowRight />
            </button>
          </div>
          {active !== "Overview" ? (
            <DashboardPlaceholder title={active} role={role} />
          ) : role === "visitor" ? (
            <VisitorOverview />
          ) : role === "exhibitor" ? (
            <ExhibitorOverview />
          ) : (
            <AdminOverview />
          )}
        </div>
      </div>
    </main>
  );
}
function DashboardPlaceholder({
  title,
  role,
}: {
  title: string;
  role: "visitor" | "exhibitor" | "admin";
}) {
  return (
    <section className="dash-placeholder">
      <div>
        <Check />
      </div>
      <span>{role.toUpperCase()} WORKSPACE</span>
      <h2>{title}</h2>
      <p>
        This workspace section is active and ready for live data integration. Use the sidebar to
        continue exploring the prototype.
      </p>
      <button className="button outline" onClick={() => notify(`${title} preferences saved.`)}>
        Save preferences
      </button>
    </section>
  );
}
function VisitorOverview() {
  return (
    <>
      <div className="feature-ticket">
        <div>
          <span>UPCOMING TICKET</span>
          <h2>HBS Port-au-Prince</h2>
          <p>
            <CalendarDays />
            18–19 October 2025
          </p>
          <p>
            <MapPin />
            Karibe Convention Center
          </p>
          <Link to="/events/port-au-prince-2025">
            View digital ticket <ArrowRight />
          </Link>
        </div>
        <div className="qr">
          HBS
          <span>
            ◆ ◇ ◆<br />◇ ◆ ◇<br />◆ ◇ ◆
          </span>
          <small>HBS-250184</small>
        </div>
      </div>
      <div className="dash-section">
        <h2>Recommended for you</h2>
        <div className="mini-events">
          {events.slice(1, 4).map((e) => (
            <EventCard event={e} key={e.slug} />
          ))}
        </div>
      </div>
    </>
  );
}
function ExhibitorOverview() {
  return (
    <>
      <div className="metrics">
        {[
          ["Active reservations", "02", "+1 this month"],
          ["Pending applications", "01", "Under review"],
          ["Events participated", "06", "Since 2023"],
          ["Total paid", "$2,480", "All invoices"],
        ].map((x) => (
          <div key={x[0]}>
            <span>{x[0]}</span>
            <strong>{x[1]}</strong>
            <small>{x[2]}</small>
          </div>
        ))}
      </div>
      <div className="dash-columns">
        <section>
          <div className="profile-progress">
            <span>COMPANY PROFILE</span>
            <b>82% complete</b>
            <div>
              <i />
            </div>
            <p>Add your product catalogue to help visitors discover your business.</p>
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
          <img src={photos.network} alt="" loading="lazy" decoding="async" />
          <h3>HBS Port-au-Prince</h3>
          <p>Booth B-14 · Standard Plus</p>
          <b>Approved</b>
        </section>
      </div>
    </>
  );
}
function AdminOverview() {
  const [period, setPeriod] = useState<"This year" | "Last year">("This year");
  return (
    <>
      <div className="metrics admin-metrics">
        {[
          ["Total revenue", "$184,620", "+12.8%"],
          ["Upcoming events", "04", "Next 90 days"],
          ["Total exhibitors", "486", "+34 this month"],
          ["Tickets sold", "8,942", "+18.2%"],
        ].map((x) => (
          <div key={x[0]}>
            <span>{x[0]}</span>
            <strong>{x[1]}</strong>
            <small>{x[2]}</small>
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
        <div className="bars">
          {[32, 46, 38, 60, 54, 72, 66, 86, 78, 94, 82, 100].map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="months">
          {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
            (x) => (
              <span>{x}</span>
            ),
          )}
        </div>
      </div>
    </>
  );
}

function ProtectedDashboard({ role }: { role: "visitor" | "exhibitor" | "admin" }) {
  if (sessionStorage.getItem("hbs-authenticated") !== "true") {
    return <Navigate to="/signin" replace />;
  }
  return <Dashboard role={role} />;
}

function AppRoutes() {
  return (
    <>
      <ScrollTop />
      <MotionEffects />
      <ToastViewport />
      <DocumentTranslator />
      <Routes>
        <Route
          path="/"
          element={
            <>
              <Header />
              <Home />
              <Footer />
            </>
          }
        />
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
              <SimplePage type="about" />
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
        <Route path="/signin" element={<AuthPage />} />
        <Route path="/signup" element={<AuthPage signup />} />
        <Route path="/forgot-password" element={<AuthPage />} />
        <Route path="/dashboard/visitor" element={<ProtectedDashboard role="visitor" />} />
        <Route path="/dashboard/exhibitor" element={<ProtectedDashboard role="exhibitor" />} />
        <Route path="/dashboard/admin" element={<ProtectedDashboard role="admin" />} />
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
