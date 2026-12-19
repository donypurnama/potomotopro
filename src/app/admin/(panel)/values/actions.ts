'use server';

import { parseDir, parseId, runForm, runMutation } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { coreValueSchema } from '@/lib/validation/entities';
import {
  createCoreValue,
  deleteCoreValue,
  moveCoreValue,
  toggleCoreValueActive,
  updateCoreValue,
} from '@/services/content.service';

const BASE = '/admin/values';
const TAGS = [T.coreValues];

export async function saveValueAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = Number(formData.get('id')) || 0;
  return runForm({
    formData,
    schema: coreValueSchema,
    redirectTo: BASE,
    tags: TAGS,
    ok: id ? 'saved' : 'created',
    run: async (data, uid) => {
      if (id) await updateCoreValue(id, data, uid);
      else await createCoreValue(data, uid);
    },
  });
}
export async function moveValueAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'moved',
    run: () => moveCoreValue(parseId(formData), parseDir(formData)),
  });
}
export async function toggleValueAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleCoreValueActive(parseId(formData), uid),
  });
}
export async function deleteValueAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'deleted',
    run: (uid) => deleteCoreValue(parseId(formData), uid),
  });
}
