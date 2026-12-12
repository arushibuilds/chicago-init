import type { NextConfig } from "next";

// Same Tailwind-through-Turbopack setup as the owner Portal.
const nextConfig: NextConfig = {
  turbopack: {
    // This app lives in a subfolder of a repo that has its own lockfile.
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
