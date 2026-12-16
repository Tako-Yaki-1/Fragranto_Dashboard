# Tidy batch lists after a year of use — design (small change)

Date: 2026-12-17 · Branch: `feat/tidy-batch-lists` · Owner approved in conversation ("sure").

## Problem

After a year of restocking, the database is fine (hundreds of batch rows, aggregates stay cheap),
but two screens pile up:

1. **Product page** — every batch is a row forever, including sold-out and archived ones that
   can no longer be deleted once they have sales.
2. **Sold form size dropdown** — lists every batch, with sold-out ones as disabled noise.

## Goal

Keep the two screens readable no matter how many batches accumulate. No schema change, no math
change.

## Decisions

1. **Product page batch lists** (bottles and each decant size): batches with stock and not
   archived render as today; **sold-out and archived batches collapse** behind a native
   `<details>` summary — `Show N older batches` — using the existing details animation.
2. **Sold form size dropdown**: only batches **with stock** appear; sold-out batches drop out
   entirely (they are unsellable). `listSellableVariants` itself is untouched — the Sales edit
   form still needs every batch (it must be able to keep an original out-of-stock batch).

## Non-goals

No auto-archiving, no data cleanup, no changes to stock math, sales history, or the Available
page (already aggregated per size).

## Verification

Unit tests for the new pure `splitBatches` helper (RED→GREEN); `npm test`, `npm run test:db`,
`tsc`, `next build`; browser check of both screens with seeded multi-batch data; scratch DB
re-seeded after QA.
