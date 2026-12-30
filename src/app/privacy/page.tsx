import type { Metadata } from 'next';
import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { DIRECT_PHONE_NUMBER, phoneDigits, whatsappLink } from '@/lib/contact';
import { PRIVACY_APPROVED_ON } from '@/lib/siteFacts';
import { absoluteUrl } from '@/lib/seo/config';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What World of Stone does with the details you send through this website.',
  alternates: { canonical: absoluteUrl('/privacy') },
  // Kept out of search results until the wording has been approved (see siteFacts.ts).
  robots: PRIVACY_APPROVED_ON ? undefined : { index: false, follow: true },
};

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-TT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Written from what the site's forms and code actually collect (Dec 2026).
 * If a form gains or loses a field, update the matching section here.
 */
const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: 'What you send us',
    body: (
      <>
        <p>When you use a form on this site, we keep what you type:</p>
        <ul>
          <li>
            <strong>Contact form:</strong> your name, phone number, email address (if you give one), the subject you pick and your message.
          </li>
          <li>
            <strong>Help form:</strong> your name, phone number and message.
          </li>
          <li>
            <strong>Quick quote and free measure requests:</strong> your name, phone number, email address (if you give one), the area or town of the job, the stone you picked, the rough size of the countertop, the day and time you’d like us to come, and any note you add.
          </li>
          <li>
            <strong>Reviews you leave on our site:</strong> your name, email address, company (if you give one), a star rating, your review and any photos of the finished job you choose to add. Your email address is never shown on the site. If you open a review link we sent you, we also keep the job or project that link belongs to, so we can match the review to the work.
          </li>
        </ul>
        <p>If you message or call us instead, we see what WhatsApp or your phone shows us, such as your number and your messages.</p>
      </>
    ),
  },
  {
    title: 'What we use it for',
    body: (
      <ul>
        <li>To reply to you, work out a quote and arrange a visit to measure.</li>
        <li>To follow up on a quote you asked for, by phone or WhatsApp.</li>
        <li>If you become a customer, to prepare your quote, invoice and installation.</li>
        <li>To show your review on the site, once we have checked it.</li>
      </ul>
    ),
  },
  {
    title: 'What we count on the site',
    body: (
      <>
        <p>
          To see which stones people look at, the site counts things like a stone page being opened, a WhatsApp button being tapped or a page being shared. It also samples how fast pages load. These counts are not linked to your name, phone
          number or email address.
        </p>
        <p>
          To slow down spam, the site briefly uses the internet address your visit comes from. That address is not stored with your enquiry.
        </p>
        <p>
          Your browser keeps a small note of which offers you have already closed, so the same pop-up doesn’t keep coming back. After you send a review, it also keeps a short note of that, so the same browser cannot send too many in one day. Those notes stay on your device. The site uses no advertising cookies and doesn’t track you on other websites.
        </p>
        <p>The Contact page shows a Google Map of the workshop. Google’s own privacy policy applies to that map.</p>
      </>
    ),
  },
  {
    title: 'Who sees your details',
    body: (
      <>
        <p>Only the World of Stone team. We don’t sell or rent your details to anyone, and we don’t pass them on for marketing.</p>
        <p>To run the site we use a few trusted services that store or deliver information for us:</p>
        <ul>
          <li>Google Firebase, which stores form requests and our customer records.</li>
          <li>Cloudflare, which stores and delivers the photos on the site.</li>
          <li>Vercel, which hosts the website.</li>
          <li>Resend, which emails new enquiries to our team.</li>
        </ul>
        <p>When you tap a WhatsApp button you leave this site, and WhatsApp’s own privacy policy applies to your chat.</p>
      </>
    ),
  },
  {
    title: 'How long we keep it',
    body: <p>We keep enquiries and customer records for as long as we need them to look after your job and keep our business records. If you want something deleted, ask us and we will tell you what we can remove.</p>,
  },
  {
    title: 'Seeing, changing or deleting your details',
    body: <p>You can ask us what we hold about you, ask us to correct it, or ask us to delete it. The quickest way is to message us on WhatsApp or call us. We will reply and tell you what we can do.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='bg-background focus:outline-none'>
        <section className='pt-36 pb-20 px-6'>
          <div className='max-w-2xl mx-auto'>
            <span className='text-xs font-semibold uppercase tracking-[0.2em] text-gold'>Privacy</span>
            <h1 className='font-display text-5xl md:text-6xl text-foreground mt-3'>Your details, kept simple.</h1>
            <p className='text-lg text-foreground-muted mt-5'>This page explains what World of Stone does with the details you send through this website.</p>
            {PRIVACY_APPROVED_ON && <p className='text-sm text-foreground-muted mt-2'>Last updated {formatDate(PRIVACY_APPROVED_ON)}</p>}

            <div className='mt-12 space-y-10'>
              {SECTIONS.map((s) => (
                <section key={s.title}>
                  <h2 className='font-display text-3xl text-foreground mb-3'>{s.title}</h2>
                  <div className='space-y-3 text-foreground-muted leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_strong]:text-foreground [&_strong]:font-semibold'>{s.body}</div>
                </section>
              ))}
            </div>

            <div className='mt-14 rounded-2xl border border-border bg-white p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between'>
              <p className='text-foreground'>Questions about your details?</p>
              <div className='flex flex-wrap gap-3'>
                <a href={whatsappLink('Hi World of Stone, I have a question about my details.')} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white hover:bg-[#1ebe5a] transition-colors'>
                  <FaWhatsapp className='h-5 w-5' /> WhatsApp us
                </a>
                <a href={`tel:+${phoneDigits(DIRECT_PHONE_NUMBER)}`} className='inline-flex items-center rounded-xl border border-border px-5 py-3 font-medium text-foreground hover:border-gold transition-colors'>
                  Call us
                </a>
              </div>
            </div>
            <p className='mt-6 text-sm text-foreground-muted'>
              Looking for help with an order? Visit the <Link href='/support' className='underline underline-offset-4'>Help page</Link>.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
