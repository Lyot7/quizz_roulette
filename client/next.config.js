// Next.js config

const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ['roulette-next.xyz-agency.com'],
  },
  // Assurez-vous que les source maps sont générées en production
  productionBrowserSourceMaps: true,
};

module.exports = withPWA(nextConfig); 