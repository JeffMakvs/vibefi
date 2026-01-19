import { z } from 'zod'

// ============================================================================
// API Response Types
// ============================================================================

export type ApiSuccess<T> = {
  success: true
  data: T
}

export type ApiError = {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError

// ============================================================================
// Response Helpers
// ============================================================================

export function success<T>(data: T): ApiSuccess<T> {
  return { success: true, data }
}

export function error(code: string, message: string, details?: unknown): ApiError {
  return {
    success: false,
    error: { code, message, details },
  }
}

// Common error responses
export const errors = {
  unauthorized: () => error('UNAUTHORIZED', 'Authentication required'),
  forbidden: () => error('FORBIDDEN', 'Access denied'),
  notFound: (resource: string) => error('NOT_FOUND', `${resource} not found`),
  badRequest: (message: string) => error('BAD_REQUEST', message),
  validation: (details: unknown) => error('VALIDATION_ERROR', 'Invalid input', details),
  internal: (message = 'Internal server error') => error('INTERNAL_ERROR', message),
  rateLimit: () => error('RATE_LIMIT', 'Too many requests'),
} as const

// ============================================================================
// Zod Validation Schemas
// ============================================================================

// Ticker symbol (uppercase, 1-10 chars)
export const symbolSchema = z
  .string()
  .min(1)
  .max(10)
  .transform((s) => s.toUpperCase())

// UUID
export const uuidSchema = z.string().uuid()

// Pagination
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

// Watchlist
export const addToWatchlistSchema = z.object({
  symbol: symbolSchema,
  notes: z.string().max(500).optional(),
})

export const updateWatchlistSchema = z.object({
  notes: z.string().max(500).optional(),
})

// Price Alerts
export const alertConditionSchema = z.enum(['above', 'below', 'change_percent'])

export const createAlertSchema = z.object({
  symbol: symbolSchema,
  condition: alertConditionSchema,
  targetValue: z.coerce.number().positive(),
})

export const updateAlertSchema = z.object({
  isActive: z.boolean().optional(),
  targetValue: z.coerce.number().positive().optional(),
})

// Screener filters
export const screenerFiltersSchema = z.object({
  sector: z.string().optional(),
  industry: z.string().optional(),
  marketCapMin: z.coerce.number().optional(),
  marketCapMax: z.coerce.number().optional(),
  peMin: z.coerce.number().optional(),
  peMax: z.coerce.number().optional(),
  dividendYieldMin: z.coerce.number().optional(),
  dividendYieldMax: z.coerce.number().optional(),
  exchange: z.string().optional(),
  country: z.string().optional(),
})

// ============================================================================
// Type Exports (inferred from Zod schemas)
// ============================================================================

export type AddToWatchlistInput = z.infer<typeof addToWatchlistSchema>
export type UpdateWatchlistInput = z.infer<typeof updateWatchlistSchema>
export type CreateAlertInput = z.infer<typeof createAlertSchema>
export type UpdateAlertInput = z.infer<typeof updateAlertSchema>
export type ScreenerFilters = z.infer<typeof screenerFiltersSchema>
export type Pagination = z.infer<typeof paginationSchema>

// ============================================================================
// Validation Helper
// ============================================================================

export async function validateBody<T extends z.ZodSchema>(
  request: Request,
  schema: T
): Promise<{ data: z.infer<T> } | { error: ApiError }> {
  try {
    const body = await request.json()
    const result = schema.safeParse(body)

    if (!result.success) {
      return {
        error: errors.validation(result.error.flatten()),
      }
    }

    return { data: result.data }
  } catch {
    return { error: errors.badRequest('Invalid JSON body') }
  }
}

export function validateParams<T extends z.ZodSchema>(
  params: unknown,
  schema: T
): { data: z.infer<T> } | { error: ApiError } {
  const result = schema.safeParse(params)

  if (!result.success) {
    return {
      error: errors.validation(result.error.flatten()),
    }
  }

  return { data: result.data }
}

export function validateSearchParams<T extends z.ZodSchema>(
  url: string,
  schema: T
): { data: z.infer<T> } | { error: ApiError } {
  const { searchParams } = new URL(url)
  const params = Object.fromEntries(searchParams.entries())

  const result = schema.safeParse(params)

  if (!result.success) {
    return {
      error: errors.validation(result.error.flatten()),
    }
  }

  return { data: result.data }
}
