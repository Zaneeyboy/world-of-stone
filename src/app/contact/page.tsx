import type { Metadata } from 'next';
import ContactForm from './ContactForm';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import { getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with World of Stone. Request a quote, ask about stone materials, or plan your installation project. Based in Trinidad & Tobago.',
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
  openGraph: {
    title: 'Contact World of Stone',
    description: 'Request a quote or ask about our premium stone materials and installation services.',
    url: `${SITE_URL}/contact`,
    images: [SHARE_IMAGE],
  },
};

type ContactPageProps = {
  searchParams?: Promise<{
    intent?: string;
    source?: string;
  }>;
};

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const params = (await searchParams) ?? {};
  const siteUrl = SITE_URL;
  const intent = params.intent?.toLowerCase();
  const source = params.source?.toLowerCase();
  const prefillQuote = intent === 'quote';
  const sourceLabel = source ? source.replace(/-/g, ' ') : 'website';

  const initialSubject = prefillQuote ? 'Request a Quote' : 'General Inquiry';
  const initialMessage = prefillQuote ? `Hi, I would like to request a quote for my project. (Source: ${sourceLabel})` : '';

  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact World of Stone',
    url: `${siteUrl}/contact`,
    about: {
      '@type': 'Organization',
      '@id': `${siteUrl}#organization`,
      name: 'World of Stone',
    },
    description: 'Contact page for quotes, product inquiries, and installation requests.',
  };

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(contactJsonLd) }} />
      <SeoBreadcrumbJsonLd
        siteUrl={siteUrl}
        items={[
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]}
      />
      <ContactForm initialSubject={initialSubject} initialMessage={initialMessage} />
    </>
  );
}
