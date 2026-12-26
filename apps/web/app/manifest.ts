import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ZAKYRON",
    short_name: "ZAKYRON",
    description: "A global human archive and human-development intelligence institution.",
    start_url: "/",
    display: "standalone",
    background_color: "#101f32",
    theme_color: "#101f32",
    icons: [
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/emblem.png", sizes: "655x655", type: "image/png" },
    ],
  };
}
