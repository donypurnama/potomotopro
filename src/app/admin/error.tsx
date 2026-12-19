'use client';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="text-xl font-black">Terjadi kesalahan</h1>
        <p className="text-muted mt-2 max-w-sm text-sm">
          Permintaan tidak dapat diproses. Perubahan yang belum disimpan mungkin hilang. Silakan
          coba lagi.
        </p>
        <button
          type="button"
          onClick={reset}
          className="bg-brand-strong hover:bg-brand-dark mt-6 rounded-md px-4 py-2 text-sm font-bold text-white"
        >
          Coba lagi
        </button>
        {error.digest && <p className="text-muted mt-6 text-xs">Kode referensi: {error.digest}</p>}
      </div>
    </main>
  );
}
