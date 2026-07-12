import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
});

const nextConfig: NextConfig = {
  /* config options here */
  // Add empty turbopack config to silence warning
  turbopack: {},

  // 🔒 SECURITY: Disable source maps in production.
  // Without this, DevTools > Sources would expose the entire project
  // folder structure (features/movies, features/auth, etc.) even to
  // users who are currently on the decoy interface.
  productionBrowserSourceMaps: false,

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
      {
        protocol: "https",
        hostname: "static.vecteezy.com",
      },
      {
        protocol: "https",
        hostname: "**", // Allow all HTTPS domains for user avatars
      },
    ],
  },

  async rewrites() {
    const API_BASE_URL =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_BASE_URL.replace(/\/$/, "")}/api/v1/:path*`,
      },
    ];
  },
};

export default withPWA(nextConfig);
