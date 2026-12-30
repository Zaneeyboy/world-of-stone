import { TRINIDAD_TIME_ZONE } from './money';

/** The day in Trinidad as YYYY-MM-DD, for date boxes. After 8 PM, UTC is already on tomorrow. */
export function ttDateInput(ms = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TRINIDAD_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}

/**
 * The time to save for a day picked in a date box: noon in Trinidad. `new Date('2027-01-01')`
 * means midnight UTC, which is 8 PM on 31 December here, so the payment landed in the wrong month.
 */
export function ttDateInputToMs(value: string): number {
  const ms = Date.parse(`${value}T12:00:00-04:00`);
  if (Number.isNaN(ms)) throw new Error('Please pick a valid date.');
  return ms;
}

/** A saved time as the date-and-time box expects it, on this device's clock. The box is read back the same way. */
export function localDateTimeInput(ms: number): string {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
