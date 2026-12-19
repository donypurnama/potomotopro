import { rm } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { getDb } from '@/db';
import {
  auditLogs,
  clients,
  companyStatistics,
  coreValues,
  galleryCategories,
  galleryImages,
  media,
  pages,
  services,
  settings,
  sessions,
  users,
} from '@/db/schema';

export async function makeImage(
  w: number,
  h: number,
  format: 'jpeg' | 'png' | 'webp' = 'jpeg',
  opts: { orientation?: number } = {},
): Promise<Buffer> {
  let img = sharp({
    create: { width: w, height: h, channels: 3, background: { r: 200, g: 30, b: 50 } },
  });
  if (opts.orientation) img = img.withMetadata({ orientation: opts.orientation });
  return img[format]().toBuffer();
}

export const upload = (name: string, type: string, buffer: Buffer) => ({
  name,
  type,
  size: buffer.length,
  buffer,
});

/** Kosongkan semua tabel (urutan menghormati FK). Hanya untuk database *_test. */
export async function wipeAll() {
  const db = getDb();
  for (const t of [
    galleryImages,
    galleryCategories,
    services,
    clients,
    coreValues,
    companyStatistics,
    pages,
    settings,
    media,
    auditLogs,
    sessions,
    users,
  ]) {
    await db.delete(t);
  }
}

export async function wipeUploads() {
  await rm(path.resolve(process.env.UPLOAD_DIR!), { recursive: true, force: true });
}
