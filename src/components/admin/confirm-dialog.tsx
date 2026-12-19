'use client';

import { useRef } from 'react';
import { btnDangerCls, btnGhostCls } from './styles';

/** Konfirmasi aksi destruktif. Form di dalam dialog memanggil Server Action langsung. */
export function ConfirmDialog({
  triggerLabel = 'Hapus',
  title,
  message,
  confirmLabel = 'Ya, hapus',
  action,
  hidden,
  children,
}: {
  triggerLabel?: string;
  title: string;
  message: string;
  confirmLabel?: string;
  action: (formData: FormData) => void | Promise<void>;
  hidden: Record<string, string | number>;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={btnDangerCls} onClick={() => ref.current?.showModal()}>
        {triggerLabel}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="confirm-title"
        className="m-auto w-[min(92vw,440px)] rounded-xl p-0 shadow-xl backdrop:bg-black/50"
      >
        <form action={action} className="space-y-4 p-6">
          {Object.entries(hidden).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <h2 id="confirm-title" className="text-lg font-black">
            {title}
          </h2>
          <p className="text-sm text-[#333]">{message}</p>
          {children}
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhostCls} onClick={() => ref.current?.close()}>
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center rounded-md bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
