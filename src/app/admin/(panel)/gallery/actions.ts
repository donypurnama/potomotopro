'use server';

import { parseId, runForm, runMutation, safeGalleryReturn } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import { UserError } from '@/lib/errors';
import type { ActionState } from '@/lib/form';
import { galleryImageSchema } from '@/lib/validation/entities';
import {
  deleteGalleryImage,
  moveGalleryRelative,
  setGalleryStatus,
  toggleGalleryFeatured,
  toggleGalleryStatus,
  updateGalleryImage,
} from '@/services/gallery.service';

const TAGS = [T.gallery, T.media];

export async function saveGalleryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = Number(formData.get('id')) || 0;
  return runForm({
    formData,
    schema: galleryImageSchema,
    redirectTo: safeGalleryReturn(formData),
    tags: TAGS,
    run: (data, uid) => updateGalleryImage(id, data, uid),
  });
}

/** Drag-and-drop dan tombol geser: pindahkan foto `id` ke sebelum/sesudah `targetId`. */
export async function moveGalleryAction(formData: FormData) {
  return runMutation({
    redirectTo: safeGalleryReturn(formData),
    tags: TAGS,
    ok: 'moved',
    run: async () => {
      const position = formData.get('position') === 'before' ? 'before' : 'after';
      await moveGalleryRelative(parseId(formData), parseId(formData, 'targetId'), position);
    },
  });
}

export async function toggleGalleryStatusAction(formData: FormData) {
  return runMutation({
    redirectTo: safeGalleryReturn(formData),
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleGalleryStatus(parseId(formData), uid),
  });
}

export async function toggleGalleryFeaturedAction(formData: FormData) {
  return runMutation({
    redirectTo: safeGalleryReturn(formData),
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleGalleryFeatured(parseId(formData), uid),
  });
}

export async function deleteGalleryAction(formData: FormData) {
  return runMutation({
    redirectTo: safeGalleryReturn(formData),
    tags: TAGS,
    ok: 'deleted',
    run: (uid) => deleteGalleryImage(parseId(formData), uid),
  });
}

/** Publish/unpublish massal untuk foto yang dicentang (maks. 200). */
export async function bulkGalleryStatusAction(formData: FormData) {
  return runMutation({
    redirectTo: safeGalleryReturn(formData),
    tags: TAGS,
    ok: 'toggled',
    run: async (uid) => {
      const ids = formData
        .getAll('ids')
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0);
      if (ids.length === 0) throw new UserError('Pilih minimal satu foto.', undefined, 'not-found');
      await setGalleryStatus(
        ids,
        formData.get('status') === 'published' ? 'published' : 'draft',
        uid,
      );
    },
  });
}
