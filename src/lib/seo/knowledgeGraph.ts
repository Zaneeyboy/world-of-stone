import { absoluteUrl, getSiteUrl } from './config';
import type { BlogPost, Product, Project } from '@/types';
import { SHOWROOM_HOURS, SHOWROOM_LOCALITY, SHOWROOM_MAPS_URL, SHOWROOM_STREET } from '@/lib/siteFacts';

export interface BreadcrumbInput {
  name: string;
  path: string;
}

export function buildOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl}#organization`,
    name: 'World of Stone',
    url: siteUrl,
    logo: absoluteUrl('/android-chrome-512x512.png'),
    sameAs: [process.env.NEXT_PUBLIC_INSTAGRAM_URL, process.env.NEXT_PUBLIC_TIKTOK_URL].filter(Boolean),
  };
}

export function buildLocalBusinessJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${siteUrl}#local-business`,
    name: 'World of Stone',
    url: siteUrl,
    image: absoluteUrl('/android-chrome-512x512.png'),
    telephone: process.env.NEXT_PUBLIC_CALL_NUMBER || '+18686204109',
    address: {
      '@type': 'PostalAddress',
      streetAddress: SHOWROOM_STREET,
      addressLocality: SHOWROOM_LOCALITY,
      addressCountry: 'TT',
    },
    areaServed: 'Trinidad and Tobago',
    openingHours: SHOWROOM_HOURS.map((h) => h.schema),
    hasMap: SHOWROOM_MAPS_URL,
  };
}

export function buildWebsiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}#website`,
    url: siteUrl,
    name: 'World of Stone',
    publisher: { '@id': `${siteUrl}#organization` },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbInput[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildArticleJsonLd(post: BlogPost) {
  const siteUrl = getSiteUrl();
  const postUrl = absoluteUrl(`/blog/${post.slug}`);

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${postUrl}#article`,
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: post.featuredImage || undefined,
    author: {
      '@type': 'Organization',
      '@id': `${siteUrl}#organization`,
      name: 'World of Stone',
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${siteUrl}#organization`,
      name: 'World of Stone',
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/android-chrome-512x512.png'),
      },
    },
    datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    dateModified: new Date(post.updatedAt).toISOString(),
    mainEntityOfPage: postUrl,
    url: postUrl,
    keywords: post.keywords,
    articleSection: post.category,
  };
}

export function buildProductJsonLd(product: Product) {
  const siteUrl = getSiteUrl();
  const resolvedProductPath = typeof product.slug === 'string' && product.slug.trim().length > 0 ? product.slug : product.id;
  const productUrl = absoluteUrl(`/product/${resolvedProductPath}`);
  const price = product.pricePerSqFt ?? product.pricePerSheet ?? product.price;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.name,
    description: product.description,
    image: product.images,
    sku: product.id,
    brand: { '@type': 'Brand', name: 'World of Stone' },
    category: product.materialType,
    color: product.color,
    material: product.materialType,
    url: productUrl,
    isRelatedTo: { '@id': `${siteUrl}#organization` },
    offers:
      typeof price === 'number'
        ? {
            '@type': 'Offer',
            price,
            priceCurrency: 'TTD',
            availability: product.availability === 'in_stock' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability',
            url: productUrl,
          }
        : undefined,
  };
}

export function buildProjectJsonLd(project: Project) {
  const siteUrl = getSiteUrl();
  const projectUrl = absoluteUrl(`/projects/${project.id}`);

  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${projectUrl}#project`,
    name: project.title,
    description: project.description,
    image: project.images,
    url: projectUrl,
    creator: {
      '@type': 'Organization',
      '@id': `${siteUrl}#organization`,
      name: 'World of Stone',
    },
    genre: project.category,
    locationCreated: project.location || undefined,
    dateCreated: new Date(project.createdAt).toISOString(),
    datePublished: project.completedAt ? new Date(project.completedAt).toISOString() : undefined,
    about: (project.linkedMaterialNames ?? []).map((material) => ({ '@type': 'Thing', name: material })),
  };
}
