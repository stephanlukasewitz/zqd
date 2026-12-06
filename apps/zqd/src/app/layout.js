import localFont from "next/font/local";
import { LEGAL, LegalText } from "@zqd/legal";
import LegalModal from "./LegalModal";
import "./globals.css";

const archivo = localFont({ src: "../assets/archivo-400.ttf", variable: "--font", display: "swap" });

export const metadata = {
  // öffentliche Adresse: SITE_URL, sonst die Produktions-Domain des Vercel-Projekts
  metadataBase: new URL(
    process.env.SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://zqd-gmbh.com"),
  ),
  title: "ZQD GmbH – Zooquariumdesign · Architekturgarage",
  description: "Die ZQD GmbH vereint Zooquariumdesign – Architektur für zoologische Einrichtungen – und die Architekturgarage.",
  // Erst indexieren, wenn die Seite unter der eigenen Domain live ist
  robots: process.env.SITE_LIVE === "1" ? undefined : { index: false, follow: true },
};

const LOGOS_SCRIPT = `try{var q=new URLSearchParams(location.search).get("logos");if(q==="0"||q==="false")document.documentElement.setAttribute("data-text","")}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="de" className={archivo.variable}>
      <body>
        {/* „?logos=0“ in der Adresse: Schriftzüge statt der Logos der Büros (vor dem ersten Zeichnen gesetzt) */}
        <script dangerouslySetInnerHTML={{ __html: LOGOS_SCRIPT }} />
        {children}
        {/* Impressum und Datenschutz (gemeinsamer Text aller Websites, packages/legal) */}
        <LegalModal docs={{ impressum: <LegalText md={LEGAL.impressum} />, datenschutz: <LegalText md={LEGAL.datenschutz} /> }} />
      </body>
    </html>
  );
}
