import Link from "next/link";
import { SITES } from "@/lib/sites";
import { logout } from "../actions";

const SECTION_NAMES = { projekte: "Projekte", startseite: "Startseite", bilder: "Bilder der Spirale", team: "Team", texte: "Texte", kontakt: "Kontakt" };

export default function Home() {
  return (
    <main className="content" style={{ margin: "0 auto" }}>
      <div className="head">
        <h1>
          Websites<span className="dot">.</span>
        </h1>
        <form action={logout}>
          <button className="btn ghost sm">Abmelden</button>
        </form>
      </div>
      <div className="row">
        {SITES.map((s) =>
          s.ready ? (
            <Link key={s.id} href={`/${s.id}`} className="card" style={{ textDecoration: "none" }}>
              <h2>{s.name}</h2>
              <p className="muted small" style={{ margin: "6px 0 0" }}>
                {s.sections.map((k) => SECTION_NAMES[k]).join(", ")}
              </p>
            </Link>
          ) : (
            <div key={s.id} className="card" style={{ opacity: 0.5 }}>
              <h2>{s.name}</h2>
              <p className="muted small" style={{ margin: "6px 0 0" }}>
                Folgt
              </p>
            </div>
          ),
        )}
      </div>

      {/* gemeinsame Rechtstexte: gelten für alle Websites, Speichern geht sofort live */}
      <div className="head" style={{ marginTop: 48 }}>
        <h2>Für alle Websites</h2>
      </div>
      <div className="row">
        {[
          ["impressum", "Impressum"],
          ["datenschutz", "Datenschutzerklärung"],
        ].map(([k, t]) => (
          <Link key={k} href={`/rechtliches/${k}`} className="card" style={{ textDecoration: "none" }}>
            <h2>{t}</h2>
            <p className="muted small" style={{ margin: "6px 0 0" }}>
              Gilt für Zooquariumdesign, Architekturgarage und ZQD GmbH · geht sofort live
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
