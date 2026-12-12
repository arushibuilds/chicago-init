import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is per-user (session cookie), so Cache Components stays off for the prototype.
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
