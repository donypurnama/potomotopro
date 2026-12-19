'use server';

import { runForm } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { aboutContentSchema } from '@/lib/validation/content';
import { savePage } from '@/services/content.service';

export async function saveAboutAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runForm({
    formData,
    schema: aboutContentSchema,
    redirectTo: '/admin/pages/about',
    tags: [T.pages, T.media],
    run: (data, uid) => savePage('about', data, uid),
  });
}
