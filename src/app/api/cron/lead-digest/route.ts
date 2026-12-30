import { NextRequest, NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';
import { isAuthorizedCronRequest } from '@/lib/cronAuth';
import { digestWindowStartTT } from '@/lib/followUps';
import { buildDigestEmail, leadAlertConfig, sendEmail, type AlertLead } from '@/lib/leadAlert';
import { absoluteUrl } from '@/lib/seo/config';
import { logServerEvent } from '@/lib/serverObservability';

export const runtime = 'nodejs';

/**
 * Summary of the leads that came in since the last 6 PM digest (Trinidad time).
 * Run by Vercel at 22:00 UTC, which is 6 PM in Trinidad (see vercel.json).
 * Sends nothing when that window has no new leads, so the inbox stays quiet.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) return NextResponse.json({ ok: false, error: 'Unauthorized cron request' }, { status: 401 });

  const config = leadAlertConfig();
  if (!config) return NextResponse.json({ ok: true, sent: false, reason: 'Lead alerts are not set up' });

  try {
    const now = Date.now();
    const since = digestWindowStartTT(now);
    const snap = await adminDb.collection('leads').where('createdAt', '>=', Timestamp.fromMillis(since)).get();
    const leads: AlertLead[] = snap.docs.map((d) => {
      const data = d.data();
      const created = data.createdAt;
      return {
        id: d.id,
        clientName: String(data.clientName ?? ''),
        clientPhone: String(data.clientPhone ?? ''),
        clientEmail: typeof data.clientEmail === 'string' ? data.clientEmail : undefined,
        source: String(data.source ?? ''),
        notes: typeof data.notes === 'string' ? data.notes : '',
        tags: Array.isArray(data.tags) ? data.tags.filter((t: unknown): t is string => typeof t === 'string') : [],
        createdAt: created instanceof Timestamp ? created.toMillis() : typeof created === 'number' ? created : undefined,
      };
    });

    if (!leads.length) return NextResponse.json({ ok: true, sent: false, count: 0 });

    const sent = await sendEmail(config, buildDigestEmail(leads, now, absoluteUrl('/admin/leads')), { idempotencyKey: `lead-digest-${since}` });
    logServerEvent({ event: 'cron.lead-digest', level: sent ? 'info' : 'error', details: { count: leads.length, sent } });
    return NextResponse.json({ ok: sent, sent, count: leads.length }, { status: sent ? 200 : 502 });
  } catch (error) {
    logServerEvent({ event: 'cron.lead-digest.error', level: 'error', details: { error: error instanceof Error ? error.message : 'Unknown error' } });
    return NextResponse.json({ ok: false, error: 'Lead digest failed' }, { status: 500 });
  }
}
