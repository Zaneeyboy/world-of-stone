import { describe, expect, it } from 'vitest';
import { attachmentHeader } from '@/lib/contentDisposition';
import { cancelInvoiceWarning, invoiceForCustomer, jobPaidFromInvoices, manualInvoiceStatus } from '@/lib/jobBilling';
import { paymentsReceived, revenueByMonth } from '@/lib/revenue';
import { ttDateInput, ttDateInputToMs } from '@/lib/ttDates';
import type { Invoice, InvoiceStatus } from '@/types';

const invoice = (over: Partial<Invoice>): Invoice =>
  ({ id: 'a', invoiceNumber: 'INV-2027-001', status: 'issued', issuedAt: 1, totalTTD: 100, amountPaidTTD: 0, balanceRemainingTTD: 100, ...over }) as Invoice;

describe('dates picked in the admin', () => {
  it('a payment on the 1st counts in that month', () => {
    const paidAt = ttDateInputToMs('2027-01-01');
    const paid = invoice({ status: 'paid', paymentHistory: [{ amountTTD: 100, paidAt, paymentMethod: 'cash' }] });
    const months = revenueByMonth([paid], 2, Date.parse('2027-01-15T12:00:00Z'));
    expect(months.map((m) => m.revenueTTD)).toEqual([0, 100]);
  });

  it('uses the Trinidad day in the evening, and gives back the day that was picked', () => {
    expect(ttDateInput(Date.parse('2027-01-01T01:00:00Z'))).toBe('2026-12-31');
    expect(ttDateInput(ttDateInputToMs('2027-01-01'))).toBe('2027-01-01');
    expect(() => ttDateInputToMs('')).toThrow(/valid date/);
  });
});

describe('what a customer’s invoice link opens', () => {
  it('never a draft or a cancelled invoice', () => {
    expect(invoiceForCustomer([invoice({ status: 'draft' }), invoice({ status: 'cancelled' })])).toBeNull();
  });

  it('the invoice with money owed before a newer paid one', () => {
    const owed = invoice({ id: 'owed', issuedAt: 1 });
    const paid = invoice({ id: 'paid', issuedAt: 2, status: 'paid', amountPaidTTD: 100, balanceRemainingTTD: 0 });
    expect(invoiceForCustomer([paid, owed])?.id).toBe('owed');
    expect(invoiceForCustomer([paid])?.id).toBe('paid');
  });
});

describe('changing an invoice’s status by hand', () => {
  const change = (over: Partial<Invoice>, wanted: InvoiceStatus) => () => manualInvoiceStatus(invoice(over), wanted);
  it('refuses what would put the invoice and its job out of step', () => {
    expect(change({ status: 'cancelled' }, 'issued')).toThrow(/reopened/);
    expect(change({ status: 'paid', amountPaidTTD: 100, balanceRemainingTTD: 0 }, 'issued')).toThrow(/fully paid/);
    expect(change({}, 'partial')).toThrow(/Record the part payment/);
    expect(change({}, 'paid')).toThrow(/Record the payment/);
  });
  it('allows the ordinary steps and keeps part payments visible', () => {
    expect(change({ status: 'draft' }, 'issued')()).toBe('issued');
    expect(change({}, 'overdue')()).toBe('overdue');
    expect(change({ status: 'overdue', amountPaidTTD: 40, balanceRemainingTTD: 60 }, 'issued')()).toBe('partial');
  });
  it('warns when cancelling an invoice that has money on it', () => {
    expect(cancelInvoiceWarning(invoice({ amountPaidTTD: 40 }))).toMatch(/TTD 40\.00 received/);
    expect(cancelInvoiceWarning(invoice({}))).not.toMatch(/received/);
  });
});

describe('PDF names', () => {
  it.each(['D’Abreau', 'José Núñez', '陈 "Lee"\r\nX: 1'])('makes a header the server accepts for %s', (name) => {
    const header = attachmentHeader(`INV-2027-001-${name}.pdf`);
    expect(new Headers({ 'Content-Disposition': header }).get('Content-Disposition')).toBe(header);
  });
  it('keeps the real name', () => {
    expect(attachmentHeader('D’Abreau.pdf')).toBe(`attachment; filename="D'Abreau.pdf"; filename*=UTF-8''D%E2%80%99Abreau.pdf`);
  });
});

describe('draft invoices stay out of revenue', () => {
  it('does not count a draft payment as money received', () => {
    expect(paymentsReceived(invoice({ status: 'draft', amountPaidTTD: 50, paymentHistory: [{ amountTTD: 50, paidAt: 1, paymentMethod: 'cash' }] }))).toEqual([]);
    expect(jobPaidFromInvoices([{ status: 'draft', amountPaidTTD: 50 }, { status: 'partial', amountPaidTTD: 40 }])).toBe(40);
  });
});
