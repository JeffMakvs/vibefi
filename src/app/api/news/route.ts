import { NextResponse } from 'next/server'
import { z } from 'zod'
import { success, errors, validateSearchParams } from '@/lib/api'
import { financialData } from '@/services/financial-data'

const newsParamsSchema = z.object({
  symbol: z.string().max(10).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

// GET /api/news?symbol=AAPL&limit=20 - Get news articles
export async function GET(request: Request) {
  const paramsResult = validateSearchParams(request.url, newsParamsSchema)
  if ('error' in paramsResult) {
    return NextResponse.json(paramsResult.error, { status: 400 })
  }

  const { symbol, limit } = paramsResult.data

  try {
    const news = await financialData.getNews(symbol, limit)

    return NextResponse.json(
      success({
        symbol: symbol ?? 'all',
        items: news.map((item) => ({
          title: item.title,
          summary: item.text,
          source: item.site,
          url: item.url,
          imageUrl: item.image,
          publishedAt: item.publishedDate,
          symbol: item.symbol,
        })),
        count: news.length,
      })
    )
  } catch (error) {
    console.error('GET /api/news error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}