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
export const PRIVACY_APPROVED_ON: string = '';

/** The workshop and showroom, where every visitor is meant to end up. */
export const SHOWROOM_ADDRESS = '106 Bejucal Road, Cunupia, Trinidad';
export const SHOWROOM_MAPS_URL = process.env.NEXT_PUBLIC_MAPS_URL ?? 'https://maps.app.goo.gl/8q9uzZbqeAodc49x9';

/**
 * Opening hours, used on every page and in the Google data.
 *
 * TO CONFIRM with Zane's dad: the site showed two different sets of hours.
 * Contact, About and the Google data said Mon–Fri 8–5 and Sat 9–1; the Services
 * page said Mon–Sat 8–4. The first set is used here for now. Change these lines
 * and every page follows.
 */
export const SHOWROOM_HOURS: Array<{ days: string; hours: string; schema: string }> = [
  { days: 'Monday to Friday', hours: '8am to 5pm', schema: 'Mo-Fr 08:00-17:00' },
  { days: 'Saturday', hours: '9am to 1pm', schema: 'Sa 09:00-13:00' },
];
export const SHOWROOM_HOURS_SHORT = 'Mon–Fri 8am–5pm · Sat 9am–1pm';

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
