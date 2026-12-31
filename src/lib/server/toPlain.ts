/**
 * Makes a value safe to send from a server action to the browser: Firestore
 * Timestamps become milliseconds (matching the app's types) and other class
 * instances that React can't send are reduced to plain data.
 */
export function toPlain(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(toPlain);
  const maybe = value as { toMillis?: unknown };
  if (typeof maybe.toMillis === 'function') return (maybe.toMillis as () => number).call(value);
  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) out[key] = toPlain(inner);
  return out;
}
