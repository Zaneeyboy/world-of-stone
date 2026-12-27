'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { AdminCard } from '@/components/admin/AdminCard';
import { AdminButton } from '@/components/admin/AdminButton';
import { AdminInput } from '@/components/admin/AdminInput';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import type { Testimonial } from '@/types';

const EMPTY = { clientName: '', rating: '5', reviewDate: '', reviewUrl: '', testimonialText: '' };

async function call(method: 'POST' | 'PATCH', body: unknown) {
  const headers = await getFirebaseAuthHeaders(true);
  const res = await fetch('/api/admin/testimonials/google', { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error || 'That didn’t save. Please try again.');
}

/**
 * Copy real reviews from Google into the site, and choose which approved reviews show and in what order.
 * No Google API: the admin pastes the name, stars, words and link from their Google Business Profile.
 */
export default function GoogleReviewsPanel({ testimonials, onChanged }: { testimonials: Testimonial[]; onChanged: () => void }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const approved = testimonials.filter((t) => t.status === 'approved');

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await call('POST', { ...form, rating: Number(form.rating) });
      toast.success('Review added to the site.');
      setForm(EMPTY);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That didn’t save.');
    } finally {
      setSaving(false);
    }
  };

  const patch = async (t: Testimonial, change: { hidden?: boolean; displayOrder?: number | null }) => {
    setBusyId(t.id);
    try {
      await call('PATCH', { id: t.id, ...change });
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That didn’t save.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminCard className='p-5 space-y-6'>
      <div>
        <h2 className='text-lg font-semibold text-admin-text-primary'>Reviews on the home page</h2>
        <p className='text-sm text-admin-text-secondary mt-1'>
          Copy real reviews from your Google Business Profile here. They show on the home page with a star rating. Set the &ldquo;Review us on Google&rdquo; link in{' '}
          <Link href='/admin/settings' className='underline'>
            Site settings
          </Link>
          .
        </p>
      </div>

      <form onSubmit={add} className='grid gap-3 md:grid-cols-2'>
        <AdminInput label='Reviewer name' required value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} placeholder='As it shows on Google' />
        <label className='block text-sm'>
          <span className='block font-medium text-admin-text-primary mb-1'>Stars</span>
          <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} className='w-full rounded-lg border border-admin-border bg-white px-3 py-2'>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {'★'.repeat(n)} ({n})
              </option>
            ))}
          </select>
        </label>
        <AdminInput label='Date of the review' type='date' value={form.reviewDate} onChange={(e) => setForm({ ...form, reviewDate: e.target.value })} />
        <AdminInput label='Link to the review (optional)' type='url' value={form.reviewUrl} onChange={(e) => setForm({ ...form, reviewUrl: e.target.value })} placeholder='https://maps.app.goo.gl/…' />
        <label className='block text-sm md:col-span-2'>
          <span className='block font-medium text-admin-text-primary mb-1'>What they wrote</span>
          <textarea rows={3} value={form.testimonialText} onChange={(e) => setForm({ ...form, testimonialText: e.target.value })} className='w-full rounded-lg border border-admin-border bg-white px-3 py-2' />
        </label>
        <div className='md:col-span-2'>
          <AdminButton type='submit' isLoading={saving}>
            Add review
          </AdminButton>
        </div>
      </form>

      {approved.length > 0 && (
        <div>
          <h3 className='text-sm font-semibold text-admin-text-primary mb-2'>Approved reviews ({approved.length})</h3>
          <p className='text-xs text-admin-text-secondary mb-3'>Lower numbers show first. Leave the number empty to sort by date.</p>
          <ul className='divide-y divide-admin-border-subtle rounded-lg border border-admin-border-subtle'>
            {approved.map((t) => (
              <li key={t.id} className='flex flex-wrap items-center gap-3 px-3 py-2 text-sm'>
                <span className='font-medium text-admin-text-primary min-w-32'>{t.clientName}</span>
                <span className='text-amber-500'>{'★'.repeat(t.rating ?? 0)}</span>
                <span className='text-xs text-admin-text-secondary'>{t.source === 'google' ? 'Google' : 'Website'}</span>
                <span className='ml-auto flex items-center gap-2'>
                  <input
                    aria-label={`Order for ${t.clientName}`}
                    type='number'
                    min={0}
                    max={999}
                    defaultValue={t.displayOrder ?? ''}
                    disabled={busyId === t.id}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      const next = v === '' ? null : Math.round(Number(v));
                      if (next !== (t.displayOrder ?? null) && (next === null || Number.isFinite(next))) void patch(t, { displayOrder: next });
                    }}
                    className='w-16 rounded border border-admin-border px-2 py-1'
                  />
                  <AdminButton size='sm' variant='secondary' disabled={busyId === t.id} onClick={() => void patch(t, { hidden: !t.hidden })}>
                    {t.hidden ? 'Show' : 'Hide'}
                  </AdminButton>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AdminCard>
  );
}
