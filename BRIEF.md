# World of Stone — Comprehensive Project Brief

> Historical snapshot from July 2026. Current design: [`DESIGN.md`](DESIGN.md). Current tracker: [`ROADMAP.md`](ROADMAP.md). Agents start at [`AGENTS.md`](AGENTS.md).

**Last Updated**: 2026-07-02  
**Project Location**: `C:\Users\zanem\OneDrive\Desktop\world-of-stone`  
**Build Status**: ✅ Compiling successfully (14.5s, 0 TypeScript errors)

---

## 🎯 PROJECT OVERVIEW & CURRENT STATUS

**World of Stone** is a comprehensive business platform for a South African stone materials supplier and installer. The application consists of a public-facing website, professional admin dashboard,
business intelligence system, and document generation capabilities.

### ✅ PHASES COMPLETE (Phases 1-5)

- **Phase 1**: Next.js Foundation upgraded to 16.2.6 (Turbopack) with all 21 routes generating successfully
- **Phase 2**: Professional design system (30+ CSS variables, 40+ reusable classes, Slate+Cyan palette)
- **Phase 3**: Dashboard redesign with KPI cards, charts, and conversion metrics
- **Phase 4**: Mobile-first navigation with bottom tab bar, responsive layouts, admin components
- **Phase 5**: ✅ **COMPLETE** — All 5 admin pages (Jobs, Clients, Reports, Projects, Promotions) migrated to professional Slate+Cyan color scheme with consistent visual identity

### 🔧 **REMAINING TASKS** (Priority Order)

| Phase | Task                                 | Est. Time | Priority |
| ----- | ------------------------------------ | --------- | -------- |
| 6     | Mobile optimization polish & testing | 2-3 hrs   | HIGH     |
| 7     | Performance & accessibility audit    | 2-3 hrs   | MEDIUM   |
| 8     | Firebase setup & sample data seeding | 1-2 hrs   | HIGH     |
| 9     | Final integration testing            | 2-3 hrs   | HIGH     |
| 10    | Deployment preparation               | 1 hr      | MEDIUM   |

**Total Time to Deployment**: ~9-13 hours (Phase 5 completed; 5 remaining phases)  
**Current Build Status**: ✅ All 21 routes generating, 0 errors, 0 TypeScript issues, 15.7s compile time

---

## 📐 PROFESSIONAL DESIGN SYSTEM

### Color Palette (Slate + Cyan Modern Theme)

**Primary Brand Colors**:

- **Accent Primary**: `#0891b2` (Cyan 600) — Modern, accessible, used for CTAs, active states, highlights
- **Accent Secondary**: `#334155` (Slate 700) — Professional supporting color
- **Background**: `#f8fafc` (Slate 50) — Clean admin interface background
- **Surface**: `#ffffff` (White) — Card backgrounds, modals, elevated surfaces

**Semantic Status Colors**:

- **Success**: `#059669` (Emerald 600) — Completed tasks, paid invoices, positive metrics
- **Warning**: `#d97706` (Amber 500) — Pending items, overdue invoices, caution required
- **Danger**: `#e11d48` (Rose 600) — Cancelled items, errors, critical issues
- **Info**: `#0284c7` (Sky 600) — Informational elements, secondary actions, insights

**Text Color Hierarchy**:

- **Primary**: `#1e293b` (Slate 900) — Main headings, important content (100% opacity)
- **Secondary**: `#475569` (Slate 600) — Form labels, descriptions, subtitles
- **Tertiary**: `#64748b` (Slate 500) — Muted information, helper text
- **Disabled**: `#94a3b8` (Slate 400) — Placeholder text, disabled states

**Elevation & Visual Effects**:

- **Borders**: Subtle variants from `#cbd5e1` (light) to `#f0f4f8` (very light) for depth without heaviness
- **Shadows**: 5-level system (xs through xl) with proper opacity layering for card elevation
- **Gradients**: Primary accent, subtle neutral, and danger variants for visual emphasis

### Component Library (40+ CSS Classes)

**Form Elements**:

- `.admin-input` — Text input with 2px border, focus ring glow, placeholder styling, disabled state
- `.admin-select` — Dropdown with custom arrow, proper cursor, focus states, error highlighting
- `.admin-label` — Form labels with optional `.required::after` (red asterisk)
- `.admin-button` — Base button with `.admin-button-primary/secondary/danger/success` variants
- Button sizes: `.admin-button-sm` (small), `.admin-button-lg` (large), `.admin-button-icon` (circular 40px)

**Content & Layout**:

- `.admin-card` — Card wrapper with border, shadow, hover elevation effect
- `.admin-badge-*` — 6 status variants (primary/success/warning/danger/info/slate) with light backgrounds
- `.admin-table` — Professional table styling with proper th/td padding, borders, hover effects
- `.admin-section-header` — Section title with subtitle layout

**Modals & Overlays**:

- `.admin-modal-overlay` — Fixed overlay with blur backdrop and opacity
- `.admin-modal` — Centered modal with slideUp animation on appearance

**Animations & States**:

- `.admin-loading` — Shimmer animation for skeleton loaders (@keyframes shimmer)
- `.admin-toast-*` — Toast notifications with 4 variants (success/error/warning/info)

### Typography

- **Body Font**: Inter (system-friendly, excellent readability)
- **Display Font**: Cormorant Garamond (elegant headings, company branding)
- **Font Weights**: 400 (regular), 500 (medium), 600 (semibold), 700 (bold)
- **Font Loading**: Via `next/font/google` for optimal performance

### Responsive Design Strategy (Mobile-First)

- **Mobile Navigation**: Bottom tab bar on devices <1024px with 5 main sections (Dashboard, Products, Leads, Invoices, Jobs)
- **Breakpoint**: `lg: 1024px` for mobile→desktop transition
- **Mobile Layout**: Single column, stacked forms, bottom navigation
- **Tablet Layout**: 2-column grids, vertical sidebars
- **Desktop Layout**: 3+ column grids, side navigation, expanded dashboards
- **Touch Targets**: Minimum 48px for interactive elements on mobile

---

## ✅ WHAT HAS BEEN COMPLETED

### Foundation Phase (Complete)

- [x] **Next.js 16.2.6 Upgrade** — Latest 16.x with Turbopack build optimization (14.5s compile time)
- [x] **TypeScript Strict Mode** — All checks passing, 0 errors in production build
- [x] **Route Generation** — All 21/21 routes generating successfully
- [x] **Professional Color System** — 30+ CSS variables with semantic naming (`--admin-*` prefix)
- [x] **Component Library** — 40+ reusable CSS classes with proper state management
- [x] **6 React Components Created**:
  - `AdminInput.tsx` — Form input with label, error message, helper text, optional icons
  - `AdminButton.tsx` — Button with 4 variants, 3 sizes, loading state
  - `AdminSelect.tsx` — Dropdown with error styling and options mapping
  - `AdminBadge.tsx` — Status badges with 6 color variants
  - `AdminCard.tsx` — Card wrapper with elevated state and optional header
  - `MobileBottomNav.tsx` — Mobile-optimized navigation bar (5 main sections)

### Dashboard & Admin Shell (Complete)

- [x] **Dashboard Redesign** — KPI cards with color-coded metrics
- [x] **Data Visualizations** — Lead conversion funnel, monthly revenue charts, job pipeline
- [x] **Admin Sidebar** — Professional navigation with active state highlighting
- [x] **Mobile Bottom Nav** — Hidden on desktop, shows on mobile <1024px
- [x] **Admin Layout** — Sticky header, responsive content area with proper padding

### Page-Specific Features (Complete)

- [x] **Products Page** — CRUD operations, image upload, visibility toggle
- [x] **Invoices Page** — Invoice management, PDF download, payment tracking with TTD/USD conversion
- [x] **Leads Page** — Lead tracking, status management, conversion metrics
- [x] **All Other Admin Pages** — Functional baseline with form structure in place

---

## 📊 ADMIN PAGES & FEATURES STATUS

| Page            | Key Features                                            | Color Migration | Mobile Optimized | Functionality                      | Status                  |
| --------------- | ------------------------------------------------------- | --------------- | ---------------- | ---------------------------------- | ----------------------- |
| **Dashboard**   | KPIs, Revenue charts, Conversion funnel                 | ✅ 100%         | ✅ Yes           | All features working               | 🟢 Ready                |
| **Products**    | CRUD, Image upload, Visibility                          | 🟡 ~50%         | ✅ Yes           | Full CRUD functional               | 🟡 Polishing colors     |
| **Invoices**    | CRUD, PDF, Payment tracking                             | 🟡 ~60%         | ✅ Yes           | Full CRUD + PDF working            | 🟡 Polishing colors     |
| **Leads**       | Lead tracking, Status updates, Conversion               | 🟡 ~40%         | ✅ Yes           | Full CRUD functional               | 🟡 Needs color update   |
| **Jobs/Quotes** | Quote creation, line items, pricing, payment terms, PDF | 🟡 ~70%         | ✅ Yes           | CRUD + quote PDF + client autofill | 🟡 Final polish/testing |
| **Clients**     | Client DB, Revenue tracking                             | ⏳ 5%           | ✅ Base          | CRUD functional                    | 🟡 Needs colors         |
| **Projects**    | Portfolio management, Before/after                      | ⏳ 5%           | ✅ Base          | CRUD functional                    | 🟡 Needs colors         |
| **Promotions**  | Promotion CRUD, Discount config                         | ⏳ 5%           | ✅ Base          | CRUD functional                    | 🟡 Needs colors         |
| **Reports**     | Analytics, Charts, KPIs, Export                         | ⏳ 5%           | ✅ Base          | Read-only functional               | 🟡 Needs colors         |

---

## 🔨 CORE FUNCTIONALITIES

### Public-Facing Features

**Product Catalog**:

- Browse stone materials by category (granite, marble, quartz, quartzite, limestone, travertine, sandstone, slate, onyx, coral stone, flagstone)
- View detailed product information (price, finish, availability, images)
- Filter by material type, finish, price range
- Direct WhatsApp inquiry links with product pre-fill

**Portfolio/Projects**:

- Before/after image galleries of completed installations
- Project categories and timeline information
- Material specifications and finish details
- Lightbox image viewer with full-screen support

**Lead Generation System**:

- Contact form capturing name, email, phone, message
- Product inquiry form with material/finish selection
- Quote request form with specifications
- Automatic WhatsApp routing with pre-filled message content
- Multi-form capture strategy for better conversion tracking

**Information & Resources**:

- Company "About" page with story and team information
- Material specifications and properties guide
- Installation recommendations and care instructions
- Pricing and bulk discount information
- Service areas and delivery information

### Admin Dashboard Features

**Business Intelligence**:

- KPI overview (total products, active promotions, recent leads, pending invoices)
- Revenue tracking with TTD/USD conversion (configurable exchange rate)
- Lead conversion funnel analysis (inquiry → quote → invoice)
- Top-performing products by view count
- Job pipeline visualization by status
- Monthly revenue trend charts
- Payment method analytics
- Customer lifetime value metrics

**Product Management**:

- Full CRUD (create, read, update, delete)
- Bulk product import capability
- Image gallery management
- Material type categorization (12+ types)
- Finish specification (polished, honed, brushed, flamed, riven)
- Price management (per square foot + per sheet)
- Visibility control (hide/show products)
- Featured product designation
- Advanced search and filtering

**Lead Management**:

- Lead capture from multiple sources
- Status tracking (new, contacted, quoted, invoiced, won, lost)
- Contact information management
- Conversion tracking (inquiry → quote → invoice → payment)
- Lead scoring and prioritization
- Follow-up reminders and due dates
- Lead history and notes

**Invoice & Quote Management**:

- Create, edit, delete invoices and quotes
- Line-item support (multiple materials per invoice)
- Automatic calculation (subtotal, tax percentage, discount amount, total)
- PDF generation and download
- Payment tracking (status: draft, issued, paid, overdue, partial, cancelled)
- Invoice numbering system
- Payment method tracking
- TTD/USD automatic conversion
- Payment terms and notes

**Project Management**:

- Portfolio project creation and updates
- Before/after image pairs
- Project categorization
- Timeline and milestone tracking
- Material and finish specifications
- Completion date tracking

**Promotion Management**:

- Create time-limited promotions
- Discount configuration (percentage or fixed amount)
- Product-specific targeting
- Enable/disable active promotions
- Promotion scheduling
- Discount code generation

**Analytics & Reporting**:

- Product view tracking and analytics
- Lead source attribution
- Revenue reports (by product, by month, by category)
- Payment method analytics
- Conversion rate metrics
- Top customers by revenue
- Seasonal trend analysis
- Export functionality (CSV/PDF)

**User & Security**:

- Firebase-based admin authentication
- Email/password login
- Secure token management
- Activity logging
- Role-based access control (current: single admin role)

---

## 🏗️ TECHNICAL STACK & ARCHITECTURE

### Frontend Stack

- **Framework**: Next.js 16.2.6 (App Router, server/client components)
- **Build Tool**: Turbopack (included with Next.js 16, ~14.5s compile time)
- **Styling**: Tailwind CSS v4 (PostCSS-based, inline @theme configuration)
- **UI State**: React Context API (authentication, user data)
- **Animations**: Framer Motion (hero section, transitions)
- **Icons**: React Icons (Hi/outline set for semantic icons)
- **Charts**: Recharts (responsive, no external dependencies)
- **PDF Generation**: React-PDF (invoice & quote templates)
- **Language**: TypeScript (strict mode enabled)

### Backend & Data Layer

- **Database**: Firebase Firestore (NoSQL, real-time, 25GB free tier)
- **Authentication**: Firebase Auth (email/password, session management)
- **File Storage**: Firebase Cloud Storage (image hosting, 5GB free tier)
- **Security**: Firestore security rules (read public, write authenticated)
- **Currency**: Configurable TTD/USD exchange rate via `NEXT_PUBLIC_TTD_USD_RATE`

### Database Structure

**Collections**:

1. `products` — Stone materials catalog (name, slug, material type, price, images, availability)
2. `projects` — Portfolio/completed work (title, description, images, timeline, materials used)
3. `promotions` — Active discounts and campaigns (title, discount amount, date range, target products)
4. `leads` — Customer inquiries and tracking (name, contact, source, status, conversion tracking)
5. `invoices` — Financial documents (client info, line items, totals, payment status, dates)
6. `jobs` — Quotes and service records (client info, specifications, pricing, status)
7. `clients` — Customer database (name, contact, associated invoices/jobs, revenue tracking)

### Performance Optimizations

- **ISR (Incremental Static Regeneration)**: Catalog pages cached and regenerated on-demand
- **Image Optimization**: Next.js Image component with Cloudflare loader
- **Code Splitting**: Admin pages lazy-loaded on navigation
- **Responsive Images**: Multiple resolutions for mobile/tablet/desktop
- **Skeleton Loaders**: Shimmer animation for better perceived performance
- **Database Indexing**: Automatic Firestore indexes for common queries

---

## 🔄 REMAINING IMPLEMENTATION PHASES

### Phase 5: ✅ COMPLETE — Admin Page Color Migrations (1-2 hours)

**COMPLETED**: All 5 admin pages have been systematically migrated to the professional Slate+Cyan color scheme:

- ✅ **Jobs/Quotes Page** — Form backgrounds, modal styling, table headers, buttons, spinners all updated
- ✅ **Clients Page** — Card styling, table headers, delete confirmation modal, form inputs modernized
- ✅ **Reports Page** — KPI cards, chart sections, export area, headers all themed with admin colors
- ✅ **Projects Page** — Gallery containers, modal styling, section headers, form elements updated
- ✅ **Promotions Page** — Form inputs, promotional cards, status badges, checkboxes all modernized

**Changes Applied**:

- Button styling: `bg-gold` → `bg-admin-accent-primary` with `text-white` and hover effects
- Text hierarchy: `text-foreground` → `text-admin-text-primary`; `text-foreground-muted` → `text-admin-text-secondary`
- Backgrounds: `bg-surface` → `bg-admin-surface`; `bg-background/80` → `bg-black/80` for overlays
- Borders: `border-border` → `border-admin-border-subtle` across all components
- Modal overlays: Transitioned to 80% opacity black backgrounds for better contrast
- Form elements: All inputs, selects, and textareas now use admin color variables
- Table styling: Headers use `bg-admin-surface-2` with proper text hierarchy

**Build Status**: ✅ All pages compile successfully with 0 errors (14.6s Turbopack build time)

### Phase 6: Mobile Optimization & Testing ✅ COMPLETE

**Implemented**:

- [x] Added comprehensive mobile CSS media queries (1023px, 480px breakpoints)
- [x] Implemented 48px minimum tap targets for all interactive elements
  - Buttons: min-height 3rem (48px), min-width 3rem
  - Form inputs: min-height 2.75rem (44px), font-size 1rem
  - Action buttons: min-width 2.5rem, min-height 2.5rem
- [x] Touch device optimization with @media (hover: none) and (pointer: coarse)
- [x] Mobile-friendly form spacing and label sizing
- [x] Bottom navigation bar with 5-item layout (fully responsive)
- [x] Improved focus states for keyboard navigation
- [x] ARIA labels and semantic HTML for accessibility
- [x] Ultra-small screen support (320px - 480px viewports)
- [x] Fixed double-tap zoom on form inputs (font-size: 1rem)
- [x] Table cell responsiveness for mobile viewing
- [x] Modal full-width display with margin on mobile

**CSS Additions** (~200 lines):

- Mobile viewport optimizations for buttons, inputs, selects
- Touch-friendly action groups and list items
- Hover state media query targeting (hover: hover)
- Active state opacity feedback on touch devices
- Font sizing fixes to prevent mobile zoom-on-focus

**Component Updates**:

- `MobileBottomNav`: Enhanced with 48px tap targets, ARIA labels, focus rings
- `AdminShell`: Menu button & logout improved (min-width/height 48px, focus states)

**Keyboard Navigation**:

- Focus ring: 2px solid cyan (--admin-accent-primary) with 2px offset
- All buttons and interactive elements keyboard accessible
- Logical tab order maintained

**Testing Readiness**: ✅ Build verified (14.6s, 0 errors, 21/21 routes)

- Ready for device testing (iOS Safari, Android Chrome)
- Ready for Lighthouse audit
- Ready for WCAG accessibility validation

### Phase 7: Performance & Accessibility (2-3 hours)

- [ ] Run Lighthouse audits for all admin pages (target: >80 mobile/desktop)
- [ ] WCAG AAA compliance verification
- [ ] Chart rendering performance optimization
- [ ] Image optimization for stone materials
- [ ] Font loading performance testing
- [ ] Keyboard navigation accessibility

### Phase 8: Firebase & Data Setup (1-2 hours)

- [ ] Publish Firestore Security Rules to Firebase Console
- [ ] Create admin user in Firebase Authentication
- [ ] Seed 5-10 sample products with images
- [ ] Create 2-3 sample projects
- [ ] Test complete login and CRUD workflows
- [ ] Verify all pages connect to Firestore correctly

### Phase 9: Integration Testing (2-3 hours)

- [ ] Test full public site → admin flow
- [ ] Lead capture and WhatsApp routing verification
- [ ] Invoice PDF generation accuracy
- [ ] Quote PDF generation with calculations
- [ ] Image uploads to Cloud Storage
- [ ] Currency conversion (TTD/USD)
- [ ] End-to-end business workflows

### Quote Workflow Status Update (2026-07-13)

Completed:

- [x] Added explicit **Create Quote** action in admin jobs header (separate from New Job)
- [x] Updated quote payment terms options to:
  - [x] 50% down, 50% on completion
  - [x] Payment on completion
- [x] Implemented 6-digit quote numbering sequence starting from `000000`
- [x] Improved client selection autofill for quotes (name, phone, email, address, default title/notes)
- [x] Enhanced quote PDF header/details with company contact block + payment terms section
- [x] Added payment terms display on public quote page (without needing PDF download)

Still To Do:

- [ ] Backfill/migrate existing legacy quote records that still use old numbering format (if required)
- [ ] Verify all external quote sharing cases with the new payment terms rendering
- [ ] Add automated tests covering new payment terms + numbering format
- [ ] Final UI polish pass for jobs/quotes colors and spacing consistency

### Phase 10: Deployment Preparation (1 hour)

- [ ] Finalize all environment variables
- [ ] Production build verification (0 errors)
- [ ] Security audit checklist
- [ ] Create Firestore indexes (auto-generated)
- [ ] Set up CDN configuration
- [ ] Analytics setup

---

## 📁 PROJECT STRUCTURE

```
world-of-stone/
├── src/
│   ├── app/
│   │   ├── globals.css              ← Design system (30+ colors, 40+ classes)
│   │   ├── layout.tsx               ← Root layout, fonts, metadata
│   │   ├── page.tsx                 ← Homepage
│   │   ├── catalog/page.tsx         ← Product catalog with filters
│   │   ├── product/[slug]/          ← Product detail page
│   │   │   └── ProductDetailClient.tsx  ← Image gallery, WhatsApp CTA
│   │   ├── projects/page.tsx        ← Portfolio gallery
│   │   ├── about/page.tsx           ← Company information
│   │   ├── contact/page.tsx         ← Contact form
│   │   ├── services/page.tsx        ← Services overview
│   │   ├── admin/                   ← Admin dashboard
│   │   │   ├── page.tsx             ← Dashboard home
│   │   │   ├── login/page.tsx       ← Admin login
│   │   │   ├── products/page.tsx    ← Product CRUD
│   │   │   ├── invoices/page.tsx    ← Invoice management
│   │   │   ├── leads/page.tsx       ← Lead tracking
│   │   │   ├── jobs/page.tsx        ← Quote management
│   │   │   ├── clients/page.tsx     ← Client database
│   │   │   ├── projects/page.tsx    ← Project portfolio
│   │   │   ├── promotions/page.tsx  ← Promotion management
│   │   │   └── reports/page.tsx     ← Analytics dashboard
│   │   └── api/
│   │       ├── invoice/[jobId]/pdf/route.ts  ← Invoice PDF generation
│   │       ├── quote/[jobId]/pdf/route.ts    ← Quote PDF generation
│   │       └── upload/route.ts               ← Image upload handler
│   ├── components/
│   │   ├── Navbar.tsx               ← Navigation header
│   │   ├── Footer.tsx               ← Site footer
│   │   ├── HeroSection.tsx          ← Homepage hero
│   │   ├── ProductCard.tsx          ← Product display card
│   │   ├── WhatsAppButton.tsx       ← WhatsApp CTA variants
│   │   ├── ContactForm.tsx          ← Contact form component
│   │   ├── admin/
│   │   │   ├── AdminShell.tsx       ← Admin layout wrapper
│   │   │   ├── AdminSidebar.tsx     ← Sidebar navigation
│   │   │   ├── AdminInput.tsx       ← Form input component
│   │   │   ├── AdminButton.tsx      ← Button component
│   │   │   ├── AdminSelect.tsx      ← Select component
│   │   │   ├── AdminCard.tsx        ← Card wrapper
│   │   │   ├── AdminBadge.tsx       ← Status badge
│   │   │   ├── KPICard.tsx          ← KPI metric card
│   │   │   └── MobileBottomNav.tsx  ← Mobile navigation bar
│   │   └── [other components]       ← Hero, sections, banners
│   ├── lib/
│   │   ├── firebase.ts              ← Firebase initialization
│   │   ├── firestore.ts             ← Firestore CRUD operations
│   │   ├── auth-context.tsx         ← Auth provider
│   │   ├── invoicePdf.tsx           ← Invoice PDF template
│   │   ├── quotePdf.tsx             ← Quote PDF template
│   │   ├── cfImageLoader.ts         ← Image optimization
│   │   └── dashboardMetrics.ts      ← Analytics calculations
│   └── types/
│       └── index.ts                 ← TypeScript interfaces
├── public/                          ← Static assets
├── firebase.json                    ← Firebase configuration
├── firestore.indexes.json           ← Firestore indexes
├── firestore.rules                  ← Security rules
├── next.config.ts                   ← Next.js configuration
├── tailwind.config.js               ← Tailwind v4 configuration
├── postcss.config.mjs               ← PostCSS configuration
└── package.json                     ← Dependencies & scripts
```

---

## 🚀 QUICK START GUIDE

### Setup

```bash
# Clone and install
git clone <repo-url>
cd world-of-stone
npm install

# Configure environment
cp .env.local.example .env.local
# Edit .env.local with your Firebase credentials

# Start development
npm run dev
# Visit http://localhost:3000
```

### Key Commands

```bash
npm run dev        # Development server
npm run build      # Production build
npm run lint       # ESLint check
npm run type-check # TypeScript check
```

---

## 🎨 DESIGN CONSISTENCY GUIDELINES

1. **Color Usage**: All new UI should use `--admin-*` CSS variables (not hardcoded hex values)
2. **Component Pattern**: Prefer `.admin-input`, `.admin-button`, etc. for consistency
3. **Mobile First**: All components should default to mobile, then enhance for desktop
4. **Typography**: Use Inter for body text, Cormorant Garamond for headings
5. **Spacing**: Use Tailwind spacing scale (gap, p, m) consistently
6. **Accessibility**: Minimum 48px tap targets, proper color contrast, semantic HTML

---

## 💾 BUILD & DEPLOYMENT STATUS

- **Latest Build**: 14.5 seconds ✅
- **TypeScript Errors**: 0 ✅
- **Routes Generated**: 21/21 ✅
- **Status**: Foundation complete, ready for Phase 5 color migrations

**Next Milestone**: Complete admin page color updates → ready for production testing

---

## Remaining Tasks to Ship

### IMPLEMENTATION PHASE 1: Firestore Security Rules (2 minutes)

#### Step 1: Publish Rules to Firebase Console

1. Go to: https://console.firebase.google.com
2. Select your project → **Firestore Database**
3. Click **Rules** tab at top
4. Replace all existing rules with this:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Products: public read, authenticated write
    match /products/{id} {
      allow read: if true;
      allow write: if request.auth != null;
      allow delete: if request.auth != null;
    }

    // Projects: public read, authenticated write
    match /projects/{id} {
      allow read: if true;
      allow write: if request.auth != null;
      allow delete: if request.auth != null;
    }

    // Promotions: public read, authenticated write
    match /promotions/{id} {
      allow read: if true;
      allow write: if request.auth != null;
      allow delete: if request.auth != null;
    }

    // Leads: authenticated only
    match /leads/{id} {
      allow read, write, delete: if request.auth != null;
    }

    // Invoices: authenticated only
    match /invoices/{id} {
      allow read, write, delete: if request.auth != null;
    }

    // Jobs/Quotes: public read, authenticated write
    match /jobs/{id} {
      allow read: if true;
      allow write, delete: if request.auth != null;
    }
  }
}
```

5. Click **Publish**
6. Wait for "Rules updated successfully" message

---

### IMPLEMENTATION PHASE 2: Create Admin User (2 minutes)

1. In Firebase Console: **Authentication** tab (left sidebar)
2. Click **Users** subtab
3. Click **+ Add User** button (or "Create user")
4. Enter:
   - **Email**: `admin@worldofstone.test`
   - **Password**: `WorldOfStone#2026Test` (or your own secure password)
5. Click **Create user**
6. Save this email + password — you'll use it to login to `/admin`

---

### IMPLEMENTATION PHASE 3: Seed Sample Data (10 minutes)

#### Option A: Firebase Console (Fastest for 3-5 products)

1. In Firestore Database tab, click **+ Add Collection**
2. **Collection ID**: `products`
3. **Document ID**: `premium-black-granite`
4. Add fields in this order (use `Add field` button):

| Field           | Type      | Value                                                       |
| --------------- | --------- | ----------------------------------------------------------- |
| `name`          | string    | `Premium Black Granite`                                     |
| `slug`          | string    | `premium-black-granite`                                     |
| `description`   | string    | `High-quality black granite with gold flecks`               |
| `materialType`  | string    | `granite`                                                   |
| `color`         | string    | `Black`                                                     |
| `colorTags`     | array     | Add 2 items: `Black`, `Charcoal`                            |
| `pricePerSqFt`  | number    | `850`                                                       |
| `pricePerSheet` | number    | `12750`                                                     |
| `featured`      | boolean   | `true`                                                      |
| `visibility`    | string    | `public`                                                    |
| `categories`    | array     | `kitchen-tops`, `flooring`                                  |
| `useCases`      | array     | `kitchen`, `flooring`                                       |
| `availability`  | string    | `in_stock`                                                  |
| `viewCount`     | number    | `0`                                                         |
| `inquiryCount`  | number    | `0`                                                         |
| `rankOrder`     | number    | `1`                                                         |
| `images`        | array     | `https://images.unsplash.com/photo-1552321554-5fefe8c9ef14` |
| `createdAt`     | timestamp | (server timestamp)                                          |
| `updatedAt`     | timestamp | (server timestamp)                                          |

5. **Save**

6. Repeat for 2-3 more products:

**Product 2: Elegant White Marble**

```
slug: elegant-white-marble
materialType: marble
color: White
pricePerSqFt: 1200
pricePerSheet: 18000
featured: true
rankOrder: 2
images: https://images.unsplash.com/photo-1598300042247-d088f8ab3a91
```

**Product 3: Modern Gray Quartz**

```
slug: modern-gray-quartz
materialType: quartz
color: Gray
pricePerSqFt: 650
pricePerSheet: 9750
featured: true
rankOrder: 3
images: https://images.unsplash.com/photo-1565211267498-175c2f1f1d1e
```

**Product 4: Warm Travertine Tiles**

```
slug: warm-travertine-tiles
materialType: travertine
color: Beige
pricePerSqFt: 480
pricePerSheet: 7200
featured: false
rankOrder: 4
images: https://images.unsplash.com/photo-1603666528603-8e0e33b20a15
```

---

### IMPLEMENTATION PHASE 4: Test Local Dev Server (30 minutes)

#### Step 1: Start Dev Server

```powershell
npm run dev
```

Wait for:

```
▲ Next.js 16.2.6
- Local:        http://localhost:3000
```

#### Step 2: Test Admin Login

1. Visit: http://localhost:3000/admin
2. Should redirect to: http://localhost:3000/admin/login
3. Login with:
   - Email: `admin@worldofstone.test`
   - Password: (whatever you set)
4. **Expected**: Redirect to `/admin` dashboard

#### Step 3: Test Admin Pages

**Products Page**:

- [ ] Visit http://localhost:3000/admin/products
- [ ] See seeded products in list
- [ ] Click "New Product" button
- [ ] Try adding a test product
- [ ] Try editing an existing one

**Leads Page**:

- [ ] Visit http://localhost:3000/admin/leads
- [ ] Click "New Lead"
- [ ] Create test lead: Name: "Test Lead", Phone: "+1234567890"
- [ ] Save and verify appears in list
- [ ] Try changing status with dropdown

**Invoices Page**:

- [ ] Visit http://localhost:3000/admin/invoices
- [ ] Click "New Invoice"
- [ ] Fill: Invoice#: "INV-2026-001", Client: "Test Client"
- [ ] Add line item: 1 × TTD 5000
- [ ] **Click "Download PDF"**
- [ ] Verify PDF downloads with correct filename

#### Step 4: Test Public Site

**Homepage**:

- [ ] Visit http://localhost:3000
- [ ] Should display featured products
- [ ] Scroll through sections

**Catalog**:

- [ ] Visit http://localhost:3000/catalog
- [ ] Filter by material type
- [ ] Products should appear
- [ ] Click product → detail page loads

**Product Detail**:

- [ ] Click any product on catalog
- [ ] Details display correctly
- [ ] WhatsApp button works
- [ ] Image gallery displays

**Contact**:

- [ ] Visit http://localhost:3000/contact
- [ ] Fill form and submit
- [ ] Should open WhatsApp with pre-filled message

**Mobile Check** (F12 → toggle device toolbar):

- [ ] Navbar hamburger menu works
- [ ] Cards stack properly
- [ ] Text is readable

---

### IMPLEMENTATION PHASE 5: Final Verification (20 minutes)

#### Step 1: Run Full Test Suite

```powershell
node run-tests.js
```

**Expected output**: `✅ Passed: 26` / `❌ Failed: 0`

#### Step 2: Build Check

```powershell
npm run build
```

**Expected**: "✓ Compiled successfully" (no errors)

#### Step 3: TypeScript Check

```powershell
npx tsc --noEmit
```

**Expected**: No output (no errors)

---

## ✅ Completion Checklist (Before Deployment)

### Firebase Setup

- [x] Firebase credentials added to `.env.local`
- [ ] Firestore Security Rules published
- [ ] Admin user created in Authentication
- [ ] Sample products seeded in Firestore

### Dev Server Testing

- [ ] `npm run dev` starts without errors
- [ ] Admin login works
- [ ] Admin pages load (leads, invoices, products)
- [ ] PDF download works
- [ ] Homepage displays featured products
- [ ] Catalog/search/filters work
- [ ] Mobile responsive verified

### Build & Tests

- [ ] `npm run build` succeeds (22-25s)
- [ ] `node run-tests.js` shows 26/26 passing
- [ ] `npx tsc --noEmit` shows no errors

### Ready to Deploy

- [ ] All items checked above
- [ ] Push to GitHub: `git push origin main`
- [ ] Deploy to production

---

## 🚀 NEXT IMMEDIATE ACTION

**You are here.** Follow this sequence:

1. **Go to Firebase Console** → Publish Firestore Security Rules (2 min)
2. **Create Admin User** in Authentication (2 min)
3. **Seed 3-5 Sample Products** via Firestore Console (10 min)
4. **Start Dev Server**: `npm run dev`
5. **Test Login** → Admin pages → Public site (30 min)
6. **Run Build & Tests** (15 min)
7. **Deploy when all tests pass** ✅

**Estimated Total Time**: 80 minutes

**Current Progress**: ~5% (Firebase credentials done, now setting up rules)

**Questions?** Check `/memories/session/implementation-checklist.md` for the tracking checklist.

- [ ] Admin pages load (leads, invoices, products)
- [ ] PDF download works
- [ ] Homepage displays featured products
- [ ] Catalog page works (filter, search, detail view)
- [ ] Mobile responsive design verified
- [ ] Contact form works

### Build & Tests

- [ ] `npm run build` completes successfully (22-25s)
- [ ] `node run-tests.js` shows 26/26 passing
- [ ] `npx tsc --noEmit` shows no errors

### Ready for Production

- [x] Contact page already fixed (server + client)
- [ ] All checklist items verified
- [ ] Code committed and pushed to GitHub
- [ ] Ready to deploy!

---

## 📦 Initial Data Recommendations

## 📦 Initial Data Recommendations

Create a few test products via the admin panel at `/admin/products` after Firebase is connected:

- Name, material type, color, pricing (TTD per sq ft + per sheet)
- Upload 1–3 images (first becomes featured)
- Set featured=true for homepage display
- Set display priority to control sort order

### 5. Testing Checklist Before Launch

See **Completion Checklist** above for full E2E testing procedures.

### 6. Phase 5+ Features (Future)

- Email inquiry form with backend (e.g. Resend or Nodemailer) to send inquiries directly to admin inbox
- Product view/inquiry analytics charts on admin dashboard
- Sitemap generation using live Firestore product slugs
- ISR on-demand revalidation via `/api/revalidate` route
- Admin role-based access (e.g. salesperson view vs. manager view)
- Inventory/stock tracking per product
- Bulk CSV import for products

---

## Running the Dev Server

```powershell
cd "C:\Users\zanem\OneDrive\Desktop\world-of-stone"
npm run dev
```

Open http://localhost:3000 — then navigate to `/admin/login` to test the admin panel

TypeScript check: `npx tsc --noEmit` (currently passes with zero errors)

## Firestore Collections

- `products` — stone material listings
- `projects` — completed installation portfolio
- `promotions` — banner/badge/popup announcements

---

### Phase 2 — Admin UI & Image Management (Complete) ✅

### Phase 3 — Leads & Invoices Backend (Complete) ✅

### Phase 4 — Admin Leads & Invoices UI (Complete) ✅

**Completed in current session:**

1. **Material Types Expanded** — Added quartzite, coral stone, flagstone, onyx to the 12-type lineup with human-readable labels
2. **ImageUploader Component Rewrite** (`src/components/ImageUploader.tsx`)
   - Larger `aspect-video` preview grid (2–3 columns on mobile/desktop)
   - **Set Main** button — reorder array so chosen image becomes index 0 (featured image)
   - **Change** button — upload replacement image in-place, auto-deletes old Cloudflare image in background
   - **Remove** button — delete image from product
   - First image badge and gold border ring to indicate featured status
   - Smooth action bar slides up on hover with spinner overlay during replacement uploads
   - Improved drag-and-drop zone with rounded corners and icon animation
3. **FormSelect Component** — Reusable select wrapper with custom chevron arrow (no browser default)
   - Applied to Material Type, Availability, and filter bar selects in admin/products
   - Styled with `appearance-none` to prevent double arrows
4. **Product Modal Polish**
   - Sectioned layout: Basic Details, Pricing (TTD), Visibility & Display Priority, Images
   - Gold shimmer line at top, card-style groupings with rounded corners
   - Display Priority field has inline explanation: "Controls sort order in catalog. Lower number = earlier. Set 1 to pin to top."
   - Description field is now optional (no asterisk)
5. **Admin Dashboard Styling** — Enhanced dashboard cards with hover effects, stat formatting, icon backgrounds
