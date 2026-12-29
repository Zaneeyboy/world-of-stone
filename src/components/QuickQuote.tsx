'use client';

import { useEffect, useMemo, useState } from 'react';
import HoneypotField, { HONEYPOT_NAME, honeypotValue } from '@/components/HoneypotField';
import { FaWhatsapp } from 'react-icons/fa';
import { whatsappLink } from '@/lib/contact';
import { cleanSqFt, estimateRange, formatTTD, sqFtFromInches, type QuoteStone } from '@/lib/quickQuote';
import { ttDateInput } from '@/lib/ttDates';

type Mode = 'sqft' | 'inches';

const inputClass = 'w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';
const labelClass = 'block text-xs font-semibold uppercase tracking-[0.14em] text-foreground-muted mb-2';

/**
 * Ballpark price and free measure booking. The number comes only from the per-square-foot
 * rate the admin set on a stone; a stone without one shows "we'll price it for you".
 */
export default function QuickQuote({ stones }: { stones: QuoteStone[] }) {
  const [slug, setSlug] = useState('');
  const [mode, setMode] = useState<Mode>('inches');
  const [sqftInput, setSqftInput] = useState('');
  const [lengthIn, setLengthIn] = useState('');
  const [depthIn, setDepthIn] = useState('25.5');
  const [measure, setMeasure] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', location: '', preferredDate: '', preferredTime: 'any time', message: '' });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<null | 'quote' | 'measure'>(null);
  const [error, setError] = useState('');

  // A product page can link here with ?product=slug and #quick-quote, or ?measure=1.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get('product');
    if (wanted && stones.some((s) => s.slug === wanted)) setSlug(wanted);
    if (params.get('measure') === '1') setMeasure(true);
  }, [stones]);

  const stone = stones.find((s) => s.slug === slug);
  const rawSqft = mode === 'sqft' ? Number(sqftInput) || 0 : sqFtFromInches(Number(lengthIn), Number(depthIn));
  const sqft = cleanSqFt(rawSqft) ?? 0;
  const range = useMemo(() => (stone ? estimateRange(sqft, stone.pricePerSqFt) : null), [stone, sqft]);
  const pricedCount = stones.filter((s) => s.pricePerSqFt).length;
  const today = ttDateInput();

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trap = honeypotValue(e.currentTarget as HTMLFormElement);
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/quick-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, product: slug, sqft: sqft || undefined, measure, [HONEYPOT_NAME]: trap }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try WhatsApp instead.');
      setDone(measure ? 'measure' : 'quote');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try WhatsApp instead.');
    } finally {
      setSending(false);
    }
  };

  const waMessage = `Hi World of Stone, I'd like a price${stone ? ` for ${stone.name}` : ''}${sqft ? `, about ${sqft} sq ft` : ''}.`;

  return (
    <section id='quick-quote' className='scroll-mt-24 py-20 md:py-28 bg-surface border-t border-border'>
      <div className='max-w-6xl mx-auto px-6 lg:px-8 grid gap-12 lg:grid-cols-[1fr_1.15fr] items-start'>
        <div>
          <span className='text-xs font-semibold uppercase tracking-[0.2em] text-gold'>Quick quote</span>
          <h2 className='font-display text-4xl md:text-5xl text-foreground mt-3 leading-tight'>A ballpark price in a minute.</h2>
          <p className='text-foreground-muted mt-5 text-lg leading-relaxed'>Pick a stone, add your counter size, and see a rough price from the listed rate. When you’re ready, book a free measure and we’ll come to you for an exact quote.</p>
          <ul className='mt-8 space-y-3 text-sm text-foreground-muted'>
            <li className='flex gap-3'><span className='mt-1.5 h-1.5 w-1.5 rounded-full bg-gold shrink-0' />The ballpark uses the listed rate on each stone, which includes fabrication and installation. Edges, sink cut-outs and the exact size are confirmed at the measure.</li>
            <li className='flex gap-3'><span className='mt-1.5 h-1.5 w-1.5 rounded-full bg-gold shrink-0' />A standard kitchen counter is about 25½ inches deep.</li>
            <li className='flex gap-3'><span className='mt-1.5 h-1.5 w-1.5 rounded-full bg-gold shrink-0' />Prefer to talk? Message us on WhatsApp and send a photo or sketch.</li>
          </ul>
          <a href={whatsappLink(waMessage)} target='_blank' rel='noopener noreferrer' className='mt-8 inline-flex items-center gap-2 rounded-lg border border-[#25D366] px-5 py-3 text-sm font-semibold text-[#128C7E] hover:bg-[#25D366]/10 transition-colors'>
            <FaWhatsapp className='h-5 w-5' /> Ask on WhatsApp
          </a>
        </div>

        <div className='rounded-2xl border border-border bg-white p-6 md:p-8 shadow-[0_20px_60px_-30px_rgba(40,30,20,0.35)]'>
          {done ? (
            <div className='py-10 text-center' role='status'>
              <p className='font-display text-3xl text-foreground'>{done === 'measure' ? 'Your free measure is requested.' : 'Thanks, we have your details.'}</p>
              <p className='text-foreground-muted mt-3'>We’ll call or WhatsApp you to {done === 'measure' ? 'confirm the day and time' : 'talk through the price'}.</p>
              <a href={whatsappLink(waMessage)} target='_blank' rel='noopener noreferrer' className='mt-6 inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1ebe5a] transition-colors'>
                <FaWhatsapp className='h-5 w-5' /> Message us now
              </a>
            </div>
          ) : (
            <form onSubmit={submit} className='relative space-y-5'>
              <HoneypotField />
              <div>
                <label htmlFor='qq-stone' className={labelClass}>Stone</label>
                <select id='qq-stone' value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass}>
                  <option value=''>Not sure yet</option>
                  {stones.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name} · {s.materialLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className='flex items-center justify-between mb-2'>
                  <span className={labelClass + ' mb-0'}>Counter size</span>
                  <div className='flex rounded-md border border-border text-xs overflow-hidden' role='group' aria-label='Measure in'>
                    {(['inches', 'sqft'] as Mode[]).map((m) => (
                      <button key={m} type='button' onClick={() => setMode(m)} aria-pressed={mode === m} className={`px-3 py-1.5 ${mode === m ? 'bg-foreground text-white' : 'text-foreground-muted hover:text-foreground'}`}>
                        {m === 'inches' ? 'Inches' : 'Sq ft'}
                      </button>
                    ))}
                  </div>
                </div>
                {mode === 'inches' ? (
                  <div className='grid grid-cols-2 gap-3'>
                    <input aria-label='Total length in inches' inputMode='decimal' placeholder='Length (in)' value={lengthIn} onChange={(e) => setLengthIn(e.target.value)} className={inputClass} />
                    <input aria-label='Depth in inches' inputMode='decimal' placeholder='Depth (in)' value={depthIn} onChange={(e) => setDepthIn(e.target.value)} className={inputClass} />
                  </div>
                ) : (
                  <input aria-label='Area in square feet' inputMode='decimal' placeholder='e.g. 45' value={sqftInput} onChange={(e) => setSqftInput(e.target.value)} className={inputClass} />
                )}
                {rawSqft > 0 && sqft > 0 && <p className='mt-2 text-xs text-foreground-muted'>About {sqft} sq ft</p>}
                {rawSqft > 2000 && <p className='mt-2 text-xs text-red-700'>Please enter a size up to 2,000 sq ft, or message us for a larger job.</p>}
              </div>

              <div className='rounded-xl bg-surface-2 px-5 py-4 min-h-20 flex flex-col justify-center' aria-live='polite'>
                {range ? (
                  <>
                    <p className='text-xs uppercase tracking-[0.14em] text-foreground-muted'>Ballpark from the listed rate</p>
                    <p className='font-display text-3xl text-foreground mt-1'>
                      {formatTTD(range.low)} to {formatTTD(range.high)}
                    </p>
                  </>
                ) : stone && !stone.pricePerSqFt ? (
                  <p className='text-sm text-foreground-muted'>We price {stone.name} for each job. Send your details and we’ll get back to you with a price.</p>
                ) : pricedCount === 0 ? (
                  <p className='text-sm text-foreground-muted'>Send your details and we’ll get back to you with a price.</p>
                ) : (
                  <p className='text-sm text-foreground-muted'>Pick a stone and add a size to see a ballpark.</p>
                )}
              </div>

              <div className='grid gap-3 sm:grid-cols-2'>
                <input required aria-label='Your name' placeholder='Your name' autoComplete='name' value={form.name} onChange={set('name')} className={inputClass} />
                <input required aria-label='Phone or WhatsApp number' placeholder='Phone / WhatsApp' autoComplete='tel' inputMode='tel' value={form.phone} onChange={set('phone')} className={inputClass} />
                <input aria-label='Email (optional)' type='email' placeholder='Email (optional)' autoComplete='email' value={form.email} onChange={set('email')} className={inputClass} />
                <input aria-label='Area or town' placeholder='Area / town' value={form.location} onChange={set('location')} className={inputClass} />
              </div>

              <label className='flex items-start gap-3 rounded-xl border border-border px-4 py-3 cursor-pointer has-checked:border-gold has-checked:bg-gold/5'>
                <input type='checkbox' checked={measure} onChange={(e) => setMeasure(e.target.checked)} className='mt-1 h-4 w-4 accent-[#c7691f]' />
                <span>
                  <span className='block font-semibold text-foreground'>Book a free measure</span>
                  <span className='block text-sm text-foreground-muted'>We come to you, measure properly and give you an exact quote.</span>
                </span>
              </label>

              {measure && (
                <div className='grid gap-3 sm:grid-cols-2'>
                  <div>
                    <label htmlFor='qq-date' className={labelClass}>Preferred day</label>
                    <input id='qq-date' type='date' min={today} value={form.preferredDate} onChange={set('preferredDate')} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor='qq-time' className={labelClass}>Time</label>
                    <select id='qq-time' value={form.preferredTime} onChange={set('preferredTime')} className={inputClass}>
                      <option value='morning'>Morning</option>
                      <option value='afternoon'>Afternoon</option>
                      <option value='any time'>Any time</option>
                    </select>
                  </div>
                </div>
              )}

              <textarea aria-label='Anything else (optional)' placeholder='Anything else? Kitchen, bathroom, edges you like…' rows={3} value={form.message} onChange={set('message')} className={inputClass} />

              {error && (
                <p role='alert' className='text-sm text-red-700'>
                  {error}
                </p>
              )}

              <button type='submit' disabled={sending} className='w-full rounded-lg bg-[#c7691f] px-6 py-4 font-semibold text-white hover:bg-[#b95f1d] disabled:opacity-60 transition-colors'>
                {sending ? 'Sending…' : measure ? 'Book my free measure' : 'Send me a price'}
              </button>
              <p className='text-xs text-center text-foreground-muted'>We only use your details to get back to you about this job.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
