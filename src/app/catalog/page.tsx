import CatalogClient from './CatalogClient';
import { getPublicProducts, getPublicPromotions } from '@/lib/publicData';
import type { MaterialType, SortOption } from '@/types';

const SORTS: SortOption[] = ['newest', 'most_viewed', 'featured', 'price_asc', 'price_desc'];

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ material?: string; sort?: string }> }) {
  const [{ material = '', sort }, products, promotions] = await Promise.all([searchParams, getPublicProducts(), getPublicPromotions()]);
  const known = products.some((p) => p.materialType === material) ? (material as MaterialType) : '';
  const order = SORTS.includes(sort as SortOption) ? (sort as SortOption) : 'newest';
  // The key starts the filters afresh when a link picks another material.
  return <CatalogClient key={`${known}:${order}`} allProducts={products} promotions={promotions} material={known} initialSort={order} />;
}
