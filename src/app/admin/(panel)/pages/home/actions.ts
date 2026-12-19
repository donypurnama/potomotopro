'use server';

import { runForm } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { homeContentSchema } from '@/lib/validation/content';
import { savePage } from '@/services/content.service';

export async function saveHomeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runForm({
    formData,
    schema: homeContentSchema,
    redirectTo: '/admin/pages/home',
    tags: [T.pages, T.media],
    run: (data, uid) => savePage('home', data, uid),
  });
}
