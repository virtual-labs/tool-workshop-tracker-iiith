import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces .next/standalone — a self-contained Node server that runs the
  // same on Vercel previews and in an AWS ECS container (ADR 0011).
  output: "standalone",
  // cacheComponents / partialPrefetching are off: every page here depends on
  // who is signed in, so plain request-time rendering is simpler and correct.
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
