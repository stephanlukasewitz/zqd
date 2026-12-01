import fs from "node:fs";
import path from "node:path";

// Inhalte liegen als JSON in content/ (später über das Admin-Dashboard bearbeitbar).
// Nur auf dem Server lesbar; Client-Komponenten bekommen Inhalte als Props.
const ROOT = path.join(process.cwd(), "content");
const cache = new Map();
// Im Dev-Modus bei jedem Aufruf frisch lesen, damit geänderte JSON-Dateien ohne Neustart greifen.
const dev = process.env.NODE_ENV === "development";

export function readContent(rel) {
  if (dev || !cache.has(rel)) cache.set(rel, JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")));
  return cache.get(rel);
}
