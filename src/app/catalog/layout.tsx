import type { Metadata } from 'next';
import { getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Stone Material Catalog',
  description: 'Browse premium natural and engineered stone materials with filters for type, color, availability, and use case.',
  alternates: {
    canonical: `${SITE_URL}/catalog`,
  },
  openGraph: {
    title: 'Stone Material Catalog | World of Stone',
    description: 'Explore premium stone materials for residential and commercial projects.',
    url: `${SITE_URL}/catalog`,
    images: [SHARE_IMAGE],
  },
};

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
