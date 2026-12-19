import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Halaman tidak ditemukan',
  robots: { index: false, follow: false },
};

export default function PublicNotFound() {
  return (
    <section className="container-site py-24 text-center">
      <p className="text-brand-strong text-6xl font-black italic">404</p>
      <h1 className="mt-3 text-3xl font-black uppercase italic">Halaman tidak ditemukan</h1>
      <p className="text-muted mx-auto mt-4 max-w-md">
        Alamat yang Anda buka tidak ada atau sudah dipindahkan.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="border-brand-strong bg-brand-strong hover:bg-brand-dark rounded-[5px] border px-5 py-3 text-xs font-extrabold tracking-wide text-white uppercase"
        >
          Ke beranda
        </Link>
        <Link
          href="/gallery"
          className="border-ink hover:bg-ink rounded-[5px] border px-5 py-3 text-xs font-extrabold tracking-wide uppercase hover:text-white"
        >
          Lihat gallery
        </Link>
      </div>
    </section>
  );
}
