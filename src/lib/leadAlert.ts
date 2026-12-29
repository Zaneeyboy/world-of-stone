/**
 * Emails World of Stone about new leads through Resend (https://resend.com).
 *
 * Settings come only from environment variables, so no address is written in the code:
 *   RESEND_API_KEY   the API key from the Resend dashboard
 *   LEAD_ALERT_FROM  the sender, on a domain verified in Resend, e.g. "World of Stone <leads@yourdomain>"
 *   LEAD_ALERT_TO    who gets the alerts; several addresses can be separated by commas
 * When any of them is missing, alerts are simply switched off.
 *
 * Sending never throws: a lead is always saved first, and a failed email must not lose it.
 */

export interface LeadAlertConfig {
  apiKey: string;
  from: string;
  to: string[];
}

export interface AlertLead {
  id?: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  source: string;
  notes?: string;
  tags?: string[];
  createdAt?: number;
}

export interface EmailMessage {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

const EMAIL_RE = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;
const TT_OFFSET_MS = -4 * 60 * 60 * 1000;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Reads the settings, or gives null when alerts aren't set up yet. */
export function leadAlertConfig(env: Record<string, string | undefined> = process.env): LeadAlertConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.LEAD_ALERT_FROM?.trim();
  const to = (env.LEAD_ALERT_TO ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => EMAIL_RE.test(s));
  if (!apiKey || !from || !to.length) return null;
  return { apiKey, from, to };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Keeps header-like text on one line. */
function oneLine(s: string, max = 120): string {
  return s.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

/** What kind of request this was, in plain words. */
export function leadKind(lead: Pick<AlertLead, 'source' | 'tags' | 'notes'>): string {
  if (lead.source === 'quote-form') return lead.tags?.includes('free-measure') ? 'Free measure request' : 'Quote request';
  if (lead.source === 'contact-form') {
    const subject = /^Subject: (.*)$/m.exec(lead.notes ?? '')?.[1]?.trim();
    return subject && subject !== 'General Inquiry' ? `Message: ${oneLine(subject, 60)}` : 'Contact form message';
  }
  return 'New lead';
}

function phoneDigitsTT(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  // Trinidad numbers are often typed as 7 digits, or as 868 plus 7 digits. WhatsApp needs the country code.
  if (digits.length === 7) return `1868${digits}`;
  if (digits.length === 10 && digits.startsWith('868')) return `1${digits}`;
  return digits;
}

/** Time of day in Trinidad, like "3:05 PM". */
export function ttTime(ms: number): string {
  const d = new Date(ms + TT_OFFSET_MS);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Day in Trinidad, like "Sunday 27 December 2026". */
export function ttDay(ms: number): string {
  const d = new Date(ms + TT_OFFSET_MS);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function contactLinks(lead: AlertLead) {
  const digits = phoneDigitsTT(lead.clientPhone);
  return {
    whatsapp: digits ? `https://wa.me/${digits}` : '',
    call: digits ? `tel:+${digits}` : '',
  };
}

/** The email sent the moment a lead comes in. */
export function buildLeadEmail(lead: AlertLead, adminUrl: string): EmailMessage {
  const kind = leadKind(lead);
  const name = oneLine(lead.clientName, 80) || 'Someone';
  const { whatsapp, call } = contactLinks(lead);
  const email = lead.clientEmail && EMAIL_RE.test(lead.clientEmail) ? lead.clientEmail : '';
  const notes = (lead.notes ?? '').trim();

  const text = [
    `${kind} from ${name}`,
    '',
    `Phone: ${lead.clientPhone}`,
    email ? `Email: ${email}` : null,
    whatsapp ? `WhatsApp: ${whatsapp}` : null,
    '',
    notes || null,
    '',
    `Open in Leads: ${adminUrl}`,
  ]
    .filter((l) => l !== null)
    .join('\n');

  const button = (href: string, label: string, bg: string) =>
    `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:8px;background:${bg};color:#fff;text-decoration:none;font-weight:600">${label}</a>`;

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#1c1a17">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #e7e1d6">
<p style="margin:0;color:#a8893e;font-size:12px;letter-spacing:2px;text-transform:uppercase">World of Stone</p>
<h1 style="margin:8px 0 16px;font-size:22px">${escapeHtml(kind)} from ${escapeHtml(name)}</h1>
<p style="margin:0 0 4px"><strong>Phone:</strong> ${escapeHtml(lead.clientPhone)}</p>
${email ? `<p style="margin:0 0 4px"><strong>Email:</strong> ${escapeHtml(email)}</p>` : ''}
${notes ? `<div style="margin:16px 0;padding:12px 14px;background:#f6f3ee;border-radius:8px;white-space:pre-wrap">${escapeHtml(notes)}</div>` : ''}
<div style="margin-top:16px">${whatsapp ? button(whatsapp, 'WhatsApp them', '#25D366') : ''}${call ? button(call, 'Call', '#1c1a17') : ''}${button(adminUrl, 'Open in Leads', '#a8893e')}</div>
</div></body></html>`;

  return { subject: `${kind}: ${name}`, text, html, ...(email ? { replyTo: email } : {}) };
}

/** The end-of-day summary of the day's leads. */
export function buildDigestEmail(leads: AlertLead[], dayMs: number, adminUrl: string): EmailMessage {
  const day = ttDay(dayMs);
  const count = leads.length;
  const subject = `${count} new lead${count === 1 ? '' : 's'} today (${day})`;
  const sorted = [...leads].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));

  const text = [
    `${count} new lead${count === 1 ? '' : 's'} came in on ${day}.`,
    '',
    ...sorted.map((l) => `- ${l.createdAt ? `${ttTime(l.createdAt)}, ` : ''}${oneLine(l.clientName, 80)}, ${l.clientPhone}: ${leadKind(l)}`),
    '',
    `Open Leads: ${adminUrl}`,
  ].join('\n');

  const rows = sorted
    .map((l) => {
      const { whatsapp } = contactLinks(l);
      return `<tr><td style="padding:8px 8px 8px 0;color:#6b645a;white-space:nowrap;vertical-align:top">${l.createdAt ? escapeHtml(ttTime(l.createdAt)) : ''}</td><td style="padding:8px 0;vertical-align:top"><strong>${escapeHtml(oneLine(l.clientName, 80))}</strong> · ${whatsapp ? `<a href="${escapeHtml(whatsapp)}" style="color:#1a7f4b">${escapeHtml(l.clientPhone)}</a>` : escapeHtml(l.clientPhone)}<br><span style="color:#6b645a">${escapeHtml(leadKind(l))}</span></td></tr>`;
    })
    .join('');

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#1c1a17">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #e7e1d6">
<p style="margin:0;color:#a8893e;font-size:12px;letter-spacing:2px;text-transform:uppercase">World of Stone · end of day</p>
<h1 style="margin:8px 0 16px;font-size:22px">${escapeHtml(`${count} new lead${count === 1 ? '' : 's'} today`)}</h1>
<p style="margin:0 0 12px;color:#6b645a">${escapeHtml(day)}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table>
<p style="margin-top:20px"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#a8893e;color:#fff;text-decoration:none;font-weight:600">Open Leads</a></p>
</div></body></html>`;

  return { subject, text, html };
}

/** Sends one email through Resend. Gives true when Resend accepted it. Never throws. */
export async function sendEmail(
  config: LeadAlertConfig,
  message: EmailMessage,
  options: { idempotencyKey?: string; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<boolean> {
  const { idempotencyKey, fetchImpl = fetch, timeoutMs = 8000 } = options;
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey.slice(0, 256) } : {}),
      },
      body: JSON.stringify({
        from: config.from,
        to: config.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) console.error('[lead-alert] Resend refused the email', res.status, (await res.text().catch(() => '')).slice(0, 300));
    return res.ok;
  } catch (error) {
    console.error('[lead-alert] could not reach Resend', error instanceof Error ? error.message : error);
    return false;
  }
}
