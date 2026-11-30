import { defaultLocale, localize, locales, ogLocales } from "./config";
import { dictFor } from "./dict";

// Metadaten einer Seite: Canonical, Sprachverweise (hreflang) und Open Graph.
// path ist der interne (deutsche) Pfad, z. B. "/projekte/aquafun-soest".
export function pageMeta(lang, path, { title, description, image } = {}) {
  const d = dictFor(lang);
  const languages = Object.fromEntries(locales.map((l) => [l, localize(path, l)]));
  languages["x-default"] = localize(path, defaultLocale);
  return {
    ...(title ? { title } : {}),
    description: description || d.meta.description,
    alternates: { canonical: localize(path, lang), languages },
    openGraph: {
      type: "website",
      url: localize(path, lang),
      title: title ? `${title} – Architekturgarage` : d.meta.title,
      description: description || d.meta.description,
      siteName: "Architekturgarage",
      locale: ogLocales[lang],
      ...(image ? { images: [image] } : {}),
    },
  };
}
