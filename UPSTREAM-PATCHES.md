# Upstream patches

Every change MZ Budget makes to a file that also exists upstream
(actualbudget/actual) is logged here, so upstream merges stay predictable.
New files added by MZ Budget are not listed.

| Date       | File                                                                   | Change                                                           | Why                                                                                                                 | Branch       |
| ---------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------ |
| 2026-12-21 | `.gitignore`                                                           | Append `SERVER-NOTES.md`                                         | Keep private server notes out of the public fork                                                                    | mz-main      |
| 2026-12-21 | `packages/desktop-client/src/i18n.ts`                                  | Register `mzBrandPostProcessor` (`postProcess: ['mzBrand']`)     | Renames "Actual" → "MZ Budget" in all UI copy from one place                                                        | feat/rebrand |
| 2026-12-21 | `packages/desktop-client/src/components/settings/index.tsx`            | Import + render `<MzCreditsRow />` in About                      | MIT credit to Actual Budget                                                                                         | feat/rebrand |
| 2026-12-21 | `packages/component-library/src/icons/logo/Logo.tsx`, `logo.svg`       | Replace the Actual mark with the MZ mark (same `SvgLogo` export) | Logo appears in 4 places; one file instead of 4 call sites. Generated file: if upstream regenerates icons, re-apply | feat/rebrand |
| 2026-12-21 | `packages/desktop-client/index.html`                                   | `<title>` and `msapplication-TileColor`                          | Branding                                                                                                            | feat/rebrand |
| 2026-12-21 | `packages/desktop-client/public/site.webmanifest`, `browserconfig.xml` | Name, description, screenshot labels, colours                    | PWA branding                                                                                                        | feat/rebrand |
| 2026-12-21 | `packages/desktop-client/public/*.png`, `favicon.ico`                  | Replaced with MZ icons (from `mz-branding/export.mjs`)           | Branding. On merge conflicts keep ours and re-run the export                                                        | feat/rebrand |
| 2026-12-21 | `packages/desktop-client/package.json` | Add import alias `"#mz/*": "./src/mz/*.ts"` | Repo lint enforces aliases; home for MZ modules | feat/rebrand |
| 2026-12-21 | `packages/desktop-client/src/hooks/useNewsNotification.test.tsx`, `components/news/NotificationsPage.test.tsx` | Expected strings wrapped in `rebrandText()` | Assertions on "Actual" copy now see "MZ Budget" | feat/rebrand |
