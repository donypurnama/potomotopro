import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { CheckboxField, SortOrderField, TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { MediaPicker } from '@/components/admin/media-picker';
import { PageHeader, StatusBadge } from '@/components/admin/page-header';
import { RowActions } from '@/components/admin/row-actions';
import { cardCls, tdCls, thCls } from '@/components/admin/styles';
import { Thumb, pickerInitial } from '@/components/admin/thumb';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { getClient, listClients } from '@/services/client.service';
import { getMediaMap } from '@/services/media.service';
import {
  deleteClientAction,
  moveClientAction,
  saveClientAction,
  toggleClientAction,
} from './actions';

export const metadata: Metadata = { title: 'Klien' };

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const editId = Number(sp.edit) || 0;
  const [list, c] = await Promise.all([listClients(), editId ? getClient(editId) : null]);
  const media = await getMediaMap(list.map((x) => x.logoMediaId));
  const anyActive = list.some((x) => x.isActive);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Klien"
        description="Logo klien pada bagian “Our Clients”. Bagian ini disembunyikan di website selama belum ada klien yang aktif."
      />
      <Flash ok={sp.ok} err={sp.err} />
      {list.length > 0 && !anyActive && (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Belum ada klien aktif, jadi bagian “Our Clients” belum tampil di website. Aktifkan klien
          setelah logo dan izin penggunaannya tersedia.
        </p>
      )}

      <section id="form" className={cardCls} aria-labelledby="form-title">
        <h2 id="form-title" className="mb-4 text-lg font-black">
          {c ? `Edit klien: ${c.name}` : 'Tambah klien'}
        </h2>
        <ActionForm
          key={c?.id ?? 'new'}
          action={saveClientAction}
          submitLabel={c ? 'Simpan perubahan' : 'Tambah klien'}
          cancelHref={c ? '/admin/clients' : undefined}
        >
          {c && <input type="hidden" name="id" value={c.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="name"
              label="Nama perusahaan"
              required
              defaultValue={c?.name}
              maxLength={160}
            />
            <TextField
              name="websiteUrl"
              label="Website (opsional)"
              defaultValue={c?.websiteUrl}
              placeholder="https://…"
            />
            <MediaPicker
              name="logoMediaId"
              label="Logo"
              initial={pickerInitial(c?.logoMediaId ? media[c.logoMediaId] : null)}
              maxMb={getEnv().MAX_UPLOAD_SIZE_MB}
              hint="Hanya unggah logo yang Anda punya izin menggunakannya. Tanpa logo, nama teks yang ditampilkan."
            />
            <TextField
              name="altText"
              label="Alt text logo"
              defaultValue={c?.altText}
              hint="Kosongkan untuk “<nama> logo”."
              maxLength={255}
            />
            <SortOrderField defaultValue={c?.sortOrder} />
            <div className="self-end">
              <CheckboxField
                name="isActive"
                label="Aktif (tampil di website)"
                defaultChecked={c ? c.isActive : false}
              />
            </div>
          </div>
        </ActionForm>
      </section>

      <section className={`${cardCls} overflow-x-auto`} aria-label="Daftar klien">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr>
              <th className={thCls}>Klien</th>
              <th className={thCls}>Status</th>
              <th className={`${thCls} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {list.map((row) => (
              <tr key={row.id}>
                <td className={tdCls}>
                  <div className="flex items-center gap-3">
                    <Thumb media={row.logoMediaId ? media[row.logoMediaId] : null} />
                    <div>
                      <p className="font-bold">{row.name}</p>
                      {row.websiteUrl && <p className="text-muted text-xs">{row.websiteUrl}</p>}
                    </div>
                  </div>
                </td>
                <td className={tdCls}>
                  <StatusBadge active={row.isActive} />
                </td>
                <td className={tdCls}>
                  <RowActions
                    id={row.id}
                    basePath="/admin/clients"
                    name={row.name}
                    move={moveClientAction}
                    toggle={toggleClientAction}
                    remove={deleteClientAction}
                    toggleLabel={row.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  />
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={3} className={`${tdCls} text-muted`}>
                  Belum ada klien.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
