'use client';

import Image from 'next/image';
import Link from 'next/link';
import { startTransition, useRef, useState } from 'react';
import { computeMove } from '@/lib/admin/gallery-order';
import { formatBytes } from '@/lib/utils';
import type { AdminGalleryItem } from '@/services/gallery.service';
import { ConfirmDialog } from './confirm-dialog';
import { btnGhostCls, btnPrimaryCls } from './styles';

type ServerAction = (formData: FormData) => void | Promise<void>;

/**
 * Grid foto admin: pilih (bulk publish/unpublish), geser lewat drag-and-drop ATAU tombol ◀ ▶
 * (tombol = alternatif keyboard/sentuh), publish, featured, edit, hapus.
 */
export function GalleryGrid({
  items,
  returnTo,
  actions,
}: {
  items: AdminGalleryItem[];
  /** URL daftar saat ini (dengan filter) agar kembali ke halaman yang sama setelah aksi. */
  returnTo: string;
  actions: {
    move: ServerAction;
    toggleStatus: ServerAction;
    toggleFeatured: ServerAction;
    remove: ServerAction;
    bulkStatus: ServerAction;
  };
}) {
  const [order, setOrder] = useState(items.map((i) => i.id));
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  // Sumber drag disimpan di ref juga: event dragover/drop bisa datang sebelum state sempat dirender.
  const dragRef = useRef<number | null>(null);
  const byId = new Map(items.map((i) => [i.id, i]));
  const list = order.map((id) => byId.get(id)!).filter(Boolean);

  function submitMove(id: number, targetId: number, position: 'before' | 'after') {
    const fd = new FormData();
    fd.set('id', String(id));
    fd.set('targetId', String(targetId));
    fd.set('position', position);
    fd.set('returnTo', returnTo);
    startTransition(() => actions.move(fd));
  }

  function onDrop(targetId: number) {
    const id = dragRef.current;
    dragRef.current = null;
    setDragId(null);
    setOverId(null);
    if (id === null || id === targetId) return;
    const position = order.indexOf(id) < order.indexOf(targetId) ? 'after' : 'before';
    const next = computeMove(order, id, targetId, position);
    if (!next) return;
    setOrder(next); // optimistis; server menyimpan lalu halaman dimuat ulang
    submitMove(id, targetId, position);
  }

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          className={btnGhostCls}
          onClick={() => setSelected(new Set(list.map((i) => i.id)))}
        >
          Pilih semua di halaman
        </button>
        {selected.size > 0 && (
          <>
            <button type="button" className={btnGhostCls} onClick={() => setSelected(new Set())}>
              Batal pilih
            </button>
            <form action={actions.bulkStatus} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="returnTo" value={returnTo} />
              {[...selected].map((id) => (
                <input key={id} type="hidden" name="ids" value={id} />
              ))}
              <span className="font-semibold" role="status">
                {selected.size} foto dipilih
              </span>
              <button type="submit" name="status" value="published" className={btnPrimaryCls}>
                Publish terpilih
              </button>
              <button type="submit" name="status" value="draft" className={btnGhostCls}>
                Unpublish terpilih
              </button>
            </form>
          </>
        )}
        <span className="text-muted ml-auto text-xs">
          Seret kartu untuk mengubah urutan, atau pakai tombol ◀ ▶.
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {list.map((item, i) => {
          const prev = list[i - 1];
          const next = list[i + 1];
          const isSelected = selected.has(item.id);
          return (
            <li
              key={item.id}
              draggable
              onDragStart={(e) => {
                dragRef.current = item.id;
                setDragId(item.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(item.id));
              }}
              onDragEnd={() => {
                dragRef.current = null;
                setDragId(null);
                setOverId(null);
              }}
              onDragOver={(e) => {
                if (dragRef.current === null) return;
                e.preventDefault();
                setOverId(item.id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                onDrop(item.id);
              }}
              data-photo-id={item.id}
              className={`overflow-hidden rounded-lg border bg-white shadow-sm ${dragId === item.id ? 'opacity-40' : ''} ${overId === item.id && dragId !== item.id ? 'border-brand-strong ring-brand/40 ring-2' : isSelected ? 'border-brand-strong' : 'border-line'}`}
            >
              <div className="bg-soft relative aspect-[4/3] cursor-grab">
                <Image
                  src={item.thumbUrl}
                  alt={item.title}
                  fill
                  sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw"
                  unoptimized
                  draggable={false}
                  className="object-cover"
                />
                <label className="absolute top-2 left-2 grid h-7 w-7 cursor-pointer place-items-center rounded bg-white/90 shadow">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggle(item.id)}
                    aria-label={`Pilih ${item.title}`}
                    className="h-4 w-4 accent-[#d91a2b]"
                  />
                </label>
                <div className="absolute top-2 right-2 flex gap-1">
                  {item.isFeatured && (
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-black">
                      ★ Featured
                    </span>
                  )}
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${item.status === 'published' ? 'bg-green-600 text-white' : 'bg-black/70 text-white'}`}
                  >
                    {item.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </div>
              </div>
              <div className="space-y-2 p-3">
                <p className="truncate text-sm font-bold" title={item.title}>
                  {item.title}
                </p>
                <p className="text-muted text-xs">
                  {item.categoryName ?? 'Tanpa kategori'} · {item.width}×{item.height} ·{' '}
                  {formatBytes(item.fileSize)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <form action={actions.move}>
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="targetId" value={prev?.id ?? ''} />
                    <input type="hidden" name="position" value="before" />
                    <button
                      type="submit"
                      disabled={!prev}
                      className={btnGhostCls}
                      aria-label={`Geser ke kiri: ${item.title}`}
                    >
                      ◀
                    </button>
                  </form>
                  <form action={actions.move}>
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="targetId" value={next?.id ?? ''} />
                    <input type="hidden" name="position" value="after" />
                    <button
                      type="submit"
                      disabled={!next}
                      className={btnGhostCls}
                      aria-label={`Geser ke kanan: ${item.title}`}
                    >
                      ▶
                    </button>
                  </form>
                  <form action={actions.toggleStatus}>
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className={btnGhostCls}>
                      {item.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                  </form>
                  <form action={actions.toggleFeatured}>
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <input type="hidden" name="id" value={item.id} />
                    <button
                      type="submit"
                      className={btnGhostCls}
                      aria-pressed={item.isFeatured}
                      aria-label={`${item.isFeatured ? 'Hapus tanda' : 'Tandai'} featured: ${item.title}`}
                    >
                      {item.isFeatured ? '★' : '☆'}
                    </button>
                  </form>
                  <Link
                    href={`/admin/gallery/${item.id}/edit?returnTo=${encodeURIComponent(returnTo)}`}
                    className={btnGhostCls}
                  >
                    Edit
                  </Link>
                  <ConfirmDialog
                    title={`Hapus “${item.title}”?`}
                    message="Foto dan semua file turunannya akan dihapus permanen dari server. Tindakan ini tidak dapat dibatalkan."
                    action={actions.remove}
                    hidden={{ id: item.id, returnTo }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
