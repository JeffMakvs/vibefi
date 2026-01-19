import { NextResponse } from 'next/server'
import { db } from '@/db'
import { priceAlerts, tickers } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import {
  success,
  errors,
  validateBody,
  createAlertSchema,
  paginationSchema,
  validateSearchParams,
} from '@/lib/api'
import { financialData } from '@/services/financial-data'

// TODO: Replace with actual auth
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001'

// GET /api/alerts - List user's price alerts
export async function GET(request: Request) {
  const paramsResult = validateSearchParams(request.url, paginationSchema)
  if ('error' in paramsResult) {
    return NextResponse.json(paramsResult.error, { status: 400 })
  }

  const { page, limit } = paramsResult.data
  const offset = (page - 1) * limit

  try {
    const alerts = await db
      .select({
        id: priceAlerts.id,
        symbol: priceAlerts.symbol,
        condition: priceAlerts.condition,
        targetValue: priceAlerts.targetValue,
        isActive: priceAlerts.isActive,
        triggeredAt: priceAlerts.triggeredAt,
        triggeredPrice: priceAlerts.triggeredPrice,
        createdAt: priceAlerts.createdAt,
        updatedAt: priceAlerts.updatedAt,
        tickerName: tickers.name,
      })
      .from(priceAlerts)
      .leftJoin(tickers, eq(priceAlerts.symbol, tickers.symbol))
      .where(eq(priceAlerts.userId, MOCK_USER_ID))
      .limit(limit)
      .offset(offset)

    const result = alerts.map((alert) => ({
      id: alert.id,
      symbol: alert.symbol,
      name: alert.tickerName,
      condition: alert.condition,
      targetValue: Number(alert.targetValue),
      isActive: alert.isActive,
      triggeredAt: alert.triggeredAt,
      triggeredPrice: alert.triggeredPrice ? Number(alert.triggeredPrice) : null,
      createdAt: alert.createdAt,
      updatedAt: alert.updatedAt,
    }))

    return NextResponse.json(success({ items: result, page, limit }))
  } catch (error) {
    console.error('GET /api/alerts error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}

// POST /api/alerts - Create a new price alert
export async function POST(request: Request) {
  const bodyResult = await validateBody(request, createAlertSchema)
  if ('error' in bodyResult) {
    return NextResponse.json(bodyResult.error, { status: 400 })
  }

  const { symbol, condition, targetValue } = bodyResult.data

  try {
    // Validate symbol exists
    const [existingTicker] = await db
      .select()
      .from(tickers)
      .where(eq(tickers.symbol, symbol))
      .limit(1)

    if (!existingTicker) {
      // Try to fetch and create
      const profile = await financialData.getProfile(symbol)

      if (!profile) {
        return NextResponse.json(
          errors.notFound(`Symbol ${symbol}`),
          { status: 404 }
        )
      }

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

    // Check for duplicate alert
    const [existingAlert] = await db
      .select()
      .from(priceAlerts)
      .where(
        and(
          eq(priceAlerts.userId, MOCK_USER_ID),
          eq(priceAlerts.symbol, symbol),
          eq(priceAlerts.condition, condition),
          eq(priceAlerts.isActive, true)
        )
      )
      .limit(1)

    if (existingAlert && Number(existingAlert.targetValue) === targetValue) {
      return NextResponse.json(
        errors.badRequest('Duplicate alert already exists'),
        { status: 409 }
      )
    }

    // Create alert
    const [inserted] = await db
      .insert(priceAlerts)
      .values({
        userId: MOCK_USER_ID,
        symbol,
        condition,
        targetValue: targetValue.toString(),
      })
      .returning()

    return NextResponse.json(
      success({
        id: inserted.id,
        symbol: inserted.symbol,
        condition: inserted.condition,
        targetValue: Number(inserted.targetValue),
        isActive: inserted.isActive,
        createdAt: inserted.createdAt,
      }),
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/alerts error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}