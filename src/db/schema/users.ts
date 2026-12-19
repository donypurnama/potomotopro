import {
  boolean,
  char,
  datetime,
  index,
  mysqlEnum,
  mysqlTable,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core';
import { fk, jsonText, pk, timestamps } from './_helpers';

export const users = mysqlTable('users', {
  id: pk(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: mysqlEnum('role', ['ADMIN']).notNull().default('ADMIN'),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: datetime('last_login_at', { mode: 'date' }),
  ...timestamps,
});

/** `id` = SHA-256 hex dari token cookie; token mentah tidak pernah disimpan. */
export const sessions = mysqlTable(
  'sessions',
  {
    id: char('id', { length: 64 }).primaryKey(),
    userId: fk('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    expiresAt: datetime('expires_at', { mode: 'date' }).notNull(),
    ip: varchar('ip', { length: 64 }),
    userAgent: varchar('user_agent', { length: 255 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('sessions_expires_idx').on(t.expiresAt), index('sessions_user_idx').on(t.userId)],
);

export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: pk(),
    userId: fk('user_id').references(() => users.id, { onDelete: 'set null', onUpdate: 'cascade' }),
    action: varchar('action', { length: 60 }).notNull(),
    entity: varchar('entity', { length: 60 }),
    entityId: varchar('entity_id', { length: 255 }),
    meta: jsonText<Record<string, unknown>>()('meta'),
    ip: varchar('ip', { length: 64 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('audit_action_ip_idx').on(t.action, t.ip, t.createdAt),
    index('audit_action_entity_idx').on(t.action, t.entityId, t.createdAt),
  ],
);
