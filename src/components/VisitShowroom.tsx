import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa';
import { HiArrowRight, HiClock, HiLocationMarker, HiPhone } from 'react-icons/hi';
import { DIRECT_PHONE_NUMBER, WHATSAPP_NUMBER, whatsappLink } from '@/lib/contact';
import { SHOWROOM_ADDRESS, SHOWROOM_HOURS, SHOWROOM_MAPS_URL } from '@/lib/siteFacts';

export const VISIT_MESSAGE = "Hi, I'd like to come in to the showroom to see some stone. When is a good time?";

/**
 * The main ask of the whole site: come to the workshop and see the slabs in person.
 * Used on the home page and on /visit.
 */
export default function VisitShowroom({ id = 'visit', showPageLink = true, headingLevel = 'h2' }: { id?: string; showPageLink?: boolean; headingLevel?: 'h1' | 'h2' }) {
  const Heading = headingLevel;
  return (
    <section id={id} className='scroll-mt-20 bg-[#141210] text-white'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8 py-20 md:py-28 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-20 items-center'>
        <div>
          <div className='h-1 w-10 bg-gold mb-7 rounded-full' />
          <p className='text-sm font-semibold text-gold uppercase tracking-[0.24em] mb-4'>Visit the showroom</p>
          <Heading className='font-display text-4xl md:text-5xl lg:text-6xl font-light leading-[1.08] mb-6'>
            Photos can&rsquo;t show you <span className='italic text-gold'>stone</span>. Come and see it.
          </Heading>
          <p className='text-lg text-white/75 leading-relaxed max-w-xl mb-8'>
            Every slab is different. Walk through our Cunupia showroom, run your hand over the finishes, see the colours in daylight and pick the exact piece that goes in your home. Then
            talk it through with the people who will cut and install it.
          </p>
          <div className='flex flex-col sm:flex-row gap-3 pr-20 sm:pr-0'>
            <a
              href={SHOWROOM_MAPS_URL}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center justify-center gap-2 px-7 py-4 bg-gold hover:bg-[#b95f1d] text-white font-semibold rounded-lg transition-colors'
            >
              <HiLocationMarker size={18} />
              Get directions
            </a>
            <a
              href={whatsappLink(VISIT_MESSAGE)}
              target='_blank'
              rel='noopener noreferrer'
              data-wa={WHATSAPP_NUMBER}
              className='inline-flex items-center justify-center gap-2 px-7 py-4 bg-[#25D366] hover:bg-[#22c35e] text-white font-semibold rounded-lg transition-colors'
            >
              <FaWhatsapp size={18} />
              Plan my visit
            </a>
            <a
              href={`tel:+${DIRECT_PHONE_NUMBER.replace(/\D/g, '')}`}
              className='inline-flex items-center justify-center gap-2 px-7 py-4 border border-white/25 hover:border-white/50 text-white font-semibold rounded-lg transition-colors'
            >
              <HiPhone size={18} />
              Call
            </a>
          </div>
        </div>

        <div className='rounded-2xl border border-white/10 bg-white/[0.04] p-7 md:p-9 space-y-7'>
          <div className='flex gap-4'>
            <HiLocationMarker className='text-gold shrink-0 mt-1' size={22} />
            <div>
              <p className='text-xs uppercase tracking-[0.18em] text-white/50 mb-1'>Workshop and showroom</p>
              <a href={SHOWROOM_MAPS_URL} target='_blank' rel='noopener noreferrer' className='text-lg hover:text-gold transition-colors'>
                {SHOWROOM_ADDRESS}
              </a>
            </div>
          </div>
          <div className='flex gap-4'>
            <HiClock className='text-gold shrink-0 mt-1' size={22} />
            <div>
              <p className='text-xs uppercase tracking-[0.18em] text-white/50 mb-1'>Opening hours</p>
              <ul className='space-y-1 text-lg'>
                {SHOWROOM_HOURS.map((h) => (
                  <li key={h.days}>
                    <span className='text-white/70'>{h.days}:</span> {h.hours}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className='text-sm text-white/60 border-t border-white/10 pt-6'>
            Coming a long way? Send us a WhatsApp first and we&rsquo;ll make sure the right person is there to walk you through the slabs.
          </p>
          {showPageLink && (
            <Link href='/visit' className='inline-flex items-center gap-1.5 text-sm text-gold hover:text-[#e8cf98] transition-colors'>
              What to bring to your visit <HiArrowRight />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
