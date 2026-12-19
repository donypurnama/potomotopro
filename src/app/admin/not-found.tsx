import Link from 'next/link';

export default function AdminNotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-brand-strong text-5xl font-black">404</p>
        <h1 className="mt-2 text-xl font-black">Halaman tidak ditemukan</h1>
        <p className="text-muted mt-2 text-sm">Data atau halaman yang Anda cari tidak ada.</p>
        <Link
          href="/admin"
          className="bg-brand-strong hover:bg-brand-dark mt-6 inline-block rounded-md px-4 py-2 text-sm font-bold text-white"
        >
          Ke dashboard
        </Link>
      </div>
    </main>
  );
}
