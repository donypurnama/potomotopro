import { AdminNav } from '@/components/admin/admin-nav';
import { requireAdmin } from '@/lib/auth/require-admin';
import { logoutAction } from './actions';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="bg-night p-4 text-white md:min-h-screen">
        <p className="mb-6 text-lg font-black tracking-tight">
          POTOMOTO<span className="text-brand">PRO</span>
          <span className="block text-[10px] font-semibold tracking-widest text-white/60">
            ADMIN
          </span>
        </p>
        <AdminNav />
      </aside>
      <div className="min-w-0">
        <header className="border-line flex items-center justify-between border-b bg-white px-6 py-3">
          <span className="text-muted text-sm">{user.name}</span>
          <form action={logoutAction}>
            <button
              type="submit"
              className="border-line hover:bg-soft rounded-md border px-3 py-1.5 text-sm font-semibold"
            >
              Keluar
            </button>
          </form>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
