import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'World of Stone',
    short_name: 'World of Stone',
    description: 'Premium stone materials supplier and installer serving Trinidad and Tobago.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf9f7',
    theme_color: '#c7691f',
    icons: [
      {
        src: '/android-chrome-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
