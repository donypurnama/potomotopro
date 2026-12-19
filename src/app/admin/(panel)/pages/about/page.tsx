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
import { getAboutContent } from '@/services/content.service';
import { getMediaMap } from '@/services/media.service';
import { saveAboutAction } from './actions';

export const metadata: Metadata = { title: 'Halaman About' };

export default async function AboutEditorPage({
  searchParams,
}: {
  searchParams: Promise<FlashParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const a = await getAboutContent();
  const media = await getMediaMap([a.photoMediaId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Halaman About"
        description="Profil perusahaan, Vision, dan Mission pada halaman utama."
      />
      <Flash ok={sp.ok} err={sp.err} />
      <ActionForm action={saveAboutAction} submitLabel="Simpan perubahan">
        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-black">Profil</h2>
          <TextField name="title" label="Judul" required defaultValue={a.title} maxLength={120} />
          <TextAreaField
            name="body"
            label="Deskripsi"
            defaultValue={a.body}
            rows={5}
            maxLength={2000}
          />
          <TextField
            name="highlightYears"
            label="Teks yang disorot merah"
            defaultValue={a.highlightYears}
            maxLength={40}
            hint="Harus sama persis dengan potongan kata di deskripsi, mis. “25 years”."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="readMoreLabel"
              label="Tombol: teks"
              defaultValue={a.readMoreLabel}
              maxLength={60}
            />
            <TextField
              name="readMoreUrl"
              label="Tombol: URL"
              defaultValue={a.readMoreUrl}
              hint="Kosongkan teks/URL untuk menyembunyikan tombol."
            />
          </div>
          <MediaPicker
            name="photoMediaId"
            label="Foto"
            initial={pickerInitial(a.photoMediaId ? media[a.photoMediaId] : null)}
            maxMb={getEnv().MAX_UPLOAD_SIZE_MB}
          />
        </section>
        <section className={`${cardCls} grid gap-6 md:grid-cols-2`}>
          <div className="space-y-4">
            <h2 className="text-lg font-black">Vision</h2>
            <TextField
              name="vision.title"
              label="Judul"
              required
              defaultValue={a.vision.title}
              maxLength={60}
            />
            <TextAreaField
              name="vision.text"
              label="Teks"
              defaultValue={a.vision.text}
              maxLength={500}
            />
          </div>
          <div className="space-y-4">
            <h2 className="text-lg font-black">Mission</h2>
            <TextField
              name="mission.title"
              label="Judul"
              required
              defaultValue={a.mission.title}
              maxLength={60}
            />
            <TextAreaField
              name="mission.text"
              label="Teks"
              defaultValue={a.mission.text}
              maxLength={500}
            />
          </div>
        </section>
      </ActionForm>
    </div>
  );
}
