import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { ApiResponse } from '@/lib/api'

// ============================================================================
// Base Fetch Helpers
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  const data: ApiResponse<T> = await response.json()

  if (!data.success) {
    throw new Error(data.error.message)
  }

  return data.data
}

// ============================================================================
// Watchlist Hooks
// ============================================================================

interface WatchlistItem {
  id: string
  symbol: string
  name: string | null
  sector: string | null
  exchange: string | null
  notes: string | null
  addedAt: Date
  price: number | null
  changePercent: number | null
  volume: number | null
  updatedAt: Date | null
}

interface WatchlistResponse {
  items: WatchlistItem[]
  page: number
  limit: number
}

export function useWatchlist(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['watchlist', page, limit],
    queryFn: () =>
      fetchApi<WatchlistResponse>(`/api/watchlist?page=${page}&limit=${limit}`),
  })
}

export function useAddToWatchlist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { symbol: string; notes?: string }) =>
      fetchApi('/api/watchlist', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlist'] })
    },
  })
}

export function useRemoveFromWatchlist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (symbol: string) =>
      fetchApi(`/api/watchlist/${symbol}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlist'] })
    },
  })
}

// ============================================================================
// Quote Hooks
// ============================================================================

interface Quote {
  symbol: string
  name?: string
  price: number
  changePercent: number | null
  changeAbsolute: number | null
  volume: number | null
  marketCap: number | null
  dayHigh: number | null
  dayLow: number | null
  week52High: number | null
  week52Low: number | null
  peRatio: number | null
  eps: number | null
  openPrice: number | null
  previousClose: number | null
  updatedAt: Date
  cached: boolean
}

export function useQuote(symbol: string, enabled = true) {
  return useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => fetchApi<Quote>(`/api/quotes/${symbol}`),
    enabled: enabled && !!symbol,
    // Refetch every 30 seconds for real-time data
    refetchInterval: 30_000,
  })
}

// ============================================================================
// Alerts Hooks
// ============================================================================

interface Alert {
  id: string
  symbol: string
  name: string | null
  condition: 'above' | 'below' | 'change_percent'
  targetValue: number
  isActive: boolean
  triggeredAt: Date | null
  triggeredPrice: number | null
  createdAt: Date
  updatedAt: Date
}

interface AlertsResponse {
  items: Alert[]
  page: number
  limit: number
}

export function useAlerts(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['alerts', page, limit],
    queryFn: () =>
      fetchApi<AlertsResponse>(`/api/alerts?page=${page}&limit=${limit}`),
  })
}

export function useCreateAlert() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      symbol: string
      condition: 'above' | 'below' | 'change_percent'
      targetValue: number
    }) =>
      fetchApi('/api/alerts', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}

export function useUpdateAlert() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: { isActive?: boolean; targetValue?: number }
    }) =>
      fetchApi(`/api/alerts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}

export function useDeleteAlert() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi(`/api/alerts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}

// ============================================================================
// Search Hooks
// ============================================================================

interface SearchResult {
  symbol: string
  name: string
  exchange: string
}

interface SearchResponse {
  query: string
  results: SearchResult[]
  count: number
}

export function useSearch(query: string, enabled = true) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => fetchApi<SearchResponse>(`/api/search?q=${encodeURIComponent(query)}`),
    enabled: enabled && query.length >= 1,
    // Don't cache search results for long
    staleTime: 60_000,
  })
}

// ============================================================================
// News Hooks
// ============================================================================

interface NewsItem {
  title: string
  summary: string
  source: string
  url: string
  imageUrl: string | null
  publishedAt: string
  symbol: string | null
}

interface NewsResponse {
  symbol: string
  items: NewsItem[]
  count: number
}

export function useNews(symbol?: string, limit = 20) {
  const params = new URLSearchParams()
  if (symbol) params.set('symbol', symbol)
  params.set('limit', String(limit))

  return useQuery({
    queryKey: ['news', symbol, limit],
    queryFn: () => fetchApi<NewsResponse>(`/api/news?${params.toString()}`),
    // News doesn't need to be super fresh
    staleTime: 5 * 60_000,
  })
}

// ============================================================================
// Screener Hooks
// ============================================================================

interface ScreenerResult {
  symbol: string
  name: string
  sector: string | null
  industry: string | null
  exchange: string | null
  country: string | null
  marketCap: number | null
  price: number | null
  volume: number | null
  beta: number | null
  dividend: number | null
}

interface ScreenerResponse {
  items: ScreenerResult[]
  count: number
  filters: Record<string, unknown>
}

export function useScreener(filters: Record<string, string | number | undefined>) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined) {
      params.set(key, String(value))
    }
  })

  return useQuery({
    queryKey: ['screener', filters],
    queryFn: () => fetchApi<ScreenerResponse>(`/api/screener?${params.toString()}`),
    // Screener results can be cached longer
    staleTime: 60 * 60_000,
    enabled: Object.keys(filters).length > 0,
  })
}