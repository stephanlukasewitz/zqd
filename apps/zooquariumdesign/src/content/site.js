import { readContent } from "./load";

// Kontaktdaten – content/site.json. Die öffentliche Adresse (Canonical, Sitemap, Teilen) kommt aus
// SITE_URL, sonst aus der Produktions-Domain des Vercel-Projekts (sobald eine eigene Domain
// verbunden ist, ist das automatisch diese), sonst aus site.json.
const raw = readContent("site.json");
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

// Erst mit SITE_LIVE=1 dürfen Suchmaschinen die Website aufnehmen.
export const isLive = process.env.SITE_LIVE === "1";

export const site = {
  ...raw,
  url: process.env.SITE_URL || (vercel ? `https://${vercel}` : raw.url),
};
