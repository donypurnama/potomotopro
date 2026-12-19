import sharp from 'sharp';
import { UserError } from '@/lib/errors';

// Batasi pemakaian CPU/RAM di VPS kecil.
sharp.concurrency(2);
sharp.cache({ memory: 50, files: 0, items: 50 });

export const THUMB_SIZE = 480;
export const OPTIMIZED_SIZE = 1920;
const MAX_INPUT_PIXELS = 60_000_000; // tolak "decompression bomb"

export type ProcessedImage = {
  thumb: Buffer;
  optimized: Buffer;
  /** Dimensi varian optimized (yang dipakai untuk width/height di <Image>). */
  width: number;
  height: number;
};

/**
 * Auto-orient (EXIF), buang metadata (EXIF/GPS), pertahankan rasio (tanpa crop),
 * simpan WebP. Tidak memperbesar gambar kecil.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  try {
    const base = () =>
      sharp(input, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    const resize = (size: number) => ({
      width: size,
      height: size,
      fit: 'inside' as const,
      withoutEnlargement: true,
    });

    const [thumb, optimized] = await Promise.all([
      base().resize(resize(THUMB_SIZE)).webp({ quality: 75 }).toBuffer(),
      base()
        .resize(resize(OPTIMIZED_SIZE))
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true }),
    ]);
    return {
      thumb,
      optimized: optimized.data,
      width: optimized.info.width,
      height: optimized.info.height,
    };
  } catch {
    throw new UserError('File gambar rusak atau tidak dapat dibaca.', 'file');
  }
}
