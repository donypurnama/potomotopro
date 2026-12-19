import type { Metadata } from 'next';
import Link from 'next/link';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { GalleryGrid } from '@/components/admin/gallery-grid';
import { PageHeader } from '@/components/admin/page-header';
import { btnGhostCls, btnPrimaryCls, cardCls, inputCls } from '@/components/admin/styles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { listCategories } from '@/services/category.service';
import { listGalleryAdmin } from '@/services/gallery.service';
import {
  bulkGalleryStatusAction,
  deleteGalleryAction,
  moveGalleryAction,
  toggleGalleryFeaturedAction,
  toggleGalleryStatusAction,
} from './actions';

export const metadata: Metadata = { title: 'Foto Gallery' };

type SearchParams = FlashParams & { q?: string; category?: string; status?: string; page?: string };

const qs = (params: Record<string, string | undefined>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `?${s}` : '';
};

export default async function GalleryAdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? '').slice(0, 100);
  const status = sp.status === 'draft' || sp.status === 'published' ? sp.status : undefined;
  const category =
    sp.category === 'none' ? 'none' : Number(sp.category) > 0 ? Number(sp.category) : undefined;
  const [result, categories] = await Promise.all([
    listGalleryAdmin({ q, status, category, page: Number(sp.page) || 1 }),
    listCategories(),
  ]);

  // Filter yang aktif dipertahankan setelah aksi (returnTo diverifikasi lagi di server).
  const filters = { q: q || undefined, category: sp.category || undefined, status };
  const returnTo = `/admin/gallery${qs({ ...filters, page: result.page > 1 ? String(result.page) : undefined })}`;
  const pageLink = (p: number) =>
    `/admin/gallery${qs({ ...filters, page: p > 1 ? String(p) : undefined })}`;
  const filtered = Boolean(q || sp.category || status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title="Foto Gallery"
          description={`${result.total} foto${filtered ? ' sesuai filter' : ''}.`}
        />
        <Link href="/admin/gallery/new" className={btnPrimaryCls}>
          + Upload foto
        </Link>
      </div>
      <Flash ok={sp.ok} err={sp.err} />

      <form
        method="get"
        className={`${cardCls} grid gap-3 md:grid-cols-[1fr_200px_160px_auto]`}
        role="search"
        aria-label="Filter foto"
      >
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Cari judul foto…"
          aria-label="Cari judul"
          className={inputCls}
        />
        <select
          name="category"
          defaultValue={sp.category ?? ''}
          aria-label="Kategori"
          className={inputCls}
        >
          <option value="">Semua kategori</option>
          <option value="none">Tanpa kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status ?? ''} aria-label="Status" className={inputCls}>
          <option value="">Semua status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className={btnPrimaryCls}>
            Terapkan
          </button>
          {filtered && (
            <Link href="/admin/gallery" className={btnGhostCls}>
              Reset
            </Link>
          )}
        </div>
      </form>

      {result.items.length === 0 ? (
        <div className={`${cardCls} py-12 text-center`}>
          <p className="font-bold">
            {filtered ? 'Tidak ada foto yang cocok dengan filter.' : 'Belum ada foto.'}
          </p>
          {!filtered && (
            <p className="text-muted mt-1 text-sm">Mulai dengan mengunggah foto pertama.</p>
          )}
        </div>
      ) : (
        <GalleryGrid
          key={`${returnTo}:${result.items.map((i) => i.id).join(',')}`}
          items={result.items}
          returnTo={returnTo}
          actions={{
            move: moveGalleryAction,
            toggleStatus: toggleGalleryStatusAction,
            toggleFeatured: toggleGalleryFeaturedAction,
            remove: deleteGalleryAction,
            bulkStatus: bulkGalleryStatusAction,
          }}
        />
      )}

      {result.pages > 1 && (
        <nav aria-label="Halaman" className="flex items-center justify-center gap-2">
          {result.page > 1 ? (
            <Link href={pageLink(result.page - 1)} className={btnGhostCls}>
              ← Sebelumnya
            </Link>
          ) : (
            <span className={`${btnGhostCls} opacity-40`}>← Sebelumnya</span>
          )}
          <span className="text-sm font-semibold" aria-current="page">
            Halaman {result.page} dari {result.pages}
          </span>
          {result.page < result.pages ? (
            <Link href={pageLink(result.page + 1)} className={btnGhostCls}>
              Berikutnya →
            </Link>
          ) : (
            <span className={`${btnGhostCls} opacity-40`}>Berikutnya →</span>
          )}
        </nav>
      )}
    </div>
  );
}
