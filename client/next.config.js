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
  // Mode standalone pour Docker
  output: 'standalone',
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