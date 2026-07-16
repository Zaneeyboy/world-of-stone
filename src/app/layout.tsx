import type { Metadata } from 'next';
import { Inter, Cormorant_Garamond } from 'next/font/google';
import './globals.css';
import PromotionPopup from '@/components/PromotionPopup';
import { ToastProvider } from '@/components/ToastProvider';
import WebVitalsTracker from '@/components/WebVitalsTracker';
import { getActivePromotions } from '@/lib/firestore';
import { AuthProvider } from '@/lib/auth-context';
import PublicMobileBottomNav from '@/components/PublicMobileBottomNav';
import { absoluteUrl, getSiteUrl } from '@/lib/seo/config';
import { buildLocalBusinessJsonLd, buildOrganizationJsonLd, buildWebsiteJsonLd } from '@/lib/seo/knowledgeGraph';
import type { Promotion } from '@/types';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  variable: '--font-cormorant',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  alternates: {
    canonical: getSiteUrl(),
  },
  title: {
    default: 'World of Stone — Premium Stone Materials',
    template: '%s | World of Stone',
  },
  description: 'Premium granite, marble, and natural stone materials for construction, kitchens, interiors, and commercial projects. Supplier and installer based in South Africa.',
  keywords: ['granite', 'marble', 'natural stone', 'stone supplier', 'kitchen stone', 'floor tiles', 'stone installer', 'South Africa'],
  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
    other: [{ rel: 'icon', url: '/favicon.ico' }],
  },
  openGraph: {
    type: 'website',
    siteName: 'World of Stone',
    title: 'World of Stone — Premium Stone Materials',
    description: 'Premium granite, marble, and natural stone materials for construction, kitchens, interiors, and commercial projects.',
    images: [{ url: absoluteUrl('/android-chrome-512x512.png'), width: 512, height: 512 }],
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let promotions: Promotion[] = [];
  try {
    promotions = await getActivePromotions();
  } catch {
    // Firestore unavailable during build or before setup — degrade gracefully
  }

  const organizationJsonLd = buildOrganizationJsonLd();
  const localBusinessJsonLd = buildLocalBusinessJsonLd();
  const websiteJsonLd = buildWebsiteJsonLd();

  return (
    <html lang='en' className={`${inter.variable} ${cormorant.variable} h-full`}>
      <body className='min-h-full flex flex-col bg-background text-foreground antialiased pb-24 md:pb-0'>
        <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
        <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
        <AuthProvider>
          <WebVitalsTracker />
          <ToastProvider />
          {children}
          <PublicMobileBottomNav />
          <PromotionPopup promotions={promotions} />
        </AuthProvider>
      </body>
    </html>
  );
}
