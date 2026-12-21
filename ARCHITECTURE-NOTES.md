# MZ Budget — architecture notes (Actual v26.12.0)

Map of the upstream code MZ Budget builds on. Paths are relative to
`packages/`. `#x` = `desktop-client/src/x`.

## Budget page (envelope)

- Entry: `desktop-client/src/components/budget/index.tsx`. Grid:
  `DynamicBudgetTable.tsx`, `BudgetTable.tsx`, `RenderMonths.tsx`; header
  `BudgetPageHeader.tsx`, `MonthPicker.tsx`; rows `ExpenseGroup/Category.tsx`,
  `IncomeGroup/Category.tsx`, `SidebarCategory/Group.tsx`.
- Month cells: `budget/envelope/EnvelopeBudgetComponents.tsx`
  (`BudgetTotalsMonth` holds the Budgeted/Spent/Balance headers;
  `ExpenseCategoryMonth` = budgeted input, spent link, balance + menu).
- "To Budget": `budget/envelope/budgetsummary/` — `BudgetSummary.tsx`,
  `ToBudget.tsx`, `ToBudgetAmount.tsx` (strings `To Budget:` / `Overbudgeted:`),
  `ToBudgetMenu.tsx` (move, hold for next month, cover, reset buffer).
- Move / cover: `envelope/BalanceMenu.tsx`, `TransferMenu.tsx`,
  `CoverMenu.tsx`, `HoldMenu.tsx`; mobile `modals/CoverModal.tsx`,
  `TransferModal.tsx`, `HoldBufferModal.tsx`.
- Balance colours: `budget/util.ts` (`makeBalanceAmountStyle`,
  `getGoalProgress`, …); pill `BalanceWithCarryover.tsx`.
- Targets (goal templates): UI `budget/goals/*`, `modals/GoalTemplateModal.tsx`,
  `GoalProgressRing.tsx`; server `loot-core/src/server/budget/goal-template.ts`
  - `category-template-context.ts`. Flags `goalTemplatesEnabled`,
    `goalTemplatesUIEnabled`.
- **Budget math (do not touch without tests first):**
  `loot-core/src/server/budget/{actions,envelope,base}.ts`, handlers in
  `budget/app.ts`.
- Mobile: `components/mobile/budget/` (`BudgetPage.tsx`, `BudgetTable.tsx`,
  cells, `CategoryPage.tsx`).

## Sidebar

- `components/sidebar/index.tsx` switches on flag `newSidebarUI` between
  legacy `Sidebar.tsx` and `redesign/SidebarRedesign.tsx`.
- The redesign already has grouped account trees (`AccountTree.tsx`,
  `useSidebarAccountTree.ts`, user groups in `#account-groups/`), balances
  (`SidebarBalance.tsx`), sync status dots, and collapse state
  (`useSidebarCollapseState.ts`). **Best base for the YNAB sidebar
  (Cash / Credit / Loans / Tracking).**

## Account register

- Page: `components/accounts/Account.tsx` (class component, ~2.2k lines);
  reconcile `accounts/Reconcile.tsx`, `modals/AccountReconcileModal.tsx`.
- Table: `components/transactions/TransactionsTable.tsx` (~4.2k lines;
  `StatusCell` for cleared/reconciled).
- Splits: `loot-core/src/shared/transactions.ts`.
- Model `loot-core/src/types/models/transaction.ts`: `cleared`, `reconciled`,
  `imported_id`, `raw_synced_data`, `is_parent`. **No approved/unapproved
  concept exists** — YNAB's "approve" needs a design decision (new column vs.
  convention), see plan.

## Theme system

- Tokens: `component-library/src/themes/source/colors.ts` (~470 tokens),
  generator `generate.ts`, palette `palette.ts`; exports in `themes/index.ts`.
- Registration: `desktop-client/src/style/theme.tsx` (`themes` map:
  light/dark/midnight/auto; default pref `theme` = `auto`). Add a theme =
  CSS export + map entry + `Theme` type in `loot-core/src/types/prefs.ts`.

## Bank sync

- Sync server: `sync-server/src/app-enablebanking/app-enablebanking.ts`,
  mounted at `/enablebanking`. `GET /auth_callback` (no session), `POST
  /configure|/aspsps|/start-auth|/complete-auth|/poll-auth|/transactions`.
- Secrets: `services/secrets-service.js` — `enablebanking_applicationId`,
  `enablebanking_secretKey` stored **in the server's secrets DB** (not a key
  file path). Not covered by E2E encryption.
- Service: `app-enablebanking/services/enablebanking-service.ts`.
  - Id: `entry_reference || transaction_id`, else `deriveTransactionId` hash
    (excludes status/booking date). Note: Enable Banking docs say
    `transaction_id` may change between fetches.
  - `booked = status not in PDNG/HOLD/SCHD`.
  - **Consent capped at 90 days** (`DEFAULT_CONSENT_DAYS`, line ~423) even if
    the bank allows 180.
  - Tests + fixtures: `services/tests/`.
- No Revolut-specific handling for Enable Banking (only a GoCardless one in
  `app-gocardless/banks/revolut_revolt21.ts`).
- PSU IP header uses `req.ip` and skips private IPs → `trust proxy` must be
  right (`app.ts:37` sets it from `trustedProxies`).
- loot-core: `loot-core/src/server/accounts/sync.ts` — pending pref
  `sync-import-pending-<acct>`, `imported_id` exact match then fuzzy match
  (amount + date window), payee normalisation (`normalizePayeeName`),
  custom field mappings `custom-sync-mappings-*`.
- **Automatic sync exists but is client-side only**:
  `desktop-client/src/hooks/useAutomaticBankSync.ts` (pref
  `bank-sync-interval`, min 15 min) — runs only while a browser tab is open.
  A server-side scheduler is new work.

## Importers

- YNAB: `loot-core/src/server/importers/ynab4.ts`, `ynab5.ts` (nYNAB);
  UI `components/modals/manager/ImportYNAB5Modal.tsx`.
- CSV/OFX/QIF/CAMT: `loot-core/src/server/transactions/import/`; UI
  `components/modals/ImportTransactionsModal/`. Column mappings are saved per
  account (`csv-mappings-*` synced prefs).

## Branding surface

- `desktop-client/index.html` title, `public/site.webmanifest`, icons in
  `desktop-client/public/` (favicon, android-chrome, maskable, apple-touch,
  mstile).
- Logo: `component-library/src/icons/logo/` (`SvgLogo`), used in Modal,
  SidebarHeader, mobile BudgetPage, WelcomeScreen.
- ~16 user-facing "Actual" literals in desktop-client (WelcomeScreen,
  ConfigServer, Bootstrap, Login, HelpMenu, settings About, encryption modals,
  BuiltInProviders, …) + inline HTML in sync-server callback pages.

## Feature flags

- `FeatureFlag` union in `loot-core/src/types/prefs.ts`; defaults in
  `desktop-client/src/hooks/useFeatureFlag.ts`; toggles in
  `components/settings/Experimental.tsx`. Stored as synced pref
  `flags.<name>`.
- MZ flags (`mzTerminology`, `mzPlan`, …) default on, toggled in
  Settings → Experimental → "MZ Budget features" (`components/mz/MzFeatures.tsx`).
- **e2e compat mode** (`desktop-client/src/mz/compat.ts`): under Playwright
  the MZ brand text, terminology, theme and flags are off, so Actual's own
  e2e suite still guards upstream behaviour. MZ e2e tests
  (`e2e/mz-*.test.ts`) opt in with `localStorage['mz-e2e'] = 'true'`.

## MZ Plan (`components/mz/plan/`)

- `MzBudgetPage` picks `MzPlan` (flag on, envelope budget) or Actual's
  `Budget`. `MzPlan` reads Actual's spreadsheet bindings
  (`envelopeBudget.*`) and dispatches Actual's budget actions
  (`useBudgetActions`): no budget math of its own.
- Pure logic in `src/mz/plan.ts` (pill state, needed, focused views, `+50`
  math) and `src/mz/planStore.ts` (per-category snapshots for chip counts).

## Config / deployment

- `sync-server/src/load-config.js` (convict): `ACTUAL_PORT` 5006,
  `ACTUAL_DATA_DIR`, `ACTUAL_TRUSTED_PROXIES` (default `10/8, 172.16/12,
  192.168/16, fc00::/7, ::1/128` — no 127.0.0.1).
- Docker: `sync-server/docker/{alpine,ubuntu}.Dockerfile`,
  `sync-server/docker-compose.yml` (healthcheck `scripts/health-check.js`).

## Locale

- Synced prefs `numberFormat` (`dot-comma` = 1.000,33), `dateFormat`
  (`dd/MM/yyyy`), `firstDayOfWeekIdx`, `defaultCurrencyCode`;
  UI `components/settings/Format.tsx`, `Currency.tsx`.
