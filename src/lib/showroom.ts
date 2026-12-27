import { MATERIAL_LABELS } from '@/lib/materials';
import type { Product } from '@/types';

/** What the showroom view needs about each stone. No prices: it's for showing, not selling. */
export interface ShowroomStone {
  id: string;
  slug: string;
  name: string;
  material: string;
  color: string;
  finish: string;
  thicknessMm: number | null;
  origin: string;
  description: string;
  care: string;
  availability: string;
  features: string[];
  photos: string[];
}

const AVAILABILITY: Record<Product['availability'], string> = {
  in_stock: 'In stock',
  limited: 'Limited stock',
  out_of_stock: 'Out of stock',
  by_order: 'By order',
};

const FEATURES: Record<string, string> = {
  veining: 'Veining',
  speckled: 'Speckled',
  glassParticles: 'Glass flecks',
  crystalFilled: 'Crystals',
  porous: 'Textured',
  fossils: 'Fossils',
  layered: 'Layered',
  variegated: 'Variegated',
  translucent: 'Translucent',
  metallic: 'Metallic flecks',
};

/**
 * A fixed-size photo address, so the copy saved for no signal is the one the page asks for.
 * Cloudflare Images addresses get a 1200px variant; others are used as they are.
 */
export function showroomPhoto(src: string, width = 1200): string {
  if (!src.includes('imagedelivery.net')) return src;
  return `${src.split('/').slice(0, 5).join('/')}/w=${width},q=85,format=auto`;
}

export function toShowroomStone(p: Product): ShowroomStone {
  const cover = p.coverImageIndex && p.images[p.coverImageIndex] ? p.coverImageIndex : 0;
  const ordered = p.images.length ? [p.images[cover], ...p.images.filter((_, i) => i !== cover)] : [];
  return {
    id: p.id,
    slug: p.slug || p.id,
    name: p.name,
    material: MATERIAL_LABELS[p.materialType] ?? 'Stone',
    color: p.color || '',
    finish: p.finish && p.finish !== 'other' ? p.finish[0].toUpperCase() + p.finish.slice(1) : '',
    thicknessMm: p.dimensions?.thickness && p.dimensions.thickness > 0 ? p.dimensions.thickness : null,
    origin: p.origin || '',
    description: p.description || '',
    care: p.maintenanceNotes || '',
    availability: AVAILABILITY[p.availability] ?? '',
    features: Object.entries(p.characteristics ?? {})
      .filter(([k, v]) => v === true && FEATURES[k])
      .map(([k]) => FEATURES[k]),
    photos: ordered.filter(Boolean).map((src) => showroomPhoto(src)),
  };
}
