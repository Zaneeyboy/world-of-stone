export type MaterialType = 'granite' | 'marble' | 'quartz' | 'quartzite' | 'limestone' | 'travertine' | 'sandstone' | 'slate' | 'onyx' | 'coral_stone' | 'flagstone' | 'other';

export type AvailabilityStatus = 'in_stock' | 'limited' | 'out_of_stock' | 'by_order';

export type ProductVisibility = 'public' | 'draft' | 'hidden' | 'coming-soon' | 'out-of-stock';

export type ProductFinish = 'polished' | 'honed' | 'brushed' | 'flamed' | 'riven' | 'other';

export interface ProductTag {
  id: string;
  color: string; // hex code or name
  finish: ProductFinish;
  description?: string; // e.g. "Midnight Black Polished"
}

export interface AvailabilityDetails {
  status: AvailabilityStatus;
  restockDate?: number; // unix timestamp when item will be back
  leadTimeDays?: number; // days to deliver if ordered
  quantity?: number; // units in stock (optional)
}

export interface ProductDimensions {
  length?: number; // mm
  width?: number; // mm
  thickness?: number; // mm
  area?: number; // per unit, e.g. sq ft for a slab
}

export interface ProductImageMetadata {
  [cloudflareId: string]: {
    uploadedAt: number;
    alternativeText?: string;
  };
}

export interface MaterialCharacteristics {
  veining?: boolean; // Visible veining patterns
  speckled?: boolean; // Colored splotches
  glassParticles?: boolean; // Glass-like inclusions
  crystalFilled?: boolean; // Crystal formations
  porous?: boolean; // Porous/textured surface
  fossils?: boolean; // Fossil inclusions
  layered?: boolean; // Visible layers/banding
  variegated?: boolean; // Multiple color variations
  translucent?: boolean; // Light transmission (onyx, alabaster)
  metallic?: boolean; // Metallic veins or flecks
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  materialType: MaterialType;
  color: string;
  colorTags: string[]; // legacy: comma-separated colors

  // ─── PRICING ──────────────────────────────────────────
  price?: number | null; // null = price on inquiry (backward compat)
  pricePerSqFt?: number | null; // TTD per sq ft
  pricePerSheet?: number | null; // TTD per full slab/sheet
  priceUnit?: string; // legacy: "per m²"

  // ─── IMAGES & METADATA ────────────────────────────────
  images: string[]; // Cloudflare URLs
  coverImageIndex?: number; // which image is the primary/cover image (default: 0)
  imageMetadata?: ProductImageMetadata; // track Cloudflare IDs for cleanup

  // ─── VISIBILITY & CATEGORIZATION (NEW) ─────────────────
  visibility: ProductVisibility; // public | draft | hidden | coming-soon | out-of-stock
  categories: string[]; // e.g. ["kitchen-tops", "walls", "flooring"]
  tags: ProductTag[]; // structured color + finish combos

  // ─── MATERIAL CHARACTERISTICS ──────────────────────────
  characteristics?: MaterialCharacteristics; // veining, speckled, glass particles, etc.
  searchTags?: string[]; // for advanced filtering (e.g., ["veined", "speckled", "luxury"])

  // ─── AVAILABILITY (ENHANCED) ──────────────────────────
  availability: AvailabilityStatus; // legacy field
  availabilityDetails?: AvailabilityDetails; // new: restock date, lead time, qty

  // ─── PRODUCT SPECIFICATIONS (NEW) ─────────────────────
  dimensions?: ProductDimensions; // length, width, thickness, area per unit
  weight?: number; // kg per sheet/unit
  finish?: ProductFinish; // polished, honed, brushed, etc.
  durabilityRating?: number; // 1-10 (Mohs scale for stone)
  maintenanceNotes?: string; // care instructions
  origin?: string; // country/region of sourcing

  // ─── LEGACY & ADMIN ────────────────────────────────────
  featured: boolean;
  hidden: boolean; // legacy visibility (deprecated; use `visibility` instead)
  deleted?: boolean; // soft-delete flag
  useCases: string[]; // e.g. ["kitchen", "flooring", "walls"]
  countryOfOrigin?: string; // legacy (use `origin` instead)

  // ─── ANALYTICS & LEAD CAPTURE ─────────────────────────
  viewCount: number;
  inquiryCount: number;
  shareCount?: number;
  leadCaptureEnabled?: boolean; // show inquiry form on product page
  inquiryTemplate?: string; // pre-fill text for quote requests

  // ─── ADMIN ────────────────────────────────────────────
  rankOrder?: number; // admin-defined sorting
  jsonLdData?: object; // pre-computed schema.org markup

  // ─── TIMESTAMPS ───────────────────────────────────────
  createdAt: number; // unix timestamp
  updatedAt: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  category: 'kitchen' | 'flooring' | 'commercial' | 'bathroom' | 'outdoor' | 'other';
  images: string[];
  beforeImages?: string[];
  location?: string;
  linkedMaterialIds?: string[];
  linkedMaterialNames?: string[];
  linkedJobIds?: string[];
  linkedJobNumbers?: string[];
  linkedJobStatuses?: string[];
  linkedJobValueTTD?: number;
  materialTypes?: MaterialType[];
  materialUses?: string[];
  colors?: string[];
  featured: boolean;
  completedAt?: number;
  createdAt: number;
}

export interface Promotion {
  id: string;
  title: string;
  message: string;
  active: boolean;
  type: 'banner' | 'badge' | 'popup';
  productIds?: string[]; // affected products, empty = global
  discountType?: 'percent' | 'fixed_ttd';
  discountValue?: number;
  targetPricingModes?: Array<'sqft' | 'sheet' | 'unit' | 'any'>;
  targetMaterialTypes?: MaterialType[];
  minLineAmountTTD?: number;
  popupMessage?: string;
  createdAt: number;
  expiresAt?: number;
}

// ─── BLOG ─────────────────────────────────────────────────────────────────────

export type BlogPostStatus = 'draft' | 'published' | 'scheduled' | 'archived';

export type BlogCategory = 'design-tips' | 'material-guide' | 'project-showcase' | 'maintenance' | 'trends' | 'company-news' | 'other';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  status: BlogPostStatus;
  featured: boolean;
  category: BlogCategory;
  tags: string[];
  keywords: string[];
  featuredImage: string;
  featuredImageAlt: string;
  socialImage: string;
  socialImageAlt: string;
  socialTitle?: string;
  socialDescription?: string;
  metaDescription: string;
  authorName: string;
  publishedAt?: number;
  scheduledFor?: number;
  archivedAt?: number;
  rankOrder?: number;
  viewCount: number;
  clickCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface InquiryPayload {
  productId?: string;
  productName?: string;
  productSlug?: string;
  name: string;
  phone: string;
  message: string;
}

export type SortOption = 'newest' | 'most_viewed' | 'price_asc' | 'price_desc' | 'featured';

export interface FilterState {
  materialType: MaterialType | '';
  color: string;
  priceMin: number | '';
  priceMax: number | '';
  availability: AvailabilityStatus | '';
}

// ─── Jobs / Quoting ───────────────────────────────────────────────────────────

export type JobStatus = 'quote' | 'accepted' | 'in_progress' | 'completed' | 'invoiced' | 'paid' | 'cancelled';

export type ServiceType = 'kitchen_top' | 'backsplash' | 'waterfall_edge' | 'vanity' | 'staircase' | 'wall_cladding' | 'pool_edge' | 'fountain' | 'flooring' | 'other';

export interface JobLineItem {
  id: string;
  description: string;
  serviceType: ServiceType;
  materialId?: string;
  materialName?: string;
  // Pricing mode: sq ft OR sheets OR flat unit price (one set per line item)
  sqft?: number;
  pricePerSqFt?: number; // TTD
  sheets?: number;
  pricePerSheet?: number; // TTD
  quantity?: number;
  unitPrice?: number; // TTD flat unit
  lineTotal: number; // TTD
  originalLineTotalTTD?: number;
  discountAmountTTD?: number;
  appliedPromotionId?: string;
  appliedPromotionTitle?: string;
  notes?: string;
}

export interface Job {
  id: string;
  jobNumber: string; // e.g. 000001
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  clientAddress?: string;
  title: string;
  status: JobStatus;
  lineItems: JobLineItem[];
  notes?: string;
  totalAmountTTD: number;
  totalAmountUSD?: number; // derived via exchange rate
  accessToken: string; // UUID used in /quote/[jobId]?token=xxx
  // Invoice fields
  invoiceNumber?: string; // e.g. INV-2026-001
  invoicedAt?: number;
  paymentDueDate?: number;
  paymentTerms?: 'fifty_down_completion' | 'on_completion';
  paymentTermsDays?: 7 | 14 | 30;
  vatPercent?: number; // 0 or 12.5 (TT VAT rate)
  // Client link (Phase D)
  clientId?: string;
  createdAt: number;
  updatedAt: number;
  acceptedAt?: number;
  completedAt?: number;
  paidAt?: number;
  // Running financial rollups from linked invoices/payments
  invoiceIds?: string[];
  amountPaidTTD?: number;
  balanceRemainingTTD?: number;
  // Promotion snapshot captured at quote creation/update time
  subtotalBeforeDiscountTTD?: number;
  discountAmountTTD?: number;
  appliedPromotionIds?: string[];
  appliedPromotionSummary?: string[];
  usesManualTotal?: boolean;
}

// ─── Clients ─────────────────────────────────────────────────────────────────

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

// ─── LEADS ────────────────────────────────────────────────────────────────────

export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'won' | 'lost';

export type LeadSource = 'product-page' | 'quote-form' | 'contact-form' | 'whatsapp' | 'website-interaction';

export interface Lead {
  id: string;

  // CLIENT INFO
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  clientCompany?: string;
  clientAddress?: string;

  // INTEREST
  productIds: string[]; // Products they viewed/inquired about
  materialTypes: string[]; // e.g., ["marble", "granite"]
  categories: string[]; // e.g., ["kitchen-tops", "flooring"]

  // SOURCE TRACKING
  source: LeadSource;
  sourceUrl?: string; // page they inquired from
  referrer?: string; // utm_source, organic, etc.

  // ENGAGEMENT
  status: LeadStatus;
  nextActionDate?: number; // unix timestamp
  notes?: string;

  // LIFECYCLE
  createdAt: number;
  lastContactedAt?: number;
  convertedAt?: number; // when status → 'won'

  // CRM SYNC
  linkedJobIds?: string[]; // Associated quotes/jobs
  linkedProjectIds?: string[]; // Completed projects from this lead

  // MARKETING
  tags: string[]; // "high-value", "recurring", "referral", etc.
  estimatedLifetimeValue?: number; // TTD
}

// ─── INVOICES ─────────────────────────────────────────────────────────────────

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'overdue' | 'partial' | 'cancelled';

export type PaymentMethod = 'bank-transfer' | 'cash' | 'check' | 'card' | 'other';

export interface InvoicePaymentRecord {
  amountTTD: number;
  paidAt: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  notes?: string;
}

// ─── TESTIMONIALS ────────────────────────────────────────────────────────────

export type TestimonialStatus = 'pending' | 'approved' | 'rejected';

export interface Testimonial {
  id: string;
  clientName: string;
  clientEmail?: string;
  clientCompany?: string;
  testimonialText: string;
  rating?: number; // 1-5 stars (optional)
  imagePath?: string; // Cloudflare image path for profile picture
  proofImages?: string[]; // Optional client-submitted proof images (max 3)
  linkedProjectId?: string;
  linkedJobId?: string;
  projectTitle?: string;
  invitationToken?: string;
  source: 'website' | 'email' | 'referral' | 'google' | 'other'; // Where the testimonial came from
  reviewUrl?: string; // link to the original review (Google reviews added by the admin)
  reviewDate?: number; // when the original review was posted
  hidden?: boolean; // approved but kept off the site
  displayOrder?: number; // lower shows first; unset goes after, newest first
  status: TestimonialStatus; // pending = awaiting approval, approved = shows publicly
  createdAt: number;
  approvedAt?: number; // When admin approved
  approvedBy?: string; // Admin user ID who approved
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  serviceType?: ServiceType;
  materialName?: string;
  quantity: number;
  unitPrice: number; // TTD
  lineTotal: number; // quantity × unitPrice (TTD)
  discountAmountTTD?: number;
  notes?: string;
  sqft?: number;
  pricePerSqFt?: number; // TTD
  sheets?: number;
  pricePerSheet?: number; // TTD
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // INV-2026-001

  // LINKED TO JOB (or standalone)
  linkedJobId?: string; // If created from an approved quote
  linkedProjectId?: string; // Completed project ref

  // CLIENT
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  clientAddress?: string;
  clientVAT?: string; // Tax ID if applicable

  // LINE ITEMS
  lineItems: InvoiceLineItem[];

  // DATES
  issuedAt: number; // unix ms
  dueAt: number; // payment due date
  paidAt?: number; // when payment received

  // TOTALS
  subtotalTTD: number;
  taxAmount?: number; // VAT/GST if applicable
  discountAmount?: number;
  totalTTD: number;
  totalUSD?: number; // calculated from rate

  // STATUS & PAYMENT
  status: InvoiceStatus;
  paymentMethod?: PaymentMethod;
  paymentReference?: string; // Bank reference, check number, etc.

  // TERMS & NOTES
  paymentTerms?: string; // "Net 30", "Due on receipt", etc.
  notes?: string;
  internalNotes?: string; // Admin-only

  // Installment tracking
  amountPaidTTD?: number;
  balanceRemainingTTD?: number;
  paymentHistory?: InvoicePaymentRecord[];

  // METADATA
  createdAt: number;
  updatedAt: number;
}
