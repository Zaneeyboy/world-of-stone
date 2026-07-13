import { describe, expect, it } from 'vitest';
import { DEFAULT_QUOTE_PAYMENT_TERM, QUOTE_PAYMENT_TERMS_LABELS, getQuotePaymentTermLabel } from '@/lib/quoteTerms';

describe('quote payment terms', () => {
  it('uses 50/50 term as the default', () => {
    expect(DEFAULT_QUOTE_PAYMENT_TERM).toBe('fifty_down_completion');
  });

  it('maps each supported term to the correct customer-facing label', () => {
    expect(QUOTE_PAYMENT_TERMS_LABELS.fifty_down_completion).toBe('50% down, 50% on completion');
    expect(QUOTE_PAYMENT_TERMS_LABELS.on_completion).toBe('Payment on completion');
  });

  it('returns the configured label for explicit terms', () => {
    expect(getQuotePaymentTermLabel('fifty_down_completion')).toBe('50% down, 50% on completion');
    expect(getQuotePaymentTermLabel('on_completion')).toBe('Payment on completion');
  });

  it('falls back to the default term when none is set', () => {
    expect(getQuotePaymentTermLabel(undefined)).toBe('50% down, 50% on completion');
  });
});
