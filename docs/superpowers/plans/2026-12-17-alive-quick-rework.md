# Fragranto "alive & quick" rework — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Fragranto respond instantly (toasts with Undo, animated totals, one empty-state language) and shorten repeated tasks (Sell this prefill, quick restock +1, inline stock stepper, `/` and `N` shortcuts) — no new pages, no schema change.

**Architecture:** One client `ToastProvider` mounted in `AppShell` with a `useToast()` hook (replace-by-id, 6s auto-dismiss) backs all feedback. Server actions keep their `FormState` contract (`recordSale` additionally returns `saleId`; two new `recreate*Action`s reuse existing create queries). Prefill data flows through existing server pages as props; a small pure helper owns the "which batch" rule.

**Tech Stack:** Next.js 16 App Router + React 19 server actions, Tailwind v4 tokens, `pg`, node:test suites (unit via `tsx`, DB against `fragranto_test`).

**Spec:** `docs/superpowers/specs/2026-12-17-alive-quick-rework-design.md`

## Global Constraints

- No schema changes; Neon stays as-is (`db/schema.sql` untouched).
- Dashboard math/labels unchanged (Revenue = qty × selling price; Gross profit = revenue − stock cost − shipping; Net profit = gross profit − expenses).
- Interaction motion ≤ 320ms using existing tokens; reduced-motion keeps color/opacity only (no movement).
- Toasts must never cover the mobile bottom nav or FAB (fixed above `bottom-[calc(5.25rem+env(safe-area-inset-bottom))]`, `sm:bottom-6`, `z-40`).
- Deletes keep their existing confirm dialogs; undo is never destructive-first.
- Accessibility stays Lighthouse 1.0 on every page in light + dark; zero horizontal overflow at 320–1440.
- Visual/UX adjustments go through the `impeccable`, `ui-ux-pro-max`, and `modern-web-guidance` skills before coding (owner rule).
- Scratch DB only: `fragranto_test`; re-seed after QA (`TRUNCATE … RESTART IDENTITY CASCADE` + `node scripts/seed.mjs` with `TEST_DATABASE_URL`).

## Review Focus

1. **Rapid +1 taps before the server answers** → the toast's Undo must revert the full aggregated delta, never fewer steps. Test: Task 7 browser check taps +1 ×3 fast, Undo restores exact prior stock; DB `adjustStock` floor test already guards negative stock (tests/db/products.test.ts).
2. **Undo after stock moved underneath** (e.g. last piece sold elsewhere) → recreate/undo fails with a visible "Couldn't undo" toast and changes nothing. Test: Task 3 DB test asserts insufficient stock returns `{ ok:false }` with stock untouched.
3. **Recreated sale stamped with today's batch cost** → recreate must keep the captured cost. Test: Task 3 DB test changes the batch cost between delete and recreate and asserts the sale keeps the captured cost.
4. **Toast overlapping mobile nav/FAB** → fixed above nav at 320px. Test: Task 11 browser check measures toast bottom vs nav top at 320/375.
5. **Shortcuts firing while typing** (`/`, `N` inside inputs) → ignored in inputs/textarea/select/contenteditable. Test: Task 10 browser check types `/` into a search box and asserts focus stays.

---

### Task 1: Toast system

**Files:**
- Create: `components/toast.tsx`
- Modify: `components/app-shell.tsx` (mount provider inside the root div)

**Interfaces:**
- Consumes: nothing.
- Produces: `ToastProvider` (client, wraps children), `useToast(): { show(input: ToastInput): void }` where `ToastInput = { id?: string; message: string; undoLabel?: string; undo?: () => void }`. Behavior: at most one toast visible; a new `show` replaces it; `show` with the same `id` as the visible toast updates message + undo and restarts the 6s timer; undo button submits via `startTransition` and then dismisses; auto-dismiss 6s; fixed position per Global Constraints; `role="status"`; `aria-live` polite; motion-reduce disables slide/fade movement (opacity only).

- [ ] **Step 1: Implement `components/toast.tsx`** — context + host exactly per the interface above. No styling beyond tokens/`card`-like surface; position per Global Constraints.
- [ ] **Step 2: Mount in `components/app-shell.tsx`** — wrap the whole shell content with `<ToastProvider>` so any client component in a page can call `useToast()`.
- [ ] **Step 3: Verify** — `npx.cmd tsc --noEmit` exits 0; `npm run build` compiles; `git checkout -- next-env.d.ts`.
- [ ] **Step 4: Commit** — `git commit -m "feat: toast host with replace-by-id and undo action"`.

### Task 2: Record sale stays open + Undo

**Files:**
- Modify: `lib/types.ts` (add `saleId?: number` to `FormState`)
- Modify: `app/actions/sales.ts` (`recordSale`)
- Modify: `components/sold-form.tsx`

**Interfaces:**
- Consumes: Task 1 `useToast`.
- Produces: `recordSale` returns `{ ok: true, saleId: number }` instead of `redirect(...)` (keep the four `revalidatePath` calls; drop the `redirect` import). `SoldForm` uses the returned `saleId`.

- [ ] **Step 1: Implement** — in `recordSale`, replace `redirect(...)` with `return { ok: true, saleId: result.id };`. In `SoldForm`: on success keep `productId`/`variantId`/`price` and `buyer`/`soldDate`, reset `qty` to `"1"`, and show `toast.show({ id: "sale-recorded", message: "Sale recorded", undoLabel: "Undo", undo: () => startTransition(() => deleteSaleAction({}, fdOf(saleId))) })`; if the undo action returns `{ error }`, show `toast.show({ message: "Couldn't undo" })`. Keep the existing error paragraph for failures.
- [ ] **Step 2: Verify** — `npx.cmd tsc --noEmit` clean; `npm run build` compiles; browser: record a sale on /sold → no navigation, form keeps perfume/size, toast appears with working Undo that restores stock; `git checkout -- next-env.d.ts`.
- [ ] **Step 3: Commit** — `git commit -m "feat: recorded sales stay on /sold with an undo toast"`.

### Task 3: Undo a deleted sale

**Files:**
- Modify: `lib/queries.ts` (`createSale`)
- Modify: `app/actions/sales.ts` (add `recreateSaleAction`)
- Modify: `components/delete-button.tsx` (add `onSuccess?: () => void`)
- Modify: `components/sale-row.tsx` (capture fields, wire undo toast)
- Test: `tests/db/sales.test.ts`

**Interfaces:**
- Consumes: Task 1 `useToast`.
- Produces: `createSale(input: { …, unitCostCents?: number })` — when set, the inserted sale's `unit_cost_cents` uses it instead of the batch's current cost. `recreateSaleAction(prev, fd)` reads `variantId, qty, unitSell, unitCost, extraCost, buyer, soldDate` (validations copied from `updateSaleAction`), calls `createSale` with the captured `unitCostCents`, `refreshes /sales /available / /products /sold` (same as existing sales actions), returns `{ ok: true } | { error }`. `DeleteButton` gains `onSuccess?: () => void` called once when its action returns `{ ok: true }`.

- [ ] **Step 1: Write the failing DB test** (in `tests/db/sales.test.ts`): seed a product + variant, record a sale, capture its fields, delete it, change the batch's cost via `updateVariant`, then assert `createSale({ …captured, unitCostCents: capturedCost })` succeeds, the new sale keeps the captured cost (not the changed batch cost), and stock decreased by qty. Also assert a second call with qty exceeding stock returns `{ ok: false }` and stock is untouched.
- [ ] **Step 2: Run** `npm run test:db` — expect FAIL (no `unitCostCents` support).
- [ ] **Step 3: Implement** `createSale` `unitCostCents` + `recreateSaleAction` + `DeleteButton.onSuccess` + `sale-row.tsx` wiring: on delete success show `toast.show({ id: "sale-deleted", message: "Sale deleted", undoLabel: "Undo", undo: () => startTransition(recreateSaleAction with captured FormData) })`; on recreate error show `toast.show({ message: "Couldn't undo" })`.
- [ ] **Step 4: Run** `npm run test:db` — expect PASS.
- [ ] **Step 5: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: delete a sale on /sales → toast Undo restores the sale with same amounts and stock; `git checkout -- next-env.d.ts`.
- [ ] **Step 6: Commit** — `git commit -m "feat: undo a deleted sale by recreating it with captured amounts"`.

### Task 4: Undo a deleted expense + Undo for archived rows

**Files:**
- Modify: `app/actions/expenses.ts` (add `recreateExpenseAction`)
- Modify: `components/expense-row.tsx`
- Modify: `components/archive-product-button.tsx` (toast + undo on archive success)
- Modify: `components/variant-row.tsx` (variant Archive/Restore becomes `useActionState`; undo toast on archive)

**Interfaces:**
- Consumes: Task 1 `useToast`, Task 3 `DeleteButton.onSuccess`.
- Produces: `recreateExpenseAction(prev, fd)` reads `amount, note, spentDate` (same validations as `addExpenseAction`), calls existing `createExpense`, `revalidatePath("/")` + `/expenses`, returns `{ ok: true } | { error }`. Archive undo: after a successful **archive** (`archived=true`), show `toast.show({ id: "archive-<kind>-<id>", message: "Archived", undoLabel: "Undo", undo: () => the same action with archived=false })`; restore stays a direct submit with no toast.

- [ ] **Step 1: Implement** `recreateExpenseAction`; in `expense-row.tsx` capture `amountCents/note/spentAt` before delete, and in `DeleteButton.onSuccess` show the undo toast calling `recreateExpenseAction` with the captured FormData (error → "Couldn't undo").
- [ ] **Step 2: Implement** the archive undo in `archive-product-button.tsx` and `variant-row.tsx` (variant archive form switches to `useActionState(archiveVariantAction)` so success can raise the toast; restore submits directly, no toast).
- [ ] **Step 3: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: delete an expense → Undo recreates it; archive a product and a variant → Undo restores both; `git checkout -- next-env.d.ts`.
- [ ] **Step 4: Commit** — `git commit -m "feat: undo a deleted expense and archived rows"`.

### Task 5: Quick restock +1 on Restock rows

**Files:**
- Modify: `lib/types.ts` (`LowStock` gains `batchId: number`)
- Modify: `lib/queries.ts` (lowStock query)
- Modify: `tests/db/dashboard.test.ts` (expectations gain `batchId`)
- Create: `components/restock-plus.tsx`
- Modify: `app/(app)/page.tsx`, `app/(app)/loading.tsx` (skeleton rows gain a small button placeholder)

**Interfaces:**
- Consumes: Task 1 `useToast`.
- Produces: `getDashboard`'s `lowStock` rows include `batchId` — the first active batch (`NOT v.archived`, ordered `created_at, id`) of that product+kind+size. `RestockPlus({ batchId }: { batchId: number })` client button labelled `+1` that calls `adjustStockAction` with `op=in, qty=1` and shows toast `{ id: "restock-<batchId>", message: "+1 piece", undoLabel: "Undo", undo: opposite delta }`.

- [ ] **Step 1: Update DB test expectations** — existing `lowStock` deep-equals gain `batchId`; add an assertion that `batchId` is the oldest active batch when a size has several.
- [ ] **Step 2: Run** `npm run test:db` — expect FAIL.
- [ ] **Step 3: Implement** the query change, `RestockPlus`, and wire it into the Restock rows on the dashboard page; update the restock skeleton rows.
- [ ] **Step 4: Run** `npm run test:db` — expect PASS.
- [ ] **Step 5: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: +1 increments stock, Undo restores; `git checkout -- next-env.d.ts`.
- [ ] **Step 6: Commit** — `git commit -m "feat: one-tap restock from the dashboard Restock list"`.

### Task 6: "Sell this" prefill from Available and Best sellers

**Files:**
- Modify: `lib/available.ts` (`AvailableSize` gains `sellBatchId: number | null`, `sellBatchSellCents: number | null`)
- Modify: `components/best-sellers.tsx` (items gain `sellBatchId?: number | null`; render a **Sell** link)
- Modify: `app/(app)/available/page.tsx` (compute `sellBatchId` map from `products`; pass to sizes + sellers; render Sell on size rows)
- Modify: `app/(app)/sold/page.tsx` (read `searchParams.variant`, pass `initialVariantId` to `SoldForm`)
- Modify: `components/sold-form.tsx` (accept `initialVariantId?: number | null`)
- Create: `lib/sold.ts` with `pickPrefill(variants: SellableVariant[], initialVariantId: number | null): { productId: number; variantId: number; price: string } | null`
- Create: `tests/unit/sold.test.ts`
- Modify: `package.json` (add `tests/unit/sold.test.ts` to the `test` script)

**Interfaces:**
- Consumes: existing `SellableVariant` list already passed to `SoldForm`.
- Produces: `pickPrefill` returns the variant matching `initialVariantId` when it is active with stock, else the **first active batch with stock** of that product+kind+size, else `null`; `price` is `(sellCents / 100).toFixed(2)`. `SoldForm` applies it once on mount (`useEffect`, empty deps): sets `productId`, `variantId`, `price`.

- [ ] **Step 1: Write the failing unit test** `tests/unit/sold.test.ts`: fixture of `SellableVariant`s (two batches of one size with stock, one archived, one empty); assert `pickPrefill` picks the explicit id, the first active with stock when `initialVariantId` is null, the fallback within the same size when the given id is empty/archived, and `null` when nothing has stock.
- [ ] **Step 2: Run** `npm test` — expect FAIL.
- [ ] **Step 3: Implement** `lib/sold.ts`, `available.ts` batch fields (first active batch **with stock**, ordered as variants arrive), the Sell links (`/sold?variant=<id>`, `btn btn-outline !min-h-11 !px-3 !text-xs`), the `/sold` search param + `SoldForm` mount effect. Update `tests/unit/available.test.ts` deep-equals for the two new fields.
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: Sell on a size row opens /sold preselected and correctly priced; Best-sellers row Sell works; `git checkout -- next-env.d.ts`.
- [ ] **Step 6: Commit** — `git commit -m "feat: one-tap Sell this prefill from Available and Best sellers"`.

### Task 7: Inline stock stepper with aggregated Undo

**Files:**
- Modify: `components/variant-row.tsx`

**Interfaces:**
- Consumes: Task 1 `useToast` (replace-by-id), existing `adjustStockAction`.
- Produces: the batch row's stock form becomes a stepper: `−` and `+` buttons flanking the existing qty input (same names `qty`, `op=out|in`, same pending states). After each successful adjust, show `toast.show({ id: "stock-<variantId>", message: cumulative delta like "+3 pieces" / "−2 pieces", undoLabel: "Undo", undo: () => post the opposite cumulative delta })`; the cumulative delta resets when the toast is replaced ~6.5s later (local `setTimeout` ref). Rapid taps accumulate into one toast (Review Focus 1).

- [ ] **Step 1: Implement** the stepper + aggregated toast in `variant-row.tsx`.
- [ ] **Step 2: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: tap +1 ×3 quickly → one toast reading +3, Undo restores exact prior stock; single −1 with qty input still works; floor-at-zero error still surfaces inline; `git checkout -- next-env.d.ts`.
- [ ] **Step 3: Commit** — `git commit -m "feat: inline stock stepper with one aggregated undo"`.

### Task 8: Animated dashboard totals

**Files:**
- Create: `components/animated-number.tsx`
- Modify: `components/stat-card.tsx` (add optional `animateCents?: number`, `animateUnits?: number`; mark file `"use client"`)

**Interfaces:**
- Consumes: the 220ms eased count-up pattern already in `components/sold-form.tsx` (`useAnimatedCents`).
- Produces: `AnimatedNumber({ cents, className })` and `AnimatedNumber({ units, className })` (discriminate via a `unit?: boolean` prop or two exports — builder's choice, keep one file); instant when `prefers-reduced-motion: reduce`. `StatCard` renders the animated value when the matching prop is set, else the plain string `value`.

- [ ] **Step 1: Implement** `animated-number.tsx` by extracting the existing rAF hook from `sold-form.tsx` into the shared component and reusing it there (`sold-form.tsx` keeps working).
- [ ] **Step 2: Wire** the five "This period" cards on the dashboard (units + four money values) to the animated props.
- [ ] **Step 3: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: record a sale then view / → revenue/net climb over ~220ms; reduced-motion shows the final value instantly; `git checkout -- next-env.d.ts`.
- [ ] **Step 4: Commit** — `git commit -m "feat: dashboard totals count up after actions"`.

### Task 9: One empty-state language

**Files:**
- Create: `components/empty-state.tsx`
- Modify: `app/(app)/sales/page.tsx`, `app/(app)/products/page.tsx`, `app/(app)/expenses/page.tsx`, `app/(app)/available/page.tsx` (page-level empties only; search no-matches stays as-is)

**Interfaces:**
- Consumes: nothing.
- Produces: `EmptyState({ title: string; children?: ReactNode })` — `rounded-2xl border border-dashed border-line p-8 text-center` with a one-sentence `title` and optional action slot.

- [ ] **Step 1: Implement** `empty-state.tsx` and replace the page-level empty blocks (sales "No sales yet" card, products "No perfumes yet", expenses hint, available "Nothing in stock yet") keeping each page's existing sentence and action.
- [ ] **Step 2: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser glance on an empty-looking page (scratch DB with a filter to show NoMatches is unchanged); `git checkout -- next-env.d.ts`.
- [ ] **Step 3: Commit** — `git commit -m "feat: one shared empty-state style"`.

### Task 10: Keyboard shortcuts

**Files:**
- Create: `components/keyboard-shortcuts.tsx`
- Modify: `components/app-shell.tsx` (mount once)

**Interfaces:**
- Consumes: nothing.
- Produces: `KeyboardShortcuts` client component, no props. Keydown on `document`: ignore when the target is `input, textarea, select, [contenteditable]` or a modifier key is held; `/` (desktop viewport `≥1024px`) focuses the first `input[type="search"]` on the page (no-op when none); `N` navigates to `/sold` via `next/navigation` router.

- [ ] **Step 1: Implement** and mount in `app-shell.tsx`.
- [ ] **Step 2: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: `/` focuses search on /sales and does nothing while typing in it; `N` opens /sold from desktop viewport; neither fires at a 375px-wide viewport; `git checkout -- next-env.d.ts`.
- [ ] **Step 3: Commit** — `git commit -m "feat: desktop / and N shortcuts"`.

### Task 11: Final verification + QA

**Files:** none new.

- [ ] **Step 1: Full suite** — `npx.cmd tsc --noEmit`; `npm test`; `npm run test:db`; `npm run build`; `git checkout -- next-env.d.ts`.
- [ ] **Step 2: Impeccable** — `.opencode/skills/impeccable/scripts/impeccable.cmd detect --json --changed` returns no findings.
- [ ] **Step 3: Browser sweep** — 320/375/768/1440, light + dark, every page: zero horizontal overflow; toasts clear of nav/FAB; record→undo, delete→undo (sale + expense), archive→undo (product + variant), restock +1→undo, stepper aggregate undo, Sell prefill, shortcuts, animated totals; Lighthouse accessibility 1.0 on `/`, `/available`, `/products`, `/sales`, `/expenses` both themes.
- [ ] **Step 4: Re-seed scratch DB** — `TRUNCATE sales, variants, products, expenses RESTART IDENTITY CASCADE` on `fragranto_test`, then `$env:DATABASE_URL = $TEST_DATABASE_URL; node scripts/seed.mjs`.
- [ ] **Step 5: Commit** any straggler fixes; report results with evidence.
