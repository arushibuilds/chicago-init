import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chi-init: third spaces in Chicago",
    short_name: "Chi-init",
    description: "Find somewhere to be in Chicago: cafés, bookstores, game rooms and neighborhood spots with live seats.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#14121f",
    theme_color: "#14121f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
