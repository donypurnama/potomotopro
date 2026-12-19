'use server';

import { parseDir, parseId, runForm, runMutation } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { serviceSchema } from '@/lib/validation/entities';
import {
  createService,
  deleteService,
  moveService,
  toggleServiceStatus,
  updateService,
} from '@/services/service.service';

const BASE = '/admin/services';
const TAGS = [T.services, T.media];

export async function saveServiceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = Number(formData.get('id')) || 0;
  return runForm({
    formData,
    schema: serviceSchema,
    redirectTo: BASE,
    tags: TAGS,
    ok: id ? 'saved' : 'created',
    run: async (data, uid) => {
      if (id) await updateService(id, data, uid);
      else await createService(data, uid);
    },
  });
}

export async function moveServiceAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'moved',
    run: () => moveService(parseId(formData), parseDir(formData)),
  });
}
export async function toggleServiceAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleServiceStatus(parseId(formData), uid),
  });
}
export async function deleteServiceAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'deleted',
    run: (uid) => deleteService(parseId(formData), uid),
  });
}
