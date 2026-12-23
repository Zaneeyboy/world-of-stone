import Link from 'next/link';
import { getPublicProjects, getPublicTestimonials } from '@/lib/publicData';
import TestimonialsCarousel from '@/components/TestimonialsCarousel';

export default async function TestimonialSection() {
  const [approved, projects] = await Promise.all([getPublicTestimonials(), getPublicProjects()]);
  const testimonials = approved.slice(0, 5);
  const projectImagesById: Record<string, string[]> = {};
  for (const { linkedProjectId } of testimonials) {
    const images = projects.find((p) => p.id === linkedProjectId)?.images;
    if (linkedProjectId && images?.length) projectImagesById[linkedProjectId] = images;
  }

  return (
    <section className='py-16 md:py-24 bg-surface border-t border-border'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        {/* Header */}
        <div className='text-center mb-16'>
          <span className='text-sm font-semibold text-gold uppercase tracking-wider'>Customer Stories</span>
          <h2 className='text-3xl md:text-5xl font-bold text-foreground mt-3'>What Our Clients Say</h2>
          <p className='text-foreground-muted mt-4 max-w-2xl mx-auto text-lg'>Discover why businesses across the region trust World of Stone for premium materials and exceptional service.</p>
        </div>

        {/* Testimonials Carousel */}
        {testimonials.length > 0 ? (
          <div className='mb-12 max-w-5xl mx-auto'>
            <TestimonialsCarousel testimonials={testimonials} projectImagesById={projectImagesById} />
          </div>
        ) : (
          <div className='mb-12 text-center'>
            <p className='text-foreground-muted'>Client testimonials are being added. Be the first to share your experience.</p>
          </div>
        )}

        {/* CTA */}
        <div className='text-center'>
          <p className='text-foreground-muted mb-6'>Had a great experience with us? We'd love to hear about it.</p>
          <Link href='/testimonials' className='inline-flex items-center gap-2 px-8 py-4 bg-[#c7691f] hover:bg-[#b95f1d] text-white font-semibold rounded-lg transition-colors duration-200'>
            Share Your Testimonial
          </Link>
        </div>
      </div>
    </section>
  );
}
