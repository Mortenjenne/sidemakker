import type { NextConfig } from "next";

// Next.js puts small scripts in the page itself, and needs "eval" while developing.
const scripts = `'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`;

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src ${scripts}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const headers = [
  // The app doesn't name the school, and no page of it belongs in a search engine.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  // Browsers only follow this over HTTPS, so it changes nothing on your own computer.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // A class code can be part of an address, so never pass the address on to other sites.
  // "no-referrer" would also hide where a form comes from, and Next.js then refuses it.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

// The plan is finished HTML. Even if a script got into it, the browser would refuse to run it.
const nothingButHtml = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  // Everything the app needs in one folder, which goes into the container as it is.
  output: "standalone",
  poweredByHeader: false,
  // Packing every answer took a large part of the app's time. The web server in front does it
  // faster: see docs/SERVER.md.
  compress: false,
  // The rules for agents are in CLAUDE.md, so Next.js must not write any of its own.
  agentRules: false,
  // We have no pictures to shrink, and this part of Next.js would write class codes in the log.
  images: { unoptimized: true },
  experimental: {
    agentUpgrade: false,
    // Next.js keeps a copy of everything that is sent to the teacher's addresses, before any check of
    // ours. With its own limit of 10 MB, anyone could fill the memory. A full plan is far below this.
    proxyClientMaxBodySize: 20_000,
  },
  headers: async () => [
    { source: "/:path*", headers },
    {
      source: "/plan/:code",
      headers: [{ key: "Content-Security-Policy", value: nothingButHtml }],
    },
  ],
};

export default config;
