/**
 * Telegram Webhook Handler
 *
 * Receives updates from Telegram and processes them with Grammy bot.
 * POST /api/telegram/webhook
 */

import { NextRequest, NextResponse } from 'next/server'
import { webhookCallback } from 'grammy'
import { getBot, BOT_CONFIG } from '@/bot'

// ============================================================================
// Webhook Handler
// ============================================================================

/**
 * POST handler for Telegram webhook
 */
export async function POST(request: NextRequest): Promise<Response> {
  try {
    // Validate webhook secret (if configured)
    if (BOT_CONFIG.webhookSecret) {
      const secretHeader = request.headers.get('x-telegram-bot-api-secret-token')

      if (secretHeader !== BOT_CONFIG.webhookSecret) {
        console.warn('[Telegram Webhook] Invalid secret token')
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    // Get bot instance
    const bot = getBot()

    // Use Grammy's webhook callback
    const handler = webhookCallback(bot, 'std/http')

    return await handler(request)
  } catch (error) {
    console.error('[Telegram Webhook] Error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

/**
 * GET handler for health check / webhook info
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ok',
    bot: 'VibeFi Bot',
    webhook: BOT_CONFIG.webhookUrl ? 'configured' : 'not configured',
  })
}
