'use client';

import Link from 'next/link';

/** Batas error untuk halaman publik. Pesan error asli tidak pernah ditampilkan; hanya kode referensi (digest) untuk dicocokkan dengan log server. */
export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="container-site py-24 text-center">
      <p className="text-brand-strong text-sm font-bold tracking-widest uppercase">
        Terjadi kesalahan
      </p>
      <h1 className="mt-3 text-3xl font-black uppercase italic">Halaman ini sedang bermasalah</h1>
      <p className="text-muted mx-auto mt-4 max-w-md">
        Maaf, ada gangguan saat memuat halaman. Silakan coba lagi sebentar lagi.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="border-brand-strong bg-brand-strong hover:bg-brand-dark rounded-[5px] border px-5 py-3 text-xs font-extrabold tracking-wide text-white uppercase"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="border-ink hover:bg-ink rounded-[5px] border px-5 py-3 text-xs font-extrabold tracking-wide uppercase hover:text-white"
        >
          Ke beranda
        </Link>
      </div>
      {error.digest && <p className="text-muted mt-8 text-xs">Kode referensi: {error.digest}</p>}
    </section>
  );
}
