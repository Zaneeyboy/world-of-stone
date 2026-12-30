import 'server-only';
import { unstable_cache } from 'next/cache';
import { absoluteUrl, SHARE_IMAGE } from './config';

/** Looks the photo up once a day, because a missing one gives a link no picture at all. */
const loads = unstable_cache(
  async (url: string) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), cache: 'no-store' });
    await res.body?.cancel();
    return res.ok && (res.headers.get('content-type') ?? '').startsWith('image/');
  },
  ['share-photo-v1'],
  { revalidate: 86_400 },
);

/** A photo cropped for sharing, or the site's own picture when there isn't one that works. */
export async function shareImage(photo?: string | null, alt?: string, fallbackPath?: string) {
  // A generated card (stone + name) when there's no working photo, otherwise the site's own picture.
  const fallback = fallbackPath ? { url: absoluteUrl(fallbackPath), width: 1200, height: 630, alt, type: 'image/png' } : SHARE_IMAGE;
  if (!photo) return fallback;
  const ours = photo.includes('imagedelivery.net');
  // WhatsApp skips heavy pictures and some apps can't read newer formats, so ask for a small JPEG.
  const url = ours ? `${photo.split('/').slice(0, 5).join('/')}/w=1200,h=630,fit=cover,q=80,format=jpeg` : photo;
  if (url === SHARE_IMAGE.url || !(await loads(url).catch(() => false))) return fallback;
  return ours ? { url, width: 1200, height: 630, alt, type: 'image/jpeg' } : { url, alt };
}
