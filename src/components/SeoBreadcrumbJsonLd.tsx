import { buildBreadcrumbJsonLd } from '@/lib/seo/knowledgeGraph';

interface BreadcrumbItem {
  name: string;
  path: string;
}

interface SeoBreadcrumbJsonLdProps {
  siteUrl?: string;
  items: BreadcrumbItem[];
}

export default function SeoBreadcrumbJsonLd({ items }: SeoBreadcrumbJsonLdProps) {
  const jsonLd = buildBreadcrumbJsonLd(items);

  return <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
