import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: { position: "bottom-right" },
  async rewrites() {
    return [
      { source: "/apple-icon", destination: "/apple-touch-icon.png" },
      { source: "/apple-icon.png", destination: "/apple-touch-icon.png" },
      { source: "/apple-touch-icon", destination: "/apple-touch-icon.png" },
    ];
  },
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
