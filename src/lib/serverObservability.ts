type LogLevel = 'info' | 'warn' | 'error';

interface LogPayload {
  event: string;
  level?: LogLevel;
  actorUid?: string;
  actorEmail?: string;
  details?: Record<string, unknown>;
}

/**
 * Minimal structured logger for server routes.
 * In production this can be forwarded to a hosted log sink.
 */
export function logServerEvent(payload: LogPayload): void {
  const level = payload.level ?? 'info';
  const entry = {
    ts: new Date().toISOString(),
    event: payload.event,
    actorUid: payload.actorUid,
    actorEmail: payload.actorEmail,
    details: payload.details ?? {},
  };

  if (level === 'error') {
    console.error('[server-event]', JSON.stringify(entry));
    return;
  }

  if (level === 'warn') {
    console.warn('[server-event]', JSON.stringify(entry));
    return;
  }

  console.info('[server-event]', JSON.stringify(entry));
}
