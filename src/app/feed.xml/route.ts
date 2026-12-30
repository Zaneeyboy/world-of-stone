import { getPublicPosts } from '@/lib/publicData';
import { absoluteUrl, getSiteUrl } from '@/lib/seo/config';

/** Built once and kept, like the blog pages; an admin save clears it through the blog tag. */
export const revalidate = 86400;

function xmlEscape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const posts = (await getPublicPosts()).slice(0, 100);

  const items = posts
    .map((post) => {
      const postUrl = absoluteUrl(`/blog/${post.slug}`);
      const pubDate = new Date(post.publishedAt ?? post.createdAt).toUTCString();
      const description = xmlEscape(stripHtml(post.metaDescription || post.excerpt || ''));

      return `
    <item>
      <title>${xmlEscape(post.title)}</title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${description}</description>
      <author>${xmlEscape(post.authorName || 'World of Stone')}</author>
      ${post.tags.map((tag) => `<category>${xmlEscape(tag)}</category>`).join('')}
    </item>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>World of Stone Journal</title>
    <link>${absoluteUrl('/blog')}</link>
    <description>Stone insights, guides, and project intelligence from World of Stone.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <generator>Next.js</generator>
    <ttl>60</ttl>
    <atom:link href="${absoluteUrl('/feed.xml')}" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, follow',
      Link: `<${siteUrl}>; rel="alternate"`,
    },
  });
}
