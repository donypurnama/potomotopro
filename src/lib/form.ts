import type { z } from 'zod';

export type ActionState = {
  ok?: boolean;
  message?: string;
  /** key = nama field (notasi titik, mis. "primaryCta.url"); "_" = galat umum */
  errors?: Record<string, string>;
};

/**
 * FormData -> objek bertingkat. Kunci "a.b" jadi objek, "a.0.b" jadi array.
 * Field internal Next ($ACTION_*) dan File diabaikan.
 */
export function parseFormData(fd: FormData): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  for (const [key, value] of fd.entries()) {
    if (key.startsWith('$ACTION') || typeof value !== 'string') continue;
    const parts = key.split('.');
    let node: Record<string, unknown> | unknown[] = root;
    parts.forEach((part, i) => {
      const last = i === parts.length - 1;
      const k: string | number = Array.isArray(node) ? Number(part) : part;
      if (last) {
        (node as Record<string | number, unknown>)[k] = value;
        return;
      }
      const container = (node as Record<string | number, unknown>)[k];
      if (typeof container !== 'object' || container === null) {
        (node as Record<string | number, unknown>)[k] = /^\d+$/.test(parts[i + 1]!) ? [] : {};
      }
      node = (node as Record<string | number, unknown>)[k] as Record<string, unknown> | unknown[];
    });
  }
  return root;
}

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    out[key] ??= issue.message;
  }
  return out;
}
