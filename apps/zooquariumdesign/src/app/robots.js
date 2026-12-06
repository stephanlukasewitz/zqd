import { isLive, site } from "@/content/site";

// Freigegeben (SITE_LIVE=1): alle Suchmaschinen und KI-Crawler dürfen die Website lesen.
// Vorerst gesperrt: Crawler dürfen die Seiten zwar abrufen, sehen dort aber „noindex“ und nehmen
// sie nicht auf (bzw. entfernen bereits aufgenommene). Ein Verbot hier würde genau das verhindern.
export default function robots() {
  if (!isLive) return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: new URL("/sitemap.xml", site.url).toString(),
    host: site.url,
  };
}
