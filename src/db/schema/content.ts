import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core';
import { fk, jsonText, pk, timestamps } from './_helpers';
import { media } from './media';

const restrictMedia = { onDelete: 'restrict', onUpdate: 'cascade' } as const;

export const services = mysqlTable('services', {
  id: pk(),
  name: varchar('name', { length: 120 }).notNull(),
  slug: varchar('slug', { length: 140 }).notNull().unique(),
  shortDescription: varchar('short_description', { length: 255 }).notNull().default(''),
  description: text('description'),
  coverMediaId: fk('cover_media_id').references(() => media.id, restrictMedia),
  icon: varchar('icon', { length: 60 }),
  ctaLabel: varchar('cta_label', { length: 80 }),
  ctaUrl: varchar('cta_url', { length: 500 }),
  status: mysqlEnum('status', ['draft', 'published']).notNull().default('draft'),
  sortOrder: int('sort_order').notNull().default(0),
  ...timestamps,
});

export const clients = mysqlTable('clients', {
  id: pk(),
  name: varchar('name', { length: 160 }).notNull(),
  logoMediaId: fk('logo_media_id').references(() => media.id, restrictMedia),
  websiteUrl: varchar('website_url', { length: 500 }),
  altText: varchar('alt_text', { length: 255 }).notNull().default(''),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

export const coreValues = mysqlTable('core_values', {
  id: pk(),
  title: varchar('title', { length: 120 }).notNull(),
  description: varchar('description', { length: 255 }).notNull().default(''),
  icon: varchar('icon', { length: 60 }),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

export const companyStatistics = mysqlTable('company_statistics', {
  id: pk(),
  value: varchar('value', { length: 80 }).notNull(),
  label: varchar('label', { length: 160 }).notNull(),
  description: varchar('description', { length: 255 }),
  icon: varchar('icon', { length: 60 }),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

/** Konten terstruktur per halaman/section; bentuk JSON dijaga Zod di lib/validation/content.ts. */
export const pages = mysqlTable('pages', {
  id: pk(),
  pageKey: varchar('page_key', { length: 50 }).notNull().unique(),
  content: jsonText<unknown>()('content').notNull(),
  ...timestamps,
});

export const settings = mysqlTable('settings', {
  settingKey: varchar('setting_key', { length: 100 }).primaryKey(),
  value: jsonText<unknown>()('value').notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
});
