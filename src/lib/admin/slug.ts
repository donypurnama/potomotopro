import { UserError } from '@/lib/errors';
import { slugify } from '@/lib/utils';

/**
 * Slug dari admin: harus unik (galat bila bentrok).
 * Slug otomatis dari nama: bila bentrok ditambah -2, -3, ...
 */
export async function resolveSlug(opts: {
  provided: string;
  name: string;
  exists: (slug: string) => Promise<boolean>;
}): Promise<string> {
  if (opts.provided) {
    if (await opts.exists(opts.provided))
      throw new UserError('Slug sudah dipakai. Gunakan slug lain.', 'slug');
    return opts.provided;
  }
  const base = slugify(opts.name) || 'item';
  let candidate = base;
  for (let i = 2; await opts.exists(candidate); i++) candidate = `${base}-${i}`;
  return candidate;
}
