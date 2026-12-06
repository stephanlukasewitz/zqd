/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // gemeinsame Rechtstexte (packages/legal)
  transpilePackages: ["@zqd/legal"],
};
export default nextConfig;
