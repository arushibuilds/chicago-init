import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is per-user (session cookie), so Cache Components stays off for the prototype.
  env: {
    // Inlined at build time. Netlify sets NETLIFY=true during its builds, so deployed sites use Netlify Blobs.
    CHI_STORE: process.env.CHI_STORE ?? (process.env.NETLIFY ? "blobs" : "file"),
  },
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
