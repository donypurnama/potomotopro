'use server';

import { parseDir, parseId, runForm, runMutation } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { categorySchema } from '@/lib/validation/entities';
import {
  createCategory,
  deleteCategory,
  moveCategory,
  toggleCategoryActive,
  updateCategory,
} from '@/services/category.service';

const BASE = '/admin/categories';
const TAGS = [T.gallery, T.media];

export async function saveCategoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = Number(formData.get('id')) || 0;
  return runForm({
    formData,
    schema: categorySchema,
    redirectTo: BASE,
    tags: TAGS,
    ok: id ? 'saved' : 'created',
    run: async (data, uid) => {
      if (id) await updateCategory(id, data, uid);
      else await createCategory(data, uid);
    },
  });
}
export async function moveCategoryAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'moved',
    run: () => moveCategory(parseId(formData), parseDir(formData)),
  });
}
export async function toggleCategoryAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleCategoryActive(parseId(formData), uid),
  });
}
/** `moveTo`: id kategori tujuan, 'none' = tanpa kategori, kosong = tidak ada tujuan (ditolak bila kategori berisi foto). */
export async function deleteCategoryAction(formData: FormData) {
  const raw = String(formData.get('moveTo') ?? '');
  const moveTo = raw === 'none' ? 'none' : raw === '' ? null : Number(raw);
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'deleted',
    run: (uid) => deleteCategory(parseId(formData), Number.isNaN(moveTo) ? null : moveTo, uid),
  });
}
