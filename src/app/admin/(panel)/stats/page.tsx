import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { CheckboxField, IconField, SortOrderField, TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { PageHeader, StatusBadge } from '@/components/admin/page-header';
import { RowActions } from '@/components/admin/row-actions';
import { cardCls, tdCls, thCls } from '@/components/admin/styles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getStat, listStats } from '@/services/content.service';
import { deleteStatAction, moveStatAction, saveStatAction, toggleStatAction } from './actions';

export const metadata: Metadata = { title: 'Statistik' };

export default async function StatsPage({ searchParams }: { searchParams: Promise<FlashParams> }) {
  await requireAdmin();
  const sp = await searchParams;
  const editId = Number(sp.edit) || 0;
  const [list, s] = await Promise.all([listStats(), editId ? getStat(editId) : null]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Statistik"
        description="Angka pada bagian “POTOMOTOPRO in Numbers”. Nilai berupa teks bebas (mis. “25 Years”, “Hundreds”)."
      />
      <Flash ok={sp.ok} err={sp.err} />
      <section id="form" className={cardCls} aria-labelledby="form-title">
        <h2 id="form-title" className="mb-4 text-lg font-black">
          {s ? `Edit: ${s.value}` : 'Tambah statistik'}
        </h2>
        <ActionForm
          key={s?.id ?? 'new'}
          action={saveStatAction}
          submitLabel={s ? 'Simpan perubahan' : 'Tambah'}
          cancelHref={s ? '/admin/stats' : undefined}
        >
          {s && <input type="hidden" name="id" value={s.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="value"
              label="Nilai"
              required
              defaultValue={s?.value}
              maxLength={80}
              hint="Teks besar, mis. “25 Years”."
            />
            <TextField
              name="label"
              label="Label"
              required
              defaultValue={s?.label}
              maxLength={160}
              hint="Teks kecil di bawah nilai, mis. “of Experience”."
            />
            <TextField
              name="description"
              label="Deskripsi tambahan (opsional)"
              defaultValue={s?.description}
              maxLength={255}
            />
            <IconField defaultValue={s?.icon} />
            <SortOrderField defaultValue={s?.sortOrder} />
            <CheckboxField
              name="isActive"
              label="Aktif (tampil di website)"
              defaultChecked={s ? s.isActive : true}
            />
          </div>
        </ActionForm>
      </section>
      <section className={`${cardCls} overflow-x-auto`} aria-label="Daftar statistik">
        <table className="w-full min-w-[520px]">
          <thead>
            <tr>
              <th className={thCls}>Statistik</th>
              <th className={thCls}>Status</th>
              <th className={`${thCls} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {list.map((row) => (
              <tr key={row.id}>
                <td className={tdCls}>
                  <p className="font-bold">{row.value}</p>
                  <p className="text-muted text-xs">{row.label}</p>
                </td>
                <td className={tdCls}>
                  <StatusBadge active={row.isActive} />
                </td>
                <td className={tdCls}>
                  <RowActions
                    id={row.id}
                    basePath="/admin/stats"
                    name={row.value}
                    move={moveStatAction}
                    toggle={toggleStatAction}
                    remove={deleteStatAction}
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
