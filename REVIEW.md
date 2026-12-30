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

## Money, second pass (checked 26 Dec 2026)

A later review found seven more money bugs. Each was proved with a failing test in `src/lib/__tests__/money-review-bugs.test.ts`, then fixed. Existing saved jobs and invoices were left unchanged. New jobs now store `usesManualTotal` so a later save does not have to guess from zero-priced lines.

### What was wrong and what changed
- **Re-saving a manual-total job added VAT again.** The edit form loaded the VAT-inclusive `totalAmountTTD` into the manual total, then `handleSave` treated that figure as pre-VAT. 11,250 became 12,656.25, then 14,238.28. The form now loads the pre-VAT subtotal. Saving with no edits keeps the same total.
- **Marking an invoice paid from the status dropdown recorded no payment.** The dropdown only set `status` and `paidAt`. It now asks for payment method and date, then records the remaining balance through `recordInvoicePayment`. The invoice edit form does the same. A job cannot be marked paid from the jobs list while money is still owed.
- **A job could be invoiced twice in full.** `createInvoiceFromJob` used total minus paid and ignored open invoices. It now subtracts the unpaid balance of open invoices. If nothing is left, it says so and names the open invoice. `recordInvoicePayment` refuses a payment that would take the job above its total.
- **The customer invoice page and PDF ignored payments.** “Total Due” stayed at the full total after a part payment. They now show Total, Paid and Balance Due from the figures saved on the invoice, so editing the job later does not change an already-sent invoice.
- **Job payment totals could go stale.** Invoice create read `alreadyPaid` before its transaction. Payment recording added to `job.amountPaidTTD` instead of recalculating. Cancelling or deleting an invoice did not correct the job. The job is now updated in the same transaction. An invoice with payments cannot be deleted; cancel it instead and keep the payment record.
- **Editing an accepted job re-applied today's promotions.** Once a job is accepted, the saved discount is kept unless the line items change. Changing the price asks first.
- **The quote page showed two rows both called “Subtotal”** when there was a discount and VAT. The second row is now “Subtotal after discount”.

### How it was tested
- `npx tsc --noEmit`, `npm test` (94 passing) and `npm run build` all passed.
- Against the Firebase emulators, not the live database:
  - A manual-total job of TTD 10,000 plus 12.5% VAT stayed at TTD 11,250 after three saves with no edits.
  - After a part payment of 4,000 on invoice INV-2026-001, the customer invoice page and PDF showed Total TTD 11,250, Paid TTD 4,000 and Balance Due TTD 7,250.
  - A second full invoice for the same job was refused: “Nothing left to invoice. Open invoice INV-2026-001 still has an unpaid balance.”
  - Marking that invoice paid from the status dropdown asked for method and date, recorded the remaining 7,250, and Jobs revenue became TTD 11,250.
  - A job with TTD 8,500 still owed could not be marked paid from the jobs list.
  - Deleting INV-2026-002 after a 500 payment was refused. Cancelling it kept the payment record, dropped Jobs revenue from TTD 11,750 back to TTD 11,250, and put the TTD 9,000 job back in the pipeline.

### Existing records Zane may want to inspect
These were not rewritten:
- Manual-total jobs saved more than once before this fix. Their `totalAmountTTD` may already include VAT more than once. Older jobs with no `usesManualTotal` still count as manual when every line total is 0.
- Invoices marked `paid` with `amountPaidTTD` still below `totalTTD`, or with no matching `paymentHistory` entry for the remaining balance.
- Jobs with more than one open invoice whose totals add up to more than the job total.
- Jobs whose `amountPaidTTD` does not match the sum of payments on invoices that are not cancelled.
- Accepted jobs whose discount changed after a later promotion, even though the line items stayed the same.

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
