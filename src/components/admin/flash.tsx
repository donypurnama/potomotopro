const OK: Record<string, string> = {
  saved: 'Perubahan berhasil disimpan.',
  created: 'Data berhasil ditambahkan.',
  deleted: 'Data berhasil dihapus.',
  moved: 'Urutan diperbarui.',
  toggled: 'Status diperbarui.',
};
const ERR: Record<string, string> = {
  'in-use': 'Data masih dipakai dan tidak dapat dihapus.',
  'category-needs-target': 'Kategori masih berisi foto. Pilih kategori tujuan untuk foto tersebut.',
  'not-found': 'Data tidak ditemukan.',
  failed: 'Terjadi kesalahan. Coba lagi.',
};

/** Pesan hasil aksi dari query `?ok=` / `?err=`. Hanya kode terdaftar yang ditampilkan (bukan teks bebas dari URL). */
export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (err) {
    return (
      <p
        role="alert"
        className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
      >
        {ERR[err] ?? ERR.failed}
      </p>
    );
  }
  if (ok && OK[ok]) {
    return (
      <p
        role="status"
        className="mb-4 rounded-md bg-green-50 px-4 py-3 text-sm font-semibold text-green-800"
      >
        {OK[ok]}
      </p>
    );
  }
  return null;
}

export type FlashParams = { ok?: string; err?: string; edit?: string };
