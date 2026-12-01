import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "404 – Architekturgarage",
  robots: { index: false },
};

// Adressen ohne passende Route. Die Sprache ist hier unbekannt – daher Deutsch, Englisch und Türkisch.
export default function GlobalNotFound() {
  return (
    <html lang="de">
      <body>
        <main style={{ padding: "12vw var(--margin)", maxWidth: "68ch" }}>
          <Link
            href="/"
            aria-label="Architekturgarage – zur Startseite"
            style={{ display: "block", width: 220, marginBottom: "12vh" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/architekturgarage.svg"
              alt="Architekturgarage"
              width="220"
              height="21"
            />
          </Link>
          <h1 style={{ fontSize: "var(--fs-h2)" }}>
            Diese Seite gibt es nicht.
          </h1>
          <p lang="en" style={{ marginTop: 16, color: "var(--mute)" }}>
            This page does not exist.
          </p>
          <p lang="tr" style={{ color: "var(--mute)" }}>
            Bu sayfa mevcut değil.
          </p>
          <p style={{ marginTop: 40, display: "flex", gap: 28 }}>
            <Link href="/" className="tlink">
              Zur Startseite <span className="arrow">→</span>
            </Link>
            <Link href="/en" className="tlink" lang="en">
              Home <span className="arrow">→</span>
            </Link>
            <Link href="/tr" className="tlink" lang="tr">
              Ana sayfa <span className="arrow">→</span>
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
