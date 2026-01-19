# VibeFi - Setup Instructions

## Quick Start

### 1. Install Dependencies

```bash
cd C:\Vibecoding\VibeFi\app
npm install
```

### 2. Configure Environment

Copy the example environment file and update with your credentials:

```bash
copy .env.example .env.local
```

Edit `.env.local` with your Neon database URL:
- Go to https://neon.tech and create a free account
- Create a new project named "vibefi"
- Copy the connection string to `DATABASE_URL`

### 3. Setup Database

Generate and run migrations:

```bash
npm run db:generate
npm run db:push
```

### 4. Run Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Validation Commands

```bash
# TypeScript check (should pass with 0 errors)
npm run typecheck

# Build production (validates everything)
npm run build

# Run linting
npm run lint
```

## Project Structure

```
app/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (dashboard)/     # Dashboard pages
│   │   │   ├── page.tsx         # Main dashboard
│   │   │   ├── watchlist/       # Watchlist page
│   │   │   ├── screener/        # Stock screener
│   │   │   ├── news/            # News feed
│   │   │   └── alerts/          # Price alerts
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Homepage
│   │   └── globals.css      # Global styles
│   ├── db/
│   │   ├── schema/          # Drizzle schemas
│   │   │   ├── users.ts
│   │   │   ├── tickers.ts
│   │   │   ├── watchlists.ts
│   │   │   ├── alerts.ts
│   │   │   └── cache.ts
│   │   └── index.ts         # Database connection
│   └── lib/
│       └── utils.ts         # Utility functions
├── package.json
├── tsconfig.json            # TypeScript strict config
├── next.config.ts
├── drizzle.config.ts
└── postcss.config.mjs       # Tailwind v4
```

## Database Schema

### Tables

| Table | Description |
|-------|-------------|
| `users` | User accounts (Telegram auth) |
| `tickers` | Stock ticker reference data |
| `user_watchlists` | User's tracked stocks |
| `price_alerts` | Price alert configurations |
| `market_data_cache` | Cached market data |
| `news_cache` | Cached news with AI summaries |
| `user_digests` | AI-generated daily digests |

## Next Steps

1. **Phase 2**: Add API routes for watchlist CRUD
2. **Phase 3**: Integrate financial data API (Finnhub/Alpha Vantage)
3. **Phase 4**: Add Telegram bot with Grammy
4. **Phase 5**: Implement AI summaries with Claude API
