import type { Testimonial } from '@/types';
import { cleanGoogleReviewUrl } from './siteSettings';
import { getSiteUrl } from './seo/config';

export interface ReviewInput {
  clientName: string;
  rating: number;
  testimonialText: string;
  reviewDate: number | null;
  reviewUrl: string;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Checks a Google review the admin typed in. Returns an error message or the cleaned review. */
export function cleanReviewInput(body: unknown): ReviewInput | string {
  const raw = (body ?? {}) as Record<string, unknown>;
  const clientName = str(raw.clientName, 120);
  const testimonialText = str(raw.testimonialText, 3000);
  const rating = Number(raw.rating);
  if (!clientName) return 'Add the reviewer’s name as it shows on Google.';
  if (!testimonialText) return 'Paste the review as it shows on Google.';
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Pick a star rating from 1 to 5.';
  const dateText = str(raw.reviewDate, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateText) ? Date.parse(`${dateText}T12:00:00Z`) : NaN;
  const urlText = str(raw.reviewUrl, 500);
  const reviewUrl = urlText ? cleanGoogleReviewUrl(urlText) : '';
  if (urlText && !reviewUrl) return 'The review link must be a Google link (google.com, g.page or maps.app.goo.gl).';
  return { clientName, rating, testimonialText, reviewDate: Number.isFinite(date) && date <= Date.now() + 86_400_000 ? date : null, reviewUrl };
}

/** Review and AggregateRating markup, built only from real approved entries that have a rating. */
export function buildReviewsJsonLd(items: Testimonial[]) {
  const rated = items.filter((t) => typeof t.rating === 'number' && t.rating >= 1 && t.rating <= 5);
  if (rated.length === 0) return null;
  const average = rated.reduce((sum, t) => sum + (t.rating as number), 0) / rated.length;
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${getSiteUrl()}#local-business`,
    name: 'World of Stone',
    aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round(average * 10) / 10, reviewCount: rated.length, bestRating: 5, worstRating: 1 },
    review: rated.slice(0, 10).map((t) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: t.clientName },
      reviewRating: { '@type': 'Rating', ratingValue: t.rating, bestRating: 5, worstRating: 1 },
      ...(t.testimonialText ? { reviewBody: t.testimonialText } : {}),
      ...(t.reviewDate || t.approvedAt ? { datePublished: new Date((t.reviewDate ?? t.approvedAt) as number).toISOString().slice(0, 10) } : {}),
    })),
  };
}

/** JSON for a script tag, with < escaped so review text can't close the tag. */
export const safeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
