/**
 * Telegram Bot Setup API
 *
 * Utility endpoint to configure webhook and bot settings.
 * POST /api/telegram/setup
 *
 * Protected by secret key in production.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getBot, BOT_CONFIG } from '@/bot'

// ============================================================================
// Setup Handler
// ============================================================================

/**
 * POST handler to set up webhook
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Security: Require setup key in production
    if (BOT_CONFIG.isProduction) {
      const authHeader = request.headers.get('authorization')
      const setupKey = process.env.TELEGRAM_SETUP_KEY

      if (!setupKey || authHeader !== `Bearer ${setupKey}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    const bot = getBot()
    const body = await request.json().catch(() => ({}))

    const webhookUrl = body.webhookUrl || BOT_CONFIG.webhookUrl

    if (!webhookUrl) {
      return NextResponse.json(
        { error: 'webhookUrl required (or set TELEGRAM_WEBHOOK_URL)' },
        { status: 400 }
      )
    }

    // Set webhook
    await bot.api.setWebhook(webhookUrl, {
      secret_token: BOT_CONFIG.webhookSecret || undefined,
      allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
    })

    // Set commands menu
    await bot.api.setMyCommands([
      { command: 'start', description: 'Start the bot' },
      { command: 'help', description: 'Show available commands' },
      { command: 'quote', description: 'Get stock quote: /quote AAPL' },
      { command: 'watchlist', description: 'View your watchlist' },
      { command: 'add', description: 'Add to watchlist: /add TSLA' },
      { command: 'remove', description: 'Remove from watchlist: /remove TSLA' },
      { command: 'alert', description: 'Create price alert: /alert AAPL above 200' },
      { command: 'alerts', description: 'View your alerts' },
      { command: 'news', description: 'Latest market news' },
      { command: 'search', description: 'Search tickers: /search microsoft' },
    ])

    // Get webhook info
    const webhookInfo = await bot.api.getWebhookInfo()

    return NextResponse.json({
      success: true,
      message: 'Webhook configured successfully',
      webhook: {
        url: webhookInfo.url,
        hasCustomCertificate: webhookInfo.has_custom_certificate,
        pendingUpdateCount: webhookInfo.pending_update_count,
        maxConnections: webhookInfo.max_connections,
      },
    })
  } catch (error) {
    console.error('[Telegram Setup] Error:', error)
    return NextResponse.json(
      { error: 'Failed to configure webhook', details: String(error) },
      { status: 500 }
    )
  }
}

/**
 * DELETE handler to remove webhook (switch to polling)
 */
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    // Security check
    if (BOT_CONFIG.isProduction) {
      const authHeader = request.headers.get('authorization')
      const setupKey = process.env.TELEGRAM_SETUP_KEY

      if (!setupKey || authHeader !== `Bearer ${setupKey}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    const bot = getBot()

    await bot.api.deleteWebhook({ drop_pending_updates: true })

    return NextResponse.json({
      success: true,
      message: 'Webhook removed. You can now use polling.',
    })
  } catch (error) {
    console.error('[Telegram Setup] Error removing webhook:', error)
    return NextResponse.json(
      { error: 'Failed to remove webhook' },
      { status: 500 }
    )
  }
}

/**
 * GET handler to check webhook status
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // No auth needed for status check
    const bot = getBot()
    const webhookInfo = await bot.api.getWebhookInfo()
    const botInfo = await bot.api.getMe()

    return NextResponse.json({
      bot: {
        id: botInfo.id,
        username: botInfo.username,
        firstName: botInfo.first_name,
      },
      webhook: {
        url: webhookInfo.url || null,
        hasCustomCertificate: webhookInfo.has_custom_certificate,
        pendingUpdateCount: webhookInfo.pending_update_count,
        lastErrorDate: webhookInfo.last_error_date
          ? new Date(webhookInfo.last_error_date * 1000).toISOString()
          : null,
        lastErrorMessage: webhookInfo.last_error_message || null,
      },
    })
  } catch (error) {
    console.error('[Telegram Setup] Error getting info:', error)
    return NextResponse.json(
      { error: 'Failed to get bot info' },
      { status: 500 }
    )
  }
}
