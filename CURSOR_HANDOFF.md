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

- "Turn into a quote" from a lead (prefill a new job from the lead).
- Dashboard card for follow-ups due today.
- Tests for quote payment terms and 6-digit numbering (from README).
- Image uploader warning when a photo is too small.
- `npm run lint` has about 50 existing errors (mostly the React "setState in effect" rule), not new to this PR; worth a cleanup pass.
