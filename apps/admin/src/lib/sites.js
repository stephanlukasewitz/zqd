import { notFound } from "next/navigation";

// Websites, die das Dashboard verwaltet. Weitere Seiten kommen hier dazu.
// kind: Aufbau der Inhaltsdateien (die Seiten haben unterschiedliche Felder)
// draft: eigener Entwurfs-Branch je Website – Veröffentlichen betrifft nur diese Seite
// sections: Bereiche im Menü
export const SITES = [
  {
    id: "zooquariumdesign",
    kind: "zooquariumdesign",
    name: "Zooquariumdesign",
    dir: "apps/zooquariumdesign",
    draft: process.env.GITHUB_DRAFT || "entwurf",
    // Name des Vercel-Projekts (für den Link zur Vorschau)
    vercelProject: process.env.VERCEL_PROJECT_ZOOQUARIUMDESIGN || "zqd",
    liveUrl: process.env.LIVE_URL_ZOOQUARIUMDESIGN || "https://zqd-taupe.vercel.app",
    sections: ["projekte", "startseite", "team", "texte", "kontakt"],
    ready: true,
  },
  {
    id: "architekturgarage",
    kind: "architekturgarage",
    name: "Architekturgarage",
    dir: "apps/architekturgarage",
    draft: process.env.GITHUB_DRAFT_ARCHITEKTURGARAGE || "entwurf-architekturgarage",
    vercelProject: process.env.VERCEL_PROJECT_ARCHITEKTURGARAGE || "architekturgarage",
    liveUrl: process.env.LIVE_URL_ARCHITEKTURGARAGE || "https://architekturgarage.vercel.app",
    sections: ["projekte", "team", "texte", "kontakt"],
    ready: true,
  },
  {
    id: "zqd",
    kind: "zqd",
    name: "ZQD GmbH",
    dir: "apps/zqd",
    draft: process.env.GITHUB_DRAFT_ZQD || "entwurf-zqd",
    vercelProject: process.env.VERCEL_PROJECT_ZQD || "zqd-gmbh",
    liveUrl: process.env.LIVE_URL_ZQD || "https://zqd-ib5q.vercel.app",
    sections: ["bilder", "kontakt"],
    ready: true,
  },
];

export function getSite(id) {
  const s = SITES.find((x) => x.id === id && x.ready);
  return s || null;
}

// Für Seiten: unbekannte Website → „nicht gefunden“
export async function requireSite(id) {
  const s = getSite(id);
  if (!s) notFound();
  return s;
}
