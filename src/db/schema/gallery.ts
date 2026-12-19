import {
  boolean,
  date,
  datetime,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  varchar,
} from 'drizzle-orm/mysql-core';
import { fk, pk, timestamps } from './_helpers';
import { media } from './media';

export const galleryCategories = mysqlTable('gallery_categories', {
  id: pk(),
  name: varchar('name', { length: 120 }).notNull(),
  slug: varchar('slug', { length: 140 }).notNull().unique(),
  description: text('description'),
  coverMediaId: fk('cover_media_id').references(() => media.id, {
    onDelete: 'restrict',
    onUpdate: 'cascade',
  }),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

export const galleryImages = mysqlTable(
  'gallery_images',
  {
    id: pk(),
    mediaId: fk('media_id')
      .notNull()
      .unique()
      .references(() => media.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    categoryId: fk('category_id').references(() => galleryCategories.id, {
      onDelete: 'restrict',
      onUpdate: 'cascade',
    }),
    title: varchar('title', { length: 200 }).notNull(),
    caption: text('caption'),
    altText: varchar('alt_text', { length: 255 }).notNull().default(''),
    projectDate: date('project_date', { mode: 'string' }),
    isFeatured: boolean('is_featured').notNull().default(false),
    status: mysqlEnum('status', ['draft', 'published']).notNull().default('draft'),
    sortOrder: int('sort_order').notNull().default(0),
    publishedAt: datetime('published_at', { mode: 'date' }),
    ...timestamps,
  },
  (t) => [
    index('gallery_public_idx').on(t.status, t.categoryId, t.sortOrder),
    index('gallery_featured_idx').on(t.isFeatured),
  ],
);
