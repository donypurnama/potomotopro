'use server';

import { parseDir, parseId, runForm, runMutation } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { statSchema } from '@/lib/validation/entities';
import {
  createStat,
  deleteStat,
  moveStat,
  toggleStatActive,
  updateStat,
} from '@/services/content.service';

const BASE = '/admin/stats';
const TAGS = [T.statistics];

export async function saveStatAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = Number(formData.get('id')) || 0;
  return runForm({
    formData,
    schema: statSchema,
    redirectTo: BASE,
    tags: TAGS,
    ok: id ? 'saved' : 'created',
    run: async (data, uid) => {
      if (id) await updateStat(id, data, uid);
      else await createStat(data, uid);
    },
  });
}
export async function moveStatAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'moved',
    run: () => moveStat(parseId(formData), parseDir(formData)),
  });
}
export async function toggleStatAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleStatActive(parseId(formData), uid),
  });
}
export async function deleteStatAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'deleted',
    run: (uid) => deleteStat(parseId(formData), uid),
  });
}
