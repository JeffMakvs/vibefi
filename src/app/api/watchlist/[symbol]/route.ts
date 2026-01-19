import { NextResponse } from 'next/server'
import { db } from '@/db'
import { userWatchlists } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import {
  success,
  errors,
  validateBody,
  updateWatchlistSchema,
  symbolSchema,
} from '@/lib/api'

// TODO: Replace with actual auth
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001'

interface RouteParams {
  params: Promise<{ symbol: string }>
}

// DELETE /api/watchlist/[symbol] - Remove from watchlist
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { symbol: rawSymbol } = await params
  const symbolResult = symbolSchema.safeParse(rawSymbol)

  if (!symbolResult.success) {
    return NextResponse.json(errors.badRequest('Invalid symbol'), { status: 400 })
  }

  const symbol = symbolResult.data

  try {
    const deleted = await db
      .delete(userWatchlists)
      .where(
        and(
          eq(userWatchlists.userId, MOCK_USER_ID),
          eq(userWatchlists.symbol, symbol)
        )
      )
      .returning()

    if (deleted.length === 0) {
      return NextResponse.json(
        errors.notFound(`${symbol} in watchlist`),
        { status: 404 }
      )
    }

    return NextResponse.json(success({ removed: symbol }))
  } catch (error) {
    console.error('DELETE /api/watchlist/[symbol] error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}

// PATCH /api/watchlist/[symbol] - Update notes
export async function PATCH(request: Request, { params }: RouteParams) {
  const { symbol: rawSymbol } = await params
  const symbolResult = symbolSchema.safeParse(rawSymbol)

  if (!symbolResult.success) {
    return NextResponse.json(errors.badRequest('Invalid symbol'), { status: 400 })
  }

  const symbol = symbolResult.data

  const bodyResult = await validateBody(request, updateWatchlistSchema)
  if ('error' in bodyResult) {
    return NextResponse.json(bodyResult.error, { status: 400 })
  }

  try {
    const updated = await db
      .update(userWatchlists)
      .set({
        notes: bodyResult.data.notes,
      })
      .where(
        and(
          eq(userWatchlists.userId, MOCK_USER_ID),
          eq(userWatchlists.symbol, symbol)
        )
      )
      .returning()

    if (updated.length === 0) {
      return NextResponse.json(
        errors.notFound(`${symbol} in watchlist`),
        { status: 404 }
      )
    }

    return NextResponse.json(success(updated[0]))
  } catch (error) {
    console.error('PATCH /api/watchlist/[symbol] error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}