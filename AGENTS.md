<!-- BEGIN:nextjs-agent-rules -->
# How this site reads data

- **Visitors never touch the database.** Public pages read `src/lib/publicData.ts`, forms and counters post to `/api/leads`, `/api/testimonials` and `/api/track`, and `firestore.rules` allows admins only. Never import a Firestore read into a public component.
- **Read once, then cache until it changes.** Each list has a tag. Every admin save calls `refreshSite(...)` in `src/lib/firestore.ts`, which clears it. `DB_LOG=1` prints each public database read.
- **Keep customer details private.** Job values, job links and testimonial emails are removed in `publicData.ts`.
- **The site address** comes only from `getSiteUrl()`. The business is in Cunupia, Trinidad. `worldofstone.co.za` is not ours.
- **Deploy the site before `firestore.rules`.** Older versions of the site still read the database from the browser.

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
