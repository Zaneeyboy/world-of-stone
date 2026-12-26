import { describe, expect, it } from 'vitest';
import { allocateInvoiceAmounts, calculateJobTotals, calculateTotalsFromParts, customerInvoiceIsAvailable, invoiceAddsUp, omitUndefined, paymentExceedsBalance } from '@/lib/money';
import { lastTrinidadMonths, sumReceivedRevenue } from '@/lib/revenue';

describe('money bugs after the shared fixes', () => {
  it('does not charge VAT twice on the customer invoice page', () => {
    const saved = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 10000, vatPercent: 12.5 });
    const shown = calculateJobTotals({
      subtotalBeforeDiscountTTD: saved.subtotalBeforeDiscountTTD,
      discountAmountTTD: saved.discountAmountTTD,
      vatPercent: 12.5,
      totalAmountTTD: saved.totalTTD,
    });
    expect(saved.totalTTD).toBe(11250);
    expect(shown.totalTTD).toBe(saved.totalTTD);
  });

  it('does not charge VAT twice on InvoicePDF for jobs without subtotalBeforeDiscountTTD', () => {
    const shown = calculateJobTotals({ totalAmountTTD: 11250, vatPercent: 12.5 });
    expect(shown.totalTTD).toBe(11250);
    expect(shown.vatAmountTTD).toBe(1250);
  });

  it('does not write undefined payment fields that the browser Firestore SDK rejects', () => {
    const record = omitUndefined({
      amountTTD: 500,
      paidAt: 1,
      paymentMethod: 'cash' as const,
      paymentReference: undefined,
      notes: undefined,
    });
    expect(Object.values(record).some((value) => value === undefined)).toBe(false);
  });

  it('rejects a payment larger than the remaining balance', () => {
    expect(paymentExceedsBalance(1500, 1000)).toBe(true);
  });

  it('makes a second part invoice add up', () => {
    const job = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 10000, discountAmountTTD: 1000, vatPercent: 12.5 });
    expect(invoiceAddsUp(allocateInvoiceAmounts(job, 4000))).toBe(true);
  });

  it('uses one revenue definition: money actually received', () => {
    const invoices = [
      { id: 'a', status: 'partial' as const, amountPaidTTD: 3000, totalTTD: 10000, issuedAt: 1, paymentHistory: [{ amountTTD: 3000, paidAt: 2, paymentMethod: 'cash' as const }] },
      { id: 'b', status: 'paid' as const, amountPaidTTD: 5000, totalTTD: 5000, issuedAt: 1, paymentHistory: [{ amountTTD: 5000, paidAt: 3, paymentMethod: 'cash' as const }] },
    ];
    expect(sumReceivedRevenue(invoices)).toBe(8000);
  });

  it('lists the last 6 months correctly on the 31st', () => {
    const now = Date.UTC(2026, 2, 31, 16, 0, 0);
    expect(lastTrinidadMonths(6, now).map((month) => `${month.year}-${String(month.month).padStart(2, '0')}`)).toEqual(['2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03']);
  });

  it('opens the customer invoice link for invoices created from a job', () => {
    expect(customerInvoiceIsAvailable({ status: 'invoiced' }, 1)).toBe(true);
  });
});
