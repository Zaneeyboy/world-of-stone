export const EVENT_TYPES = [
  'product_view',
  'product_click',
  'product_share',
  'product_whatsapp_click',
  'product_contact_click',
  'blog_view',
  'web_vital',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** Records what a visitor did. Never blocks or breaks the page. */
export function trackEvent(type: EventType, entityId: string, metadata?: Record<string, string | number | boolean>): void {
  try {
    navigator.sendBeacon('/api/track', JSON.stringify({ type, entityId, metadata }));
  } catch {
    // Counting is never worth an error for the visitor.
  }
}
