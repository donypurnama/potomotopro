import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/admin/action-form';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/admin/fields';
import { MediaPicker } from '@/components/admin/media-picker';
import { PageHeader } from '@/components/admin/page-header';
import { cardCls } from '@/components/admin/styles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { mediaUrl } from '@/lib/media-url';
import { formatBytes } from '@/lib/utils';
import { listCategories } from '@/services/category.service';
import { getGalleryImage } from '@/services/gallery.service';
import { saveGalleryAction } from '../../actions';

export const metadata: Metadata = { title: 'Edit Foto' };

export default async function EditGalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const found = Number(id) > 0 ? await getGalleryImage(Number(id)) : null;
  if (!found) notFound();
  const { image: g, mediaRow: m } = found;
  const categories = await listCategories();
  const returnTo = /^\/admin\/gallery(\?[A-Za-z0-9=&_%.+-]*)?$/.test(sp.returnTo ?? '')
    ? (sp.returnTo as string)
    : '/admin/gallery';

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Edit foto: ${g.title}`}
        description={`${m.originalName ?? 'foto'} · ${m.width}×${m.height} px · file asli ${formatBytes(m.fileSize)}`}
      />
      <section className={cardCls}>
        <ActionForm action={saveGalleryAction} submitLabel="Simpan perubahan" cancelHref={returnTo}>
          <input type="hidden" name="id" value={g.id} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <TextField
                name="title"
                label="Judul"
                required
                defaultValue={g.title}
                maxLength={200}
              />
              <TextAreaField
                name="caption"
                label="Caption (opsional)"
                defaultValue={g.caption}
                rows={3}
                maxLength={1000}
                hint="Tampil di lightbox."
              />
              <TextField
                name="altText"
                label="Alt text"
                defaultValue={g.altText}
                maxLength={255}
                hint="Deskripsi gambar untuk pembaca layar dan SEO. Kosong = memakai judul."
              />
            </div>
            <div className="space-y-4">
              <SelectField
                name="categoryId"
                label="Kategori"
                defaultValue={g.categoryId ? String(g.categoryId) : ''}
                options={[
                  { value: '', label: 'Tanpa kategori' },
                  ...categories.map((c) => ({
                    value: String(c.id),
                    label: c.name + (c.isActive ? '' : ' (nonaktif)'),
                  })),
                ]}
                hint="Foto dalam kategori nonaktif tidak tampil di website."
              />
              <TextField
                name="projectDate"
                label="Tanggal proyek (opsional)"
                type="date"
                defaultValue={g.projectDate}
              />
              <SelectField
                name="status"
                label="Status"
                defaultValue={g.status}
                options={[
                  { value: 'published', label: 'Published (tampil)' },
                  { value: 'draft', label: 'Draft (disembunyikan)' },
                ]}
              />
              <CheckboxField
                name="isFeatured"
                label="Featured"
                defaultChecked={g.isFeatured}
                hint="Penanda foto unggulan (belum dipakai tampilan publik)."
              />
            </div>
          </div>
          <MediaPicker
            name="mediaId"
            label="Ganti foto"
            required
            initial={{
              id: m.id,
              thumbUrl: mediaUrl(m.thumbnailPath),
              width: m.width,
              height: m.height,
            }}
            maxMb={getEnv().MAX_UPLOAD_SIZE_MB}
            hint="Unggah foto lain untuk menggantikan. Foto lama dihapus saat disimpan."
          />
        </ActionForm>
      </section>
    </div>
  );
}
