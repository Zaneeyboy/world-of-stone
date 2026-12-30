import { describe, expect, it } from 'vitest';
import { showroomPhoto, toShowroomStone } from './showroom';
import type { Product } from '@/types';

const base = {
  id: 'p1',
  name: 'Calacatta Gold',
  slug: 'calacatta-gold',
  description: 'White with gold veins',
  materialType: 'marble',
  color: 'White',
  colorTags: [],
  images: ['https://imagedelivery.net/h/a/public', 'https://imagedelivery.net/h/b/public'],
  coverImageIndex: 1,
  visibility: 'public',
  categories: [],
  tags: [],
  availability: 'in_stock',
  pricePerSqFt: 250,
  finish: 'polished',
  dimensions: { thickness: 20 },
  characteristics: { veining: true, porous: false },
} as unknown as Product;

describe('showroomPhoto', () => {
  it('uses one fixed Cloudflare size so saved copies match', () => {
    expect(showroomPhoto('https://imagedelivery.net/h/a/public')).toBe('https://imagedelivery.net/h/a/w=1200,q=85,format=auto');
    expect(showroomPhoto('/local.jpg')).toBe('/local.jpg');
  });
});

describe('toShowroomStone', () => {
  it('puts the cover photo first and keeps prices out', () => {
    const s = toShowroomStone(base);
    expect(s.photos[0]).toContain('/b/');
    expect(s.material).toBe('Marble');
    expect(s.finish).toBe('Polished');
    expect(s.thicknessMm).toBe(20);
    expect(s.features).toEqual(['Veining']);
    expect(JSON.stringify(s)).not.toContain('250');
  });
});
