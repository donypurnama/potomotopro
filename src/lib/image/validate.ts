import { UserError } from '@/lib/errors';
import { formatBytes } from '@/lib/utils';
import { sniffImage, type SniffedImage } from './sniff';

const ALLOWED: Record<string, SniffedImage['mime']> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export type UploadInput = { name: string; type: string; size: number; buffer: Buffer };

/**
 * Validasi di server: ukuran, ekstensi, MIME kiriman, DAN magic bytes harus konsisten.
 * Mengembalikan tipe hasil deteksi (sumber kebenaran).
 */
export function validateImageUpload(file: UploadInput, maxBytes: number): SniffedImage {
  if (file.size === 0 || file.buffer.length === 0) throw new UserError('File kosong.', 'file');
  if (file.buffer.length > maxBytes) {
    throw new UserError(
      `File terlalu besar (${formatBytes(file.buffer.length)}). Maksimal ${formatBytes(maxBytes)}.`,
      'file',
    );
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeFromExt = ALLOWED[ext];
  if (!mimeFromExt)
    throw new UserError('Format tidak didukung. Gunakan JPEG, PNG, atau WebP.', 'file');

  const sniffed = sniffImage(file.buffer);
  if (!sniffed)
    throw new UserError('Isi file bukan gambar JPEG, PNG, atau WebP yang valid.', 'file');
  if (sniffed.mime !== mimeFromExt || (file.type && file.type !== sniffed.mime)) {
    throw new UserError('Ekstensi atau tipe file tidak sesuai dengan isinya.', 'file');
  }
  return sniffed;
}
