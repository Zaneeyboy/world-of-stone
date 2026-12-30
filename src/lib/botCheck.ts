import 'server-only';
import { checkBotId } from 'botid/server';

/**
 * True when Vercel BotID says this request came from a bot.
 *
 * - Off the Vercel platform (local `next start`, tests) there is no BotID service, so it lets the request through.
 * - If BotID itself fails, it also lets the request through and logs it, so a fault on
 *   Vercel's side never loses a real customer's enquiry. The spam traps still apply.
 */
export async function isLikelyBot(route: string): Promise<boolean> {
  if (process.env.VERCEL !== '1') return false;
  try {
    const { isBot } = await checkBotId();
    if (isBot) console.warn(`[botid] blocked a bot on ${route}`);
    return isBot;
  } catch (err) {
    console.error(`[botid] check failed on ${route}, letting it through`, err);
    return false;
  }
}

export const BOT_BLOCKED_MESSAGE = 'We couldn’t send that from this browser. Please message us on WhatsApp instead.';
