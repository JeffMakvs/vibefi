import { NextResponse } from 'next/server'
import { z } from 'zod'
import { success, errors, validateSearchParams } from '@/lib/api'
import { financialData } from '@/services/financial-data'

const searchParamsSchema = z.object({
  q: z.string().min(1).max(50),
  limit: z.coerce.number().int().min(1).max(20).default(10),
})

// GET /api/search?q=AAPL - Search for tickers
export async function GET(request: Request) {
  const paramsResult = validateSearchParams(request.url, searchParamsSchema)
  if ('error' in paramsResult) {
    return NextResponse.json(paramsResult.error, { status: 400 })
  }

  const { q, limit } = paramsResult.data

  try {
    const results = await financialData.search(q, limit)

    return NextResponse.json(
      success({
        query: q,
        results,
        count: results.length,
      })
    )
  } catch (error) {
    console.error('GET /api/search error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}