import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    qualities: [70, 75, 90, 96],
    // Uploaded photos get a new address when they change, so a resized copy can be kept for 30 days.
    minimumCacheTTL: 2_592_000,
    remotePatterns: [
      {
        // Firebase Storage
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        pathname: '/**',
      },
      {
        // Firebase Storage (new bucket format)
        protocol: 'https',
        hostname: '*.firebasestorage.app',
        pathname: '/**',
      },
      {
        // Cloudflare Images
        protocol: 'https',
        hostname: 'imagedelivery.net',
        pathname: '/**',
      },
      {
        // Unsplash
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    // Icons and the share picture rarely change: browsers keep them a week and refresh in the background.
    const week = 'public, max-age=604800, stale-while-revalidate=2592000';
    return [
      { source: '/:file(favicon-16x16.png|favicon-32x32.png|apple-touch-icon.png|android-chrome-512x512.png|icon-192.png|icon-maskable-512.png|share.jpg)', headers: [{ key: 'Cache-Control', value: week }] },
      // The offline worker must always be checked, or phones keep an old copy of the app.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default nextConfig;
