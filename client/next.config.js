// Next.js config simplifiée

// Désactivation temporaire de la PWA pour debug
// const withPWA = require('next-pwa')({
//   dest: 'public',
//   disable: process.env.NODE_ENV === 'development',
// });

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Configuration des images
  images: {
    unoptimized: true,
  },
  // Désactiver les source maps en production
  productionBrowserSourceMaps: false,
  // Remove standalone mode - we'll run Next.js normally
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Ensure proper asset handling in production
  assetPrefix: process.env.NODE_ENV === 'production' ? '' : undefined,
  // Configure for production deployment
  serverExternalPackages: [],
  // Configuration des headers de sécurité
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

// module.exports = withPWA(nextConfig);
module.exports = nextConfig; 