import { sql } from 'drizzle-orm';
import type { z } from 'zod';
import { getDb } from '@/db';
import { settings } from '@/db/schema';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { settingsSchemas, type SettingKey } from '@/lib/validation/content';
import { parseOrDefault } from '@/lib/validation/parse';
import { logAudit } from './audit.service';
import { assertMediaExist, deleteMediaIfUnused } from './media.service';

export type AllSettings = { [K in SettingKey]: z.infer<(typeof settingsSchemas)[K]> };

export async function getAllSettings(): Promise<AllSettings> {
  const rows = await getDb().select().from(settings);
  const byKey = new Map(rows.map((r) => [r.settingKey, r.value]));
  const out: Partial<AllSettings> = {};
  for (const key of Object.keys(settingsSchemas) as SettingKey[]) {
    // @ts-expect-error — penugasan per-kunci; tipe gabungan tidak dapat dipersempit TypeScript
    out[key] = parseOrDefault(
      settingsSchemas[key],
      byKey.get(key),
      DEFAULT_SETTINGS[key],
      `settings.${key}`,
    );
  }
  return out as AllSettings;
}

export async function saveAllSettings(values: AllSettings, userId?: number): Promise<void> {
  const previous = await getAllSettings();
  const mediaIds = [values.site.logoMediaId, values.site.faviconMediaId, values.site.ogMediaId];
  await assertMediaExist(mediaIds, 'site.logoMediaId');

  await getDb().transaction(async (tx) => {
    for (const key of Object.keys(settingsSchemas) as SettingKey[]) {
      await tx
        .insert(settings)
        .values({ settingKey: key, value: values[key] })
        .onDuplicateKeyUpdate({ set: { value: sql`VALUES(value)` } });
    }
  });
  await logAudit({ action: 'settings_update', userId, entity: 'settings' });

  const old = [previous.site.logoMediaId, previous.site.faviconMediaId, previous.site.ogMediaId];
  for (const id of old) if (id && !mediaIds.includes(id)) await deleteMediaIfUnused(id, userId);
}
