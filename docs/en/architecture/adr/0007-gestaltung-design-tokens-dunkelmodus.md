# ADR-0007: Design – iOS style, design variables, dark mode following the system setting

> English version of [`docs/architecture/adr/0007-gestaltung-design-tokens-dunkelmodus.md`](../../../architecture/adr/0007-gestaltung-design-tokens-dunkelmodus.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** Vision “Design”, NFR-03, NFR-07, NFR-08, US-001…US-004, quality goal 2

## Context
The PO specifies no brand; the app should feel like an iOS app (system font, iOS lists and navigation), follow the system's light/dark mode (dark mode mandatory) and keep colors/fonts centrally as design variables. Contrast ≥ 4.5:1 (NFR-03) must apply in **both** modes. Workshop and gloves: large tap targets, high contrast.

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: Semantic CSS variables + Tailwind v4 `@theme`, switching via `prefers-color-scheme`** | one source for colors/font; dark mode without JS and without flicker; classes such as `bg-surface`, `text-label` stay the same in both modes | maintain our own token list |
| B: Tailwind `dark:` variants per component | standard way | color values scattered, every component twice; contrast hard to ensure centrally |
| C: UI library in iOS style (e.g. Framework7, Konsta UI) | ready-made iOS look | additional runtime dependency, bundle, less control over a11y |

## Decision
Option A.
- **One file** `src/styles/theme.css`: semantic tokens as CSS variables for light (`:root`) and dark (`@media (prefers-color-scheme: dark)`), based on iOS system colors, contrast in both modes ≥ 4.5:1 (text) or ≥ 3:1 (control borders, focus). Minimum tokens: `--color-bg`, `--color-surface` (grouped list), `--color-label`, `--color-label-secondary`, `--color-separator`, `--color-accent` (links/buttons), `--color-accent-contrast`, `--color-danger`, `--color-focus`, `--font-sans` (`-apple-system, system-ui, …`), font size steps (body 17 px as in iOS).
- Tailwind v4 `@theme` maps the tokens to classes (`bg-surface`, `text-label`, `font-sans` …); the default palette is not used.
- `index.html`: `<meta name="color-scheme" content="light dark">`, `theme-color` per mode via the `media` attribute.
- **iOS patterns:** header with large title and back button on the left (chevron + text), grouped lists with separators and chevron, search field in iOS style, native `select`. Minimum height of all tap targets 44 px, body text scales along (rem), safe area margins.
- **Guard G10** (stage 15): no color values (`#hex`, `rgb()`, `oklch()` …), no Tailwind default palette (`bg-gray-…`) and no font specifications outside `theme.css`.
- **Check:** axe and contrast check of every view in both modes (`page.emulateMedia({ colorScheme })`); components use only semantic classes.
- **App icon and home screen name:** proposal of the team (question to the PO): name “Werkstoffkompass” (Material Compass), short name `Werkstoffe` (materials) (iOS shortens home screen names from about 12 characters); icon: stylized compass needle on an element tile, accent color on a calm background, without text, as an SVG source with PNG 180/192/512 px.

## Consequences
- Color or font changes affect only `theme.css`; a later brand is a token change.
- A manual light/dark switch would later be an additional class on the `html` element with the same tokens (not in release 1).
