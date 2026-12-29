'use client';

import { useState } from 'react';
import HoneypotField, { HONEYPOT_NAME, honeypotValue } from '@/components/HoneypotField';

const inputClass = 'w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

/** For people who can't use WhatsApp. Lands in Leads like the contact form. */
export default function SupportForm() {
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setState('sending');
    try {
      const res = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, subject: 'Help request', [HONEYPOT_NAME]: honeypotValue(e.currentTarget as HTMLFormElement) }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'That didn’t send. Please call us instead.');
      setState('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That didn’t send. Please call us instead.');
      setState('idle');
    }
  };

  if (state === 'sent')
    return (
      <p role='status' className='rounded-xl bg-surface-2 p-6 text-center text-foreground'>
        Thanks, we have your message and will call you back.
      </p>
    );

  return (
    <form onSubmit={submit} className='relative space-y-3'>
      <HoneypotField />
      <div className='grid gap-3 sm:grid-cols-2'>
        <input required aria-label='Your name' placeholder='Your name' autoComplete='name' value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
        <input required aria-label='Phone number' placeholder='Phone number' autoComplete='tel' inputMode='tel' value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
      </div>
      <textarea required aria-label='How can we help?' placeholder='How can we help?' rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={inputClass} />
      {error && (
        <p role='alert' className='text-sm text-red-700'>
          {error}
        </p>
      )}
      <button type='submit' disabled={state === 'sending'} className='rounded-lg border border-foreground px-6 py-3 font-semibold text-foreground hover:bg-foreground hover:text-white disabled:opacity-60 transition-colors'>
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
