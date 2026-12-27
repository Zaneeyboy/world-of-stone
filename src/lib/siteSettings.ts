/**
 * Small settings the owner edits in the admin: the Google review link and the
 * support page questions. Stored in Firestore at site_settings/public and only
 * read or written by the server, so no database rules change is needed.
 */
export interface FaqItem {
  q: string;
  /** Empty until the owner writes it. Questions without an answer stay off the public page. */
  a: string;
}

export interface SiteSettings {
  googleReviewUrl: string;
  faq: FaqItem[];
}

/** Suggested questions with no answers. The owner fills them in; nothing here is a promise. */
export const SUGGESTED_FAQ: FaqItem[] = [
  { q: 'How do I get a price for my countertop?', a: '' },
  { q: 'Do you come and measure?', a: '' },
  { q: 'How long does a kitchen take from order to installation?', a: '' },
  { q: 'Is there a warranty on the stone or the installation?', a: '' },
  { q: 'How do I clean and care for my countertop?', a: '' },
  { q: 'Can I visit to see the slabs in person?', a: '' },
];

export const EMPTY_SETTINGS: SiteSettings = { googleReviewUrl: '', faq: [] };

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Only an https link on a Google domain counts as a Google review link. */
export function cleanGoogleReviewUrl(v: unknown): string {
  const raw = clip(v, 500);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const google = host === 'g.page' || host.endsWith('.g.page') || host === 'goo.gl' || host === 'maps.app.goo.gl' || /(^|\.)google\.[a-z.]+$/.test(host) || host === 'search.google.com';
    return url.protocol === 'https:' && google ? url.toString() : '';
  } catch {
    return '';
  }
}

export function cleanSettings(input: unknown): SiteSettings {
  const body = (input ?? {}) as Record<string, unknown>;
  const faq = Array.isArray(body.faq)
    ? body.faq
        .map((item) => ({ q: clip((item as FaqItem)?.q, 200), a: clip((item as FaqItem)?.a, 2000) }))
        .filter((item) => item.q)
        .slice(0, 30)
    : [];
  return { googleReviewUrl: cleanGoogleReviewUrl(body.googleReviewUrl), faq };
}
