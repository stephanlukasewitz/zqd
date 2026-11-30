import { readContent } from "./load";

// Kontaktdaten – content/site.json. Die öffentliche Adresse kann per SITE_URL
// überschrieben werden, solange die endgültige Domain noch nicht feststeht.
const raw = readContent("site.json");
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  ...raw,
  url: process.env.SITE_URL || (vercel ? `https://${vercel}` : raw.url),
};

// Erst mit SITE_LIVE=1 dürfen Suchmaschinen die Website aufnehmen.
export const isLive = process.env.SITE_LIVE === "1";

export const pick = (v, lang) => (v && typeof v === "object" ? v[lang] ?? v.de : v) || "";
