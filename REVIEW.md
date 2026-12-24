# World of Stone: review notes (23 Dec 2026)

Direction from Zane: keep the current look and polish it, and polish every feature. The landing page needs to stand out for a stone company. Start after Sexy Senorita is finished. Nothing on this branch is live yet.

## Money (checked 24 Dec 2026)

All seven items below were real. Each was proved with a failing test, then fixed. Existing saved jobs and invoices were left unchanged.

### What was wrong and what changed
- **VAT charged twice.** The job form saved `totalAmountTTD` with VAT already included. The customer invoice page treated that figure as the pre-VAT subtotal and added VAT again. `InvoicePDF` did the same for older jobs with no `subtotalBeforeDiscountTTD`. Subtotal, discount, VAT and total now come from one shared function in `src/lib/money.ts`, used by the job form, quote page, quote PDF, customer invoice page and invoice PDF. Older jobs without the newer fields reverse VAT out of the saved total. Rounding to cents happens in that one place. Trinidad VAT stays 12.5%.
- **Payments that may not save.** Nothing stripped `undefined` first. The browser Firestore SDK rejects undefined, including inside `paymentHistory`. Empty `paidAt`, `paymentReference` and `notes` are now left out. Promotion saves had the same undefined problem (`minLineAmountTTD`) and are stripped the same way.
- **Payment safety.** Recording a payment now reads the invoice and the job, then writes both in one transaction. A payment larger than the balance is blocked with a clear message.
- **Part invoices.** `createInvoiceFromJob` now writes subtotal, discount, VAT and total so they add up. A later invoice for the remaining balance uses a balance line and the same split.
- **Revenue that differs by page.** Dashboard, Jobs, Reports, Invoices and client detail now count money actually received, on the date it was received. "Invoiced, not yet paid" is shown as a separate figure.
- **Monthly revenue on the 29th to 31st.** Month buckets now start on the first of the month in Trinidad time, instead of using `setMonth` on today's date.
- **The customer invoice link never opens.** `createInvoiceFromJob` now writes `invoiceNumber` onto the job. The customer invoice page and PDF also open when a linked invoice exists, so older job-created invoices can still be viewed without rewriting those records.

### What wasn't real
- Nothing on the money list turned out to be false. Reports already counted payments in `getJobStats`, but the Jobs page, dashboard and client detail did not use that same definition.

### How it was tested
- `npx tsc --noEmit`, `npm test` (77 passing) and `npm run build` all passed.
- Against the Firebase emulators, not the live database: created a job for TTD 10,000 with a 10% promotion and 12.5% VAT. Quote, invoice page, quote PDF and invoice PDF all showed subtotal 10,000, discount 1,000, VAT 1,125, total 10,125. After part payments of 4,000 and 2,000, dashboard, jobs, reports and invoices all showed revenue TTD 6,000 and invoiced-not-yet-paid TTD 4,125. A payment of 5,000 against the remaining 4,125 was blocked.

### Existing records Zane may want to inspect
These were not rewritten. To find them in Firestore:
- Jobs with `vatPercent` of 12.5 whose customer invoice or PDF was opened before this fix. The saved job total is likely correct; the old page added VAT again on screen only.
- Jobs with `status` of `invoiced` or `paid`, or with a matching `invoices.linkedJobId`, but no `invoiceNumber`. The customer link now opens from the linked invoice.
- Invoices whose `subtotalTTD - discountAmount + taxAmount` does not equal `totalTTD`. Typical of a second invoice for the same job, or of an invoice saved before VAT was stored on the invoice.
- Invoices with `amountPaidTTD` but an empty `paymentHistory`. Revenue still counts `amountPaidTTD` when history is missing.
- Invoice or payment writes that failed in the browser with "Unsupported field value: undefined". Those payments never landed.

### Left for later
- Landing page, leads and photos, as agreed.
- Decide whether to repair any of the existing records listed above.

## Prospecting
- Leads have a `nextActionDate`, but the form never lets anyone set it, so there are no follow-up reminders.
- Leads have no one-tap WhatsApp or call button, and no "turn into a quote" step.

## Pictures
- **Every photo on the live site is gone from Cloudflare.** 60 were deleted on 16 Oct 2026. They need uploading again: home, services (`pexels-curtis-adams-1694007-3935337.jpg`), about (`WOS About .jpg`) and the project (`20240408_101126.jpg`, `20240210_105822.jpg`, `20231225_152812.jpg`, `20231225_183838.jpg`, `20240717_112041 (1).jpg`). The product photos were test pictures.
- The home, services and about photos are fixed at 800 to 1200 pixels wide, so they go soft on big or sharp screens. Three category photos are stock pictures from Unsplash.
- Uploads aren't checked for size or sharpness.

## Content and landing
- Live stock is three products, one called "Test Product", and a test blog post.
- "15 years" (home) and "20+ years, since 2004" (about) disagree.
- The hero is mostly empty white. Stone should fill it.
