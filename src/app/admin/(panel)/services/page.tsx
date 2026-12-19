import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import {
  IconField,
  SelectField,
  SortOrderField,
  TextAreaField,
  TextField,
} from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { MediaPicker } from '@/components/admin/media-picker';
import { PageHeader, StatusBadge } from '@/components/admin/page-header';
import { RowActions } from '@/components/admin/row-actions';
import { cardCls, tdCls, thCls } from '@/components/admin/styles';
import { Thumb, pickerInitial } from '@/components/admin/thumb';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { getMediaMap } from '@/services/media.service';
import { getService, listServices } from '@/services/service.service';
import {
  deleteServiceAction,
  moveServiceAction,
  saveServiceAction,
  toggleServiceAction,
} from './actions';

export const metadata: Metadata = { title: 'Layanan' };

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const editId = Number(sp.edit) || 0;
  const [list, editing] = await Promise.all([listServices(), editId ? getService(editId) : null]);
  const media = await getMediaMap([...list.map((s) => s.coverMediaId)]);
  const s = editing;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Layanan"
        description="Layanan yang tampil di bagian “Our Services” pada halaman utama."
      />
      <Flash ok={sp.ok} err={sp.err} />

      <section id="form" className={cardCls} aria-labelledby="form-title">
        <h2 id="form-title" className="mb-4 text-lg font-black">
          {s ? `Edit layanan: ${s.name}` : 'Tambah layanan'}
        </h2>
        <ActionForm
          key={s?.id ?? 'new'}
          action={saveServiceAction}
          submitLabel={s ? 'Simpan perubahan' : 'Tambah layanan'}
          cancelHref={s ? '/admin/services' : undefined}
        >
          {s && <input type="hidden" name="id" value={s.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="name"
              label="Nama layanan"
              required
              defaultValue={s?.name}
              maxLength={120}
            />
            <TextField
              name="slug"
              label="Slug"
              defaultValue={s?.slug}
              hint="Kosongkan untuk dibuat otomatis dari nama."
              maxLength={140}
            />
          </div>
          <TextField
            name="shortDescription"
            label="Deskripsi singkat"
            defaultValue={s?.shortDescription}
            maxLength={255}
            hint="Tampil di kartu pada halaman utama."
          />
          <TextAreaField
            name="description"
            label="Deskripsi detail (opsional)"
            hint="Disimpan untuk halaman detail layanan; belum ditampilkan di website."
            defaultValue={s?.description}
            rows={4}
            maxLength={5000}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <MediaPicker
              name="coverMediaId"
              label="Foto cover"
              initial={pickerInitial(s?.coverMediaId ? media[s.coverMediaId] : null)}
              maxMb={getEnv().MAX_UPLOAD_SIZE_MB}
            />
            <IconField defaultValue={s?.icon} />
            <TextField
              name="ctaUrl"
              label="URL tujuan (opsional)"
              defaultValue={s?.ctaUrl}
              hint="Contoh: /#contact atau https://…  Kosong = ke bagian kontak."
            />
            <SelectField
              name="status"
              label="Status"
              defaultValue={s?.status ?? 'published'}
              options={[
                { value: 'published', label: 'Published (tampil)' },
                { value: 'draft', label: 'Draft (disembunyikan)' },
              ]}
            />
            <SortOrderField defaultValue={s?.sortOrder} />
          </div>
        </ActionForm>
      </section>

      <section className={`${cardCls} overflow-x-auto`} aria-label="Daftar layanan">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr>
              <th className={thCls}>Layanan</th>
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
                <td className={tdCls}>
                  <StatusBadge active={row.status === 'published'} on="Published" off="Draft" />
                </td>
                <td className={tdCls}>
                  <RowActions
                    id={row.id}
                    basePath="/admin/services"
                    name={row.name}
                    move={moveServiceAction}
                    toggle={toggleServiceAction}
                    remove={deleteServiceAction}
                    toggleLabel={row.status === 'published' ? 'Unpublish' : 'Publish'}
                  />
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={3} className={`${tdCls} text-muted`}>
                  Belum ada layanan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
