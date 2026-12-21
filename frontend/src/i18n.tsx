import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { Languages } from "lucide-react";
import { useLocation } from "react-router-dom";
import { copy, type Language } from "./translations";

export type { Language };

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: "fr", setLanguage: () => undefined });

export function useLanguage() {
  return useContext(LanguageContext);
}

export function getCurrentLanguage(): Language {
  try {
    const saved = localStorage.getItem("hbs-language");
    if (saved === "en" || saved === "ht" || saved === "fr") return saved;
  } catch {}
  return "fr";
}

function normalizeWs(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

const originals = new WeakMap<Text, string>();
const lowercaseCopy = new Map<string, { fr: string; ht: string }>(
  Object.entries(copy).map(([key, value]) => [normalizeWs(key).toLowerCase(), value]),
);

// Bidirectional canonical lookup map: maps English, French, and Kreyòl strings to the canonical English key
const canonicalMap = new Map<string, string>();
for (const [key, value] of Object.entries(copy)) {
  const normKey = normalizeWs(key).toLowerCase();
  canonicalMap.set(normKey, key);
  if (value.fr) canonicalMap.set(normalizeWs(value.fr).toLowerCase(), key);
  if (value.ht) canonicalMap.set(normalizeWs(value.ht).toLowerCase(), key);
}

const HT_MONTHS_SHORT = [
  "janv.",
  "fev.",
  "mas",
  "avr.",
  "me",
  "jen",
  "jiy.",
  "out",
  "sèp.",
  "okt.",
  "nov.",
  "des.",
];

export function formatLocalizedShortMonth(date: Date, language: Language, utc = false): string {
  const monthIdx = utc ? date.getUTCMonth() : date.getMonth();
  if (language === "ht") {
    return HT_MONTHS_SHORT[monthIdx] || date.toLocaleDateString("fr-FR", { month: "short", ...(utc ? { timeZone: "UTC" } : {}) });
  }
  const locale = language === "fr" ? "fr-FR" : "en-US";
  return date.toLocaleDateString(locale, { month: "short", ...(utc ? { timeZone: "UTC" } : {}) });
}

export function formatLocalizedDateTime(date: Date, language: Language): string {
  if (language === "ht") {
    const month = formatLocalizedShortMonth(date, "ht");
    const day = date.getDate();
    const hours = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return `${day} ${month}, ${hours}`;
  }
  const locale = language === "fr" ? "fr-FR" : "en-US";
  return date.toLocaleDateString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function translateDynamic(canon: string, language: Language): string | null {
  if (language === "en") return null;

  let m: RegExpMatchArray | null;

  // "Welcome back, <name>."
  if ((m = canon.match(/^Welcome back,\s*(.+)\.$/i))) {
    return language === "fr" ? `Bon retour, ${m[1]}.` : `Byenveni ankò, ${m[1]}.`;
  }
  if ((m = canon.match(/^Welcome back,\s*(.+)$/i))) {
    return language === "fr" ? `Bon retour, ${m[1]}` : `Byenveni ankò, ${m[1]}`;
  }
  if ((m = canon.match(/^Welcome to HBS,\s*(.+)!$/i))) {
    return language === "fr" ? `Bienvenue à HBS, ${m[1]} !` : `Byenveni nan HBS, ${m[1]}!`;
  }

  // "<N> summit events active in database"
  if ((m = canon.match(/^(\d+)\s+summit events? active in database$/i))) {
    const n = Number(m[1]);
    return language === "fr"
      ? `${n} sommet${n > 1 ? "s" : ""} actif${n > 1 ? "s" : ""} dans la base de données`
      : `${n} somè aktif nan baz done a`;
  }

  // "<N> published summit(s) currently open across Haiti"
  if ((m = canon.match(/^(\d+)\s+published summits? currently open across Haiti$/i))) {
    const n = Number(m[1]);
    return language === "fr"
      ? `${n} sommet${n > 1 ? "s" : ""} publié${n > 1 ? "s" : ""} actuellement ouvert${n > 1 ? "s" : ""} en Haïti`
      : `${n} somè pibliye ki ouvè kounye a ann Ayiti`;
  }

  // "All Cities (N)"
  if ((m = canon.match(/^All Cities \((\d+)\)$/i))) {
    return language === "fr" ? `Toutes les villes (${m[1]})` : `Tout vil yo (${m[1]})`;
  }

  // "HBS <city> is being planned."
  if ((m = canon.match(/^HBS (.+) is being planned\.$/i))) {
    return language === "fr"
      ? `HBS ${m[1]} est en cours de planification.`
      : `Y ap planifye HBS ${m[1]} kounye a.`;
  }

  // `No roadshow summits match "<q>"`
  if ((m = canon.match(/^No roadshow summits match "(.+)"$/i))) {
    return language === "fr"
      ? `Aucun sommet ne correspond à « ${m[1]} »`
      : `Pa gen okenn somè ki koresponn ak « ${m[1]} »`;
  }

  // "Submitted Role Applications (N)"
  if ((m = canon.match(/^Submitted Role Applications \((\d+)\)$/i))) {
    return language === "fr"
      ? `Demandes de rôles soumises (${m[1]})`
      : `Aplikasyon wòl yo soumèt (${m[1]})`;
  }

  // "Vetted Startup Dealflow (N)"
  if ((m = canon.match(/^Vetted Startup Dealflow \((\d+)\)$/i))) {
    return language === "fr"
      ? `Projets de startups validés (${m[1]})`
      : `Pwojè startup ki valide (${m[1]})`;
  }

  // "<N> record(s)"
  if ((m = canon.match(/^(\d+)\s+record\(s\)$/i))) {
    const n = Number(m[1]);
    return language === "fr"
      ? `${n} dossier${n > 1 ? "s" : ""}`
      : `${n} dosye`;
  }

  // "<N>% complete"
  if ((m = canon.match(/^(\d+)% complete$/i))) {
    return language === "fr" ? `${m[1]}% complété` : `${m[1]}% konplete`;
  }

  // Role Hub Dynamic Headings & Buttons
  if ((m = canon.match(/^Apply for (.+)$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Postuler : ${roleTranslated}` : `Aplike pou : ${roleTranslated}`;
  }
  if ((m = canon.match(/^Open (.+) Hub$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Ouvrir l'espace ${roleTranslated}` : `Ouvri espas ${roleTranslated}`;
  }
  if ((m = canon.match(/^(.+) Dashboard$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Tableau de bord ${roleTranslated}` : `Tablo bò ${roleTranslated}`;
  }
  if ((m = canon.match(/^(.+) Workspace$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Espace ${roleTranslated}` : `Espas ${roleTranslated}`;
  }
  if ((m = canon.match(/^(.+) Access Required$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Accès ${roleTranslated} requis` : `Aksè ${roleTranslated} obligatwa`;
  }
  if ((m = canon.match(/^(.+) Profile & Credentials$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `Profil et accréditations : ${roleTranslated}`
      : `Pwofil ak akreditasyon : ${roleTranslated}`;
  }
  if ((m = canon.match(/^(.+) Hub$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Espace ${roleTranslated}` : `Espas ${roleTranslated}`;
  }
  if ((m = canon.match(/^Manage your approved (.+) credentials and summit activities\.$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `Gérez vos accréditations (${roleTranslated}) et activités au sommet.`
      : `Jere akreditasyon (${roleTranslated}) ak aktivite ou nan somè a.`;
  }
  if ((m = canon.match(/^Your (.+) title or entity$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `Votre titre ou organisation (${roleTranslated})`
      : `Tit oswa antite ou (${roleTranslated})`;
  }
  if ((m = canon.match(/^Grant Role to (.+)$/i))) {
    return language === "fr" ? `Attribuer un rôle à ${m[1]}` : `Bay ${m[1]} yon wòl`;
  }
  if ((m = canon.match(/^Revoke (.+)$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr" ? `Révoquer ${roleTranslated}` : `Retire ${roleTranslated}`;
  }
  if ((m = canon.match(/^Application for (.+) submitted!$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `Demande pour ${roleTranslated} soumise !`
      : `Demann pou ${roleTranslated} soumèt!`;
  }
  if ((m = canon.match(/^Switched workspace to (.+)\.$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `Espace basculé vers ${roleTranslated}.`
      : `Ou chanje sou espas ${roleTranslated}.`;
  }
  if ((m = canon.match(/^(.+) workspace profile updated\.$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `Profil ${roleTranslated} mis à jour.`
      : `Pwofil ${roleTranslated} la mete ajou.`;
  }
  if ((m = canon.match(/^Role application (approved|rejected|under_review)\.$/i))) {
    const st = translate(m[1], language).toLowerCase();
    return language === "fr" ? `Demande de rôle : ${st}.` : `Demann wòl la : ${st}.`;
  }
  if ((m = canon.match(/^Granted (.+) to (.+)\.$/i))) {
    const roleTranslated = translate(m[1], language);
    return language === "fr"
      ? `${roleTranslated} attribué à ${m[2]}.`
      : `Yo bay ${m[2]} wòl ${roleTranslated}.`;
  }
  if ((m = canon.match(/^User account (active|suspended)\.$/i))) {
    const st = translate(m[1], language).toLowerCase();
    return language === "fr" ? `Compte utilisateur : ${st}.` : `Kont itilizatè a : ${st}.`;
  }

  // Event & Pricing Dynamic Labels
  if ((m = canon.match(/^Capacity:\s*(.+)$/i))) {
    return language === "fr" ? `Capacité : ${m[1]}` : `Kapasite : ${m[1]}`;
  }
  if ((m = canon.match(/^From\s+(.+)$/i))) {
    return language === "fr" ? `À partir de ${m[1]}` : `Apati de ${m[1]}`;
  }
  if ((m = canon.match(/^Pay\s+(.+)$/i))) {
    return language === "fr" ? `Payer ${m[1]}` : `Peye ${m[1]}`;
  }
  if ((m = canon.match(/^Confirm & Pay\s+(.+)$/i))) {
    return language === "fr" ? `Confirmer et payer ${m[1]}` : `Konfime epi peye ${m[1]}`;
  }
  if ((m = canon.match(/^Reserve Space ·\s*(.+)$/i))) {
    return language === "fr" ? `Réserver l'espace · ${m[1]}` : `Rezève espas la · ${m[1]}`;
  }
  if ((m = canon.match(/^Book now ·\s*(.+)$/i))) {
    return language === "fr" ? `Réserver maintenant · ${m[1]}` : `Rezève kounye a · ${m[1]}`;
  }
  if ((m = canon.match(/^Full two-day access from\s+(.+)$/i))) {
    return language === "fr"
      ? `Accès complet 2 jours dès ${m[1]}`
      : `Aksè konplè pou 2 jou apati de ${m[1]}`;
  }
  if ((m = canon.match(/^Showcase your business from\s+(.+)$/i))) {
    return language === "fr"
      ? `Exposez votre entreprise dès ${m[1]}`
      : `Prezante biznis ou apati de ${m[1]}`;
  }
  if ((m = canon.match(/^2 days ·\s*(.+)$/i))) {
    const tail = translate(m[1], language);
    return language === "fr" ? `2 jours · ${tail}` : `2 jou · ${tail}`;
  }
  if ((m = canon.match(/^Mobile charge:\s*~HTG ([^\s]+) \(@ 1 USD = ([^\s]+) HTG live market rate\)$/i))) {
    return language === "fr"
      ? `Montant mobile : ~${m[1]} HTG (@ 1 USD = ${m[2]} HTG taux du marché)`
      : `Montan mobil : ~${m[1]} HTG (@ 1 USD = ${m[2]} HTG to mache a)`;
  }

  // Summit Admin Mutation Toasts & File Upload Indicator
  if ((m = canon.match(/^Selected:\s*(.+)$/i))) {
    return language === "fr" ? `Sélectionné : ${m[1]}` : `Chwazi : ${m[1]}`;
  }
  if ((m = canon.match(/^Summit "(.+)" published live in Supabase database!$/i))) {
    return language === "fr"
      ? `Sommet « ${m[1]} » publié en direct dans la base de données !`
      : `Somè « ${m[1]} » pibliye an dirèk nan baz done a!`;
  }
  if ((m = canon.match(/^Summit "(.+)" updated live in Supabase\.$/i))) {
    return language === "fr"
      ? `Sommet « ${m[1]} » mis à jour dans la base de données.`
      : `Somè « ${m[1]} » mete ajou nan baz done a.`;
  }
  if ((m = canon.match(/^Summit "(.+)" deleted from database\.$/i))) {
    return language === "fr"
      ? `Sommet « ${m[1]} » supprimé de la base de données.`
      : `Somè « ${m[1]} » efase nan baz done a.`;
  }
  if ((m = canon.match(/^Project score updated to (\d+\/100) and marked as (.+)\.$/i))) {
    const st = translate(m[2], language);
    return language === "fr"
      ? `Score mis à jour (${m[1]}) et statut défini sur ${st}.`
      : `Nòt la mete ajou (${m[1]}) epi estati a pase sou ${st}.`;
  }
  if ((m = canon.match(/^(.+) preferences saved\.$/i))) {
    const titleT = translate(m[1], language);
    return language === "fr"
      ? `Préférences (${titleT}) enregistrées.`
      : `Preferans pou ${titleT} yo anrejistre.`;
  }

  // Misc Dynamic Strings (Auth countdown, Checkout, B2B, Booths)
  if ((m = canon.match(/^Resend code in (\d+)s$/i))) {
    return language === "fr" ? `Renvoyer le code dans ${m[1]}s` : `Revoye kòd la nan ${m[1]}s`;
  }
  if ((m = canon.match(/^Resend in (\d+)s$/i))) {
    return language === "fr" ? `Renvoyer dans ${m[1]}s` : `Revoye nan ${m[1]}s`;
  }
  if ((m = canon.match(/^Enter the 6-digit code sent to (.+) and choose your new password\.$/i))) {
    return language === "fr"
      ? `Saisissez le code à 6 chiffres envoyé à ${m[1]} et choisissez votre nouveau mot de passe.`
      : `Antre kòd 6 chif nou voye bay ${m[1]} epi chwazi nouvo modpas ou.`;
  }
  if ((m = canon.match(/^Meeting with\s+(.+)$/i))) {
    return language === "fr" ? `Rendez-vous avec ${m[1]}` : `Rankont ak ${m[1]}`;
  }
  if ((m = canon.match(/^Location:\s*(.+)$/i))) {
    return language === "fr" ? `Lieu : ${m[1]}` : `Kote : ${m[1]}`;
  }
  if ((m = canon.match(/^Booth\s+(.+)$/i))) {
    return language === "fr" ? `Stand ${m[1]}` : `Kanpe ${m[1]}`;
  }

  return null;
}

export function translate(value: string, language: Language): string {
  if (!value) return value;
  const trimmed = normalizeWs(value);
  if (!trimmed) return value;

  const canon = canonicalMap.get(trimmed.toLowerCase()) ?? trimmed;
  if (language === "en") return canon;

  const match = copy[canon] ?? lowercaseCopy.get(canon.toLowerCase());
  if (match?.[language]) return match[language];

  const dynamicMatch = translateDynamic(canon, language);
  if (dynamicMatch) return dynamicMatch;

  return canon;
}

function translateTextNode(node: Text, language: Language) {
  if (node.parentElement?.closest("[data-no-translate]")) return;
  const current = node.nodeValue ?? "";
  const trimmed = normalizeWs(current);
  if (!trimmed) return;

  // Check if current DOM text matches any known string directly
  let canon = canonicalMap.get(trimmed.toLowerCase());
  if (!canon) {
    const prev = originals.get(node);
    if (prev) {
      // If React changed the underlying canonical text cleanly (and not just our own previous translation), refresh it
      const prevTranslated = translate(prev, language);
      const prevEn = translate(prev, "en");
      if (trimmed === normalizeWs(prevTranslated) || trimmed === normalizeWs(prevEn)) {
        canon = canonicalMap.get(prev.toLowerCase()) ?? prev;
      } else {
        canon = trimmed;
      }
    } else {
      canon = trimmed;
    }
  }

  originals.set(node, canon);
  const target = translate(canon, language);
  if (target && target !== trimmed) {
    const leadMatch = current.match(/^\s*/)?.[0] ?? "";
    const trailMatch = current.match(/\s*$/)?.[0] ?? "";
    node.nodeValue = `${leadMatch}${target}${trailMatch}`;
  }
}

function translateAttribute(el: Element, attr: "placeholder" | "title" | "aria-label", language: Language) {
  if (el.closest("[data-no-translate]")) return;
  const raw = el.getAttribute(attr);
  if (!raw) return;
  const trimmed = normalizeWs(raw);
  if (!trimmed) return;

  const dataKey = `original${attr[0].toUpperCase()}${attr.slice(1).replace(/-([a-z])/g, (_, c) => c.toUpperCase())}`;
  const htmlEl = el as HTMLElement;
  const saved = htmlEl.dataset[dataKey];

  let canon = canonicalMap.get(trimmed.toLowerCase());
  if (!canon) {
    if (saved) {
      const savedTranslated = normalizeWs(translate(saved, language));
      if (trimmed === savedTranslated || trimmed === normalizeWs(saved)) {
        canon = canonicalMap.get(saved.toLowerCase()) ?? saved;
      } else {
        canon = trimmed;
      }
    } else {
      canon = trimmed;
    }
  }

  htmlEl.dataset[dataKey] = canon;
  const target = translate(canon, language);
  if (target && target !== raw) {
    el.setAttribute(attr, target);
  }
}

export function translateTree(root: ParentNode | null, language: Language) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    translateTextNode(node as Text, language);
    node = walker.nextNode();
  }

  root
    .querySelectorAll("[placeholder]")
    .forEach((el) => translateAttribute(el, "placeholder", language));
  root
    .querySelectorAll("[title]")
    .forEach((el) => translateAttribute(el, "title", language));
  root
    .querySelectorAll("[aria-label]")
    .forEach((el) => translateAttribute(el, "aria-label", language));
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("hbs-language");
    return saved === "en" || saved === "ht" || saved === "fr" ? saved : "fr";
  });

  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
    localStorage.setItem("hbs-language", newLang);
    document.documentElement.lang = newLang;
    try {
      const root = document.getElementById("root");
      if (root) {
        translateTree(root, newLang);
      }
      window.dispatchEvent(new CustomEvent("hbs:language-change", { detail: newLang }));
    } catch {}
  };

  useEffect(() => {
    localStorage.setItem("hbs-language", language);
    document.documentElement.lang = language === "ht" ? "ht" : language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useContext(LanguageContext);
  return (
    <div className={`language-toggle ${compact ? "compact" : ""}`} data-no-translate>
      <Languages size={14} />
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
        aria-label="Choisir la langue"
      >
        <option value="fr">Français</option>
        <option value="en">English</option>
        <option value="ht">Kreyòl</option>
      </select>
    </div>
  );
}

export function DocumentTranslator() {
  const { language } = useContext(LanguageContext);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const root = document.getElementById("root");
    if (!root) return;

    translateTree(root, language);
    const observerConfig: MutationObserverInit = {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "title", "aria-label"],
    };
    const observer = new MutationObserver((mutations) => {
      observer.disconnect();
      mutations.forEach((mutation) => {
        if (mutation.type === "characterData") {
          const textNode = mutation.target as Text;
          originals.delete(textNode);
          translateTextNode(textNode, language);
          return;
        }
        if (mutation.type === "attributes" && mutation.target instanceof Element) {
          const attr = mutation.attributeName as "placeholder" | "title" | "aria-label";
          if (attr === "placeholder" || attr === "title" || attr === "aria-label") {
            translateAttribute(mutation.target, attr, language);
          }
          return;
        }
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) translateTextNode(node as Text, language);
          if (node.nodeType === Node.ELEMENT_NODE) translateTree(node as Element, language);
        });
      });
      observer.observe(root, observerConfig);
    });
    observer.observe(root, observerConfig);
    return () => observer.disconnect();
  }, [language, pathname]);

  return null;
}
