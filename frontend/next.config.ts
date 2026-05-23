import type { NextConfig } from "next";
import withPWAInit from '@ducanh2912/next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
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
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/t/p/**',
      },
      {
        protocol: 'https',
        hostname: 'static.vecteezy.com',
      },
      {
        protocol: 'https',
        hostname: '**', // Allow all HTTPS domains for user avatars
      },
    ],
  },
};

export default withPWA(nextConfig);
