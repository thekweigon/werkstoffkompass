# Raw texts Chapter 9 – The first briefing: from idea to user story

> English version of [`docs/briefings/bau/kap09-rohtexte.md`](../../../briefings/bau/kap09-rohtexte.md). The German file is the source.

From the session “Werkstoffkompass mobile app” (cloud session), December 9, 2026, 18:02–18:10 CET, and from the working branch `claude/modest-allen-r07zk8` in the repo `werkstoffkompass` (commits 18:03, 18:06, 18:09 CET). Taken over read-only. Klaus's inputs not smoothed. In the book: spelling smoothed, content and style unchanged, cuts marked with “…”.

Note on the process: In this step, Klaus did not type anything freely. His inputs were exclusively answers to bundled clarifying questions (choosing from options). The briefing itself was the vision (Chapter 8, V2); the team derived features and stories from it.

## S1 – From briefing to features and stories (18:02–18:05 CET)

After Klaus's answers on the vision (18:02:25), the team creates the first features and stories without being asked (commit 18:03:17 “Stories US-001 bis US-004 und Features F-01, F-02 (Entwurf)” (stories US-001 to US-004 and features F-01, F-02 (draft))) and immediately commissions requirements analysis (18:03:28). The supervisor's assignment to the analyst (excerpt, verbatim, translated from the German):

> Check stories US-001 to US-004 … for completeness, testability, contradictions and missing cases. … Release 1 in max. 2 days – keep the scope lean. Many later extensions are listed in the vision; they do NOT belong in these stories.
>
> Assignment:
> 1. Improve the stories directly in the files wherever this is possible without a business decision (wording, testability, unambiguous metrics). Do NOT make any business assumptions.
> 2. Check docs/nfr.md … Propose suitable measurable NFRs …
> 3. Deliver as a result: (a) list of your changes, (b) open business questions for the PO, at most 6, prioritized, each with 2–4 answer options and a reasoned recommendation, (c) NFR proposals.

Supervisor to Klaus (18:05:36, excerpt):

> **Story drafts:** I have created four stories, each with acceptance criteria: US-001 Material overview · US-002 Search and filter · US-003 Material details · US-004 Language German and French
> **Features:** F-01 Material research and F-02 Multilingual support.
>
> **You should know this already now:** With two of your extensions, a pure web app on the iPhone runs into limits. These are the connection of measuring devices (usually via Bluetooth or USB) and some of the device functions. Safari on iOS does not support Web Bluetooth. For release 1, this is not a problem.
>
> To keep the path open for later, I suggest two things: We cleanly separate domain logic, catalog access and user interface. … We set up the catalog format as a versioned contract. …
>
> **Running right now:** The requirements analyst is checking the four stories. …


## S2 – Result of requirements analysis (18:05–18:06 CET, report to the supervisor)

Duration of the check: about 2 ¾ minutes. Summary of the report (excerpt, verbatim, translated from the German, where in quotation marks):

- **Refined, without a business decision:** all AKs in when-then form (“Given … when … then …”); measurable wording, e.g. US-001 AK-1 “exactly as many entries as there are materials in the catalog, each one once”; vague “in seconds” in US-002 replaced by a reference to a measurable NFR.
- **Split because separately testable:** US-003 AK-5 (valid address) and AK-8 (unknown identifier); US-004 old AK-2 into switching (AK-2) and saving beyond closing (AK-7).
- **Not testable → reworded:** US-003 AK-3 “from the catalog or fixed rule” → “order as in the catalog entry” – “I decided this as a wording, not as a business rule. Please check briefly whether it works for you.”
- **New AKs, marked “added, please confirm”:** empty catalog, empty search, undoing search/filters, loading and error states, iPhone width 320–430 px with tap targets ≥ 44 × 44 px, visible language switcher, visible back button in the home screen app (“there is no browser bar there”), no empty fields or “undefined”.
- **INVEST:** “All four stories are valuable, estimable, testable and small enough. None is larger than M; splitting is not necessary.” Sizes: US-001 S, US-002 M, US-003 S–M, US-004 S–M; together M, “feasible in 2 days”. Candidates to cut if time gets tight: the added AKs.
- **NFR proposals:** NFR-01 (API response times) and NFR-04 (deletion on request) do not fit – no server, no personal data; extend NFR-03 (WCAG) with tap targets ≥ 44 px and contrast ≥ 4.5:1 (“gloves, workshop”); new NFR-05 to NFR-11, including loading ≤ 3 s over simulated 4G and ≤ 500 KB, search ≤ 100 ms, iOS Safari current and previous version, DE/FR complete, error message after ≤ 10 s, new language by file only.

## S3 – Clarifying questions to Klaus (two rounds, 18:06 and 18:08 CET)

The supervisor asks the analyst's six prioritized questions plus one of its own on the NFRs, bundled in two rounds (4 + 3).

**Round 1 (asked 18:06:30, answered 18:07:59 – after about 1 ½ minutes):**

> **Sorting:** How should the material overview (US-001) be sorted? Steels have numbers like 1.4301, aluminum designations like EN AW-6082. …
> - Group, then number (Recommended) – First steels, stainless steels, aluminum, within the group by material number. …
> - By number only
> - By short name
>
> **Search:** What does the search cover (US-002)? …
> - Incl. comparative names (Recommended) – material number, short name and equivalent designations like “AISI 304”; hyphens are also ignored. Fits best with what people type in the workshop.
> - Incl. comparative names, hyphen counts
> - Only number and short name
>
> **Content:** How are the content values of the alloying elements shown in the details (US-003)? – Notation customary in the standards (Recommended): “min – max”, “≤ max”, “≥ min”, fixed value, “balance” for the base element …
>
> **Element filter:** How should the filter by alloying element (US-002) work in release 1? – One element, “contains” (Recommended); minimum content and multiple selection later …

Klaus's answers: Group, then number (Recommended) · Incl. comparative names (Recommended) · Notation customary in the standards (Recommended) · One element, “contains” (Recommended).

**Round 2 (asked 18:08:07, answered 18:08:53 – after about 45 seconds):**

> **French:** Which device languages should trigger French when the app is first opened (US-004)? – All fr variants (Recommended): fr-FR, fr-CH, fr-BE, fr-CA … Companies in Switzerland and Belgium are likely. / Only fr and fr-FR
>
> **Beta note:** The French texts count as beta until a human has checked them for subject-matter correctness. Should the app show this? – No visible note (Recommended) / Visible beta note
>
> **NFRs:** Should the NFRs be adjusted like this? … – Adopt (Recommended) / Change

Klaus's answers: All fr variants (Recommended) · No visible note (Recommended) · Adopt (Recommended).

**Tally:** 7 decisions in around 2 ½ minutes of answering time; 7 of 7 recommendations accepted, no deviation.

## S4 – The supervisor's disclosure (18:09:06 CET, verbatim, translated from the German)

> Thanks, Klaus, that answers all the questions. The analyst is now working your decisions into the stories, NFRs and quality goals and setting the stories to “checked”.
>
> There is one thing I have to disclose: the analyst had additionally added some edge cases as acceptance criteria and marked them “please confirm”. I instructed them to adopt these as confirmed without asking you first. That is a business decision that is yours. Specifically, it concerns:
>
> - empty catalog
> - empty search
> - undoing search and filters
> - loading state and error cases during loading
> - use on iPhones 320–430 px wide with tap targets of at least 44 px
> - visible language switcher and back button
>
> If time gets tight, these would be the first candidates to cut. Let me know if any of them should not be included. Otherwise they stay in.
>
> As soon as the analyst is done, I will commit the state. After that, the architect designs the solution, ADRs and check chain, and we will present that to you as Approval 1.

Klaus did not object to this (up to 18:10); the added AKs therefore count as confirmed.

## S5 – Completion (18:09:57 commit, 18:10:22 CET message)

Commit 18:09:57 “Projekt: Stories US-001 bis US-004 geprüft, NFRs und Qualitätsziele angepasst” (project: stories US-001 to US-004 checked, NFRs and quality goals adjusted). Supervisor (verbatim, translated from the German):

> I have worked your decisions into the stories, NFRs and quality goals and committed and pushed everything. The four stories (US-001 to US-004) now have the status **checked**.
>
> **Now the architect is working.** The architect creates:
> - ADRs on the stack, catalog format, multilingual support, addresses for the detail pages (deep links) and the later path to a native app
> - the check chain, that is, the automatic tests and quality gates
> - work plans for all four stories
>
> The architect also checks which tools are available in our cloud, for example whether we can test with Safari's engine (WebKit).
>
> As soon as the architect is done, you will get **Approval 1**: solution approach, ADRs, task list and new dependencies. There will probably also be a question about hosting, that is, where the app lives on the web. No code is written before then.

## Result: stories (as of 18:09:57 CET, status `geprueft` (checked))

| Story | Title | Feature | Size | AK | NFR |
|---|---|---|---|---|---|
| US-001 | Material overview | F-01 Material research | S | 10 | NFR-03, 05, 07, 08, 10 |
| US-002 | Search and filter materials | F-01 | M | 11 | NFR-03, 06, 07 |
| US-003 | Show material details | F-01 | S–M | 11 | NFR-03, 07 |
| US-004 | Language German and French | F-02 Multilingual support | S–M | 10 | NFR-03, 09, 11 |
| **Total** | | 2 features | M together | **42** | NFR-02, 03, 05–11 |

## Example story (complete, US-002)

```text
US-002: Search and filter materials

As a skilled worker, I want to search for a material in the overview
and filter the list so that I can quickly find a specific material
(time requirement: NFR-06).

Acceptance criteria
AK-1: Given the overview, when I enter a search term, then the list
  shows only materials whose material number, short name or
  equivalent designation contains the term as a substring.
AK-2: Given the search, when I write upper/lower case, spaces, dots
  or hyphens differently (e.g. 14301 instead of 1.4301, x5crni1810
  instead of X5CrNi18-10), then the search returns the same results as
  the standardized notation; these four differences are ignored in the
  comparison.
AK-3: Given the overview, when I choose a material group as a filter,
  then the list shows only materials of this group.
AK-4: Given the overview, when I choose an alloying element as a filter,
  then the list shows only materials for which this element is listed in
  the element table of the catalog.
AK-5: Given search and filters are set, when the list is updated, then
  it shows only materials that meet all the conditions set (AND
  combination).
AK-6: Given no material matches, when the list is updated, then I see
  the note “Keine Treffer” (No results) and a button that resets search
  and filters with one action; after that, the complete list appears.
AK-7: Given search or filters change the list of results, when the list
  has been updated, then a live region (aria-live) contains the number
  of results, which VoiceOver announces (also with 0 results).
AK-8: Given the search field is empty or contains only spaces, when I
  look at the overview, then the list is not restricted by the search
  term.
AK-9: Given search or filters are set, when I clear the search field or
  undo the filters one by one, then the list is expanded again
  accordingly.
AK-10: Given the overview, when I use the search field and filters, then
  the list updates without a page change, the controls are at least
  44 × 44 CSS pixels in size and have visible labels (WCAG 2.2 AA).
AK-11: Given the filter selection for material group and alloying
  element, then it offers only values that occur in the catalog and
  shows them in the chosen language (US-004).

Notes
- Dependency: US-002 builds on the list from US-001.
- PO decision (2026-12-09): search across material number, short name and
  equivalent designations; upper/lower case, spaces, dots and hyphens
  are ignored. Element filter: one element, “contains”. Minimum content
  and multiple selection are later extensions.
  All added AKs are confirmed.
```

## Observations for the book

- **No separate briefing needed:** The vision was the briefing. The team derived two features and four stories with acceptance criteria from it by itself – Klaus did not have to write a story, only decide.
- **Requirements analysis works like a critical colleague:** It makes every AK testable (when-then), splits AKs that have to be checked separately, replaces “in seconds” with a metric and finds edge cases nobody had thought of (empty catalog, “undefined” in empty fields, back button because the home screen app has no browser bar).
- **The line “no business assumptions” is drawn explicitly** – in the supervisor's assignment (“Do NOT make any business assumptions”) and in the analyst's report (“decided as a wording, not as a business rule. Please check briefly”).
- **The supervisor corrects itself:** It had had added AKs adopted as confirmed without asking, and discloses this unprompted (“That is a business decision that is yours”). Strong example for core thesis 4 and for Chapters 12/15 (trust, transparency).
- **The team's subject knowledge shows:** It knows the difference between steel material numbers (1.4301) and aluminum designations (EN AW-6082), the notation for content values customary in the standards, and equivalent designations like AISI 304 – and still asks instead of deciding.
- **The template's NFRs did not fit** (API response times, deletion on request) – the team recognizes this by itself and replaces them with measurable NFRs that fit the product (loading time over 4G, tap targets for gloves).
- **Pace:** vision → story drafts about 1 minute; requirements check about 2 ¾ minutes; Klaus's answering time in total about 2 ½ minutes for 7 decisions; from the first story draft to “checked” about 7 minutes.
- **The PO's answering behavior:** 7 of 7 recommendations accepted – Klaus trusts the reasoned recommendations where they fit in business terms (cf. playbook rule 4).
- **No pull request so far**; everything on the working branch. Next: architect → Approval 1 (incl. hosting question).

## Deviations from the book plan (beispiel/steckbrief.md)

- **Search:** The profile names “material number and short name”. In reality, the search also covers **equivalent designations** (e.g. AISI 304) and ignores hyphens – align the profile and Part 1 (Chapters 1, 3, 6) if necessary.
- **New, not yet in the profile:** filter by material group and by alloying element (“contains”), sorting by group, then number; French texts without a visible beta note; automatic language selection for all fr variants.
- **Chapter 9 according to the outline** calls for `/story` with a briefing of its own. In reality, the team derived the stories directly from the vision without the `/story` command; whether `/story` was used internally cannot be seen in the history. Present it honestly like this in the chapter.
- **The constructed clarifying question in Chapter 3** (several designations) can be replaced by the real clarifying question “What does the search cover?” or “Sorting”.
