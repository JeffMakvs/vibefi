export default function WatchlistPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Watchlist</h2>
          <p className="text-muted-foreground">Track your favorite stocks</p>
        </div>
        <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Add Stock
        </button>
      </div>

      <div className="rounded-lg border">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-4 text-left text-sm font-medium">Symbol</th>
              <th className="p-4 text-left text-sm font-medium">Name</th>
              <th className="p-4 text-right text-sm font-medium">Price</th>
              <th className="p-4 text-right text-sm font-medium">Change</th>
              <th className="p-4 text-right text-sm font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="p-4 font-medium">AAPL</td>
              <td className="p-4 text-muted-foreground">Apple Inc.</td>
              <td className="p-4 text-right">$185.50</td>
              <td className="p-4 text-right text-green-500">+2.34%</td>
              <td className="p-4 text-right">
                <button className="text-sm text-muted-foreground hover:text-foreground">Remove</button>
              </td>
            </tr>
            <tr className="border-b">
              <td className="p-4 font-medium">MSFT</td>
              <td className="p-4 text-muted-foreground">Microsoft Corporation</td>
              <td className="p-4 text-right">$378.91</td>
              <td className="p-4 text-right text-green-500">+1.12%</td>
              <td className="p-4 text-right">
                <button className="text-sm text-muted-foreground hover:text-foreground">Remove</button>
              </td>
            </tr>
            <tr>
              <td className="p-4 font-medium">NVDA</td>
              <td className="p-4 text-muted-foreground">NVIDIA Corporation</td>
              <td className="p-4 text-right">$495.22</td>
              <td className="p-4 text-right text-red-500">-0.87%</td>
              <td className="p-4 text-right">
                <button className="text-sm text-muted-foreground hover:text-foreground">Remove</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
