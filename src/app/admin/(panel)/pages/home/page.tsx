import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin/action-form';
import { CheckboxField, TextAreaField, TextField } from '@/components/admin/fields';
import { Flash, type FlashParams } from '@/components/admin/flash';
import { LineRows } from '@/components/admin/line-rows';
import { MediaPicker } from '@/components/admin/media-picker';
import { PageHeader } from '@/components/admin/page-header';
import { cardCls } from '@/components/admin/styles';
import { pickerInitial } from '@/components/admin/thumb';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { getHomeContent } from '@/services/content.service';
import { getMediaMap } from '@/services/media.service';
import { saveHomeAction } from './actions';

export const metadata: Metadata = { title: 'Halaman Home' };

export default async function HomeEditorPage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const h = await getHomeContent();
  const media = await getMediaMap([h.heroMediaId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Halaman Home"
        description="Hero di bagian atas dan ajakan (CTA) di bagian bawah halaman utama."
      />
      <Flash ok={sp.ok} err={sp.err} />
      <ActionForm action={saveHomeAction} submitLabel="Simpan perubahan">
        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Hero</h2>
          <CheckboxField name="isVisible" label="Tampilkan hero" defaultChecked={h.isVisible} />
          <TextField
            name="eyebrow"
            label="Eyebrow (teks kecil di atas judul)"
            defaultValue={h.eyebrow}
            maxLength={160}
          />
          <LineRows
            name="headline"
            label="Headline"
            rows={4}
            lines={h.headline}
            hint="Tiap baris tampil di baris baru. Centang “Merah” untuk menekankan baris."
          />
          <TextAreaField
            name="description"
            label="Deskripsi singkat"
            defaultValue={h.description}
            maxLength={400}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="primaryCta.label"
              label="Tombol utama: teks"
              defaultValue={h.primaryCta.label}
              maxLength={60}
            />
            <TextField
              name="primaryCta.url"
              label="Tombol utama: URL"
              defaultValue={h.primaryCta.url}
              hint="/#services, /gallery, atau https://…"
            />
            <TextField
              name="secondaryCta.label"
              label="Tombol kedua (Showreel): teks"
              defaultValue={h.secondaryCta.label}
              maxLength={60}
            />
            <TextField
              name="secondaryCta.url"
              label="Tombol kedua: URL video"
              defaultValue={h.secondaryCta.url}
              hint="Link YouTube/Vimeo. Kosong = tombol tidak ditampilkan."
            />
          </div>
          <MediaPicker
            name="heroMediaId"
            label="Gambar latar hero"
            initial={pickerInitial(h.heroMediaId ? media[h.heroMediaId] : null)}
            maxMb={getEnv().MAX_UPLOAD_SIZE_MB}
            hint="Disarankan foto lebar (landscape), minimal 1600 px. Kosong = latar gradien."
          />
        </section>

        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Bagian Services</h2>
          <TextField
            name="servicesSubtitle"
            label="Subjudul"
            defaultValue={h.servicesSubtitle}
            maxLength={200}
          />
        </section>

        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Ajakan kontak (CTA)</h2>
          <LineRows name="cta.heading" label="Judul" rows={3} lines={h.cta.heading} />
          <TextAreaField
            name="cta.description"
            label="Deskripsi"
            defaultValue={h.cta.description}
            maxLength={300}
          />
          <TextField
            name="cta.buttonLabel"
            label="Teks tombol WhatsApp"
            required
            defaultValue={h.cta.buttonLabel}
            maxLength={60}
            hint="Tombol membuka WhatsApp ke nomor di menu Pengaturan."
          />
        </section>
      </ActionForm>
    </div>
  );
}
