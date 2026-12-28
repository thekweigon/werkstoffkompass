---
id: F-02
titel: Multilingual support
stories: [US-004, US-012, US-013, US-022]
---

# F-02: Multilingual support

> English version of [`docs/features/F-02-mehrsprachigkeit.md`](../../features/F-02-mehrsprachigkeit.md). The German file is the source.

## Description
The interface and the translatable catalog texts are available in several languages. German is the source; release 1 additionally delivers French.

## Benefit
Skilled workers in German-speaking and French-speaking companies use the app in their language.

## Scope limits
- Further languages follow later; the structure must be able to accommodate them without a code change.
- Standardized material designations (material number, short name) are not translated.

## Release 2: subject-matter review of the French
Internally, the French texts are considered beta until a human has reviewed them for subject-matter accuracy. Release 2 prepares the review and implements the result:
1. US-012 Generate a review list for the French texts – size S
2. US-013 List French as reviewed after approval, remove the beta label – size S (requires the review by a human)

PO decision (2026-12-09): Release 2 may be published with beta status; the beta label is dropped in a follow-up delivery after the human review. The review list is generated only once the texts of release 2 are final (text version frozen), so that the review is not immediately outdated by new texts. Further languages remain “later”.

## After release 2: English
PO assignment (2026-12-26): With the English edition of the book, English is added as a third language (US-022), together with the English version of the documents in `docs/en/`.
