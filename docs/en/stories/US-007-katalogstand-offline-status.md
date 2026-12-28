---
id: US-007
titel: Show catalog version and offline status
feature: F-03
prioritaet: soll
status: released
nfr: [NFR-03, NFR-07, NFR-09]
---

# US-007: Show catalog version and offline status

> English version of [`docs/stories/US-007-katalogstand-offline-status.md`](../../stories/US-007-katalogstand-offline-status.md). The German file is the source.

**As a** skilled worker, **I want to** see which catalog version I am currently using and whether I am offline **so that** I can judge how up to date the displayed values are.

## Acceptance criteria
- **AK-1:** **Given** a catalog is loaded, **when** I look at the overview, **then** a status line shows “Katalogstand” (Catalog as of) with the date of the data version (`catalogVersion`), formatted according to the rules of the selected app language (not the device language).
- **AK-2:** **Given** the status line is visible, **when** I change the language, **then** the label and date format switch without reloading (US-004 AK-2, AK-4).
- **AK-3:** **Given** the last check for a new catalog version failed because of the connection (no network, timeout), **when** I look at the overview, **then** the status line additionally shows the note “Offline – gespeicherter Stand” (Offline – stored version); the app can still be operated as before.
- **AK-4:** **Given** the “Offline” note is visible, **when** another check with a network succeeds, **then** the note disappears without the page having to be reloaded.
- **AK-5:** **Given** the check for a new version was successful, **when** I look at the overview, **then** no offline note appears.
- **AK-6:** **Given** the catalog is still loading, cannot be loaded or is empty, **when** the respective view appears, **then** it shows no status line with a catalog version (no “undefined”, no empty date).
- **AK-7:** **Given** the status line, **when** the offline note changes, **then** the change is announced politely to VoiceOver (`aria-live="polite"`) without moving the focus; contrast ≥ 4.5:1 in light and dark mode (NFR-03).
- **AK-8:** **Given** the overview on an iPhone viewport (320–430 px) at 200% text size, **when** the status line is displayed, **then** there is no horizontal scrolling and any controls it contains are at least 44 × 44 CSS pixels in size (NFR-07).
- **AK-9:** **Given** French and German, **when** `scripts/check.sh` runs, **then** no status line texts are missing in either language (US-004 AK-6, NFR-09).

## Notes / open questions
- INVEST: size S; independent of US-008, requires US-006 (source for “version” and “offline”).
- PO decision (2026-12-09): There is **no age limit and no warning** “catalog is older than …”; only the date is displayed. The added edge-case AKs (AK-4, AK-6) are confirmed. A later warning would need a threshold as a new business rule and an additional AK.
- “Offline” here means: the last catalog check failed because of the connection. `navigator.onLine` is not reliable on iOS and must not be the only deciding factor; the architect decides on the implementation.
- The date format goes through the only format module `src/i18n/format.ts` (ADR-0003, Guard G3); the module must be extended with date formatting (one writer per step, see plan).
- Working method (lesson from release 1): preview and manual test on the iPhone: status line in light/dark, German/French, largest text size, airplane mode on/off; VoiceOver announces the change.
