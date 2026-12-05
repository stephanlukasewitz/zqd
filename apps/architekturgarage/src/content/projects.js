import { readContent } from "./load";
import { dictFor } from "@/i18n/dict";

// Projekte – content/projects/<slug>.json, Reihenfolge in content/projects/index.json.
// Je Sprache ein Block (de/en) mit Titel, Ort, Kategorie, Eckdaten, Aufgabe und Ansatz;
// images[0] ist das Titelbild. types, services und region bleiben intern deutsch
// (Filter), für die Anzeige gibt es die Übersetzungen aus content/texts.
const load = () => readContent("projects/index.json").map((slug) => readContent(`projects/${slug}.json`));
const raw = load();
const cache = {};
const dev = process.env.NODE_ENV === "development";

const TYPE_ORDER = ["Wohnen", "Gewerbe", "Umbau & Ausbau", "Öffentliche Bauten", "Schwimmbäder"];
const SERVICE_ORDER = ["Beratung", "Konzeption", "Architektur", "Generalplanung", "Projektleitung"];

function localizeProject(p, lang) {
  const d = dictFor(lang);
  // leere Übersetzungen (auch leere Listen) fallen auf Deutsch zurück
  const filled = (v) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
  const t = { ...p.de, ...Object.fromEntries(Object.entries(p[lang] || {}).filter(([, v]) => filled(v))) };
  const images = (p.images || []).map((im, i) => ({
    src: im.src,
    width: im.width,
    height: im.height,
    kind: im.kind,
    caption: im.caption?.[lang] || im.caption?.de || "",
    alt: [t.title, im.caption?.[lang] || `${d.ui.image} ${i + 1}`].join(" – "),
  }));
  return {
    slug: p.slug,
    types: p.types || [],
    services: p.services || [],
    region: p.region,
    year: p.year ?? null,
    title: t.title,
    city: t.city,
    category: t.category,
    facts: t.facts || [],
    task: t.task || [],
    approach: t.approach || [],
    regionLabel: d.values.regions[p.region] || p.region,
    typeLabels: (p.types || []).map((x) => d.values.types[x] || x),
    images,
  };
}

export function getProjects(lang = "de") {
  // im Dev-Modus frisch, damit geänderte Projektdateien ohne Neustart greifen
  if (dev) return load().map((p) => localizeProject(p, lang));
  if (!cache[lang]) cache[lang] = raw.map((p) => localizeProject(p, lang));
  return cache[lang];
}

export function getProject(slug, lang = "de") {
  return getProjects(lang).find((p) => p.slug === slug);
}

export const projectSlugs = raw.map((p) => p.slug);

// Filterwerte nur anbieten, wenn es dafür echte Projekte gibt (P02). Optionen als [Wert, Anzeige].
export function filterOptions(lang = "de") {
  const d = dictFor(lang);
  const list = getProjects(lang);
  const types = TYPE_ORDER.filter((t) => list.some((p) => p.types.includes(t))).map((t) => [t, d.values.types[t] || t]);
  const services = SERVICE_ORDER.filter((s) => list.some((p) => p.services.includes(s))).map((s) => [
    s,
    d.values.services[s] || s,
  ]);
  const regions = [...new Set(list.map((p) => p.region).filter(Boolean))]
    .map((r) => [r, d.values.regions[r] || r])
    .sort((a, b) => a[1].localeCompare(b[1], lang));
  return { types, services, regions };
}
