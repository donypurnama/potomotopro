import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { CheckboxField, SortOrderField, TextAreaField, TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { MediaPicker } from '@/components/admin/media-picker';
import { PageHeader, StatusBadge } from '@/components/admin/page-header';
import { RowActions } from '@/components/admin/row-actions';
import { cardCls, inputCls, tdCls, thCls } from '@/components/admin/styles';
import { Thumb, pickerInitial } from '@/components/admin/thumb';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { listCategories } from '@/services/category.service';
import { getMediaMap } from '@/services/media.service';
import {
  deleteCategoryAction,
  moveCategoryAction,
  saveCategoryAction,
  toggleCategoryAction,
} from './actions';

export const metadata: Metadata = { title: 'Kategori' };

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const editId = Number(sp.edit) || 0;
  const list = await listCategories();
  const c = editId ? (list.find((x) => x.id === editId) ?? null) : null;
  const media = await getMediaMap(list.map((x) => x.coverMediaId));

  return (
    <div className="space-y-6">
      <PageHeader title="Kategori Gallery" description="Pengelompokan foto pada halaman Gallery." />
      <Flash ok={sp.ok} err={sp.err} />
      <section id="form" className={cardCls} aria-labelledby="form-title">
        <h2 id="form-title" className="mb-4 text-lg font-black">
          {c ? `Edit kategori: ${c.name}` : 'Tambah kategori'}
        </h2>
        <ActionForm
          key={c?.id ?? 'new'}
          action={saveCategoryAction}
          submitLabel={c ? 'Simpan perubahan' : 'Tambah kategori'}
          cancelHref={c ? '/admin/categories' : undefined}
        >
          {c && <input type="hidden" name="id" value={c.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="name"
              label="Nama kategori"
              required
              defaultValue={c?.name}
              maxLength={120}
            />
            <TextField
              name="slug"
              label="Slug"
              defaultValue={c?.slug}
              hint="Dipakai di URL /gallery/<slug>. Kosongkan untuk otomatis."
              maxLength={140}
            />
          </div>
          <TextAreaField
            name="description"
            label="Deskripsi (opsional)"
            defaultValue={c?.description}
            maxLength={1000}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <MediaPicker
              name="coverMediaId"
              label="Gambar cover (opsional)"
              initial={pickerInitial(c?.coverMediaId ? media[c.coverMediaId] : null)}
              maxMb={getEnv().MAX_UPLOAD_SIZE_MB}
            />
            <div className="space-y-4">
              <SortOrderField defaultValue={c?.sortOrder} />
              <CheckboxField name="isActive" label="Aktif" defaultChecked={c ? c.isActive : true} />
            </div>
          </div>
        </ActionForm>
      </section>
      <section className={`${cardCls} overflow-x-auto`} aria-label="Daftar kategori">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr>
              <th className={thCls}>Kategori</th>
              <th className={thCls}>Foto</th>
              <th className={thCls}>Status</th>
              <th className={`${thCls} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {list.map((row) => (
              <tr key={row.id}>
                <td className={tdCls}>
                  <div className="flex items-center gap-3">
                    <Thumb media={row.coverMediaId ? media[row.coverMediaId] : null} />
                    <div>
                      <p className="font-bold">{row.name}</p>
                      <p className="text-muted text-xs">/{row.slug}</p>
                    </div>
                  </div>
                </td>
                <td className={tdCls}>{row.imageCount}</td>
                <td className={tdCls}>
                  <StatusBadge active={row.isActive} />
                </td>
                <td className={tdCls}>
                  <RowActions
                    id={row.id}
                    basePath="/admin/categories"
                    name={row.name}
                    move={moveCategoryAction}
                    toggle={toggleCategoryAction}
                    remove={deleteCategoryAction}
                    toggleLabel={row.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    deleteMessage={
                      row.imageCount > 0
                        ? `Kategori ini berisi ${row.imageCount} foto. Foto TIDAK akan dihapus; pilih ke mana foto dipindahkan.`
                        : 'Kategori kosong ini akan dihapus permanen.'
                    }
                    deleteExtra={
                      row.imageCount > 0 ? (
                        <div>
                          <label
                            htmlFor={`move-${row.id}`}
                            className="mb-1 block text-sm font-semibold"
                          >
                            Pindahkan foto ke
                          </label>
                          <select
                            id={`move-${row.id}`}
                            name="moveTo"
                            required
                            defaultValue=""
                            className={inputCls}
                          >
                            <option value="" disabled>
                              — Pilih tujuan —
                            </option>
                            <option value="none">Tanpa kategori</option>
                            {list
                              .filter((o) => o.id !== row.id)
                              .map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.name}
                                </option>
                              ))}
                          </select>
                        </div>
                      ) : undefined
                    }
                  />
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={4} className={`${tdCls} text-muted`}>
                  Belum ada kategori.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
