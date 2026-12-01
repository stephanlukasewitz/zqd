import { isLive, site } from "@/content/site";

// Bis die Domain feststeht, bleibt die Website für Suchmaschinen gesperrt (SITE_LIVE=1 schaltet frei).
export default function robots() {
  if (!isLive) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: new URL("/sitemap.xml", site.url).toString(),
    host: site.url,
  };
}
