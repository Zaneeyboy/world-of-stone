'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AdminShell from '@/components/admin/AdminShell';
import { AdminCard } from '@/components/admin/AdminCard';
import { AdminButton } from '@/components/admin/AdminButton';
import { AdminInput } from '@/components/admin/AdminInput';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import { SUGGESTED_FAQ, type FaqItem, type SiteSettings } from '@/lib/siteSettings';

export default function AdminSettingsPage() {
  return (
    <AdminShell title='Site settings'>
      <SettingsContent />
    </AdminShell>
  );
}

function SettingsContent() {
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');
  const [faq, setFaq] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const headers = await getFirebaseAuthHeaders(true);
        const res = await fetch('/api/admin/site-settings', { headers });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as SiteSettings;
        setGoogleReviewUrl(data.googleReviewUrl);
        // First time: start from suggested questions with empty answers.
        setFaq(data.faq.length ? data.faq : SUGGESTED_FAQ.map((f) => ({ ...f })));
        setLoaded(true);
      } catch {
        toast.error('Could not load the settings.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    if (!loaded) return;
    setSaving(true);
    try {
      const headers = await getFirebaseAuthHeaders(true);
      const res = await fetch('/api/admin/site-settings', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ googleReviewUrl, faq }) });
      const data = (await res.json().catch(() => ({}))) as SiteSettings & { error?: string };
      if (!res.ok) throw new Error(data.error || 'That didn’t save.');
      setGoogleReviewUrl(data.googleReviewUrl);
      setFaq(data.faq);
      toast.success('Saved. The site updates in a moment.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That didn’t save.');
    } finally {
      setSaving(false);
    }
  };

  const update = (i: number, key: keyof FaqItem, value: string) => setFaq((list) => list.map((f, j) => (j === i ? { ...f, [key]: value } : f)));
  const move = (i: number, by: number) =>
    setFaq((list) => {
      const next = [...list];
      const j = i + by;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  if (loading) return <p className='text-admin-text-secondary'>Loading…</p>;
  if (!loaded) return <p className='text-admin-text-secondary'>Could not load the settings. Refresh the page and try again.</p>;

  return (
    <div className='space-y-6 max-w-3xl'>
      <div>
        <h1 className='text-3xl font-bold text-admin-text-primary mb-1'>Site settings</h1>
        <p className='text-admin-text-secondary'>Small things on the public site that you can change yourself.</p>
      </div>

      <AdminCard className='p-5 space-y-3'>
        <h2 className='text-lg font-semibold text-admin-text-primary'>Google review link</h2>
        <p className='text-sm text-admin-text-secondary'>
          In your Google Business Profile, choose &ldquo;Ask for reviews&rdquo; and copy the link. When it&rsquo;s here, a &ldquo;Review us on Google&rdquo; button shows next to your reviews. Leave it empty to hide the button.
        </p>
        <AdminInput label='Link' type='url' value={googleReviewUrl} onChange={(e) => setGoogleReviewUrl(e.target.value)} placeholder='https://g.page/r/…/review' />
      </AdminCard>

      <AdminCard className='p-5 space-y-4'>
        <div>
          <h2 className='text-lg font-semibold text-admin-text-primary'>Support page questions</h2>
          <p className='text-sm text-admin-text-secondary'>These show on the Help page under the WhatsApp button. A question only shows once it has an answer, so write each answer in your own words.</p>
        </div>
        {faq.map((item, i) => (
          <div key={i} className='rounded-lg border border-admin-border-subtle p-3 space-y-2'>
            <AdminInput label={`Question ${i + 1}`} value={item.q} onChange={(e) => update(i, 'q', e.target.value)} />
            <label className='block text-sm'>
              <span className='block font-medium text-admin-text-primary mb-1'>Answer {item.a.trim() ? '' : <span className='text-amber-600 font-normal'>(not shown until you write one)</span>}</span>
              <textarea rows={3} value={item.a} onChange={(e) => update(i, 'a', e.target.value)} className='w-full rounded-lg border border-admin-border bg-white px-3 py-2' />
            </label>
            <div className='flex gap-2'>
              <AdminButton size='sm' variant='secondary' onClick={() => move(i, -1)} disabled={i === 0}>
                Up
              </AdminButton>
              <AdminButton size='sm' variant='secondary' onClick={() => move(i, 1)} disabled={i === faq.length - 1}>
                Down
              </AdminButton>
              <AdminButton size='sm' variant='danger' onClick={() => setFaq((list) => list.filter((_, j) => j !== i))}>
                Remove
              </AdminButton>
            </div>
          </div>
        ))}
        <AdminButton variant='secondary' onClick={() => setFaq((list) => [...list, { q: '', a: '' }])} disabled={faq.length >= 30}>
          Add a question
        </AdminButton>
      </AdminCard>

      <AdminButton onClick={() => void save()} isLoading={saving}>
        Save settings
      </AdminButton>
    </div>
  );
}
