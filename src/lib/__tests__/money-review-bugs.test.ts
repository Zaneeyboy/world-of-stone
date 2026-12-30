import { describe, expect, it } from 'vitest';
import { calculateJobTotals, calculateTotalsFromParts } from '@/lib/money';
import {
  customerInvoiceFigures,
  discountForJobSave,
  invoiceCanBeDeleted,
  jobCanBeMarkedPaid,
  jobPaidFromInvoices,
  jobUsesManualTotal,
  manualTotalForJobEdit,
  nothingLeftToInvoiceMessage,
  paymentWouldExceedJobTotal,
  quoteTotalRowLabels,
  remainingPaymentToMarkPaid,
  remainingToInvoice,
  resaveJobTotal,
} from '@/lib/jobBilling';

describe('review money bugs', () => {
  it('re-saves a manual-total job without adding VAT again', () => {
    const job = {
      totalAmountTTD: 11250,
      vatPercent: 12.5,
      subtotalBeforeDiscountTTD: 10000,
      discountAmountTTD: 0,
      usesManualTotal: true,
      lineItems: [{ lineTotal: 0 }],
    };

    expect(manualTotalForJobEdit(job)).toBe(10000);
    expect(resaveJobTotal(job)).toBe(11250);
    expect(resaveJobTotal({ ...job, totalAmountTTD: resaveJobTotal(job) })).toBe(11250);
  });

  it('loads the pre-VAT subtotal for older manual-total jobs with no subtotal field', () => {
    const older = {
      totalAmountTTD: 11250,
      vatPercent: 12.5,
      lineItems: [{ lineTotal: 0 }],
    };
    expect(manualTotalForJobEdit(older)).toBe(10000);
    expect(resaveJobTotal(older)).toBe(11250);
  });

  it('remembers a manual total even when line items have prices', () => {
    expect(
      jobUsesManualTotal({
        usesManualTotal: true,
        lineItems: [{ lineTotal: 5000 }],
      }),
    ).toBe(true);
    expect(
      jobUsesManualTotal({
        lineItems: [{ lineTotal: 0 }, { lineTotal: 0 }],
      }),
    ).toBe(true);
  });

  it('saving a job with no edits never changes its total', () => {
    const job = {
      totalAmountTTD: 10125,
      vatPercent: 12.5,
      subtotalBeforeDiscountTTD: 10000,
      discountAmountTTD: 1000,
      lineItems: [{ lineTotal: 9000, originalLineTotalTTD: 10000 }],
    };
    expect(resaveJobTotal(job)).toBe(calculateJobTotals(job).totalTTD);
    expect(resaveJobTotal(job)).toBe(10125);
  });

  it('records the remaining balance when an invoice is marked paid', () => {
    expect(
      remainingPaymentToMarkPaid({
        totalTTD: 11250,
        amountPaidTTD: 4000,
        balanceRemainingTTD: 7250,
      }),
    ).toBe(7250);
  });

  it('does not let a job become paid while money is still owed', () => {
    expect(
      jobCanBeMarkedPaid({
        totalAmountTTD: 11250,
        vatPercent: 12.5,
        amountPaidTTD: 4000,
        balanceRemainingTTD: 7250,
      }),
    ).toBe(false);
    expect(
      jobCanBeMarkedPaid({
        totalAmountTTD: 11250,
        vatPercent: 12.5,
        amountPaidTTD: 11250,
        balanceRemainingTTD: 0,
      }),
    ).toBe(true);
  });

  it('subtracts the unpaid balance of open invoices before creating another invoice', () => {
    const remaining = remainingToInvoice(11250, [
      {
        status: 'issued',
        totalTTD: 11250,
        amountPaidTTD: 0,
        balanceRemainingTTD: 11250,
        invoiceNumber: 'INV-2026-001',
      },
    ]);
    expect(remaining.remainingTTD).toBe(0);
    expect(remaining.openInvoiceNumbers).toEqual(['INV-2026-001']);
    expect(nothingLeftToInvoiceMessage(remaining.openInvoiceNumbers)).toMatch(/INV-2026-001/);
  });

  it('still invoices only the unpaid remainder after a part payment', () => {
    const remaining = remainingToInvoice(11250, [
      {
        status: 'partial',
        totalTTD: 11250,
        amountPaidTTD: 4000,
        balanceRemainingTTD: 7250,
        invoiceNumber: 'INV-2026-001',
      },
    ]);
    expect(remaining.remainingTTD).toBe(0);
  });

  it('invoices the rest of the job after the first invoice is fully paid', () => {
    const remaining = remainingToInvoice(11250, [
      {
        status: 'paid',
        totalTTD: 5625,
        amountPaidTTD: 5625,
        balanceRemainingTTD: 0,
        invoiceNumber: 'INV-2026-001',
      },
    ]);
    expect(remaining.remainingTTD).toBe(5625);
  });

  it('refuses a payment that would take the job above its total', () => {
    expect(paymentWouldExceedJobTotal(11250, 6000, 6000)).toBe(true);
    expect(paymentWouldExceedJobTotal(11250, 6000, 5250)).toBe(false);
  });

  it('shows Total, Paid and Balance Due from the figures saved on the invoice', () => {
    const figures = customerInvoiceFigures({
      subtotalTTD: 10000,
      discountAmount: 0,
      taxAmount: 1250,
      totalTTD: 11250,
      amountPaidTTD: 4000,
      balanceRemainingTTD: 7250,
    });
    expect(figures.totalTTD).toBe(11250);
    expect(figures.amountPaidTTD).toBe(4000);
    expect(figures.balanceDueTTD).toBe(7250);
    expect(figures.vatAmountTTD).toBe(1250);
  });

  it('recalculates job paid from invoices that are not cancelled', () => {
    expect(
      jobPaidFromInvoices([
        { status: 'partial', amountPaidTTD: 4000 },
        { status: 'cancelled', amountPaidTTD: 2000 },
        { status: 'paid', amountPaidTTD: 1000 },
      ]),
    ).toBe(5000);
  });

  it('does not allow deleting an invoice that has payments', () => {
    expect(
      invoiceCanBeDeleted({
        amountPaidTTD: 4000,
        paymentHistory: [{ amountTTD: 4000 }],
      }),
    ).toBe(false);
    expect(invoiceCanBeDeleted({ amountPaidTTD: 0, paymentHistory: [] })).toBe(true);
  });

  it('keeps the saved discount on an accepted job when line items are unchanged', () => {
    const kept = discountForJobSave({
      status: 'accepted',
      lineItemsChanged: false,
      savedDiscountAmountTTD: 1000,
      savedSubtotalBeforeDiscountTTD: 10000,
      liveDiscountAmountTTD: 0,
      liveSubtotalBeforeDiscountTTD: 10000,
    });
    expect(kept.discountAmountTTD).toBe(1000);
    expect(kept.subtotalBeforeDiscountTTD).toBe(10000);
    expect(kept.priceWouldChange).toBe(false);
  });

  it('warns before changing the price of an accepted job when line items change', () => {
    const changed = discountForJobSave({
      status: 'accepted',
      lineItemsChanged: true,
      savedDiscountAmountTTD: 1000,
      savedSubtotalBeforeDiscountTTD: 10000,
      liveDiscountAmountTTD: 0,
      liveSubtotalBeforeDiscountTTD: 12000,
    });
    expect(changed.discountAmountTTD).toBe(0);
    expect(changed.priceWouldChange).toBe(true);
  });

  it('names the second quote subtotal row Subtotal after discount', () => {
    expect(quoteTotalRowLabels({ discountAmountTTD: 1000, vatPercent: 12.5 })).toEqual(['Subtotal', 'Discount', 'Subtotal after discount', 'VAT']);
  });
});

describe('manual total VAT loop from the review', () => {
  it('does not turn 11,250 into 12,656.25 on the next save', () => {
    const firstSave = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: 10000, vatPercent: 12.5 });
    expect(firstSave.totalTTD).toBe(11250);
    const loaded = manualTotalForJobEdit({
      totalAmountTTD: firstSave.totalTTD,
      vatPercent: 12.5,
      subtotalBeforeDiscountTTD: firstSave.subtotalBeforeDiscountTTD,
      usesManualTotal: true,
      lineItems: [{ lineTotal: 0 }],
    });
    const secondSave = calculateTotalsFromParts({ subtotalBeforeDiscountTTD: loaded, vatPercent: 12.5 });
    expect(secondSave.totalTTD).toBe(11250);
  });
});
