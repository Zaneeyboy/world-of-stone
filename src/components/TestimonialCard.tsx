import type { Testimonial } from '@/types';
import { HiStar } from 'react-icons/hi';

interface TestimonialCardProps {
  testimonial: Testimonial;
}

export default function TestimonialCard({ testimonial }: TestimonialCardProps) {
  const stars = Array.from({ length: testimonial.rating || 5 }).map((_, i) => <HiStar key={i} className='text-gold' size={16} />);

  return (
    <div className='bg-surface border border-border rounded-lg p-6 space-y-4 hover:border-gold transition-colors duration-200'>
      {/* Stars */}
      <div className='flex gap-1'>{stars}</div>

      {/* Quote */}
      <p className='text-foreground italic text-lg leading-relaxed'>&ldquo;{testimonial.testimonialText}&rdquo;</p>

      {/* Author */}
      <div className='pt-2'>
        <p className='font-semibold text-foreground'>{testimonial.clientName}</p>
        {testimonial.clientCompany && <p className='text-sm text-foreground-muted'>{testimonial.clientCompany}</p>}
      </div>
    </div>
  );
}
