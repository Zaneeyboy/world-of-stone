'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { HiArrowLeft, HiChevronLeft, HiChevronRight, HiCloudDownload, HiSearch, HiX } from 'react-icons/hi';
import type { ShowroomStone } from '@/lib/showroom';

type SaveState = { status: 'idle' } | { status: 'saving'; done: number; total: number } | { status: 'saved'; total: number } | { status: 'unsupported' };

/**
 * Full-screen materials browser for showing customers in the workshop on a phone or tablet.
 * Big photos, simple filters, no prices. "Save for no signal" keeps every photo on the device.
 */
export default function ShowroomClient({ stones }: { stones: ShowroomStone[] }) {
  const [query, setQuery] = useState('');
  const [material, setMaterial] = useState('All');
  const [openId, setOpenId] = useState<string | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [save, setSave] = useState<SaveState>({ status: 'idle' });
  const [online, setOnline] = useState(true);

  const materials = useMemo(() => ['All', ...Array.from(new Set(stones.map((s) => s.material))).sort()], [stones]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stones.filter(
      (s) => (material === 'All' || s.material === material) && (!q || [s.name, s.color, s.material, s.finish, ...s.features].join(' ').toLowerCase().includes(q)),
    );
  }, [stones, query, material]);
  const open = stones.find((s) => s.id === openId) ?? null;

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      const d = e.data ?? {};
      if (d.type === 'SAVE_PROGRESS') setSave({ status: 'saving', done: d.done, total: d.total });
      if (d.type === 'SAVE_DONE') setSave({ status: 'saved', total: d.total });
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null);
      if (e.key === 'ArrowRight') setPhotoIdx((i) => (i + 1) % Math.max(open.photos.length, 1));
      if (e.key === 'ArrowLeft') setPhotoIdx((i) => (i - 1 + open.photos.length) % Math.max(open.photos.length, 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const saveForNoSignal = async () => {
    if (!('serviceWorker' in navigator)) return setSave({ status: 'unsupported' });
    const reg = await navigator.serviceWorker.ready.catch(() => null);
    if (!reg?.active) return setSave({ status: 'unsupported' });
    const photos = stones.flatMap((s) => s.photos);
    setSave({ status: 'saving', done: 0, total: photos.length + 1 });
    reg.active.postMessage({ type: 'SAVE_OFFLINE', pages: ['/showroom'], photos });
  };

  const openStone = (id: string) => {
    setOpenId(id);
    setPhotoIdx(0);
  };

  return (
    <div className='min-h-screen bg-[#0b0b0b] text-white'>
      <header className='sticky top-0 z-20 bg-[#0b0b0b]/95 backdrop-blur border-b border-white/10'>
        <div className='max-w-6xl mx-auto px-4 pt-4 pb-3 space-y-3'>
          <div className='flex items-center justify-between gap-3'>
            <Link href='/' className='flex items-center gap-2 text-sm text-white/60 hover:text-white'>
              <HiArrowLeft /> World of Stone
            </Link>
            <button
              type='button'
              onClick={saveForNoSignal}
              disabled={save.status === 'saving' || !online}
              className='inline-flex items-center gap-2 rounded-full border border-[#c9a45c]/60 px-4 py-2 text-sm text-[#e8cf98] disabled:opacity-60'
            >
              <HiCloudDownload />
              {save.status === 'saving'
                ? `Saving ${save.done} of ${save.total}`
                : save.status === 'saved'
                  ? 'Saved for no signal'
                  : save.status === 'unsupported'
                    ? 'Open from the home screen app to save'
                    : 'Save for no signal'}
            </button>
          </div>
          <h1 className='font-display text-4xl'>Our materials</h1>
          {!online && <p className='text-sm text-amber-300'>No signal. Showing the copy saved on this device.</p>}
          <label className='flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5'>
            <HiSearch className='text-white/50' />
            <input
              enterKeyHint='search'
              aria-label='Search materials'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search by name, colour or finish'
              className='w-full bg-transparent text-base outline-none placeholder:text-white/40'
            />
          </label>
          <div className='flex gap-2 overflow-x-auto pb-1 -mx-1 px-1'>
            {materials.map((m) => (
              <button
                key={m}
                type='button'
                onClick={() => setMaterial(m)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm ${material === m ? 'bg-[#c9a45c] text-black font-semibold' : 'bg-white/5 text-white/80'}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main id='main-content' tabIndex={-1} className='max-w-6xl mx-auto px-4 py-5 focus:outline-none'>
        {stones.length === 0 ? (
          <p className='py-20 text-center text-white/60'>No materials yet. Add stones with photos in the admin and they will show here.</p>
        ) : shown.length === 0 ? (
          <p className='py-20 text-center text-white/60'>No materials match that search.</p>
        ) : (
          <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3'>
            {shown.map((s) => (
              <button key={s.id} type='button' onClick={() => openStone(s.id)} className='group text-left rounded-2xl overflow-hidden bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a45c]'>
                <div className='aspect-square bg-white/10'>
                  {s.photos[0] ? (
                    // Plain img on purpose: one fixed address per photo, so the saved copy works with no signal.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.photos[0]} alt={s.name} loading='lazy' className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-105' />
                  ) : (
                    <div className='h-full w-full flex items-center justify-center text-xs text-white/40'>Photo coming</div>
                  )}
                </div>
                <div className='p-3'>
                  <p className='font-medium leading-tight'>{s.name}</p>
                  <p className='text-xs text-white/60 mt-0.5'>{[s.material, s.color].filter(Boolean).join(' · ')}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {open && (
        <div role='dialog' aria-modal='true' aria-label={open.name} className='fixed inset-0 z-50 bg-black flex flex-col'>
          <div className='relative flex-1 min-h-0 flex items-center justify-center bg-black'>
            {open.photos[photoIdx] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={open.photos[photoIdx]} alt={`${open.name}, photo ${photoIdx + 1}`} className='max-h-full max-w-full object-contain' />
            ) : (
              <p className='text-white/50'>Photo coming</p>
            )}
            <button type='button' onClick={() => setOpenId(null)} aria-label='Close' className='absolute top-4 right-4 rounded-full bg-black/60 p-3'>
              <HiX size={22} />
            </button>
            {open.photos.length > 1 && (
              <>
                <button type='button' aria-label='Previous photo' onClick={() => setPhotoIdx((i) => (i - 1 + open.photos.length) % open.photos.length)} className='absolute left-3 rounded-full bg-black/60 p-3'>
                  <HiChevronLeft size={24} />
                </button>
                <button type='button' aria-label='Next photo' onClick={() => setPhotoIdx((i) => (i + 1) % open.photos.length)} className='absolute right-3 rounded-full bg-black/60 p-3'>
                  <HiChevronRight size={24} />
                </button>
                <p className='absolute bottom-3 rounded-full bg-black/60 px-3 py-1 text-xs'>
                  {photoIdx + 1} / {open.photos.length}
                </p>
              </>
            )}
          </div>
          <div className='max-h-[45vh] overflow-y-auto bg-[#141414] px-5 py-4 space-y-3'>
            <div>
              <h2 className='font-display text-3xl'>{open.name}</h2>
              <p className='text-sm text-[#e8cf98]'>{[open.material, open.color, open.finish].filter(Boolean).join(' · ')}</p>
            </div>
            <dl className='grid grid-cols-2 gap-x-4 gap-y-2 text-sm'>
              {open.thicknessMm && (
                <div>
                  <dt className='text-white/50'>Thickness</dt>
                  <dd>{open.thicknessMm / 10} cm</dd>
                </div>
              )}
              {open.origin && (
                <div>
                  <dt className='text-white/50'>Origin</dt>
                  <dd>{open.origin}</dd>
                </div>
              )}
              {open.availability && (
                <div>
                  <dt className='text-white/50'>Availability</dt>
                  <dd>{open.availability}</dd>
                </div>
              )}
              {open.features.length > 0 && (
                <div>
                  <dt className='text-white/50'>Look</dt>
                  <dd>{open.features.join(', ')}</dd>
                </div>
              )}
            </dl>
            {open.description && <p className='text-sm text-white/80 leading-relaxed whitespace-pre-line'>{open.description}</p>}
            {open.care && (
              <p className='text-sm text-white/70'>
                <span className='text-white/50'>Care: </span>
                {open.care}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
