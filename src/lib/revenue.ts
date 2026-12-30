/**
 * Revenue is money actually received, on the date it was received.
 * Invoiced-but-unpaid amounts are reported separately.
 */

import type { Invoice } from '@/types';
import { roundCents, TRINIDAD_TIME_ZONE } from './money';

export interface ReceivedPayment {
  invoiceId: string;
  amountTTD: number;
  paidAt: number;
}

export interface RevenueMonth {
  month: string;
  revenueTTD: number;
}

function trinidadDateParts(ms: number): { year: number; month: number; day: number } {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: TRINIDAD_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
  const [year, month, day] = formatted.split('-').map(Number);
  return { year, month, day };
}

export function trinidadMonthLabel(ms: number): string {
  return new Date(ms).toLocaleDateString('en-TT', {
    timeZone: TRINIDAD_TIME_ZONE,
    year: 'numeric',
    month: 'short',
  });
}

export function trinidadMonthStartMs(year: number, month: number): number {
  // Midnight in Trinidad is 04:00 UTC. month is 1-12.
  return Date.UTC(year, month - 1, 1, 4, 0, 0, 0);
}

export function shiftTrinidadMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function lastTrinidadMonths(months: number, now = Date.now()): Array<{ year: number; month: number; label: string; startMs: number }> {
  const current = trinidadDateParts(now);
  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const shifted = shiftTrinidadMonth(current.year, current.month, -i);
    const startMs = trinidadMonthStartMs(shifted.year, shifted.month);
    result.push({
      ...shifted,
      startMs,
      label: trinidadMonthLabel(startMs),
    });
  }
  return result;
}

export function paymentsReceived(invoice: Pick<Invoice, 'id' | 'status' | 'paymentHistory' | 'amountPaidTTD' | 'paidAt' | 'issuedAt' | 'totalTTD'>): ReceivedPayment[] {
  if (invoice.status === 'cancelled' || invoice.status === 'draft') return [];

  const history = invoice.paymentHistory ?? [];
  if (history.length > 0) {
    return history
      .filter((payment) => (payment.amountTTD || 0) > 0)
      .map((payment) => ({
        invoiceId: invoice.id,
        amountTTD: roundCents(payment.amountTTD),
        paidAt: payment.paidAt,
      }));
  }

  const paid = invoice.amountPaidTTD ?? (invoice.status === 'paid' ? invoice.totalTTD : 0);
  if (paid > 0) {
    return [
      {
        invoiceId: invoice.id,
        amountTTD: roundCents(paid),
        paidAt: invoice.paidAt ?? invoice.issuedAt,
      },
    ];
  }

  return [];
}

export function sumReceivedRevenue(invoices: Array<Pick<Invoice, 'id' | 'status' | 'paymentHistory' | 'amountPaidTTD' | 'paidAt' | 'issuedAt' | 'totalTTD'>>): number {
  return roundCents(invoices.reduce((sum, invoice) => sum + paymentsReceived(invoice).reduce((paid, payment) => paid + payment.amountTTD, 0), 0));
}

export function invoicedUnpaidTTD(
  invoices: Array<Pick<Invoice, 'status' | 'totalTTD' | 'amountPaidTTD' | 'balanceRemainingTTD' | 'paymentHistory' | 'id' | 'paidAt' | 'issuedAt'>>,
): number {
  return roundCents(
    invoices
      .filter((invoice) => invoice.status !== 'cancelled' && invoice.status !== 'draft')
      .reduce((sum, invoice) => {
        const paid = paymentsReceived(invoice).reduce((total, payment) => total + payment.amountTTD, 0);
        const remaining = invoice.balanceRemainingTTD ?? Math.max(0, (invoice.totalTTD || 0) - paid);
        return sum + Math.max(0, remaining);
      }, 0),
  );
}

export function revenueByMonth(
  invoices: Array<Pick<Invoice, 'id' | 'status' | 'paymentHistory' | 'amountPaidTTD' | 'paidAt' | 'issuedAt' | 'totalTTD'>>,
  months = 6,
  now = Date.now(),
): RevenueMonth[] {
  const buckets = lastTrinidadMonths(months, now);
  const totals = new Map(buckets.map((bucket) => [bucket.label, 0]));
  const windowStart = buckets[0]?.startMs ?? 0;

  for (const invoice of invoices) {
    for (const payment of paymentsReceived(invoice)) {
      if (payment.paidAt < windowStart) continue;
      const label = trinidadMonthLabel(payment.paidAt);
      if (!totals.has(label)) continue;
      totals.set(label, roundCents((totals.get(label) ?? 0) + payment.amountTTD));
    }
  }

  return buckets.map((bucket) => ({ month: bucket.label, revenueTTD: totals.get(bucket.label) ?? 0 }));
}
