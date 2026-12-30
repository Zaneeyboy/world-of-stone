# Cursor handoff — World of Stone (2026-12-28)

> Historical. PRs #1–#14 merged to `main` on 30 Dec 2026. Current tracker: [`ROADMAP.md`](ROADMAP.md). Agent entry: [`AGENTS.md`](AGENTS.md). Design: [`DESIGN.md`](DESIGN.md).

## Where it stands
- PRs #1 to #12 are open, stacked in order (#1 into `revamp`, each next one on the one before). #13 adds this file. Merge order: #1 → #13.
- **Waits on Zane:** approve the privacy page wording (PR #4; suggested: add one line that new enquiries are emailed through Resend, PR #5 uses it). Until then nothing merges.
- **Waits on Zane's dad:** workshop and close-up photos, price per square foot, years in business, proof for the quality claims, FAQ answers, Google Business profile and reviews.
- **Waits on Zane (config):** Resend key and `LEAD_ALERT_TO` in Vercel, domain choice (none bought).
- Hours on the site: Monday to Saturday, 9 to 4.

## Cursor brief, ready to paste

Repo: Zaneeyboy/world-of-stone. Branch: create `cursor/public-cleanup` from `claude/cursor-handoff` (the tip of the open PR stack, PR #13). PR into `claude/cursor-handoff`, so the stack keeps its order: #1 → #2 → … → #12 → #13 → yours.

### Context
World of Stone is the website and admin app for Zane's dad's stone countertop workshop in Trinidad (Next.js, React 19, Firebase, Vercel). The site sends visitors to the workshop; there is no online selling. PRs #1 to #12 are open and wait on Zane approving the privacy page wording, so nothing is merged yet and `revamp` is behind. Read `CLAUDE.md`, `AGENTS.md`, `BRIEF.md` and `CURSOR_HANDOFF.md` first. Read `node_modules/next/dist/docs/` before routing or caching code.

### Your job
1. **Drop framer-motion from the public site.** It is about 130 KB of JavaScript. Replace its animations with CSS (transitions, `@keyframes`, and an `IntersectionObserver` hook for reveal-on-scroll), keeping `prefers-reduced-motion` respected. Files: `src/components/RecentProjects.tsx`, `Navbar.tsx`, `WhyChooseUs.tsx`, `TestimonialsCarousel.tsx`, `FeaturedMaterials.tsx`, `PromotionPopup.tsx`, `MaterialCategories.tsx`, `AboutSection.tsx`, `ContactBanner.tsx`, `MotionProvider.tsx`, `ProcessSection.tsx`, `ProductCard.tsx`, `StatsBanner.tsx`, `TestimonialForm.tsx`, `src/app/catalog/CatalogClient.tsx`, `src/app/projects/ProjectsClient.tsx`, `src/app/product/[slug]/ProductDetailClient.tsx`. When no file imports it, remove it from `package.json`. Pages must look and behave the same.
2. **Make `npx eslint src` pass.** About 40 errors exist, all old: `react-hooks/set-state-in-effect` (data loading on mount in admin pages, `AdminGuard.tsx`, `auth-context.tsx`, `Navbar.tsx`, `QuickQuote.tsx`, `BlogHeroSearch.tsx`, `BlogContentComposer.tsx`, `CatalogClient.tsx`, `ProjectsClient.tsx`), `react-hooks/immutability` in `src/app/admin/testimonials/page.tsx`, and `@typescript-eslint/no-explicit-any` in admin pages, `ExportButton.tsx`, `TrendChart.tsx` and `src/lib/__tests__/phase3.test.ts`. Replace `any` with real types from `src/lib`. Fix the effect warnings properly (lazy `useState` initialisers for cached data, or an async loader that sets state only after `await`), not with eslint-disable comments.
Do item 1 first, as its own commit.

### Files you own
Everything under `src/components/**`, `src/app/**` page components listed above, `src/app/admin/**`, `src/lib/auth-context.tsx`, `src/lib/__tests__/phase3.test.ts`, `package.json`/`package-lock.json` (only to remove framer-motion).
Don't touch: `src/app/privacy/**` (waits on Zane's approval), lead alert / Resend code (`src/app/api/leads/**`, `src/lib/leadAlert*.ts`), BotID (`src/instrumentation-client.ts`, `src/lib/botCheck.ts`), `CURSOR_HANDOFF.md`.

### How to test
- `npm ci`, then `npx tsc --noEmit`, `npm test` (vitest, all must pass, about 152 tests), `npx eslint src` (goal: 0 errors), `npm run build` (must exit 0).
- Click through home, catalog, a product, projects, visit, contact, quote, and the admin pages after signing in on a local emulator or demo setup. No console errors, same look on a phone width (375 px) and desktop.

### Limits
- PRs only. Don't merge anything, and don't change PRs #1 to #13.
- No domain purchases. Don't touch Turnstile, Cloudflare, DNS or sign-in keys; don't change Vercel settings, env vars or secrets.
- Don't change prices or price-per-square-foot figures. Leave prices until Paddle and Zane's business bank account are set up.
- No Firestore rules or index deploys, no production data.
- Don't invent claims (years in business, project counts, reviews). Those wait on content from Zane's dad.
- Speed tests are on hold; no Lighthouse rounds.
- Pocket Card is out of scope.
