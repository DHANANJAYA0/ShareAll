import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const items=sqliteTable('items',{id:text().primaryKey(),space:text().notNull(),kind:text().notNull(),data:text().notNull(),time:integer().notNull()})
