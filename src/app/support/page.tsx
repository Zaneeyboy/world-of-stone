import type { Metadata } from 'next';
import { FaWhatsapp } from 'react-icons/fa';
import { HiPhone } from 'react-icons/hi';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SupportForm from './SupportForm';
import { getSiteSettings } from '@/lib/publicData';
import { DIRECT_PHONE_NUMBER, phoneDigits, whatsappLink } from '@/lib/contact';
import { absoluteUrl } from '@/lib/seo/config';
import { safeJsonLd } from '@/lib/reviews';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Help',
  description: 'Questions about your countertop, a quote or an installation? Message World of Stone on WhatsApp and we will get back to you.',
  alternates: { canonical: absoluteUrl('/support') },
  openGraph: {
    title: 'Help from World of Stone',
    description: 'Message us on WhatsApp about your countertop, quote or installation.',
    url: absoluteUrl('/support'),
    images: [{ url: absoluteUrl('/og/support'), width: 1200, height: 630, type: 'image/png', alt: 'World of Stone help' }],
  },
};

const PREFILLED = 'Hi World of Stone, I need some help with ';

export default async function SupportPage() {
  const settings = await getSiteSettings();
  const answered = settings.faq.filter((f) => f.q.trim() && f.a.trim());
  const faqJsonLd = answered.length
    ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: answered.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
    : null;

  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='bg-background focus:outline-none'>
        {faqJsonLd && <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />}
        <section className='pt-36 pb-16 px-6'>
          <div className='max-w-2xl mx-auto text-center'>
            <span className='text-xs font-semibold uppercase tracking-[0.2em] text-gold'>Help</span>
            <h1 className='font-display text-5xl md:text-6xl text-foreground mt-3'>The quickest way to reach us is WhatsApp.</h1>
            <p className='text-lg text-foreground-muted mt-5'>Tap the button, tell us what you need, and send a photo if it helps. A real person from World of Stone will answer.</p>
            <a
              href={whatsappLink(PREFILLED)}
              target='_blank'
              rel='noopener noreferrer'
              className='mt-10 inline-flex w-full sm:w-auto items-center justify-center gap-3 rounded-2xl bg-[#25D366] px-10 py-6 text-xl font-semibold text-white shadow-lg hover:bg-[#1ebe5a] transition-colors'
            >
              <FaWhatsapp className='h-8 w-8' /> Message us on WhatsApp
            </a>
            <p className='mt-5 text-sm text-foreground-muted'>
              Rather talk?{' '}
              <a href={`tel:+${phoneDigits(DIRECT_PHONE_NUMBER)}`} className='inline-flex items-center gap-1 text-foreground underline underline-offset-4'>
                <HiPhone /> Call us
              </a>
            </p>
          </div>
        </section>

        {answered.length > 0 && (
          <section className='px-6 pb-16'>
            <div className='max-w-2xl mx-auto'>
              <h2 className='font-display text-3xl text-foreground mb-6'>Common questions</h2>
              <div className='divide-y divide-border rounded-2xl border border-border bg-white'>
                {answered.map((f) => (
                  <details key={f.q} className='group p-5'>
                    <summary className='flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-foreground'>
                      {f.q}
                      <span className='text-gold transition-transform group-open:rotate-45' aria-hidden='true'>
                        +
                      </span>
                    </summary>
                    <p className='mt-3 whitespace-pre-line text-foreground-muted leading-relaxed'>{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className='px-6 pb-24'>
          <div className='max-w-2xl mx-auto rounded-2xl border border-border bg-surface p-6 md:p-8'>
            <h2 className='font-display text-2xl text-foreground'>No WhatsApp? Leave a message</h2>
            <p className='text-sm text-foreground-muted mt-1 mb-5'>Give us your number and we&rsquo;ll call you back.</p>
            <SupportForm />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
