import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import { getApprovedTestimonials, getProjectById } from '@/lib/firestore';
import TestimonialsCarousel from '@/components/TestimonialsCarousel';

const getDailyTestimonials = unstable_cache(
  async () => {
    const approved = await getApprovedTestimonials(200).catch(() => []);
    if (approved.length <= 5) return approved;

    const newestApproved = approved[0];
    const pool = approved.slice(1);

    // Deterministic day-seeded shuffle so all users see the same 5 for the day.
    const daySeed = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let seed = Number(daySeed) || 1;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return [newestApproved, ...shuffled.slice(0, 4)];
  },
  ['home-approved-testimonials-daily'],
  { revalidate: 86400, tags: ['home-testimonials'] },
);

export default async function TestimonialSection() {
  const testimonials = await getDailyTestimonials();
  const linkedProjectIds = Array.from(new Set(testimonials.map((t) => t.linkedProjectId).filter((id): id is string => Boolean(id))));

  const linkedProjects = await Promise.all(linkedProjectIds.map((projectId) => getProjectById(projectId).catch(() => null)));
  const projectImagesById: Record<string, string[]> = {};

  linkedProjectIds.forEach((projectId, index) => {
    const project = linkedProjects[index];
    if (project?.images?.length) {
      projectImagesById[projectId] = project.images;
    }
  });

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
