import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { Languages } from "lucide-react";
import { useLocation } from "react-router-dom";

export type Language = "fr" | "en" | "ht";

const copy: Record<string, { fr: string; ht: string }> = {
  Home: { fr: "Accueil", ht: "Akèy" },
  About: { fr: "À propos", ht: "Konsènan" },
  Events: { fr: "Événements", ht: "Evènman" },
  Exhibitors: { fr: "Exposants", ht: "Ekspozan" },
  Stories: { fr: "Histoires", ht: "Istwa" },
  Contact: { fr: "Contact", ht: "Kontak" },
  "Sign in": { fr: "Connexion", ht: "Konekte" },
  "Become an exhibitor": { fr: "Devenir exposant", ht: "Vin yon ekspozan" },
  "HAITI'S PREMIER BUSINESS & ENTREPRENEURSHIP SUMMIT": {
    fr: "LE SOMMET DE RÉFÉRENCE POUR LES AFFAIRES ET L'ENTREPRENEURIAT EN HAÏTI",
    ht: "PREMYE SOMÈ BIZNIS AK ANTREPRENARYA ANN AYITI",
  },
  "Discover upcoming events": {
    fr: "Découvrir les prochains événements",
    ht: "Dekouvri pwochen evènman yo",
  },
  "HAITI'S BUSINESS & ENTREPRENEURSHIP PLATFORM": {
    fr: "LA PLATEFORME HAÏTIENNE DES AFFAIRES ET DE L'ENTREPRENEURIAT",
    ht: "PLATFÒM BIZNIS AK ANTREPRENARYA AYITI",
  },
  "Where Haitian": { fr: "Là où les affaires", ht: "Kote biznis ayisyen" },
  "business meets": { fr: "haïtiennes rencontrent", ht: "rankontre" },
  "opportunity.": { fr: "l'opportunité.", ht: "opòtinite." },
  "Discover businesses, connect with entrepreneurs, showcase your brand and unlock opportunities across Haiti.":
    {
      fr: "Découvrez des entreprises, rencontrez des entrepreneurs, valorisez votre marque et accédez à des opportunités partout en Haïti.",
      ht: "Dekouvri biznis, konekte ak antreprenè, prezante mak ou epi jwenn opòtinite toupatou ann Ayiti.",
    },
  "Explore upcoming events": { fr: "Explorer les événements", ht: "Eksplore evènman yo" },
  "Business connections": { fr: "Connexions d'affaires", ht: "Koneksyon biznis" },
  "Entrepreneur visibility": { fr: "Visibilité entrepreneuriale", ht: "Vizibilite antreprenè" },
  "Nationwide opportunities": { fr: "Opportunités nationales", ht: "Opòtinite nan tout peyi a" },
  "THE HBS EXPERIENCE": { fr: "L'EXPÉRIENCE HBS", ht: "EKSPERYANS HBS" },
  "Bringing Haiti's business community": {
    fr: "Rassembler la communauté d'affaires haïtienne",
    ht: "Rasanble kominote biznis ayisyen an",
  },
  "together.": { fr: "ensemble.", ht: "ansanm." },
  "HBS creates spaces where entrepreneurs, companies, traders and visitors come together to discover opportunities, build meaningful relationships and grow the Haitian business ecosystem.":
    {
      fr: "HBS crée des espaces où entrepreneurs, entreprises, commerçants et visiteurs se rencontrent pour découvrir des opportunités, bâtir des relations durables et développer l'écosystème économique haïtien.",
      ht: "HBS kreye espas kote antreprenè, konpayi, komèsan ak vizitè reyini pou dekouvri opòtinite, bati bon relasyon epi devlope ekosistèm biznis ayisyen an.",
    },
  "Discover our mission": { fr: "Découvrir notre mission", ht: "Dekouvri misyon nou" },
  "UPCOMING EXPERIENCES": { fr: "PROCHAINES EXPÉRIENCES", ht: "PWOCHEN EKSPERYANS" },
  "Business happens": { fr: "Les affaires prennent vie", ht: "Biznis fèt" },
  "here.": { fr: "ici.", ht: "isit la." },
  "Discover the next HBS experience in a city near you.": {
    fr: "Découvrez la prochaine expérience HBS près de chez vous.",
    ht: "Dekouvri pwochen eksperyans HBS nan yon vil toupre ou.",
  },
  "All cities": { fr: "Toutes les villes", ht: "Tout vil yo" },
  "View all events": { fr: "Voir tous les événements", ht: "Gade tout evènman yo" },
  "Why participate": { fr: "Pourquoi participer", ht: "Poukisa pou patisipe" },
  "More than an exhibition.": { fr: "Plus qu'une exposition.", ht: "Plis pase yon ekspozisyon." },
  "A world of opportunities.": { fr: "Un monde d'opportunités.", ht: "Yon mond opòtinite." },
  "Showcase your business": { fr: "Présentez votre entreprise", ht: "Prezante biznis ou" },
  "Build valuable connections": {
    fr: "Créez des relations précieuses",
    ht: "Bati koneksyon ki gen valè",
  },
  "Increase your visibility": { fr: "Augmentez votre visibilité", ht: "Ogmante vizibilite ou" },
  "Discover new opportunities": {
    fr: "Découvrez de nouvelles opportunités",
    ht: "Dekouvri nouvo opòtinite",
  },
  "EXHIBIT AT HBS": { fr: "EXPOSER À HBS", ht: "EKSPOZE NAN HBS" },
  "Your business deserves": { fr: "Votre entreprise mérite", ht: "Biznis ou merite" },
  "to be seen.": { fr: "d'être vue.", ht: "pou moun wè li." },
  "Reserve your space": { fr: "Réserver votre espace", ht: "Rezève espas ou" },
  "How it works": { fr: "Comment ça marche", ht: "Kijan sa mache" },
  "Register your business": { fr: "Inscrivez votre entreprise", ht: "Anrejistre biznis ou" },
  "Choose your event & space": {
    fr: "Choisissez votre événement et espace",
    ht: "Chwazi evènman ak espas ou",
  },
  "Confirm your reservation": { fr: "Confirmez votre réservation", ht: "Konfime rezèvasyon ou" },
  "BUSINESS DIRECTORY": { fr: "ANNUAIRE D'ENTREPRISES", ht: "ANYÈ BIZNIS" },
  "Meet the businesses": { fr: "Découvrez les entreprises", ht: "Rankontre biznis yo" },
  "shaping Haiti.": { fr: "qui façonnent Haïti.", ht: "k ap fòme Ayiti." },
  "Explore all businesses": {
    fr: "Explorer toutes les entreprises",
    ht: "Eksplore tout biznis yo",
  },
  "View profile": { fr: "Voir le profil", ht: "Gade pwofil la" },
  Verified: { fr: "Vérifié", ht: "Verifye" },
  "Stories worth": { fr: "Des histoires à", ht: "Istwa ki merite" },
  "sharing.": { fr: "partager.", ht: "pataje." },
  "Read the story": { fr: "Lire l'histoire", ht: "Li istwa a" },
  "Meet the founders": { fr: "Rencontrer les fondateurs", ht: "Rankontre fondatè yo" },
  "Powered by partnership": {
    fr: "Propulsé par nos partenaires",
    ht: "Patnè nou yo rann sa posib",
  },
  "The next story starts here": {
    fr: "La prochaine histoire commence ici",
    ht: "Pwochen istwa a kòmanse isit la",
  },
  "Be part of Haiti's next": { fr: "Participez à la prochaine", ht: "Fè pati pwochen" },
  "business story.": { fr: "histoire d'affaires d'Haïti.", ht: "istwa biznis Ayiti." },
  "Explore events": { fr: "Explorer les événements", ht: "Eksplore evènman yo" },
  "Connecting Haiti's builders, brands and believers through exceptional business experiences.": {
    fr: "Connecter les bâtisseurs, les marques et les visionnaires d'Haïti grâce à des expériences d'affaires exceptionnelles.",
    ht: "Konekte moun k ap bati Ayiti, mak ak vizyonè atravè eksperyans biznis eksepsyonèl.",
  },
  Explore: { fr: "Explorer", ht: "Eksplore" },
  Participate: { fr: "Participer", ht: "Patisipe" },
  "About HBS": { fr: "À propos de HBS", ht: "Konsènan HBS" },
  "Upcoming events": { fr: "Événements à venir", ht: "Evènman k ap vini" },
  "Business directory": { fr: "Annuaire d'entreprises", ht: "Anyè biznis" },
  "Get a ticket": { fr: "Obtenir un billet", ht: "Pran yon tikè" },
  "Partner with us": { fr: "Devenir partenaire", ht: "Vin patnè nou" },
  "Stay in the know": { fr: "Restez informé", ht: "Rete enfòme" },
  "Email address": { fr: "Adresse e-mail", ht: "Adrès imèl" },
  "Find your next opportunity.": {
    fr: "Trouvez votre prochaine opportunité.",
    ht: "Jwenn pwochen opòtinite ou.",
  },
  "Search by city or event": {
    fr: "Rechercher par ville ou événement",
    ht: "Chèche pa vil oswa evènman",
  },
  "Any date": { fr: "Toutes les dates", ht: "Nenpòt dat" },
  Upcoming: { fr: "À venir", ht: "K ap vini" },
  "Explore event": { fr: "Explorer l'événement", ht: "Eksplore evènman an" },
  "No events found": { fr: "Aucun événement trouvé", ht: "Pa gen evènman" },
  "Discover businesses built in Haiti.": {
    fr: "Découvrez des entreprises créées en Haïti.",
    ht: "Dekouvri biznis ki fèt ann Ayiti.",
  },
  "Search businesses": { fr: "Rechercher des entreprises", ht: "Chèche biznis" },
  Industry: { fr: "Secteur", ht: "Sektè" },
  City: { fr: "Ville", ht: "Vil" },
  "All industries": { fr: "Tous les secteurs", ht: "Tout sektè yo" },
  "Clear filters": { fr: "Effacer les filtres", ht: "Efase filtè yo" },
  "BOOK YOUR EXPERIENCE": { fr: "RÉSERVEZ VOTRE EXPÉRIENCE", ht: "REZÈVE EKSPERYANS OU" },
  "Choose how you'll join us.": {
    fr: "Choisissez comment nous rejoindre.",
    ht: "Chwazi kijan w ap patisipe.",
  },
  "Visitor pass": { fr: "Pass visiteur", ht: "Pas vizitè" },
  "Get your ticket": { fr: "Obtenir votre billet", ht: "Pran tikè ou" },
  "Exhibitor space": { fr: "Espace exposant", ht: "Espas ekspozan" },
  "Reserve a space": { fr: "Réserver un espace", ht: "Rezève yon espas" },
  "Our purpose": { fr: "Notre raison d'être", ht: "Objektif nou" },
  "Interviews & stories": { fr: "Entretiens et histoires", ht: "Entèvyou ak istwa" },
  "Let's connect": { fr: "Échangeons", ht: "Ann konekte" },
  "How can we help?": { fr: "Comment pouvons-nous vous aider ?", ht: "Kijan nou ka ede ou?" },
  "Full name": { fr: "Nom complet", ht: "Non konplè" },
  Message: { fr: "Message", ht: "Mesaj" },
  "Send message": { fr: "Envoyer le message", ht: "Voye mesaj" },
  "Create your account": { fr: "Créer votre compte", ht: "Kreye kont ou" },
  "Member access": { fr: "Accès membre", ht: "Aksè manm" },
  "Join the HBS community.": {
    fr: "Rejoignez la communauté HBS.",
    ht: "Antre nan kominote HBS la.",
  },
  "Welcome back.": { fr: "Bon retour.", ht: "Byenveni ankò." },
  Visitor: { fr: "Visiteur", ht: "Vizitè" },
  Exhibitor: { fr: "Exposant", ht: "Ekspozan" },
  Password: { fr: "Mot de passe", ht: "Modpas" },
  "Phone number": { fr: "Numéro de téléphone", ht: "Nimewo telefòn" },
  "Remember me": { fr: "Se souvenir de moi", ht: "Sonje mwen" },
  "Forgot password?": { fr: "Mot de passe oublié ?", ht: "Bliye modpas?" },
  "Create account": { fr: "Créer un compte", ht: "Kreye kont" },
  "Continue with Google": { fr: "Continuer avec Google", ht: "Kontinye ak Google" },
  Overview: { fr: "Vue d'ensemble", ht: "Apèsi" },
  "My tickets": { fr: "Mes billets", ht: "Tikè mwen" },
  "Booking history": { fr: "Historique des réservations", ht: "Istwa rezèvasyon" },
  "Discover events": { fr: "Découvrir les événements", ht: "Dekouvri evènman" },
  Notifications: { fr: "Notifications", ht: "Notifikasyon" },
  "My profile": { fr: "Mon profil", ht: "Pwofil mwen" },
  "Company profile": { fr: "Profil de l'entreprise", ht: "Pwofil konpayi" },
  "Products & services": { fr: "Produits et services", ht: "Pwodwi ak sèvis" },
  "Browse events": { fr: "Parcourir les événements", ht: "Gade evènman yo" },
  "My reservations": { fr: "Mes réservations", ht: "Rezèvasyon mwen" },
  "Payments & invoices": { fr: "Paiements et factures", ht: "Peman ak fakti" },
  "Platform overview": { fr: "Vue d'ensemble de la plateforme", ht: "Apèsi platfòm lan" },
  "Welcome back, Nadia.": { fr: "Bon retour, Nadia.", ht: "Byenveni ankò, Nadia." },
  "Welcome back, Lakou Atelier.": {
    fr: "Bon retour, Lakou Atelier.",
    ht: "Byenveni ankò, Lakou Atelier.",
  },
  "Create event": { fr: "Créer un événement", ht: "Kreye evènman" },
  "Complete profile": { fr: "Compléter le profil", ht: "Konplete pwofil" },
  "Save preferences": { fr: "Enregistrer les préférences", ht: "Sove preferans" },
  "Search workspace": { fr: "Rechercher dans l'espace", ht: "Chèche nan espas la" },
  "Registration open": { fr: "Inscriptions ouvertes", ht: "Enskripsyon ouvè" },
  "Early access": { fr: "Accès anticipé", ht: "Aksè bonè" },
  "Coming soon": { fr: "Bientôt disponible", ht: "Ap vini byento" },
  "2 days": { fr: "2 jours", ht: "2 jou" },
  "The experience": { fr: "L'expérience", ht: "Eksperyans lan" },
  "Two days to discover what Haitian business can become.": {
    fr: "Deux jours pour découvrir le potentiel des entreprises haïtiennes.",
    ht: "De jou pou dekouvri sa biznis ayisyen ka devni.",
  },
  "Event programme": { fr: "Programme de l'événement", ht: "Pwogram evènman an" },
  "Venue & location": { fr: "Lieu et localisation", ht: "Lokal ak adrès" },
  "Visitors expected": { fr: "Visiteurs attendus", ht: "Vizitè nou espere" },
  "Live sessions": { fr: "Sessions en direct", ht: "Sesyon an dirèk" },
  "Secure reservation · Flexible payment options": {
    fr: "Réservation sécurisée · Options de paiement flexibles",
    ht: "Rezèvasyon an sekirite · Opsyon peman fleksib",
  },
  "Building the room where opportunity happens.": {
    fr: "Créer l'espace où naissent les opportunités.",
    ht: "Kreye espas kote opòtinite fèt.",
  },
  "HBS is a national platform designed to make Haitian enterprise more visible, connected and competitive.":
    {
      fr: "HBS est une plateforme nationale conçue pour rendre les entreprises haïtiennes plus visibles, connectées et compétitives.",
      ht: "HBS se yon platfòm nasyonal ki fèt pou rann biznis ayisyen pi vizib, konekte ak konpetitif.",
    },
  "Building with conviction: the new generation of Haitian founders": {
    fr: "Bâtir avec conviction : la nouvelle génération de fondateurs haïtiens",
    ht: "Bati ak konviksyon: nouvo jenerasyon fondatè ayisyen yo",
  },
  "Ideas from the people building Haiti.": {
    fr: "Les idées de celles et ceux qui bâtissent Haïti.",
    ht: "Lide moun k ap bati Ayiti yo.",
  },
  "Founder journeys, practical insights and perspectives from across the HBS community.": {
    fr: "Parcours de fondateurs, conseils pratiques et perspectives de la communauté HBS.",
    ht: "Vwayaj fondatè, konsèy pratik ak pèspektiv kominote HBS la.",
  },
  "A conversation can start something meaningful.": {
    fr: "Une conversation peut faire naître quelque chose d'important.",
    ht: "Yon konvèsasyon ka kòmanse yon bagay enpòtan.",
  },
  "Questions about attending, exhibiting or partnering? Our team is ready to help.": {
    fr: "Des questions sur la visite, l'exposition ou un partenariat ? Notre équipe est à votre écoute.",
    ht: "Kesyon sou patisipasyon, ekspozisyon oswa patenarya? Ekip nou pare pou ede.",
  },
  "The HBS archive": { fr: "Les archives HBS", ht: "Achiv HBS" },
  "Moments that move business forward.": {
    fr: "Des moments qui font avancer les affaires.",
    ht: "Moman ki fè biznis avanse.",
  },
  "A visual record of the connections, products and people that make HBS.": {
    fr: "Une mémoire visuelle des connexions, produits et personnes qui font HBS.",
    ht: "Yon achiv vizyèl koneksyon, pwodwi ak moun ki fè HBS.",
  },
  "Our national ambition": { fr: "Notre ambition nationale", ht: "Anbisyon nasyonal nou" },
  "Visibility creates momentum. Connection creates growth.": {
    fr: "La visibilité crée l'élan. Les connexions créent la croissance.",
    ht: "Vizibilite kreye elan. Koneksyon kreye kwasans.",
  },
  "Latest perspectives": { fr: "Dernières perspectives", ht: "Dènye pèspektiv" },
  "Meet the people behind the progress.": {
    fr: "Rencontrez les personnes derrière le progrès.",
    ht: "Rankontre moun ki dèyè pwogrè a.",
  },
  "Contact HBS": { fr: "Contacter HBS", ht: "Kontakte HBS" },
  "I'm interested in": { fr: "Je suis intéressé par", ht: "Mwen enterese nan" },
  "Attending an event": { fr: "Participer à un événement", ht: "Patisipe nan yon evènman" },
  "Exhibiting my business": { fr: "Exposer mon entreprise", ht: "Ekspoze biznis mwen" },
  "Partnership opportunities": { fr: "Opportunités de partenariat", ht: "Opòtinite patenarya" },
  "Press & media": { fr: "Presse et médias", ht: "Laprès ak medya" },
  "Message received": { fr: "Message reçu", ht: "Mesaj resevwa" },
  "Thank you for reaching out.": {
    fr: "Merci de nous avoir contactés.",
    ht: "Mèsi paske ou kontakte nou.",
  },
  "Send another message": { fr: "Envoyer un autre message", ht: "Voye yon lòt mesaj" },
  "Welcome to HBS": { fr: "Bienvenue à HBS", ht: "Byenveni nan HBS" },
  "Your next opportunity starts here.": {
    fr: "Votre prochaine opportunité commence ici.",
    ht: "Pwochen opòtinite ou kòmanse isit la.",
  },
  "The business community, all in one place.": {
    fr: "Toute la communauté d'affaires au même endroit.",
    ht: "Tout kominote biznis la nan yon sèl kote.",
  },
  "Choose how you plan to participate.": {
    fr: "Choisissez comment vous souhaitez participer.",
    ht: "Chwazi kijan ou vle patisipe.",
  },
  "Sign in to manage your HBS experience.": {
    fr: "Connectez-vous pour gérer votre expérience HBS.",
    ht: "Konekte pou jere eksperyans HBS ou.",
  },
  "Discover events & manage tickets": {
    fr: "Découvrez des événements et gérez vos billets",
    ht: "Dekouvri evènman epi jere tikè",
  },
  "Showcase your company": { fr: "Présentez votre entreprise", ht: "Prezante konpayi ou" },
  "Active reservations": { fr: "Réservations actives", ht: "Rezèvasyon aktif" },
  "Pending applications": { fr: "Demandes en attente", ht: "Aplikasyon annatant" },
  "Events participated": { fr: "Événements participés", ht: "Evènman patisipe" },
  "Total paid": { fr: "Total payé", ht: "Total peye" },
  "Total revenue": { fr: "Revenu total", ht: "Revni total" },
  "Total exhibitors": { fr: "Total des exposants", ht: "Total ekspozan" },
  "Tickets sold": { fr: "Billets vendus", ht: "Tikè vann" },
  "Revenue over time": { fr: "Évolution des revenus", ht: "Revni atravè tan" },
  "This year": { fr: "Cette année", ht: "Ane sa a" },
  "Last year": { fr: "L'année dernière", ht: "Ane pase" },
  "UPCOMING TICKET": { fr: "PROCHAIN BILLET", ht: "PWOCHEN TIKÈ" },
  "View digital ticket": { fr: "Voir le billet numérique", ht: "Gade tikè dijital" },
  "Recommended for you": { fr: "Recommandé pour vous", ht: "Rekòmande pou ou" },
  "View account": { fr: "Voir le compte", ht: "Gade kont" },
  "This workspace section is active and ready for live data integration. Use the sidebar to continue exploring the prototype.":
    {
      fr: "Cette section est active et prête pour l'intégration de données. Utilisez la barre latérale pour continuer à explorer le prototype.",
      ht: "Seksyon sa a aktif epi li pare pou entegre done. Sèvi ak meni bò a pou kontinye eksplore pwototip la.",
    },
  Roadshow: { fr: "Tournée", ht: "Vwayaj" },
  "10-City Roadshow": { fr: "Tournée des 10 villes", ht: "Vwayaj 10 vil yo" },
  "Keynote speakers": { fr: "Conférenciers d'honneur", ht: "Oratè prensipal yo" },
  Speakers: { fr: "Conférenciers", ht: "Oratè yo" },
  Partners: { fr: "Partenaires", ht: "Patnè yo" },
  Sponsors: { fr: "Commanditaires", ht: "Sponnsò yo" },
  "Sponsor HBS": { fr: "Commanditer HBS", ht: "Sponnsò HBS" },
  Volunteer: { fr: "Bénévolat", ht: "Volontè" },
  "Volunteer at HBS": { fr: "Devenir bénévole à HBS", ht: "Vin yon volontè nan HBS" },
  Pitch: { fr: "Présentation de projet", ht: "Prezante pwojè w" },
  "Pitch your business": { fr: "Pitcher votre entreprise", ht: "Prezante biznis ou bay envestisè" },
  "VIP & Experiences": { fr: "VIP & Expériences", ht: "VIP ak Eksperyans" },
  Community: { fr: "Communauté & Jeunesse", ht: "Kominote ak Jenn" },
  "Community & Youth": { fr: "Communauté & Jeunesse", ht: "Kominote ak Jenn" },
  "My applications": { fr: "Mes candidatures", ht: "Kandidati mwen yo" },
  "B2B Meetings": { fr: "Rencontres B2B", ht: "Rankont B2B" },
  Volunteers: { fr: "Bénévoles", ht: "Volontè yo" },
  Projects: { fr: "Projets & Pitch", ht: "Pwojè ak Pitch" },
  "Audit logs": { fr: "Journaux d'audit", ht: "Jounal sekirite" },
  "Speaker Proposals & Keynote Candidates": { fr: "Propositions de conférenciers", ht: "Pwopozisyon oratè yo" },
  "Strategic Partnerships & Institutional Proposals": { fr: "Partenariats stratégiques", ht: "Patenarya estratejik" },
  "Corporate Sponsorships & Package Commitments": { fr: "Commandites d'entreprises", ht: "Sponnsò kòporasyon yo" },
  "Volunteer Applications & Field Staff": { fr: "Candidatures de bénévoles", ht: "Kandidati volontè yo" },
  "Pitch Your Business Dealflow & Project Submissions": { fr: "Soumissions de projets d'entrepreneurs", ht: "Pwojè antreprenè yo" },
  "System Audit Logs & Security Trail": { fr: "Journaux d'audit système & sécurité", ht: "Jounal odit ak sekirite sistèm nan" },
  "My Summit Applications & Submissions": { fr: "Mes candidatures au sommet", ht: "Kandidati mwen nan somè a" },
  "My VIP Passes & Exclusive Experiences": { fr: "Mes passes VIP & Expériences exclusives", ht: "Pas VIP ak Eksperyans eksklizif mwen" },
  "My B2B Matchmaking Meetings": { fr: "Mes rendez-vous d'affaires B2B", ht: "Randevou biznis B2B mwen yo" },
  Approve: { fr: "Approuver", ht: "Apwouve" },
  Reject: { fr: "Rejeter", ht: "Rejte" },
  Shortlist: { fr: "Présélectionner", ht: "Mete sou lis" },
  "Mark Paid": { fr: "Marquer comme payé", ht: "Mete kòm peye" },
  "View summit": { fr: "Voir le sommet", ht: "Gade somè a" },
  More: { fr: "Plus", ht: "Plis" },
  Visitors: { fr: "Visiteurs", ht: "Vizitè yo" },
  Tickets: { fr: "Billets", ht: "Tikè yo" },
  Payments: { fr: "Paiements", ht: "Pèman yo" },
  "Go to Dashboard": { fr: "Tableau de bord", ht: "Tablo bò" },
  Logout: { fr: "Déconnexion", ht: "Dekonekte" },
};

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: "fr", setLanguage: () => undefined });

export function useLanguage() {
  return useContext(LanguageContext);
}

const originals = new WeakMap<Text, string>();
const lowercaseCopy = new Map(
  Object.entries(copy).map(([key, value]) => [key.toLowerCase(), value]),
);

// Bidirectional canonical lookup map: maps English, French, and Kreyòl strings to the canonical English key
const canonicalMap = new Map<string, string>();
for (const [key, value] of Object.entries(copy)) {
  canonicalMap.set(key.toLowerCase().trim(), key);
  if (value.fr) canonicalMap.set(value.fr.toLowerCase().trim(), key);
  if (value.ht) canonicalMap.set(value.ht.toLowerCase().trim(), key);
}

export function translate(value: string, language: Language): string {
  if (!value) return value;
  const trimmed = value.trim();
  const canon = canonicalMap.get(trimmed.toLowerCase()) ?? trimmed;
  if (language === "en") return canon;
  const match = copy[canon] ?? lowercaseCopy.get(canon.toLowerCase());
  return match?.[language] ?? canon;
}

function translateTextNode(node: Text, language: Language) {
  if (node.parentElement?.closest("[data-no-translate]")) return;
  const current = node.nodeValue ?? "";
  const trimmed = current.trim();
  if (!trimmed) return;

  // Resolve canonical key through bidirectional map or stored canonical text
  let canon = canonicalMap.get(trimmed.toLowerCase());
  if (!canon) {
    const prev = originals.get(node);
    if (prev) {
      canon = canonicalMap.get(prev.toLowerCase()) ?? prev;
    }
  }

  if (canon) {
    originals.set(node, canon);
    const target = language === "en" ? canon : (copy[canon]?.[language] ?? canon);
    if (target && target !== trimmed) {
      node.nodeValue = current.replace(trimmed, target);
    }
  } else {
    // Record as potential canonical text
    originals.set(node, trimmed);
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
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[placeholder]")
    .forEach((input) => {
      if (input.closest("[data-no-translate]")) return;
      const original = input.dataset.originalPlaceholder ?? input.placeholder;
      input.dataset.originalPlaceholder = original;
      input.placeholder = translate(original, language);
    });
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
    // Instantly translate DOM synchronously so there is 0 lag and no refresh needed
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
