# World of Stone — agent guide

This is the source of truth for Cursor, Claude Code, and similar agents. `CLAUDE.md` points here.

World of Stone is the public website and admin app for a stone countertop workshop in Cunupia, Trinidad. Visitors browse materials, request a quote, and are sent to the workshop. There is no online checkout.

Live site: https://world-of-stone.vercel.app

## Read first

1. This file
2. [`DESIGN.md`](DESIGN.md) — brand, tokens, components, voice
3. [`ROADMAP.md`](ROADMAP.md) — Now, Next, Needs Owner, Done
4. [`REVIEW.md`](REVIEW.md) — money, pictures, and content notes from the December 2026 review
5. `node_modules/next/dist/docs/` before routing, caching, or other Next.js API work

`BRIEF.md`, `CURSOR_HANDOFF.md`, and the `PHASE_*.md` files are historical. Prefer `ROADMAP.md` when they disagree with the current `main` branch.

## Architecture

- **Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Firebase Auth + Firestore, Cloudflare Images, Vercel.
- **Public pages never read Firestore from the browser.** They call `src/lib/publicData.ts`. Forms and counters post to `/api/leads`, `/api/quick-quote`, `/api/testimonials`, `/api/testimonial-upload`, and `/api/track`.
- **Cache:** each public list has a tag. Admin saves call `refreshSite(...)`. `DB_LOG=1` prints each public database read.
- **Privacy:** job values, job links, and testimonial emails are stripped in `publicData.ts`. Customer quote and invoice pages open only with the secret token they were sent.
- **Site URL:** only `getSiteUrl()` in `src/lib/seo/config.ts`. The business is in Cunupia, Trinidad. `worldofstone.co.za` is not this business.
- **Facts used on more than one page:** `src/lib/siteFacts.ts` (address, hours, placeholders for years in business, craft proof, privacy approval date).
- **Money:** totals, VAT, discounts, and rounding live in `src/lib/money.ts` and `src/lib/jobBilling.ts`. Trinidad VAT is 12.5%. Do not change payment, VAT, or invoicing logic unless the owner asks.
- **Admin:** Firebase email/password. `AdminGuard` wraps `/admin/*` except login. Admin UI uses `--admin-*` tokens and `.admin-*` classes in `src/app/globals.css`.
- **BotID:** `src/instrumentation-client.ts` lists protected POST paths. Matching API routes call `isLikelyBot()`.
- **Deploy order:** ship the site before any `firestore.rules` change. Older site versions still read some data from the browser. Do not deploy rules, indexes, or production data unless asked.

## Commands

```bash
npm ci
npx tsc --noEmit
npm test
npx eslint src
npm run build
npm run dev
```

There is no `type-check` script. Use `npx tsc --noEmit`.

Done means typecheck, tests, and build pass, lint is no worse than the current baseline (as of 30 Dec 2026: 40 errors and 58 warnings, mostly old hook and `any` issues), and changed pages have been checked in a browser at phone and desktop widths.

## Conventions

- Keep UI on the tokens in [`DESIGN.md`](DESIGN.md). Prefer `bg-gold`, `text-foreground`, `rounded-lg` over new hex values.
- Public forms: visible labels, 16px-or-larger input text on phones, a clear error if the save fails, WhatsApp as the fallback.
- Admin forms: `.admin-input`, `.admin-select`, `.admin-button`, `.admin-label`, `.admin-card`.
- Do not invent years in business, project counts, prices, reviews, FAQ answers, or craft claims. Empty placeholders in `siteFacts.ts` stay empty until the owner supplies the facts.
- Do not change payments, VAT, invoicing, Firestore rules, env files, or Vercel config unless the owner asks.
- Public motion is CSS only (`page-enter`, `hero-rise`, `<Reveal>` / `SectionReveal`, and the `wos-*` classes in `globals.css` driven by `src/lib/motion.ts`). There is no `framer-motion`. Respect `prefers-reduced-motion`, and never leave content hidden unless `html.js-motion` is set.
- UI work: load [`.agents/skills/ui-stress-test/SKILL.md`](.agents/skills/ui-stress-test/SKILL.md) and check phone (320 / 390) and desktop (1280) widths.

## Verification

1. Run the commands above.
2. Open the changed pages. Confirm the skip link, keyboard focus, form labels, and that the layout does not scroll sideways.
3. Do not submit real customer forms against production, and do not write production data.
4. Record leftover owner decisions in [`ROADMAP.md`](ROADMAP.md).

## Limits

- Pull requests only. Do not merge, deploy, buy a domain, or change DNS, Turnstile, or secrets.
- No Firestore rules or index deploys. No production data edits.
- PocketCard is a footer link only.

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
