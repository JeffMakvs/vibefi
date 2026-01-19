import { pgTable, varchar, boolean, timestamp, index } from 'drizzle-orm/pg-core'

export const tickers = pgTable('tickers', {
  symbol: varchar('symbol', { length: 20 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  exchange: varchar('exchange', { length: 50 }),
  sector: varchar('sector', { length: 100 }),
  industry: varchar('industry', { length: 100 }),
  marketCapCategory: varchar('market_cap_category', { length: 20 }),
  country: varchar('country', { length: 50 }),
  currency: varchar('currency', { length: 10 }).default('USD'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  nameIdx: index('tickers_name_idx').on(table.name),
  sectorIdx: index('tickers_sector_idx').on(table.sector),
  exchangeIdx: index('tickers_exchange_idx').on(table.exchange),
  industryIdx: index('tickers_industry_idx').on(table.industry),
}))

export type Ticker = typeof tickers.$inferSelect
export type NewTicker = typeof tickers.$inferInsert
