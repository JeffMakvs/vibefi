import { pgTable, uuid, varchar, timestamp, text, unique, index } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { users } from './users'
import { tickers } from './tickers'

export const userWatchlists = pgTable('user_watchlists', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  symbol: varchar('symbol', { length: 20 }).notNull().references(() => tickers.symbol, { onDelete: 'cascade' }),
  addedAt: timestamp('added_at').defaultNow().notNull(),
  notes: text('notes'),
}, (table) => ({
  uniqueUserSymbol: unique('unique_user_symbol').on(table.userId, table.symbol),
  userIdIdx: index('watchlists_user_id_idx').on(table.userId),
  symbolIdx: index('watchlists_symbol_idx').on(table.symbol),
}))

// Relations
export const userWatchlistsRelations = relations(userWatchlists, ({ one }) => ({
  user: one(users, {
    fields: [userWatchlists.userId],
    references: [users.id],
  }),
  ticker: one(tickers, {
    fields: [userWatchlists.symbol],
    references: [tickers.symbol],
  }),
}))

export type UserWatchlist = typeof userWatchlists.$inferSelect
export type NewUserWatchlist = typeof userWatchlists.$inferInsert
