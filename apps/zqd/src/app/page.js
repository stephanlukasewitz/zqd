import Helix from "./Helix";
import items from "./helix.json";
import { CONTACT, LINKS } from "./site";

// Eine Seite, ein Bildschirm: Logo, die beiden Büros links und rechts, dazwischen die Bilderspirale.
export default function Home() {
  return (
    <div className="page">
      <Helix items={items} />

      <header className="top">
        <h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/zqd-mark.svg" alt="ZQD GmbH" width="352" height="360" />
        </h1>
      </header>

      <main className="brands" aria-label="Unsere Büros">
        <a className="brand zoo" href={LINKS.zooquariumdesign}>
          <span className="name">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/zooquariumdesign.svg" alt="Zooquariumdesign" width="1408" height="114" />
            <span className="arrow" aria-hidden="true">↗</span>
          </span>
          <span className="sub">Architektur für Zoos und Aquarien</span>
        </a>
        <a className="brand ag" href={LINKS.architekturgarage}>
          <span className="name">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/architekturgarage.svg" alt="Architekturgarage" width="1886" height="177" />
            <span className="arrow" aria-hidden="true">↗</span>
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
