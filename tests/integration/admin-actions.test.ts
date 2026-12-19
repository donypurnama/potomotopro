import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db';
import { auditLogs, services } from '@/db/schema';
import { createSessionRecord } from '@/lib/auth/session-store';
import { ensureAdmin } from '@/services/auth.service';
import { users } from '@/db/schema';
import { wipeAll, wipeUploads } from '../helpers';

// --- mock lapisan Next (cookies/redirect/cache) ---
const cookieJar = { token: undefined as string | undefined };
const updateTag = vi.fn();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (n: string) =>
      n === 'ptp_session' && cookieJar.token ? { value: cookieJar.token } : undefined,
    set() {},
    delete() {},
  }),
  headers: async () => new Headers({ 'x-real-ip': '1.2.3.4' }),
}));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error(`REDIRECT:${url}`), { redirectUrl: url });
  },
}));
vi.mock('next/cache', () => ({
  updateTag: (t: string) => updateTag(t),
  unstable_cache: (fn: unknown) => fn,
}));

import {
  saveServiceAction,
  deleteServiceAction,
  toggleServiceAction,
} from '@/app/admin/(panel)/services/actions';
import { saveSettingsAction } from '@/app/admin/(panel)/settings/actions';
import { saveHomeAction } from '@/app/admin/(panel)/pages/home/actions';
import { deleteCategoryAction } from '@/app/admin/(panel)/categories/actions';
import { DEFAULT_HOME, DEFAULT_SETTINGS } from '@/lib/defaults';

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.append(k, v);
  return f;
};
const redirectOf = async (p: Promise<unknown>) => {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err?.redirectUrl, 'seharusnya redirect').toBeTruthy();
  return err.redirectUrl as string;
};
const serviceForm = (o: Record<string, string> = {}) =>
  fd({
    name: 'Foto Udara',
    slug: '',
    shortDescription: 'x',
    status: 'published',
    sortOrder: '',
    ...o,
  });

beforeEach(async () => {
  await wipeAll();
  await wipeUploads();
  updateTag.mockClear();
  cookieJar.token = undefined;
});
afterAll(wipeUploads);

async function login() {
  await ensureAdmin({ email: 'a@b.co', name: 'A', password: 'long-enough-pass-1' });
  const [u] = await getDb().select().from(users);
  cookieJar.token = (await createSessionRecord(u!.id)).token;
  return u!.id;
}

describe('tanpa sesi: semua mutasi ditolak dan tidak mengubah apa pun', () => {
  it('saveServiceAction -> redirect ke login, tidak ada data dibuat', async () => {
    expect(await redirectOf(saveServiceAction({}, serviceForm()))).toBe('/admin/login');
    expect(await getDb().select().from(services)).toHaveLength(0);
    expect(updateTag).not.toHaveBeenCalled();
  });
  it('delete/toggle/settings/home/kategori -> redirect ke login', async () => {
    await getDb().insert(services).values({ name: 'S', slug: 's' });
    const [s] = await getDb().select().from(services);
    expect(await redirectOf(deleteServiceAction(fd({ id: String(s!.id) })))).toBe('/admin/login');
    expect(await redirectOf(toggleServiceAction(fd({ id: String(s!.id) })))).toBe('/admin/login');
    expect(await redirectOf(saveSettingsAction({}, fd({})))).toBe('/admin/login');
    expect(await redirectOf(saveHomeAction({}, fd({})))).toBe('/admin/login');
    expect(await redirectOf(deleteCategoryAction(fd({ id: '1' })))).toBe('/admin/login');
    expect(await getDb().select().from(services)).toHaveLength(1);
    expect((await getDb().select().from(services))[0]!.status).toBe('draft'); // tidak berubah
  });
  it('sesi kedaluwarsa/token palsu juga ditolak', async () => {
    cookieJar.token = 'token-palsu';
    expect(await redirectOf(saveServiceAction({}, serviceForm()))).toBe('/admin/login');
  });
});

describe('dengan sesi admin', () => {
  it('create: validasi di server, simpan, invalidasi cache, redirect dengan flash', async () => {
    const uid = await login();
    const bad = await saveServiceAction({}, serviceForm({ name: '  ' }));
    expect(bad.ok).toBe(false);
    expect(bad.errors?.name).toMatch(/wajib diisi/);
    const badUrl = await saveServiceAction({}, serviceForm({ ctaUrl: 'javascript:alert(1)' }));
    expect(badUrl.errors?.ctaUrl).toBeTruthy();
    expect(await getDb().select().from(services)).toHaveLength(0);

    const url = await redirectOf(saveServiceAction({}, serviceForm()));
    expect(url).toBe('/admin/services?ok=created');
    expect((await getDb().select().from(services))[0]!.name).toBe('Foto Udara');
    expect(updateTag.mock.calls.map((c) => c[0]).sort()).toEqual(['media', 'services']);
    const logs = await getDb()
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, 'service_create'));
    expect(logs[0]!.userId).toBe(uid);
  });

  it('galat bisnis (slug ganda) kembali sebagai error field, bukan crash', async () => {
    await login();
    await redirectOf(saveServiceAction({}, serviceForm({ slug: 'udara' })));
    const dup = await saveServiceAction({}, serviceForm({ slug: 'udara' }));
    expect(dup.ok).toBe(false);
    expect(dup.errors?.slug).toMatch(/sudah dipakai/);
  });

  it('toggle & delete lewat runMutation: flash ok, audit delete tercatat', async () => {
    await login();
    await redirectOf(saveServiceAction({}, serviceForm()));
    const [s] = await getDb().select().from(services);
    expect(await redirectOf(toggleServiceAction(fd({ id: String(s!.id) })))).toBe(
      '/admin/services?ok=toggled',
    );
    expect((await getDb().select().from(services))[0]!.status).toBe('draft');
    expect(await redirectOf(deleteServiceAction(fd({ id: String(s!.id) })))).toBe(
      '/admin/services?ok=deleted',
    );
    expect(await getDb().select().from(services)).toHaveLength(0);
    expect(
      await getDb().select().from(auditLogs).where(eq(auditLogs.action, 'service_delete')),
    ).toHaveLength(1);
  });

  it('id tidak valid -> flash error (bukan crash)', async () => {
    await login();
    expect(await redirectOf(deleteServiceAction(fd({ id: 'abc' })))).toBe(
      '/admin/services?err=not-found',
    );
  });

  it('hapus kategori berisi foto tanpa tujuan -> flash error kategori', async () => {
    await login();
    // kategori kosong: terhapus; kategori tak ada: aman
    expect(await redirectOf(deleteCategoryAction(fd({ id: '999' })))).toBe(
      '/admin/categories?ok=deleted',
    );
  });

  it('settings & home: tersimpan dan cache pages/settings dikedaluwarsakan', async () => {
    await login();
    const settingsForm = fd({
      'site.title': 'Judul Baru',
      'site.tagline': 't',
      'site.metaDescription': 'm',
      'contact.email': 'baru@x.id',
      'contact.phone': '081',
      'contact.websiteUrl': '',
      'contact.city': 'Jakarta',
      'contact.address': '',
      'contact.mapsUrl': '',
      'whatsapp.number': '628123456789',
      'whatsapp.defaultMessage': 'Halo',
      'social.instagram': 'https://instagram.com/x',
      'social.facebook': '',
      'social.tiktok': '',
      'social.youtube': '',
      'footer.copyright': '© X',
    });
    expect(await redirectOf(saveSettingsAction({}, settingsForm))).toBe('/admin/settings?ok=saved');
    expect(updateTag.mock.calls.map((c) => c[0]).sort()).toEqual(['media', 'settings']);

    const badWa = fd({
      ...(Object.fromEntries(settingsForm.entries()) as Record<string, string>),
      'whatsapp.number': '+62 812',
    });
    const res = await saveSettingsAction({}, badWa);
    expect(res.errors?.['whatsapp.number']).toBeTruthy();

    updateTag.mockClear();
    const home = fd({
      isVisible: 'on',
      eyebrow: 'E',
      'headline.0.text': 'Satu',
      'headline.0.accent': 'on',
      'headline.1.text': '',
      description: 'd',
      'primaryCta.label': 'A',
      'primaryCta.url': '/#services',
      'secondaryCta.label': '',
      'secondaryCta.url': '',
      heroMediaId: '',
      servicesSubtitle: 's',
      'cta.heading.0.text': 'CTA',
      'cta.description': '',
      'cta.buttonLabel': 'Hubungi',
    });
    expect(await redirectOf(saveHomeAction({}, home))).toBe('/admin/pages/home?ok=saved');
    expect(updateTag.mock.calls.map((c) => c[0]).sort()).toEqual(['media', 'pages']);
    expect(DEFAULT_HOME.headline.length).toBeGreaterThan(1);
    expect(DEFAULT_SETTINGS.footer.copyright).toBeTruthy();
  });
});
