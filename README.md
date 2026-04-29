# X-Intel Cosmos

Cosmic-scale dashboard that renders X-Intel tweets as an animated bubble galaxy.

## Requirements

- Node.js 20+
- SQLite DB file (`x-intel.sqlite`) in the project root **or** `X_INTEL_DB_PATH` set to your production path

## Setup

```bash
npm install
cp .env.local.example .env.local
```

Then run:

```bash
npm run dev
```

## Environment variables

- `X_INTEL_DB_PATH` (optional): absolute path to `x-intel.sqlite`. If unset, Cosmos uses `./x-intel.sqlite`.

## API

`GET /api/tweets?from=YYYY-MM-DD&to=YYYY-MM-DD&categories=DeFi,AI&limit=500`

Returns:

- `tweets[]`: tweets with engagement score + bubble radius
- `trending[]`: top keywords for the window
- `meta.dateRange`: overall min/max date available in the DB

