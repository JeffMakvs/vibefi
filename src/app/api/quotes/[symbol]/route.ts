import { NextResponse } from 'next/server'
import { db } from '@/db'
import { marketDataCache } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { success, errors, symbolSchema } from '@/lib/api'
import { financialData } from '@/services/financial-data'

interface RouteParams {
  params: Promise<{ symbol: string }>
}

// GET /api/quotes/[symbol] - Get real-time quote for a symbol
export async function GET(_request: Request, { params }: RouteParams) {
  const { symbol: rawSymbol } = await params
  const symbolResult = symbolSchema.safeParse(rawSymbol)

  if (!symbolResult.success) {
    return NextResponse.json(errors.badRequest('Invalid symbol'), { status: 400 })
  }

  const symbol = symbolResult.data

  try {
    // Check cache first (30 second freshness)
    const [cached] = await db
      .select()
      .from(marketDataCache)
      .where(eq(marketDataCache.symbol, symbol))
      .limit(1)

    const cacheAge = cached
      ? Date.now() - new Date(cached.updatedAt).getTime()
      : Infinity

    // If cache is fresh (< 30 seconds), return it
    if (cached && cacheAge < 30_000) {
      return NextResponse.json(
        success({
          symbol: cached.symbol,
          price: cached.price ? Number(cached.price) : null,
          changePercent: cached.changePercent ? Number(cached.changePercent) : null,
          changeAbsolute: cached.changeAbsolute ? Number(cached.changeAbsolute) : null,
          volume: cached.volume,
          marketCap: cached.marketCap,
          dayHigh: cached.dayHigh ? Number(cached.dayHigh) : null,
          dayLow: cached.dayLow ? Number(cached.dayLow) : null,
          week52High: cached.week52High ? Number(cached.week52High) : null,
          week52Low: cached.week52Low ? Number(cached.week52Low) : null,
          peRatio: cached.peRatio ? Number(cached.peRatio) : null,
          eps: cached.eps ? Number(cached.eps) : null,
          openPrice: cached.openPrice ? Number(cached.openPrice) : null,
          previousClose: cached.previousClose ? Number(cached.previousClose) : null,
          updatedAt: cached.updatedAt,
          cached: true,
        })
      )
    }

    // Fetch fresh data from FMP
    const quote = await financialData.getQuote(symbol)

    if (!quote) {
      return NextResponse.json(errors.notFound(`Quote for ${symbol}`), { status: 404 })
    }

    // Update cache
    const cacheData = {
      symbol: quote.symbol,
      price: quote.price?.toString(),
      changePercent: quote.changesPercentage?.toString(),
      changeAbsolute: quote.change?.toString(),
      volume: quote.volume,
      avgVolume: quote.avgVolume,
      marketCap: quote.marketCap,
      dayHigh: quote.dayHigh?.toString(),
      dayLow: quote.dayLow?.toString(),
      week52High: quote.yearHigh?.toString(),
      week52Low: quote.yearLow?.toString(),
      peRatio: quote.pe?.toString(),
      eps: quote.eps?.toString(),
      openPrice: quote.open?.toString(),
      previousClose: quote.previousClose?.toString(),
      updatedAt: new Date(),
    }

    await db
      .insert(marketDataCache)
      .values(cacheData)
      .onConflictDoUpdate({
        target: marketDataCache.symbol,
        set: cacheData,
      })

    return NextResponse.json(
      success({
        symbol: quote.symbol,
        name: quote.name,
        price: quote.price,
        changePercent: quote.changesPercentage,
        changeAbsolute: quote.change,
        volume: quote.volume,
        marketCap: quote.marketCap,
        dayHigh: quote.dayHigh,
        dayLow: quote.dayLow,
        week52High: quote.yearHigh,
        week52Low: quote.yearLow,
        peRatio: quote.pe,
        eps: quote.eps,
        openPrice: quote.open,
        previousClose: quote.previousClose,
        updatedAt: new Date(),
        cached: false,
      })
    )
  } catch (error) {
    console.error('GET /api/quotes/[symbol] error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}