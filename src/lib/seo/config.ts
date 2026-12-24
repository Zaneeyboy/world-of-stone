/** Used until the business has its own address. Set NEXT_PUBLIC_SITE_URL to change it everywhere. */
export const DEFAULT_SITE_URL = 'https://world-of-stone.vercel.app';

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(/\/$/, '');
}

export function absoluteUrl(path: string): string {
  return `${getSiteUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Empty until a working mailbox is set, so customers are never sent to someone else's domain. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() || process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || '';

/** The picture shown when a link is shared. Rename the file when it changes, because apps remember it by address. */
export const SHARE_IMAGE = { url: absoluteUrl('/share.jpg'), width: 1200, height: 630, alt: 'World of Stone, countertops in Trinidad and Tobago', type: 'image/jpeg' };
