# Fragranto

A private stock-and-sales dashboard for a one-person perfume business: a catalogue of
full bottles and decant sizes, per-batch stock and pricing, bottle-to-decant conversion,
one-tap selling, expenses, and a standard profit-and-loss dashboard.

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

- **Dashboard** (`/`) — a profit-and-loss summary for the chosen range in statement
  order: Capital investment → Revenue → − Cost of goods sold → Gross profit →
  − Other operating expenses → Net profit, plus catalogue-and-stock cards (products,
  available stock, out of stock, restock alerts, inventory value) and a
  revenue/profit chart (Day / Week / Month / Year) beside the Restock list with
  one-tap +1 restock. Revenue, Gross profit and Net profit show how they changed
  versus the previous period.
- **Available** (`/available`) — what can be sold right now, one line per size with
  price and stock, plus a Best sellers card for the last 30 days (tap a row for its
  gross profit and margin). "Sell" on any size opens the Sold form preselected.
- **Products** (`/products`) — perfumes, their full bottles and their decant sizes.
  Each purchase is its own batch with its own price, cost and stock, so adding the
  same size again at a new price keeps the old batch intact. Sold-out and archived
  batches collapse behind "Show N older batches". A full bottle can be **Converted**
  into decants: it consumes one bottle and splits its whole cost — plus the empty
  decant bottle cost you enter — across the pieces produced. The conversion is
  recorded on each decant batch (source bottle, container cost, date) and is an
  inventory transfer only: it never touches revenue or profit. Adjust stock with
  the − / + stepper; one photo per perfume; archive instead of deleting anything
  with sales history.
- **Sold** (`/sold`) — record a sale: perfume, batch, quantity, optional buyer,
  editable unit price, optional shipping/packaging cost, and a sale date (today by
  default, past allowed, future rejected). The form stays open for the next sale and
  every recording can be undone for a few seconds. "Sell this" taps from Available
  land here preselected.
- **Sales** (`/sales`) — history, newest first, with a live totals bar that follows
  the search box. Edit a sale (buyer and shipping are optional), or delete it to put
  its quantity back into stock — also undoable for a few seconds.
- **Expenses** (`/expenses`) — costs not already entered on a sale (bank fees,
  transport, supplies). Delete is undoable for a few seconds.

## Formulas

- **Revenue** = Σ qty × selling price
- **Cost of goods sold (COGS)** = Σ qty × unit cost — the inventory cost of what was sold
- **Gross profit** = Revenue − COGS
- **Sale costs** = Σ shipping/packaging paid on those sales
- **Operating expenses** = the expenses ledger (bank fees, transport, supplies)
- **Net profit** = COGS − Operating expenses (the owner's chosen definition — not the
  textbook formula, which would be Gross profit − Sale costs − Operating expenses)
- **Inventory value** = Σ stock × unit cost for active batches
- **Capital investment** = COGS + current Inventory value (display only — it is not
  deducted in any profit formula; Sale costs still appear in the chart tooltip)

Each sale snapshots its own unit cost at sell time, so profit history stays correct
even when the same size is later bought at different prices. Money is shown in
Philippine pesos and all dates group by Asia/Manila days.

Photos are downscaled in the browser and stored in Postgres, so `npm run db:backup`
includes them and nothing extra needs to be uploaded when you deploy. After pulling a
change that adds tables, run `npm run db:setup` once; it is safe to re-run.

## Phone access and install

Run `ipconfig` and note the IPv4 address of the laptop, then open
`http://<ip>:3000` on the phone (same Wi-Fi). Allow the Windows firewall prompt the
first time. The layout is responsive; the Sold button sits in the bottom bar.

The site is an installable PWA: on the phone, open the browser menu and choose
"Install app" / "Add to Home Screen" — it then opens fullscreen with the Fragranto
icon. Pages still need internet.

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
npm test           # unit tests: money, Manila dates, sessions, availability, search
npm run test:db    # database tests against fragranto_test (needs the db container)
```

## Deploying later

The same app runs on a hosted Postgres: set `DATABASE_URL`, `APP_PASSWORD`,
`AUTH_SECRET` and `AUTH_COOKIE_SECURE=true` (behind HTTPS), apply the schema with
`npm run db:setup`, then `npm run build` and `npm start`. Only these environment
variables change between local and hosted.
