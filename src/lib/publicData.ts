import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { adminDb } from './firebaseAdmin';
import { isBlogPostPubliclyVisible, mapBlogPost, mapInvoice, mapJob, mapProduct, mapProject, mapPromotion, mapTestimonial } from './firestore';
import { customerInvoiceIsAvailable } from './money';
import { cleanSettings, EMPTY_SETTINGS, type SiteSettings } from './siteSettings';
import type { BlogPost, Invoice, Job, Product, Project, Promotion, Testimonial } from '@/types';

/**
 * Everything the public site reads. Each list is read once and kept until an
 * admin save clears its tag (see /api/admin/revalidate-content). The one-day
 * limit is only a safety net.
 */
const DAY = 86_400;
export type ContentTag = 'products' | 'projects' | 'promotions' | 'blog' | 'testimonials' | 'settings';

const list = <T>(tag: ContentTag, field: string, value: string | boolean, map: (id: string, data: Record<string, unknown>) => T, collection: string = tag) =>
  cache(
    unstable_cache(
      async (): Promise<T[]> => {
        // No keys means a build or a preview without a database.
        if (!process.env.FIREBASE_PROJECT_ID) return [];
        const snap = await adminDb.collection(collection).where(field, '==', value).get();
        if (process.env.DB_LOG) console.log(`[db] ${collection} ${snap.size}`);
        return snap.docs.map((d) => map(d.id, d.data()));
      },
      ['public-v1', tag, process.env.FIREBASE_PROJECT_ID ?? 'none'],
      { tags: [tag], revalidate: DAY },
    ),
  );

const newest = <T extends { createdAt: number }>(a: T, b: T) => b.createdAt - a.createdAt;
const ranked = (a: { rankOrder?: number }, b: { rankOrder?: number }) => (a.rankOrder ?? Infinity) - (b.rankOrder ?? Infinity) || 0;

const products = list('products', 'visibility', 'public', mapProduct);
export const getPublicProducts = async (): Promise<Product[]> => (await products()).filter((p) => !p.hidden && !p.deleted).sort(newest);
export const getPublicProduct = async (slug: string) => (await getPublicProducts()).find((p) => p.slug === slug || p.id === slug) ?? null;

const projects = cache(
  unstable_cache(
    async (): Promise<Project[]> => {
      if (!process.env.FIREBASE_PROJECT_ID) return [];
      const snap = await adminDb.collection('projects').get();
      if (process.env.DB_LOG) console.log(`[db] projects ${snap.size}`);
      return snap.docs.map((d) => {
        // Customer job links and values stay private.
        const { linkedJobIds: _ids, linkedJobNumbers: _numbers, linkedJobStatuses: _statuses, linkedJobValueTTD: _value, ...shown } = mapProject(d.id, d.data());
        return shown;
      });
    },
    ['public-v1', 'projects', process.env.FIREBASE_PROJECT_ID ?? 'none'],
    { tags: ['projects'], revalidate: DAY },
  ),
);
export const getPublicProjects = async () => (await projects()).sort(newest);
export const getPublicProject = async (id: string) => (await projects()).find((p) => p.id === id) ?? null;

const promotions = list('promotions', 'active', true, mapPromotion);
export const getPublicPromotions = async (): Promise<Promotion[]> => (await promotions()).filter((p) => !p.expiresAt || p.expiresAt >= Date.now()).sort(newest);

const posts = list('blog', 'status', 'published', mapBlogPost, 'blog_posts');
export const getPublicPosts = async (): Promise<BlogPost[]> =>
  (await posts()).filter((p) => isBlogPostPubliclyVisible(p)).sort((a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt));
export const getPublicPost = async (slug: string) => (await getPublicPosts()).find((p) => p.slug === slug) ?? null;
export const getFeaturedPosts = async (count: number) => (await getPublicPosts()).filter((p) => p.featured).sort(ranked).slice(0, count);

/** Only what the site shows. Emails, job links and invitations stay private. */
const testimonials = list('testimonials', 'status', 'approved', (id, data): Testimonial => {
  const { clientEmail: _email, linkedJobId: _job, invitationToken: _token, ...shown } = mapTestimonial(id, data) as Testimonial & { invitationToken?: string };
  return shown as Testimonial;
});
export const getPublicTestimonials = async () =>
  (await testimonials())
    .filter((t) => !t.hidden)
    .sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity) || (b.reviewDate ?? b.approvedAt ?? b.createdAt) - (a.reviewDate ?? a.approvedAt ?? a.createdAt));

/** A customer's quote or invoice, only with the secret link they were sent. Never cached. */
export const getJobByToken = cache(async (id: string, token: string): Promise<Job | null> => {
  if (!id || id.includes('/') || !token) return null;
  const snap = await adminDb.collection('jobs').doc(id).get();
  if (!snap.exists) return null;
  const job = mapJob(snap.id, snap.data());
  const [a, b] = [Buffer.from(String(job.accessToken ?? '')), Buffer.from(token)];
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b) ? job : null;
});

export interface CustomerInvoiceView {
  job: Job;
  invoice: Invoice | null;
}

/** Customer invoice view. Uses the job invoice number when present, otherwise a linked invoice created from the job. */
export const getCustomerInvoiceByToken = cache(async (id: string, token: string): Promise<CustomerInvoiceView | null> => {
  const job = await getJobByToken(id, token);
  if (!job) return null;

  const snap = await adminDb.collection('invoices').where('linkedJobId', '==', id).limit(10).get();
  const invoices = snap.docs.map((d) => mapInvoice(d.id, d.data())).filter((invoice: Invoice) => invoice.status !== 'cancelled');
  const latest = invoices.sort((a, b) => b.issuedAt - a.issuedAt)[0] ?? null;

  if (!job.invoiceNumber && (!customerInvoiceIsAvailable(job, invoices.length) || !latest)) return null;
  if (!job.invoiceNumber && !latest) return null;

  return {
    job: latest
      ? {
          ...job,
          invoiceNumber: job.invoiceNumber ?? latest.invoiceNumber,
          invoicedAt: job.invoicedAt ?? latest.issuedAt,
          paymentDueDate: job.paymentDueDate ?? latest.dueAt,
        }
      : job,
    invoice: latest,
  };
});

/** The owner's site settings (Google review link, support questions). */
export const getSiteSettings = cache(
  unstable_cache(
    async (): Promise<SiteSettings> => {
      if (!process.env.FIREBASE_PROJECT_ID) return EMPTY_SETTINGS;
      const snap = await adminDb.collection('site_settings').doc('public').get();
      return snap.exists ? cleanSettings(snap.data()) : EMPTY_SETTINGS;
    },
    ['public-v1', 'settings', process.env.FIREBASE_PROJECT_ID ?? 'none'],
    { tags: ['settings'], revalidate: DAY },
  ),
);
