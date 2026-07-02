# World of Stone — Phase 3 Strategic Plan

**Date:** July 2, 2026  
**Focus:** Core functionality for AI-ready, leads-focused stone materials platform

---

## Executive Summary

This plan transforms World of Stone from a product catalog into an **AI-agent-ready business intelligence platform** that captures leads, tracks projects through their lifecycle (quote → invoice), and
generates structured data for Google Search agents and marketing automation.

**Key Strategic Insight:** Google's I/O 2026 announcements show Search agents will:

- Monitor listings in real-time for specific criteria (price, availability, materials, finishes)
- Auto-trigger actions (notifications, bookings, inquiries) when conditions match
- Use structured data (JSON-LD, schema.org) to understand your inventory
- Reward sites that provide **rich, accurate, up-to-date product data** with higher visibility

**Our Advantage:** By implementing robust product metadata, lead capture, and visibility controls now, World of Stone will be positioned as a premium stone supplier that AI agents _naturally rank
higher_.

---

## Part 1: Google Search I/O 2026 — Strategic Alignment

### What's Coming

1. **Search Agents** (Summer 2026)
   - AI agents scan websites 24/7 for products matching user criteria
   - Example: "Find South African stone suppliers with flagstone in stock under TTD 50/sq ft"
   - Agents evaluate: product data freshness, pricing accuracy, availability signals

2. **Agentic Booking & Action** (U.S. summer 2026, global later)
   - Users directly book or inquire through Search results
   - Your site needs: lead capture forms, instant quote generation, contact routing

3. **Generative UI in Search**
   - Google can generate custom dashboards showing: your product catalog, live inventory, pricing comparison
   - Your API endpoints must be robust and schema-compliant

4. **Personal Intelligence + Integration**
   - Google connects to CRM platforms (Gmail, Calendar, etc.)
   - Customers' historical purchases, preferences stored and shared with agents
   - Your leads data becomes golden for future re-engagement

### Our Positioning Strategy

**High-level goal:** Make World of Stone the **most data-friendly, AI-agent-optimized stone supplier** in the region.

**Tactical moves:**

1. ✅ **Rich Product Schema** — Ensure every product has: name, description, images, price (multiple SKUs), availability, material type, color, use case, dimensions
2. ✅ **Availability Signals** — Mark products as "in stock," "limited," "pre-order," "out of stock (restocking Date X)"
3. ✅ **Lead Capture + Routing** — Log every inquiry: source (product view, quote request, WhatsApp, form), client info, material interest
4. ✅ **Dynamic Pricing** — Support price variants (per sq ft, per sheet, custom) so agents can compare accurately
5. ✅ **Structured Metadata** — Ensure JSON-LD, OG tags, and schema.org markup are 100% accurate on all product pages
6. ✅ **API Discoverability** — Eventually expose: `/api/products?schema=json-ld` for agent crawlers (future enhancement)

**Why this matters:**

- Search agents will prefer suppliers with clear, fresh, structured data
- Lead capture gives you first-mover advantage in customer relationship ownership
- Your admin panel becomes a competitive moat: better data = better agent rankings = more visibility

---

## Part 2: Product Management Enhancements

### Current State

- ✅ Products have: name, materialType, color, price variants, images, featured, hidden, viewCount, inquiryCount
- ✅ Firebase + Cloudflare image storage
- ❌ No categories system (colorTags exist, but are free-form strings)
- ❌ No orphaned image cleanup on product deletion/image change
- ❌ No visibility control beyond hidden/featured (no "coming soon," "out of stock—restocking X date," etc.)
- ❌ No structured lead capture tied to products

### Phase 3 Implementation — Products

#### 1. **Upgrade Product Data Model** ✅

**New Product Interface Fields:**

```typescript
interface Product {
  // ... existing fields ...

  // CATEGORIES & TAGS (new)
  categories: string[]; // e.g., ["kitchen-tops", "walls", "flooring"]
  tags: ProductTag[]; // structured color+finish combos

  // VISIBILITY & AVAILABILITY (enhanced)
  visibility: 'public' | 'draft' | 'hidden' | 'coming-soon' | 'out-of-stock';
  availabilityDetails?: {
    status: 'in-stock' | 'limited' | 'pre-order' | 'out-of-stock';
    restockDate?: number; // unix ms (when it comes back)
    leadTime?: number; // days to deliver if ordered
    quantity?: number; // units in stock
  };

  // IMAGES WITH CLEANUP (enhanced)
  images: string[]; // Cloudflare URLs
  imageMetadata?: {
    [cloudflareId: string]: {
      uploadedAt: number;
      alternativeText?: string;
    };
  };

  // RICH METADATA FOR AGENTS (new)
  dimensions?: {
    length?: number; // mm or inches
    width?: number;
    thickness?: number;
    area?: number; // per unit (e.g., sheet size in sq ft)
  };
  weight?: number; // kg per sheet/unit
  finish?: 'polished' | 'honed' | 'brushed' | 'flamed' | 'riven' | 'other';
  durabilityRating?: number; // 1-10 (Mohs hardness for stone)
  maintenanceNotes?: string; // Care instructions
  origin?: string; // Country/region of sourcing

  // LEAD TRACKING (new)
  leadCaptureEnabled: boolean; // Show inquiry form on product page?
  inquiryTemplate?: string; // Pre-fill text for quote requests

  // SEO & AGENTS
  jsonLdData?: object; // Pre-computed schema.org markup
}

interface ProductTag {
  id: string;
  color: string; // hex code or name
  finish: 'polished' | 'honed' | 'brushed' | 'flamed' | 'riven' | 'other';
  description?: string; // "Midnight Black Polished"
}
```

**Firestore Migration Path:**

- Add new fields with safe defaults during next `updateProduct` call
- Existing products get: `visibility: 'public'`, `availabilityDetails: null`, `tags: []`
- No data loss; existing `colorTags` remain

#### 2. **Image Cleanup System** ✅

**Problem:** Deleted products or changed images leave orphaned files in Cloudflare.

**Solution:**

```typescript
// src/lib/imageCleanup.ts
import { deleteCloudflareImage } from '@/lib/cloudflare';

export async function orphanImageCheck(productId: string, oldImages: string[], newImages: string[]) {
  const removed = oldImages.filter((img) => !newImages.includes(img));

  for (const imageUrl of removed) {
    const cfId = extractCloudflareId(imageUrl);
    try {
      await deleteCloudflareImage(cfId);
      console.log(`✅ Cleaned orphaned image: ${cfId}`);
    } catch (err) {
      console.error(`❌ Failed to delete image ${cfId}:`, err);
      // Log to Firestore for admin review
      await logImageCleanupFailure(productId, cfId, err);
    }
  }
}

export async function cleanupProductImages(productId: string) {
  // Called on product deletion
  const product = await getProductById(productId);
  if (!product) return;

  for (const imageUrl of product.images) {
    const cfId = extractCloudflareId(imageUrl);
    try {
      await deleteCloudflareImage(cfId);
    } catch (err) {
      console.error(`Failed to delete: ${cfId}`, err);
    }
  }
}
```

**Integration Points:**

- `updateProduct()` calls `orphanImageCheck()` before saving
- `deleteProduct()` calls `cleanupProductImages()`
- Admin UI shows cleanup status (spinners, confirmations)

**Cloudflare API Setup:**

```typescript
// src/lib/cloudflare.ts
export async function deleteCloudflareImage(imageId: string) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/images/v1/${imageId}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
  });

  if (!response.ok) throw new Error(`Cloudflare delete failed: ${response.status}`);
}
```

#### 3. **Categories Management** ✅

**Predefined Categories:**

```typescript
const PRODUCT_CATEGORIES = ['kitchen-tops', 'walls', 'flooring', 'bathrooms', 'outdoor', 'stairs', 'fireplaces', 'decorative', 'other'];
```

**Admin UI:**

- Multi-select checkboxes on product form
- Display as filter pills on `/catalog?category=kitchen-tops`

#### 4. **Visibility States** ✅

**States & Use Cases:**

| Status         | Purpose                 | Shows on Catalog?   | Search Agents See? | Notes                                   |
| -------------- | ----------------------- | ------------------- | ------------------ | --------------------------------------- |
| `public`       | Live product            | ✅ Yes              | ✅ Yes             | Default; available for purchase/inquiry |
| `draft`        | Work in progress        | ❌ No               | ❌ No              | Under preparation; not yet public       |
| `hidden`       | Temporarily unavailable | ❌ No               | ❌ No              | Out of stock; may be restocked          |
| `coming-soon`  | Pre-announcement        | ⚠️ Limited (teaser) | ⚠️ Limited         | Agents show: "Coming X date"            |
| `out-of-stock` | Discontinued/seasonal   | ❌ No               | ❌ No              | Not available; no restock date          |

**Implementation:**

```typescript
// Filter in catalog query:
const publicProducts = products.filter((p) => p.visibility === 'public');

// Teaser mode for coming-soon:
const showcaseProducts = products.filter((p) => p.visibility === 'public' || (p.visibility === 'coming-soon' && showTeasers));

// JSON-LD schema markup:
const availability = {
  'in-stock': 'InStock',
  limited: 'LimitedAvailability',
  'pre-order': 'PreOrder',
  'out-of-stock': 'OutOfStock',
}[product.availabilityDetails?.status];
```

---

## Part 3: Lead Capture System

### Current State

- ✅ WhatsApp inquiry button on all product pages
- ❌ No structured lead database
- ❌ No lead source tracking
- ❌ No client info collection beyond WhatsApp message

### Phase 3 Implementation — Leads

#### 1. **Firestore Leads Collection** ✅

```typescript
interface Lead {
  id: string;

  // CLIENT INFO
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  clientCompany?: string;
  clientAddress?: string;

  // INTEREST
  productIds: string[]; // Which products they viewed/inquired about
  materialTypes: string[]; // e.g., ["marble", "granite"]
  categories: string[]; // e.g., ["kitchen-tops", "flooring"]

  // SOURCE TRACKING
  source: 'product-page' | 'quote-form' | 'contact-form' | 'whatsapp' | 'website-interaction';
  sourceUrl?: string; // page they inquired from
  referrer?: string; // utm_source, organic, etc.

  // ENGAGEMENT
  status: 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
  nextActionDate?: number;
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
  estimatedLifetimeValue?: number;
}
```

#### 2. **Lead Capture Triggers** ✅

**Automatic capture points:**

1. **Product Page View** — Click "Request Quote" or "Ask About Availability"
   - Capture: IP, product ID, product category
   - Optional: name, email, phone
2. **Quote Form Submission** — User generates quote request
   - Capture: client details, materials selected, quantity
3. **WhatsApp CTA Click** — Track when user clicks inquiry button
   - Capture: product ID, timestamp, user agent (mobile vs desktop)
4. **Contact Form** — General inquiry
   - Capture: email, message, referrer

**Implementation Pattern:**

```typescript
// src/lib/leads.ts
export async function createOrUpdateLead(data: Partial<Lead>) {
  const existing = await getLeadByPhone(data.clientPhone);

  if (existing) {
    // Merge: add new product IDs, update lastContactedAt, etc.
    return updateLead(existing.id, {
      ...data,
      productIds: [...new Set([...existing.productIds, ...data.productIds])],
      lastContactedAt: Date.now(),
    });
  }

  // New lead
  return createLead({
    ...data,
    status: 'new',
    createdAt: Date.now(),
    source: data.source || 'product-page',
  });
}

export async function captureProductInquiry(productId: string, clientInfo?: { name?: string; email?: string; phone?: string }) {
  const product = await getProductById(productId);

  return createOrUpdateLead({
    ...clientInfo,
    productIds: [productId],
    materialTypes: [product.materialType],
    categories: product.categories,
    source: 'product-page',
    sourceUrl: `/product/${product.slug}`,
  });
}
```

#### 3. **Admin Leads Dashboard** ✅

**New admin page:** `/admin/leads`

**Features:**

- Table: Client name, phone, latest interest, status, action date, created date
- Filters: status, source, material type, date range
- Search: client name, phone, email
- Bulk actions: add notes, update status, schedule follow-up, export to CSV
- View detail: all products viewed, contact history, linked jobs, notes
- Quick action: "Create Quote for This Client" (pre-fill form with their material interests)

**Metrics Dashboard:**

- Total leads (this month)
- Conversion rate (leads → jobs)
- Lead source breakdown (pie chart)
- Average time to quote
- Average lead value (TTD)
- Top materials requested
- Top regions/areas

---

## Part 4: Quote vs. Invoice System

### Current State

- ✅ Quote system exists: `/admin/jobs` → create job with line items
- ✅ PDF generation works
- ❌ Invoice concept separate from quote (needs clarification)
- ❌ No invoice generation or storage
- ❌ No payment tracking workflow

### Key Distinction

| Quote                                             | Invoice                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| **Purpose:** Estimate before work starts          | **Purpose:** Bill for completed work                              |
| **Content:** Materials, labor estimate, timeline  | **Content:** Services rendered, actual costs, taxes if applicable |
| **Status Flow:** quote → accepted → (in_progress) | **Status Flow:** invoiced → paid (or overdue, disputed)           |
| **Issued To:** Prospect/client                    | **Issued To:** Client (post-completion)                           |
| **Action:** Sign & approve                        | **Action:** Process payment                                       |
| **Lifetime:** 30 days (typical)                   | **Lifetime:** Until paid (Net 30, Net 60, etc.)                   |

### Phase 3 Implementation — Invoices

#### 1. **Invoice Data Model** ✅

```typescript
interface Invoice {
  id: string;
  invoiceNumber: string; // INV-2026-001 (format: INV-YYYY-###)

  // LINKED TO JOB (or standalone)
  linkedJobId?: string; // If created from an approved quote
  linkedProjectId?: string; // Completed project ref

  // CLIENT
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  clientAddress?: string;
  clientVAT?: string; // Tax ID if applicable

  // LINE ITEMS (same structure as jobs)
  lineItems: InvoiceLineItem[];

  // DATES
  issuedAt: number; // unix ms
  dueAt: number; // payment due date (issuedAt + terms)
  paidAt?: number; // when payment received

  // TOTALS
  subtotalTTD: number;
  taxAmount?: number; // VAT/GST if applicable
  discountAmount?: number; // If applied
  totalTTD: number;
  totalUSD?: number; // Calculated from rate

  // STATUS & PAYMENT
  status: 'draft' | 'issued' | 'paid' | 'overdue' | 'partial' | 'cancelled';
  paymentMethod?: 'bank-transfer' | 'cash' | 'check' | 'card' | 'other';
  paymentReference?: string; // Bank reference, check number, etc.

  // TERMS & NOTES
  paymentTerms?: string; // "Net 30", "Due on receipt", etc.
  notes?: string;
  internalNotes?: string; // Admin-only

  // METADATA
  createdAt: number;
  updatedAt: number;
}

interface InvoiceLineItem {
  id: string;
  description: string; // "Kitchen Countertop Installation"
  serviceType?: ServiceType;
  materialName?: string;
  quantity: number;
  unitPrice: number; // TTD
  lineTotal: number; // quantity × unitPrice
  notes?: string;
}
```

#### 2. **Invoice Workflow** ✅

**Scenario 1: Quote → Invoice**

```
1. Client approves quote in `/quote/[jobId]?token=xxx`
2. Admin updates job status: quote → accepted
3. Work completes; admin clicks "Create Invoice from This Job"
4. System pre-fills: client info, line items (can be edited)
5. Admin adjusts line items if needed (material costs changed, discount applied)
6. System generates invoice number, issues, sends PDF via email (future)
7. Client receives invoice; pays
8. Admin logs payment; updates status → paid
```

**Scenario 2: Standalone Invoice**

```
1. Admin creates invoice directly from `/admin/invoices`
2. Enters client name, phone, email
3. Adds line items manually
4. Generates PDF
5. Sends to client (email/WhatsApp)
6. Tracks payment
```

#### 3. **Admin Invoices Page** ✅

**New page:** `/admin/invoices`

**Features:**

- CRUD: Create, edit, view, delete invoices
- Modal form (similar to jobs)
- Table columns: Invoice #, Client, Issued Date, Due Date, Amount (TTD), Status, Actions
- Filters: status, date range, client name, amount range
- Quick actions: View PDF, Mark as Paid, Send Reminder, Duplicate for Recurring
- Search: invoice number, client name, phone

**Dashboard Stats:**

- Total issued (this month)
- Total unpaid (overdue + recent)
- Total paid (TTD this month)
- Overdue invoices count
- Average payment time

#### 4. **PDF Generation (Invoice)** ✅

**New component:** `src/lib/invoicePdf.tsx`

**Similar to Quote PDF, but:**

- Title: "INVOICE" (not "QUOTE")
- Status badge: "Paid" / "Unpaid" / "Overdue"
- **Payment info section:** Due date, payment method, bank details, notes
- **Footer includes:** Terms, invoice number, tracking reference

```typescript
// src/lib/invoicePdf.tsx
export function InvoicePDF({ invoice: Invoice }) {
  return (
    <Document>
      <Page>
        {/* Header */}
        <Text style={styles.title}>INVOICE</Text>
        <Text>{invoice.invoiceNumber} • {formatDate(invoice.issuedAt)}</Text>

        {/* Client Info */}
        <Section title="Bill To:">
          <Text>{invoice.clientName}</Text>
          <Text>{invoice.clientPhone}</Text>
          <Text>{invoice.clientEmail}</Text>
        </Section>

        {/* Due & Payment Info */}
        <Section title="Payment Terms:">
          <Text>Due: {formatDate(invoice.dueAt)}</Text>
          <Text>{invoice.paymentTerms}</Text>
        </Section>

        {/* Line Items Table */}
        <LineItemsTable items={invoice.lineItems} />

        {/* Totals */}
        <TotalsSection invoice={invoice} />

        {/* Footer */}
        <Text style={styles.footer}>
          {invoice.paymentTerms} • {invoice.status === 'paid' ? '✓ PAID' : 'PAYMENT DUE'}
        </Text>
      </Page>
    </Document>
  );
}
```

**API Route:** `GET /api/invoice/[invoiceId]/pdf` (similar to quote)

---

## Part 5: Admin Panel Enhancements

### Current State

- ✅ Dashboard (basic stats)
- ✅ Products CRUD
- ✅ Projects CRUD
- ✅ Promotions CRUD
- ✅ Jobs/Quotes CRUD
- ❌ Leads management
- ❌ Invoices management
- ❌ Advanced analytics/reporting
- ❌ User/role management

### Phase 3 Implementation — Admin Structure

**Updated Admin Layout:**

```
/admin/
├── login/
├── (main routes)
│   ├── page.tsx (dashboard)
│   ├── products/
│   ├── projects/
│   ├── promotions/
│   ├── jobs/ (quotes)
│   ├── leads/             ← NEW
│   ├── invoices/          ← NEW
│   ├── analytics/         ← NEW
│   └── settings/          ← NEW (future: user mgmt, api keys, webhooks)
```

#### 1. **Analytics Dashboard** ✅

**New page:** `/admin/analytics`

**Sections:**

- **Traffic & Engagement:** Product views trend, inquiry rate, catalog searches
- **Lead Funnel:** Leads → Quoted → Accepted → Completed
- **Revenue:** Total quoted (TTD), total invoiced (TTD), total paid (TTD)
- **Top Performers:** Best-viewed products, most-inquired categories, most profitable services
- **Geographic:** Client locations (if captured), region breakdown
- **Trends:** Month-over-month growth, seasonal patterns

**Export:** CSV/PDF reports for sharing

#### 2. **Settings** ✅

**New page:** `/admin/settings`

**Sections:**

- **Company Info:** Name, address, phone, email, tax ID
- **Business Terms:** Default payment terms, invoice/quote validity period
- **Currency:** TTD → USD exchange rate (update periodically)
- **Email Notifications:** Send invoice/quote PDFs automatically (future)
- **Webhooks:** For CRM/accounting integrations (future)
- **API Keys:** For programmatic access (future)

---

## Part 6: Leads → Revenue Pipeline

### Goal

Track a lead from first inquiry → conversion → ongoing relationship

**Dashboard showing:**

1. **Lead Status Funnel:** new → contacted → quoted → won/lost
2. **Revenue Attribution:** Which leads generated which jobs/invoices?
3. **Client Lifetime Value:** Total TTD from a single lead over time
4. **Repeat Customers:** Leads that have resulted in multiple projects

**Implementation Points:**

```typescript
// On quote acceptance:
await updateLead(leadId, { status: 'quoted' });

// On job completion:
await updateLead(leadId, { status: 'won', convertedAt: Date.now() });

// Track revenue:
const leadRevenue = invoices.filter((inv) => inv.linkedJobId?.linkedTo?.leadId === leadId).reduce((sum, inv) => sum + inv.totalTTD, 0);
```

---

## Part 7: Implementation Roadmap

### Week 1 — Foundation

- [ ] **Firestore Migration**
  - Add fields to products: `categories`, `tags`, `visibility`, `availabilityDetails`, `dimensions`, `finish`, `origin`, `jsonLdData`
  - Create leads collection schema
  - Create invoices collection schema
  - Add image cleanup helper functions

- [ ] **Image Cleanup System**
  - Implement `orphanImageCheck()` and `cleanupProductImages()`
  - Test with mock Cloudflare API calls
  - Integrate into `updateProduct()` and `deleteProduct()`

### Week 2 — Leads Management

- [ ] **Leads Collection & Capture**
  - Build `src/lib/firestore.ts` functions: `createLead()`, `getLeads()`, `updateLead()`, etc.
  - Create `/admin/leads` page with table, filters, search
  - Add leads detail modal (view all contact history, linked jobs)

- [ ] **Lead Capture Triggers**
  - Add "Request Quote" button to product detail pages
  - Capture inquiries when users click WhatsApp button
  - Log product views + inquiries automatically

### Week 3 — Invoices System

- [ ] **Invoices Collection & API**
  - Build `src/lib/firestore.ts` functions: `createInvoice()`, `getInvoices()`, `updateInvoice()`, `deleteInvoice()`
  - Create `/admin/invoices` page with CRUD modal, table, filters

- [ ] **Invoice PDF Generation**
  - Create `src/lib/invoicePdf.tsx` component
  - Build `/api/invoice/[invoiceId]/pdf` route
  - Test PDF download and email delivery (future)

### Week 4 — Integration & Polish

- [ ] **Quote → Invoice Workflow**
  - Add "Create Invoice from This Job" button on `/admin/jobs`
  - Pre-fill invoice form with job data

- [ ] **Product Enhancements**
  - Update product forms to include new fields: categories, tags, visibility, availability details
  - Add visibility control UI (dropdown or status badge)
  - Test cascading image cleanup

- [ ] **Admin Dashboard Updates**
  - Add leads metrics to dashboard
  - Add invoices metrics to dashboard
  - Show conversion funnel (leads → quotes → invoices)

- [ ] **Analytics Dashboard**
  - Create `/admin/analytics` with charts, trends, export

### Week 5 — Testing & Launch

- [ ] **QA & Bug Fixes**
  - Test all CRUD operations
  - Verify image cleanup works (both single image change + product deletion)
  - Test PDF generation and downloads
  - Mobile-responsive admin UI

- [ ] **Data Seeding**
  - Add sample leads, invoices to staging environment
  - Test report generation

- [ ] **Documentation**
  - Update BRIEF.md with new features
  - Document lead capture flow
  - Document quote → invoice workflow

---

## Part 8: Long-term Extensions (Phase 4+)

### AI-Agent Readiness (Q3 2026)

1. **API Endpoints for Agents**
   - `GET /api/products?filter=in-stock&category=kitchen-tops&priceMax=50` → JSON-LD
   - `GET /api/products/[slug]` → Full schema.org Product markup
   - Cache-control headers for agent crawlers

2. **Structured Data Enhancement**
   - Every product has complete JSON-LD with: name, description, image, price, availability, manufacturer, material
   - Breadcrumb schema on catalog pages
   - Organization schema on homepage

3. **Lead Capture API**
   - `POST /api/inquiries` for third-party integrations
   - Webhook support for CRM integrations (Zoho, Pipedrive, etc.)

4. **Email Notifications** (deferred from Phase 3)
   - Automatic invoice PDF delivery
   - Quote acceptance reminders
   - Payment overdue notices
   - Lead follow-up reminders

5. **Accounting Integration**
   - Export invoices to QuickBooks, Xero, Wave
   - Auto-reconciliation of payments

6. **CRM Integration**
   - Sync leads to CRM platform
   - Sync completed jobs as opportunities
   - Track customer interactions

---

## Part 9: Tech Stack & Dependencies

### New Packages (if needed)

```json
{
  "@react-pdf/renderer": "4.5.1", // Already installed for quotes
  "uuid": "^10.0.0", // For access tokens, lead IDs
  "date-fns": "^4.0.0", // Date formatting
  "recharts": "^2.14.0", // Already for dashboards
  "zustand": "^4.5.0" // Optional: state management for admin
}
```

### Firestore Indexes

Create composite indexes:

- `leads: { source, createdAt }` (for lead source reports)
- `invoices: { status, dueAt }` (for overdue tracking)
- `products: { visibility, categories }` (for catalog queries)

### Cloudflare Image Deletion

Requires:

- `CLOUDFLARE_ACCOUNT_ID` ✅ (already in .env.local)
- `CLOUDFLARE_API_TOKEN` ✅ (already in .env.local)
- Ensure token has "Images:Edit" permissions

---

## Part 10: Success Metrics

### By End of Phase 3

- [ ] **Product Data Completeness:** 100% of products have categories, tags, visibility status
- [ ] **Lead Capture:** Every inquiry tracked; dashboard shows lead source breakdown
- [ ] **Image Cleanup:** Zero orphaned images in Cloudflare after product changes/deletions
- [ ] **Invoice Workflow:** Ability to generate invoices from quotes; track payment status
- [ ] **Admin UX:** All CRUD operations <2 seconds; filters/searches responsive
- [ ] **Data Integrity:** All timestamps, TTD/USD conversions correct and consistent

### By Q3 2026 (Google Agents Launch)

- [ ] **Schema Compliance:** 100% of product pages pass schema.org validation
- [ ] **AI-Agent Readiness:** Agents can correctly parse product data, pricing, availability
- [ ] **Lead Volume:** 3x increase in qualified leads vs. current WhatsApp-only method
- [ ] **Conversion Rate:** Improved from quote-to-invoice through better lead nurturing
- [ ] **Revenue Growth:** 20%+ increase in monthly billed amount (invoiced TTD)

---

## Conclusion

World of Stone is positioned to **dominate regional search results** by 2026 because:

1. **We own our data** — No reliance on third-party marketplaces; full control over product metadata, pricing, availability
2. **We capture leads first** — Direct relationship with prospects; no middleman
3. **We're structured for AI** — Rich, accurate, up-to-date data that agents prefer
4. **We generate revenue** — Complete quote → invoice pipeline; can track ROI per lead source

**Next action:** Confirm approval of this roadmap, then we proceed with Week 1 foundation work.
