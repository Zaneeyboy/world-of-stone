import 'server-only';
import { absoluteUrl } from '@/lib/seo/config';
import { buildLeadEmail, leadAlertConfig, sendEmail, type AlertLead } from '@/lib/leadAlert';

/** Emails the team about one new lead, if alerts are set up. Never throws. */
export async function sendNewLeadAlert(lead: AlertLead): Promise<void> {
  const config = leadAlertConfig();
  if (!config) return;
  await sendEmail(config, buildLeadEmail(lead, absoluteUrl('/admin/leads')), lead.id ? { idempotencyKey: `lead-${lead.id}` } : {});
}
