import Link from 'next/link';
import { getApprovedTestimonials } from '@/lib/firestore';
import TestimonialCard from '@/components/TestimonialCard';

export default async function TestimonialSection() {
  const testimonials = await getApprovedTestimonials(6).catch(() => []);

  return (
    <section className='py-16 md:py-24 bg-surface border-t border-border'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        {/* Header */}
        <div className='text-center mb-16'>
          <span className='text-sm font-semibold text-gold uppercase tracking-wider'>Customer Stories</span>
          <h2 className='text-3xl md:text-5xl font-bold text-foreground mt-3'>What Our Clients Say</h2>
          <p className='text-foreground-muted mt-4 max-w-2xl mx-auto text-lg'>Discover why businesses across the region trust World of Stone for premium materials and exceptional service.</p>
        </div>

        {/* Testimonials Grid */}
        {testimonials.length > 0 ? (
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12'>
            {testimonials.map((testimonial, idx) => (
              <div key={testimonial.id}>
                <TestimonialCard testimonial={testimonial} />
              </div>
            ))}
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
