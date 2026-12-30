import { describe, expect, it, vi } from 'vitest';
import { buildDigestEmail, buildLeadEmail, leadAlertConfig, leadKind, sendEmail, ttTime, type AlertLead } from './leadAlert';

const ADMIN = 'https://example.test/admin/leads';
const config = { apiKey: 're_test', from: 'World of Stone <leads@example.test>', to: ['owner@example.test'] };

const quote: AlertLead = {
  id: 'abc',
  clientName: 'Asha Ramdial',
  clientPhone: '620 1234',
  clientEmail: 'asha@example.test',
  source: 'quote-form',
  notes: 'Asked for a free measure visit.\nStone: Calacatta',
  tags: ['free-measure'],
  createdAt: Date.UTC(2026, 11, 27, 19, 5),
};

describe('leadAlertConfig', () => {
  it('is off until all three settings are there', () => {
    expect(leadAlertConfig({})).toBeNull();
    expect(leadAlertConfig({ RESEND_API_KEY: 'k', LEAD_ALERT_FROM: 'a@b.co' })).toBeNull();
    expect(leadAlertConfig({ RESEND_API_KEY: 'k', LEAD_ALERT_FROM: 'a@b.co', LEAD_ALERT_TO: 'not an email' })).toBeNull();
  });
  it('reads several recipients separated by commas', () => {
    expect(leadAlertConfig({ RESEND_API_KEY: ' k ', LEAD_ALERT_FROM: 'WoS <a@b.co>', LEAD_ALERT_TO: 'x@y.co, z@y.co' })).toEqual({ apiKey: 'k', from: 'WoS <a@b.co>', to: ['x@y.co', 'z@y.co'] });
  });
});

describe('leadKind', () => {
  it('names each kind of request', () => {
    expect(leadKind(quote)).toBe('Free measure request');
    expect(leadKind({ source: 'quote-form', tags: ['ballpark'] })).toBe('Quote request');
    expect(leadKind({ source: 'contact-form', notes: 'Subject: General Inquiry\n\nHi' })).toBe('Contact form message');
    expect(leadKind({ source: 'contact-form', notes: 'Subject: Help with my order\n\nHi' })).toBe('Message: Help with my order');
  });
});

describe('buildLeadEmail', () => {
  it('gives the name, phone, notes and quick links, and replies go to the customer', () => {
    const m = buildLeadEmail(quote, ADMIN);
    expect(m.subject).toBe('Free measure request: Asha Ramdial');
    expect(m.text).toContain('Phone: 620 1234');
    expect(m.text).toContain('https://wa.me/18686201234');
    expect(m.html).toContain('tel:+18686201234');
    expect(m.html).toContain(ADMIN);
    expect(m.replyTo).toBe('asha@example.test');
  });
  it('adds the country code to a 10-digit Trinidad number', () => {
    const m = buildLeadEmail({ ...quote, clientPhone: '(868) 620 1234' }, ADMIN);
    expect(m.text).toContain('https://wa.me/18686201234');
  });
  it('escapes anything a visitor typed', () => {
    const m = buildLeadEmail({ ...quote, clientName: '<script>x</script>', notes: '<img src=x onerror=alert(1)>' }, ADMIN);
    expect(m.html).not.toContain('<script>');
    expect(m.html).not.toContain('<img');
    expect(m.html).toContain('&lt;script&gt;');
  });
  it('keeps the subject on one line', () => {
    expect(buildLeadEmail({ ...quote, clientName: 'A\r\nBcc: x@y.co' }, ADMIN).subject).not.toMatch(/[\r\n]/);
  });
  it('leaves out reply-to when there is no valid email', () => {
    expect(buildLeadEmail({ ...quote, clientEmail: undefined }, ADMIN).replyTo).toBeUndefined();
  });
});

describe('buildDigestEmail', () => {
  it('lists the day\'s leads oldest first with Trinidad times', () => {
    const later = { ...quote, id: 'b', clientName: 'Ben', createdAt: Date.UTC(2026, 11, 27, 21, 0) };
    const m = buildDigestEmail([later, quote], Date.UTC(2026, 11, 27, 22, 0), ADMIN);
    expect(m.subject).toBe('2 new leads today (Sunday 27 December 2026)');
    expect(m.text.indexOf('Asha')).toBeLessThan(m.text.indexOf('Ben'));
    expect(m.text).toContain('3:05 PM');
  });
  it('says "lead" for one', () => {
    expect(buildDigestEmail([quote], Date.UTC(2026, 11, 27, 22, 0), ADMIN).subject).toMatch(/^1 new lead today/);
  });
});

describe('ttTime', () => {
  it('shows Trinidad time', () => {
    expect(ttTime(Date.UTC(2026, 0, 1, 4, 30))).toBe('12:30 AM');
    expect(ttTime(Date.UTC(2026, 0, 1, 16, 0))).toBe('12:00 PM');
  });
});

describe('sendEmail', () => {
  it('posts to Resend with the key, recipients and idempotency key', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"id":"1"}', { status: 200 }));
    const ok = await sendEmail(config, buildLeadEmail(quote, ADMIN), { idempotencyKey: 'lead-abc', fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(ok).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer re_test');
    expect(headers['Idempotency-Key']).toBe('lead-abc');
    const body = JSON.parse(String(init.body));
    expect(body.to).toEqual(['owner@example.test']);
    expect(body.reply_to).toBe('asha@example.test');
  });
  it('never throws when Resend is down or refuses', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const down = vi.fn(async () => {
      throw new Error('network');
    });
    const refused = vi.fn(async () => new Response('bad', { status: 422 }));
    await expect(sendEmail(config, buildLeadEmail(quote, ADMIN), { fetchImpl: down as unknown as typeof fetch })).resolves.toBe(false);
    await expect(sendEmail(config, buildLeadEmail(quote, ADMIN), { fetchImpl: refused as unknown as typeof fetch })).resolves.toBe(false);
    err.mockRestore();
  });
});
