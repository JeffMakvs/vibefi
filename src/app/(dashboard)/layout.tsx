'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/dashboard/watchlist', label: 'Watchlist' },
  { href: '/dashboard/screener', label: 'Screener' },
  { href: '/dashboard/news', label: 'News' },
  { href: '/dashboard/alerts', label: 'Alerts' },
] as const

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 border-r bg-card md:block">
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center border-b px-4">
            <Link href="/" className="text-lg font-semibold hover:text-primary">
              VibeFi
            </Link>
          </div>
          <nav className="flex-1 space-y-1 p-4">
            {NAV_ITEMS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent',
                  pathname === href && 'bg-accent text-accent-foreground'
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <main className="flex-1">
        <header className="flex h-14 items-center border-b px-6">
          <h1 className="text-lg font-semibold">
            {NAV_ITEMS.find(item => item.href === pathname)?.label ?? 'Dashboard'}
          </h1>
        </header>
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}
