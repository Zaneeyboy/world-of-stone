interface BreadcrumbItem {
  name: string;
  path: string;
}

interface SeoBreadcrumbJsonLdProps {
  siteUrl: string;
  items: BreadcrumbItem[];
}

export default function SeoBreadcrumbJsonLd({ siteUrl, items }: SeoBreadcrumbJsonLdProps) {
  const normalizedBase = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${normalizedBase}${item.path}`,
    })),
  };

  return <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
