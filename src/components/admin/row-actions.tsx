import Link from 'next/link';
import { ConfirmDialog } from './confirm-dialog';
import { btnGhostCls } from './styles';

type ServerAction = (formData: FormData) => void | Promise<void>;

/** Tombol baris daftar: geser, ubah aktif/publish, edit, hapus (dengan konfirmasi). */
export function RowActions({
  id,
  basePath,
  name,
  move,
  toggle,
  remove,
  toggleLabel,
  deleteMessage,
  deleteExtra,
}: {
  id: number;
  basePath: string;
  name: string;
  move: ServerAction;
  toggle: ServerAction;
  remove: ServerAction;
  toggleLabel: string;
  deleteMessage?: string;
  deleteExtra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {(['up', 'down'] as const).map((dir) => (
        <form key={dir} action={move}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="dir" value={dir} />
          <button
            type="submit"
            className={btnGhostCls}
            aria-label={`Geser ${dir === 'up' ? 'ke atas' : 'ke bawah'}: ${name}`}
          >
            {dir === 'up' ? '↑' : '↓'}
          </button>
        </form>
      ))}
      <form action={toggle}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className={btnGhostCls}>
          {toggleLabel}
        </button>
      </form>
      <Link href={`${basePath}?edit=${id}#form`} className={btnGhostCls}>
        Edit
      </Link>
      <ConfirmDialog
        title={`Hapus “${name}”?`}
        message={deleteMessage ?? 'Data akan dihapus permanen dan tidak dapat dikembalikan.'}
        action={remove}
        hidden={{ id }}
      >
        {deleteExtra}
      </ConfirmDialog>
    </div>
  );
}
