import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import sharp from 'sharp';

/** JPEG polos berwarna unik (untuk file upload uji). */
export async function jpeg(w = 800, h = 600, seed = 1): Promise<Buffer> {
  return sharp({
    create: {
      width: w,
      height: h,
      channels: 3,
      background: { r: (seed * 37) % 255, g: (seed * 91) % 255, b: (seed * 53) % 255 },
    },
  })
    .jpeg()
    .toBuffer();
}

export const file = (name: string, buffer: Buffer, mimeType = 'image/jpeg') => ({
  name,
  mimeType,
  buffer,
});

export async function expectNoCspViolations(page: Page, run: () => Promise<void>) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (/content security policy|violates the following/i.test(m.text())) problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  await run();
  return problems;
}

export const countPhotos = (html: string) => (html.match(/aria-label="Buka foto:/g) ?? []).length;

/** Semua file di bawah UPLOAD_DIR (relatif). */
export function listUploadFiles(): string[] {
  const root = path.resolve(process.env.E2E_UPLOAD_DIR ?? './uploads-e2e');
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = path.join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [path.relative(root, p)];
    });
  try {
    return walk(root);
  } catch {
    return [];
  }
}
