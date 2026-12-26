# MZ Budget changelog

Changes MZ Budget makes on top of Actual Budget. Base: Actual v26.12.0.

## Unreleased

- Phone Plan laid out like YNAB's (flags `mzMobile` + `mzPlan`): large month
  header with month picker, focused views, edit mode and ⋮ menu; Ready to
  Assign pill and a Start Assigning / Fix This card; full-width rows with
  target bars; larger type that follows the phone's text size; new tab bar
  with a count of transactions to approve.
- Euro amounts read "€1.234,56" and "−€1,00"; existing budgets get this format
  once, unless they use another currency.
- On phones, tapping a payment notification puts the payment in the budget as
  not yet approved and opens the swipe review on it.
- Payment notifications: a phone automation sends card payments to
  `/mz-push/ingest`, the phone gets a Web Push, and the payment is approved on
  the new "Payments to approve" page (`mz-docs/PUSH.md`).
- Plan on desktop: the month's Auto-Assign moved from the Inspector into the
  Assign button (tabs Auto / Manually), as in YNAB.
- YNAB-style phone screens (flag `mzMobile`): Home, Plan, Spending, Accounts
  and Reflect tabs with a floating add button; Assign button with Auto-Assign;
  per-category sheet (assign with + / −, move money, target); card review:
  swipe right to approve, left to skip, with undo.
- Enable Banking consent lasts up to 180 days (the bank's maximum).
- Imported transactions wait for approval: tinted rows, "N transactions to
  approve" banner with Approve all, Approve in the selection menu; editing a
  row approves it. Flag `mzRegister`.
- Plan Inspector (right panel): month summary, Auto-Assign (Underfunded,
  Assigned/Spent Last Month, averages, Reduce Overfunding, Reset), category
  details with Available breakdown, notes.
- YNAB targets: Weekly / Monthly / Yearly / Custom (every N months) with
  "Set aside" or "Refill up to", and "Have a balance of" (optionally by a
  date). Progress bars in the grid, "X more needed" text, snooze per month.
- New budgets start in EUR, DD/MM/YYYY, 1.000,33, week from Monday, and
  Reflect opens with YNAB's five reports.
- Actual's redesigned sidebar (account groups, closed accounts, sync status),
  kept dark. YNAB-coloured Available pills on mobile.
- `mz-docs/MULTI-USER.md`: separate budgets for more people on one server.
- YNAB-style Plan screen behind the `mzPlan` flag (envelope budgets): one
  month, Ready to Assign pill with breakdown, Assign / Fix This, grid with
  Assigned · Activity · Available pills and target progress, `+50`-style
  math in Assigned, Move / Cover popovers, focused views (Underfunded,
  Overfunded, Money Available, Overspent), inline add/rename/hide/delete.
- e2e: Actual's suite runs with MZ customisations off (`src/mz/compat.ts`);
  MZ features get their own `e2e/mz-*.test.ts`.
- MZ theme (light + dark): teal/amber palette built on upstream tokens, passes
  every contrast pair in the theme test (upstream light misses 10). Default
  for "System default"; Actual Light/Dark still selectable.
- YNAB terminology (Ready to Assign, Assigned, Plan, Reflect, Move money…)
  behind the `mzTerminology` flag; new Settings section "MZ Budget features".
- Rebrand: MZ Budget logo (concept C, "Blocks"), favicons, PWA icons and manifest,
  page title; "Actual" → "MZ Budget" in all UI copy via an i18n post-processor;
  About → Credits row and NOTICE file crediting Actual Budget.
- Phase 0: code map (`ARCHITECTURE-NOTES.md`), upstream patch log, changelog.
