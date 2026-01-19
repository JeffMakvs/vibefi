/**
 * VibeFi Telegram Bot
 *
 * Grammy-based bot with commands for stock tracking.
 */

import { Bot, InlineKeyboard, Context } from 'grammy'
import { BOT_CONFIG, validateBotConfig } from './config'
import { financialData } from '@/services/financial-data'
import { userService } from '@/services/user-service'

// ============================================================================
// Types
// ============================================================================

interface BotContext extends Context {
  userId?: string
}

// ============================================================================
// Bot Instance
// ============================================================================

let bot: Bot<BotContext> | null = null

/**
 * Get or create the bot instance
 */
export function getBot(): Bot<BotContext> {
  if (bot) return bot

  const config = validateBotConfig()
  if (!config.valid) {
    throw new Error(`Bot configuration invalid: ${config.errors.join(', ')}`)
  }

  bot = new Bot<BotContext>(BOT_CONFIG.token)

  // Register commands
  registerCommands(bot)

  // Error handling
  bot.catch((err) => {
    console.error('[Telegram Bot] Error:', err)
  })

  return bot
}

// ============================================================================
// Commands
// ============================================================================

function registerCommands(bot: Bot<BotContext>) {
  // /start - Welcome message
  bot.command('start', handleStart)

  // /help - Show available commands
  bot.command('help', handleHelp)

  // /quote <symbol> - Get stock quote
  bot.command('quote', handleQuote)

  // /watchlist - Show user's watchlist
  bot.command('watchlist', handleWatchlist)

  // /add <symbol> - Add to watchlist
  bot.command('add', handleAdd)

  // /remove <symbol> - Remove from watchlist
  bot.command('remove', handleRemove)

  // /alert <symbol> <condition> <price> - Create price alert
  bot.command('alert', handleAlert)

  // /alerts - List active alerts
  bot.command('alerts', handleAlerts)

  // /news [symbol] - Get latest news
  bot.command('news', handleNews)

  // /search <query> - Search for tickers
  bot.command('search', handleSearch)

  // Callback queries for inline buttons
  bot.callbackQuery(/^add_(.+)$/, handleAddCallback)
  bot.callbackQuery(/^remove_(.+)$/, handleRemoveCallback)
  bot.callbackQuery(/^quote_(.+)$/, handleQuoteCallback)
  bot.callbackQuery('refresh_watchlist', handleWatchlistRefresh)
}

// ============================================================================
// Command Handlers
// ============================================================================

async function handleStart(ctx: BotContext): Promise<void> {
  const telegramUser = ctx.from
  if (!telegramUser) return

  // Create or update user
  await userService.findOrCreate({
    telegramId: String(telegramUser.id),
    firstName: telegramUser.first_name,
    lastName: telegramUser.last_name,
    username: telegramUser.username,
  })

  const keyboard = new InlineKeyboard()
    .webApp('Open Dashboard', BOT_CONFIG.webAppUrl)
    .row()
    .text('My Watchlist', 'refresh_watchlist')
    .text('Help', 'show_help')

  await ctx.reply(
    `*Welcome to VibeFi!* \n\n` +
      `Track stocks, set price alerts, and get market insights.\n\n` +
      `*Quick Commands:*\n` +
      `/quote AAPL - Get stock quote\n` +
      `/watchlist - View your watchlist\n` +
      `/add TSLA - Add to watchlist\n` +
      `/alert AAPL above 200 - Set price alert\n` +
      `/news - Latest market news\n\n` +
      `Use /help for all commands.`,
    {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
    }
  )
}

async function handleHelp(ctx: BotContext): Promise<void> {
  await ctx.reply(
    `*VibeFi Commands*\n\n` +
      `*Quotes & Research*\n` +
      `/quote <symbol> - Get real-time quote\n` +
      `/search <query> - Search for tickers\n` +
      `/news [symbol] - Latest news\n\n` +
      `*Watchlist*\n` +
      `/watchlist - View your watchlist\n` +
      `/add <symbol> - Add to watchlist\n` +
      `/remove <symbol> - Remove from watchlist\n\n` +
      `*Price Alerts*\n` +
      `/alert <symbol> above|below <price> - Set alert\n` +
      `/alerts - View active alerts\n\n` +
      `*Examples:*\n` +
      `\`/quote AAPL\`\n` +
      `\`/add TSLA\`\n` +
      `\`/alert AAPL above 200\`\n` +
      `\`/search microsoft\``,
    { parse_mode: 'Markdown' }
  )
}

async function handleQuote(ctx: BotContext): Promise<void> {
  const args = ctx.message?.text?.split(' ').slice(1)
  const symbol = args?.[0]?.toUpperCase()

  if (!symbol) {
    await ctx.reply('Usage: `/quote <symbol>`\nExample: `/quote AAPL`', {
      parse_mode: 'Markdown',
    })
    return
  }

  await ctx.reply(`Fetching quote for *${symbol}*...`, { parse_mode: 'Markdown' })

  try {
    const quote = await financialData.getQuote(symbol)

    if (!quote) {
      await ctx.reply(`Symbol *${symbol}* not found.`, { parse_mode: 'Markdown' })
      return
    }

    const changeEmoji = (quote.changesPercentage ?? 0) >= 0 ? '+' : ''
    const changeIcon = (quote.changesPercentage ?? 0) >= 0 ? '' : ''

    const keyboard = new InlineKeyboard()
      .text('Add to Watchlist', `add_${symbol}`)
      .text('News', `news_${symbol}`)

    await ctx.reply(
      `*${quote.name ?? symbol}* (${symbol})\n\n` +
        `*Price:* $${quote.price.toFixed(2)} ${changeIcon}\n` +
        `*Change:* ${changeEmoji}${quote.changesPercentage?.toFixed(2) ?? 0}%\n` +
        `*Day Range:* $${quote.dayLow?.toFixed(2) ?? '-'} - $${quote.dayHigh?.toFixed(2) ?? '-'}\n` +
        `*Volume:* ${quote.volume?.toLocaleString() ?? '-'}\n` +
        `*Market Cap:* $${formatMarketCap(quote.marketCap)}\n` +
        `*P/E:* ${quote.pe?.toFixed(2) ?? '-'}`,
      {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      }
    )
  } catch (error) {
    console.error('[Quote] Error:', error)
    await ctx.reply('Error fetching quote. Please try again.')
  }
}

async function handleWatchlist(ctx: BotContext): Promise<void> {
  const telegramUser = ctx.from
  if (!telegramUser) return

  try {
    const user = await userService.findByTelegramId(String(telegramUser.id))

    if (!user) {
      await ctx.reply('Please use /start first to create your account.')
      return
    }

    const watchlist = await userService.getWatchlist(user.id)

    if (watchlist.length === 0) {
      await ctx.reply(
        `*Your Watchlist is Empty*\n\nUse \`/add SYMBOL\` to add stocks.\nExample: \`/add AAPL\``,
        { parse_mode: 'Markdown' }
      )
      return
    }

    // Get quotes for all symbols
    const symbols = watchlist.map((w) => w.symbol)
    const quotes = await financialData.getBatchQuotes(symbols)

    let message = `*Your Watchlist* (${watchlist.length} stocks)\n\n`

    for (const item of watchlist) {
      const quote = quotes.get(item.symbol)
      if (quote) {
        const changeEmoji = (quote.changesPercentage ?? 0) >= 0 ? '+' : ''
        message += `*${item.symbol}* $${quote.price.toFixed(2)} (${changeEmoji}${quote.changesPercentage?.toFixed(2) ?? 0}%)\n`
      } else {
        message += `*${item.symbol}* - data unavailable\n`
      }
    }

    const keyboard = new InlineKeyboard()
      .text('Refresh', 'refresh_watchlist')
      .webApp('Full Dashboard', BOT_CONFIG.webAppUrl)

    await ctx.reply(message, {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
    })
  } catch (error) {
    console.error('[Watchlist] Error:', error)
    await ctx.reply('Error fetching watchlist. Please try again.')
  }
}

async function handleAdd(ctx: BotContext): Promise<void> {
  const telegramUser = ctx.from
  if (!telegramUser) return

  const args = ctx.message?.text?.split(' ').slice(1)
  const symbol = args?.[0]?.toUpperCase()

  if (!symbol) {
    await ctx.reply('Usage: `/add <symbol>`\nExample: `/add AAPL`', {
      parse_mode: 'Markdown',
    })
    return
  }

  try {
    // Validate symbol
    const isValid = await financialData.isValidSymbol(symbol)
    if (!isValid) {
      await ctx.reply(`Symbol *${symbol}* not found.`, { parse_mode: 'Markdown' })
      return
    }

    const user = await userService.findByTelegramId(String(telegramUser.id))
    if (!user) {
      await ctx.reply('Please use /start first.')
      return
    }

    await userService.addToWatchlist(user.id, symbol)

    const keyboard = new InlineKeyboard()
      .text('View Watchlist', 'refresh_watchlist')
      .text(`Quote ${symbol}`, `quote_${symbol}`)

    await ctx.reply(`*${symbol}* added to your watchlist!`, {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
    })
  } catch (error) {
    console.error('[Add] Error:', error)
    await ctx.reply('Error adding to watchlist. It may already exist.')
  }
}

async function handleRemove(ctx: BotContext): Promise<void> {
  const telegramUser = ctx.from
  if (!telegramUser) return

  const args = ctx.message?.text?.split(' ').slice(1)
  const symbol = args?.[0]?.toUpperCase()

  if (!symbol) {
    await ctx.reply('Usage: `/remove <symbol>`\nExample: `/remove AAPL`', {
      parse_mode: 'Markdown',
    })
    return
  }

  try {
    const user = await userService.findByTelegramId(String(telegramUser.id))
    if (!user) {
      await ctx.reply('Please use /start first.')
      return
    }

    await userService.removeFromWatchlist(user.id, symbol)

    await ctx.reply(`*${symbol}* removed from your watchlist.`, {
      parse_mode: 'Markdown',
    })
  } catch (error) {
    console.error('[Remove] Error:', error)
    await ctx.reply('Error removing from watchlist.')
  }
}

async function handleAlert(ctx: BotContext): Promise<void> {
  const telegramUser = ctx.from
  if (!telegramUser) return

  const args = ctx.message?.text?.split(' ').slice(1)

  if (!args || args.length < 3) {
    await ctx.reply(
      `*Create Price Alert*\n\n` +
        `Usage: \`/alert <symbol> above|below <price>\`\n\n` +
        `Examples:\n` +
        `\`/alert AAPL above 200\`\n` +
        `\`/alert TSLA below 150\``,
      { parse_mode: 'Markdown' }
    )
    return
  }

  const symbol = args[0].toUpperCase()
  const condition = args[1].toLowerCase() as 'above' | 'below'
  const targetPrice = parseFloat(args[2])

  if (!['above', 'below'].includes(condition)) {
    await ctx.reply('Condition must be `above` or `below`.', { parse_mode: 'Markdown' })
    return
  }

  if (isNaN(targetPrice) || targetPrice <= 0) {
    await ctx.reply('Please provide a valid price.')
    return
  }

  try {
    const user = await userService.findByTelegramId(String(telegramUser.id))
    if (!user) {
      await ctx.reply('Please use /start first.')
      return
    }

    // Validate symbol exists
    const quote = await financialData.getQuote(symbol)
    if (!quote) {
      await ctx.reply(`Symbol *${symbol}* not found.`, { parse_mode: 'Markdown' })
      return
    }

    await userService.createAlert(user.id, symbol, condition, targetPrice)

    await ctx.reply(
      `*Alert Created!*\n\n` +
        `${symbol} ${condition} $${targetPrice.toFixed(2)}\n` +
        `Current price: $${quote.price.toFixed(2)}`,
      { parse_mode: 'Markdown' }
    )
  } catch (error) {
    console.error('[Alert] Error:', error)
    await ctx.reply('Error creating alert.')
  }
}

async function handleAlerts(ctx: BotContext): Promise<void> {
  const telegramUser = ctx.from
  if (!telegramUser) return

  try {
    const user = await userService.findByTelegramId(String(telegramUser.id))
    if (!user) {
      await ctx.reply('Please use /start first.')
      return
    }

    const alerts = await userService.getAlerts(user.id)

    if (alerts.length === 0) {
      await ctx.reply(
        `*No Active Alerts*\n\nCreate one with:\n\`/alert AAPL above 200\``,
        { parse_mode: 'Markdown' }
      )
      return
    }

    let message = `*Your Alerts* (${alerts.length} active)\n\n`

    for (const alert of alerts) {
      message += `${alert.symbol} ${alert.condition} $${Number(alert.targetValue).toFixed(2)}\n`
    }

    await ctx.reply(message, { parse_mode: 'Markdown' })
  } catch (error) {
    console.error('[Alerts] Error:', error)
    await ctx.reply('Error fetching alerts.')
  }
}

async function handleNews(ctx: BotContext): Promise<void> {
  const args = ctx.message?.text?.split(' ').slice(1)
  const symbol = args?.[0]?.toUpperCase()

  try {
    const news = await financialData.getNews(symbol, 5)

    if (news.length === 0) {
      await ctx.reply('No recent news found.')
      return
    }

    let message = symbol ? `*News for ${symbol}*\n\n` : `*Latest Market News*\n\n`

    for (const item of news) {
      message += `[${item.title}](${item.url})\n_${item.site}_\n\n`
    }

    await ctx.reply(message, {
      parse_mode: 'Markdown',
      link_preview_options: { is_disabled: true },
    })
  } catch (error) {
    console.error('[News] Error:', error)
    await ctx.reply('Error fetching news.')
  }
}

async function handleSearch(ctx: BotContext): Promise<void> {
  const args = ctx.message?.text?.split(' ').slice(1)
  const query = args?.join(' ')

  if (!query) {
    await ctx.reply('Usage: `/search <query>`\nExample: `/search microsoft`', {
      parse_mode: 'Markdown',
    })
    return
  }

  try {
    const results = await financialData.search(query, 5)

    if (results.length === 0) {
      await ctx.reply('No results found.')
      return
    }

    let message = `*Search Results for "${query}"*\n\n`

    const keyboard = new InlineKeyboard()

    for (const result of results) {
      message += `*${result.symbol}* - ${result.name} (${result.exchange})\n`
      keyboard.text(result.symbol, `quote_${result.symbol}`).row()
    }

    await ctx.reply(message, {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
    })
  } catch (error) {
    console.error('[Search] Error:', error)
    await ctx.reply('Error searching. Please try again.')
  }
}

// ============================================================================
// Callback Handlers
// ============================================================================

async function handleAddCallback(ctx: BotContext): Promise<void> {
  const symbol = ctx.match?.[1]
  if (!symbol) {
    await ctx.answerCallbackQuery('Error')
    return
  }

  const telegramUser = ctx.from
  if (!telegramUser) return

  try {
    const user = await userService.findByTelegramId(String(telegramUser.id))
    if (!user) {
      await ctx.answerCallbackQuery('Please use /start first')
      return
    }

    await userService.addToWatchlist(user.id, symbol)
    await ctx.answerCallbackQuery(`${symbol} added to watchlist!`)
  } catch {
    await ctx.answerCallbackQuery('Already in watchlist')
  }
}

async function handleRemoveCallback(ctx: BotContext): Promise<void> {
  const symbol = ctx.match?.[1]
  if (!symbol) {
    await ctx.answerCallbackQuery('Error')
    return
  }

  const telegramUser = ctx.from
  if (!telegramUser) return

  try {
    const user = await userService.findByTelegramId(String(telegramUser.id))
    if (!user) {
      await ctx.answerCallbackQuery('Please use /start first')
      return
    }

    await userService.removeFromWatchlist(user.id, symbol)
    await ctx.answerCallbackQuery(`${symbol} removed`)
  } catch {
    await ctx.answerCallbackQuery('Error removing')
  }
}

async function handleQuoteCallback(ctx: BotContext): Promise<void> {
  const symbol = ctx.match?.[1]
  if (!symbol) {
    await ctx.answerCallbackQuery('Error')
    return
  }

  await ctx.answerCallbackQuery()

  try {
    const quote = await financialData.getQuote(symbol)
    if (!quote) {
      await ctx.reply(`Symbol ${symbol} not found.`)
      return
    }

    const changeEmoji = (quote.changesPercentage ?? 0) >= 0 ? '+' : ''

    await ctx.reply(
      `*${symbol}* $${quote.price.toFixed(2)} (${changeEmoji}${quote.changesPercentage?.toFixed(2) ?? 0}%)`,
      { parse_mode: 'Markdown' }
    )
  } catch {
    await ctx.reply('Error fetching quote.')
  }
}

async function handleWatchlistRefresh(ctx: BotContext): Promise<void> {
  await ctx.answerCallbackQuery('Refreshing...')

  // Reuse watchlist handler
  await handleWatchlist(ctx)
}

// ============================================================================
// Helpers
// ============================================================================

function formatMarketCap(cap?: number): string {
  if (!cap) return '-'
  if (cap >= 1e12) return `${(cap / 1e12).toFixed(2)}T`
  if (cap >= 1e9) return `${(cap / 1e9).toFixed(2)}B`
  if (cap >= 1e6) return `${(cap / 1e6).toFixed(2)}M`
  return cap.toLocaleString()
}

// ============================================================================
// Export
// ============================================================================

export { bot, BOT_CONFIG }
