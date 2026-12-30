# World of Stone — roadmap

Short tracker for agents. Seeded from `CURSOR_HANDOFF.md`, `REVIEW.md`, `BRIEF.md`, and merged PRs #1–#14. `BRIEF.md` and `CURSOR_HANDOFF.md` are historical; this file is current.

## Now

- Review the agent-foundation and polish PR (docs, stress-test skill, low-risk UI and accessibility fixes). Do not merge until the owner is ready.
- Keep typecheck, tests, and build green. Lint baseline after this pass: 40 errors, 57 warnings.

## Next

- Drive `npx eslint src` to 0 errors without disable comments (old hook and `any` issues).
- Replace remaining public `framer-motion` with CSS, keeping the same look and `prefers-reduced-motion`.
- Recolour leftover cyan in admin CSS onto the terracotta accent.
- Align remaining admin pages that still mix public `bg-surface` with `--admin-*` tokens.
- Raise remaining small tap targets in the footer and inline text links.
- Review colour contrast: muted labels (`#8b7e6f`) and white on gold (`#c7691f`) sit under WCAG AA for small text. Darkening those tokens is an owner look, not a drive-by change.
- Re-upload missing Cloudflare photos (owner). Until then home, about, and services show drawn stone or empty frames.
- Check photo uploads for size and sharpness beyond the small-photo warning.
- Serve larger home, services, and about photos so they stay sharp on big screens.

## Needs Owner

- Approve `/privacy` wording, then set `PRIVACY_APPROVED_ON` in `src/lib/siteFacts.ts`.
- Years in business (`YEARS_IN_BUSINESS` is empty on purpose).
- Craftsmanship proof (`CRAFT_PROOF` is empty).
- FAQ answers in admin site settings.
- Workshop and close-up photos; re-upload images deleted from Cloudflare on 16 Oct 2026.
- Real stock to replace live “Test Product” and the test blog post.
- Price per square foot on stones that still have none. Do not change existing prices unless asked.
- Google Business profile and reviews.
- Resend key and `LEAD_ALERT_TO` in Vercel so lead emails send.
- Domain choice. None is bought; the site URL stays `getSiteUrl()`.

## Done

- VAT, payments, invoice links, and revenue figures (PR #1, PR #12, `REVIEW.md`).
- Landing, quick quote, gallery, reviews, help, lead follow-ups (PR #2, PR #3).
- Draft privacy page (PR #4). Wording still waits on the owner.
- Lead emails and digest (PR #5). Mail still waits on Vercel config.
- Phone app, WhatsApp PDF share, offline showroom (PR #6).
- Visit and showroom pages, craftsmanship, hours Mon–Sat 9am–4pm (PR #7).
- BotID on public forms (PR #8).
- Accessibility, phone menu, first paint (PR #9).
- Firebase only on admin pages (PR #10).
- Blog pagination, lighter admin reads, cache headers (PR #11).
- Stack merged to `main` (PR #13, PR #14). Live: https://world-of-stone.vercel.app
- Contact and review-photo saves now show a failure (ported from `5c050a1` on `claude/botid`).
