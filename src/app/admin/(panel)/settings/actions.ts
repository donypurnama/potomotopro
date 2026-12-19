'use server';

import { z } from 'zod';
import { runForm } from '@/lib/admin/action';
import { CACHE_TAGS as T } from '@/lib/cache-tags';
import type { ActionState } from '@/lib/form';
import { settingsSchemas } from '@/lib/validation/content';
import { saveAllSettings } from '@/services/settings.service';

const settingsFormSchema = z.object(settingsSchemas);

export async function saveSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runForm({
    formData,
    schema: settingsFormSchema,
    redirectTo: '/admin/settings',
    tags: [T.settings, T.media],
    run: (data, uid) => saveAllSettings(data, uid),
  });
}
