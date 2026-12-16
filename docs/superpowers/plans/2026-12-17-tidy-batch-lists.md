# Tidy batch lists — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the product page and Sold dropdown readable as batches accumulate over a year.

**Architecture:** One pure helper splits a batch list into current (in stock, active) and older
(sold-out/archived) batches; the product page renders older ones behind a `<details>` toggle; the
Sold form filters its size dropdown to batches with stock.

**Tech Stack:** Next.js 16 + React 19, node:test.

**Spec:** `docs/superpowers/specs/2026-12-17-tidy-batch-lists-design.md`

## Global Constraints

- No schema changes; no changes to stock/profit math; `listSellableVariants` untouched (Sales edit depends on it).
- Product page keeps showing in-stock batches exactly as today.

## Review Focus

1. A size with **zero** in-stock batches must not vanish from the product page — its older batches still render behind the toggle. Test: Task 1 unit test.
2. The Sold form must still be usable when a product has no in-stock batch — empty dropdown, Sold disabled. Test: Task 2 browser check.

---

### Task 1: Collapse older batches on the product page

**Files:**
- Create: `lib/batches.ts`, `tests/unit/batches.test.ts` (add to `package.json` test script)
- Modify: `components/product-card.tsx`

**Interfaces:**
- Produces: `splitBatches(rows: Variant[]): { current: Variant[]; older: Variant[] }` — current = not archived and stock > 0; older = everything else (order preserved). Product card renders `current` rows as today; when `older.length > 0`, appends `<details>` with summary `Show N older batch(es)` and the older rows inside.

- [ ] **Step 1: Write the failing unit test** (`tests/unit/batches.test.ts`): in-stock active batches go to `current`; sold-out and archived go to `older`; order preserved; a list with no in-stock batches leaves `current` empty and everything in `older`.
- [ ] **Step 2: Run** `npm test` — expect FAIL (module missing).
- [ ] **Step 3: Implement** `lib/batches.ts`; use it in `product-card.tsx` for both the bottle list and each size's decant list.
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: seeded data shows current batches open and older ones behind the toggle; `git checkout -- next-env.d.ts`.
- [ ] **Step 6: Commit** — `git commit -m "feat: collapse sold-out and archived batches on product cards"`.

### Task 2: Sold dropdown shows only sellable batches

**Files:**
- Modify: `components/sold-form.tsx`

**Interfaces:**
- Consumes: existing `variants` prop (unchanged).
- Produces: the Size `<select>` lists only batches with `stock > 0`; selection/profit logic unchanged (it reads the same filtered list).

- [ ] **Step 1: Implement** the dropdown filter in `sold-form.tsx`.
- [ ] **Step 2: Verify** — `npx.cmd tsc --noEmit`; `npm run build`; browser: dropdown has no disabled sold-out options; Sell-this prefill still lands on an in-stock batch; a product whose batches are all empty shows an empty dropdown with Sold disabled; `git checkout -- next-env.d.ts`.
- [ ] **Step 3: Commit** — `git commit -m "feat: Sold dropdown lists only batches with stock"`.

### Task 3: Final QA

- [ ] **Step 1:** `npm test`, `npm run test:db`, `npx.cmd tsc --noEmit`, `npm run build`.
- [ ] **Step 2:** Browser sweep at 320 and 1440 (light + dark): product cards, Sold form, no overflow; re-seed scratch DB.
