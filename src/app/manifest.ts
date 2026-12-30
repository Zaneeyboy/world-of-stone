import type { MetadataRoute } from 'next';

/**
 * Lets the site be added to a phone's home screen and opened like an app.
 * The shortcuts (long-press the icon on Android) go straight to the admin tools
 * and the showroom view used with customers in the workshop.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'World of Stone',
    short_name: 'World of Stone',
    description: 'Premium stone materials supplier and installer serving Trinidad and Tobago.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0b0b0b',
    theme_color: '#0b0b0b',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Showroom', short_name: 'Showroom', description: 'Show customers the materials', url: '/showroom', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Quotes', short_name: 'Quotes', description: 'Make or send a quote', url: '/admin/jobs', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Invoices', short_name: 'Invoices', description: 'Make or send an invoice', url: '/admin/invoices', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Leads', short_name: 'Leads', description: 'New enquiries and follow-ups', url: '/admin/leads', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
