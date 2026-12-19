'use client';

import { createContext, startTransition, useActionState, useContext } from 'react';
import type { ActionState } from '@/lib/form';
import { btnPrimaryCls } from './styles';

const ErrorsContext = createContext<Record<string, string>>({});

/**
 * Form untuk Server Action dengan error per field. Dikirim lewat onSubmit (bukan prop `action`)
 * agar React tidak mereset isian saat validasi gagal.
 */
export function ActionForm({
  action,
  children,
  submitLabel = 'Simpan',
  cancelHref,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  cancelHref?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <ErrorsContext.Provider value={state.errors ?? {}}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => formAction(fd));
        }}
        className="space-y-4"
      >
        {state.ok === false && state.message && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.message}
          </p>
        )}
        {children}
        <div className="flex items-center gap-3 pt-1">
          <button type="submit" disabled={pending} className={btnPrimaryCls}>
            {pending ? 'Menyimpan…' : submitLabel}
          </button>
          {cancelHref && (
            <a href={cancelHref} className="text-muted text-sm font-semibold hover:underline">
              Batal
            </a>
          )}
        </div>
      </form>
    </ErrorsContext.Provider>
  );
}

/** Label + hint + pesan error untuk satu field (`name` = kunci error). Input diberi `id="f-<name>"`. */
export function Field({
  name,
  label,
  hint,
  required,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  const error = useContext(ErrorsContext)[name];
  return (
    <div>
      <label htmlFor={`f-${name}`} className="mb-1 block text-sm font-semibold">
        {label}
        {required && <span className="text-brand-strong"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-muted mt-1 text-xs">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Pesan error untuk kunci yang tidak punya input tunggal (mis. grup baris headline). */
export function FieldError({ name }: { name: string }) {
  const error = useContext(ErrorsContext)[name];
  if (!error) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
      {error}
    </p>
  );
}
