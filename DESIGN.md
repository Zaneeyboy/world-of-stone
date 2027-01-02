# World of Stone — design system

This file is the design source for agents and humans. World of Stone keeps its own brand: warm stone paper, terracotta gold, Cormorant headings. Tokens live in `src/app/globals.css`.

## Overview

Two surfaces share one accent.

- **Public site:** cream paper (`#faf9f7`), white surfaces, terracotta gold (`#c7691f`), stone brown text. The workshop is in Cunupia, Trinidad. The site sends people to visit, call, or WhatsApp.
- **Admin:** cool grey paper (`#f5f7fa`), denser Inter UI, the same terracotta accent.

`BRIEF.md` still describes a slate and cyan admin. That palette is retired. Prefer the tokens below over new hex values.

## Colors

### Public

| Token | Value | Use |
| --- | --- | --- |
| `--background` | `#faf9f7` | Page paper |
| `--surface` | `#ffffff` | Cards, nav, footer |
| `--surface-2` | `#f5f3f0` | Quiet bands |
| `--border` | `rgba(107, 93, 79, 0.12)` | Hairlines |
| `--gold` | `#c7691f` | Accent, links, primary buttons |
| `--gold-light` | `#d27b39` | Hover on gold |
| `--stone` | `#6b5d4f` | Secondary brand |
| `--stone-light` | `#9a8c7e` | Soft stone |
| `--foreground` | `#2d2416` | Body and headings |
| `--foreground-muted` | `#8b7e6f` | Secondary text |

WhatsApp green `#25D366` is only for WhatsApp actions. Tailwind: `bg-background`, `bg-surface`, `text-gold`, `text-foreground`, `border-border`.

### Admin

| Token | Value | Use |
| --- | --- | --- |
| `--admin-bg` | `#f5f7fa` | App background |
| `--admin-surface` | `#ffffff` | Cards, tables, modals |
| `--admin-text-primary` | `#1a202c` | Body |
| `--admin-text-secondary` | `#4a5568` | Labels |
| `--admin-accent-primary` | `#c7691f` | Primary actions |
| `--admin-accent-success` | `#10b981` | Paid, success |
| `--admin-accent-warning` | `#f59e0b` | Pending |
| `--admin-accent-danger` | `#ef4444` | Delete, error |
| `--admin-border-subtle` | `#e5ecf3` | Card and table lines |

## Typography

- **Body:** Inter (`--font-inter`), loaded in `src/app/layout.tsx`.
- **Display:** Cormorant Garamond (`font-display`) for public headings.
- **Public kicker:** `text-xs` or `text-[11px]`, `font-semibold`, `uppercase`, tracking `0.18em`–`0.24em`, `text-gold`.
- **Public H1:** `font-display text-4xl` to `text-6xl` / `text-7xl`.
- **Admin titles:** Inter, semibold, `text-admin-text-primary`.

## Spacing and Layout

- Public content width: `max-w-7xl mx-auto px-6 lg:px-8`. Catalog uses `px-4 sm:px-6 lg:px-8`.
- Public pages with a fixed nav: `pt-24`, or `pt-16 sm:pt-20` on visit and the hero.
- Phone bottom nav: `PublicMobileBottomNav`, hidden from `md`. Body padding: `pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0`.
- Admin: `AdminShell`, sidebar from `lg`, bottom nav below that.
- Touch targets: aim for 44px. Admin CSS raises `.admin-button` to 48px under 1024px.

## Shape and Elevation

- Public buttons and most fields: `rounded-lg`.
- Public cards and quote panels: `rounded-xl` / `rounded-2xl`.
- Chips and icon buttons: `rounded-full`.
- Admin inputs and buttons: `0.5rem`. Admin cards: `0.875rem`. Dialogs: `rounded-xl` / `rounded-2xl`.
- Public cards use a light border. Admin cards use `--admin-shadow-sm` and a hover lift.

## Components

**Public primary button:** `bg-gold hover:bg-gold-light`, `text-white`, `font-semibold`, `rounded-lg`.

**Public secondary button:** border, `rounded-lg`. Hero “Browse Materials” may use `bg-foreground text-white`.

**Admin primary button:** `.admin-button.admin-button-primary` or `bg-admin-accent-primary text-white rounded-lg`.

**Public form field:**

```
w-full rounded-lg border border-border bg-white px-4 py-3 text-foreground
placeholder:text-foreground-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20
```

Labels are visible: `text-xs font-semibold uppercase tracking-wider text-foreground-muted`. Errors use `role="alert"` and `text-sm text-red-700`.

**Admin form:** `.admin-label` with `.admin-input` or `.admin-select`.

On coarse pointers, `globals.css` sets form text to `1rem` so iOS does not zoom.

## Motion

- Public entrances: `.page-enter`, `.hero-rise`.
- Reveal on scroll: `<Reveal>` (`src/components/Reveal.tsx`, with `y`, `x`, `scale`, `delay`, `duration`, `ease`, `margin`) or `SectionReveal`. `effect='group'` with `data-reveal-item` children staggers a grid; `effect='pop'` bounces content that is already visible.
- Enter and exit (menus, popups, carousels): `usePresence` / `useSwapAfterExit` in `src/lib/motion.ts` with the `.wos-enter`, `.wos-exit`, `.wos-expand` (height 0 to auto) and `.wos-collapse` classes. Settings go in through `motionVars()`.
- All of it is CSS in the "CSS motion" block of `globals.css`. There is no Framer Motion.
- Honour `prefers-reduced-motion`. Content must stay visible if motion is off or JavaScript fails: reveal content is only hidden while `html.js-motion` is set, and the boot script in `layout.tsx` removes that class if the app has not started within 3 seconds.

## Accessibility

- Skip link to `#main-content`. The target is focusable (`tabIndex={-1}`).
- Visible labels on public forms.
- Focus ring: `2px solid var(--gold)`.
- One `h1` per page.
- Keyboard users can open and close the phone menu; `aria-expanded` reflects state.
- Status chips on admin must stay readable on the light admin background.

## Voice and Copy

- Plain workshop voice: Cunupia, slabs, measure, WhatsApp.
- Hours, address, and phone come from `src/lib/siteFacts.ts` and `src/lib/contact.ts`.
- Buttons already on the site: “Visit the Showroom”, “Browse Materials”, “Get Quote”, “Send Message”.
- Dates use `en-TT`. Money is TTD.
- Do not invent years in business, awards, review counts, prices, or FAQ answers.

## Do and Don't

**Do**

- Use the tokens in this file and `src/app/globals.css`.
- Keep public and admin on the same terracotta accent.
- Show a clear error if a public form fails to save.
- Check phone (320 / 390) and desktop (1280) after UI changes.

**Don't**

- Recolour the site to another brand, or restore the old cyan admin theme.
- Put cream `text-background` on gold buttons.
- Use dark-theme chips (`bg-yellow-900`, `text-yellow-300`) on the light admin.
- Invent marketing claims or rewrite owner copy in a polish pass.
- Change payments, VAT, invoicing, Firestore rules, or env/config as part of styling work.

Share sheets and blog links now use `--gold`. Larger leftovers from the 30 Dec 2026 audit are listed in `ROADMAP.md`.
