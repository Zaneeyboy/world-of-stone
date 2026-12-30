import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo/config';
import CatalogClient from './CatalogClient';
import { getPublicProducts, getPublicPromotions } from '@/lib/publicData';
import type { MaterialType, SortOption } from '@/types';

const CATEGORY_CARDS = ['granite', 'marble', 'quartz', 'quartzite', 'onyx'];
const LABEL: Record<string, string> = { granite: 'Granite', marble: 'Marble', quartz: 'Quartz', quartzite: 'Quartzite', onyx: 'Onyx' };

/** A shared category link (for example /catalog?material=granite) previews with that stone. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ material?: string }> }): Promise<Metadata> {
  const { material = '' } = await searchParams;
  const pick = CATEGORY_CARDS.includes(material) ? material : 'catalog';
  const title = pick === 'catalog' ? 'Stone Material Catalog | World of Stone' : `${LABEL[pick]} | World of Stone`;
  const image = { url: absoluteUrl(`/og/${pick}`), width: 1200, height: 630, alt: title, type: 'image/png' };
  return { openGraph: { title, description: 'Explore premium stone materials for residential and commercial projects.', url: absoluteUrl(pick === 'catalog' ? '/catalog' : `/catalog?material=${pick}`), images: [image] }, twitter: { card: 'summary_large_image', images: [image] } };
}

const SORTS: SortOption[] = ['newest', 'most_viewed', 'featured', 'price_asc', 'price_desc'];

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ material?: string; sort?: string }> }) {
  const [{ material = '', sort }, products, promotions] = await Promise.all([searchParams, getPublicProducts(), getPublicPromotions()]);
  const known = products.some((p) => p.materialType === material) ? (material as MaterialType) : '';
  const order = SORTS.includes(sort as SortOption) ? (sort as SortOption) : 'newest';
  // The key starts the filters afresh when a link picks another material.
  return <CatalogClient key={`${known}:${order}`} allProducts={products} promotions={promotions} material={known} initialSort={order} />;
}
