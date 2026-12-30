import { shareImage } from '@/lib/seo/shareImage';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import ProductDetailClient from './ProductDetailClient';
import { getPublicProduct, getPublicProducts } from '@/lib/publicData';
import { getSiteUrl } from '@/lib/seo/config';
import { buildProductJsonLd } from '@/lib/seo/knowledgeGraph';
import { MATERIAL_LABELS } from '@/lib/materials';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return (await getPublicProducts()).slice(0, 100).map((p) => ({ slug: p.slug || p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProduct(slug);

  if (!product) {
    return {
      title: 'Product Not Found',
    };
  }

  const materialType = product.materialType.charAt(0).toUpperCase() + product.materialType.slice(1);
  const siteUrl = getSiteUrl();
  const resolvedProductPath = typeof product.slug === 'string' && product.slug.trim().length > 0 ? product.slug : product.id;
  const title = `${product.name} · ${MATERIAL_LABELS[product.materialType] ?? 'Stone'}`;
  const description = `${materialType} by World of Stone. ${product.description}`.slice(0, 170);
  const image = product.images[0] ?? undefined;
  const material = MATERIAL_LABELS[product.materialType] ?? 'Stone';
  const share = await shareImage(image, `${product.name}, ${material}`, `/og/product/${encodeURIComponent(resolvedProductPath)}`);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'World of Stone',
      url: `${siteUrl}/product/${resolvedProductPath}`,
      images: [share],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [share],
    },
    alternates: {
      canonical: `${siteUrl}/product/${resolvedProductPath}`,
    },
  };
}

export const revalidate = 86400;

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);

  if (!product) {
    notFound();
  }

  const jsonLd = buildProductJsonLd(product);

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navbar />
      <ProductDetailClient product={product} />
      <Footer />
      <WhatsAppButton variant='floating' productId={product.id} productName={product.name} productSlug={product.slug} />
    </>
  );
}
