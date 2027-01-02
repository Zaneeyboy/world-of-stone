import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import PromotionPopup from '@/components/PromotionPopup';
import { ToastProvider } from '@/components/ToastProvider';
import WebVitalsTracker from '@/components/WebVitalsTracker';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { getPublicPromotions } from '@/lib/publicData';
import PublicMobileBottomNav from '@/components/PublicMobileBottomNav';
import MotionProvider from '@/components/MotionProvider';
import { MOTION_BOOT_SCRIPT } from '@/lib/motionBoot';
import { absoluteUrl, getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';
import { buildLocalBusinessJsonLd, buildOrganizationJsonLd, buildWebsiteJsonLd } from '@/lib/seo/knowledgeGraph';
import type { Promotion } from '@/types';

const inter = localFont({ src: './fonts/inter-latin-wght-normal.woff2', variable: '--font-inter', weight: '100 900', display: 'swap' });

const cormorant = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin-wght-normal.woff2', weight: '300 700', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-wght-italic.woff2', weight: '300 700', style: 'italic' },
  ],
  variable: '--font-cormorant',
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
  description: 'Premium granite, marble, and natural stone materials for construction, kitchens, interiors, and commercial projects. Supplier and installer in Trinidad and Tobago.',
  keywords: ['granite', 'marble', 'natural stone', 'stone supplier', 'kitchen stone', 'floor tiles', 'stone installer', 'Trinidad and Tobago', 'Trinidad'],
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
    images: [SHARE_IMAGE],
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
    promotions = await getPublicPromotions();
  } catch {
    // Firestore unavailable during build or before setup — degrade gracefully
  }

  const organizationJsonLd = buildOrganizationJsonLd();
  const localBusinessJsonLd = buildLocalBusinessJsonLd();
  const websiteJsonLd = buildWebsiteJsonLd();

  return (
    // suppressHydrationWarning: the motion boot script adds a class to <html> before React starts.
    <html lang='en' className={`${inter.variable} ${cormorant.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT }} />
      </head>
      <body className='min-h-full flex flex-col bg-background text-foreground antialiased pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0'>
        <a href='#main-content' className='skip-link'>
          Skip to main content
        </a>
        <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
        <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
        <MotionProvider>
          <WebVitalsTracker />
          <ServiceWorkerRegister />
          <ToastProvider />
          {children}
          <PublicMobileBottomNav />
          <PromotionPopup promotions={promotions} />
        </MotionProvider>
      </body>
    </html>
  );
}
