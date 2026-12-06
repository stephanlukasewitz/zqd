import Link from "next/link";
import { requireSite } from "@/lib/sites";
import { getProjects, readJSON } from "@/lib/content";

export default async function Overview({ params }) {
  const site = await requireSite((await params).site);
  const [projects, team] = await Promise.all([getProjects(site), readJSON(site, "team.json", { people: [], partners: [] })]);
  const ag = site.kind === "architekturgarage";
  const translated = (x) => (ag ? x?.title && x?.task?.length : x?.text?.length);
  const untranslated = projects.filter((p) => !translated(p.en) || !translated(p.tr)).length;
  const all = [
    ["/projekte", "Projekte", `${projects.length} Projekte${untranslated ? ` · ${untranslated} ohne vollständige Übersetzung` : ""}`],
    ["/startseite", "Startseite", "Startbild, Bildauswahl, Projektwolke"],
    ["/bilder", "Bilder der Spirale", "Projektbilder der Bilderspirale auf der Startseite"],
    ["/team", "Team & Partner", `${team.people.length} Personen · ${team.partners.length} Partner`],
    ["/texte", "Texte", "Alle Texte der Seite in Deutsch, Englisch und Türkisch"],
    ["/kontakt", "Kontaktdaten", site.kind === "zqd" ? "Adresse in der Fußzeile, Links zu den beiden Büros" : "Adresse, Telefon, E-Mail, Karte"],
  ];
  const cards = all.filter(([p]) => site.sections.includes(p.slice(1)));
  return (
    <>
      <div className="head">
        <h1>
          Übersicht<span className="dot">.</span>
        </h1>
      </div>
      <div className="row">
        {cards.map(([p, t, d]) => (
          <Link key={p} href={`/${site.id}${p}`} className="card" style={{ textDecoration: "none" }}>
            <h2>{t}</h2>
            <p className="muted small" style={{ margin: "6px 0 0" }}>
              {d}
            </p>
          </Link>
        ))}
      </div>
      <div className="section card" style={{ background: "var(--soft)", border: 0 }}>
        <h3 style={{ marginBottom: 8 }}>So funktioniert es</h3>
        <ol className="muted" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Speichere deine Änderungen – sie landen zuerst in einem Entwurf, die Live-Seite bleibt unverändert.</li>
          <li>Nach etwa 2 Minuten ist oben die Vorschau bereit. Dort kannst du dir alles in Ruhe ansehen.</li>
          <li>Mit „Veröffentlichen“ geht dein Entwurf live. „Verwerfen“ löscht alle Änderungen seit der letzten Veröffentlichung.</li>
        </ol>
      </div>
    </>
  );
}
