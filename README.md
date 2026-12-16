# Fragranto

A private stock-and-sales dashboard for a one-person perfume business: catalog with
full bottles and decant sizes, per-batch stock and price, a Sold button, expenses, and
revenue/profit charts by day, week, month and year.

## Prerequisites

- Node 24+
- Docker Desktop (running) with the bundled Postgres 16 container

## First run

```bash
docker compose up -d db
npm install
cp .env.example .env.local
```

Edit `.env.local`:

- `APP_PASSWORD` — the login password you want.
- `AUTH_SECRET` — a long random string (for example, 64 hex characters).
- `AUTH_COOKIE_SECURE=false` for local use; `true` when served over HTTPS.

Then:

```bash
npm run db:setup   # creates the schema and the fragranto_test database
npm run seed       # optional sample perfumes and sales (skipped if products exist)
npm run dev        # http://localhost:3000
```

## Screens

- **Dashboard** (`/`) — revenue, profit, expenses and units for the chosen range, a
  revenue/profit chart (Day / Week / Month / Year), and the low-stock list (stock ≤ 2
  per size). Profit is net of recorded expenses.
- **Products** (`/products`) — perfumes, their full bottles and their decant sizes. Each
  purchase is its own batch with its own price, cost and stock, so adding the same size
  again at a new price keeps the old batch intact. Adjust stock with + / −; add one photo
  per perfume; archive a perfume or batch instead of deleting it.
- **Sold** (`/sold`) — record a sale: perfume, batch, quantity, optional buyer, editable
  unit price, optional shipping/packaging cost, and a sale date (today by default, past
  allowed, future rejected). Stock drops and the sale appears everywhere at once.
- **Sales** (`/sales`) — history, newest first. Edit a sale (buyer and shipping are
  optional), or delete it to put its quantity back into stock.
- **Expenses** (`/expenses`) — bank fees, transport, packaging and anything else spent
  outside a sale. Expenses lower profit for the dashboard range; delete one to remove it.

Money is shown in Philippine pesos and all dates group by Asia/Manila days.

Photos are downscaled in the browser and stored in Postgres, so `npm run db:backup`
includes them and nothing extra needs to be uploaded when you deploy. After pulling a
change that adds tables, run `npm run db:setup` once; it is safe to re-run.

## Phone access

Run `ipconfig` and note the IPv4 address of the laptop, then open
`http://<ip>:3000` on the phone (same Wi-Fi). Allow the Windows firewall prompt the
first time. The layout is responsive; the Sold button sits in the bottom bar.

## Theme

The sun/moon button in the header switches light and dark; the choice is remembered.
Dark mode is near-black with a red accent.

## Backup and restore

```bash
npm run db:backup   # writes backups/fragranto-<timestamp>.sql (gitignored)
```

A dump restores into an **empty** database (it creates the tables itself). To check a
backup without touching live data, restore it into a scratch database:

```bash
docker compose exec -T db psql -U fragranto -d postgres -c "CREATE DATABASE fragranto_restore"
cmd /c "docker compose exec -T db psql -U fragranto -d fragranto_restore < backups\<file>.sql"
```

On bash/WSL the last line is simply
`docker compose exec -T db psql -U fragranto -d fragranto_restore < backups/<file>.sql`.
Point `DATABASE_URL` at `fragranto_restore` to inspect it, then drop it again.

## Tests

```bash
npm test           # unit tests: money, Manila dates, session signing
npm run test:db    # database tests against fragranto_test (needs the db container)
```

## Deploying later

The same app runs on a hosted Postgres: set `DATABASE_URL`, `APP_PASSWORD`,
`AUTH_SECRET` and `AUTH_COOKIE_SECURE=true` (behind HTTPS), apply the schema with
`npm run db:setup`, then `npm run build` and `npm start`. Only these environment
variables change between local and hosted.
