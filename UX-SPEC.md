# MZ Budget — UX spec (M2)

Status: **approved 2026-12-21** (decisions in §13). Building in M3.

Goal: a YNAB user opens MZ Budget and finds the same screens, words and
gestures. We copy **layout, flows and behaviour** only — no YNAB logo,
illustrations, icons, fonts, marketing copy or exact palette.

Research: YNAB's public help centre and release notes, December 2026
(sources at the end). Upstream base: Actual v26.12.0.

---

## 1. Principles

1. **Reuse Actual's engine.** Every screen below sits on Actual's existing
   envelope budget, templates, rules, reconciliation and reports. Budget math
   in `loot-core` changes only where §13 says so, with tests written first.
2. **Behind feature flags.** Each pillar is its own flag (§12), so any one can
   be switched off and Actual's original screen comes back.
3. **New modules over core edits.** New UI lives in
   `desktop-client/src/components/mz/`; upstream files get one-line hooks,
   logged in `UPSTREAM-PATCHES.md`.
4. **One month, one decision at a time.** YNAB shows one month; so does the
   MZ plan by default (Actual's multi-month view stays a setting).

---

## 2. Terminology

Applied through the existing i18n post-processor (`src/mz/brand.ts`) as an
**exact-string dictionary**, behind flag `mzTerminology`. Exact keys only, so
"Balance" in the account header is not touched where it means something else;
ambiguous keys are changed in the MZ components instead.

| Actual (today)                   | MZ Budget (YNAB term)     |
| -------------------------------- | ------------------------- |
| To Budget / Overbudgeted         | Ready to Assign           |
| Budgeted                         | Assigned                  |
| Spent                            | Activity                  |
| Balance (budget column)          | Available                 |
| Goal / Template / Automation     | Target                    |
| Budget (nav, page)               | Plan                      |
| Reports                          | Reflect                   |
| Transfer to another category     | Move Money                |
| Cover overspending               | Cover Overspending (kept) |
| Hold for next month              | Assign in future month    |
| Off budget account               | Tracking account          |
| Cleared / Uncleared / Reconciled | same                      |
| Account balance (header)         | Working Balance           |

Also new words introduced by MZ screens: Underfunded, Overfunded, Snoozed,
Money Available, Auto-Assign, Inspector, Focused View, Approve, Match.

---

## 3. Layout (web, ≥ 1024 px)

```
┌──────────────┬──────────────────────────────────────────┬──────────────┐
│ Sidebar      │ Plan header (month · note · Ready to     │              │
│ 240 px       │ Assign pill · Assign)                    │  Inspector   │
│ collapsible  ├──────────────────────────────────────────┤  320 px      │
│              │ Toolbar: + Category Group · Undo/Redo ·  │  collapsible │
│              │ Focused View chips                       │              │
│              ├──────────────────────────────────────────┤              │
│              │ Plan grid                                │              │
│              │ Category | Assigned | Activity | Avail.  │              │
└──────────────┴──────────────────────────────────────────┴──────────────┘
```

768–1023 px: Inspector becomes a slide-over opened by selecting a category.
< 768 px: mobile layout (§11).

---

## 4. Sidebar

| Element            | Behaviour                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Plan name          | Top. Click → menu: switch plan, Plan settings, Close plan. (Actual: `BudgetName`.)                                                                                                         |
| Nav                | **Plan**, **Reflect**, **All Accounts** (combined register). Schedules and Settings stay, below.                                                                                           |
| Account sections   | Fixed order **Cash**, **Credit**, **Loans**, **Tracking**, then **Closed** (collapsed). Each header shows the section total; each row shows the working balance. Negative balances in red. |
| Section assignment | Stored as Actual's user account groups (redesign sidebar). On-budget accounts go to Cash unless placed in Credit/Loans; off-budget → Tracking. No schema change.                           |
| Sync status        | Small icon after the account name: synced ✓ (tooltip "Last synced …"), needs reauthorisation (key), error (!). Hover shows the action. Reuses Actual's `SyncDot` data.                     |
| Add account        | Button at the bottom.                                                                                                                                                                      |
| Reorder            | Drag within a section only.                                                                                                                                                                |
| Collapse           | Chevron + **Shift+.** toggles a 56 px icon rail. Persisted locally.                                                                                                                        |

Built on Actual's **redesigned sidebar** (`newSidebarUI`), restyled.

---

## 5. Plan header

- **Month navigator**: ‹ Month YYYY ›, a down-arrow month picker, and
  **Today** when not on the current month.
- **Month note**: "Enter a note…" under the month; click to edit (Actual's
  month notes).
- **Ready to Assign pill** (the centre of the screen):

  | State | Look         | Text                                          | Button       |
  | ----- | ------------ | --------------------------------------------- | ------------ |
  | > 0   | green fill   | "€ 1.234,00 Ready to Assign"                  | **Assign**   |
  | = 0   | neutral grey | "All Money Assigned"                          | —            |
  | < 0   | red fill     | "€ −120,00 — You assigned more than you have" | **Fix This** |
  - Click the amount → **breakdown popover**, only non-zero lines:
    - ＋ Left over from {previous month}
    - ＋ Inflow: Ready to Assign in {month}
    - − Overspent in {previous month}
    - − Assigned in {month}
    - − Assigned in future months
      (These are exactly Actual's `TotalsList` values, relabelled.)
  - **Assign** → popover with tabs _Manually_ (pick category + amount) and
    _Auto_ (the Auto-Assign list, §7) with a preview before applying. Month
    Auto-Assign lives only here, so the button also shows at zero and, next
    to Fix This, below zero.
  - **Fix This** → Underfunded-style list of categories with money; pick one
    and an amount to move back (Actual's "Cover from a category").

---

## 6. Plan grid

**Columns**: Category · Assigned · Activity · Available. Group rows show
group totals and collapse on click of the chevron (Ctrl/Cmd+↑/↓).

**Category row**

- Checkbox (multi-select) · name · inline **target progress bar** under the
  name (when a target exists) · Assigned (editable) · Activity (link to the
  filtered register) · Available **pill**.
- Progress bar segments: one per period (weekly targets: one per week).
  Colours follow the pill rules below; spent portion lighter, remaining
  portion darker. Short text right of the bar: "Funded", "€ 40 more needed
  by 31/12", "Snoozed".

**Available pill**

| State       | Rule                                      | Colour               |
| ----------- | ----------------------------------------- | -------------------- |
| Funded      | ≥ 0 and target met (or no target and > 0) | green                |
| Underfunded | ≥ 0 but target / scheduled need not met   | amber                |
| Overspent   | < 0                                       | red                  |
| Zero        | = 0, nothing needed                       | grey (no fill)       |
| Snoozed     | target snoozed this month                 | green/grey + Zz icon |

(YNAB's yellow "credit overspending" state exists only if we adopt credit
card payment categories, §13 D2.)

**Inline editing of Assigned**

- Plain number replaces the value. **Leading operator does math on the
  current value**: `+50`, `-20`, `*2`, `/2`. Full expressions work too
  (`100+25`). (Actual today treats `+50` as 50: small change in the MZ cell.)
- Enter saves and moves down; Tab moves to the next row's Assigned; Esc
  cancels.

**Keyboard**: ↑/↓ move selection, Shift+↑/↓ extend, Enter edits Assigned,
Ctrl/Cmd+Z / Shift+Z undo/redo (Actual's undo), Shift+Z on a selected
category snoozes its target, Ctrl/Cmd+A selects all, Esc clears.

**Category management**: "+ Category Group" in the toolbar; hover a group
→ "+" adds a category; double-click a name → Rename / Hide / Delete; drag to
reorder (Actual already supports all of this; restyled).
"Hidden categories" link at the bottom of the list.

**Focused View chips** (toolbar): **All**, **Underfunded**, **Overfunded**,
**Money Available**, **Snoozed**, and **Overspent** (only shown when
something is overspent; red). Client-side filters on sheet values; the
selected view is remembered per device. Inside a view, Auto-Assign and the
Inspector totals apply only to visible categories. _Custom views: v2._

---

## 7. Inspector (right panel)

**Nothing selected — month summary**

- **Available in {month}**: Left over from last month + Assigned + Activity
  = Available.
- **Underfunded**: total needed to fund all targets this month (with the
  number of categories).
- **Auto-Assign** (opened from the header's **Assign** button, §5) — each
  button shows the amount it would assign, then a preview:

  | Option                  | Implementation (no budget-math change)                                 |
  | ----------------------- | ---------------------------------------------------------------------- |
  | Underfunded             | Actual "Apply budget template" (skips snoozed categories)              |
  | Assigned Last Month     | `budget/copy-previous-month`                                           |
  | Spent Last Month        | client: set Assigned = last month's activity                           |
  | Average Assigned        | client: 12-month average of Assigned → `budget-amount`                 |
  | Average Spent           | `budget/set-n-month-avg` (12)                                          |
  | Reduce Overfunding      | client: lower Assigned to what the target needs (dry-run of templates) |
  | Reset Available Amounts | client: Assigned −= Available (confirm)                                |
  | Reset Assigned Amounts  | `budget/set-zero` (confirm)                                            |

- **Assigned in future months**: per-month list with a warning if a future
  month's Ready to Assign is negative.

**One category selected**

- Header: name, Available pill, and a breakdown: Left over from last month ·
  Assigned this month · Activity (spending).
- **Target** card: donut progress, status sentence ("€ 60 more needed by
  31/12"), **Create Target** / **Edit Target**, **Snooze target for this
  month** toggle.
- **Auto-Assign** for this category (same options, scoped).
- **Notes** (Actual category notes; Enter saves, Shift+Enter new line).

**Several selected**: totals for the selection, scoped Auto-Assign.

**Target editor** (modal or inline card), mapped to Actual goal templates:

| YNAB target                         | Fields                                                             | Actual template                                |
| ----------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------- |
| Weekly — set aside another          | amount, weekday                                                    | `#template X repeat every week starting …`     |
| Monthly — set aside another         | amount, day of month or "end of month"                             | `#template X`                                  |
| Monthly — refill up to              | amount                                                             | `#template up to X`                            |
| Yearly                              | amount, by date                                                    | `#template X by YYYY-MM repeat every year`     |
| Custom — set aside / refill, repeat | amount, due date, repeat (monthly / yearly / every N months / off) | `#template X by YYYY-MM repeat every N months` |
| Custom — have a balance of          | amount, optional date                                              | `#goal X` or `#template X by YYYY-MM`          |

Next-period behaviour selector: "Set aside another €X" vs "Refill up to €X".
Edits apply to all months (same as YNAB). Uses Actual's template engine
(`goalTemplatesEnabled`), so Actual's own template UI keeps working.

---

## 8. Move money and overspending

- Click a **positive** Available pill → popover **"Move: [amount] To:
  [category ▾] [OK]"**, with type-ahead. Default amount = whole Available.
- Click a **negative** pill → **"Cover overspending: [amount] From:
  [category ▾] [OK]"**; default amount = the overspent amount. Categories
  list shows each one's Available.
- Raising Assigned in an overspent category also covers it (pulls from Ready
  to Assign) — already true in Actual.
- Wraps Actual's `transfer-category` and `cover-overspending` actions.
- _Recent Moves history: v2_ (Actual records budget changes in undo only).

---

## 9. Account register

**Header**: account name · **Cleared balance** + **Uncleared balance** =
**Working balance** · **Reconcile** button · search · View menu (hide
reconciled, running balance).

**Columns**: ☐ · Flag · Date · Payee · Category · Memo · Outflow · Inflow ·
Cleared (C).

| Feature        | Behaviour                                                                                                                                                                                                                                                                  | Actual today               | Change               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------- |
| Cleared states | green filled C = cleared; outline C = uncleared; lock = reconciled; clock = pending                                                                                                                                                                                        | cleared / reconciled exist | icons only           |
| **Approve**    | Imported transactions arrive **unapproved**: blue row tint + ⓘ. Banner "N new transactions to approve or categorise — View". ⓘ → Approve / Reject. Bulk bar: Approve, Categorise, Flag, Delete. Approving one side of a transfer approves both. Editing a row approves it. | **no approval concept**    | new field, §13 D1    |
| Match          | Auto-match on import (same amount, within a date window) already happens; matched rows show a link icon. Manual: select two → **Match** (Actual "Merge"). Unmatch: v2.                                                                                                     | fuzzy match + Merge exist  | relabel, icon        |
| Splits         | "Split" in the category dropdown; remainder line; parent shows "Split (Multiple Categories)"                                                                                                                                                                               | exists                     | restyle              |
| Flags          | 6 colours, renamable; number keys 1–6 set a flag                                                                                                                                                                                                                           | not in Actual; tags exist  | §13 D4               |
| Scheduled      | upcoming scheduled transactions at the top of the register, greyed                                                                                                                                                                                                         | exists                     | —                    |
| Reconcile      | "Your cleared balance is €X. Does it match your bank?" → **Yes** (lock all cleared) / **No** → enter bank balance → **Create Adjustment & Finish** ("Reconciliation Balance Adjustment")                                                                                   | exists (`Reconcile.tsx`)   | wording + one dialog |
| Search         | free text + `is:uncleared`, `is:unapproved`, `category:`, `payee:`, amount ranges                                                                                                                                                                                          | filters exist              | keyword shortcuts v2 |

---

## 10. Reflect

| YNAB report                                                | Actual equivalent                        | Change                   |
| ---------------------------------------------------------- | ---------------------------------------- | ------------------------ |
| Spending Breakdown (donut by category/group, date presets) | Custom report (donut, by category)       | preset card + MZ styling |
| Spending Trends (bars by month)                            | Custom report (bar, by month) / Spending | preset card              |
| Net Worth                                                  | Net Worth                                | rename / style           |
| Income v. Expense                                          | Cash Flow / Summary                      | preset card              |
| Age of Money                                               | Age of Money                             | —                        |

Reflect page = Actual's reports dashboard with these five cards pre-arranged
on first open; Actual's other reports stay available ("+ Add report").
Filters (timeframe presets: last 3/6/12 months, YTD, last year, all, custom;
categories; accounts) are Actual's.

---

## 11. Mobile (< 768 px) and PWA

Bottom tab bar (flag `mzMobileTabs`): **Home · Plan · Spending · Accounts ·
Reflect**, plus a floating **+** (add transaction) on every tab.

- **Home**: alert card (money to assign / transactions to approve /
  overspending), "N new transactions — Review", month summary (Assigned,
  Underfunded, Activity, Ready to Assign + Assign button), pinned
  categories (v2).
- **Plan**: Ready to Assign banner; category list with Available pills; tap
  a category → sheet with Assign keypad (+/− math), Move Money, target
  summary; "Cover N overspent categories" banner.
- **Spending**: all transactions from Cash and Credit accounts, search,
  approve by swipe.
- **Accounts**: sections as on web; tap → register.
- **Add transaction**: amount keypad → type (Spending / Inflow / Transfer) →
  payee, category, account → Save (Actual's mobile transaction editor).
- Installable PWA (exists); manifest name and icons done in M1.

---

## 12. Feature flags

| Flag            | Covers                                                                            |
| --------------- | --------------------------------------------------------------------------------- |
| `mzTerminology` | §2 dictionary                                                                     |
| `mzPlan`        | §5–§8: header, grid, focused views, inspector, move/cover popovers, target editor |
| `mzSidebar`     | §4                                                                                |
| `mzRegister`    | §9 restyle + approve UI                                                           |
| `mzReflect`     | §10 preset dashboard                                                              |
| `mzMobileTabs`  | §11                                                                               |

All default **on** in MZ Budget, toggleable under Settings → Experimental.
The **MZ theme** is a theme (Settings → Themes), default for new devices;
Light/Dark/Midnight remain selectable.

---

## 13. Decisions (resolved 2026-12-21)

- **D1 Approve → (a)** new column `transactions.mz_unapproved` via an MZ
  migration.
- **D2 Credit card payment categories → not built** (no credit cards in use).
  Budget math in `loot-core` stays untouched.
- **D3 Snooze → yes**, synced preference per category and month.
- **D4 Flags → (a)** Actual's tag system (six preset coloured tags).
- **D5 → agreed**: those items are v2.

Original options, for the record:

**D1 — Approval of imported transactions.** Actual has no such state.

- **(a) Recommended:** new column `transactions.mz_unapproved` (0/1) via one
  new loot-core migration (a new file, timestamped after upstream's) plus the
  field in the transaction schema (2 small core patches, logged). Bank sync and
  CSV imports set it to 1; any edit or Approve clears it. Syncs between devices
  like any field. Budget math untouched.
- (b) Convention without schema: mark unapproved with a reserved tag
  (`#unapproved`) in notes. No core change, but it shows in notes and
  breaks if edited by hand.

**D2 — Credit card payment categories.** YNAB moves money from the spending
category into a card's Payment category on each card purchase. Actual has no
equivalent; doing it properly changes envelope math in `loot-core`
(tests first). **Do you use a credit card that you want in the budget?** If
not, we skip it (cards can still be tracked as plain on-budget accounts).

**D3 — Snooze.** Stored as a synced preference per category and month
(`mz-snooze-<category>-<month>`). No schema change. Recommended.

**D4 — Flags.** (a) **Recommended:** six preset coloured tags
(`#flag-red` … `#flag-purple`, renamable label) using Actual's tag system,
shown as a flag icon. (b) A new `flag` column (migration, like D1).

**D5 — Scope for v1.** Out of v1 (later if you want): custom focused views,
Recent Moves, Cost to Be Me income field, YNAB's new step-by-step Assign
Mode, Home "pinned categories", starred accounts, Unmatch, search keywords.

---

## 14. Visual direction — MZ theme

Own tokens, implemented as a new built-in theme in
`component-library/src/themes` (light + dark), calm and friendly:

| Token role                      | Light                | Dark                 |
| ------------------------------- | -------------------- | -------------------- |
| Page background                 | #F4F7F5              | #0F1E1B              |
| Surface (cards, grid)           | #FFFFFF              | #162A26              |
| Sidebar                         | #12302A              | #0B1714              |
| Primary (buttons, links, focus) | #0E7C66              | #5FD3B3              |
| Accent (logo, highlights)       | #F2B84B              | #F2B84B              |
| Text / subdued                  | #12302A / #4A635D    | #E8F3EF / #9FB8B1    |
| Pill funded                     | #D7F2E6 on #11704F   | #1E4D3D on #9BE8C6   |
| Pill underfunded                | #FCEBC4 on #7A5200   | #5A4410 on #F6D58A   |
| Pill overspent                  | #FBD9D6 on #A3261B   | #5C1F1A on #F7B1AA   |
| Pill zero                       | transparent, #6B7F7A | transparent, #8AA39C |

Type: Inter (already bundled), tabular figures for money; 14 px base in the
grid, 24 px for the Ready to Assign amount. Radius: 8 px controls, 12 px
cards, full-round pills. Spacing on a 4 px grid. Colours meet WCAG AA for
text (checked when implemented).

---

## 15. YNAB feature → Actual equivalent → change needed

| #   | YNAB feature                                                         | Actual equivalent                                         | Change                               | Core?            |
| --- | -------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------ | ---------------- |
| 1   | Plan / Reflect / Target wording                                      | Budget / Reports / Goal templates                         | i18n dictionary                      | no               |
| 2   | Sidebar sections Cash/Credit/Loans/Tracking                          | On/Off budget + user account groups (redesign)            | preset groups, restyle               | no               |
| 3   | Sidebar collapse                                                     | floating sidebar pref                                     | icon rail + Shift+.                  | no               |
| 4   | Ready to Assign pill + 3 states                                      | "To Budget" summary                                       | new header component                 | no               |
| 5   | RTA breakdown popover                                                | `TotalsList`                                              | relabel, new popover                 | no               |
| 6   | Assign button (manual / auto)                                        | To Budget menu "Move to a category"                       | new popover                          | no               |
| 7   | Fix This (negative RTA)                                              | "Cover from a category"                                   | new popover                          | no               |
| 8   | Single-month plan                                                    | multi-month grid                                          | default 1 month                      | no               |
| 9   | Month note                                                           | month notes                                               | restyle                              | no               |
| 10  | Category / Assigned / Activity / Available                           | Budgeted / Spent / Balance                                | relabel + new row                    | no               |
| 11  | Available pill colours (funded/underfunded/overspent/zero)           | balance colours + template colours                        | new pill component                   | no               |
| 12  | Inline target progress bar                                           | goal ring / status                                        | new bar                              | no               |
| 13  | Relative math (`+50`)                                                | arithmetic (absolute)                                     | MZ cell parses leading operator      | no               |
| 14  | Keyboard navigation                                                  | partial                                                   | extend in MZ grid                    | no               |
| 15  | Focused views (5 presets + Overspent)                                | none                                                      | client-side filters                  | no               |
| 16  | Custom focused views                                                 | none                                                      | v2                                   | no               |
| 17  | Inspector month summary                                              | budget summary card                                       | new panel                            | no               |
| 18  | Auto-Assign (8 options)                                              | templates, copy last month, averages, set zero            | wrappers (§7)                        | no               |
| 19  | Category inspector + notes                                           | category notes, balance menu                              | new panel                            | no               |
| 20  | Targets (weekly/monthly/yearly/custom, set aside vs refill, by date) | goal templates (Fixed, Refill, By, Schedule, Limit…)      | YNAB-shaped editor writing templates | no               |
| 21  | Snooze target                                                        | none                                                      | synced pref + filter (D3)            | no               |
| 22  | Move money popover                                                   | Transfer menu                                             | new popover                          | no               |
| 23  | Cover overspending popover                                           | Cover menu                                                | new popover                          | no               |
| 24  | Credit card payment categories                                       | none                                                      | D2 — envelope math                   | **yes**          |
| 25  | Unapproved imports + Approve                                         | none                                                      | D1 — new column                      | **yes (schema)** |
| 26  | Auto-match imports                                                   | fuzzy match                                               | link icon                            | no               |
| 27  | Manual Match                                                         | Merge                                                     | relabel                              | no               |
| 28  | Flags                                                                | tags                                                      | D4                                   | no (a)           |
| 29  | Cleared / reconciled icons                                           | exist                                                     | restyle                              | no               |
| 30  | Reconcile flow                                                       | exists                                                    | wording, one dialog                  | no               |
| 31  | Splits                                                               | exist                                                     | restyle                              | no               |
| 32  | Scheduled in register                                                | exist                                                     | —                                    | no               |
| 33  | Reflect: 5 reports                                                   | Custom, Net Worth, Cash Flow, Age of Money                | preset dashboard                     | no               |
| 34  | Mobile Home / Plan / Spending / Accounts / Reflect tabs              | Budget / Accounts / Transaction / Reports / Settings tabs | new tab set + Home                   | no               |
| 35  | Recent Moves                                                         | undo history only                                         | v2                                   | —                |
| 36  | Cost to Be Me                                                        | none                                                      | v2 (Underfunded total in v1)         | no               |
| 37  | New Assign Mode (step-by-step)                                       | none                                                      | v2                                   | no               |
| 38  | Calm, friendly visual design                                         | Light/Dark/Midnight themes                                | MZ theme (§14)                       | no               |

---

## 16. Build order for M3

1. MZ theme + terminology (visible everywhere, low risk).
2. Plan: header + pill + breakdown → grid row + Available pill + relative
   math → move/cover popovers → focused views.
3. Inspector + Auto-Assign + target editor + snooze.
4. Sidebar sections + collapse.
5. Register: approve (after D1) + icons + reconcile wording; flags (D4).
6. Reflect preset dashboard.
7. Mobile tabs + Home.

Each step: unit tests, e2e for the main flow, screenshots, merged to
`mz-main` behind its flag.

---

## Sources (YNAB public help centre and release notes)

- Plan header: https://support.ynab.com/en_us/the-plan-header-BkmiuJ_C9
- Inspector: https://support.ynab.com/en_us/the-inspector-an-overview-ryylY7OCq
- Auto-Assign: https://support.ynab.com/en_us/auto-assign-a-guide-r1gBNbBJo
- Colours and icons (plan): https://support.ynab.com/en_us/colors-and-icons-in-your-plan-HJQv_XHko
- Focused views: https://support.ynab.com/en_us/focused-views-a-guide-BksnNYqLh
- Progress bars: https://support.ynab.com/en_us/progress-bars-a-guide-SkDEhot09
- Targets: https://support.ynab.com/en_us/how-to-use-targets-rk5kkI9ks ,
  https://support.ynab.com/en_us/getting-started-with-targets-ryAEP08xC
- Snooze: https://support.ynab.com/en_us/snooze-a-target-HyS4E5rZT
- Underfunded: https://support.ynab.com/en_us/underfunded-a-guide-BJwPhQO09
- Moving money: https://support.ynab.com/en_us/moving-money-in-your-plan-ryyCKbBJi
- Overspending: https://support.ynab.com/en_us/overspending-in-ynab-a-guide-ryWoxEyi
- Credit cards: https://support.ynab.com/en_us/paid-in-full-credit-cards-a-guide-Hk56hPMyo ,
  https://support.ynab.com/en_us/credit-card-overspending-an-overview-HkMGpSbJs
- Calculator: https://support.ynab.com/en_us/using-the-calculator-an-overview-Sy52riYRc
- Keyboard shortcuts: https://support.ynab.com/en_us/keyboard-shortcuts-Skw9Xp9A9
- Account types: https://support.ynab.com/en_us/account-types-an-overview-BkmGM0qCq
- Register colours/icons: https://support.ynab.com/en_us/colors-and-icons-in-your-account-register-Hk_w6UBki
- Approving and matching: https://support.ynab.com/en_us/approving-and-matching-transactions-a-guide-ByYNZaQ1i
- Splits: https://support.ynab.com/en_us/split-transactions-a-guide-SJLEKwY0q
- Flags: https://support.ynab.com/en_us/flags-a-guide-Skh8Xb4kj
- Reconciling: https://support.ynab.com/en_us/reconciling-accounts-a-guide-BJFE3fHys
- Reflect: https://support.ynab.com/en_us/reflect-in-ynab-B1GJsrWkj
- Mobile spaces: https://support.ynab.com/en_us/spaces-in-the-mobile-app-S1iIZQoqgg
- Home: https://support.ynab.com/en_us/spotlight-BkdHBZUokg
- Renames: https://www.ynab.com/blog/budget-tab-breakdown
