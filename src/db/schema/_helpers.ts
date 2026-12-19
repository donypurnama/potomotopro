import { bigint, customType, timestamp } from 'drizzle-orm/mysql-core';

export const pk = () =>
  bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey();

export const fk = (name: string) => bigint(name, { mode: 'number', unsigned: true });

export const timestamps = {
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
};

/**
 * JSON disimpan sebagai LONGTEXT + (de)serialisasi manual.
 * Alasan: MariaDB mengembalikan kolom JSON sebagai string (alias LONGTEXT) sedangkan MySQL 8
 * mengembalikan objek; cara ini berperilaku sama di keduanya.
 */
export const jsonText = <T>() =>
  customType<{ data: T; driverData: string }>({
    dataType: () => 'longtext',
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => (typeof value === 'string' ? (JSON.parse(value) as T) : (value as T)),
  });
