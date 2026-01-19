export default function ScreenerPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Stock Screener</h2>
        <p className="text-muted-foreground">Filter stocks by criteria</p>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold">Filters</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-2 block text-sm font-medium">Market Cap</label>
            <select className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value="">Any</option>
              <option value="large">Large ($10B+)</option>
              <option value="mid">Mid ($2B-$10B)</option>
              <option value="small">Small ($300M-$2B)</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Sector</label>
            <select className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value="">Any</option>
              <option value="technology">Technology</option>
              <option value="healthcare">Healthcare</option>
              <option value="finance">Finance</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">P/E Ratio</label>
            <div className="flex gap-2">
              <input type="number" placeholder="Min" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
              <input type="number" placeholder="Max" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Dividend Yield</label>
            <div className="flex gap-2">
              <input type="number" placeholder="Min %" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
              <input type="number" placeholder="Max %" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
            </div>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Apply Filters
          </button>
          <button className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent">
            Reset
          </button>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-12 text-center">
        <p className="text-muted-foreground">Apply filters to see matching stocks</p>
      </div>
    </div>
  )
}
