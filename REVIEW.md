# World of Stone: review notes (23 Dec 2026)

Direction from Zane: keep the current look and polish it, and polish every feature. The landing page needs to stand out for a stone company. Start after Sexy Senorita is finished. Nothing on this branch is live yet.

## Money (check first, found by reading the code, not yet reproduced)
- **VAT may be charged twice.** A job's `totalAmountTTD` already includes VAT (`handleSave` in admin/jobs), but the customer invoice page and `InvoicePDF` add it again.
- **Part payments may fail to save.** `recordInvoicePayment` and `createInvoiceFromJob` pass `undefined` fields, which the browser Firestore SDK rejects unless `ignoreUndefinedProperties` is set.
- **The customer invoice link has no way in.** It needs `job.invoiceNumber`, which only `generateInvoice` sets, and nothing calls it.
- **Revenue differs by page.** The dashboard counts only fully paid invoices, Reports counts every payment, and Jobs counts completed jobs even when unpaid.
- Monthly revenue can skip or repeat a month when viewed on the 29th to 31st (`setMonth`).
- Payments aren't saved in a transaction, and nothing stops an overpayment.

## Prospecting
- Leads have a `nextActionDate`, but the form never lets anyone set it, so there are no follow-up reminders.
- Leads have no one-tap WhatsApp or call button, and no "turn into a quote" step.

## Pictures
- The home, services and about photos are fixed at 800 to 1200 pixels wide, so they go soft on big or sharp screens. Three category photos are stock pictures from Unsplash.
- Uploads aren't checked for size or sharpness.

## Content and landing
- Live stock is three products, one called "Test Product", and a test blog post.
- "15 years" (home) and "20+ years, since 2004" (about) disagree.
- The hero is mostly empty white. Stone should fill it.
