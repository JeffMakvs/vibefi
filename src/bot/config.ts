/**
 * Telegram Bot Configuration
 */

export const BOT_CONFIG = {
  /** Bot token from @BotFather */
  token: process.env.TELEGRAM_BOT_TOKEN ?? '',

  /** Webhook URL for production */
  webhookUrl: process.env.TELEGRAM_WEBHOOK_URL ?? '',

  /** Webhook secret for validation */
  webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET ?? '',

  /** WebApp URL (Mini App) */
  webAppUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'https://vibefi.app',

  /** Whether we're in production */
  isProduction: process.env.NODE_ENV === 'production',
}

/**
 * Validate bot configuration
 */
export function validateBotConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!BOT_CONFIG.token) {
    errors.push('TELEGRAM_BOT_TOKEN is required')
  }

  if (BOT_CONFIG.isProduction && !BOT_CONFIG.webhookUrl) {
    errors.push('TELEGRAM_WEBHOOK_URL is required in production')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
