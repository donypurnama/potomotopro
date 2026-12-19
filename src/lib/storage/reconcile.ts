import { readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { getDb } from '@/db';
import { media } from '@/db/schema';
import { listUnreferencedMedia } from '@/services/media.service';

async function walk(root: string, rel = ''): Promise<string[]> {
  const entries = await readdir(path.join(root, rel), { withFileTypes: true }).catch(() => []);
  const out: string[] = [];
  for (const e of entries) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await walk(root, r)));
    else out.push(r);
  }
  return out;
}

export type ReconcileReport = {
  /** File di disk yang tidak dirujuk baris media mana pun (yatim). */
  orphanFiles: string[];
  /** Baris media yang file-nya hilang dari disk. */
  missingFiles: Array<{ mediaId: number; path: string }>;
  /** Media yang tidak dipakai di mana pun dan sudah lebih tua dari batas usia. */
  unreferencedMedia: number[];
};

/** Hanya melaporkan; tidak mengubah apa pun. `minAgeMs` melindungi unggahan yang sedang berlangsung. */
export async function reconcileUploads(
  root: string,
  minAgeMs = 24 * 3600 * 1000,
): Promise<ReconcileReport> {
  const rows = await getDb().select().from(media);
  const known = new Set<string>();
  for (const m of rows)
    for (const p of [m.thumbnailPath, m.optimizedPath, m.originalPath]) if (p) known.add(p);

  const onDisk = await walk(root);
  const diskSet = new Set(onDisk);
  const cutoff = Date.now() - minAgeMs;
  const orphanFiles: string[] = [];
  for (const f of onDisk) {
    if (known.has(f)) continue;
    if ((await stat(path.join(root, f))).mtimeMs < cutoff) orphanFiles.push(f);
  }
  const missingFiles = rows.flatMap((m) =>
    [m.thumbnailPath, m.optimizedPath, m.originalPath]
      .filter((p): p is string => !!p && !diskSet.has(p))
      .map((p) => ({ mediaId: m.id, path: p })),
  );
  return { orphanFiles, missingFiles, unreferencedMedia: await listUnreferencedMedia(minAgeMs) };
}

export async function deleteOrphanFiles(root: string, files: string[]): Promise<void> {
  for (const f of files) await rm(path.join(root, f), { force: true });
}
