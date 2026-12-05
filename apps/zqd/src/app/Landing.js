import { CONTACT, LINKS } from "./site";
import ArrowUpRight from "./ArrowUpRight";

// Rahmen der Startseite: ein Bildschirm mit Logo, den beiden Büros links und rechts und der
// Fußzeile. Dazwischen liegt die Bühne (Bilderspirale).
// Die Büros stehen als Schriftzug da; mit „?logos“ in der Adresse erscheinen stattdessen ihre Logos
// (siehe layout.js und globals.css).
export default function Landing({ children }) {
  return (
    <div className="page">
      {children}

      <header className="top">
        <h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zqd-mark.svg" alt="ZQD GmbH" width="352" height="360" />
        </h1>
      </header>

      <main className="brands" aria-label="Unsere Büros">
        <a className="brand zoo" href={LINKS.zooquariumdesign}>
          <span className="name">
            <span className="word">Zooquariumdesign</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="mark" src="/brands/zooquariumdesign.svg" alt="Zooquariumdesign" width="1408" height="114" />
            <ArrowUpRight className="arrow" size="0.9em" />
          </span>
          <span className="sub">Architektur für Zoos und Aquarien</span>
        </a>
        <a className="brand ag" href={LINKS.architekturgarage}>
          <span className="name">
            <span className="word">Architekturgarage</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="mark" src="/brands/architekturgarage.svg" alt="Architekturgarage" width="1886" height="177" />
            <ArrowUpRight className="arrow" size="0.9em" />
          </span>
          <span className="sub">Architektur und Generalplanung</span>
        </a>
      </main>

      <footer className="foot">
        <span>
          {CONTACT.legal} · {CONTACT.street}, {CONTACT.city}
        </span>
        <nav aria-label="Rechtliches">
          <a href={`${LINKS.zooquariumdesign}/impressum`}>Impressum</a>
          <a href={`${LINKS.zooquariumdesign}/datenschutz`}>Datenschutz</a>
        </nav>
      </footer>
    </div>
  );
}
