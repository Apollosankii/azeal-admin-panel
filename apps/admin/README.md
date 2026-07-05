# AZeal Admin Dashboard

Vite + React web app for operations management. Deployed via Firebase Hosting.

## Quick Start

```bash
# From monorepo root
pnpm install
pnpm --filter @ride-hailing/admin dev
```

## Key Features

- Ride lifecycle management (detail view, event timeline, cancel/rematch)
- Live tracking dashboard (map + active rides + driver positions)
- Driver management (approvals, documents, earnings)
- Rider management (profiles, ride history, saved places)
- Fleet vehicle management
- Fare configuration editor
- Support ticket management
- System notifications dashboard
- Payments and commissions overview
- Promotions management (referral codes, trip goals)
- Analytics and reports

## Architecture

```
apps/admin/
├── public/                 # Static assets
├── src/
│   ├── components/         # Shared components
│   │   ├── layout/         # Admin layout (shell, top bar, sidebar)
│   │   ├── shared/         # Shared UI patterns
│   │   └── ui/             # Lower-level UI primitives
│   ├── hooks/              # TanStack Query hooks (24 hooks)
│   ├── lib/                # API client, mock data (removed), utilities
│   ├── providers/          # React context providers
│   └── routes/             # TanStack Router file-based routes
└── dist/                   # Build output (gitignored)
```

## Data Source

**All panels use live Supabase API data.** Mock data has been fully removed. The app requires:
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon key
- `VITE_GOOGLE_MAPS_WEB_API_KEY` — Browser-restricted Google Maps JavaScript API key (required for live map tiles on dashboard and command center)
- `VITE_SENTRY_DSN` — Sentry error monitoring (optional)

Copy root `.env.example` to `.env` at the monorepo root (or `apps/admin/.env`) and set the values above. Restart the dev server after changing env vars.

**Map markers:** Driver markers require online drivers with rows in `driver_locations`. Rider presence on the map is shown as pickup/dropoff pins until a trip is active; live rider GPS appears during `arriving` / `in_progress` rides.

## Deploy

```bash
# Build
pnpm --filter @ride-hailing/admin build

# Deploy to production
firebase deploy --only hosting

# Deploy to staging channel
firebase hosting:channel:deploy staging
```

## Error Handling

- Sentry `ErrorBoundary` at layout level — shows "Data Unavailable — Retry" on failures
- All data-fetching hooks use `QueryState` component for loading/error/empty states
- Route-level guard: non-admin users redirected to login

## Known Issues

- **Admin roles**: Currently checks Supabase user role; route-level guard redirects non-admin users
