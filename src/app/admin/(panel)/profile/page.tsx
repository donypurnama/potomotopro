import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { PageHeader } from '@/components/admin/page-header';
import { cardCls } from '@/components/admin/styles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { MIN_PASSWORD_LENGTH } from '@/lib/auth/password';
import { changePasswordAction } from './actions';

export const metadata: Metadata = { title: 'Akun Saya' };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  const user = await requireAdmin();
  const sp = await searchParams;
  return (
    <div className="max-w-xl space-y-5">
      <PageHeader title="Akun saya" description={`${user.name} · ${user.email}`} />
      <Flash ok={sp.ok} err={sp.err} />
      <section className={cardCls}>
        <h2 className="mb-4 text-lg font-black">Ganti password</h2>
        <ActionForm action={changePasswordAction} submitLabel="Ganti password">
          <TextField
            name="currentPassword"
            autoComplete="current-password"
            label="Password saat ini"
            type="password"
            required
          />
          <TextField
            name="newPassword"
            autoComplete="new-password"
            label="Password baru"
            type="password"
            required
            hint={`Minimal ${MIN_PASSWORD_LENGTH} karakter. Gunakan kalimat sandi yang panjang dan unik.`}
          />
          <TextField
            name="confirmPassword"
            autoComplete="new-password"
            label="Ulangi password baru"
            type="password"
            required
          />
          <p className="text-muted text-xs">
            Setelah diganti, perangkat lain yang sedang masuk akan keluar otomatis.
          </p>
        </ActionForm>
      </section>
    </div>
  );
}
