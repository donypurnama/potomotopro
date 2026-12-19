'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatBytes } from '@/lib/utils';
import { btnGhostCls, btnPrimaryCls, inputCls } from './styles';

type Entry = {
  key: string;
  file: File;
  preview: string;
  state: 'ready' | 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
};

const ALLOWED = new Map([
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
]);
const CONCURRENCY = 2;

function checkFile(file: File, maxMb: number): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED.has(ext) || (file.type && file.type !== ALLOWED.get(ext)))
    return 'Format tidak didukung (gunakan JPEG, PNG, atau WebP).';
  if (file.size === 0) return 'File kosong.';
  if (file.size > maxMb * 1024 * 1024)
    return `Terlalu besar (${formatBytes(file.size)}); maksimal ${maxMb} MB.`;
  return null;
}

/** Kirim 1 file lewat XHR agar ada progress upload. */
function sendFile(
  file: File,
  fields: Record<string, string>,
  onProgress: (pct: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/gallery/upload');
    xhr.upload.onprogress = (e) =>
      e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error('Koneksi terputus.'));
    xhr.onload = () => {
      let message = 'Upload gagal.';
      try {
        message = JSON.parse(xhr.responseText).error ?? message;
      } catch {}
      if (xhr.status === 201) resolve();
      else
        reject(
          new Error(
            xhr.status === 401 ? 'Sesi berakhir. Muat ulang halaman dan masuk kembali.' : message,
          ),
        );
    };
    const body = new FormData();
    body.set('file', file);
    for (const [k, v] of Object.entries(fields)) body.set(k, v);
    xhr.send(body);
  });
}

export function GalleryUploader({
  categories,
  maxMb,
  maxFiles,
}: {
  categories: Array<{ id: number; name: string }>;
  maxMb: number;
  maxFiles: number;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [publishNow, setPublishNow] = useState(false);
  const [running, setRunning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const patch = useCallback(
    (key: string, p: Partial<Entry>) =>
      setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, ...p } : e))),
    [],
  );

  function addFiles(files: FileList | File[]) {
    const problems: string[] = [];
    const accepted: Entry[] = [];
    let slots = maxFiles - entries.filter((e) => e.state !== 'done').length;
    for (const file of Array.from(files)) {
      const err = checkFile(file, maxMb);
      if (err) problems.push(`${file.name}: ${err}`);
      else if (slots <= 0)
        problems.push(`${file.name}: melebihi batas ${maxFiles} file per batch.`);
      else {
        slots--;
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        accepted.push({
          key: `${file.name}-${file.size}-${crypto.randomUUID()}`,
          file,
          preview,
          state: 'ready',
          progress: 0,
        });
      }
    }
    setRejected(problems);
    setEntries((prev) => [...prev, ...accepted]);
  }

  function remove(key: string) {
    setEntries((prev) => {
      const e = prev.find((x) => x.key === key);
      if (e) {
        URL.revokeObjectURL(e.preview);
        previews.current.delete(e.preview);
      }
      return prev.filter((x) => x.key !== key);
    });
  }

  async function uploadAll() {
    const queue = entries.filter((e) => e.state === 'ready' || e.state === 'error');
    if (queue.length === 0) return;
    setRunning(true);
    const fields = { categoryId, status: publishNow ? 'published' : 'draft' };
    let cursor = 0;
    async function worker() {
      while (cursor < queue.length) {
        const entry = queue[cursor++]!;
        patch(entry.key, { state: 'uploading', progress: 0, error: undefined });
        try {
          await sendFile(entry.file, fields, (pct) => patch(entry.key, { progress: pct }));
          patch(entry.key, { state: 'done', progress: 100 });
        } catch (e) {
          patch(entry.key, {
            state: 'error',
            error: e instanceof Error ? e.message : 'Upload gagal.',
          });
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    setRunning(false);
  }

  const done = entries.filter((e) => e.state === 'done').length;
  const failed = entries.filter((e) => e.state === 'error').length;
  const pending = entries.filter((e) => e.state === 'ready' || e.state === 'error').length;

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!running) addFiles(e.dataTransfer.files);
        }}
        className={`grid place-items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${dragging ? 'border-brand-strong bg-red-50' : 'border-line bg-white'}`}
      >
        <p className="text-sm font-semibold">Seret foto ke sini, atau</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Pilih foto"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={running}
          className={`${btnGhostCls} mt-3`}
          onClick={() => inputRef.current?.click()}
        >
          Pilih dari komputer
        </button>
        <p className="text-muted mt-3 text-xs">
          JPEG, PNG, WebP · maks. {maxMb} MB per foto · maks. {maxFiles} foto per batch
        </p>
      </div>

      {rejected.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {rejected.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}

      {entries.length > 0 && (
        <>
          <div className="border-line grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2">
            <div>
              <label htmlFor="up-category" className="mb-1 block text-sm font-semibold">
                Kategori untuk semua foto
              </label>
              <select
                id="up-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={running}
                className={inputCls}
              >
                <option value="">Tanpa kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 self-end text-sm font-semibold">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(e) => setPublishNow(e.target.checked)}
                disabled={running}
                className="h-4 w-4 accent-[#d91a2b]"
              />
              Publikasikan langsung (default: simpan sebagai draft)
            </label>
          </div>

          <ul
            className="grid grid-cols-2 gap-3 md:grid-cols-4"
            aria-label="Foto yang akan diunggah"
          >
            {entries.map((e) => (
              <li
                key={e.key}
                className="border-line overflow-hidden rounded-lg border bg-white"
                data-state={e.state}
              >
                <div className="bg-soft relative aspect-[4/3]">
                  <Image
                    src={e.preview}
                    alt={`Pratinjau ${e.file.name}`}
                    fill
                    sizes="25vw"
                    unoptimized
                    className="object-cover"
                  />
                  {e.state === 'done' && (
                    <span className="absolute inset-0 grid place-items-center bg-green-700/70 text-2xl font-black text-white">
                      ✓
                    </span>
                  )}
                </div>
                <div className="space-y-1.5 p-2.5">
                  <p className="truncate text-xs font-bold" title={e.file.name}>
                    {e.file.name}
                  </p>
                  <p className="text-muted text-xs">{formatBytes(e.file.size)}</p>
                  {e.state === 'uploading' && (
                    <div
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={e.progress}
                      aria-label={`Mengunggah ${e.file.name}`}
                      className="bg-soft h-1.5 overflow-hidden rounded"
                    >
                      <div
                        className="bg-brand-strong h-full transition-[width]"
                        style={{ width: `${e.progress}%` }}
                      />
                    </div>
                  )}
                  {e.state === 'error' && (
                    <p role="alert" className="text-xs font-semibold text-red-700">
                      {e.error}
                    </p>
                  )}
                  {(e.state === 'ready' || e.state === 'error') && !running && (
                    <button
                      type="button"
                      onClick={() => remove(e.key)}
                      className="text-muted text-xs font-semibold underline"
                    >
                      Hapus dari daftar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={uploadAll}
              disabled={running || pending === 0}
              className={btnPrimaryCls}
            >
              {running
                ? 'Mengunggah…'
                : failed > 0 && pending === failed
                  ? `Coba lagi ${failed} foto`
                  : `Unggah ${pending} foto`}
            </button>
            {(done > 0 || failed > 0) && (
              <p role="status" className="text-sm font-semibold">
                {done} berhasil{failed > 0 ? `, ${failed} gagal` : ''}.
              </p>
            )}
            {done > 0 && !running && (
              <Link
                href={
                  publishNow ? '/admin/gallery?status=published' : '/admin/gallery?status=draft'
                }
                className="text-brand-strong text-sm font-bold underline"
              >
                Lihat di gallery →
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
