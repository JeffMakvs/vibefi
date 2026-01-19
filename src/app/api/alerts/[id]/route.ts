import { NextResponse } from 'next/server'
import { db } from '@/db'
import { priceAlerts } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import {
  success,
  errors,
  validateBody,
  updateAlertSchema,
  uuidSchema,
} from '@/lib/api'

// TODO: Replace with actual auth
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/alerts/[id] - Get single alert
export async function GET(_request: Request, { params }: RouteParams) {
  const { id: rawId } = await params
  const idResult = uuidSchema.safeParse(rawId)

  if (!idResult.success) {
    return NextResponse.json(errors.badRequest('Invalid alert ID'), { status: 400 })
  }

  try {
    const [alert] = await db
      .select()
      .from(priceAlerts)
      .where(
        and(
          eq(priceAlerts.id, idResult.data),
          eq(priceAlerts.userId, MOCK_USER_ID)
        )
      )
      .limit(1)

    if (!alert) {
      return NextResponse.json(errors.notFound('Alert'), { status: 404 })
    }

    return NextResponse.json(
      success({
        id: alert.id,
        symbol: alert.symbol,
        condition: alert.condition,
        targetValue: Number(alert.targetValue),
        isActive: alert.isActive,
        triggeredAt: alert.triggeredAt,
        triggeredPrice: alert.triggeredPrice ? Number(alert.triggeredPrice) : null,
        createdAt: alert.createdAt,
        updatedAt: alert.updatedAt,
      })
    )
  } catch (error) {
    console.error('GET /api/alerts/[id] error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}

// PATCH /api/alerts/[id] - Update alert
export async function PATCH(request: Request, { params }: RouteParams) {
  const { id: rawId } = await params
  const idResult = uuidSchema.safeParse(rawId)

  if (!idResult.success) {
    return NextResponse.json(errors.badRequest('Invalid alert ID'), { status: 400 })
  }

  const bodyResult = await validateBody(request, updateAlertSchema)
  if ('error' in bodyResult) {
    return NextResponse.json(bodyResult.error, { status: 400 })
  }

  const { isActive, targetValue } = bodyResult.data

  try {
    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    }

    if (isActive !== undefined) {
      updateData.isActive = isActive
    }

    if (targetValue !== undefined) {
      updateData.targetValue = targetValue.toString()
    }

    const [updated] = await db
      .update(priceAlerts)
      .set(updateData)
      .where(
        and(
          eq(priceAlerts.id, idResult.data),
          eq(priceAlerts.userId, MOCK_USER_ID)
        )
      )
      .returning()

    if (!updated) {
      return NextResponse.json(errors.notFound('Alert'), { status: 404 })
    }

    return NextResponse.json(
      success({
        id: updated.id,
        symbol: updated.symbol,
        condition: updated.condition,
        targetValue: Number(updated.targetValue),
        isActive: updated.isActive,
        updatedAt: updated.updatedAt,
      })
    )
  } catch (error) {
    console.error('PATCH /api/alerts/[id] error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}

// DELETE /api/alerts/[id] - Delete alert
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id: rawId } = await params
  const idResult = uuidSchema.safeParse(rawId)

  if (!idResult.success) {
    return NextResponse.json(errors.badRequest('Invalid alert ID'), { status: 400 })
  }

  try {
    const deleted = await db
      .delete(priceAlerts)
      .where(
        and(
          eq(priceAlerts.id, idResult.data),
          eq(priceAlerts.userId, MOCK_USER_ID)
        )
      )
      .returning()

    if (deleted.length === 0) {
      return NextResponse.json(errors.notFound('Alert'), { status: 404 })
    }

    return NextResponse.json(success({ deleted: idResult.data }))
  } catch (error) {
    console.error('DELETE /api/alerts/[id] error:', error)
    return NextResponse.json(errors.internal(), { status: 500 })
  }
}
