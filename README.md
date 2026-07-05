# AZeal Admin Panel

Standalone mirror of the AZeal operations dashboard from the [Azeal](https://github.com/Apollosankii/Azeal) monorepo.

This repository is updated automatically when `main` or `master` is pushed in the monorepo (see `.github/workflows/admin-panel-sync.yml` there).

## Quick start

```bash
pnpm install
cp .env.example .env   # set Supabase + Maps keys
pnpm dev
```

## Build & deploy

```bash
pnpm build
pnpm deploy:admin    # Firebase Hosting (jamal-ride-hailing)
```

## Structure

- `apps/admin` — Vite + React admin dashboard
- `packages/core` — shared Supabase client and admin APIs
- `packages/hooks` — shared React Query hooks
