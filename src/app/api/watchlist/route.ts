import { NextResponse } from 'next/server'
import { db } from '@/db'
import { userWatchlists, tickers, marketDataCache } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import {
  success,
  errors,
  validateBody,
  addToWatchlistSchema,
  paginationSchema,
  validateSearchParams,
} from '@/lib/api'
import { financialData } from '@/services/financial-data'

// TODO: Replace with actual auth
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001'

// GET /api/watchlist - List user's watchlist with current prices
export async function GET(request: Request) {
  const paramsResult = validateSearchParams(request.url, paginationSchema)
  if ('error' in paramsResult) {
    return NextResponse.json(paramsResult.error, { status: 400 })
  }

  const { page, limit } = paramsResult.data
  const offset = (page - 1) * limit

  try {
    // Get watchlist items with ticker info
    const items = await db
      .select({
        id: userWatchlists.id,
        symbol: userWatchlists.symbol,
        notes: userWatchlists.notes,
        addedAt: userWatchlists.addedAt,
        tickerName: tickers.name,
        tickerSector: tickers.sector,
        tickerExchange: tickers.exchange,
      })
      .from(userWatchlists)
      .leftJoin(tickers, eq(userWatchlists.symbol, tickers.symbol))
      .where(eq(userWatchlists.userId, MOCK_USER_ID))
      .limit(limit)
      .offset(offset)

    // Get current prices from cache
    const symbols = items.map((i) => i.symbol)
    const priceData = await db
      .select()
      .from(marketDataCache)
      .where(
        symbols.length > 0
          ? eq(marketDataCache.symbol, symbols[0]) // Simplified - should use IN clause
          : eq(marketDataCache.symbol, '')
      )

    const priceMap = new Map(priceData.map((p) => [p.symbol, p]))

    // Combine data
    const result = items.map((item) => {
      const price = priceMap.get(item.symbol)
      return {
        id: item.id,
        symbol: item.symbol,
        name: item.tickerName,
        sector: item.tickerSector,
        exchange: item.tickerExchange,
        notes: item.notes,
        addedAt: item.addedAt,
        price: price?.price ? Number(price.price) : null,
        changePercent: price?.changePercent ? Number(price.changePercent) : null,
        volume: price?.volume,
        updatedAt: price?.updatedAt,
      }
    })

    return NextResponse.json(success({ items: result, page, limit }))
  } catch (error) {
    console.error('GET /api/watchlist error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}

// POST /api/watchlist - Add symbol to watchlist
export async function POST(request: Request) {
  const bodyResult = await validateBody(request, addToWatchlistSchema)
  if ('error' in bodyResult) {
    return NextResponse.json(bodyResult.error, { status: 400 })
  }

  const { symbol, notes } = bodyResult.data

  try {
    // Check if ticker exists in our database
    const [existingTicker] = await db
      .select()
      .from(tickers)
      .where(eq(tickers.symbol, symbol))
      .limit(1)

    // If ticker doesn't exist, validate and create it
    if (!existingTicker) {
      const profile = await financialData.getProfile(symbol)

      if (!profile) {
        return NextResponse.json(
          errors.notFound(`Symbol ${symbol}`),
          { status: 404 }
        )
      }

      // Insert the ticker
      await db.insert(tickers).values({
        symbol: profile.symbol,
        name: profile.companyName,
        exchange: profile.exchange,
        sector: profile.sector,
        industry: profile.industry,
        country: profile.country,
        currency: profile.currency ?? 'USD',
      })
    }

    // Check if already in watchlist
    const [existing] = await db
      .select()
      .from(userWatchlists)
      .where(
        and(
          eq(userWatchlists.userId, MOCK_USER_ID),
          eq(userWatchlists.symbol, symbol)
        )
      )
      .limit(1)

    if (existing) {
      return NextResponse.json(
        errors.badRequest(`${symbol} is already in your watchlist`),
        { status: 409 }
      )
    }

    // Add to watchlist
    const [inserted] = await db
      .insert(userWatchlists)
      .values({
        userId: MOCK_USER_ID,
        symbol,
        notes,
      })
      .returning()

    return NextResponse.json(success(inserted), { status: 201 })
  } catch (error) {
    console.error('POST /api/watchlist error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}