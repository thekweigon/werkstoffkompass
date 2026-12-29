---
id: F-05
titel: Robustness and maintenance (rework from release 1)
stories: [US-014, US-015, US-016, US-017, US-018, US-019, US-021, US-023]
---

# F-05: Robustness and maintenance

> English version of [`docs/features/F-05-robustheit-und-pflege.md`](../../features/F-05-robustheit-und-pflege.md). The German file is the source.

## Description
Bundled rework from the review of release 1: a separate page title for each view, a runtime check of the catalog with the same data rules as the check chain, a consistent fallback for missing catalog texts, and small maintenance items (pin actions by SHA, maskable app icon, comment on the header).

## Benefit
Better orientation with a screen reader and in the app switcher (page title), a catalog that is never displayed half broken even when it comes from later sources (offline storage, server), no technical keys in the interface, a more secure supply chain.

## Scope limits
- No new business functions for skilled workers.
- The runtime check (US-015) is a prerequisite for F-03 (US-006), because only checked catalog versions are to be stored.

## Stories and order
1. US-015 Check the catalog at runtime (references, uniqueness) – size S, first, since F-03 builds on it
2. US-016 Consistent fallback for missing catalog texts – size S
3. US-014 Page title for each view – size S
4. US-017 Maintenance items (pin actions, maskable icon, comment) – size S
5. US-018 Delivery without the GitHub app (GitHub Actions and Wrangler, ADR-0010) – size M, added on 2026-12-10 after the Git integration failed
6. US-019 Check chain runs on macOS and never reports a false green – size S, added on 2026-12-12 after a finding in the check run on the Mac (PO decision)
7. US-021 Smoke test behind access protection (service token, ADR-0012) – size S, added on 2026-12-15; requires US-018, token only after the freeze until 2026-12-21
8. US-023 Secure the delivery from the Mac (build ID, manual) – size M, added on 2026-12-28 after an outdated build had been uploaded; builds on the existing state of US-018

All stories can be delivered independently of each other and implemented in parallel (shared files: text catalogs `common`/`catalog` and locks – for each task only its own namespace).
