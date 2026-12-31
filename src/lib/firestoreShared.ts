// Pure helpers shared by the admin pages (browser) and the admin data module (server).
// Nothing in here touches Firestore.
import type { Timestamp } from 'firebase-admin/firestore';
import { parseBlogContent } from './blogContent';
import type {
  Product,
  Project,
  Promotion,
  MaterialType,
  Job,
  JobStatus,
  Client,
  Lead,
  Invoice,
  InvoicePaymentRecord,
  InvoiceStatus,
  PaymentMethod,
  Testimonial,
  BlogPost,
  BlogPostStatus,
  BlogCategory,
} from '@/types';


// ─── Collections ───────────────────────────────────────────────────────────
export const PRODUCTS = 'products';
export const PROJECTS = 'projects';
export const PROMOTIONS = 'promotions';
export const JOBS = 'jobs';
export const CLIENTS = 'clients';
export const COUNTERS = 'counters';
export const ANALYTICS = 'analytics_events';
export const TESTIMONIALS = 'testimonials';
export const BLOG_POSTS = 'blog_posts';

// ─── Helpers ──────────────────────────────────────────────────────────────────
// Works for both the browser's and the server's Timestamp.
export function tsToMs(ts: Timestamp | number): number {
  return typeof ts === 'object' && ts !== null && 'toMillis' in ts ? ts.toMillis() : ts;
}

export function tsToMsOr(ts: Timestamp | number | undefined | null, fallback: number): number {
  if (ts == null) return fallback;
  return tsToMs(ts);
}

export function mapPromotion(id: string, data: Record<string, unknown>): Promotion {
  return {
    ...(data as Omit<Promotion, 'id' | 'createdAt' | 'expiresAt'>),
    id,
    createdAt: tsToMsOr(data.createdAt as Timestamp | number | undefined, Date.now()),
    expiresAt: data.expiresAt ? tsToMs(data.expiresAt as Timestamp | number) : undefined,
    productIds: Array.isArray(data.productIds) ? (data.productIds as string[]) : [],
    targetMaterialTypes: Array.isArray(data.targetMaterialTypes) ? (data.targetMaterialTypes as MaterialType[]) : [],
    targetPricingModes: Array.isArray(data.targetPricingModes) ? (data.targetPricingModes as Array<'sqft' | 'sheet' | 'unit' | 'any'>) : ['any'],
    discountType: typeof data.discountType === 'string' ? (data.discountType as Promotion['discountType']) : undefined,
    discountValue: typeof data.discountValue === 'number' ? data.discountValue : undefined,
    minLineAmountTTD: typeof data.minLineAmountTTD === 'number' ? data.minLineAmountTTD : undefined,
    popupMessage: typeof data.popupMessage === 'string' ? data.popupMessage : undefined,
  };
}

export function getLineItemPricingMode(item: Job['lineItems'][number]): 'sqft' | 'sheet' | 'unit' {
  if (typeof item.sqft === 'number' || typeof item.pricePerSqFt === 'number') return 'sqft';
  if (typeof item.sheets === 'number' || typeof item.pricePerSheet === 'number') return 'sheet';
  return 'unit';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProduct(id: string, data: any): Product {
  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
    viewCount: data.viewCount ?? 0,
    inquiryCount: data.inquiryCount ?? 0,
    shareCount: data.shareCount ?? 0,
    hidden: data.hidden ?? false,
    featured: data.featured ?? false,
    slug: data.slug ?? id,
    name: data.name ?? 'Untitled Material',
    description: data.description ?? '',
    color: data.color ?? '',
    colorTags: data.colorTags ?? [],
    useCases: data.useCases ?? [],
    visibility: data.visibility ?? 'public', // Default to public for backward compat
    categories: data.categories ?? [],
    tags: data.tags ?? [],
    images: data.images ?? [],
  } as Product;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProject(id: string, data: any): Project {
  const now = Date.now();
  return {
    ...data,
    id,
    title: data.title ?? 'Untitled Project',
    description: data.description ?? '',
    category: data.category ?? 'other',
    images: data.images ?? [],
    beforeImages: data.beforeImages ?? [],
    linkedMaterialIds: data.linkedMaterialIds ?? [],
    linkedMaterialNames: data.linkedMaterialNames ?? [],
    linkedJobIds: data.linkedJobIds ?? [],
    linkedJobNumbers: data.linkedJobNumbers ?? [],
    linkedJobStatuses: data.linkedJobStatuses ?? [],
    linkedJobValueTTD: data.linkedJobValueTTD ?? 0,
    materialTypes: data.materialTypes ?? [],
    materialUses: data.materialUses ?? [],
    colors: data.colors ?? [],
    createdAt: tsToMsOr(data.createdAt, now),
    completedAt: data.completedAt ? tsToMs(data.completedAt) : undefined,
  } as Project;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapBlogPost(id: string, data: any): BlogPost {
  return {
    id,
    title: data.title ?? 'Untitled Post',
    slug: data.slug ?? id,
    excerpt: data.excerpt ?? '',
    body: data.body ?? '',
    status: (data.status ?? 'draft') as BlogPostStatus,
    featured: data.featured ?? false,
    category: (data.category ?? 'other') as BlogCategory,
    tags: data.tags ?? [],
    keywords: data.keywords ?? [],
    featuredImage: data.featuredImage ?? '',
    featuredImageAlt: data.featuredImageAlt ?? '',
    socialImage: data.socialImage ?? data.featuredImage ?? '',
    socialImageAlt: data.socialImageAlt ?? data.featuredImageAlt ?? '',
    socialTitle: data.socialTitle ?? '',
    socialDescription: data.socialDescription ?? '',
    metaDescription: data.metaDescription ?? '',
    authorName: data.authorName ?? 'World of Stone',
    publishedAt: data.publishedAt ? tsToMs(data.publishedAt) : undefined,
    scheduledFor: data.scheduledFor ? tsToMs(data.scheduledFor) : undefined,
    archivedAt: data.archivedAt ? tsToMs(data.archivedAt) : undefined,
    rankOrder: data.rankOrder,
    viewCount: data.viewCount ?? 0,
    clickCount: data.clickCount ?? 0,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
  };
}

export function isBlogPostPubliclyVisible(post: Pick<BlogPost, 'status' | 'scheduledFor'>, now = Date.now()): boolean {
  if (post.status === 'published') return true;
  if (post.status === 'scheduled' && typeof post.scheduledFor === 'number' && post.scheduledFor <= now) return true;
  return false;
}

export interface PromotionApplicationResult {
  adjustedLineItems: Job['lineItems'];
  subtotalBeforeDiscountTTD: number;
  discountAmountTTD: number;
  totalAfterDiscountTTD: number;
  appliedPromotionIds: string[];
  appliedPromotionSummary: string[];
}

export function lineItemMatchesPromotion(item: Job['lineItems'][number], promotion: Promotion): boolean {
  const hasProductScope = (promotion.productIds ?? []).length > 0;
  const hasMaterialScope = (promotion.targetMaterialTypes ?? []).length > 0;

  const productMatch = hasProductScope ? !!item.materialId && (promotion.productIds ?? []).includes(item.materialId) : true;

  const materialName = `${item.materialName ?? ''}`.toLowerCase();
  const materialTypeMatch = hasMaterialScope
    ? (promotion.targetMaterialTypes ?? []).some((materialType) => {
        const normalizedType = materialType.replace(/_/g, ' ').toLowerCase();
        return materialName.includes(normalizedType);
      })
    : true;

  const hasPricingScope = (promotion.targetPricingModes ?? []).length > 0;
  const pricingMode = getLineItemPricingMode(item);
  const pricingModeMatch = hasPricingScope ? (promotion.targetPricingModes ?? []).includes('any') || (promotion.targetPricingModes ?? []).includes(pricingMode) : true;

  return productMatch && materialTypeMatch && pricingModeMatch;
}

export function resolvePromotionDiscount(lineAmountTTD: number, promotion: Promotion): number {
  if (!promotion.discountType || typeof promotion.discountValue !== 'number' || promotion.discountValue <= 0) {
    return 0;
  }

  if (promotion.minLineAmountTTD && lineAmountTTD < promotion.minLineAmountTTD) {
    return 0;
  }

  if (promotion.discountType === 'percent') {
    const percentage = Math.max(0, Math.min(100, promotion.discountValue));
    return (lineAmountTTD * percentage) / 100;
  }

  return Math.max(0, Math.min(lineAmountTTD, promotion.discountValue));
}

export function applyLineItemPromotions(lineItems: Job['lineItems'], promotions: Promotion[]): PromotionApplicationResult {
  const activeDiscountPromotions = promotions.filter((promotion) => promotion.active && typeof promotion.discountValue === 'number' && promotion.discountValue > 0 && !!promotion.discountType);

  const adjustedLineItems = lineItems.map((item) => {
    const originalLineTotalTTD = item.lineTotal;
    const eligiblePromotions = activeDiscountPromotions
      .filter((promotion) => lineItemMatchesPromotion(item, promotion))
      .map((promotion) => ({
        promotion,
        discountAmountTTD: resolvePromotionDiscount(originalLineTotalTTD, promotion),
      }))
      .filter((entry) => entry.discountAmountTTD > 0)
      .sort((a, b) => b.discountAmountTTD - a.discountAmountTTD);

    const best = eligiblePromotions[0];
    if (!best) {
      return {
        ...item,
        originalLineTotalTTD,
        discountAmountTTD: 0,
        appliedPromotionId: undefined,
        appliedPromotionTitle: undefined,
        lineTotal: originalLineTotalTTD,
      };
    }

    const discountAmountTTD = Math.max(0, Math.min(originalLineTotalTTD, best.discountAmountTTD));
    return {
      ...item,
      originalLineTotalTTD,
      discountAmountTTD,
      appliedPromotionId: best.promotion.id,
      appliedPromotionTitle: best.promotion.title,
      lineTotal: Math.max(0, originalLineTotalTTD - discountAmountTTD),
    };
  });

  const subtotalBeforeDiscountTTD = adjustedLineItems.reduce((sum, item) => sum + (item.originalLineTotalTTD ?? item.lineTotal), 0);
  const totalAfterDiscountTTD = adjustedLineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const discountAmountTTD = Math.max(0, subtotalBeforeDiscountTTD - totalAfterDiscountTTD);

  const byPromotion = new Map<string, { title: string; amount: number }>();
  for (const item of adjustedLineItems) {
    if (!item.appliedPromotionId || !item.discountAmountTTD) continue;
    const existing = byPromotion.get(item.appliedPromotionId) ?? { title: item.appliedPromotionTitle || 'Promotion', amount: 0 };
    existing.amount += item.discountAmountTTD;
    byPromotion.set(item.appliedPromotionId, existing);
  }

  const appliedPromotionIds = Array.from(byPromotion.keys());
  const appliedPromotionSummary = Array.from(byPromotion.entries()).map(([, entry]) => `${entry.title}: TTD ${entry.amount.toFixed(2)}`);

  return {
    adjustedLineItems,
    subtotalBeforeDiscountTTD,
    discountAmountTTD,
    totalAfterDiscountTTD,
    appliedPromotionIds,
    appliedPromotionSummary,
  };
}

export function assertBlogPublishReadiness(post: {
  status?: BlogPostStatus;
  title?: string;
  excerpt?: string;
  body?: string;
  featuredImage?: string;
  featuredImageAlt?: string;
  socialImage?: string;
  socialImageAlt?: string;
}): void {
  if (post.status !== 'published') return;

  const title = (post.title ?? '').trim();
  const excerpt = (post.excerpt ?? '').trim();
  const body = (post.body ?? '').trim();
  const featuredImage = (post.featuredImage ?? '').trim();
  const featuredImageAlt = (post.featuredImageAlt ?? '').trim();
  const socialImage = (post.socialImage ?? '').trim();
  const socialImageAlt = (post.socialImageAlt ?? '').trim();

  if (!title) throw new Error('Published blog posts require a title.');
  if (!excerpt) throw new Error('Published blog posts require an excerpt.');
  if (!body) throw new Error('Published blog posts require content.');

  if (socialImage && !socialImageAlt) {
    throw new Error('Published blog posts require alt text for the social image.');
  }

  if (!socialImage && featuredImage && !featuredImageAlt) {
    throw new Error('Published blog posts require alt text for the featured image when no social image is set.');
  }

  const blocks = parseBlogContent(body);
  const imageBlocksMissingAlt = blocks.some((block) => block.type === 'image' && (block.url ?? '').trim() && !(block.alt ?? '').trim());
  if (imageBlocksMissingAlt) {
    throw new Error('All in-body images must include alt text before publishing.');
  }
}

// ─── Slug generation ───────────────────────────────────────────────────────────
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// ─── Jobs ──────────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapJob(id: string, data: any): Job {
  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
    acceptedAt: data.acceptedAt ? tsToMs(data.acceptedAt) : undefined,
    completedAt: data.completedAt ? tsToMs(data.completedAt) : undefined,
    paidAt: data.paidAt ? tsToMs(data.paidAt) : undefined,
  } as Job;
}

export interface GenerateInvoiceOptions {
  termsDays: 7 | 14 | 30;
  vatPercent: number; // 0 or 12.5
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface DailyCount {
  date: string;
  count: number;
}

export interface BlogViewStats {
  totalViews: number;
  byPostId: Record<string, number>;
}

export interface WebVitalsSummary {
  totalEvents: number;
  byMetric: Record<string, { good: number; needsImprovement: number; poor: number; avgValue: number }>;
  byPage: Record<string, { total: number; poor: number }>;
}

export const dayStr = (daysAgo: number) => {
  const since = new Date();
  since.setDate(since.getDate() - daysAgo);
  return since.toISOString().slice(0, 10);
};

export interface RevenueMonth {
  month: string; // e.g. "Jan 2026"
  revenueTTD: number;
}

// ─── Clients ──────────────────────────────────────────────────────────────────

export // eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapClient(id: string, data: any): Client {
  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
  } as Client;
}

// ─── LEADS ────────────────────────────────────────────────────────────────────

export const LEADS = 'leads';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapLead(id: string, data: any): Lead {
  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    lastContactedAt: data.lastContactedAt ? tsToMs(data.lastContactedAt) : undefined,
    convertedAt: data.convertedAt ? tsToMs(data.convertedAt) : undefined,
    productIds: data.productIds ?? [],
    materialTypes: data.materialTypes ?? [],
    categories: data.categories ?? [],
    tags: data.tags ?? [],
    linkedJobIds: data.linkedJobIds ?? [],
    linkedProjectIds: data.linkedProjectIds ?? [],
  } as Lead;
}

// ─── INVOICES ─────────────────────────────────────────────────────────────────

export const INVOICES = 'invoices';

export const INVOICE_ELIGIBLE_STATUSES: JobStatus[] = ['accepted', 'in_progress', 'completed', 'invoiced'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapInvoice(id: string, data: any): Invoice {
  const paymentHistory = (data.paymentHistory ?? []) as InvoicePaymentRecord[];
  const amountPaidTTD = typeof data.amountPaidTTD === 'number' ? data.amountPaidTTD : paymentHistory.reduce((sum, payment) => sum + (payment.amountTTD || 0), 0);
  const balanceRemainingTTD = typeof data.balanceRemainingTTD === 'number' ? data.balanceRemainingTTD : Math.max(0, (data.totalTTD ?? 0) - amountPaidTTD);

  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
    issuedAt: tsToMs(data.issuedAt),
    dueAt: tsToMs(data.dueAt),
    paidAt: data.paidAt ? tsToMs(data.paidAt) : undefined,
    lineItems: data.lineItems ?? [],
    amountPaidTTD,
    balanceRemainingTTD,
    paymentHistory,
  } as Invoice;
}

export function mapJobLineItemToInvoiceLineItem(item: Job['lineItems'][number], index: number): Invoice['lineItems'][number] {
  const quantity = item.quantity ?? item.sqft ?? item.sheets ?? 1;
  const unitPrice = item.unitPrice ?? item.pricePerSqFt ?? item.pricePerSheet ?? item.lineTotal;
  const effectiveLineTotal = typeof item.lineTotal === 'number' ? item.lineTotal : 0;
  const originalLineTotal = typeof item.originalLineTotalTTD === 'number' ? item.originalLineTotalTTD : effectiveLineTotal;
  const lineDiscount = typeof item.discountAmountTTD === 'number' ? item.discountAmountTTD : Math.max(0, originalLineTotal - effectiveLineTotal);
  return {
    id: item.id || `line-${index + 1}`,
    description: item.description,
    materialName: item.materialName,
    serviceType: item.serviceType,
    quantity,
    unitPrice,
    lineTotal: item.lineTotal,
    notes: item.notes,
    sqft: item.sqft,
    pricePerSqFt: item.pricePerSqFt,
    sheets: item.sheets,
    pricePerSheet: item.pricePerSheet,
    discountAmountTTD: lineDiscount,
  };
}

export interface InvoiceSourceJob {
  job: Job;
  totalPaidTTD: number;
  balanceRemainingTTD: number;
  invoiceCount: number;
  openInvoiceNumbers: string[];
}

export interface CreateInvoiceFromJobInput {
  linkedJobId: string;
  status: InvoiceStatus;
  issuedAt: number;
  dueAt: number;
  paymentTerms?: string;
  notes?: string;
  paymentNowAmountTTD?: number;
  paymentNowDate?: number;
  paymentNowMethod?: PaymentMethod;
  paymentNowReference?: string;
}

export function jobInvoiceIds(job: Job, invoices: Invoice[], extraIds: string[] = []): string[] {
  return [...new Set([...(job.invoiceIds ?? []), ...invoices.map((invoice) => invoice.id), ...extraIds])];
}

export interface RecordInvoicePaymentInput {
  invoiceId: string;
  amountTTD: number;
  paidAt: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  notes?: string;
}

// --- TESTIMONIALS ----------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapTestimonial(id: string, data: any): Testimonial {
  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    approvedAt: data.approvedAt ? tsToMs(data.approvedAt) : undefined,
  };
}
