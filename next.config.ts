import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Le site est encore servi en HTTP sur le VPS : HSTS et upgrade-insecure-requests
// ne sont activés que si ACTIVER_HSTS=true (à définir une fois le HTTPS en place).
const httpsActif = process.env.ACTIVER_HSTS === "true";

// CSP sans nonce (voir node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md).
// 'unsafe-inline' reste nécessaire pour les scripts d'hydratation de Next et les styles inline.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(httpsActif ? ["upgrade-insecure-requests"] : []),
].join("; ");

const enTetesSecurite = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  ...(httpsActif
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.0.73"],
  async headers() {
    return [
      { source: "/(.*)", headers: enTetesSecurite },
      // Écran d'accueil des événements : la caméra du téléphone sert à lire les codes QR des billets.
      // (La dernière règle l'emporte pour un même en-tête.)
      {
        source: "/membres/administration/inscriptions/:id/accueil",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
