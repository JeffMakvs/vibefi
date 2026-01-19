import { pgTable, uuid, varchar, decimal, bigint, timestamp, text, index, unique } from 'drizzle-orm/pg-core'

// Market data cache - refreshed periodically
export const marketDataCache = pgTable('market_data_cache', {
  symbol: varchar('symbol', { length: 20 }).primaryKey(),
  price: decimal('price', { precision: 18, scale: 4 }),
  changePercent: decimal('change_percent', { precision: 8, scale: 4 }),
  changeAbsolute: decimal('change_absolute', { precision: 18, scale: 4 }),
  volume: bigint('volume', { mode: 'number' }),
  avgVolume: bigint('avg_volume', { mode: 'number' }),
  marketCap: bigint('market_cap', { mode: 'number' }),
  peRatio: decimal('pe_ratio', { precision: 10, scale: 2 }),
  eps: decimal('eps', { precision: 10, scale: 2 }),
  dividendYield: decimal('dividend_yield', { precision: 8, scale: 4 }),
  week52High: decimal('week_52_high', { precision: 18, scale: 4 }),
  week52Low: decimal('week_52_low', { precision: 18, scale: 4 }),
  dayHigh: decimal('day_high', { precision: 18, scale: 4 }),
  dayLow: decimal('day_low', { precision: 18, scale: 4 }),
  openPrice: decimal('open_price', { precision: 18, scale: 4 }),
  previousClose: decimal('previous_close', { precision: 18, scale: 4 }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// News cache with AI summaries
export const newsCache = pgTable('news_cache', {
  id: uuid('id').defaultRandom().primaryKey(),
  symbol: varchar('symbol', { length: 20 }),
  headline: text('headline').notNull(),
  summary: text('summary'),
  source: varchar('source', { length: 100 }),
  url: text('url'),
  imageUrl: text('image_url'),
  publishedAt: timestamp('published_at'),
  sentimentScore: decimal('sentiment_score', { precision: 3, scale: 2 }), // -1 to +1
  sentimentLabel: varchar('sentiment_label', { length: 20 }), // positive, negative, neutral
  aiSummary: text('ai_summary'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  symbolIdx: index('news_symbol_idx').on(table.symbol),
  publishedAtIdx: index('news_published_at_idx').on(table.publishedAt),
}))

// User AI digests
export const userDigests = pgTable('user_digests', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  digestDate: timestamp('digest_date').notNull(),
  content: text('content').notNull(),
  sentimentOverall: varchar('sentiment_overall', { length: 20 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('digests_user_id_idx').on(table.userId),
  digestDateIdx: index('digests_date_idx').on(table.digestDate),
  // Prevent duplicate digests per user per day
  uniqueUserDate: unique('unique_user_digest_date').on(table.userId, table.digestDate),
}))

export type MarketDataCache = typeof marketDataCache.$inferSelect
export type NewMarketDataCache = typeof marketDataCache.$inferInsert

export type NewsCache = typeof newsCache.$inferSelect
export type NewNewsCache = typeof newsCache.$inferInsert

export type UserDigest = typeof userDigests.$inferSelect
export type NewUserDigest = typeof userDigests.$inferInsert
