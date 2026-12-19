import type { Metadata } from 'next';
import Link from 'next/link';
import { GalleryUploader } from '@/components/admin/gallery-uploader';
import { PageHeader } from '@/components/admin/page-header';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getEnv } from '@/lib/env';
import { listCategories } from '@/services/category.service';

export const metadata: Metadata = { title: 'Upload Foto' };

export default async function NewGalleryPage() {
  await requireAdmin();
  const categories = await listCategories();
  const env = getEnv();
  return (
    <div className="space-y-5">
      <PageHeader
        title="Upload foto"
        description="Pilih satu atau banyak foto. Setiap foto dioptimasi otomatis (thumbnail + versi besar WebP). Judulnya diambil dari nama file dan bisa diubah setelahnya."
      />
      <GalleryUploader
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        maxMb={env.MAX_UPLOAD_SIZE_MB}
        maxFiles={env.MAX_UPLOAD_FILES_PER_BATCH}
      />
      <p className="text-sm">
        <Link href="/admin/gallery" className="text-muted font-semibold hover:underline">
          ← Kembali ke daftar foto
        </Link>
      </p>
    </div>
  );
}
