import { NextResponse } from "next/server";
import { defaultLocale, locales } from "@/i18n/config";

// Erster Besuch der Startseite „/“: Spricht der Browser Englisch oder Türkisch (und nicht
// vorrangig Deutsch), geht es weiter auf /en bzw. /tr. Hat jemand im Menü selbst eine Sprache
// gewählt (Cookie „lang“), gilt diese. Unterseiten und Suchmaschinen werden nie umgeleitet.
const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|lighthouse/i;

function preferred(header = "") {
  const list = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return {
        lang: tag.split("-")[0],
        q: q ? Number(q.trim().slice(2)) || 0 : 1,
      };
    })
    .filter((x) => x.lang && x.q > 0)
    .sort((a, b) => b.q - a.q);
  return list.find((x) => locales.includes(x.lang))?.lang;
}

export function proxy(request) {
  // nur beim frischen Aufruf, nicht bei Navigation innerhalb der Seite (Klick aufs Logo)
  const dest = request.headers.get("sec-fetch-dest");
  if ((dest && dest !== "document") || request.headers.has("next-url") || request.headers.has("rsc")) return;
  if (BOT.test(request.headers.get("user-agent") || "")) return;
  const chosen = request.cookies.get("lang")?.value;
  const lang = locales.includes(chosen)
    ? chosen
    : preferred(request.headers.get("accept-language") || "");
  if (!lang || lang === defaultLocale) return;
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}`;
  const res = NextResponse.redirect(url, 307);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Vary", "Accept-Language, Cookie");
  return res;
}

export const config = { matcher: ["/"] };
