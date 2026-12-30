import type { NextConfig } from "next";

const headers = [
  // The app doesn't name the school, and no page of it belongs in a search engine.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // A class code can be part of an address, so never pass the address on to other sites.
  // "no-referrer" would also hide where a form comes from, and Next.js then refuses it.
  { key: "Referrer-Policy", value: "same-origin" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  },
];

const config: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers }],
};

export default config;
