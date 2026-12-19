import path from 'node:path';
import { closeDb } from '@/db';
import { getEnv } from '@/lib/env';
import { deleteOrphanFiles, reconcileUploads } from '@/lib/storage/reconcile';
import { deleteMedia } from '@/services/media.service';

// Pemakaian: npm run uploads:reconcile            (hanya laporan)
//            npm run uploads:reconcile -- --prune  (hapus file yatim & media tak terpakai >24 jam)
const root = path.resolve(getEnv().UPLOAD_DIR);
const prune = process.argv.includes('--prune');
const report = await reconcileUploads(root);

console.log(`Folder upload: ${root}`);
console.log(`File yatim di disk (tidak ada di DB, >24 jam): ${report.orphanFiles.length}`);
report.orphanFiles.forEach((f) => console.log(`  - ${f}`));
console.log(`Baris media dengan file hilang: ${report.missingFiles.length}`);
report.missingFiles.forEach((m) => console.log(`  - media #${m.mediaId}: ${m.path}`));
console.log(
  `Media tidak dipakai (>24 jam): ${report.unreferencedMedia.length} -> ${report.unreferencedMedia.join(', ') || '-'}`,
);

if (prune) {
  await deleteOrphanFiles(root, report.orphanFiles);
  for (const id of report.unreferencedMedia) await deleteMedia(id);
  console.log(
    'Pembersihan selesai (file yatim dan media tak terpakai dihapus). File hilang TIDAK diubah: periksa manual/restore backup.',
  );
} else if (report.orphanFiles.length || report.unreferencedMedia.length) {
  console.log('Dry-run. Jalankan dengan --prune untuk menghapus.');
}
await closeDb();
