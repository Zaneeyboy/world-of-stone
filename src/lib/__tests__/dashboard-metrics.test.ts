import { describe, expect, it, vi, beforeEach } from 'vitest';

const mockGetProducts = vi.fn();
const mockGetLeads = vi.fn();
const mockGetLeadConversionStats = vi.fn();
const mockGetInvoices = vi.fn();

vi.mock('@/lib/firestore', () => ({
  getProducts: (...args: unknown[]) => mockGetProducts(...args),
  getAllProductsAdmin: (...args: unknown[]) => mockGetProducts(...args),
  getLeads: (...args: unknown[]) => mockGetLeads(...args),
  getLeadConversionStats: (...args: unknown[]) => mockGetLeadConversionStats(...args),
  getInvoices: (...args: unknown[]) => mockGetInvoices(...args),
}));

describe('dashboard metrics and analytics helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NEXT_PUBLIC_TTD_USD_RATE', '6.5');
  });

  it('computes dashboard headline metrics', async () => {
    const now = Date.now();
    mockGetProducts.mockResolvedValue([
      { id: 'p1', name: 'Granite A', viewCount: 10, inquiryCount: 2 },
      { id: 'p2', name: 'Marble B', viewCount: 5, inquiryCount: 4 },
    ]);
    mockGetLeads.mockResolvedValue([
      { id: 'l1', createdAt: now - 2 * 24 * 60 * 60 * 1000, status: 'new' },
      { id: 'l2', createdAt: now - 20 * 24 * 60 * 60 * 1000, status: 'quoted' },
    ]);
    mockGetLeadConversionStats.mockResolvedValue({ conversionRate: 50 });
    mockGetInvoices.mockResolvedValue([
      { id: 'i1', status: 'issued', totalTTD: 5000, amountPaidTTD: 0, dueAt: now - 1000, issuedAt: now - 2000, paymentHistory: [] },
      { id: 'i2', status: 'paid', totalTTD: 7000, amountPaidTTD: 7000, dueAt: now + 1000, issuedAt: now - 2000, paidAt: now - 500, paymentHistory: [{ amountTTD: 7000, paidAt: now - 500, paymentMethod: 'cash' }] },
      { id: 'i3', status: 'partial', totalTTD: 4000, amountPaidTTD: 1500, dueAt: now + 1000, issuedAt: now - 2000, paymentHistory: [{ amountTTD: 1500, paidAt: now - 400, paymentMethod: 'cash' }] },
    ]);

    const { getDashboardMetrics } = await import('@/lib/dashboardMetrics');
    const metrics = await getDashboardMetrics();

    expect(metrics.revenue.total).toBe(8500);
    expect(metrics.revenue.currencyUSD).toBeCloseTo(1307.69, 2);
    expect(metrics.leads.total).toBe(2);
    expect(metrics.leads.newCount).toBe(1);
    expect(metrics.invoices.pendingCount).toBe(2);
    expect(metrics.invoices.invoicedUnpaidTTD).toBe(7500);
    expect(metrics.invoices.overdueValue).toBe(5000);
    expect(metrics.products.mostViewedName).toBe('Granite A');
    expect(metrics.products.highestInterestName).toBe('Marble B');
  });

  it('builds source attribution sorted by revenue', async () => {
    mockGetLeads.mockResolvedValue([
      { id: 'lead-1', source: 'quote-form', status: 'won', clientEmail: 'a@x.com' },
      { id: 'lead-2', source: 'product-page', status: 'new', clientEmail: 'b@x.com' },
    ]);
    mockGetInvoices.mockResolvedValue([
      { id: 'inv-1', status: 'paid', clientEmail: 'a@x.com', linkedJobId: 'n/a', totalTTD: 12000, amountPaidTTD: 12000, issuedAt: 1, paymentHistory: [{ amountTTD: 12000, paidAt: 2, paymentMethod: 'cash' }] },
      { id: 'inv-2', status: 'partial', clientEmail: 'none@x.com', linkedJobId: 'n/a', totalTTD: 5000, amountPaidTTD: 2000, issuedAt: 1, paymentHistory: [{ amountTTD: 2000, paidAt: 2, paymentMethod: 'cash' }] },
    ]);

    const { getSourceAttributionData } = await import('@/lib/dashboardMetrics');
    const data = await getSourceAttributionData();

    expect(data[0].source).toBe('quote-form');
    expect(data[0].revenue).toBe(12000);
    expect(data.find((d) => d.source === 'product-page')?.totalLeads).toBe(1);
  });

  it('works out trends from real figures', async () => {
    const { percentChange } = await import('@/lib/dashboardMetrics');
    const day = 86_400_000;
    const now = 100 * day;
    expect(percentChange([{ at: now - day, value: 150 }, { at: now - 40 * day, value: 100 }], 30, now)).toBe(50);
    expect(percentChange([{ at: now - day, value: 150 }], 30, now)).toBeNull();
  });
});
