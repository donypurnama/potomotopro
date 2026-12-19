import { redirect } from 'next/navigation';
import type { z } from 'zod';
import { invalidate } from '@/lib/cache';
import type { CacheTag } from '@/lib/cache-tags';
import { requireAdmin } from '@/lib/auth/require-admin';
import { UserError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { parseFormData, zodErrors, type ActionState } from '@/lib/form';

/**
 * Pembungkus Server Action admin. Urutan WAJIB: otorisasi -> validasi (Zod, di server) ->
 * mutasi -> invalidasi cache -> redirect. Otorisasi selalu pertama.
 */
export async function runForm<T>(opts: {
  formData: FormData;
  schema: z.ZodType<T>;
  run: (data: T, userId: number) => Promise<void>;
  /** Halaman tujuan setelah sukses (tanpa query). */
  redirectTo: string;
  tags: CacheTag[];
  /** Kode flash sukses. */
  ok?: string;
}): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = opts.schema.safeParse(parseFormData(opts.formData));
  if (!parsed.success)
    return {
      ok: false,
      errors: zodErrors(parsed.error),
      message: 'Periksa kembali isian yang bertanda merah.',
    };

  try {
    await opts.run(parsed.data, user.id);
    invalidate(...opts.tags);
  } catch (err) {
    if (err instanceof UserError)
      return { ok: false, errors: { [err.field ?? '_']: err.message }, message: err.message };
    logger.error('admin_action_failed', err);
    return { ok: false, message: 'Terjadi kesalahan di server. Coba lagi.' };
  }
  redirect(withParam(opts.redirectTo, 'ok', opts.ok ?? 'saved'));
}

/** Tambah parameter ke URL internal yang mungkin sudah punya query. */
export function withParam(url: string, key: string, value: string): string {
  return `${url}${url.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(value)}`;
}

/** Untuk aksi tanpa form tampil (geser, toggle, hapus): hasilnya lewat flash di URL. */
export async function runMutation(opts: {
  redirectTo: string;
  tags: CacheTag[];
  ok: string;
  run: (userId: number) => Promise<void>;
}): Promise<never> {
  const user = await requireAdmin();
  let failure: string | null = null;
  try {
    await opts.run(user.id);
    invalidate(...opts.tags);
  } catch (err) {
    if (err instanceof UserError) failure = err.code;
    else {
      logger.error('admin_action_failed', err);
      failure = 'failed';
    }
  }
  redirect(
    failure
      ? withParam(opts.redirectTo, 'err', failure)
      : withParam(opts.redirectTo, 'ok', opts.ok),
  );
}

export function parseId(fd: FormData, field = 'id'): number {
  const n = Number(fd.get(field));
  if (!Number.isInteger(n) || n <= 0)
    throw new UserError('ID tidak valid.', undefined, 'not-found');
  return n;
}

export function parseDir(fd: FormData): 'up' | 'down' {
  return fd.get('dir') === 'up' ? 'up' : 'down';
}

/**
 * `returnTo` dari form hanya boleh kembali ke daftar gallery (cegah open redirect);
 * query filter (q, category, status, page) dipertahankan.
 */
export function safeGalleryReturn(fd: FormData): string {
  const raw = String(fd.get('returnTo') ?? '');
  return /^\/admin\/gallery(\?[A-Za-z0-9=&_%.+-]*)?$/.test(raw) ? raw : '/admin/gallery';
}
