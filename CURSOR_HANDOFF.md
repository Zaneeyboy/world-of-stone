# World of Stone: handoff notes

Read this first when picking the project up in Cursor or a new Claude session. Newest entry on top.

## 2026-12-27 (Claude): landing page and feature polish

Branch `claude/polish-landing`, stacked on `cursor/money-fixes` (PR #1), which is stacked on `revamp`. Merge order: `revamp` → PR #1 → this PR.

### What changed

- **Landing page.** New hero with a drawn stone background (works even with no photos), a fanned stack of four stone slabs linking to each material, clear calls to action (browse, ballpark price, call, WhatsApp). Category tiles fall back to drawn stone instead of stock photos.
- **Quick quote with "Book a free measure"** (`src/components/QuickQuote.tsx`, `/api/quick-quote`). Ballpark is the stone's admin-set price per sq ft, plus a 15% offcut allowance at the top of the range, material only. A stone with no rate shows "we'll price it for you", never a made-up number. Both a price request and a measure booking land in Leads (source `quote-form`, tag `ballpark` or `free-measure`, follow-up date set from the preferred day). Product pages have a "Book a free measure" link that opens it with that stone picked.
- **Kitchen gallery** on the home page (`KitchenGallery.tsx`): only kitchen projects with photos uploaded in the admin, grouped by stone, linking to `/projects?material=…`. Hidden when there are none.
- **WhatsApp everywhere.** One number in `src/lib/contact.ts` (`NEXT_PUBLIC_WHATSAPP_NUMBER`, else the existing 18686204109). Floating button now also on customer quote and invoice pages, with the quote number pre-filled.
- **Share previews (WhatsApp, etc.).** Product pages use the product photo; with no photo, a generated 1200×630 card with the stone name and material (`/og/product/[slug]`). Catalog, each material, projects and support have their own generated cards (`/og/[page]`, fixed list).
- **Reviews.** Admin → Testimonials has a new "Reviews on the home page" panel: add a real Google review (name, stars, date, words, optional link), and show/hide or order any approved review. Home page section hides itself when there are no reviews, shows the average, a "Review us on Google" button when the link is set, and Review/AggregateRating markup built only from these real entries.
- **Site settings** (Admin → Site settings, stored at `site_settings/public` through a server-only API, so no Firestore rules change): Google review link, and the Help page questions.
- **Help page** `/support`: one big WhatsApp button with a pre-filled message, then the admin-written questions (only answered ones show), then a call-back form that lands in Leads. Linked from the header and footer.
- **Leads.** Follow-up date in the lead form, a "Follow up" column (overdue in red, today in amber, "Free measure" badge), a filter for due/overdue and measure requests, and one-tap Call and WhatsApp buttons per lead.
- **Years in business** now comes from one placeholder, `src/lib/siteFacts.ts`. It's empty, so the years figure is left off the home page and About page until it's filled in.

### Left for Zane or his dad

- **Years in business:** fill in `YEARS_IN_BUSINESS` in `src/lib/siteFacts.ts`. The About page timeline still says "founded 2004"; check that matches.
- **Help page answers:** Admin → Site settings has suggested questions with empty answers (price, measure, timeline, warranty, care, visiting). Nothing shows until he writes the answers.
- **Google:** setting up or claiming the Google Business Profile, copying the "Ask for reviews" link into Site settings, and entering the real reviews are his dad's steps.
- **Prices for the quick quote:** each product needs its price per sq ft set in Admin → Products, or the tool says "we'll price it for you".
- **Photos:** REVIEW.md says the product and project photos were deleted from Cloudflare. They need re-uploading; the drawn stone shows in the meantime. The hero photo URL is `HERO_PHOTO` in `HeroSection.tsx`.

### Still open (not done in this PR)

- ~~"Turn into a quote" from a lead~~ and ~~dashboard follow-ups card~~: done in `claude/lead-to-quote` (see below).
- Tests for quote payment terms and 6-digit numbering (from README).
- Image uploader warning when a photo is too small.
- `npm run lint` has about 50 existing errors (mostly the React "setState in effect" rule), not new to this PR; worth a cleanup pass.

## 2026-12-27 (Claude): lead to quote, follow-ups card, launch fixes
Branch `claude/lead-to-quote`, stacked on `claude/polish-landing` (PR #2). Merge order: `revamp` → PR #1 → PR #2 → this PR.

### What changed

- **Make a quote from a lead.** Leads has a "Make quote" button on each row and in the lead's detail window. It opens Jobs & Quotes with a new quote filled in: name, phone, email, address, notes, and one line per stone the lead asked about. The price per sq ft comes only from the product record (left empty when no rate is set); the area from the quick quote form goes on the first line. Saving the quote links it to the lead (`linkedJobIds`) and moves the lead to "quoted" (a won or lost lead keeps its status). Logic in `src/lib/leadToQuote.ts`, with tests.
- **"Save as new client record" now works.** The checkbox on the quote form never saved anything. It now creates the client and links the quote to it. A lead whose phone matches an existing client is linked to that client instead.
- **Follow-ups due today** card at the top of the dashboard (`FollowUpsTodayCard.tsx`): open leads due today or overdue, oldest first, with Call and WhatsApp buttons and a "See all" link to Leads filtered to due (`/admin/leads?followup=due`). Trinidad day boundaries live in `src/lib/followUps.ts`, with tests.
- **Branded 404 and error pages** (`src/app/not-found.tsx`, `src/app/error.tsx`) with links to the catalog and WhatsApp, in place of the plain Next.js pages.
- **Spam trap on public forms.** Contact, Help and quick quote forms have a hidden field; the server drops a submission that fills it in (`isTrapped` in `publicInput.ts`). The existing per-visitor rate limit is in memory, so it resets on each server instance.

### Launch review: still to do

Ranked. Items marked (Zane/dad) need them; the rest can be built.

1. (Zane/dad) Re-upload product and project photos (deleted from Cloudflare). Biggest visual gap.
2. (Zane/dad) Set price per sq ft on each product so the quick quote shows numbers.
3. Build: a new-lead alert to his dad (email or WhatsApp). Today a lead only shows in the admin. Needs an email service and its key in Vercel, so Zane decides which and adds the key.
4. (Zane/dad) Confirm business facts: address (106 Bejucal Road, Cunupia), opening hours (Mon to Fri 8 to 5, Sat 9 to 1), "founded 2004", years in business.
5. (Zane/dad) Write the Help page answers; set up the Google Business Profile and add real reviews.
6. (Zane) A privacy page: the forms collect names, phones and emails. Needs wording he is happy to publish.
7. (Zane) Check Vercel production settings: `NEXT_PUBLIC_SITE_URL` set to the real domain (share links and quote links use it), Firebase keys, domain pointed.
8. Build: tests for quote payment terms and 6-digit numbering; image uploader warning for small photos; lint cleanup (about 50 existing errors).
9. Build: remove the leftover `images.unsplash.com` image source from `next.config` once no product uses it.


## 2026-12-27 (Claude): privacy page draft, small-photo warning

- New `/privacy` page, written only from what the forms and code collect (contact, help, quick quote and measure forms, reviews, anonymous counts, the offer pop-up note in the browser). It names Firebase, Cloudflare and Vercel as the services that store or deliver data. It makes no claims about warranties, prices or timelines.
- The page is a draft until Zane or his dad approve the wording. Until `PRIVACY_APPROVED_ON` in `src/lib/siteFacts.ts` is set to a date, the page is marked noindex, shows no date, and stays out of the sitemap. A footer link points to it.
- It promises to delete someone's details on request. Check that this is something the business is happy to do, and consider having someone who knows the Trinidad and Tobago Data Protection Act read it.
- Admin photo uploads (products, projects) now warn when a photo is under 1600 px on its long side, and more strongly under 1000 px. The upload still goes ahead. Helper and tests: `src/lib/photoSize.ts`.
- Left as is: `images.unsplash.com` in next.config, because `seed-firestore.js` seeded products with Unsplash photos and the live database may still use them. Remove it once every product has its own photos.
- Payment terms and quote numbering already have tests (`quote-terms.test.ts`, `quote-numbering.test.ts`), so the earlier "needs tests" item is done.

## 2026-12-27 (Claude): new-lead emails with Resend

Zane chose Resend (his Resend Pro plan) for lead alerts.

- **Each new lead, right away:** when the contact, help, quick quote or free measure form saves a lead, an email goes to the team with the name, phone, email, the request details, and buttons to WhatsApp, call, or open Leads. Reply-to is the customer's email when they gave one. The email is sent with `after()` once the lead is saved, so a slow or failed email never blocks or loses the lead. Submissions caught by the spam trap send nothing.
- **End-of-day summary:** `/api/cron/lead-digest` lists the day's leads (Trinidad time). It runs from `vercel.json` at 22:00 UTC, which is 6 PM in Trinidad, and sends nothing on a day with no leads. It also counts leads added by hand in the admin. It is protected by the existing `CRON_SECRET`, the same as the blog cron.
- Code: `src/lib/leadAlert.ts` (settings, email content, sending through Resend's REST API with no new package), `src/lib/leadAlertServer.ts`, `src/lib/cronAuth.ts` (shared by both crons). Tests: `src/lib/leadAlert.test.ts`.

### What Zane needs to do in Resend and Vercel

1. In Resend, add and verify the domain the emails will come from (Domains > Add domain), then add the DNS records it shows wherever the domain's DNS is managed. Until the domain is verified, Resend only sends to the Resend account's own email address.
2. In Resend, create an API key with "Sending access".
3. In Vercel (world-of-stone > Settings > Environment Variables, Production), add:
   - `RESEND_API_KEY`: the key from step 2.
   - `LEAD_ALERT_FROM`: the sender on the verified domain, for example `World of Stone <leads@your-domain>`.
   - `LEAD_ALERT_TO`: who gets the alerts. Separate several addresses with commas. Zane said (Dec 27) to use his company email for now. It is set only here, never in the code, so it can change without a code change.
   - `CRON_SECRET`: only if it isn't set already. Any long random string. Without it, neither scheduled job runs.
4. Redeploy so the new settings take effect.

Until all three `RESEND_API_KEY`, `LEAD_ALERT_FROM` and `LEAD_ALERT_TO` are set, alerts are simply off and the forms work as before.

## Phone app, WhatsApp PDFs and showroom (PR 6, Dec 27 2026)

- **Install on the phone:** open the site in Chrome (Android) and tap "Add to Home screen" / "Install app"; on iPhone, Safari > Share > Add to Home Screen. Long-pressing the icon on Android shows shortcuts to Showroom, Quotes, Invoices and Leads. `src/app/manifest.ts`, icons in `public/icon-192.png` and `public/icon-maskable-512.png`.
- **Service worker:** `public/sw.js`, registered in production only by `src/components/ServiceWorkerRegister.tsx`. It never touches `/api`, `/admin`, `/quote/` or `/invoice/` and never caches anything but plain GETs, so quotes, invoices and sign-in always hit the server. Bump `VERSION` in `sw.js` to clear old saved copies.
- **Send on WhatsApp:** Admin > Jobs > menu > "Send quote PDF", and the WhatsApp icon on each invoice row. On phones that support it, the share sheet opens with the PDF attached (pick WhatsApp and the contact). Elsewhere, the PDF downloads and WhatsApp opens to the customer's number with the message, so the PDF has to be attached by hand. Logic in `src/lib/sharePdf.ts`. Trinidad numbers: 7 digits get 1-868 added.
- **Showroom:** `/showroom` (not indexed by search engines). Every visible product with photos, grouped by material, search, full-screen photos, specs and care notes, and no prices. "Save for no signal" stores the page and every photo on that device; do it on Wi-Fi before showing customers in the workshop. Data in `src/lib/showroom.ts`.
- **Invoice numbers and VAT:** unchanged. Invoice numbers stay INV-YYYY-NNN and the VAT percent is still set per invoice in the admin.

## Getting visitors into the workshop (PR 7, Dec 27 2026)

The site's job is to get people into the Cunupia showroom, not to sell online.
- **Home page order:** hero (main button is now "Visit the Showroom") > stats > featured stones > categories > kitchen gallery > **Visit the showroom** (address, hours, directions, "Plan my visit" WhatsApp, call) > **Craftsmanship** (close-up photos from finished jobs) > reviews > ballpark price > about > projects > process > blog > closing banner, which now points to a visit.
- **New `/visit` page:** the same visit block plus "what to bring". In the top menu, the mobile bottom bar (replaces Blog) and the sitemap. Good link for the Google Business profile and Instagram bio.
- **Opening hours:** Monday to Saturday, 9am to 4pm (confirmed by Zane, Dec 27).
- **One place for address and hours:** `src/lib/siteFacts.ts` (`SHOWROOM_ADDRESS`, `SHOWROOM_HOURS`, `SHOWROOM_MAPS_URL`). Contact, About, Services, the footer and the Google data all read from it.
- **Still needs Zane's dad (all in `src/lib/siteFacts.ts`):**
  - `CRAFT_PROOF`: real proof points (notable jobs, machinery, team experience, awards). The craftsmanship section shows none until he adds some.
  - `YEARS_IN_BUSINESS` (still empty).
  - Confirm the existing claims already on the site that I did not write: "200+ stone varieties", "500+ projects completed", "100% in-house installation" (StatsBanner), and "quarries in Brazil, Italy, Spain and India", "certified installation teams", "master craftsmen with decades of combined experience" (AboutSection).
  - Photos: close-up shots of edges, seams and sink cut-outs uploaded as the second photo on a project show best in the craftsmanship section. A few photos of the showroom itself would help the visit section.

## Vercel BotID on the public forms (PR 8, Dec 27 2026)

- **What:** Vercel BotID, basic level (free on every plan), an invisible bot check with no puzzle for visitors. The site had no Turnstile or other bot check before, only the hidden spam-trap fields and per-visitor rate limits. Both stay.
- **Protected:** `POST /api/leads` (contact and help forms), `/api/quick-quote` (ballpark price and free measure), `/api/testimonials` and `/api/testimonial-upload` (reviews). Client list in `src/instrumentation-client.ts`; server check in `src/lib/botCheck.ts`. A new public form needs an entry in both places.
- **Not protected on purpose:** `/api/track` (page-view counts) and `/api/upload` (admin only, already behind sign-in).
- **Behaviour:** a request BotID calls a bot gets a 403 with "please message us on WhatsApp". If BotID errors, the request goes through and the error is logged, so a fault on Vercel's side never loses an enquiry. Off Vercel (local `next start`) the check is skipped.
- **Needs nothing in Vercel settings** for the basic level. It relies on the project's OIDC token, which Vercel turns on by default. Deep Analysis is a paid extra and is not used.
- **Testing:** only works on a Vercel deployment, submitted from the site itself. curl or Postman will be counted as bots. Watch Vercel > Firewall > traffic, filtered to BotID.

## Accessibility, phone layout and load speed (PR 9)

- Pages no longer start invisible. Several pages (services, about, projects, blog, contact, catalog, product) wrapped everything in a framer-motion `<main>` that began at opacity 0, so nothing showed until JavaScript loaded. They now use a CSS entrance (`.page-enter` in globals.css) that starts at 0.001 opacity, so the first paint counts. The product page's main photo no longer fades in on first load (`AnimatePresence initial={false}`).
- `PageWrapper` is now a server component. Every page's `<main>` has `id="main-content"`, and the root layout has a "Skip to main content" link.
- `MotionProvider` (framer-motion `MotionConfig reducedMotion="user"`) makes all animations follow the device's reduce-motion setting. `SectionReveal` and the reviews carousel follow it too (`src/lib/useReducedMotion.ts`).
- Keyboard focus ring on links and buttons (`:focus-visible` in globals.css; admin keeps its own `.admin-focus-ring`).
- Contact form labels are linked to their boxes, with autofill hints. Search boxes on Materials, Projects and Showroom have labels.
- Reviews carousel pauses on hover or focus, doesn't auto-advance with reduce-motion on, has bigger arrow buttons and reads the star rating aloud.
- Phone menu: bigger icons and labels (11px, was 9px), marks the current page, and the floating WhatsApp button and page padding allow for the iPhone home bar.
- Admin sidebar badge counts poll every 60s instead of 30s, pause when the app is in the background, and stop if the account can't read leads.
- Not done: the remaining `react-hooks/set-state-in-effect` lint errors (catalog, projects, admin jobs and invoices, auth). They were already there; fixing them changes filter and auth behaviour, so they need testing in a browser first.

## Page weight (PR 10)

- `AuthProvider` moved from the root layout to `src/app/admin/layout.tsx`. Every public page was loading Firebase Auth and Firestore (about 660 KB of JavaScript) only to learn nobody was signed in. Public pages now ship about 780 to 840 KB of script (about 245 to 265 KB gzipped), down from about 1.45 to 1.5 MB (about 440 to 460 KB gzipped). Admin sign-in is unchanged: login, AdminGuard and AdminShell all sit under /admin.
- Next candidate if a page still scores under 90: framer-motion (about 130 KB) loads on every page through Navbar, PromotionPopup and MotionProvider. The Visit, Privacy, Support and Contact pages could drop it.

## Pagination and caching (PR 11)

- **Blog list:** the first page of posts is now in the page's HTML (`searchBlog` in `src/lib/blogSearch.ts`, shared with `/api/blog/search`). Before, the list showed skeletons until a browser fetch finished. Later pages and searches still fetch, and the address updates to `/blog?page=2&q=...`. List results no longer carry each article's full body. The search API answers with `s-maxage=300`, so a new post can take up to 5 minutes to show in a search on the CDN; the page itself refreshes on admin save as before.
- **Admin reads:** the dashboard's product trend and the reports' blog views and speed panel used to download every analytics event ever recorded of that type. They now read by date only (Firestore's built-in single-field index, no new index), so cost stays flat as traffic grows. Blog views on Reports now cover the past year. The speed panel's old query (type plus date) needed a composite index that isn't in `firestore.indexes.json`, so it could fail and blank the whole Reports page; one failing extra panel no longer does that.
- **Client page:** reads only that client's invoices (`getInvoicesForJobs`, groups of 30 for Firestore's `in`), not every invoice.
- **Caching:** `/feed.xml` is built once a day and on blog saves. Resized images are kept 30 days (uploaded photos get new addresses when they change). Icons and the share picture are cached a week in browsers; `sw.js` is always rechecked so phones pick up new versions.
- Not changed: `/contact` still renders per visit because it reads `?intent=quote` to prefill the form. It reads no database, so it is cheap.

## Review of PRs 1 to 11, and the fixes it led to (PR 12, Dec 28 2026)

PRs 1 to 11 were reviewed as one result. Fixed on top of them, each with a test in `src/lib/__tests__/invoice-review-fixes.test.ts`:
- **Dates:** a day picked in Admin > Invoices was saved as midnight UTC, 8 PM the evening before in Trinidad, so a payment on the 1st counted in the previous month. Use `ttDateInputToMs` and `ttDateInput` from `src/lib/ttDates.ts` for every date box.
- **Customer invoice link:** it could open a draft or a cancelled invoice as "Awaiting Payment". It now opens only sent invoices, one with money owed first (`invoiceForCustomer`).
- **Invoice status:** a cancelled invoice could be set back to Issued without its job knowing. Status changes go through `saveInvoiceDetails` and `manualInvoiceStatus`. Cancelling asks first, and says so when money was received on the invoice.
- **PDFs:** a name with a curly apostrophe (D’Abreau, as phones type it) made the invoice PDF fail. Use `attachmentHeader` for download names.
- **Deleting:** a job with invoices can't be deleted, and deleting a job's only invoice clears the number from the job.
- **Smaller:** cents stay exact on part payments, email, address and notes can be emptied, and editing a scheduled blog post no longer moves its time.

Not changed: `npm audit` lists 4 high warnings, all one package (`@grpc/grpc-js`, through `firebase` 12). Upgrading to `firebase` 13.5 or later clears them.
