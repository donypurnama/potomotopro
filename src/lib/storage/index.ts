import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getEnv } from '@/lib/env';

/**
 * Abstraksi storage. Implementasi sekarang = disk lokal; untuk S3 cukup membuat
 * implementasi lain dari interface ini tanpa mengubah fitur gallery/media.
 * Semua path adalah RELATIF terhadap UPLOAD_DIR.
 */
export interface Storage {
  put(relPath: string, data: Buffer): Promise<void>;
  read(relPath: string): Promise<Buffer>;
  remove(relPath: string): Promise<void>;
}

/** Tolak path yang keluar dari root (../, absolut, byte null). */
export function resolveInside(root: string, relPath: string): string {
  if (relPath.includes('\0')) throw new Error('Path tidak valid');
  const abs = path.resolve(root, relPath);
  if (!abs.startsWith(path.resolve(root) + path.sep)) throw new Error('Path di luar folder upload');
  return abs;
}

export function createLocalStorage(root: string): Storage {
  return {
    async put(relPath, data) {
      const abs = resolveInside(root, relPath);
      await mkdir(path.dirname(abs), { recursive: true });
      await writeFile(abs, data, { flag: 'wx' }); // 'wx': tidak pernah menimpa file yang ada
    },
    async read(relPath) {
      return readFile(resolveInside(root, relPath));
    },
    async remove(relPath) {
      await rm(resolveInside(root, relPath), { force: true });
    },
  };
}

let cached: Storage | undefined;
export function getStorage(): Storage {
  cached ??= createLocalStorage(path.resolve(getEnv().UPLOAD_DIR));
  return cached;
}
