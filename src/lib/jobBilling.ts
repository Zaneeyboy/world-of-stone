/**
 * Job and invoice billing rules that sit on top of the shared money math.
 */

import { calculateJobTotals, calculateTotalsFromParts, roundCents } from './money';
import type { InvoiceStatus, JobLineItem, JobStatus } from '@/types';

const ACCEPTED_OR_LATER: JobStatus[] = ['accepted', 'in_progress', 'completed', 'invoiced', 'paid'];

export function jobUsesManualTotal(job: { usesManualTotal?: boolean; lineItems?: Array<{ lineTotal?: number }> }): boolean {
  if (typeof job.usesManualTotal === 'boolean') return job.usesManualTotal;
  const lines = job.lineItems ?? [];
  return lines.length > 0 && lines.every((item) => (item.lineTotal ?? 0) === 0);
}

export function manualTotalForJobEdit(job: {
  usesManualTotal?: boolean;
  lineItems?: Array<{ lineTotal?: number; originalLineTotalTTD?: number }>;
  subtotalBeforeDiscountTTD?: number;
  discountAmountTTD?: number;
  vatPercent?: number;
  totalAmountTTD?: number;
}): number {
  return calculateJobTotals(job).subtotalBeforeDiscountTTD;
}

export function resaveJobTotal(job: {
  usesManualTotal?: boolean;
  lineItems?: Array<{ lineTotal?: number; originalLineTotalTTD?: number }>;
  subtotalBeforeDiscountTTD?: number;
  discountAmountTTD?: number;
  vatPercent?: number;
  totalAmountTTD?: number;
}): number {
  if (jobUsesManualTotal(job)) {
    return calculateTotalsFromParts({
      subtotalBeforeDiscountTTD: manualTotalForJobEdit(job),
      discountAmountTTD: 0,
      vatPercent: job.vatPercent ?? 0,
    }).totalTTD;
  }
  return calculateJobTotals(job).totalTTD;
}

export function remainingPaymentToMarkPaid(invoice: { totalTTD: number; amountPaidTTD?: number; balanceRemainingTTD?: number }): number {
  if (typeof invoice.balanceRemainingTTD === 'number') return roundCents(Math.max(0, invoice.balanceRemainingTTD));
  return roundCents(Math.max(0, invoice.totalTTD - (invoice.amountPaidTTD ?? 0)));
}

export function jobCanBeMarkedPaid(job: {
  lineItems?: Array<{ lineTotal?: number; originalLineTotalTTD?: number }>;
  subtotalBeforeDiscountTTD?: number;
  discountAmountTTD?: number;
  vatPercent?: number;
  totalAmountTTD?: number;
  amountPaidTTD?: number;
  balanceRemainingTTD?: number;
}): boolean {
  const total = calculateJobTotals(job).totalTTD;
  const paid = roundCents(job.amountPaidTTD ?? 0);
  const remaining = typeof job.balanceRemainingTTD === 'number' ? roundCents(job.balanceRemainingTTD) : roundCents(Math.max(0, total - paid));
  return remaining <= 0 && paid + 0.001 >= total;
}

export interface InvoiceBalanceLike {
  status?: InvoiceStatus | string;
  totalTTD?: number;
  amountPaidTTD?: number;
  balanceRemainingTTD?: number;
  invoiceNumber?: string;
}

export function remainingToInvoice(jobTotalTTD: number, invoices: InvoiceBalanceLike[]): {
  remainingTTD: number;
  paidTTD: number;
  openUnpaidTTD: number;
  openInvoiceNumbers: string[];
} {
  let paidTTD = 0;
  let openUnpaidTTD = 0;
  const openInvoiceNumbers: string[] = [];

  for (const invoice of invoices) {
    if (invoice.status === 'cancelled') continue;
    const paid = roundCents(invoice.amountPaidTTD ?? 0);
    const balance = roundCents(invoice.balanceRemainingTTD ?? Math.max(0, (invoice.totalTTD ?? 0) - paid));
    paidTTD = roundCents(paidTTD + paid);
    if (balance > 0) {
      openUnpaidTTD = roundCents(openUnpaidTTD + balance);
      if (invoice.invoiceNumber) openInvoiceNumbers.push(invoice.invoiceNumber);
    }
  }

  return {
    remainingTTD: Math.max(0, roundCents(jobTotalTTD - paidTTD - openUnpaidTTD)),
    paidTTD,
    openUnpaidTTD,
    openInvoiceNumbers,
  };
}

export function nothingLeftToInvoiceMessage(openInvoiceNumbers: string[]): string {
  if (openInvoiceNumbers.length > 0) {
    return `Nothing left to invoice. Open invoice ${openInvoiceNumbers.join(', ')} still has an unpaid balance.`;
  }
  return 'This quote/job is already fully settled.';
}

export function paymentWouldExceedJobTotal(jobTotalTTD: number, jobPaidTTD: number, amountTTD: number): boolean {
  return roundCents(jobPaidTTD + amountTTD) > roundCents(jobTotalTTD);
}

export function customerInvoiceFigures(invoice: {
  subtotalTTD: number;
  discountAmount?: number;
  taxAmount?: number;
  totalTTD: number;
  amountPaidTTD?: number;
  balanceRemainingTTD?: number;
}): {
  subtotalTTD: number;
  discountAmountTTD: number;
  vatAmountTTD: number;
  totalTTD: number;
  amountPaidTTD: number;
  balanceDueTTD: number;
} {
  const amountPaidTTD = roundCents(invoice.amountPaidTTD ?? 0);
  const totalTTD = roundCents(invoice.totalTTD);
  return {
    subtotalTTD: roundCents(invoice.subtotalTTD),
    discountAmountTTD: roundCents(invoice.discountAmount ?? 0),
    vatAmountTTD: roundCents(invoice.taxAmount ?? 0),
    totalTTD,
    amountPaidTTD,
    balanceDueTTD: roundCents(invoice.balanceRemainingTTD ?? Math.max(0, totalTTD - amountPaidTTD)),
  };
}

export function jobPaidFromInvoices(invoices: Array<{ status?: string; amountPaidTTD?: number }>): number {
  return roundCents(invoices.filter((invoice) => invoice.status !== 'cancelled' && invoice.status !== 'draft').reduce((sum, invoice) => sum + (invoice.amountPaidTTD ?? 0), 0));
}

export function invoiceCanBeDeleted(invoice: { amountPaidTTD?: number; paymentHistory?: Array<{ amountTTD?: number }> }): boolean {
  if ((invoice.amountPaidTTD ?? 0) > 0) return false;
  return !(invoice.paymentHistory ?? []).some((payment) => (payment.amountTTD ?? 0) > 0);
}

export function jobIsAcceptedOrLater(status?: JobStatus | string): boolean {
  return ACCEPTED_OR_LATER.includes(status as JobStatus);
}

export function jobLineItemsChanged(
  before: Array<Partial<JobLineItem>>,
  after: Array<Partial<JobLineItem>>,
): boolean {
  if (before.length !== after.length) return true;
  const quantityOf = (item: Partial<JobLineItem>) => item.quantity ?? (item.sqft != null || item.sheets != null ? null : 1);

  return before.some((item, index) => {
    const next = after[index];
    return (
      (item.description ?? '') !== (next.description ?? '') ||
      (item.materialId ?? '') !== (next.materialId ?? '') ||
      (item.serviceType ?? '') !== (next.serviceType ?? '') ||
      roundCents(item.lineTotal ?? 0) !== roundCents(next.lineTotal ?? 0) ||
      quantityOf(item) !== quantityOf(next) ||
      (item.unitPrice ?? null) !== (next.unitPrice ?? null) ||
      (item.sqft ?? null) !== (next.sqft ?? null) ||
      (item.pricePerSqFt ?? null) !== (next.pricePerSqFt ?? null) ||
      (item.sheets ?? null) !== (next.sheets ?? null) ||
      (item.pricePerSheet ?? null) !== (next.pricePerSheet ?? null)
    );
  });
}

export function discountForJobSave(input: {
  status?: JobStatus | string;
  lineItemsChanged: boolean;
  savedDiscountAmountTTD: number;
  savedSubtotalBeforeDiscountTTD: number;
  liveDiscountAmountTTD: number;
  liveSubtotalBeforeDiscountTTD: number;
}): {
  discountAmountTTD: number;
  subtotalBeforeDiscountTTD: number;
  priceWouldChange: boolean;
} {
  if (jobIsAcceptedOrLater(input.status) && !input.lineItemsChanged) {
    return {
      discountAmountTTD: roundCents(input.savedDiscountAmountTTD),
      subtotalBeforeDiscountTTD: roundCents(input.savedSubtotalBeforeDiscountTTD),
      priceWouldChange: false,
    };
  }

  const saved = calculateTotalsFromParts({
    subtotalBeforeDiscountTTD: input.savedSubtotalBeforeDiscountTTD,
    discountAmountTTD: input.savedDiscountAmountTTD,
  });
  const live = calculateTotalsFromParts({
    subtotalBeforeDiscountTTD: input.liveSubtotalBeforeDiscountTTD,
    discountAmountTTD: input.liveDiscountAmountTTD,
  });

  return {
    discountAmountTTD: roundCents(input.liveDiscountAmountTTD),
    subtotalBeforeDiscountTTD: roundCents(input.liveSubtotalBeforeDiscountTTD),
    priceWouldChange: jobIsAcceptedOrLater(input.status) && saved.subtotalAfterDiscountTTD !== live.subtotalAfterDiscountTTD,
  };
}

export function quoteTotalRowLabels(totals: { discountAmountTTD: number; vatPercent: number }): string[] {
  const labels: string[] = [];
  if (totals.discountAmountTTD > 0) {
    labels.push('Subtotal', 'Discount');
  }
  if (totals.vatPercent > 0) {
    labels.push(totals.discountAmountTTD > 0 ? 'Subtotal after discount' : 'Subtotal', 'VAT');
  }
  return labels;
}

/**
 * The status an invoice may be given by hand. Paid and cancelled have their own
 * steps (recordInvoicePayment, cancelInvoice) because they also change the job.
 */
export function manualInvoiceStatus(invoice: { status: InvoiceStatus; totalTTD: number; amountPaidTTD?: number; balanceRemainingTTD?: number }, wanted: InvoiceStatus): InvoiceStatus {
  if (wanted === invoice.status) return wanted;
  if (invoice.status === 'cancelled') throw new Error('A cancelled invoice can’t be reopened. Create a new invoice for the job instead.');
  if (wanted === 'paid') throw new Error('Record the payment to mark this invoice paid.');
  if (wanted === 'cancelled') throw new Error('Cancel the invoice instead of changing its status.');
  const paid = roundCents(invoice.amountPaidTTD ?? 0);
  if (paid > 0 && remainingPaymentToMarkPaid(invoice) <= 0) throw new Error('This invoice is fully paid, so its status can’t change.');
  if (wanted === 'partial' && paid <= 0) throw new Error('Record the part payment first.');
  if (paid > 0 && wanted !== 'overdue') return 'partial';
  return wanted;
}

/** The invoice a customer's link opens: never a draft or a cancelled one, and one with money owed first. */
export function invoiceForCustomer<T extends { status: InvoiceStatus; issuedAt: number; totalTTD: number; amountPaidTTD?: number; balanceRemainingTTD?: number }>(invoices: T[]): T | null {
  const sent = invoices.filter((invoice) => invoice.status !== 'cancelled' && invoice.status !== 'draft').sort((a, b) => b.issuedAt - a.issuedAt);
  return sent.find((invoice) => remainingPaymentToMarkPaid(invoice) > 0) ?? sent[0] ?? null;
}

/** Asked before cancelling, because money already received leaves the revenue figures with it. */
export function cancelInvoiceWarning(invoice: { invoiceNumber: string; amountPaidTTD?: number }): string {
  const paid = roundCents(invoice.amountPaidTTD ?? 0);
  return paid > 0
    ? `${invoice.invoiceNumber} has TTD ${paid.toFixed(2)} received on it. Cancelling takes that money out of revenue and out of the job, so only do this if it was refunded. Cancel it anyway?`
    : `Cancel ${invoice.invoiceNumber}? It can’t be reopened.`;
}
