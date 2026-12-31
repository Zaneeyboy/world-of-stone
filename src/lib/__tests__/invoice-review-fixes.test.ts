import { beforeEach, describe, expect, it, vi } from 'vitest';
import { attachmentHeader } from '@/lib/contentDisposition';
import { cancelInvoiceWarning, invoiceForCustomer, jobPaidFromInvoices, manualInvoiceStatus } from '@/lib/jobBilling';
import { paymentsReceived, revenueByMonth } from '@/lib/revenue';
import { localDateTimeInput, ttDateInput, ttDateInputToMs } from '@/lib/ttDates';
import type { Invoice, InvoiceStatus } from '@/types';

// A small stand-in for the server database, so the real save functions run.
const GONE = Symbol('deleteField');
const { store } = vi.hoisted(() => ({ store: new Map<string, Record<string, unknown>>() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/siteRefresh', () => ({ refreshSite: async () => {} }));
vi.mock('@/lib/server/imageCleanupServer', () => ({
  cleanupBlogPostImages: async () => {},
  cleanupOrphanedImages: async () => {},
  cleanupProductImages: async () => {},
}));
vi.mock('@/lib/server/firestoreCompat', () => {
  type Ref = { path: string; id: string };
  let auto = 0;
  const ref = (path: string): Ref => ({ path, id: path.split('/').pop()! });
  const snap = (r: Ref) => ({ id: r.id, exists: () => store.has(r.path), data: () => store.get(r.path) });
  const write = (r: Ref, data: Record<string, unknown>, keep: boolean) => {
    const next: Record<string, unknown> = { ...(keep ? store.get(r.path) : {}) };
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) throw new Error(`Unsupported field value: undefined (${key})`);
      if (value === GONE) delete next[key];
      else if (value && typeof value === 'object' && 'union' in value) next[key] = [...((next[key] as unknown[]) ?? []), (value as { union: unknown }).union];
      else next[key] = value;
    }
    store.set(r.path, next);
  };
  type Query = { name: string; filters: Array<[string, unknown]> };
  return {
    db: {},
    Timestamp: class {},
    limit: () => null,
    increment: (n: number) => n,
    addDoc: async () => ({ id: `auto${++auto}` }),
    setDoc: async () => {},
    collection: (_db: unknown, name: string) => ({ name, filters: [] }),
    doc: (a: Query, ...rest: string[]) => ref(rest.length ? rest.join('/') : `${a.name}/auto${++auto}`),
    where: (field: string, _op: string, value: unknown) => [field, value],
    orderBy: () => null,
    query: (q: Query, ...filters: Array<[string, unknown] | null>) => ({ name: q.name, filters: filters.filter(Boolean) }),
    getDocs: async (q: Query) => ({
      docs: [...store.keys()].filter((k) => k.startsWith(`${q.name}/`) && q.filters.every(([f, v]) => store.get(k)![f] === v)).map((k) => snap(ref(k))),
    }),
    getDoc: async (r: Ref) => snap(r),
    deleteDoc: async (r: Ref) => void store.delete(r.path),
    updateDoc: async (r: Ref, d: Record<string, unknown>) => write(r, d, true),
    serverTimestamp: () => 0,
    arrayUnion: (union: unknown) => ({ union }),
    deleteField: () => GONE,
    runTransaction: async (_db: unknown, fn: (tx: unknown) => unknown) => {
      const writes: Array<() => void> = [];
      const result = await fn({
        get: async (r: Ref) => {
          if (writes.length) throw new Error('Firestore needs all reads before writes');
          return snap(r);
        },
        set: (r: Ref, d: Record<string, unknown>) => writes.push(() => write(r, d, false)),
        update: (r: Ref, d: Record<string, unknown>) => writes.push(() => write(r, d, true)),
        delete: (r: Ref) => writes.push(() => store.delete(r.path)),
      });
      writes.forEach((w) => w());
      return result;
    },
  };
});

const invoice = (over: Partial<Invoice>): Invoice => ({ id: 'a', invoiceNumber: 'INV-2027-001', status: 'issued', issuedAt: 1, totalTTD: 100, amountPaidTTD: 0, balanceRemainingTTD: 100, ...over }) as Invoice;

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

  it('editing a scheduled blog post does not move its time', () => {
    const at = Date.parse('2027-01-05T13:00:00Z');
    expect(new Date(localDateTimeInput(at)).getTime()).toBe(at);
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

describe('invoices and their job stay in step', () => {
  const day = ttDateInputToMs('2027-01-04');
  const make = async (paymentNowAmountTTD = 0, status: InvoiceStatus = 'issued') => {
    const { createInvoiceFromJob } = await import('@/lib/server/adminData');
    return createInvoiceFromJob({ linkedJobId: 'job', status, issuedAt: day, dueAt: day, paymentNowAmountTTD } as Parameters<typeof createInvoiceFromJob>[0]);
  };
  const job = () => store.get('jobs/job')!;

  beforeEach(() => {
    store.clear();
    store.set('jobs/job', { jobNumber: '000001', status: 'completed', clientName: 'Asha', lineItems: [{ id: '1', description: 'Top', lineTotal: 1000.1 }], subtotalBeforeDiscountTTD: 1000.1, vatPercent: 12.5, totalAmountTTD: 1125.11 });
  });

  it('keeps cents exact on a part payment', async () => {
    const id = await make(0.3);
    expect(store.get(`invoices/${id}`)).toMatchObject({ status: 'partial', amountPaidTTD: 0.3, balanceRemainingTTD: 1124.81 });
  });

  it('deleting the only invoice clears its number from the job', async () => {
    const { deleteInvoice } = await import('@/lib/server/adminData');
    const id = await make();
    expect(job()).toMatchObject({ status: 'invoiced' });
    expect(job().invoiceNumber).toMatch(/^INV-/);
    await deleteInvoice(id);
    expect(job().status).toBe('completed');
    expect(job()).not.toHaveProperty('invoiceNumber');
    expect(job()).not.toHaveProperty('paymentDueDate');
  });

  it('a cancelled invoice frees the job to be invoiced again and stays cancelled', async () => {
    const { cancelInvoice, saveInvoiceDetails } = await import('@/lib/server/adminData');
    const id = await make();
    await cancelInvoice(id);
    expect(job().status).toBe('completed');
    await expect(saveInvoiceDetails(id, { status: 'issued' })).rejects.toThrow(/reopened/);
    const second = await make();
    expect(store.get(`invoices/${second}`)).toMatchObject({ totalTTD: 1125.11, status: 'issued' });
  });

  it('a job with an invoice can’t be deleted', async () => {
    const { deleteJob } = await import('@/lib/server/adminData');
    await make(100);
    await expect(deleteJob('job')).rejects.toThrow(/has invoices/);
    expect(store.has('jobs/job')).toBe(true);
  });

  it('details can be emptied', async () => {
    const { saveInvoiceDetails } = await import('@/lib/server/adminData');
    const id = await make();
    await saveInvoiceDetails(id, { notes: 'Call first' });
    await saveInvoiceDetails(id, { notes: '' });
    expect(store.get(`invoices/${id}`)!.notes).toBe('');
  });
});

describe('draft invoices stay out of revenue', () => {
  it('does not count a draft payment as money received', () => {
    expect(paymentsReceived(invoice({ status: 'draft', amountPaidTTD: 50, paymentHistory: [{ amountTTD: 50, paidAt: 1, paymentMethod: 'cash' }] }))).toEqual([]);
    expect(jobPaidFromInvoices([{ status: 'draft', amountPaidTTD: 50 }, { status: 'partial', amountPaidTTD: 40 }])).toBe(40);
  });
});
