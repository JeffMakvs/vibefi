import { NextResponse } from 'next/server'
import { success, errors, screenerFiltersSchema, validateSearchParams } from '@/lib/api'
import { financialData, type ScreenerParams } from '@/services/financial-data'

// GET /api/screener - Screen stocks based on filters
export async function GET(request: Request) {
  const paramsResult = validateSearchParams(request.url, screenerFiltersSchema)
  if ('error' in paramsResult) {
    return NextResponse.json(paramsResult.error, { status: 400 })
  }

  const filters = paramsResult.data

  try {
    // Map our filters to FMP screener params
    const screenerParams: ScreenerParams = {
      marketCapMoreThan: filters.marketCapMin,
      marketCapLessThan: filters.marketCapMax,
      sector: filters.sector,
      industry: filters.industry,
      exchange: filters.exchange,
      country: filters.country,
      isActivelyTrading: true,
      limit: 50,
    }

    const results = await financialData.screen(screenerParams)

    // Post-filter for P/E and dividend yield (FMP doesn't support these in screener)
    let filtered = results

    if (filters.peMin !== undefined || filters.peMax !== undefined) {
      // Would need to fetch additional data for P/E filtering
      // For now, return unfiltered results with a note
    }

    return NextResponse.json(
      success({
        items: filtered.map((stock) => ({
          symbol: stock.symbol,
          name: stock.companyName,
          sector: stock.sector,
          industry: stock.industry,
          exchange: stock.exchangeShortName ?? stock.exchange,
          country: stock.country,
          marketCap: stock.marketCap,
          price: stock.price,
          volume: stock.volume,
          beta: stock.beta,
          dividend: stock.lastAnnualDividend,
        })),
        count: filtered.length,
        filters,
      })
    )
  } catch (error) {
    console.error('GET /api/screener error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}