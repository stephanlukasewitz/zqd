import { SEGMENTS, defaultLocale, locales } from "./src/i18n/config.js";

// Öffentliche Adressen → interne Routen unter app/[lang]/ (gleiches Muster wie Zooquariumdesign).
//   /projekte          → /de/projekte   (Deutsch ohne Präfix)
//   /en/projects/xyz   → /en/projekte/xyz
const localized = Object.entries(SEGMENTS).flatMap(([lang, map]) =>
  Object.entries(map)
    .filter(([intern, pub]) => intern !== pub)
    .flatMap(([intern, pub]) => [
      { source: `/${lang}/${pub}`, destination: `/${lang}/${intern}` },
      { source: `/${lang}/${pub}/:rest*`, destination: `/${lang}/${intern}/:rest*` },
    ]),
);

// Interne Pfadnamen in anderen Sprachen auf die öffentlichen umleiten (keine doppelten Adressen).
const canonical = Object.entries(SEGMENTS).flatMap(([lang, map]) =>
  Object.entries(map)
    .filter(([intern, pub]) => intern !== pub)
    .flatMap(([intern, pub]) => [
      { source: `/${lang}/${intern}`, destination: `/${lang}/${pub}`, permanent: true },
      { source: `/${lang}/${intern}/:rest*`, destination: `/${lang}/${pub}/:rest*`, permanent: true },
    ]),
);

const prefixes = locales.map((l) => `${l}(?:/|$)`).join("|");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // gemeinsame Rechtstexte (packages/legal)
  transpilePackages: ["@zqd/legal"],
  cacheComponents: true,
  reactCompiler: true,
  experimental: {
    // 404 für Adressen, die zu keiner Route passen (Wurzel-Layout liegt unter [lang])
    globalNotFound: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [70, 80],
    deviceSizes: [640, 828, 1080, 1440, 1920, 2400],
    imageSizes: [96, 160, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 365,
  },
  async redirects() {
    return [
      // Deutsch hat kein Präfix
      { source: `/${defaultLocale}`, destination: "/", permanent: true },
      { source: `/${defaultLocale}/:path*`, destination: "/:path*", permanent: true },
      ...canonical,
    ];
  },
  async rewrites() {
    return {
      beforeFiles: localized,
      afterFiles: [
        // Alles ohne Sprachpräfix ist Deutsch
        { source: "/", destination: `/${defaultLocale}` },
        {
          source: `/:path((?!${prefixes}|api/|_next/|brand/|media/|icon\\.svg|apple-icon\\.png|sitemap\\.xml|robots\\.txt).*)`,
          destination: `/${defaultLocale}/:path`,
        },
      ],
    };
  },
};

export default nextConfig;
