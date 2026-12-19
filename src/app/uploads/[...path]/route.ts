import { getStorage } from '@/lib/storage';

/**
 * Penyaji varian gambar (hanya .webp). Di produksi Nginx menyajikan /uploads langsung dari
 * UPLOAD_DIR; route ini adalah fallback/dev. Segmen berawalan "_" atau "." (mis. _private/
 * tempat file asli) tidak pernah disajikan.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const bad = path.some(
    (seg) => seg === '' || seg.startsWith('_') || seg.startsWith('.') || seg.includes('\\'),
  );
  const rel = path.join('/');
  if (bad || !/^[A-Za-z0-9/_-]+\.webp$/.test(rel))
    return new Response('Not found', { status: 404 });
  try {
    const data = await getStorage().read(rel);
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
