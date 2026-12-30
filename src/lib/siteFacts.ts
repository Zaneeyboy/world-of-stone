/**
 * Facts about the business that appear on more than one page.
 *
 * PLACEHOLDER for Zane: years in business. The home page said "over 15 years"
 * and the About page said "20+ years, since 2004". Put the right figure here
 * (for example '20+'). While it is empty, the pages leave the years out
 * rather than show a number that might be wrong.
 */
export const YEARS_IN_BUSINESS: string = '';

/**
 * The date the privacy page wording was approved, like '2027-01-05'.
 * Leave it empty until Zane or his dad have read /privacy and are happy with it:
 * until then the page tells search engines not to list it and shows no date.
 */
export const PRIVACY_APPROVED_ON: string = '2026-12-30'; // Approved by Zane on Dec 30 2026, with the Resend line added.

/** The workshop and showroom, where every visitor is meant to end up. */
export const SHOWROOM_STREET = '106 Bejucal Road';
export const SHOWROOM_LOCALITY = 'Cunupia';
export const SHOWROOM_ADDRESS = `${SHOWROOM_STREET}, ${SHOWROOM_LOCALITY}, Trinidad`;
export const SHOWROOM_MAPS_URL = process.env.NEXT_PUBLIC_MAPS_URL ?? 'https://maps.app.goo.gl/8q9uzZbqeAodc49x9';

/**
 * Opening hours, used on every page and in the Google data.
 * Confirmed by Zane on Dec 27 2026: Monday to Saturday, 9am to 4pm.
 * Change these lines and every page follows.
 */
export const SHOWROOM_HOURS: Array<{ days: string; hours: string; schema: string }> = [{ days: 'Monday to Saturday', hours: '9am to 4pm', schema: 'Mo-Sa 09:00-16:00' }];
export const SHOWROOM_HOURS_SHORT = 'Mon–Sat 9am–4pm';

/**
 * PLACEHOLDER for Zane's dad: proof that the workmanship is among the best in the
 * country. Add only things that are true and that he's happy to put in public, for example:
 *   'Fabricated the countertops for [named hotel or development]'
 *   'CNC bridge saw and waterjet for exact cuts and sink cut-outs'
 *   '[Name], head fabricator, 25 years cutting stone'
 *   'Winner of [award], [year]'
 * While this list is empty the craftsmanship section shows only the general
 * description of the work, with no claims.
 */
export const CRAFT_PROOF: string[] = [];
