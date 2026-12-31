---
name: ui-stress-test
description: Test World of Stone public pages with long names, empty lists, missing photos, and phone widths, then report what breaks before fixing it. Use after changing public UI, before a launch, or when asked to stress-test, break, or check the site on a phone.
---

# UI stress test (World of Stone)

Catalog cards and the live site often have short names and missing photos. Real admin data can be longer. Render the public screens at phone and desktop widths, look at them, and report. Keep the stone brand in `DESIGN.md`. Do not redesign.

## Run it

From the repo root, with the app already serving (local `npm run dev` or `npm run start`):

```bash
# optional: npx --yes playwright install chromium
PROBE_BASE_URL=http://127.0.0.1:3000 node .agents/skills/ui-stress-test/scripts/probe.mjs
# or a subset:
PROBE_BASE_URL=http://127.0.0.1:3000 node .agents/skills/ui-stress-test/scripts/probe.mjs home catalog contact visit
```

The probe opens each public route at 320, 390, and 1280px, scrolls, screenshots, and prints overflow, overlapping text, broken images, inputs that zoom, and small tap targets.

Do not submit contact, quote, or review forms against production. Do not write production data. Local runs without Firebase keys show empty catalogs; that is a valid empty state, not a crash.

Without Chrome at `/usr/bin/google-chrome`, install Chromium first.

## Cases

Default routes: `/`, `/catalog`, `/catalog?q=` plus a long query, `/projects`, `/visit`, `/contact`, `/support`, `/about`, `/services`, `/blog`, `/testimonials`, `/privacy`, `/admin/login`, and a missing URL for the not-found page.

Worst inputs the forms accept (limits in `src/lib/publicInput.ts`): name 120, phone 40, email 200, contact message 4000, quote message 2000. Type those lengths into fields while checking layout; do not send them to production.

## Rules

1. **Only data the API would accept.** A break caused by text nobody can save is not a finding. A field with no limit is.
2. **Look at the screenshots.** The probe misses blank heroes, misleading empty states, and anything that is only ugly.
3. **Check which component is live.** Search for its import before reporting or fixing.
4. **Report first.** Truncate vs wrap, and marketing copy, are owner calls. List them separately.
5. **After fixing, rerun every default route.**

## Also check by hand

- Skip link, phone menu, catalog filters, product gallery, quote form, contact form.
- Keyboard: focus moves into a share dialog, stays there, and returns on Escape.
- On a real iPhone and Android: typing in search does not zoom, hover styles do not stick after a tap, the bottom nav clears the home bar. Emulation cannot show these; say so if no phone was used.

## Not bugs

- Empty catalog or missing Cloudflare photos when images were never re-uploaded (`REVIEW.md`).
- 500s from APIs when Firebase or Cloudflare keys are absent locally.
- Inter flagged as an overused font: it is the body face in `DESIGN.md`.
- Sections blank in a full-page screenshot taken without scrolling: some blocks reveal on scroll.

## Report

One table, worst first: severity (Broken, Ugly, Fragile), what a visitor sees, the data or width that caused it, `file:line`, fix. Then decisions for the owner, then what held up.

## Keep it current

If a route is added, a field limit changes, or a real page breaks in a way no case covers, fix this skill in the same PR.

Ideas adapted from the owner's ui-stress-test skill on other projects, Emil Kowalski's `break-ui` and `mobile-native` skills (MIT), and Impeccable (Apache 2.0).
