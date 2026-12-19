import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { TextAreaField, TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { MediaPicker } from '@/components/admin/media-picker';
import { PageHeader } from '@/components/admin/page-header';
import { cardCls } from '@/components/admin/styles';
import { pickerInitial } from '@/components/admin/thumb';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { getMediaMap } from '@/services/media.service';
import { getAllSettings } from '@/services/settings.service';
import { saveSettingsAction } from './actions';

export const metadata: Metadata = { title: 'Pengaturan' };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const s = await getAllSettings();
  const media = await getMediaMap([s.site.logoMediaId, s.site.faviconMediaId, s.site.ogMediaId]);
  const maxMb = getEnv().MAX_UPLOAD_SIZE_MB;
  const pick = (id: number | null) => pickerInitial(id ? media[id] : null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Website"
        description="Identitas situs, kontak, WhatsApp, dan media sosial. Perubahan langsung tampil di website."
      />
      <Flash ok={sp.ok} err={sp.err} />
      <ActionForm action={saveSettingsAction} submitLabel="Simpan pengaturan">
        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Situs &amp; SEO</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="site.title"
              label="Judul situs"
              required
              defaultValue={s.site.title}
              maxLength={160}
              hint="Tampil di tab browser dan hasil pencarian."
            />
            <TextField
              name="site.tagline"
              label="Tagline logo"
              defaultValue={s.site.tagline}
              maxLength={200}
              hint="Teks kecil di bawah nama pada logo teks."
            />
          </div>
          <TextAreaField
            name="site.metaDescription"
            label="Meta description default"
            defaultValue={s.site.metaDescription}
            maxLength={320}
            hint="Ringkasan untuk mesin pencari (±150 karakter ideal)."
          />
          <div className="grid gap-4 md:grid-cols-3">
            <MediaPicker
              name="site.logoMediaId"
              label="Logo"
              initial={pick(s.site.logoMediaId)}
              maxMb={maxMb}
              hint="Kosong = logo teks POTOMOTOPRO."
            />
            <MediaPicker
              name="site.faviconMediaId"
              label="Favicon"
              initial={pick(s.site.faviconMediaId)}
              maxMb={maxMb}
              hint="Gambar persegi."
            />
            <MediaPicker
              name="site.ogMediaId"
              label="Gambar Open Graph"
              initial={pick(s.site.ogMediaId)}
              maxMb={maxMb}
              hint="Pratinjau saat dibagikan (disarankan 1200×630)."
            />
          </div>
        </section>

        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Kontak</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="contact.email"
              label="Email"
              type="email"
              defaultValue={s.contact.email}
            />
            <TextField
              name="contact.phone"
              label="Telepon"
              defaultValue={s.contact.phone}
              maxLength={40}
            />
            <TextField
              name="contact.websiteUrl"
              label="Website"
              defaultValue={s.contact.websiteUrl}
              placeholder="https://…"
            />
            <TextField
              name="contact.city"
              label="Kota / area layanan"
              defaultValue={s.contact.city}
              maxLength={120}
            />
          </div>
          <TextAreaField
            name="contact.address"
            label="Alamat"
            defaultValue={s.contact.address}
            maxLength={400}
          />
          <TextField
            name="contact.mapsUrl"
            label="Link Google Maps (opsional)"
            defaultValue={s.contact.mapsUrl}
            placeholder="https://maps.google.com/…"
            hint="Jika diisi, alamat di footer menjadi tautan ke peta."
          />
        </section>

        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">WhatsApp</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="whatsapp.number"
              label="Nomor WhatsApp"
              required
              defaultValue={s.whatsapp.number}
              hint="Format internasional tanpa + / spasi. Contoh: 6281181128000"
            />
            <TextAreaField
              name="whatsapp.defaultMessage"
              label="Pesan awal"
              defaultValue={s.whatsapp.defaultMessage}
              rows={2}
              maxLength={300}
              hint="Terisi otomatis saat pengunjung membuka WhatsApp."
            />
          </div>
        </section>

        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Media sosial</h2>
          <p className="text-muted text-sm">
            Kosongkan yang tidak dipakai; ikon hanya muncul bila URL diisi.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="social.instagram"
              label="Instagram"
              defaultValue={s.social.instagram}
              placeholder="https://instagram.com/…"
            />
            <TextField
              name="social.facebook"
              label="Facebook"
              defaultValue={s.social.facebook}
              placeholder="https://facebook.com/…"
            />
            <TextField
              name="social.tiktok"
              label="TikTok"
              defaultValue={s.social.tiktok}
              placeholder="https://tiktok.com/@…"
            />
            <TextField
              name="social.youtube"
              label="YouTube"
              defaultValue={s.social.youtube}
              placeholder="https://youtube.com/@…"
            />
          </div>
        </section>

        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Footer</h2>
          <TextField
            name="footer.copyright"
            label="Teks copyright"
            defaultValue={s.footer.copyright}
            maxLength={200}
          />
        </section>
      </ActionForm>
    </div>
  );
}
