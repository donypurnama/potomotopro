import { describe, expect, it } from 'vitest';
import { computeMove, titleFromFilename } from '@/lib/admin/gallery-order';
import { galleryImageSchema, uploadOptionsSchema } from '@/lib/validation/entities';
import { safeGalleryReturn, withParam } from '@/lib/admin/action';

describe('computeMove', () => {
  const ids = [1, 2, 3, 4, 5];
  it('memindah ke sebelum/sesudah target (maju dan mundur)', () => {
    expect(computeMove(ids, 4, 2, 'before')).toEqual([1, 4, 2, 3, 5]);
    expect(computeMove(ids, 1, 4, 'after')).toEqual([2, 3, 4, 1, 5]);
    expect(computeMove(ids, 5, 1, 'before')).toEqual([5, 1, 2, 3, 4]);
    expect(computeMove(ids, 1, 5, 'after')).toEqual([2, 3, 4, 5, 1]);
  });
  it('null bila tidak ada perubahan atau id tidak valid', () => {
    expect(computeMove(ids, 2, 3, 'before')).toBeNull(); // sudah tepat di sebelum 3
    expect(computeMove(ids, 3, 2, 'after')).toBeNull();
    expect(computeMove(ids, 2, 2, 'before')).toBeNull();
    expect(computeMove(ids, 99, 2, 'before')).toBeNull();
    expect(computeMove(ids, 2, 99, 'before')).toBeNull();
  });
  it('tidak memutasi input', () => {
    const copy = [...ids];
    computeMove(ids, 4, 2, 'before');
    expect(ids).toEqual(copy);
  });
});

describe('titleFromFilename', () => {
  it.each([
    ['IMG_2041-final_edit.JPG', 'IMG 2041 final edit'],
    ['pernikahan.andi.webp', 'pernikahan.andi'],
    ['.png', 'Foto'],
    ['   ', 'Foto'],
    ['a'.repeat(300) + '.jpg', 'a'.repeat(200)],
  ])('%s -> %s', (input, out) => expect(titleFromFilename(input)).toBe(out));
});

describe('galleryImageSchema & uploadOptionsSchema', () => {
  const base = {
    title: 'Judul',
    caption: '',
    altText: '',
    categoryId: '',
    projectDate: '',
    status: 'draft',
    mediaId: '',
  };
  it('menormalkan field form', () => {
    expect(
      galleryImageSchema.parse({
        ...base,
        categoryId: '3',
        isFeatured: 'on',
        projectDate: '2026-02-28',
        mediaId: '9',
      }),
    ).toMatchObject({
      categoryId: 3,
      isFeatured: true,
      projectDate: '2026-02-28',
      mediaId: 9,
    });
    expect(galleryImageSchema.parse({ ...base, categoryId: 'none' }).categoryId).toBeNull();
  });
  it('menolak judul kosong, tanggal mustahil, status/kategori tidak valid', () => {
    expect(galleryImageSchema.safeParse({ ...base, title: ' ' }).success).toBe(false);
    expect(galleryImageSchema.safeParse({ ...base, projectDate: '2026-02-30' }).success).toBe(
      false,
    );
    expect(galleryImageSchema.safeParse({ ...base, projectDate: '28/02/2026' }).success).toBe(
      false,
    );
    expect(galleryImageSchema.safeParse({ ...base, status: 'hapus' }).success).toBe(false);
    expect(galleryImageSchema.safeParse({ ...base, categoryId: 'abc' }).success).toBe(false);
  });
  it('opsi upload: status tidak valid jatuh ke draft', () => {
    expect(uploadOptionsSchema.parse({ categoryId: null, status: 'x' }).status).toBe('draft');
    expect(uploadOptionsSchema.parse({ categoryId: '2', status: 'published' })).toEqual({
      categoryId: 2,
      status: 'published',
    });
  });
});

describe('redirect aman', () => {
  const fd = (v: string) => {
    const f = new FormData();
    f.set('returnTo', v);
    return f;
  };
  it('safeGalleryReturn hanya menerima daftar gallery (cegah open redirect)', () => {
    expect(safeGalleryReturn(fd('/admin/gallery?status=draft&page=2'))).toBe(
      '/admin/gallery?status=draft&page=2',
    );
    expect(safeGalleryReturn(fd('/admin/gallery'))).toBe('/admin/gallery');
    for (const bad of [
      'https://evil.com',
      '//evil.com',
      '/admin/settings',
      '/admin/gallery/../settings',
      '/admin/gallery?x=<script>',
      'javascript:alert(1)',
      '',
    ]) {
      expect(safeGalleryReturn(fd(bad)), bad).toBe('/admin/gallery');
    }
  });
  it('withParam menambah ? atau &', () => {
    expect(withParam('/a', 'ok', 'saved')).toBe('/a?ok=saved');
    expect(withParam('/a?x=1', 'err', 'in use')).toBe('/a?x=1&err=in%20use');
  });
});
