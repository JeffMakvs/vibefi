import { pgTable, uuid, varchar, decimal, boolean, timestamp, pgEnum, index } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { users } from './users'
import { tickers } from './tickers'

export const alertConditionEnum = pgEnum('alert_condition', ['above', 'below', 'change_percent'])

export const priceAlerts = pgTable('price_alerts', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  symbol: varchar('symbol', { length: 20 }).notNull().references(() => tickers.symbol, { onDelete: 'cascade' }),
  condition: alertConditionEnum('condition').notNull(),
  targetValue: decimal('target_value', { precision: 18, scale: 4 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  triggeredAt: timestamp('triggered_at'),
  triggeredPrice: decimal('triggered_price', { precision: 18, scale: 4 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('alerts_user_id_idx').on(table.userId),
  symbolIdx: index('alerts_symbol_idx').on(table.symbol),
  isActiveIdx: index('alerts_is_active_idx').on(table.isActive),
}))

// Relations
export const priceAlertsRelations = relations(priceAlerts, ({ one }) => ({
  user: one(users, {
    fields: [priceAlerts.userId],
    references: [users.id],
  }),
  ticker: one(tickers, {
    fields: [priceAlerts.symbol],
    references: [tickers.symbol],
  }),
}))

export type PriceAlert = typeof priceAlerts.$inferSelect
export type NewPriceAlert = typeof priceAlerts.$inferInsert
