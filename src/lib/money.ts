/**
 * Shared money math for quotes, invoices, PDFs and the job form.
 * Trinidad VAT is 12.5%. Round to cents here only.
 */

export const TRINIDAD_VAT_PERCENT = 12.5;
export const TRINIDAD_TIME_ZONE = 'America/Port_of_Spain';

export interface MoneyTotals {
  subtotalBeforeDiscountTTD: number;
  discountAmountTTD: number;
  subtotalAfterDiscountTTD: number;
  vatPercent: number;
  vatAmountTTD: number;
  totalTTD: number;
}

export interface InvoiceMoneyTotals {
  subtotalTTD: number;
  discountAmount: number;
  taxAmount: number;
  totalTTD: number;
}

export function roundCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateTotalsFromParts(input: { subtotalBeforeDiscountTTD: number; discountAmountTTD?: number; vatPercent?: number }): MoneyTotals {
  const vatPercent = input.vatPercent ?? 0;
  const subtotalBeforeDiscountTTD = roundCents(Math.max(0, input.subtotalBeforeDiscountTTD || 0));
  const discountAmountTTD = roundCents(Math.min(subtotalBeforeDiscountTTD, Math.max(0, input.discountAmountTTD ?? 0)));
  const subtotalAfterDiscountTTD = roundCents(subtotalBeforeDiscountTTD - discountAmountTTD);
  const vatAmountTTD = roundCents(subtotalAfterDiscountTTD * (vatPercent / 100));
  const totalTTD = roundCents(subtotalAfterDiscountTTD + vatAmountTTD);

  return {
    subtotalBeforeDiscountTTD,
    discountAmountTTD,
    subtotalAfterDiscountTTD,
    vatPercent,
    vatAmountTTD,
    totalTTD,
  };
}

/**
 * Jobs saved by the admin form store `totalAmountTTD` with VAT already included.
 * Newer jobs also store the pre-discount subtotal. Older jobs may lack those fields.
 */
export function calculateJobTotals(job: {
  lineItems?: Array<{ lineTotal?: number; originalLineTotalTTD?: number }>;
  subtotalBeforeDiscountTTD?: number;
  discountAmountTTD?: number;
  vatPercent?: number;
  totalAmountTTD?: number;
}): MoneyTotals {
  const vatPercent = job.vatPercent ?? 0;

  if (typeof job.subtotalBeforeDiscountTTD === 'number') {
    return calculateTotalsFromParts({
      subtotalBeforeDiscountTTD: job.subtotalBeforeDiscountTTD,
      discountAmountTTD: job.discountAmountTTD ?? 0,
      vatPercent,
    });
  }

  const lineSubtotal = (job.lineItems ?? []).reduce((sum, item) => sum + (item.originalLineTotalTTD ?? item.lineTotal ?? 0), 0);
  if (lineSubtotal > 0 && typeof job.totalAmountTTD === 'number') {
    const discountAmountTTD = roundCents(job.discountAmountTTD ?? Math.max(0, lineSubtotal - job.totalAmountTTD / (vatPercent > 0 ? 1 + vatPercent / 100 : 1)));
    const fromLines = calculateTotalsFromParts({
      subtotalBeforeDiscountTTD: lineSubtotal,
      discountAmountTTD,
      vatPercent,
    });
    // Prefer the saved VAT-inclusive total when it matches the line-item math.
    if (Math.abs(fromLines.totalTTD - job.totalAmountTTD) < 0.02) {
      return fromLines;
    }
  }

  const totalTTD = roundCents(job.totalAmountTTD ?? 0);
  const discountAmountTTD = roundCents(job.discountAmountTTD ?? 0);

  if (vatPercent > 0) {
    const subtotalAfterDiscountTTD = roundCents(totalTTD / (1 + vatPercent / 100));
    const vatAmountTTD = roundCents(totalTTD - subtotalAfterDiscountTTD);
    return {
      subtotalBeforeDiscountTTD: roundCents(subtotalAfterDiscountTTD + discountAmountTTD),
      discountAmountTTD,
      subtotalAfterDiscountTTD,
      vatPercent,
      vatAmountTTD,
      totalTTD,
    };
  }

  return {
    subtotalBeforeDiscountTTD: roundCents(totalTTD + discountAmountTTD),
    discountAmountTTD,
    subtotalAfterDiscountTTD: totalTTD,
    vatPercent: 0,
    vatAmountTTD: 0,
    totalTTD,
  };
}

export function invoiceAddsUp(invoice: { subtotalTTD: number; discountAmount?: number; taxAmount?: number; totalTTD: number }): boolean {
  const reconstructed = roundCents(invoice.subtotalTTD - (invoice.discountAmount ?? 0) + (invoice.taxAmount ?? 0));
  return reconstructed === roundCents(invoice.totalTTD);
}

/** Split a VAT-inclusive invoice total so subtotal − discount + VAT = total. */
export function allocateInvoiceAmounts(jobTotals: MoneyTotals, invoiceTotalTTD: number): InvoiceMoneyTotals {
  const totalTTD = roundCents(Math.max(0, invoiceTotalTTD));

  if (jobTotals.totalTTD <= 0 || Math.abs(totalTTD - jobTotals.totalTTD) < 0.001) {
    return {
      subtotalTTD: jobTotals.subtotalBeforeDiscountTTD,
      discountAmount: jobTotals.discountAmountTTD,
      taxAmount: jobTotals.vatAmountTTD,
      totalTTD: jobTotals.totalTTD || totalTTD,
    };
  }

  const ratio = totalTTD / jobTotals.totalTTD;
  const discountAmount = roundCents(jobTotals.discountAmountTTD * ratio);
  let taxAmount = roundCents(jobTotals.vatAmountTTD * ratio);
  const subtotalAfterDiscount = roundCents(totalTTD - taxAmount);
  const subtotalTTD = roundCents(subtotalAfterDiscount + discountAmount);
  const reconstructed = roundCents(subtotalTTD - discountAmount + taxAmount);
  if (reconstructed !== totalTTD) {
    taxAmount = roundCents(taxAmount + (totalTTD - reconstructed));
  }

  return { subtotalTTD, discountAmount, taxAmount, totalTTD };
}

export function omitUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => omitUndefined(item)) as T;
  }

  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (nested === undefined) continue;
      output[key] = omitUndefined(nested);
    }
    return output as T;
  }

  return value;
}

export function paymentExceedsBalance(amountTTD: number, balanceTTD: number): boolean {
  return roundCents(amountTTD) > roundCents(balanceTTD);
}

export function overpaymentMessage(amountTTD: number, balanceTTD: number): string {
  return `Payment of TTD ${roundCents(amountTTD).toFixed(2)} is more than the remaining balance of TTD ${roundCents(balanceTTD).toFixed(2)}.`;
}

export function customerInvoiceIsAvailable(job: { invoiceNumber?: string; status?: string }, linkedInvoiceCount = 0): boolean {
  return Boolean(job.invoiceNumber) || job.status === 'invoiced' || job.status === 'paid' || linkedInvoiceCount > 0;
}
