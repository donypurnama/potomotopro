import { int, mysqlTable, varchar } from 'drizzle-orm/mysql-core';
import { pk, timestamps } from './_helpers';

/** Satu baris = satu gambar yang sudah diproses pipeline (path RELATIF terhadap UPLOAD_DIR). */
export const media = mysqlTable('media', {
  id: pk(),
  originalPath: varchar('original_path', { length: 255 }),
  thumbnailPath: varchar('thumbnail_path', { length: 255 }).notNull(),
  optimizedPath: varchar('optimized_path', { length: 255 }).notNull(),
  mimeType: varchar('mime_type', { length: 100 }).notNull(),
  fileSize: int('file_size', { unsigned: true }).notNull(),
  width: int('width', { unsigned: true }).notNull(),
  height: int('height', { unsigned: true }).notNull(),
  originalName: varchar('original_name', { length: 255 }),
  ...timestamps,
});
