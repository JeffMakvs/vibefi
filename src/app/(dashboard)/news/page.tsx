export default function NewsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">News Feed</h2>
          <p className="text-muted-foreground">Latest news with AI summaries</p>
        </div>
        <button className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent">
          Get AI Digest
        </button>
      </div>

      <div className="rounded-lg border border-purple-200 bg-purple-50 p-6 dark:border-purple-900 dark:bg-purple-950">
        <h3 className="font-semibold text-purple-900 dark:text-purple-100">AI Daily Digest</h3>
        <div className="mt-2 text-sm text-purple-700 dark:text-purple-300">
          <p><strong>Key Points:</strong></p>
          <ul className="list-inside list-disc space-y-1 mt-1">
            <li>Tech stocks rally on positive earnings</li>
            <li>NVDA announces new AI chip architecture</li>
            <li>Fed signals potential rate cuts in Q2</li>
          </ul>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-6">
          <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">AAPL</span>
          <h4 className="mt-2 font-semibold">Apple Reports Record Q4 Revenue</h4>
          <p className="mt-1 text-sm text-muted-foreground">Apple Inc. reported quarterly revenue of $89.5 billion, up 8% year over year...</p>
          <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
            <span>Bloomberg</span>
            <span>2 hours ago</span>
            <span className="text-green-500">Positive</span>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6">
          <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900 dark:text-green-300">NVDA</span>
          <h4 className="mt-2 font-semibold">NVIDIA Unveils Next-Gen Blackwell GPUs</h4>
          <p className="mt-1 text-sm text-muted-foreground">NVIDIA announced its Blackwell Ultra architecture, promising 3x performance improvement...</p>
          <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
            <span>Reuters</span>
            <span>5 hours ago</span>
            <span className="text-green-500">Positive</span>
          </div>
        </div>
      </div>
    </div>
  )
}
