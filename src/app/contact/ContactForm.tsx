'use client';

import { SHOWROOM_ADDRESS, SHOWROOM_HOURS_SHORT, SHOWROOM_MAPS_URL } from '@/lib/siteFacts';
import { useState } from 'react';
import HoneypotField, { HONEYPOT_NAME, honeypotValue } from '@/components/HoneypotField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { FaWhatsapp } from 'react-icons/fa';
import { HiPhone, HiMail, HiLocationMarker } from 'react-icons/hi';
import { CONTACT_EMAIL } from '@/lib/seo/config';

import { WHATSAPP_NUMBER } from '@/lib/contact';
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';
const MAPS_URL = SHOWROOM_MAPS_URL;
const MAPS_EMBED_URL = process.env.NEXT_PUBLIC_MAPS_EMBED_URL ?? 'https://maps.google.com/maps?q=10.5712466,-61.4061419&z=17&output=embed';

interface FormState {
  name: string;
  phone: string;
  email: string;
  message: string;
  subject: string;
}

const defaultForm: FormState = {
  name: '',
  phone: '',
  email: '',
  message: '',
  subject: 'General Inquiry',
};

type ContactFormProps = {
  initialSubject?: string;
  initialMessage?: string;
};

export default function ContactForm({ initialSubject, initialMessage }: ContactFormProps) {
  const getInitialForm = (): FormState => ({
    ...defaultForm,
    subject: initialSubject ?? defaultForm.subject,
    message: initialMessage ?? defaultForm.message,
  });

  const [form, setForm] = useState<FormState>(getInitialForm);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success'>('idle');
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('sending');

    // Open WhatsApp in the same click, then wait for the lead save so a blocked
    // or failed request is not shown as sent.
    const waText = encodeURIComponent(
      `*New Inquiry — World of Stone*\n\nName: ${form.name}\nPhone: ${form.phone}\nEmail: ${form.email || '—'}\nSubject: ${form.subject}\n\n*Message:*\n${form.message}`,
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`, '_blank', 'noopener,noreferrer');

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, [HONEYPOT_NAME]: honeypotValue(e.currentTarget as HTMLFormElement) }),
        keepalive: true,
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'The website could not keep a copy of that message. Please send it on WhatsApp.');
      setStatus('success');
      setTimeout(() => {
        setForm(getInitialForm());
        setStatus('idle');
      }, 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The website could not keep a copy of that message. Please send it on WhatsApp.');
      setStatus('idle');
    }
  };

  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='page-enter focus:outline-none min-h-screen pt-24'>
        {/* Header */}
        <div className='border-b border-border bg-surface'>
          <div className='max-w-7xl mx-auto px-6 lg:px-8 py-16'>
            <div className='flex items-center gap-3 mb-3'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>Get in Touch</span>
            </div>
            <h1 className='font-display text-4xl md:text-5xl font-semibold mb-3'>Contact Us</h1>
            <p className='text-foreground-muted max-w-md text-sm leading-relaxed'>Request a quote, ask about materials, or plan your project — our team is ready to assist.</p>
          </div>
        </div>

        <div className='max-w-7xl mx-auto px-6 lg:px-8 py-16'>
          <div className='grid grid-cols-1 lg:grid-cols-5 gap-16'>
            {/* Contact info */}
            <div className='page-enter-late lg:col-span-2 flex flex-col gap-8'>
              <div>
                <h2 className='font-display text-2xl font-semibold mb-6'>Reach Us Directly</h2>

                {/* WhatsApp CTA */}
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi, I would like to inquire about stone materials.')}`}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex items-center gap-4 p-5 border border-[#25D366]/30 hover:border-[#25D366] bg-[#25D366]/5 hover:bg-[#25D366]/10 transition-all duration-200 mb-6 group'
                >
                  <div className='w-12 h-12 rounded-full bg-[#25D366] flex items-center justify-center shrink-0'>
                    <FaWhatsapp size={22} className='text-white' />
                  </div>
                  <div>
                    <p className='text-sm font-semibold group-hover:text-[#25D366] transition-colors'>Chat on WhatsApp</p>
                    <p className='text-xs text-foreground-muted'>Fastest way to reach us — typically reply within minutes</p>
                  </div>
                </a>

                {/* Other contacts */}
                <div className='space-y-4'>
                  <div className='flex items-start gap-3'>
                    <div className='w-8 h-8 border border-border flex items-center justify-center shrink-0 mt-0.5'>
                      <HiPhone size={14} className='text-gold' />
                    </div>
                    <div>
                      <p className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-0.5'>Phone</p>
                      <a href='tel:+18686204109' className='text-sm hover:text-gold transition-colors'>
                        +1 (868) 620-4109
                      </a>
                    </div>
                  </div>

                  {CONTACT_EMAIL && (
                  <div className='flex items-start gap-3'>
                    <div className='w-8 h-8 border border-border flex items-center justify-center shrink-0 mt-0.5'>
                      <HiMail size={14} className='text-gold' />
                    </div>
                    <div>
                      <p className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-0.5'>Email</p>
                      <a href={`mailto:${CONTACT_EMAIL}`} className='text-sm hover:text-gold transition-colors'>
                        {CONTACT_EMAIL}
                      </a>
                    </div>
                  </div>
                  )}

                  <div className='flex items-start gap-3'>
                    <div className='w-8 h-8 border border-border flex items-center justify-center shrink-0 mt-0.5'>
                      <HiLocationMarker size={14} className='text-gold' />
                    </div>
                    <div>
                      <p className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-0.5'>Location</p>
                      <a href={MAPS_URL} target='_blank' rel='noopener noreferrer' className='text-sm hover:text-gold transition-colors'>
                        {SHOWROOM_ADDRESS}
                      </a>
                      <p className='text-xs text-foreground-muted mt-0.5'>{SHOWROOM_HOURS_SHORT}</p>
                    </div>
                  </div>

                  <div className='flex items-start gap-3'>
                    <div className='w-8 h-8 border border-border flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold tracking-tight text-gold'>PC</div>
                    <div>
                      <p className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-0.5'>PocketCard</p>
                      <a href={POCKETCARD_URL} target='_blank' rel='noopener noreferrer' className='text-sm hover:text-gold transition-colors'>
                        Connect with World of Stone on PocketCard
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Map */}
              <div className='aspect-video border border-border overflow-hidden'>
                <iframe
                  src={MAPS_EMBED_URL}
                  width='100%'
                  height='100%'
                  style={{ border: 0 }}
                  allowFullScreen
                  loading='lazy'
                  referrerPolicy='no-referrer-when-downgrade'
                  title='World of Stone location'
                />
              </div>
            </div>

            {/* Form */}
            <div className='page-enter-late lg:col-span-3'>
              <h2 className='font-display text-2xl font-semibold mb-6'>Send a Message</h2>

              <form onSubmit={handleSubmit} className='relative space-y-5 pr-16 sm:pr-0'>
                <HoneypotField />
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-5'>
                  <div>
                    <label htmlFor='contact-name' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>Your Name *</label>
                    <input
                      type='text'
                      id='contact-name'
                      name='name' autoComplete='name'
                      value={form.name}
                      onChange={handleChange}
                      required
                      placeholder='John Smith'
                      className='w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20'
                    />
                  </div>
                  <div>
                    <label htmlFor='contact-phone' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>Phone Number *</label>
                    <input
                      type='tel'
                      id='contact-phone'
                      name='phone' autoComplete='tel' inputMode='tel'
                      value={form.phone}
                      onChange={handleChange}
                      required
                      placeholder='+1 868 000 0000'
                      className='w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20'
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor='contact-email' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>Email Address</label>
                  <input
                    type='email'
                    id='contact-email'
                      name='email' autoComplete='email'
                    value={form.email}
                    onChange={handleChange}
                    placeholder='john@example.com'
                    className='w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20'
                  />
                </div>

                <div>
                  <label htmlFor='contact-subject' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>Subject</label>
                  <select
                    id='contact-subject'
                      name='subject'
                    value={form.subject}
                    onChange={handleChange}
                    className='w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20'
                  >
                    <option>General Inquiry</option>
                    <option>Request a Quote</option>
                    <option>Product Availability</option>
                    <option>Installation Query</option>
                    <option>Bulk Order</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor='contact-message' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>Message *</label>
                  <textarea
                    id='contact-message'
                      name='message'
                    value={form.message}
                    onChange={handleChange}
                    required
                    rows={5}
                    placeholder='Describe your project or inquiry...'
                    className='w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 resize-none'
                  />
                </div>

                <button
                  type='submit'
                  disabled={status === 'sending'}
                  className='w-full flex items-center justify-center gap-3 rounded-lg px-8 py-4 bg-gold hover:bg-gold-light text-white font-semibold transition-colors duration-200 text-sm tracking-wider uppercase disabled:opacity-60'
                >
                  {status === 'sending' ? (
                    <span className='flex items-center gap-2'>
                      <span className='w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin' />
                      Sending...
                    </span>
                  ) : status === 'success' ? (
                    '✓ Message Sent'
                  ) : (
                    <>
                      <FaWhatsapp size={18} />
                      Send Message
                    </>
                  )}
                </button>

                {error && (
                  <p role='alert' className='text-sm text-red-700 text-center'>
                    {error}
                  </p>
                )}

                <p className='text-[11px] text-foreground-muted text-center'>Your details will open WhatsApp pre-filled — just hit send for instant delivery.</p>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
