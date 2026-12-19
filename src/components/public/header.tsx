'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { MediaRef } from '@/services/media.service';
import { btnPrimary } from '@/components/ui/buttons';
import { Brand } from './brand';

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/#about' },
  { label: 'Service', href: '/#services' },
  { label: 'Our Client', href: '/#clients' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Contact Us', href: '/#contact' },
];

export function Header({ logo, tagline }: { logo: MediaRef | null; tagline: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : href === '/gallery' ? pathname.startsWith('/gallery') : false;

  return (
    <header className="bg-night sticky top-0 z-40 border-b border-[#333] text-white">
      <div className="container-site flex h-[68px] items-center justify-between gap-6">
        <Brand logo={logo} tagline={tagline} />

        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={`after:bg-brand relative flex h-[68px] items-center text-xs font-extrabold tracking-wide whitespace-nowrap uppercase after:absolute after:inset-x-0 after:bottom-2 after:h-[3px] after:transition-opacity hover:after:opacity-100 ${isActive(item.href) ? 'after:opacity-100' : 'after:opacity-0'}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block">
          <Link href="/#contact" className={btnPrimary}>
            ↗ Contact Us
          </Link>
        </div>

        <button
          type="button"
          className="-mr-2 p-2 lg:hidden"
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Navigasi utama"
          className="bg-night border-t border-[#333] px-5 pb-5 lg:hidden"
        >
          <ul>
            {NAV.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={`block py-3.5 text-sm font-extrabold tracking-wide uppercase ${isActive(item.href) ? 'text-brand' : ''}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/#contact"
            onClick={() => setOpen(false)}
            className={`${btnPrimary} mt-2 w-full`}
          >
            ↗ Contact Us
          </Link>
        </nav>
      )}
    </header>
  );
}
