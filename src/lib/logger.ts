/**
 * Log JSON satu-baris ke stdout/stderr (ditangkap journald oleh systemd).
 * Nilai sensitif disamarkan; stack trace hanya ke log server, tidak pernah ke respons.
 */
type Level = 'info' | 'warn' | 'error';

const SENSITIVE = /pass(word)?|token|secret|authorization|cookie|database_url/i;

function serialize(value: unknown, depth = 0): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (value === null || typeof value !== 'object') return value;
  if (depth > 3) return '[Truncated]'; // juga memutus referensi melingkar
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => serialize(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([k, v]) => [
      k,
      SENSITIVE.test(k) ? '[REDACTED]' : serialize(v, depth + 1),
    ]),
  );
}

export function formatLog(
  level: Level,
  event: string,
  data?: Record<string, unknown>,
  err?: unknown,
): string {
  return JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...(data ? (serialize(data) as Record<string, unknown>) : {}),
    ...(err !== undefined ? { error: serialize(err) } : {}),
  });
}

function emit(level: Level, event: string, data?: Record<string, unknown>, err?: unknown) {
  const line = formatLog(level, event, data, err);
  (level === 'error' ? console.error : console.log)(line);
}

export const logger = {
  info: (event: string, data?: Record<string, unknown>) => emit('info', event, data),
  warn: (event: string, data?: Record<string, unknown>) => emit('warn', event, data),
  error: (event: string, err?: unknown, data?: Record<string, unknown>) =>
    emit('error', event, data, err),
};
