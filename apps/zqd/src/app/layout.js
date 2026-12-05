import localFont from "next/font/local";
import "./globals.css";

const archivo = localFont({ src: "../assets/archivo-400.ttf", variable: "--font", display: "swap" });

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://zqd-gmbh.com"),
  title: "ZQD GmbH – Zooquariumdesign · Architekturgarage",
  description: "Die ZQD GmbH vereint Zooquariumdesign – Architektur für zoologische Einrichtungen – und die Architekturgarage.",
  // Erst indexieren, wenn die Seite unter der eigenen Domain live ist
  robots: process.env.SITE_LIVE === "1" ? undefined : { index: false, follow: true },
};

const LOGOS_SCRIPT = `try{var q=new URLSearchParams(location.search).get("logos");if(q!==null&&q!=="0"&&q!=="false")document.documentElement.setAttribute("data-logos","")}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="de" className={archivo.variable}>
      <body>
        {/* „?logos“ in der Adresse: Logos der Büros statt der Schriftzüge (vor dem ersten Zeichnen gesetzt) */}
        <script dangerouslySetInnerHTML={{ __html: LOGOS_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
