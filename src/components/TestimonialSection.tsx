import Link from 'next/link';
import { FcGoogle } from 'react-icons/fc';
import { getPublicProjects, getPublicTestimonials, getSiteSettings } from '@/lib/publicData';
import { buildReviewsJsonLd, safeJsonLd } from '@/lib/reviews';
import TestimonialsCarousel from '@/components/TestimonialsCarousel';

/** Real reviews only. With none yet, the section stays off the page. */
export default async function TestimonialSection() {
  const [approved, projects, settings] = await Promise.all([getPublicTestimonials(), getPublicProjects(), getSiteSettings()]);
  if (approved.length === 0) return null;

  const testimonials = approved.slice(0, 6);
  const projectImagesById: Record<string, string[]> = {};
  for (const { linkedProjectId } of testimonials) {
    const images = projects.find((p) => p.id === linkedProjectId)?.images;
    if (linkedProjectId && images?.length) projectImagesById[linkedProjectId] = images;
  }
  const jsonLd = buildReviewsJsonLd(approved);
  const rated = approved.filter((t) => t.rating);
  const average = rated.length ? rated.reduce((s, t) => s + (t.rating ?? 0), 0) / rated.length : 0;

  return (
    <section className='py-16 md:py-24 bg-surface border-t border-border'>
      {jsonLd && <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        <div className='text-center mb-14'>
          <span className='text-sm font-semibold text-gold uppercase tracking-wider'>Customer Stories</span>
          <h2 className='font-display text-4xl md:text-5xl text-foreground mt-3'>What Our Clients Say</h2>
          {rated.length > 0 && (
            <p className='text-foreground-muted mt-4 text-lg'>
              <span className='text-gold' aria-hidden='true'>
                ★
              </span>{' '}
              {average.toFixed(1)} from {rated.length} review{rated.length === 1 ? '' : 's'}
            </p>
          )}
        </div>

        <div className='mb-12 max-w-5xl mx-auto'>
          <TestimonialsCarousel testimonials={testimonials} projectImagesById={projectImagesById} />
        </div>

        <div className='flex flex-col sm:flex-row items-center justify-center gap-3'>
          {settings.googleReviewUrl && (
            <a href={settings.googleReviewUrl} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-2 px-7 py-4 rounded-lg border border-border bg-white font-semibold text-foreground hover:border-gold transition-colors'>
              <FcGoogle className='h-5 w-5' /> Review us on Google
            </a>
          )}
          <Link href='/testimonials' className='inline-flex items-center gap-2 px-7 py-4 bg-[#c7691f] hover:bg-[#b95f1d] text-white font-semibold rounded-lg transition-colors duration-200'>
            Share Your Experience
          </Link>
        </div>
      </div>
    </section>
  );
}
