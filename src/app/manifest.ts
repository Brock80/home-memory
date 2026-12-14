import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Home Memory",
    short_name: "Home Memory",
    description: "How your house works, in your pocket.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf9f6",
    theme_color: "#2e6b5e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
