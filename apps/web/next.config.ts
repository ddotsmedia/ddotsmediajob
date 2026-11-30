import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Atomic deploys build into a staging dir (NEXT_BUILD_DIR=.next-staging) then swap it in,
  // so the live .next is never half-written during a build. Defaults to .next everywhere else.
  distDir: process.env.NEXT_BUILD_DIR || '.next',
  // Transpile workspace packages (they ship raw TS).
  transpilePackages: ['@ddots/api', '@ddots/auth', '@ddots/db', '@ddots/shared', '@ddots/email'],
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30, // optimised remote images (logos, covers) cached 30 days
    remotePatterns: [
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: 'files.ddotsmediajobs.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://accounts.google.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https: wss:",
      "frame-src 'self' https://accounts.google.com",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      'upgrade-insecure-requests',
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          // X-Content-Type-Options, X-Frame-Options and Referrer-Policy come from nginx; sending them
          // here too doubled them. frame-ancestors 'none' above already blocks framing.
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), payment=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        ],
      },
      {
        // HTML/document responses must always revalidate so a deploy's new HTML
        // (referencing new hashed assets) is never served stale from a browser cache.
        // Excludes static images/icons, which get their own cache rule below.
        source: '/((?!_next/static|_next/image|favicon|.*\\.(?:ico|png|jpg|jpeg|webp|avif|svg|gif)).*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        // Static images in /public (logos, icons) — not hashed, so cache 30 days rather than forever.
        source: '/:all*(png|jpg|jpeg|webp|avif|svg|gif|ico)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }],
      },
      {
        // Hashed build assets are immutable — cache hard so browsers fetch the
        // correct JS for each deployment (avoids stale "Failed to find Server Action").
        source: '/_next/static/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
