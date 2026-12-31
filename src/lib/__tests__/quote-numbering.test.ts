import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRunTransaction = vi.fn();
const mockDoc = vi.fn();

vi.mock('@/lib/server/firestoreCompat', () => ({
  db: { __mock: true },
  collection: vi.fn(),
  doc: (...args: unknown[]) => mockDoc(...args),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  increment: vi.fn(),
  serverTimestamp: vi.fn(),
  Timestamp: class {},
  runTransaction: (...args: unknown[]) => mockRunTransaction(...args),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/siteRefresh', () => ({ refreshSite: async () => {} }));
vi.mock('@/lib/server/imageCleanupServer', () => ({
  cleanupBlogPostImages: async () => {},
  cleanupOrphanedImages: async () => {},
  cleanupProductImages: async () => {},
}));

describe('quote and invoice numbering', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it('generates 6-digit job numbers from zero', async () => {
    mockDoc.mockReturnValue({ id: 'counter-ref' });
    mockRunTransaction.mockImplementation(async (_db, cb) => {
      const tx = {
        get: vi.fn().mockResolvedValue({ data: () => ({ seq: -1 }) }),
        set: vi.fn(),
      };
      return cb(tx);
    });

    const { getNextJobNumber } = await import('@/lib/server/adminData');
    await expect(getNextJobNumber()).resolves.toBe('000000');
  });

  it('pads incremented job numbers to 6 digits', async () => {
    mockDoc.mockReturnValue({ id: 'counter-ref' });
    mockRunTransaction.mockImplementation(async (_db, cb) => {
      const tx = {
        get: vi.fn().mockResolvedValue({ data: () => ({ seq: 41 }) }),
        set: vi.fn(),
      };
      return cb(tx);
    });

    const { getNextJobNumber } = await import('@/lib/server/adminData');
    await expect(getNextJobNumber()).resolves.toBe('000042');
  });

  it('formats invoice number with year and 3-digit sequence', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-13T12:00:00Z'));

    mockDoc.mockReturnValue({ id: 'counter-ref' });
    mockRunTransaction.mockImplementation(async (_db, cb) => {
      const tx = {
        get: vi.fn().mockResolvedValue({ data: () => ({ seq: 8, year: 2026 }) }),
        set: vi.fn(),
      };
      return cb(tx);
    });

    const { getNextInvoiceNumber } = await import('@/lib/server/adminData');
    await expect(getNextInvoiceNumber()).resolves.toBe('INV-2026-009');

    vi.useRealTimers();
  });

  it('resets invoice sequence when year changes', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));

    mockDoc.mockReturnValue({ id: 'counter-ref' });
    mockRunTransaction.mockImplementation(async (_db, cb) => {
      const tx = {
        get: vi.fn().mockResolvedValue({ data: () => ({ seq: 250, year: 2025 }) }),
        set: vi.fn(),
      };
      return cb(tx);
    });

    const { getNextInvoiceNumber } = await import('@/lib/server/adminData');
    await expect(getNextInvoiceNumber()).resolves.toBe('INV-2026-001');

    vi.useRealTimers();
  });
});
