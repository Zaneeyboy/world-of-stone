import type { Job } from '@/types';

export type QuotePaymentTerm = NonNullable<Job['paymentTerms']>;

export const DEFAULT_QUOTE_PAYMENT_TERM: QuotePaymentTerm = 'fifty_down_completion';

export const QUOTE_PAYMENT_TERMS_LABELS: Record<QuotePaymentTerm, string> = {
  fifty_down_completion: '50% down, 50% on completion',
  on_completion: 'Payment on completion',
};

export function getQuotePaymentTermLabel(term?: Job['paymentTerms']): string {
  return QUOTE_PAYMENT_TERMS_LABELS[term ?? DEFAULT_QUOTE_PAYMENT_TERM];
}
