export default function AlertsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Price Alerts</h2>
          <p className="text-muted-foreground">Set smart alerts for your stocks</p>
        </div>
        <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Create Alert
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Active Alerts</h3>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                <span className="text-sm font-bold text-green-700 dark:text-green-300">AAPL</span>
              </div>
              <div>
                <p className="font-medium">Apple Inc.</p>
                <p className="text-sm text-muted-foreground">
                  Alert when price goes <span className="text-green-500">above $190.00</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Current</p>
                <p className="font-medium">$185.50</p>
              </div>
              <button className="text-sm text-red-500 hover:text-red-600">Delete</button>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                <span className="text-sm font-bold text-blue-700 dark:text-blue-300">MSFT</span>
              </div>
              <div>
                <p className="font-medium">Microsoft Corporation</p>
                <p className="text-sm text-muted-foreground">
                  Alert when price goes <span className="text-red-500">below $370.00</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Current</p>
                <p className="font-medium">$378.91</p>
              </div>
              <button className="text-sm text-red-500 hover:text-red-600">Delete</button>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Recent Triggers</h3>
        <div className="rounded-lg border">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-4 text-left text-sm font-medium">Symbol</th>
                <th className="p-4 text-left text-sm font-medium">Condition</th>
                <th className="p-4 text-left text-sm font-medium">Triggered At</th>
                <th className="p-4 text-right text-sm font-medium">Price</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="p-4 font-medium">TSLA</td>
                <td className="p-4 text-muted-foreground">Above $245.00</td>
                <td className="p-4 text-muted-foreground">Today, 10:34 AM</td>
                <td className="p-4 text-right text-green-500">$248.50</td>
              </tr>
              <tr>
                <td className="p-4 font-medium">AAPL</td>
                <td className="p-4 text-muted-foreground">Above $180.00</td>
                <td className="p-4 text-muted-foreground">Yesterday</td>
                <td className="p-4 text-right text-green-500">$182.30</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
