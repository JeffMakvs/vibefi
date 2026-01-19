/**
 * User Service
 *
 * Handles user authentication (Telegram), watchlist and alerts management.
 */

import { eq, and } from 'drizzle-orm'
import { db } from '@/db'
import {
  users,
  userWatchlists,
  priceAlerts,
  tickers,
  type User,
  type NewUser,
  type UserWatchlist,
  type PriceAlert,
} from '@/db/schema'

// ============================================================================
// Types
// ============================================================================

interface TelegramUserData {
  telegramId: string
  firstName: string
  lastName?: string
  username?: string
}

// ============================================================================
// User Management
// ============================================================================

/**
 * Find user by Telegram ID
 */
async function findByTelegramId(telegramId: string): Promise<User | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.telegramId, telegramId))
    .limit(1)

  return result[0] ?? null
}

/**
 * Find user by internal ID
 */
async function findById(id: string): Promise<User | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1)

  return result[0] ?? null
}

/**
 * Find or create user from Telegram data
 */
async function findOrCreate(data: TelegramUserData): Promise<User> {
  // Check if user exists
  const existing = await findByTelegramId(data.telegramId)

  if (existing) {
    // Update last login
    await db
      .update(users)
      .set({
        firstName: data.firstName,
        lastName: data.lastName ?? null,
        username: data.username ?? null,
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))

    return existing
  }

  // Create new user
  const newUser: NewUser = {
    telegramId: data.telegramId,
    firstName: data.firstName,
    lastName: data.lastName ?? null,
    username: data.username ?? null,
    role: 'user',
  }

  const result = await db.insert(users).values(newUser).returning()
  return result[0]
}

// ============================================================================
// Watchlist Management
// ============================================================================

/**
 * Get user's watchlist
 */
async function getWatchlist(userId: string): Promise<UserWatchlist[]> {
  return db
    .select()
    .from(userWatchlists)
    .where(eq(userWatchlists.userId, userId))
    .orderBy(userWatchlists.addedAt)
}

/**
 * Add symbol to watchlist
 * Creates ticker if it doesn't exist
 */
async function addToWatchlist(userId: string, symbol: string): Promise<UserWatchlist> {
  // Ensure ticker exists
  await ensureTickerExists(symbol)

  // Add to watchlist
  const result = await db
    .insert(userWatchlists)
    .values({
      userId,
      symbol: symbol.toUpperCase(),
    })
    .returning()

  return result[0]
}

/**
 * Remove symbol from watchlist
 */
async function removeFromWatchlist(userId: string, symbol: string): Promise<void> {
  await db
    .delete(userWatchlists)
    .where(
      and(
        eq(userWatchlists.userId, userId),
        eq(userWatchlists.symbol, symbol.toUpperCase())
      )
    )
}

/**
 * Check if symbol is in user's watchlist
 */
async function isInWatchlist(userId: string, symbol: string): Promise<boolean> {
  const result = await db
    .select()
    .from(userWatchlists)
    .where(
      and(
        eq(userWatchlists.userId, userId),
        eq(userWatchlists.symbol, symbol.toUpperCase())
      )
    )
    .limit(1)

  return result.length > 0
}

// ============================================================================
// Alert Management
// ============================================================================

/**
 * Get user's active alerts
 */
async function getAlerts(userId: string): Promise<PriceAlert[]> {
  return db
    .select()
    .from(priceAlerts)
    .where(
      and(
        eq(priceAlerts.userId, userId),
        eq(priceAlerts.isActive, true)
      )
    )
    .orderBy(priceAlerts.createdAt)
}

/**
 * Get all alerts for a symbol (for price checking)
 */
async function getActiveAlertsForSymbol(symbol: string): Promise<PriceAlert[]> {
  return db
    .select()
    .from(priceAlerts)
    .where(
      and(
        eq(priceAlerts.symbol, symbol.toUpperCase()),
        eq(priceAlerts.isActive, true)
      )
    )
}

/**
 * Create price alert
 */
async function createAlert(
  userId: string,
  symbol: string,
  condition: 'above' | 'below' | 'change_percent',
  targetValue: number
): Promise<PriceAlert> {
  // Ensure ticker exists
  await ensureTickerExists(symbol)

  const result = await db
    .insert(priceAlerts)
    .values({
      userId,
      symbol: symbol.toUpperCase(),
      condition,
      targetValue: String(targetValue),
    })
    .returning()

  return result[0]
}

/**
 * Deactivate alert (when triggered)
 */
async function triggerAlert(alertId: string, triggeredPrice: number): Promise<void> {
  await db
    .update(priceAlerts)
    .set({
      isActive: false,
      triggeredAt: new Date(),
      triggeredPrice: String(triggeredPrice),
      updatedAt: new Date(),
    })
    .where(eq(priceAlerts.id, alertId))
}

/**
 * Delete alert
 */
async function deleteAlert(alertId: string): Promise<void> {
  await db.delete(priceAlerts).where(eq(priceAlerts.id, alertId))
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Ensure ticker exists in database
 */
async function ensureTickerExists(symbol: string): Promise<void> {
  const upperSymbol = symbol.toUpperCase()

  const existing = await db
    .select()
    .from(tickers)
    .where(eq(tickers.symbol, upperSymbol))
    .limit(1)

  if (existing.length === 0) {
    // Create minimal ticker record
    // Profile data will be enriched later via FMP API
    await db.insert(tickers).values({
      symbol: upperSymbol,
      name: upperSymbol, // Placeholder, will be updated
    }).onConflictDoNothing()
  }
}

// ============================================================================
// Export
// ============================================================================

export const userService = {
  // User
  findByTelegramId,
  findById,
  findOrCreate,

  // Watchlist
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  isInWatchlist,

  // Alerts
  getAlerts,
  getActiveAlertsForSymbol,
  createAlert,
  triggerAlert,
  deleteAlert,
}
