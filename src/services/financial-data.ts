import { z } from 'zod'

// ============================================================================
// Financial Data Service - FMP (Financial Modeling Prep) Client
// ============================================================================
// Note: Using stable API endpoints (migrated from legacy v3, Aug 2025)
// Some endpoints (news, screener) require paid subscription

const FMP_BASE_URL = 'https://financialmodelingprep.com/stable'

// ============================================================================
// Response Schemas
// ============================================================================

const quoteSchema = z.object({
  symbol: z.string(),
  name: z.string().optional(),
  price: z.number(),
  changesPercentage: z.number().optional(),
  change: z.number().optional(),
  dayLow: z.number().optional(),
  dayHigh: z.number().optional(),
  yearHigh: z.number().optional(),
  yearLow: z.number().optional(),
  marketCap: z.number().optional(),
  priceAvg50: z.number().optional(),
  priceAvg200: z.number().optional(),
  volume: z.number().optional(),
  avgVolume: z.number().optional(),
  exchange: z.string().optional(),
  open: z.number().optional(),
  previousClose: z.number().optional(),
  eps: z.number().optional(),
  pe: z.number().optional(),
  earningsAnnouncement: z.string().optional(),
  sharesOutstanding: z.number().optional(),
  timestamp: z.number().optional(),
})

const companyProfileSchema = z.object({
  symbol: z.string(),
  companyName: z.string(),
  exchange: z.string().optional(),
  exchangeFullName: z.string().optional(),
  industry: z.string().optional(),
  sector: z.string().optional(),
  country: z.string().optional(),
  description: z.string().optional(),
  ceo: z.string().optional(),
  website: z.string().optional(),
  image: z.string().optional(),
  ipoDate: z.string().optional(),
  currency: z.string().optional(),
  // Stable API uses 'marketCap' instead of 'mktCap'
  marketCap: z.number().optional(),
  mktCap: z.number().optional(),
  price: z.number().optional(),
  change: z.number().optional(),
  changes: z.number().optional(),
  changePercentage: z.number().optional(),
  beta: z.number().optional(),
  volume: z.number().optional(),
  volAvg: z.number().optional(),
  averageVolume: z.number().optional(),
  lastDiv: z.number().optional(),
  lastDividend: z.number().optional(),
  range: z.string().optional(),
  isEtf: z.boolean().optional(),
  isActivelyTrading: z.boolean().optional(),
})

const newsItemSchema = z.object({
  symbol: z.string().optional(),
  publishedDate: z.string(),
  title: z.string(),
  image: z.string().optional(),
  site: z.string(),
  text: z.string(),
  url: z.string(),
})

const screenerResultSchema = z.object({
  symbol: z.string(),
  companyName: z.string(),
  marketCap: z.number().optional(),
  sector: z.string().optional(),
  industry: z.string().optional(),
  beta: z.number().optional(),
  price: z.number().optional(),
  lastAnnualDividend: z.number().optional(),
  volume: z.number().optional(),
  exchange: z.string().optional(),
  exchangeShortName: z.string().optional(),
  country: z.string().optional(),
  isEtf: z.boolean().optional(),
  isActivelyTrading: z.boolean().optional(),
})

// ============================================================================
// Types
// ============================================================================

export type Quote = z.infer<typeof quoteSchema>
export type CompanyProfile = z.infer<typeof companyProfileSchema>
export type NewsItem = z.infer<typeof newsItemSchema>
export type ScreenerResult = z.infer<typeof screenerResultSchema>

export interface ScreenerParams {
  marketCapMoreThan?: number
  marketCapLessThan?: number
  priceMoreThan?: number
  priceLessThan?: number
  betaMoreThan?: number
  betaLessThan?: number
  volumeMoreThan?: number
  volumeLessThan?: number
  dividendMoreThan?: number
  dividendLessThan?: number
  isEtf?: boolean
  isActivelyTrading?: boolean
  sector?: string
  industry?: string
  country?: string
  exchange?: string
  limit?: number
}

// ============================================================================
// Service Class
// ============================================================================

class FinancialDataService {
  #apiKey: string | undefined

  constructor() {
    this.#apiKey = process.env.FMP_API_KEY
  }

  #getApiKey(): string {
    if (!this.#apiKey) {
      throw new Error('FMP_API_KEY environment variable is not set')
    }
    return this.#apiKey
  }

  async #fetch<T>(
    endpoint: string,
    schema: z.ZodSchema<T>,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T[]> {
    const url = new URL(`${FMP_BASE_URL}${endpoint}`)
    url.searchParams.set('apikey', this.#getApiKey())

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.set(key, String(value))
        }
      })
    }

    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 30 }, // Cache for 30 seconds
    })

    if (!response.ok) {
      throw new Error(`FMP API error: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    // FMP returns array or single object depending on endpoint
    const items = Array.isArray(data) ? data : [data]

    // Validate and filter valid items
    return items
      .map((item) => {
        const result = schema.safeParse(item)
        return result.success ? result.data : null
      })
      .filter((item): item is T => item !== null)
  }

  // -------------------------------------------------------------------------
  // Quote Methods (stable API: /stable/quote?symbol=X)
  // -------------------------------------------------------------------------

  async getQuote(symbol: string): Promise<Quote | null> {
    const quotes = await this.#fetch(`/quote`, quoteSchema, {
      symbol: symbol.toUpperCase(),
    })
    return quotes[0] ?? null
  }

  async getQuotes(symbols: string[]): Promise<Quote[]> {
    if (symbols.length === 0) return []
    // Stable API uses batch-quote for multiple symbols
    return this.#fetch(`/batch-quote`, quoteSchema, {
      symbols: symbols.map((s) => s.toUpperCase()).join(','),
    })
  }

  async getBatchQuotes(symbols: string[]): Promise<Map<string, Quote>> {
    const quotes = await this.getQuotes(symbols)
    return new Map(quotes.map((q) => [q.symbol, q]))
  }

  // -------------------------------------------------------------------------
  // Company Profile (stable API: /stable/profile?symbol=X)
  // -------------------------------------------------------------------------

  async getProfile(symbol: string): Promise<CompanyProfile | null> {
    const profiles = await this.#fetch(`/profile`, companyProfileSchema, {
      symbol: symbol.toUpperCase(),
    })
    return profiles[0] ?? null
  }

  // -------------------------------------------------------------------------
  // News (stable API: /stable/news/stock?symbols=X - requires paid plan)
  // -------------------------------------------------------------------------

  async getNews(symbol?: string, limit = 20): Promise<NewsItem[]> {
    try {
      if (symbol) {
        return await this.#fetch(`/news/stock`, newsItemSchema, {
          symbols: symbol.toUpperCase(),
          limit,
        })
      }
      return await this.#fetch(`/news/stock-latest`, newsItemSchema, {
        page: 0,
        limit,
      })
    } catch {
      // News endpoint requires paid subscription - return empty gracefully
      console.warn('[FMP] News endpoint requires paid subscription')
      return []
    }
  }

  // -------------------------------------------------------------------------
  // Screener (stable API: /stable/company-screener - requires paid plan)
  // -------------------------------------------------------------------------

  async screen(params: ScreenerParams): Promise<ScreenerResult[]> {
    try {
      return await this.#fetch(`/company-screener`, screenerResultSchema, {
        ...params,
        limit: params.limit ?? 50,
      })
    } catch {
      // Screener endpoint requires paid subscription - return empty gracefully
      console.warn('[FMP] Screener endpoint requires paid subscription')
      return []
    }
  }

  // -------------------------------------------------------------------------
  // Search (stable API: /stable/search-name?query=X)
  // -------------------------------------------------------------------------

  async search(query: string, limit = 10): Promise<{ symbol: string; name: string; exchange: string }[]> {
    const searchSchema = z.object({
      symbol: z.string(),
      name: z.string(),
      exchange: z.string().optional(),
      exchangeFullName: z.string().optional(),
    })

    const results = await this.#fetch(`/search-name`, searchSchema, {
      query,
      limit,
    })

    return results.map((r) => ({
      symbol: r.symbol,
      name: r.name,
      exchange: r.exchange ?? r.exchangeFullName ?? 'Unknown',
    }))
  }

  // -------------------------------------------------------------------------
  // Validation
  // -------------------------------------------------------------------------

  async isValidSymbol(symbol: string): Promise<boolean> {
    const quote = await this.getQuote(symbol)
    return quote !== null
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

let instance: FinancialDataService | null = null

export function getFinancialDataService(): FinancialDataService {
  if (!instance) {
    instance = new FinancialDataService()
  }
  return instance
}

// Named export for direct usage
export const financialData = {
  getQuote: (symbol: string) => getFinancialDataService().getQuote(symbol),
  getQuotes: (symbols: string[]) => getFinancialDataService().getQuotes(symbols),
  getBatchQuotes: (symbols: string[]) => getFinancialDataService().getBatchQuotes(symbols),
  getProfile: (symbol: string) => getFinancialDataService().getProfile(symbol),
  getNews: (symbol?: string, limit?: number) => getFinancialDataService().getNews(symbol, limit),
  screen: (params: ScreenerParams) => getFinancialDataService().screen(params),
  search: (query: string, limit?: number) => getFinancialDataService().search(query, limit),
  isValidSymbol: (symbol: string) => getFinancialDataService().isValidSymbol(symbol),
}
