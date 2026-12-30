import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  increment,
  serverTimestamp,
  Timestamp,
  QueryConstraint,
  runTransaction,
  arrayUnion,
  deleteField,
  type Transaction,
} from 'firebase/firestore';
import { db } from './firebase';
import { refreshSite } from './refreshSite';
import { parseBlogContent } from './blogContent';
import type {
  Product,
  Project,
  Promotion,
  MaterialType,
  FilterState,
  SortOption,
  Job,
  JobStatus,
  Client,
  Lead,
  LeadStatus,
  LeadSource,
  Invoice,
  InvoicePaymentRecord,
  InvoiceStatus,
  PaymentMethod,
  Testimonial,
  TestimonialStatus,
  BlogPost,
  BlogPostStatus,
  BlogCategory,
} from '@/types';
import { cleanupBlogPostImages, cleanupOrphanedImages, cleanupProductImages } from './imageCleanup';
import { allocateInvoiceAmounts, calculateJobTotals, omitUndefined, overpaymentMessage, paymentExceedsBalance, roundCents } from './money';
import { invoiceCanBeDeleted, jobPaidFromInvoices, manualInvoiceStatus, nothingLeftToInvoiceMessage, paymentWouldExceedJobTotal, remainingToInvoice } from './jobBilling';
import { invoicedUnpaidTTD, revenueByMonth, sumReceivedRevenue } from './revenue';

// ─── Collections ───────────────────────────────────────────────────────────
const PRODUCTS = 'products';
const PROJECTS = 'projects';
const PROMOTIONS = 'promotions';
const JOBS = 'jobs';
const CLIENTS = 'clients';
const COUNTERS = 'counters';
const ANALYTICS = 'analytics_events';
const TESTIMONIALS = 'testimonials';
const BLOG_POSTS = 'blog_posts';

// ─── Helpers ──────────────────────────────────────────────────────────────────
// Works for both the browser's and the server's Timestamp.
function tsToMs(ts: Timestamp | number): number {
  return typeof ts === 'object' && ts !== null && 'toMillis' in ts ? ts.toMillis() : ts;
}

function tsToMsOr(ts: Timestamp | number | undefined | null, fallback: number): number {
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

function getLineItemPricingMode(item: Job['lineItems'][number]): 'sqft' | 'sheet' | 'unit' {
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

// ─── Products ──────────────────────────────────────────────────────────────────
export async function getProducts(filters?: Partial<FilterState>, sort: SortOption = 'newest', limitCount = 24): Promise<Product[]> {
  const constraints: QueryConstraint[] = [];

  // Filter for public visibility (show public products, and backward compat hidden=false)
  constraints.push(where('visibility', '==', 'public'));

  if (filters?.materialType) {
    constraints.push(where('materialType', '==', filters.materialType));
  }
  if (filters?.availability) {
    constraints.push(where('availability', '==', filters.availability));
  }

  switch (sort) {
    case 'most_viewed':
      constraints.push(orderBy('viewCount', 'desc'));
      break;
    case 'price_asc':
      constraints.push(orderBy('price', 'asc'));
      break;
    case 'price_desc':
      constraints.push(orderBy('price', 'desc'));
      break;
    case 'featured':
      constraints.push(orderBy('rankOrder', 'asc'));
      break;
    default:
      constraints.push(orderBy('createdAt', 'desc'));
  }

  constraints.push(limit(limitCount));

  try {
    const q = query(collection(db, PRODUCTS), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProduct(d.id, d.data()));
  } catch (err) {
    const error = err as { code?: string };
    // Graceful fallback when required composite index is not yet deployed.
    if (error.code !== 'failed-precondition') {
      throw err;
    }

    const fallbackQ = query(collection(db, PRODUCTS), where('visibility', '==', 'public'), limit(Math.max(limitCount * 3, 120)));
    const snap = await getDocs(fallbackQ);
    let items = snap.docs.map((d) => mapProduct(d.id, d.data()));

    if (filters?.materialType) {
      items = items.filter((p) => p.materialType === filters.materialType);
    }
    if (filters?.availability) {
      items = items.filter((p) => p.availability === filters.availability);
    }

    switch (sort) {
      case 'most_viewed':
        items.sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0));
        break;
      case 'price_asc':
        items.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
        break;
      case 'price_desc':
        items.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
        break;
      case 'featured':
        items.sort((a, b) => (a.rankOrder ?? Number.MAX_SAFE_INTEGER) - (b.rankOrder ?? Number.MAX_SAFE_INTEGER));
        break;
      default:
        items.sort((a, b) => b.createdAt - a.createdAt);
    }

    return items.slice(0, limitCount);
  }
}

export async function getFeaturedProducts(count = 6): Promise<Product[]> {
  const q = query(collection(db, PRODUCTS), where('visibility', '==', 'public'), where('featured', '==', true), orderBy('rankOrder', 'asc'), limit(count));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapProduct(d.id, d.data()));
}

/**
 * Get products by visibility status
 * Useful for coming-soon teaser pages, etc.
 */
export async function getProductsByVisibility(visibility: 'public' | 'draft' | 'hidden' | 'coming-soon' | 'out-of-stock', limitCount = 50): Promise<Product[]> {
  const q = query(collection(db, PRODUCTS), where('visibility', '==', visibility), orderBy('createdAt', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapProduct(d.id, d.data()));
}

/**
 * Get products by category
 * Example: getProductsByCategory('kitchen-tops')
 */
export async function getProductsByCategory(category: string, limitCount = 50): Promise<Product[]> {
  const q = query(collection(db, PRODUCTS), where('hidden', '==', false), where('categories', 'array-contains', category), orderBy('createdAt', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapProduct(d.id, d.data()));
}

/**
 * Get all categories from products (for UI dropdowns)
 */
export async function getAllProductCategories(): Promise<string[]> {
  const products = await getAllProductsAdmin();
  const categoriesSet = new Set<string>();

  for (const product of products) {
    if (product.categories && Array.isArray(product.categories)) {
      product.categories.forEach((cat) => categoriesSet.add(cat));
    }
  }

  return Array.from(categoriesSet).sort();
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const normalized = (slug || '').trim();
  if (!normalized) return null;

  const q = query(collection(db, PRODUCTS), where('slug', '==', normalized), where('visibility', '==', 'public'), limit(1));
  const snap = await getDocs(q);
  if (!snap.empty) {
    const d = snap.docs[0];
    return mapProduct(d.id, d.data());
  }

  // Legacy fallback: some links use product document ID when slug is missing.
  const byId = await getProductById(normalized);
  if (!byId) return null;
  if (byId.deleted) return null;
  if (byId.visibility !== 'public') return null;
  if (byId.hidden) return null;
  return byId;
}

export async function getProductById(id: string): Promise<Product | null> {
  const ref = doc(db, PRODUCTS, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return mapProduct(snap.id, snap.data());
}

// ─── Admin: Products ───────────────────────────────────────────────────────────
export async function getAllProductsAdmin(): Promise<Product[]> {
  const q = query(collection(db, PRODUCTS), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapProduct(d.id, d.data())).filter((p) => !p.deleted);
}

export async function createProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'viewCount' | 'inquiryCount'>): Promise<string> {
  const ref = await addDoc(collection(db, PRODUCTS), {
    ...data,
    visibility: data.visibility ?? 'public', // Ensure visibility is set
    viewCount: 0,
    inquiryCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await refreshSite('products');
  return ref.id;
}

export async function updateProduct(id: string, data: Partial<Omit<Product, 'id' | 'createdAt'>>): Promise<void> {
  // Fetch current product to check for image changes
  const currentProduct = await getProductById(id);

  // If images are being changed, clean up orphaned images from Cloudflare
  if (currentProduct && data.images && currentProduct.images.length > 0) {
    try {
      await cleanupOrphanedImages(id, currentProduct.images, data.images);
    } catch (err) {
      // Log the error but don't let it block the product update
      console.error(`Image cleanup failed for product ${id}:`, err);
    }
  }

  const ref = doc(db, PRODUCTS, id);
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
  await refreshSite('products');
}

export async function deleteProduct(id: string): Promise<void> {
  // Fetch product to get images
  const product = await getProductById(id);

  // Clean up all Cloudflare images before deleting
  if (product && product.images && product.images.length > 0) {
    try {
      await cleanupProductImages(id, product.images);
    } catch (err) {
      // Log the error but don't let it block the soft-delete
      console.error(`Image cleanup failed for deleted product ${id}:`, err);
    }
  }

  // Soft-delete: mark as deleted and hidden
  await updateDoc(doc(db, PRODUCTS, id), { deleted: true, hidden: true, visibility: 'out-of-stock', updatedAt: serverTimestamp() });
  await refreshSite('products');
}

// ─── Projects ──────────────────────────────────────────────────────────────────
export async function getProjects(featuredOnly = false): Promise<Project[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (featuredOnly) constraints.unshift(where('featured', '==', true));

  try {
    const q = query(collection(db, PROJECTS), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProject(d.id, d.data()));
  } catch {
    // Fallback for legacy docs that may not have createdAt/index coverage.
    const fallbackConstraints: QueryConstraint[] = [];
    if (featuredOnly) fallbackConstraints.push(where('featured', '==', true));
    const fallbackQ = query(collection(db, PROJECTS), ...fallbackConstraints);
    const snap = await getDocs(fallbackQ);
    return snap.docs.map((d) => mapProject(d.id, d.data())).sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt));
  }
}

export async function getProjectById(id: string): Promise<Project | null> {
  const ref = doc(db, PROJECTS, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return mapProject(snap.id, snap.data());
}

export async function createProject(data: Omit<Project, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, PROJECTS), {
    ...data,
    createdAt: serverTimestamp(),
  });
  await refreshSite('projects');
  return ref.id;
}

export async function updateProject(id: string, data: Partial<Omit<Project, 'id' | 'createdAt'>>): Promise<void> {
  await updateDoc(doc(db, PROJECTS, id), data);
  await refreshSite('projects');
}

export async function deleteProject(id: string): Promise<void> {
  await deleteDoc(doc(db, PROJECTS, id));
  await refreshSite('projects');
}

// ─── Promotions ────────────────────────────────────────────────────────────────
export async function getActivePromotions(): Promise<Promotion[]> {
  const q = query(collection(db, PROMOTIONS), where('active', '==', true), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  const now = Date.now();
  return snap.docs.map((d) => mapPromotion(d.id, d.data() as Record<string, unknown>)).filter((promotion) => !promotion.expiresAt || promotion.expiresAt >= now);
}

export async function getAllPromotions(): Promise<Promotion[]> {
  const q = query(collection(db, PROMOTIONS), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapPromotion(d.id, d.data() as Record<string, unknown>));
}

export interface PromotionApplicationResult {
  adjustedLineItems: Job['lineItems'];
  subtotalBeforeDiscountTTD: number;
  discountAmountTTD: number;
  totalAfterDiscountTTD: number;
  appliedPromotionIds: string[];
  appliedPromotionSummary: string[];
}

function lineItemMatchesPromotion(item: Job['lineItems'][number], promotion: Promotion): boolean {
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

function resolvePromotionDiscount(lineAmountTTD: number, promotion: Promotion): number {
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

export async function createPromotion(data: Omit<Promotion, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(
    collection(db, PROMOTIONS),
    omitUndefined({
      ...data,
      createdAt: serverTimestamp(),
    }),
  );
  await refreshSite('promotions');
  return ref.id;
}

export async function updatePromotion(id: string, data: Partial<Omit<Promotion, 'id' | 'createdAt'>>): Promise<void> {
  await updateDoc(doc(db, PROMOTIONS, id), omitUndefined(data));
  await refreshSite('promotions');
}

// ─── Blog ─────────────────────────────────────────────────────────────────────
export async function getBlogPosts(status: BlogPostStatus | 'all' = 'published', limitCount = 20): Promise<BlogPost[]> {
  const constraints: QueryConstraint[] = [];
  if (status !== 'all') {
    constraints.push(where('status', '==', status));
  }
  // For public published queries, avoid composite-index dependency (status + createdAt).
  if (status !== 'published') {
    constraints.push(orderBy('createdAt', 'desc'));
  }
  constraints.push(limit(status === 'published' ? Math.max(limitCount * 3, 100) : limitCount));

  try {
    const q = query(collection(db, BLOG_POSTS), ...constraints);
    const snap = await getDocs(q);
    let items = snap.docs.map((d) => mapBlogPost(d.id, d.data()));
    if (status === 'published') {
      items = items.filter((post) => isBlogPostPubliclyVisible(post));
      items.sort((a, b) => (b.publishedAt ?? b.scheduledFor ?? b.createdAt) - (a.publishedAt ?? a.scheduledFor ?? a.createdAt));
      return items.slice(0, limitCount);
    }
    return items;
  } catch (err) {
    const error = err as { code?: string };
    if (error.code !== 'failed-precondition') {
      throw err;
    }

    const fallbackQ =
      status === 'published'
        ? query(collection(db, BLOG_POSTS), where('status', '==', 'published'), limit(Math.max(limitCount * 3, 100)))
        : query(collection(db, BLOG_POSTS), limit(Math.max(limitCount * 3, 100)));
    const snap = await getDocs(fallbackQ);
    let items = snap.docs.map((d) => mapBlogPost(d.id, d.data()));
    if (status !== 'all') {
      if (status === 'published') {
        items = items.filter((p) => isBlogPostPubliclyVisible(p));
      } else {
        items = items.filter((p) => p.status === status);
      }
    }
    items.sort((a, b) => (b.publishedAt ?? b.scheduledFor ?? b.createdAt) - (a.publishedAt ?? a.scheduledFor ?? a.createdAt));
    return items.slice(0, limitCount);
  }
}

export async function getFeaturedBlogPosts(limitCount = 3): Promise<BlogPost[]> {
  const q = query(collection(db, BLOG_POSTS), where('status', '==', 'published'), where('featured', '==', true), orderBy('rankOrder', 'asc'), orderBy('publishedAt', 'desc'), limit(limitCount));
  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapBlogPost(d.id, d.data())).filter((post) => isBlogPostPubliclyVisible(post));
  } catch (err) {
    const error = err as { code?: string };
    if (error.code !== 'failed-precondition') {
      throw err;
    }

    const fallback = await getBlogPosts('published', 30);
    return fallback
      .filter((post) => post.featured)
      .sort((a, b) => (a.rankOrder ?? Number.MAX_SAFE_INTEGER) - (b.rankOrder ?? Number.MAX_SAFE_INTEGER) || (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
      .slice(0, limitCount);
  }
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const normalized = (slug || '').trim();
  if (!normalized) return null;
  const q = query(collection(db, BLOG_POSTS), where('slug', '==', normalized), where('status', '==', 'published'), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  const post = mapBlogPost(d.id, d.data());
  return post;
}

export async function getAllBlogPostsAdmin(): Promise<BlogPost[]> {
  const q = query(collection(db, BLOG_POSTS), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapBlogPost(d.id, d.data()));
}

async function resolveUniqueBlogSlug(baseSlug: string, excludeId?: string): Promise<string> {
  const root = baseSlug || 'post';
  let candidate = root;
  let suffix = 2;

  while (true) {
    const q = query(collection(db, BLOG_POSTS), where('slug', '==', candidate), limit(1));
    const snap = await getDocs(q);

    if (snap.empty) return candidate;

    const found = snap.docs[0];
    if (excludeId && found.id === excludeId) return candidate;

    candidate = `${root}-${suffix}`;
    suffix += 1;
  }
}

function assertBlogPublishReadiness(post: {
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

export async function createBlogPost(data: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt' | 'viewCount' | 'clickCount' | 'publishedAt'>): Promise<string> {
  assertBlogPublishReadiness(data);

  const now = Date.now();
  const slug = await resolveUniqueBlogSlug(generateSlug(data.slug || data.title || 'post'));
  const shouldPublish = data.status === 'published';

  const ref = await addDoc(collection(db, BLOG_POSTS), {
    ...data,
    slug,
    status: data.status ?? 'draft',
    socialImage: data.socialImage ?? data.featuredImage ?? '',
    socialImageAlt: data.socialImageAlt ?? data.featuredImageAlt ?? '',
    socialTitle: data.socialTitle ?? '',
    socialDescription: data.socialDescription ?? '',
    viewCount: 0,
    clickCount: 0,
    publishedAt: shouldPublish ? now : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await refreshSite('blog');
  return ref.id;
}

export async function updateBlogPost(id: string, data: Partial<Omit<BlogPost, 'id' | 'createdAt' | 'viewCount'>>): Promise<void> {
  const existingSnap = await getDoc(doc(db, BLOG_POSTS, id));
  if (!existingSnap.exists()) {
    throw new Error('Blog post not found.');
  }
  const existing = mapBlogPost(existingSnap.id, existingSnap.data());

  const mergedForValidation = {
    ...existing,
    ...data,
    title: data.title ?? existing.title,
    excerpt: data.excerpt ?? existing.excerpt,
    body: data.body ?? existing.body,
    status: data.status ?? existing.status,
    featuredImage: data.featuredImage ?? existing.featuredImage,
    featuredImageAlt: data.featuredImageAlt ?? existing.featuredImageAlt,
    socialImage: data.socialImage ?? existing.socialImage,
    socialImageAlt: data.socialImageAlt ?? existing.socialImageAlt,
  };

  assertBlogPublishReadiness(mergedForValidation);

  const updates: Record<string, unknown> = { ...data, updatedAt: serverTimestamp() };

  if (typeof data.slug === 'string' || typeof data.title === 'string') {
    const nextSlugBase = generateSlug(data.slug || data.title || 'post');
    updates.slug = await resolveUniqueBlogSlug(nextSlugBase, id);
  }

  if (data.status === 'published' && !data.publishedAt) {
    updates.publishedAt = Date.now();
  }

  await updateDoc(doc(db, BLOG_POSTS, id), updates);
  await refreshSite('blog');
}

export async function deleteBlogPost(id: string): Promise<void> {
  const snap = await getDoc(doc(db, BLOG_POSTS, id));
  if (snap.exists()) {
    const post = mapBlogPost(snap.id, snap.data());
    const bodyImages = parseBlogContent(post.body)
      .filter((block) => block.type === 'image' && (block.url ?? '').trim().length > 0)
      .map((block) => (block.url ?? '').trim());

    const cleanupCandidates = [post.featuredImage, post.socialImage, ...bodyImages].filter((url) => url.trim().length > 0);
    await cleanupBlogPostImages(id, cleanupCandidates);
  }

  await updateDoc(doc(db, BLOG_POSTS, id), {
    status: 'archived',
    archivedAt: Date.now(),
    updatedAt: serverTimestamp(),
  });
  await refreshSite('blog');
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

export async function getNextJobNumber(): Promise<string> {
  const counterRef = doc(db, COUNTERS, 'jobs');

  const nextSeq = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const data = snap.data() as { seq?: number } | undefined;
    const seq = (data?.seq ?? -1) + 1;
    tx.set(counterRef, { seq }, { merge: true });
    return seq;
  });

  return String(nextSeq).padStart(6, '0');
}

export async function getJobs(): Promise<Job[]> {
  const q = query(collection(db, JOBS), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapJob(d.id, d.data()));
}

export async function getJob(id: string): Promise<Job | null> {
  const snap = await getDoc(doc(db, JOBS, id));
  if (!snap.exists()) return null;
  return mapJob(snap.id, snap.data());
}

export async function createJob(data: Omit<Job, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const ref = await addDoc(
    collection(db, JOBS),
    omitUndefined({
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
  return ref.id;
}

export async function updateJob(id: string, data: Partial<Omit<Job, 'id' | 'createdAt'>>): Promise<void> {
  await updateDoc(doc(db, JOBS, id), omitUndefined({ ...data, updatedAt: serverTimestamp() }));
}

export async function deleteJob(id: string): Promise<void> {
  // Its invoices would be left behind, and the customer's invoice link would stop working.
  const invoices = await getInvoicesForJob(id);
  if (invoices.some((invoice) => invoice.status !== 'cancelled' || !invoiceCanBeDeleted(invoice))) {
    throw new Error('This job has invoices, so it can’t be deleted. Set it to cancelled instead.');
  }
  await deleteDoc(doc(db, JOBS, id));
}

export async function getJobStats(): Promise<{
  byStatus: Partial<Record<JobStatus, number>>;
  totalRevenueTTD: number;
  pipelineValueTTD: number;
  invoicedUnpaidTTD: number;
}> {
  const jobs = await getJobs();
  const invoices = await getInvoices();
  const byStatus: Partial<Record<JobStatus, number>> = {};
  let pipelineValueTTD = 0;

  const acceptedPlusStatuses: JobStatus[] = ['accepted', 'in_progress', 'completed', 'invoiced', 'paid'];

  for (const job of jobs) {
    if (!acceptedPlusStatuses.includes(job.status)) continue;
    byStatus[job.status] = (byStatus[job.status] ?? 0) + 1;

    if (['accepted', 'in_progress', 'completed', 'invoiced'].includes(job.status)) {
      pipelineValueTTD += job.totalAmountTTD;
    }
  }

  return {
    byStatus,
    totalRevenueTTD: sumReceivedRevenue(invoices),
    pipelineValueTTD,
    invoicedUnpaidTTD: invoicedUnpaidTTD(invoices),
  };
}

// ─── Invoice helpers ──────────────────────────────────────────────────────────

/**
 * Atomically increment the invoice counter and return the next number
 * as a formatted string like "INV-2026-001".
 */
export async function getNextInvoiceNumber(): Promise<string> {
  const counterRef = doc(db, COUNTERS, 'invoices');
  const year = new Date().getFullYear();

  const nextSeq = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const data = snap.data() as { seq?: number; year?: number } | undefined;
    const storedYear = data?.year ?? year;

    // Reset sequence each calendar year
    const seq = storedYear === year ? (data?.seq ?? 0) + 1 : 1;
    tx.set(counterRef, { seq, year }, { merge: true });
    return seq;
  });

  return `INV-${year}-${String(nextSeq).padStart(3, '0')}`;
}

export interface GenerateInvoiceOptions {
  termsDays: 7 | 14 | 30;
  vatPercent: number; // 0 or 12.5
}

/**
 * Generate an invoice for a job: assigns an invoice number, sets due date,
 * and transitions status to 'invoiced'.
 */
export async function generateInvoice(jobId: string, options: GenerateInvoiceOptions): Promise<string> {
  const invoiceNumber = await getNextInvoiceNumber();
  const now = Date.now();
  const dueDate = now + options.termsDays * 24 * 60 * 60 * 1000;

  await updateDoc(doc(db, JOBS, jobId), {
    invoiceNumber,
    invoicedAt: now,
    paymentDueDate: dueDate,
    paymentTermsDays: options.termsDays,
    vatPercent: options.vatPercent,
    status: 'invoiced',
    updatedAt: serverTimestamp(),
  });

  return invoiceNumber;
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

/**
 * Analytics events since a day (YYYY-MM-DD). Filtering on the date alone uses
 * Firestore's built-in index, so no extra index is needed, and older events
 * are never downloaded. Each event type is picked out afterwards.
 */
async function analyticsSince(sinceStr: string): Promise<Array<Record<string, unknown>>> {
  const snap = await getDocs(query(collection(db, ANALYTICS), where('date', '>=', sinceStr)));
  return snap.docs.map((d) => d.data());
}

const dayStr = (daysAgo: number) => {
  const since = new Date();
  since.setDate(since.getDate() - daysAgo);
  return since.toISOString().slice(0, 10);
};

/** Blog views over the last `days` days (one year by default), by post. */
export async function getBlogViewStats(days = 365): Promise<BlogViewStats> {
  const events = (await analyticsSince(dayStr(days - 1))).filter((e) => e.type === 'blog_view');

  const byPostId: Record<string, number> = {};
  for (const data of events as Array<{ entityId?: string }>) {
    const entityId = (data.entityId ?? '').trim();
    if (!entityId) continue;
    byPostId[entityId] = (byPostId[entityId] ?? 0) + 1;
  }

  const totalViews = Object.values(byPostId).reduce((sum, value) => sum + value, 0);
  return { totalViews, byPostId };
}

export async function getWebVitalsSummary(days = 7): Promise<WebVitalsSummary> {
  const events = (await analyticsSince(dayStr(days - 1))).filter((e) => e.type === 'web_vital');

  const byMetric: Record<string, { good: number; needsImprovement: number; poor: number; sum: number; count: number }> = {};
  const byPage: Record<string, { total: number; poor: number }> = {};

  for (const data of events as Array<{ entityId?: string; metadata?: { rating?: string; page?: string; value?: number | string } }>) {

    const metricName = (data.entityId ?? 'unknown').trim() || 'unknown';
    const rating = `${data.metadata?.rating ?? 'needs-improvement'}`;
    const page = `${data.metadata?.page ?? '/'}`.trim() || '/';
    const parsedValue = Number(data.metadata?.value ?? 0);
    const value = Number.isFinite(parsedValue) ? parsedValue : 0;

    if (!byMetric[metricName]) {
      byMetric[metricName] = { good: 0, needsImprovement: 0, poor: 0, sum: 0, count: 0 };
    }

    if (!byPage[page]) {
      byPage[page] = { total: 0, poor: 0 };
    }

    if (rating === 'good') byMetric[metricName].good += 1;
    else if (rating === 'poor') byMetric[metricName].poor += 1;
    else byMetric[metricName].needsImprovement += 1;

    byMetric[metricName].sum += value;
    byMetric[metricName].count += 1;

    byPage[page].total += 1;
    if (rating === 'poor') {
      byPage[page].poor += 1;
    }
  }

  const normalizedByMetric: WebVitalsSummary['byMetric'] = {};
  for (const [metric, stats] of Object.entries(byMetric)) {
    normalizedByMetric[metric] = {
      good: stats.good,
      needsImprovement: stats.needsImprovement,
      poor: stats.poor,
      avgValue: stats.count > 0 ? Number((stats.sum / stats.count).toFixed(2)) : 0,
    };
  }

  return {
    totalEvents: events.length,
    byMetric: normalizedByMetric,
    byPage,
  };
}

export async function getProductAnalytics(productId: string, days = 30): Promise<{ views: DailyCount[]; inquiries: DailyCount[] }> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().slice(0, 10);

  const q = query(collection(db, ANALYTICS), where('entityId', '==', productId), where('date', '>=', sinceStr), orderBy('date', 'asc'));

  const snap = await getDocs(q);

  const viewCounts: Record<string, number> = {};
  const inquiryCounts: Record<string, number> = {};

  for (const d of snap.docs) {
    const { type, date } = d.data() as { type: string; date: string };
    if (type === 'product_view') viewCounts[date] = (viewCounts[date] ?? 0) + 1;
    if (type === 'product_inquiry' || type === 'product_whatsapp_click') inquiryCounts[date] = (inquiryCounts[date] ?? 0) + 1;
  }

  const views = Object.entries(viewCounts).map(([date, count]) => ({ date, count }));
  const inquiries = Object.entries(inquiryCounts).map(([date, count]) => ({ date, count }));

  return { views, inquiries };
}

export async function getProductEventTrend(days = 7): Promise<{ date: string; views: number; inquiries: number }[]> {
  // Only this week's events are read, not every product view ever recorded.
  const events = (await analyticsSince(dayStr(days - 1))) as Array<{ type?: string; date?: string }>;

  const viewsByDate: Record<string, number> = {};
  const inquiriesByDate: Record<string, number> = {};

  for (const { type, date } of events) {
    if (!date) continue;
    if (type === 'product_view') viewsByDate[date] = (viewsByDate[date] ?? 0) + 1;
    else if (type === 'product_inquiry') inquiriesByDate[date] = (inquiriesByDate[date] ?? 0) + 1;
  }

  const rows: { date: string; views: number; inquiries: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dateObj = new Date();
    dateObj.setDate(dateObj.getDate() - i);
    const iso = dateObj.toISOString().slice(0, 10);
    rows.push({
      date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      views: viewsByDate[iso] ?? 0,
      inquiries: inquiriesByDate[iso] ?? 0,
    });
  }

  return rows;
}

export interface RevenueMonth {
  month: string; // e.g. "Jan 2026"
  revenueTTD: number;
}

export async function getRevenueByMonth(months = 6): Promise<RevenueMonth[]> {
  const invoices = await getInvoices();
  return revenueByMonth(invoices, months);
}

// ─── Clients ──────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapClient(id: string, data: any): Client {
  return {
    ...data,
    id,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
  } as Client;
}

export async function getClients(): Promise<Client[]> {
  const snap = await getDocs(query(collection(db, CLIENTS), orderBy('name', 'asc')));
  return snap.docs.map((d) => mapClient(d.id, d.data()));
}

export async function getClient(id: string): Promise<Client | null> {
  const snap = await getDoc(doc(db, CLIENTS, id));
  if (!snap.exists()) return null;
  return mapClient(snap.id, snap.data());
}

export async function createClient(data: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const now = Date.now();
  const ref = await addDoc(collection(db, CLIENTS), { ...data, createdAt: now, updatedAt: now });
  return ref.id;
}

export async function updateClient(id: string, data: Partial<Omit<Client, 'id' | 'createdAt'>>): Promise<void> {
  await updateDoc(doc(db, CLIENTS, id), { ...data, updatedAt: Date.now() });
}

export async function deleteClient(id: string): Promise<void> {
  await deleteDoc(doc(db, CLIENTS, id));
}

export async function getJobsByClientId(clientId: string): Promise<Job[]> {
  const snap = await getDocs(query(collection(db, JOBS), where('clientId', '==', clientId), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => mapJob(d.id, d.data()));
}

export async function getClientStats(clientId: string): Promise<{ jobCount: number; totalRevenueTTD: number; pipelineTTD: number; invoicedUnpaidTTD: number }> {
  const jobs = await getJobsByClientId(clientId);
  const invoices = (await getInvoices()).filter((invoice) => jobs.some((job) => job.id === invoice.linkedJobId));
  const pipeline = jobs.filter((j) => !['paid', 'cancelled'].includes(j.status));
  return {
    jobCount: jobs.length,
    totalRevenueTTD: sumReceivedRevenue(invoices),
    pipelineTTD: pipeline.reduce((s, j) => s + j.totalAmountTTD, 0),
    invoicedUnpaidTTD: invoicedUnpaidTTD(invoices),
  };
}

// ─── LEADS ────────────────────────────────────────────────────────────────────

const LEADS = 'leads';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapLead(id: string, data: any): Lead {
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

export async function getLeads(filters?: { status?: LeadStatus; source?: LeadSource }): Promise<Lead[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];

  if (filters?.status) {
    constraints.unshift(where('status', '==', filters.status));
  }
  if (filters?.source) {
    constraints.unshift(where('source', '==', filters.source));
  }

  const q = query(collection(db, LEADS), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapLead(d.id, d.data()));
}

export async function getLeadById(id: string): Promise<Lead | null> {
  const snap = await getDoc(doc(db, LEADS, id));
  if (!snap.exists()) return null;
  return mapLead(snap.id, snap.data());
}

export async function getLeadByPhone(phone: string): Promise<Lead | null> {
  const q = query(collection(db, LEADS), where('clientPhone', '==', phone), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return mapLead(snap.docs[0].id, snap.docs[0].data());
}

export async function createLead(data: Omit<Lead, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, LEADS), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateLead(id: string, data: Partial<Omit<Lead, 'id' | 'createdAt'>>): Promise<void> {
  await updateDoc(doc(db, LEADS, id), data);
}

export async function deleteLead(id: string): Promise<void> {
  await deleteDoc(doc(db, LEADS, id));
}

export async function getLeadConversionStats(): Promise<{
  totalLeads: number;
  newLeads: number;
  quoted: number;
  won: number;
  conversionRate: number;
  leadsBySource: Record<string, number>;
}> {
  const leads = await getLeads();
  const leadsBySource: Record<string, number> = {};

  for (const lead of leads) {
    leadsBySource[lead.source] = (leadsBySource[lead.source] ?? 0) + 1;
  }

  const quoted = leads.filter((l) => l.status === 'quoted' || l.status === 'won').length;
  const won = leads.filter((l) => l.status === 'won').length;

  return {
    totalLeads: leads.length,
    newLeads: leads.filter((l) => l.status === 'new').length,
    quoted,
    won,
    conversionRate: leads.length > 0 ? (won / leads.length) * 100 : 0,
    leadsBySource,
  };
}

// ─── INVOICES ─────────────────────────────────────────────────────────────────

const INVOICES = 'invoices';

const INVOICE_ELIGIBLE_STATUSES: JobStatus[] = ['accepted', 'in_progress', 'completed', 'invoiced'];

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

function mapJobLineItemToInvoiceLineItem(item: Job['lineItems'][number], index: number): Invoice['lineItems'][number] {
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

export async function getInvoicesForJob(jobId: string): Promise<Invoice[]> {
  const q = query(collection(db, INVOICES), where('linkedJobId', '==', jobId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapInvoice(d.id, d.data()));
}

async function readInvoicesInTransaction(tx: Transaction, ids: string[]): Promise<Invoice[]> {
  const invoices: Invoice[] = [];
  for (const id of [...new Set(ids.filter(Boolean))]) {
    const snap = await tx.get(doc(db, INVOICES, id));
    if (snap.exists()) invoices.push(mapInvoice(snap.id, snap.data()));
  }
  return invoices;
}

function jobInvoiceIds(job: Job, invoices: Invoice[], extraIds: string[] = []): string[] {
  return [...new Set([...(job.invoiceIds ?? []), ...invoices.map((invoice) => invoice.id), ...extraIds])];
}

function jobRollupUpdate(job: Job, invoices: Invoice[], paidAt?: number) {
  const jobTotal = calculateJobTotals(job).totalTTD;
  const amountPaidTTD = jobPaidFromInvoices(invoices);
  const balanceRemainingTTD = Math.max(0, roundCents(jobTotal - amountPaidTTD));
  const openInvoices = invoices.filter((invoice) => invoice.status !== 'cancelled');
  let status = job.status;
  if (balanceRemainingTTD <= 0 && amountPaidTTD > 0) status = 'paid';
  else if (job.status === 'paid' && balanceRemainingTTD > 0) status = openInvoices.length > 0 ? 'invoiced' : job.completedAt ? 'completed' : 'accepted';
  else if (job.status === 'completed' && openInvoices.length > 0) status = 'invoiced';
  else if (job.status === 'invoiced' && openInvoices.length === 0) status = 'completed';

  return omitUndefined({
    amountPaidTTD,
    balanceRemainingTTD,
    status,
    paidAt: status === 'paid' ? paidAt ?? job.paidAt ?? Date.now() : job.paidAt,
    updatedAt: serverTimestamp(),
  });
}

export async function getInvoiceSourceJobs(): Promise<InvoiceSourceJob[]> {
  const [jobs, invoices] = await Promise.all([getJobs(), getInvoices()]);

  const byJob = new Map<string, Invoice[]>();
  for (const invoice of invoices) {
    if (!invoice.linkedJobId) continue;
    const list = byJob.get(invoice.linkedJobId) ?? [];
    list.push(invoice);
    byJob.set(invoice.linkedJobId, list);
  }

  return jobs
    .filter((job) => INVOICE_ELIGIBLE_STATUSES.includes(job.status))
    .map((job) => {
      const jobInvoices = byJob.get(job.id) ?? [];
      const jobTotal = calculateJobTotals(job).totalTTD;
      const remaining = remainingToInvoice(jobTotal, jobInvoices);
      return {
        job,
        totalPaidTTD: remaining.paidTTD,
        balanceRemainingTTD: remaining.remainingTTD,
        invoiceCount: jobInvoices.filter((invoice) => invoice.status !== 'cancelled').length,
        openInvoiceNumbers: remaining.openInvoiceNumbers,
      };
    })
    .sort((a, b) => b.job.createdAt - a.job.createdAt);
}

export async function createInvoiceFromJob(input: CreateInvoiceFromJobInput): Promise<string> {
  const job = await getJob(input.linkedJobId);
  if (!job) throw new Error('Selected quote/job not found.');
  if (!INVOICE_ELIGIBLE_STATUSES.includes(job.status)) throw new Error('Selected quote/job is not eligible for invoicing.');

  const prefetched = await getInvoicesForJob(job.id);
  const invoiceNumber = await getNextInvoiceNumber();
  const invoiceRef = doc(collection(db, INVOICES));
  const jobRef = doc(db, JOBS, job.id);

  await runTransaction(db, async (tx) => {
    const jobSnap = await tx.get(jobRef);
    if (!jobSnap.exists()) throw new Error('Selected quote/job not found.');

    const currentJob = mapJob(jobSnap.id, jobSnap.data());
    const invoices = await readInvoicesInTransaction(tx, jobInvoiceIds(currentJob, prefetched));
    const jobTotals = calculateJobTotals(currentJob);
    const remainingInfo = remainingToInvoice(jobTotals.totalTTD, invoices);
    const remaining = remainingInfo.remainingTTD;

    if (remaining <= 0) throw new Error(nothingLeftToInvoiceMessage(remainingInfo.openInvoiceNumbers));

    const paymentNow = roundCents(Math.max(0, input.paymentNowAmountTTD ?? 0));
    if (paymentExceedsBalance(paymentNow, remaining)) throw new Error(overpaymentMessage(paymentNow, remaining));
    if (paymentWouldExceedJobTotal(jobTotals.totalTTD, remainingInfo.paidTTD, paymentNow)) {
      throw new Error(overpaymentMessage(paymentNow, Math.max(0, jobTotals.totalTTD - remainingInfo.paidTTD)));
    }

    const invoiceAmounts = allocateInvoiceAmounts(jobTotals, remaining);
    const isBalanceInvoice = remaining + 0.001 < jobTotals.totalTTD;
    const lineItems = isBalanceInvoice
      ? [
          {
            id: 'balance-remaining',
            description: `Balance remaining on job #${currentJob.jobNumber}`,
            quantity: 1,
            unitPrice: invoiceAmounts.subtotalTTD - invoiceAmounts.discountAmount,
            lineTotal: roundCents(invoiceAmounts.subtotalTTD - invoiceAmounts.discountAmount),
          },
        ]
      : currentJob.lineItems.map(mapJobLineItemToInvoiceLineItem);

    const paymentHistory: InvoicePaymentRecord[] =
      paymentNow > 0
        ? [
            omitUndefined({
              amountTTD: paymentNow,
              paidAt: input.paymentNowDate ?? Date.now(),
              paymentMethod: input.paymentNowMethod ?? 'bank-transfer',
              paymentReference: input.paymentNowReference,
            }),
          ]
        : [];

    const amountPaidTTD = paymentNow;
    const balanceRemainingTTD = roundCents(Math.max(0, remaining - paymentNow));

    const payload: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'> = omitUndefined({
      invoiceNumber,
      linkedJobId: currentJob.id,
      clientName: currentJob.clientName,
      clientPhone: currentJob.clientPhone,
      clientEmail: currentJob.clientEmail,
      clientAddress: currentJob.clientAddress,
      lineItems,
      issuedAt: input.issuedAt,
      dueAt: input.dueAt,
      subtotalTTD: invoiceAmounts.subtotalTTD,
      discountAmount: invoiceAmounts.discountAmount,
      taxAmount: invoiceAmounts.taxAmount,
      totalTTD: invoiceAmounts.totalTTD,
      status: input.status,
      paymentTerms: input.paymentTerms,
      notes: input.notes,
      paymentMethod: paymentHistory[0]?.paymentMethod,
      paymentReference: paymentHistory[0]?.paymentReference,
      amountPaidTTD,
      balanceRemainingTTD,
      paymentHistory,
    });

    if (amountPaidTTD >= remaining && remaining > 0) {
      payload.status = 'paid';
      payload.paidAt = paymentHistory[0]?.paidAt ?? Date.now();
    } else if (amountPaidTTD > 0 && payload.status === 'issued') {
      payload.status = 'partial';
    } else if (payload.status === 'paid' && balanceRemainingTTD > 0) {
      payload.status = 'issued';
    }

    tx.set(
      invoiceRef,
      omitUndefined({
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    const invoicesAfter = [
      ...invoices,
      {
        ...payload,
        id: invoiceRef.id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      } as Invoice,
    ];

    tx.update(
      jobRef,
      omitUndefined({
        invoiceNumber: currentJob.invoiceNumber ?? invoiceNumber,
        invoicedAt: currentJob.invoicedAt ?? input.issuedAt,
        paymentDueDate: currentJob.paymentDueDate ?? input.dueAt,
        vatPercent: currentJob.vatPercent ?? job.vatPercent,
        invoiceIds: arrayUnion(invoiceRef.id),
        ...jobRollupUpdate(currentJob, invoicesAfter, payload.paidAt),
      }),
    );
  });

  return invoiceRef.id;
}

export interface RecordInvoicePaymentInput {
  invoiceId: string;
  amountTTD: number;
  paidAt: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  notes?: string;
}

export async function recordInvoicePayment(input: RecordInvoicePaymentInput): Promise<void> {
  const amount = roundCents(Math.max(0, input.amountTTD || 0));
  if (amount <= 0) throw new Error('Payment amount must be greater than zero.');

  const invoiceRef = doc(db, INVOICES, input.invoiceId);
  const existingInvoice = await getInvoiceById(input.invoiceId);
  const prefetched = existingInvoice?.linkedJobId ? await getInvoicesForJob(existingInvoice.linkedJobId) : [];

  await runTransaction(db, async (tx) => {
    const invoiceSnap = await tx.get(invoiceRef);
    if (!invoiceSnap.exists()) throw new Error('Invoice not found.');

    const invoice = mapInvoice(invoiceSnap.id, invoiceSnap.data());
    if (invoice.status === 'cancelled') throw new Error('Cannot record payment on a cancelled invoice.');

    const jobRef = invoice.linkedJobId ? doc(db, JOBS, invoice.linkedJobId) : null;
    const jobSnap = jobRef ? await tx.get(jobRef) : null;
    const job = jobSnap?.exists() ? mapJob(jobSnap.id, jobSnap.data()) : null;
    const jobInvoices = job ? await readInvoicesInTransaction(tx, jobInvoiceIds(job, prefetched, [invoice.id])) : [invoice];

    const currentPaid = invoice.amountPaidTTD ?? 0;
    const balance = invoice.balanceRemainingTTD ?? Math.max(0, invoice.totalTTD - currentPaid);
    if (paymentExceedsBalance(amount, balance)) throw new Error(overpaymentMessage(amount, balance));

    if (job) {
      const jobTotal = calculateJobTotals(job).totalTTD;
      const paidOnOtherInvoices = jobPaidFromInvoices(jobInvoices.filter((item) => item.id !== invoice.id));
      if (paymentWouldExceedJobTotal(jobTotal, roundCents(paidOnOtherInvoices + currentPaid), amount)) {
        throw new Error(overpaymentMessage(amount, Math.max(0, roundCents(jobTotal - paidOnOtherInvoices - currentPaid))));
      }
    }

    const nextPaid = roundCents(currentPaid + amount);
    const nextBalance = Math.max(0, roundCents(invoice.totalTTD - nextPaid));
    const history = [...(invoice.paymentHistory ?? [])];
    history.push(
      omitUndefined({
        amountTTD: amount,
        paidAt: input.paidAt,
        paymentMethod: input.paymentMethod,
        paymentReference: input.paymentReference,
        notes: input.notes,
      }),
    );

    const nextStatus: InvoiceStatus = nextBalance <= 0 ? 'paid' : 'partial';

    tx.update(
      invoiceRef,
      omitUndefined({
        amountPaidTTD: nextPaid,
        balanceRemainingTTD: nextBalance,
        paymentHistory: history,
        paymentMethod: input.paymentMethod,
        paymentReference: input.paymentReference,
        status: nextStatus,
        paidAt: nextStatus === 'paid' ? input.paidAt : invoice.paidAt,
        updatedAt: serverTimestamp(),
      }),
    );

    if (!jobRef || !job) return;

    const invoicesAfter = jobInvoices.map((item) => (item.id === invoice.id ? { ...item, amountPaidTTD: nextPaid, balanceRemainingTTD: nextBalance, status: nextStatus } : item));
    tx.update(jobRef, jobRollupUpdate(job, invoicesAfter, input.paidAt));
  });
}

export async function cancelInvoice(id: string): Promise<void> {
  const invoiceRef = doc(db, INVOICES, id);
  const existingInvoice = await getInvoiceById(id);
  const prefetched = existingInvoice?.linkedJobId ? await getInvoicesForJob(existingInvoice.linkedJobId) : [];

  await runTransaction(db, async (tx) => {
    const invoiceSnap = await tx.get(invoiceRef);
    if (!invoiceSnap.exists()) throw new Error('Invoice not found.');

    const invoice = mapInvoice(invoiceSnap.id, invoiceSnap.data());
    const jobRef = invoice.linkedJobId ? doc(db, JOBS, invoice.linkedJobId) : null;
    const jobSnap = jobRef ? await tx.get(jobRef) : null;
    const job = jobSnap?.exists() ? mapJob(jobSnap.id, jobSnap.data()) : null;
    const jobInvoices = job ? await readInvoicesInTransaction(tx, jobInvoiceIds(job, prefetched, [invoice.id])) : [invoice];

    tx.update(invoiceRef, omitUndefined({ status: 'cancelled', updatedAt: serverTimestamp() }));

    if (!jobRef || !job) return;

    const invoicesAfter = jobInvoices.map((item) => (item.id === invoice.id ? { ...item, status: 'cancelled' as const } : item));
    tx.update(jobRef, jobRollupUpdate(job, invoicesAfter));
  });
}

export async function getInvoices(filters?: { status?: InvoiceStatus }): Promise<Invoice[]> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];

  if (filters?.status) {
    constraints.unshift(where('status', '==', filters.status));
  }

  const q = query(collection(db, INVOICES), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapInvoice(d.id, d.data()));
}

/** Invoices linked to any of these jobs, read in groups of 30 (Firestore's limit for "in"). */
export async function getInvoicesForJobs(jobIds: string[]): Promise<Invoice[]> {
  const ids = [...new Set(jobIds.filter(Boolean))];
  const groups: string[][] = [];
  for (let i = 0; i < ids.length; i += 30) groups.push(ids.slice(i, i + 30));
  const snaps = await Promise.all(groups.map((group) => getDocs(query(collection(db, INVOICES), where('linkedJobId', 'in', group)))));
  return snaps.flatMap((snap) => snap.docs.map((d) => mapInvoice(d.id, d.data()))).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getInvoiceById(id: string): Promise<Invoice | null> {
  const snap = await getDoc(doc(db, INVOICES, id));
  if (!snap.exists()) return null;
  return mapInvoice(snap.id, snap.data());
}

export async function createInvoice(data: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const ref = await addDoc(
    collection(db, INVOICES),
    omitUndefined({
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
  return ref.id;
}

export async function updateInvoice(id: string, data: Partial<Omit<Invoice, 'id' | 'createdAt'>>): Promise<void> {
  await updateDoc(doc(db, INVOICES, id), omitUndefined({ ...data, updatedAt: serverTimestamp() }));
}

/** Edits an invoice's details. The status rules are checked against what is saved now, not what the page last loaded. */
export async function saveInvoiceDetails(id: string, data: { status?: InvoiceStatus; dueAt?: number; paymentTerms?: string; notes?: string }): Promise<void> {
  const invoiceRef = doc(db, INVOICES, id);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(invoiceRef);
    if (!snap.exists()) throw new Error('Invoice not found.');
    const invoice = mapInvoice(snap.id, snap.data());
    tx.update(invoiceRef, omitUndefined({ ...data, status: manualInvoiceStatus(invoice, data.status ?? invoice.status), updatedAt: serverTimestamp() }));
  });
}

export async function deleteInvoice(id: string): Promise<void> {
  const invoiceRef = doc(db, INVOICES, id);
  const existingInvoice = await getInvoiceById(id);
  const prefetched = existingInvoice?.linkedJobId ? await getInvoicesForJob(existingInvoice.linkedJobId) : [];

  await runTransaction(db, async (tx) => {
    const invoiceSnap = await tx.get(invoiceRef);
    if (!invoiceSnap.exists()) throw new Error('Invoice not found.');

    const invoice = mapInvoice(invoiceSnap.id, invoiceSnap.data());
    if (!invoiceCanBeDeleted(invoice)) {
      throw new Error('This invoice has payments. Cancel it instead to keep the payment record.');
    }

    const jobRef = invoice.linkedJobId ? doc(db, JOBS, invoice.linkedJobId) : null;
    const jobSnap = jobRef ? await tx.get(jobRef) : null;
    const job = jobSnap?.exists() ? mapJob(jobSnap.id, jobSnap.data()) : null;
    const jobInvoices = job ? await readInvoicesInTransaction(tx, jobInvoiceIds(job, prefetched, [invoice.id])) : [invoice];

    tx.delete(invoiceRef);

    if (!jobRef || !job) return;

    const invoicesAfter = jobInvoices.filter((item) => item.id !== invoice.id);
    tx.update(
      jobRef,
      omitUndefined({
        ...jobRollupUpdate(job, invoicesAfter),
        invoiceIds: invoicesAfter.map((item) => item.id),
      }),
    );
    // The job must not keep showing the number of an invoice that no longer exists.
    if (job.invoiceNumber === invoice.invoiceNumber) {
      const next = invoicesAfter.find((item) => item.status !== 'cancelled' && item.status !== 'draft');
      tx.update(jobRef, {
        invoiceNumber: next?.invoiceNumber ?? deleteField(),
        invoicedAt: next?.issuedAt ?? deleteField(),
        paymentDueDate: next?.dueAt ?? deleteField(),
      });
    }
  });
}

export async function getInvoiceStats(): Promise<{
  totalIssued: number;
  totalPaid: number;
  overdue: number;
  pendingPayment: number;
  avgPaymentTime: number;
}> {
  const invoices = await getInvoices();
  const now = Date.now();

  let totalPaid = 0;
  let overdue = 0;
  let pendingPayment = 0;
  const paymentTimes: number[] = [];

  for (const invoice of invoices) {
    const paidAmount = invoice.amountPaidTTD ?? 0;
    const remaining = Math.max(0, invoice.balanceRemainingTTD ?? invoice.totalTTD - paidAmount);

    if (invoice.status !== 'cancelled') {
      totalPaid += paidAmount;
    }

    if (invoice.status === 'paid') {
      if (invoice.paidAt) {
        paymentTimes.push(invoice.paidAt - invoice.issuedAt);
      }
    } else if (invoice.status === 'overdue' || (invoice.dueAt < now && invoice.status !== 'cancelled')) {
      overdue += remaining;
    } else if (['issued', 'partial'].includes(invoice.status)) {
      pendingPayment += remaining;
    }
  }

  const avgPaymentTime = paymentTimes.length > 0 ? paymentTimes.reduce((a, b) => a + b, 0) / paymentTimes.length / (1000 * 60 * 60 * 24) : 0;

  return {
    totalIssued: invoices.length,
    totalPaid,
    overdue,
    pendingPayment,
    avgPaymentTime: Math.round(avgPaymentTime),
  };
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

export async function getTestimonials(status?: TestimonialStatus, limitCount = 50): Promise<Testimonial[]> {
  const constraints: QueryConstraint[] = [];
  if (status) {
    constraints.push(where('status', '==', status));
  }
  constraints.push(orderBy('createdAt', 'desc'));
  constraints.push(limit(limitCount));

  const q = query(collection(db, TESTIMONIALS), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapTestimonial(d.id, d.data()));
}

export async function getApprovedTestimonials(limitCount = 20): Promise<Testimonial[]> {
  try {
    const ordered = query(collection(db, TESTIMONIALS), where('status', '==', 'approved'), orderBy('approvedAt', 'desc'), limit(limitCount));
    const orderedSnap = await getDocs(ordered);
    return orderedSnap.docs.map((d) => mapTestimonial(d.id, d.data()));
  } catch {
    // Fallback keeps testimonials visible if an index for approvedAt ordering is not available yet.
    const fallback = query(collection(db, TESTIMONIALS), where('status', '==', 'approved'), limit(limitCount));
    const fallbackSnap = await getDocs(fallback);
    return fallbackSnap.docs.map((d) => mapTestimonial(d.id, d.data()));
  }
}

export async function getPendingTestimonials(): Promise<Testimonial[]> {
  return getTestimonials('pending');
}

export async function updateTestimonial(id: string, data: Partial<Omit<Testimonial, 'id' | 'createdAt'>>): Promise<void> {
  const updates: Record<string, unknown> = { ...data };
  if (data.status === 'approved' && data.approvedAt === undefined) {
    updates.approvedAt = serverTimestamp();
  }
  await updateDoc(doc(db, TESTIMONIALS, id), updates);
  await refreshSite('testimonials');
}

export async function deleteTestimonial(id: string): Promise<void> {
  await deleteDoc(doc(db, TESTIMONIALS, id));
  await refreshSite('testimonials');
}
