# Fragranto "alive & quick" rework — design

Date: 2026-12-17 · Branch: `feat/alive-quick-rework` · Owner approved in conversation.

## Intent

Fix the app's "static" feeling: every action is a form submit and a rerender. Give instant
feedback (toasts with Undo, animated totals, consistent empty states) and shorten the frequent
tasks (record a sale, adjust stock, undo a mistake) without adding pages or reports.

## Context

Private, single-user perfume stock & sales dashboard. Next.js 16 App Router + React 19 +
Tailwind v4 + Postgres (`pg`). PHP peso amounts in integer centavos; dates are Asia/Manila.
Routes: `/` dashboard (stat cards, sales chart, Restock list), `/available` (sellable stock +
Best sellers), `/products` (perfume and stock-batch CRUD, bottle-to-decant conversion), `/sold`
(record a sale), `/sales` (history with edit/delete), `/expenses`, `/login` (shared password).
All mutations are React server actions returning `FormState = { error?: string; ok?: boolean }`.
Motion tokens exist (`--dur-fast 120ms`, `--dur-base 200ms`, `--dur-slow 320ms`, `--ease-out`;
reduced motion keeps color/opacity only). Lighthouse accessibility is 1.0 on every page in both
themes; layouts verified 320–1440px with zero horizontal overflow.

Any visual/UX adjustment during the build goes through the `impeccable`, `ui-ux-pro-max`, and
`modern-web-guidance` skills first instead of ad-hoc taste (owner's standing rule).

## Goals

1. Every mutating action gives immediate visible feedback — a toast with **Undo** where an
   inverse exists — and affected views update without full-page navigation.
2. Common tasks get shorter: one tap to prefill a sale from any size, quick stock +1, inline
   stock stepper on batch rows.
3. Motion stays in the existing token language; reduced motion keeps color/opacity only.
4. Empty states and microcopy become one consistent pattern.
5. Desktop keyboard shortcuts: `/` focuses the page's search, `N` opens /sold.

## Non-goals

Reports page, PWA/notifications, public catalog, promos/utang fields, undo bin or audit log,
semantic danger palette rework, chart redesign, **any schema change** (Neon stays as-is), and
changes to the agreed dashboard math/labels (Revenue = qty × selling price; Gross profit =
revenue − stock cost − shipping; Net profit = gross profit − expenses). Auth, backups and
scripts untouched.

## Anti-goals

- Motion that slows tasks (nothing over 320ms on interactions).
- Toasts covering the mobile Sell FAB or the bottom nav.
- Anything requiring new tables/columns.
- Making delete destructive-first: deletes keep their existing confirm dialogs.

## Approaches considered

1. **Feel & feedback only** — toasts, motion, empty states; no flow changes. Low risk, tasks
   stay just as long.
2. **Shorter tasks only** — quick actions and prefills; no feedback layer. Faster but still flat.
3. **Insights instead** (sparklines, Today strip, profit-by-size ranking) — deferred Reports
   territory the owner already cut.

**Chosen: 1 + 2 combined, 3 deferred.** The owner's complaint was the flat, static feel;
feedback plus shorter tasks covers it without new screens. Tradeoff: touches more screens —
mitigated by small shared components and the existing test suite.

## Decided specifics (owner answers included)

1. **Toasts with Undo** — one small client component, `role="status"`, auto-dismiss ~6s,
   positioned above the mobile bottom nav. Feedback is **toast-on-success** (owner Q1a), not
   optimistic updates. Undo covers the five flows below (owner Q2a); edits and the bottle
   conversion show a plain "Saved"/"Converted" toast without undo.
   - **Record sale**: `recordSale` stops redirecting and returns `{ ok: true, saleId }`. /sold
     stays open ready for the next sale (perfume/size kept, qty resets to 1, buyer/date kept).
     Undo → existing `deleteSaleAction` (returns stock).
   - **Delete sale**: capture the row client-side before deleting; Undo → new
     `recreateSaleAction` on existing `createSale`, passing the **captured** unit cost
     explicitly (createSale otherwise stamps today's batch cost — correctness fix from the
     builder check). Re-deducts stock; the new sale id is acceptable.
   - **Delete expense**: same pattern via new `recreateExpenseAction` on existing `createExpense`.
   - **Archive product/variant**: Undo → existing restore action.
   - **Stock adjust (stepper and quick +1)**: Undo → the same action with the opposite delta.
     Repeated nudges share one toast, and Undo reverts **all** nudges since that toast (single
     opposite delta), never leaving stock silently off.
2. **"Sell this"** on Available size rows and Best seller rows → `/sold?variant=<id>`; /sold
   preselects product + size + **the first active batch with stock** (same rule as Restock +1)
   and that batch's price. The size dropdown shows exactly which batch is selected so the
   price is never hidden. Still a manual submit — no accidental sales.
3. **Quick restock +1** on Restock rows → `adjustStockAction` on the first active batch of that
   size. `getDashboard`'s lowStock rows gain that batch id (query change only).
4. **Inline stock stepper** (− qty +) on product batch rows; the Manage fold keeps price/cost/
   volume edit, archive, delete.
5. **Animated totals** on dashboard stat cards, reusing the existing 220ms eased count-up
   pattern (instant under reduced motion).
6. **One empty-state style**: dashed card, centered, one sentence + one action.
7. **Keyboard** (desktop): `/` focuses the page's search, `N` goes to /sold. Ignored while
   typing in inputs; no visible hint required.

## Left to the builder

- Toast copy and exact placement/margins per breakpoint; toasts replace rather than stack.
- Keyboard hint affordance (none is acceptable); `/` is a no-op on pages without search.
- Exact empty-state copy per page.
- Whether the `recordSale` redirect change requires adjusting the `/sales?new=` highlight flow
  (a reasonable fallback keeps that flow).

## Verification

- Unit tests for new pure helpers (prefill selection from search params, undo payload building).
- DB tests for `recreateSaleAction` / `recreateExpenseAction` semantics and the stock-adjust undo.
- `tsc`, `npm test`, `npm run test:db`, `next build`.
- Browser pass 320/375/768/1440 in light + dark: no overflow, toasts clear of the nav, keyboard
  shortcuts, Lighthouse accessibility stays 1.0.
- Scratch `fragranto_test` DB re-seeded after QA.
