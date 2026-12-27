import { ImageResponse } from 'next/og';
import { OgCard, OG_HEADERS, OG_SIZE } from '@/lib/seo/ogCard';
import { stoneKindFor } from '@/components/StoneSurface';
import { getPublicProduct } from '@/lib/publicData';
import { MATERIAL_LABELS } from '@/lib/materials';

/** Share picture for a product with no photo of its own. Only real, public products. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) return new Response('Not found', { status: 404 });
  const material = MATERIAL_LABELS[product.materialType] ?? 'Stone';
  return new ImageResponse(<OgCard kind={stoneKindFor(product.materialType)} eyebrow={material} title={product.name} />, { ...OG_SIZE, headers: OG_HEADERS });
}
