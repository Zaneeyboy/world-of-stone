import { describe, expect, it } from 'vitest';
import { invoiceShareMessage, quoteShareMessage, whatsappChatLink, whatsappNumber } from './sharePdf';

describe('whatsappNumber', () => {
  it('adds the Trinidad code to local numbers', () => {
    expect(whatsappNumber('620-1234')).toBe('18686201234');
    expect(whatsappNumber('(868) 620 1234')).toBe('18686201234');
    expect(whatsappNumber('+1 868 620 1234')).toBe('18686201234');
  });
  it('leaves other full numbers alone', () => {
    expect(whatsappNumber('+44 7700 900123')).toBe('447700900123');
    expect(whatsappNumber('')).toBe('');
  });
});

describe('messages', () => {
  it('greets by first name and names the document', () => {
    expect(quoteShareMessage('Asha Ramdial', 'Q-2026-014', 'https://x.test/quote/1?token=t')).toBe('Hi Asha, here is your quote Q-2026-014 from World of Stone.\nYou can also view it here: https://x.test/quote/1?token=t');
    expect(invoiceShareMessage('', 'INV-2026-003')).toBe('Hi, here is your invoice INV-2026-003 from World of Stone.');
  });
  it('builds a WhatsApp link with the message', () => {
    expect(whatsappChatLink('6201234', 'Hi & bye')).toBe('https://wa.me/18686201234?text=Hi%20%26%20bye');
  });
});
