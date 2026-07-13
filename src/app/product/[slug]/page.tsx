import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import ProductDetailClient from './ProductDetailClient';
import { getProductBySlug, getProducts } from '@/lib/firestore';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  try {
    const products = await getProducts(undefined, 'newest', 100);
    return products.filter((p) => typeof p.slug === 'string' && p.slug.trim().length > 0).map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);

  if (!product) {
    return {
      title: 'Product Not Found',
    };
  }

  const materialType = product.materialType.charAt(0).toUpperCase() + product.materialType.slice(1);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://worldofstone.co.za';
  const resolvedProductPath = typeof product.slug === 'string' && product.slug.trim().length > 0 ? product.slug : product.id;
  const title = `${product.name} | World of Stone`;
  const description = `${materialType} by World of Stone. ${product.description}`.slice(0, 170);
  const image = product.images[0] ?? undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'World of Stone',
      url: `${siteUrl}/product/${resolvedProductPath}`,
      images: image ? [{ url: image, width: 1200, height: 630, alt: product.name }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : [],
    },
    alternates: {
      canonical: `${siteUrl}/product/${resolvedProductPath}`,
    },
  };
}

export const revalidate = 60;

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);

  if (!product) {
    notFound();
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://worldofstone.co.za';
  const resolvedProductPath = typeof product.slug === 'string' && product.slug.trim().length > 0 ? product.slug : product.id;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images,
    sku: product.id,
    brand: { '@type': 'Brand', name: 'World of Stone' },
    url: `${siteUrl}/product/${resolvedProductPath}`,
    offers:
      product.pricePerSqFt || product.pricePerSheet || product.price
        ? {
            '@type': 'Offer',
            price: product.pricePerSqFt || product.pricePerSheet || product.price,
            priceCurrency: 'TTD',
            availability: product.availability === 'in_stock' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability',
          }
        : undefined,
  };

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
