import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import VisitShowroom from '@/components/VisitShowroom';
import { SHOWROOM_ADDRESS, SHOWROOM_HOURS_SHORT } from '@/lib/siteFacts';

export const metadata: Metadata = {
  title: 'Visit our showroom in Cunupia',
  description: `See granite, marble, quartz and more in person at the World of Stone workshop and showroom, ${SHOWROOM_ADDRESS}. ${SHOWROOM_HOURS_SHORT}.`,
  alternates: { canonical: '/visit' },
};

const BRING = [
  { title: 'Measurements or a sketch', text: 'Rough sizes of the countertops or floor are enough to start. A phone photo of a sketch works.' },
  { title: 'Photos of the room', text: 'Cabinets, floor and walls help us show you which stones go with what you already have.' },
  { title: 'Paint or cabinet samples', text: 'Holding a sample next to a slab is the quickest way to know if they work together.' },
  { title: 'Sink and cooktop details', text: 'If you have chosen them, the model names help us plan the cut-outs.' },
];

export default function VisitPage() {
  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='pt-16 sm:pt-20 focus:outline-none'>
        <VisitShowroom id='visit-details' showPageLink={false} headingLevel='h1' />
        <section className='max-w-5xl mx-auto px-6 lg:px-8 py-20'>
          <h2 className='font-display text-3xl md:text-4xl font-light text-foreground mb-3'>What to bring</h2>
          <p className='text-foreground-muted mb-10'>None of this is required. Come as you are and we&rsquo;ll help you work it out.</p>
          <div className='grid sm:grid-cols-2 gap-5'>
            {BRING.map((b) => (
              <div key={b.title} className='rounded-xl border border-border bg-white/70 p-6'>
                <h3 className='font-semibold text-foreground mb-1.5'>{b.title}</h3>
                <p className='text-sm text-foreground-muted leading-relaxed'>{b.text}</p>
              </div>
            ))}
          </div>
          <p className='mt-12 text-foreground-muted'>
            Want a rough idea of cost first?{' '}
            <Link href='/#quick-quote' className='text-gold hover:underline'>
              Get a ballpark price
            </Link>{' '}
            or{' '}
            <Link href='/catalog' className='text-gold hover:underline'>
              browse the materials
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
