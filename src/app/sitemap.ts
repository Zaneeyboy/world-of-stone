import type { MetadataRoute } from 'next';
import { getPublicPosts, getPublicProducts, getPublicProjects } from '@/lib/publicData';
import { absoluteUrl } from '@/lib/seo/config';
import { PRIVACY_APPROVED_ON } from '@/lib/siteFacts';

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, projects, posts] = await Promise.all([getPublicProducts(), getPublicProjects(), getPublicPosts()]);
  return [
    ...['/', '/catalog', '/services', '/projects', '/blog', '/about', '/visit', '/contact', '/support', '/testimonials', ...(PRIVACY_APPROVED_ON ? ['/privacy'] : [])].map((path) => ({ url: absoluteUrl(path) })),
    ...products.map((p) => ({ url: absoluteUrl(`/product/${p.slug || p.id}`), lastModified: new Date(p.updatedAt), images: p.images.slice(0, 5) })),
    ...projects.map((p) => ({ url: absoluteUrl(`/projects/${p.id}`), lastModified: new Date(p.completedAt ?? p.createdAt), images: p.images.slice(0, 5) })),
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: new Date(p.updatedAt) })),
  ];
}
