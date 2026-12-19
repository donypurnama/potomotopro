import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { CheckboxField, IconField, SortOrderField, TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { PageHeader, StatusBadge } from '@/components/admin/page-header';
import { RowActions } from '@/components/admin/row-actions';
import { cardCls, tdCls, thCls } from '@/components/admin/styles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getCoreValue, listCoreValues } from '@/services/content.service';
import { deleteValueAction, moveValueAction, saveValueAction, toggleValueAction } from './actions';

export const metadata: Metadata = { title: 'Nilai Inti' };

export default async function ValuesPage({ searchParams }: { searchParams: Promise<FlashParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const editId = Number(sp.edit) || 0;
  const [list, v] = await Promise.all([listCoreValues(), editId ? getCoreValue(editId) : null]);

  return (
    <div className="space-y-6">
      <PageHeader title="Nilai Inti" description="Bagian “Our Core Values” pada halaman utama." />
      <Flash ok={sp.ok} err={sp.err} />
      <section id="form" className={cardCls} aria-labelledby="form-title">
        <h2 id="form-title" className="mb-4 text-lg font-black">
          {v ? `Edit: ${v.title}` : 'Tambah nilai inti'}
        </h2>
        <ActionForm
          key={v?.id ?? 'new'}
          action={saveValueAction}
          submitLabel={v ? 'Simpan perubahan' : 'Tambah'}
          cancelHref={v ? '/admin/values' : undefined}
        >
          {v && <input type="hidden" name="id" value={v.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="title"
              label="Judul"
              required
              defaultValue={v?.title}
              maxLength={120}
            />
            <IconField defaultValue={v?.icon} />
            <TextField
              name="description"
              label="Deskripsi singkat"
              defaultValue={v?.description}
              maxLength={255}
            />
            <SortOrderField defaultValue={v?.sortOrder} />
            <CheckboxField
              name="isActive"
              label="Aktif (tampil di website)"
              defaultChecked={v ? v.isActive : true}
            />
          </div>
        </ActionForm>
      </section>
      <section className={`${cardCls} overflow-x-auto`} aria-label="Daftar nilai inti">
        <table className="w-full min-w-[520px]">
          <thead>
            <tr>
              <th className={thCls}>Nilai</th>
              <th className={thCls}>Status</th>
              <th className={`${thCls} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {list.map((row) => (
              <tr key={row.id}>
                <td className={tdCls}>
                  <p className="font-bold">{row.title}</p>
                  <p className="text-muted text-xs">{row.description}</p>
                </td>
                <td className={tdCls}>
                  <StatusBadge active={row.isActive} />
                </td>
                <td className={tdCls}>
                  <RowActions
                    id={row.id}
                    basePath="/admin/values"
                    name={row.title}
                    move={moveValueAction}
                    toggle={toggleValueAction}
                    remove={deleteValueAction}
                    toggleLabel={row.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  />
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={3} className={`${tdCls} text-muted`}>
                  Belum ada data.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
