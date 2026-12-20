import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hides the Next.js "N" badge, which sits over the footer's logo. Only `next dev`
  // shows it. Errors still appear.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Lets voice typing use several processor cores, which makes it much faster.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
