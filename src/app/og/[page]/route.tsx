import { ImageResponse } from 'next/og';
import { OgCard, OG_HEADERS, OG_SIZE } from '@/lib/seo/ogCard';
import type { StoneKind } from '@/components/StoneSurface';

/** Share pictures for the main pages. A fixed list, so nobody can put their own words on our pictures. */
const PAGES: Record<string, { kind: StoneKind; eyebrow: string; title: string }> = {
  home: { kind: 'calacatta', eyebrow: 'Granite · Marble · Quartz', title: 'Stone that makes the room' },
  catalog: { kind: 'marble', eyebrow: 'Material catalog', title: 'Browse our stone' },
  granite: { kind: 'granite', eyebrow: 'Material', title: 'Granite' },
  marble: { kind: 'marble', eyebrow: 'Material', title: 'Marble' },
  quartz: { kind: 'quartz', eyebrow: 'Material', title: 'Quartz' },
  quartzite: { kind: 'quartzite', eyebrow: 'Material', title: 'Quartzite' },
  onyx: { kind: 'onyx', eyebrow: 'Material', title: 'Onyx' },
  projects: { kind: 'quartzite', eyebrow: 'Finished work', title: 'Kitchens and spaces we have done' },
  support: { kind: 'granite', eyebrow: 'Help', title: 'Message us on WhatsApp' },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(PAGES).map((page) => ({ page }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const card = PAGES[page];
  if (!card) return new Response('Not found', { status: 404 });
  return new ImageResponse(<OgCard {...card} />, { ...OG_SIZE, headers: OG_HEADERS });
}
