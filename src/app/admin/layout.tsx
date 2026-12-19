import type { Metadata } from 'next';
import { montserrat } from '../fonts';
import '../globals.css';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s | Admin POTOMOTOPRO' },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={montserrat.variable}>
      <body className="bg-soft">{children}</body>
    </html>
  );
}
