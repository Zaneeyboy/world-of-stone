import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import TestimonialForm from '@/components/TestimonialForm';

export const metadata = {
  title: 'Share Your Testimonial | World of Stone',
  description: "Share your experience with World of Stone. We'd love to hear about your stone project!",
};

export default function TestimonialsPage() {
  return (
    <>
      <Navbar />
      <main className='min-h-screen pt-24 pb-16'>
        <div className='max-w-2xl mx-auto px-6 lg:px-8'>
          <TestimonialForm />
        </div>
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
