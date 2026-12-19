'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/gallery', label: 'Foto Gallery' },
  { href: '/admin/categories', label: 'Kategori' },
  { href: '/admin/services', label: 'Layanan' },
  { href: '/admin/clients', label: 'Klien' },
  { href: '/admin/values', label: 'Nilai Inti' },
  { href: '/admin/stats', label: 'Statistik' },
  { href: '/admin/pages/home', label: 'Halaman Home' },
  { href: '/admin/pages/about', label: 'Halaman About' },
  { href: '/admin/settings', label: 'Pengaturan' },
  { href: '/admin/profile', label: 'Akun Saya' },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu admin" className="flex flex-wrap gap-1 md:flex-col">
      {ADMIN_NAV.map((item) => {
        const active =
          item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-md px-3 py-2 text-sm font-semibold hover:bg-white/10 ${active ? 'bg-white/15' : 'text-white/80'}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
