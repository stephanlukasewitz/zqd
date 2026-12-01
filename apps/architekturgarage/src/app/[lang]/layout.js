import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TransitionProvider from "@/components/TransitionProvider";
import { LangProvider } from "@/i18n/LangProvider";
import { isLocale, localize, locales, ogLocales } from "@/i18n/config";
import { dictFor } from "@/i18n/dict";
import { getLang } from "@/i18n/server";
import { isLive, site } from "@/content/site";
import "../globals.css";

// Einstiegsanimation nur auf der Startseite, nur beim ersten Besuch und nicht bei
// „Bewegung reduzieren“. Läuft vor dem ersten Zeichnen, daher als Inline-Skript im <head>.
const INTRO_SCRIPT = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.setAttribute("data-enter","");setTimeout(function(){document.documentElement.removeAttribute("data-enter")},2600)}}catch(e){}try{var p=location.pathname.replace(/\\/$/,"");if((p===""||p==="/en")&&!localStorage.getItem("ag:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var h=document.documentElement;h.setAttribute("data-intro","");localStorage.setItem("ag:intro","1");setTimeout(function(){h.removeAttribute("data-intro")},3200)}}catch(e){}`;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata() {
  const lang = await getLang();
  const d = dictFor(lang);
  return {
    metadataBase: new URL(site.url),
    title: { default: d.meta.title, template: "%s – Architekturgarage" },
    description: d.meta.description,
    openGraph: { type: "website", locale: ogLocales[lang], siteName: "Architekturgarage" },
    robots: isLive ? undefined : { index: false, follow: false },
  };
}

export const viewport = {
  themeColor: "#ffffff",
};

function orgData(lang, d) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${site.url}/#organization`,
    name: "Architekturgarage",
    legalName: site.legalName,
    description: d.meta.description,
    url: new URL(localize("/", lang), site.url).toString(),
    logo: new URL("/brand/architekturgarage.svg", site.url).toString(),
    email: site.email,
    telephone: site.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.street,
      postalCode: site.zip,
      addressLocality: site.city,
      addressCountry: "DE",
    },
    geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
    knowsAbout: ["Architecture", "General planning", "Residential buildings", "Swimming pools", "Conversions"],
    inLanguage: lang,
  };
}

export default async function RootLayout({ children }) {
  const lang = await getLang();
  if (!isLocale(lang)) notFound();
  const d = dictFor(lang);
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body>
        <LangProvider lang={lang} ui={d.ui}>
          <a href="#inhalt" className="skip-link">
            {d.ui.skip}
          </a>
          <TransitionProvider>
            <Header nav={d.nav} />
            {/* die Seite liegt wie ein Blatt über der Leiste */}
            <div className="sheet">
              <main id="inhalt">{children}</main>
            </div>
            {/* Bottom Bar: liegt fest unter der Seite (F00–F04) */}
            <Footer />
          </TransitionProvider>
        </LangProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgData(lang, d)).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
