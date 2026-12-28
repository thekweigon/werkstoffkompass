# ADR-0001: Platform and stack – PWA with TypeScript, React + Vite, Tailwind

> English version of [`docs/architecture/adr/0001-plattform-und-stack.md`](../../../architecture/adr/0001-plattform-und-stack.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** US-001…US-004, NFR-02, NFR-03, NFR-05, NFR-08, quality goals 1–3

## Context
The PO has decided: iOS focus, delivery as a PWA via Safari (home screen), online only, no server, no accounts, release 1 in at most 2 days. Later extensions (offline, device functions, native shell, server catalog) must not be blocked. Bundle budget 500 KB compressed (NFR-05).

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: Tech radar standard** – TypeScript, React + Vite, Tailwind; Vitest + Testing Library; Playwright + axe | known to the team, fast scaffolding, good test ecosystem, React code can be reused later in a Capacitor shell | React runtime (~45 KB gz) |
| B: Preact or Svelte | smaller bundle | deviates from the tech radar (ADR needed), less team experience; the budget is clearly met with A as well |
| C: Native iOS app (Swift) | full device functions | contradicts the PO decision for a PWA, not doable in 2 days, no web path for other platforms |

## Decision
Option A, without deviating from the tech radar:
- **Runtime:** `react`, `react-dom` – otherwise **no** runtime dependencies. Router (ADR-0004) and i18n (ADR-0003) are small modules of our own; this reduces the attack surface (quality goal 3) and the bundle size.
- **Build:** Vite, `@vitejs/plugin-react`, TypeScript strict, Tailwind CSS v4 (`@tailwindcss/vite`). `base: './'` (relative paths), so that the app runs under any path and on any static hosting.
- **Package management:** npm with a checked-in `package-lock.json`, Node 22 LTS (present in the container, CI `lts/*`).
- **PWA:** handwritten `manifest.webmanifest` (`display: standalone`, `start_url`/`scope` `./`), `apple-touch-icon` (180 px PNG), meta tags for iOS (`apple-mobile-web-app-capable`, `viewport-fit=cover`, safe area margins). **No service worker** in release 1 (online only; avoids outdated caches), see ADR-0005.
- **Layers** (building block view, arc42 chap. 5): `src/domain/` (pure domain logic, framework-free), `src/catalog/` (data access, framework-free), `src/i18n/`, `src/platform/` (browser/device APIs), `src/app/` (shell, router, state), `src/features/` (views). The boundaries are checked by `scripts/check.d/15-guards.sh`.
- **Tests:** Vitest (jsdom) + Testing Library for unit/component tests, coverage ≥ 80% (v8); Playwright with `@axe-core/playwright` for E2E, a11y and touch geometry. `@playwright/test` is pinned **exactly to 1.63.0**, matching the browsers preinstalled in the container (ADR-0006).
- **Static analysis:** ESLint (typescript-eslint, react-hooks, jsx-a11y) without warnings, Prettier.

## Consequences
- Domain logic (sorting, search, filters, content display) can be tested without React and can later be reused in a native shell, a server or a later partner application.
- Every additional runtime dependency needs a justification in the plan.
- Design, design variables, dark mode, manifest and app icon: ADR-0007 (task US-001/T7).

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10)
The statement “**No service worker** in release 1” is outdated as of release 2: offline use (F-03) brings a service worker of our own without a new dependency, see ADR-0009. The runtime dependencies remain `react` and `react-dom`.
