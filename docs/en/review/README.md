# Review of the French texts

> English version of [`docs/review/README.md`](../../review/README.md). The German file is the source.

This is where the review lists for the French texts and the approval note are kept (US-012, US-013, ADR-0003).

## Process
1. Freeze the texts of release 2, then generate the list: `node scripts/i18n-review.mjs list`. This creates `fr-pruefliste-<stand>.md` with one row per French key (plural forms individually; `<stand>` = text version). The file is **generated**: regenerate it when texts change, never change it by hand.
2. A human (native speaker with subject-matter knowledge) fills in “Ergebnis” (result) for each row (`in Ordnung` (OK) or `Änderung` (change)) and, if needed, “Anmerkung” (comment). The script does not check language quality.
3. Change requests are incorporated into `src/i18n/locales/fr/` (German remains the source), then run `node scripts/check.d/lib/i18n-check.mjs --update-lock fr` and generate a new list.
4. Approval note `fr-freigabe.md`: front matter between the first two `---` lines, followed by a short text (only the front matter block is read):
   ```markdown
   ---
   datum: JJJJ-MM-TT
   stand: <12 hex>
   ergebnis: freigegeben
   rolle: <role of the reviewing person, no name>
   liste: fr-pruefliste-<stand>.md
   ---
   Short text: scope, changes incorporated.
   ```
5. Later changes: `node scripts/i18n-review.mjs list --since-approval` creates `fr-pruefliste-<stand>-seit-<freigegebener-stand>.md` with only new or changed keys (without changes: list without rows, with a note). Prerequisite: `ergebnis: freigegeben`, `stand` present and matching the approved list (version recalculated from its rows), `liste` in the format `fr-pruefliste-<12 hex>.md`; otherwise it aborts with a note.

## Approval check in the check chain (US-013, stage 25)
- As long as `src/i18n/locales/fr/meta.json` has the status `beta`, no approval note is needed; stage 25 only outputs the beta warning.
- With the status `released`, stage 25 requires an approval note `fr-freigabe.md` with `ergebnis: freigegeben`, `datum`, `rolle`, `stand` equal to the current version and an existing list `fr-pruefliste-<stand>.md`. Otherwise the check chain fails and names the keys that are new or changed since the approval (namespace → key; comparison with the approved list, also if the German source text has changed).
- The same applies to unreviewed texts added later: generate the list “seit letzter Freigabe” (since the last approval) (step 5), have it reviewed, create a new approval note.
- After a partial review (list “seit letzter Freigabe”, step 5), the new approval note needs a **complete** list `fr-pruefliste-<neuer stand>.md` for the new version (`node scripts/i18n-review.mjs list`); the partial list alone is not sufficient as `liste:`. The approval note requires exactly this file name, even if its `stand` matches the current one.
- Change requests from the review (AK-3): adapt the texts, regenerate the lock (step 3), generate a new list; the approval is only valid with an approval note for the new version. The old approval note is **replaced** for this; the old list is kept as evidence.
- In addition, with `released`, `scripts/check.d/lib/doc-check.mjs` checks that the README, `docs/manual/`, `docs/architecture/` and the release notes of the latest version no longer say that French is beta or not checked by a subject-matter expert. Older release notes remain historically unchanged.
- The status `released` is only set after the human review (US-013/T2), never before.

`node scripts/i18n-review.mjs stand` outputs the current version. Existing files are never overwritten; the script aborts with a note (code 1). If texts are missing or empty, it aborts with the namespace and key, and no list is created.

## Plural forms
As in `i18n-check.mjs`, keys are matched via the base key (without the plural suffix). If French has a plural form that German does not have (e.g. `hits_many`), it appears as a separate row; the `_other` form then counts as the German source. If the source has no plural (`x`) and French has `x_one`/`x_other`, the German text `x` counts as the source.
