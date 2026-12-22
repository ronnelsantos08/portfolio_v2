import type { NextConfig } from "next";

// One directive per line so it is easy to read and edit.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://va.vercel-scripts.com blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // blob: = three.js textures; https: = Bunny/Drive thumbnails
  "img-src 'self' data: blob: https:",
  // native <video> from a CDN or blob
  "media-src 'self' blob: https:",
  "font-src 'self' https://fonts.gstatic.com",
  // blob: + data: = GLTFLoader fetches embedded textures through blob URLs
  "connect-src 'self' blob: data: https://api.web3forms.com https://www.google-analytics.com https://cdn.jsdelivr.net https://unpkg.com https://vitals.vercel-insights.com",
  // Draco / KTX2 decoders run in workers created from blob URLs
  "worker-src 'self' blob:",
  // Without frame-src, default-src 'self' blocks every video iframe.
  // Remove drive.google.com once nothing on the site embeds Drive any more.
  "frame-src https://player.mediadelivery.net https://iframe.mediadelivery.net https://drive.google.com",
  "form-action 'self' https://api.web3forms.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: true, // enable source maps in production

  async headers() {
    return [
      {
        source: "/(.*)", // apply to all routes
        headers: [
          // Content Security Policy
          { key: "Content-Security-Policy", value: csp },

          // HSTS – enforce HTTPS
          {
            key: "Strict-Transport-Security",
            value: "max-age=86400; includeSubDomains; preload",
          },

          // Cross-Origin-Opener-Policy
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },

          // NOTE: Cross-Origin-Embedder-Policy (require-corp) was removed on purpose.
          // It blocks every cross-origin image, video and iframe that doesn't send
          // a CORP header (Bunny player, thumbnails, Drive), and it is only needed
          // for SharedArrayBuffer / cross-origin isolation, which this site doesn't use.

          // Clickjacking protection
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
