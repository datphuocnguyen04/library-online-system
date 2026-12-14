import type { NextConfig } from "next";
import { COVER_URL_HOSTS } from "./lib/coverImage";

// Security headers for every response (Amplify Gen 3 has no headers setting,
// so they are set here).
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Minimal CSP: blocks framing, plugins and <base>/form hijacking without
  // breaking Next.js inline scripts or remote/base64 images.
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  images: {
    // Same list the server checks pasted cover links against (lib/coverImage.ts).
    remotePatterns: COVER_URL_HOSTS.map((hostname) => ({ protocol: 'https' as const, hostname })),
  },
};

export default nextConfig;