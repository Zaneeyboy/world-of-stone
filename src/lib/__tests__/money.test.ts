import { describe, expect, it } from 'vitest';
import {
  allocateInvoiceAmounts,
  calculateJobTotals,
  calculateTotalsFromParts,
  customerInvoiceIsAvailable,
  invoiceAddsUp,
  omitUndefined,
  overpaymentMessage,
  paymentExceedsBalance,
  roundCents,
} from '@/lib/money';
import { invoicedUnpaidTTD, lastTrinidadMonths, revenueByMonth, sumReceivedRevenue } from '@/lib/revenue';

describe('shared money totals', () => {
  it('adds 12.5% VAT once and rounds to cents', () => {
    const totals = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 10000, discountAmountTTD: 1000, vatPercent: 12.5 });
    expect(totals.subtotalAfterDiscountTTD).toBe(9000);
    expect(totals.vatAmountTTD).toBe(1125);
    expect(totals.totalTTD).toBe(10125);
  });

  it('treats a saved job total as VAT-inclusive', () => {
    const totals = calculateJobTotals({ totalAmountTTD: 11250, vatPercent: 12.5 });
    expect(totals.subtotalAfterDiscountTTD).toBe(10000);
    expect(totals.vatAmountTTD).toBe(1250);
    expect(totals.totalTTD).toBe(11250);
  });

  it('uses newer subtotal and discount fields when they exist', () => {
    const totals = calculateJobTotals({
      subtotalBeforeDiscountTTD: 10000,
      discountAmountTTD: 1000,
      vatPercent: 12.5,
      totalAmountTTD: 10125,
    });
    expect(totals.totalTTD).toBe(10125);
    expect(totals.vatAmountTTD).toBe(1125);
  });

  it('rounds in one place', () => {
    expect(roundCents(10.005)).toBe(10.01);
    const totals = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 99.99, vatPercent: 12.5 });
    expect(totals.vatAmountTTD).toBe(12.5);
    expect(totals.totalTTD).toBe(112.49);
  });
});

describe('invoice amounts', () => {
  it('makes a full invoice add up', () => {
    const job = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 10000, discountAmountTTD: 1000, vatPercent: 12.5 });
    const invoice = allocateInvoiceAmounts(job, job.totalTTD);
    expect(invoiceAddsUp(invoice)).toBe(true);
    expect(invoice.totalTTD).toBe(10125);
    expect(invoice.taxAmount).toBe(1125);
  });

  it('makes a part invoice add up', () => {
    const job = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 10000, discountAmountTTD: 1000, vatPercent: 12.5 });
    const invoice = allocateInvoiceAmounts(job, 4000);
    expect(invoiceAddsUp(invoice)).toBe(true);
    expect(invoice.totalTTD).toBe(4000);
  });
});

describe('payment writes and safety', () => {
  it('leaves out empty payment fields instead of sending undefined', () => {
    const payload = omitUndefined({
      amountTTD: 500,
      paidAt: 1,
      paymentMethod: 'cash',
      paymentReference: undefined,
      notes: undefined,
      paymentHistory: [{ amountTTD: 500, paidAt: 1, paymentMethod: 'cash', paymentReference: undefined, notes: undefined }],
    });

    expect(payload).toEqual({
      amountTTD: 500,
      paidAt: 1,
      paymentMethod: 'cash',
      paymentHistory: [{ amountTTD: 500, paidAt: 1, paymentMethod: 'cash' }],
    });
  });

  it('blocks a payment larger than the balance with a clear message', () => {
    expect(paymentExceedsBalance(1500, 1000)).toBe(true);
    expect(overpaymentMessage(1500, 1000)).toMatch(/more than the remaining balance/i);
    expect(paymentExceedsBalance(1000, 1000)).toBe(false);
  });
});

describe('revenue definition', () => {
  const invoices = [
    {
      id: 'partial',
      status: 'partial' as const,
      totalTTD: 10000,
      amountPaidTTD: 3000,
      issuedAt: 1,
      paymentHistory: [{ amountTTD: 3000, paidAt: Date.UTC(2026, 2, 10, 16), paymentMethod: 'cash' as const }],
    },
    {
      id: 'paid',
      status: 'paid' as const,
      totalTTD: 5000,
      amountPaidTTD: 5000,
      issuedAt: 1,
      paidAt: Date.UTC(2026, 2, 12, 16),
      paymentHistory: [{ amountTTD: 5000, paidAt: Date.UTC(2026, 2, 12, 16), paymentMethod: 'cash' as const }],
    },
  ];

  it('counts money actually received, including part payments', () => {
    expect(sumReceivedRevenue(invoices)).toBe(8000);
    expect(invoicedUnpaidTTD(invoices)).toBe(7000);
  });

  it('counts from the first of the month in Trinidad time, including on the 31st', () => {
    const now = Date.UTC(2026, 2, 31, 16, 0, 0); // 31 March 2026, noon in Trinidad
    const months = lastTrinidadMonths(6, now);
    expect(months.map((month) => `${month.year}-${String(month.month).padStart(2, '0')}`)).toEqual(['2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03']);

    const monthly = revenueByMonth(
      [
        {
          id: 'late-feb',
          status: 'paid',
          totalTTD: 100,
          amountPaidTTD: 100,
          issuedAt: 1,
          paymentHistory: [{ amountTTD: 100, paidAt: Date.UTC(2026, 2, 1, 3, 30), paymentMethod: 'cash' }], // 28 Feb 23:30 Trinidad
        },
        {
          id: 'march',
          status: 'partial',
          totalTTD: 200,
          amountPaidTTD: 50,
          issuedAt: 1,
          paymentHistory: [{ amountTTD: 50, paidAt: Date.UTC(2026, 2, 1, 4, 30), paymentMethod: 'cash' }], // 1 Mar 00:30 Trinidad
        },
      ],
      6,
      now,
    );

    expect(monthly.find((row) => row.month.includes('Feb'))?.revenueTTD).toBe(100);
    expect(monthly.find((row) => row.month.includes('Mar'))?.revenueTTD).toBe(50);
  });
});

describe('customer invoice link', () => {
  it('opens when createInvoiceFromJob has issued an invoice even if invoiceNumber was missing on the job', () => {
    expect(customerInvoiceIsAvailable({ status: 'invoiced' }, 1)).toBe(true);
    expect(customerInvoiceIsAvailable({ invoiceNumber: 'INV-2026-001' })).toBe(true);
    expect(customerInvoiceIsAvailable({ status: 'accepted' }, 0)).toBe(false);
  });
});
