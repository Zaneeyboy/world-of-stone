import { describe, expect, it } from 'vitest';
import { areaFromLeadNotes, leadAfterQuote, leadToQuoteDraft } from './leadToQuote';
import type { Lead, Product } from '@/types';

const lead = (over: Partial<Lead> = {}): Lead => ({
  id: 'l1',
  clientName: 'Test Client',
  clientPhone: '868 000 0000',
  productIds: [],
  materialTypes: [],
  categories: [],
  source: 'quote-form',
  status: 'new',
  createdAt: 0,
  tags: [],
  ...over,
});

const product = (id: string, rate?: number) => ({ id, name: `Stone ${id}`, pricePerSqFt: rate }) as unknown as Product;

describe('areaFromLeadNotes', () => {
  it('reads the quick quote area line', () => {
    expect(areaFromLeadNotes('Stone: X\nArea: about 42.5 sq ft\nOther')).toBe(42.5);
  });
  it('returns null when there is no area', () => {
    expect(areaFromLeadNotes('Hello')).toBeNull();
    expect(areaFromLeadNotes(undefined)).toBeNull();
  });
});

describe('leadToQuoteDraft', () => {
  it('uses only product rates and leaves unpriced stones empty', () => {
    const draft = leadToQuoteDraft(lead({ productIds: ['a', 'b', 'missing'], notes: 'Area: about 30 sq ft' }), [product('a', 0), product('b', 250)]);
    expect(draft.lines).toEqual([
      { materialId: 'a', materialName: 'Stone a', sqft: 30, pricePerSqFt: null },
      { materialId: 'b', materialName: 'Stone b', sqft: null, pricePerSqFt: 250 },
    ]);
    expect(draft.title).toBe('Quote for Test Client');
  });
});

describe('leadAfterQuote', () => {
  it('marks open leads quoted and links the job once', () => {
    expect(leadAfterQuote({ status: 'contacted', linkedJobIds: ['j1'] }, 'j1', 5)).toEqual({ status: 'quoted', linkedJobIds: ['j1'], lastContactedAt: 5 });
  });
  it('keeps a won lead won', () => {
    expect(leadAfterQuote({ status: 'won' }, 'j2', 5).status).toBe('won');
  });
});
