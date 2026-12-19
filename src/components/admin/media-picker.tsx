'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { Field } from './action-form';
import { btnGhostCls } from './styles';

type Preview = { id: number; thumbUrl: string; width: number; height: number };

/**
 * Pilih gambar: unggah via /api/admin/upload (divalidasi & diproses di server),
 * id media disimpan di input hidden `name`.
 */
export function MediaPicker({
  name,
  label,
  hint,
  initial,
  maxMb,
  required = false,
}: {
  name: string;
  label: string;
  hint?: string;
  initial: Preview | null;
  maxMb: number;
  /** true = gambar tidak boleh dikosongkan (tombol Hapus disembunyikan). */
  required?: boolean;
}) {
  const [current, setCurrent] = useState<Preview | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > maxMb * 1024 * 1024) {
      setError(`File terlalu besar. Maksimal ${maxMb} MB.`);
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Upload gagal.');
      setCurrent(json as Preview);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload gagal.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <Field name={name} label={label} hint={hint ?? `JPEG, PNG, atau WebP, maks. ${maxMb} MB.`}>
      <input type="hidden" name={name} value={current?.id ?? ''} />
      <div className="flex items-center gap-3">
        <div className="border-line bg-soft text-muted relative grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-md border border-dashed text-xs">
          {current ? (
            <Image
              src={current.thumbUrl}
              alt={`Pratinjau ${label}`}
              fill
              sizes="112px"
              unoptimized
              className="object-cover"
            />
          ) : (
            'Belum ada'
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            id={`f-${name}`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={busy}
            className={btnGhostCls}
            onClick={() => fileRef.current?.click()}
          >
            {busy ? 'Mengunggah…' : current ? 'Ganti gambar' : 'Pilih gambar'}
          </button>
          {current && !busy && !required && (
            <button type="button" className={btnGhostCls} onClick={() => setCurrent(null)}>
              Hapus
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </Field>
  );
}
