# MZ Budget changelog

Changes MZ Budget makes on top of Actual Budget. Base: Actual v26.12.0.

## Unreleased

- MZ theme (light + dark): teal/amber palette built on upstream tokens, passes
  every contrast pair in the theme test (upstream light misses 10). Default
  for "System default"; Actual Light/Dark still selectable.
- YNAB terminology (Ready to Assign, Assigned, Plan, Reflect, Move money…)
  behind the `mzTerminology` flag; new Settings section "MZ Budget features".
- Rebrand: MZ Budget logo (concept C, "Blocks"), favicons, PWA icons and manifest,
  page title; "Actual" → "MZ Budget" in all UI copy via an i18n post-processor;
  About → Credits row and NOTICE file crediting Actual Budget.
- Phase 0: code map (`ARCHITECTURE-NOTES.md`), upstream patch log, changelog.
