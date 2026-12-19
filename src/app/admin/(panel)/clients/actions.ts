'use server';

import { parseDir, parseId, runForm, runMutation } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { clientSchema } from '@/lib/validation/entities';
import {
  createClient,
  deleteClient,
  moveClient,
  toggleClientActive,
  updateClient,
} from '@/services/client.service';

const BASE = '/admin/clients';
const TAGS = [T.clients, T.media];

export async function saveClientAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = Number(formData.get('id')) || 0;
  return runForm({
    formData,
    schema: clientSchema,
    redirectTo: BASE,
    tags: TAGS,
    ok: id ? 'saved' : 'created',
    run: async (data, uid) => {
      if (id) await updateClient(id, data, uid);
      else await createClient(data, uid);
    },
  });
}

export async function moveClientAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'moved',
    run: () => moveClient(parseId(formData), parseDir(formData)),
  });
}
export async function toggleClientAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'toggled',
    run: (uid) => toggleClientActive(parseId(formData), uid),
  });
}
export async function deleteClientAction(formData: FormData) {
  return runMutation({
    redirectTo: BASE,
    tags: TAGS,
    ok: 'deleted',
    run: (uid) => deleteClient(parseId(formData), uid),
  });
}
