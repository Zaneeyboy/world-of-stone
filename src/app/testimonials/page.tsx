import type { Metadata } from 'next';
import { Suspense } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import TestimonialForm from '@/components/TestimonialForm';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import { getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Share Your Testimonial | World of Stone',
  description: "Share your experience with World of Stone. We'd love to hear about your stone project!",
  alternates: {
    canonical: `${SITE_URL}/testimonials`,
  },
  openGraph: {
    title: 'Share Your Testimonial | World of Stone',
    description: "Share your experience with World of Stone. We'd love to hear about your stone project!",
    url: `${SITE_URL}/testimonials`,
    images: [SHARE_IMAGE],
  },
};

export default function TestimonialsPage() {
  const siteUrl = SITE_URL;

  return (
    <>
      <SeoBreadcrumbJsonLd
        siteUrl={siteUrl}
        items={[
          { name: 'Home', path: '/' },
          { name: 'Testimonials', path: '/testimonials' },
        ]}
      />
      <Navbar />
      <main id='main-content' className='min-h-screen pt-24 pb-16'>
        <div className='max-w-2xl mx-auto px-6 lg:px-8'>
          <Suspense fallback={<div className='text-sm text-foreground-muted py-10'>Loading testimonial form...</div>}>
            <TestimonialForm />
          </Suspense>
        </div>
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
