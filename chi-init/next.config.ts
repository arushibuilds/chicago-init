import type { NextConfig } from "next";

// GitHub Pages build: NEXT_PUBLIC_STATIC=1 makes a static export.
// BASE_PATH is the repo or PR preview subpath, for example /chicago-init/pr-preview/pr-5.
const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";

const nextConfig: NextConfig = {
  ...(isStatic && {
    output: "export" as const,
    basePath: process.env.BASE_PATH || undefined,
    images: { unoptimized: true },
    trailingSlash: true,
  }),
  // Cache Components can't be used with static export.
  cacheComponents: !isStatic,
  partialPrefetching: !isStatic,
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
