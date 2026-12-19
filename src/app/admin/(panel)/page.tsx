import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/page-header';
import { btnGhostCls, cardCls } from '@/components/admin/styles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getDashboardCounts } from '@/services/dashboard.service';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const user = await requireAdmin();
  const c = await getDashboardCounts();
  const cards = [
    { label: 'Total foto', value: c.photosTotal },
    { label: 'Foto published', value: c.photosPublished },
    { label: 'Foto draft', value: c.photosDraft },
    { label: 'Kategori', value: c.categories },
    { label: 'Layanan', value: c.services },
    { label: 'Klien', value: c.clients },
  ];
  const shortcuts = [
    { href: '/admin/gallery/new', label: 'Upload foto' },
    { href: '/admin/gallery', label: 'Kelola foto' },
    { href: '/admin/pages/home', label: 'Ubah Hero & CTA' },
    { href: '/admin/services', label: 'Kelola layanan' },
    { href: '/admin/clients', label: 'Kelola klien' },
    { href: '/admin/categories', label: 'Kelola kategori' },
    { href: '/admin/settings', label: 'Kontak & pengaturan' },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title={`Selamat datang, ${user.name}`} description="Ringkasan konten website." />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <li key={card.label} className={cardCls}>
            <p className="text-3xl font-black">{card.value}</p>
            <p className="text-muted mt-1 text-xs font-semibold">{card.label}</p>
          </li>
        ))}
      </ul>
      <section className={cardCls} aria-labelledby="shortcut-title">
        <h2 id="shortcut-title" className="mb-3 text-lg font-black">
          Pintasan
        </h2>
        <div className="flex flex-wrap gap-2">
          {shortcuts.map((s) => (
            <Link key={s.href} href={s.href} className={btnGhostCls}>
              {s.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
