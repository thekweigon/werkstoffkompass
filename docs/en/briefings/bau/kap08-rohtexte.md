# Raw texts Chapter 8 – Writing the vision

> English version of [`docs/briefings/bau/kap08-rohtexte.md`](../../../briefings/bau/kap08-rohtexte.md). The German file is the source.

Verbatim, translated from the German, from the session “Werkstoffkompass mobile app” (cloud session), December 9, 2026, 17:47–18:04 CET, and from the working branch `claude/modest-allen-r07zk8` in the repo `werkstoffkompass`. Taken over read-only. Klaus's inputs not smoothed. In the book: spelling smoothed, content and style unchanged, cuts marked with “…”.

## V1 – Recording language and form of address (17:47:04 CET)

Klaus:

> Record language and form of address in the CLAUDE.md.

Team (17:47:16, after about 12 seconds, after the change and commit):

> I have recorded language and form of address in the `CLAUDE.md`. For this, there is now a new section there, **“Communication with the product owner”**:
>
> - You, Klaus, are the product owner and make the business decisions.
> - You are spoken to in German and addressed informally. This applies to answers, clarifying questions, approval requests, reports and texts in pull requests.
>
> The change is committed and pushed to the working branch `claude/modest-allen-r07zk8`. I have not created a pull request yet; we will do that as soon as there is something of substance to approve. Because the change is not assigned to a story, the commit message begins with “Projekt:” (project) instead of a story ID.
>
> Now every future session and every agent knows. …

Result in `CLAUDE.md`:

> ## Communication with the product owner
> - The product owner is **Klaus**. He makes the business decisions.
> - Klaus is spoken to in **German**, and he is **addressed informally**. …

## V2 – Briefing for the vision (17:55:53 CET, about 8 minutes after V1)

Klaus, answer to the six questions from Chapter 7 (D2), verbatim, translated from the German:

> 1. Purpose: The app enables research on materials based on a stored material catalog. These are metal alloys that are standardized worldwide and that, in addition to metadata, contain in particular information on alloying elements and their content. For skilled workers in the metalworking industry, this catalog is a quick help when it is unclear what the specifics of a material are. In the first step, the app will essentially have an overview of materials, allow searching / filtering and make the details of a material available. It is multilingual. In the first release DE/FR.
> 2. Target group: skilled workers in the metalworking industry.
> 3. Core benefit: quick help in a mobile context
> 4. Data: We work with demo data that we obtain license-free from public sources.
> 5. Platform and operation: focus on iOS. Online use is enough for now. No user accounts. Server as needed.
> 6. Done in max. 2 days, languages see above, accessible, data privacy law irrelevant
> 7. Important: We will extend the app in further steps. If you need to know that now, write to me. Otherwise full focus on these requirements. But plan for the app to be extendable (if relevant for the stack: ask me determining questions about this).

Team: draft of the vision written in `docs/vision.md` and committed (17:56:15, about 20 seconds after the briefing).

## V3 – The team's clarifying questions (17:56:32 CET, about 40 seconds after the briefing)

Four questions, bundled, with options:

> **Question 1 – iOS route:** How should the Material Compass get onto the iPhone? Our team works in a Linux cloud without Mac/Xcode, and release 1 is to be finished in at most 2 days.
> - **Web app (PWA) (Recommended):** Runs in Safari and can be added to the home screen. Can be built and tested entirely in the cloud (incl. automatic accessibility tests), no Apple account and no App Store review needed, Android comes free on top. Limit: no listing in the App Store.
> - App Store app (Expo): Real iOS app with React Native/Expo in TypeScript. For distribution (TestFlight/App Store) you need an Apple Developer account ($99/year). Some of the tests only run on the device; in 2 days that is tight.
> - PWA first, store later: Release 1 as a PWA. If needed, a store app via Expo comes later, reusing the logic and data.
>
> **Question 2 – Expansion (multiple choice):** Which extensions are foreseeable after release 1? They determine how open the stack has to be.
> - Offline use · Device functions (e.g. camera/scan, push) · Large/maintained catalog (real standard data, editorial work, points toward a server) · Comparison/calculation (e.g. equivalents in other standards)
>
> **Question 3 – Server:** How do we deliver the demo catalog in release 1?
> - **Static data (Recommended):** The catalog ships with the app as a checked JSON file, search and filtering run on the device. There is no server that has to be operated. Data access is encapsulated so that a server can later be put behind it.
> - Small server with API: FastAPI with SQLite. Is already prepared for a large catalog, but needs operation and hosting and is more effort for 2 days.
>
> **Question 4 – Catalog (multiple choice):** Which material groups should the demo catalog in release 1 contain? I suggest about 30–60 materials with material number, short name according to EN and composition (min/max in %).
> - Steels · Stainless steels · Aluminum · Copper/brass/bronze

## V4 – Klaus's answers (18:02:25 CET, about 6 minutes after the clarifying questions)

| Question | Answer | Recommendation? |
|---|---|---|
| iOS route | Web app (PWA) | accepted |
| Expansion | all four options **plus an addition of his own** (verbatim, names generalized, translated from the German): “Voice control for search, reading answers aloud. Further languages. Stronger integration with another application (partner application) – shared catalog, data exchange. Integration with measuring devices. Research on the web or via AI for background information on the alloy.” | (no recommendation for multiple choice) |
| Server | Static data | accepted |
| Catalog | Steels, stainless steels, aluminum (without copper/brass/bronze) | (no recommendation) – deliberately narrowed down |

Team: vision supplemented with decisions and foreseeable extensions (commit 18:02:38, about 13 seconds after the answer); then, without any further prompt, created features F-01 (material research), F-02 (multilingual support) and stories US-001 to US-004 as drafts (commit 18:03:17) and commissioned requirements analysis to check the stories (18:03:28; still running at 18:04 – belongs to Chapter 9).

## V5 – The resulting vision (excerpt, `docs/vision.md`, as of 18:02)

> **For** skilled workers in the metalworking industry **who**, on the move at the machine or in the workshop, need to know quickly what defines a material, the Material Compass **is a** mobile reference app **that** displays standardized metal alloys with their metadata and alloying elements including content in a clear, searchable and filterable way. **Unlike** standard sheets, reference table books or desktop databases, **it offers** quick help directly on the smartphone, multilingual and accessible.
>
> **Non-goals (release 1):** user accounts, login, personal data · offline use · real standard data subject to licensing · other platforms besides iOS (no focus, but not ruled out)
>
> **Persona:** skilled worker (metalworking) – works in production, often wearing gloves, little time, uses the smartphone as quick help.
>
> **Constraints:** iOS as a web app (PWA) via Safari, added to the home screen; online use; no server in release 1 · release 1 in at most 2 days · license-free demo data as a static catalog file; steels, stainless steels, aluminum · German (source) and French · WCAG 2.2 AA; data privacy law not relevant because no personal data is processed.
>
> **Foreseeable extensions (after release 1):** … “However, the architecture must make them possible without the app having to be rebuilt.” (nine points, including offline, device functions, large catalog, comparison, voice control, further languages, integration with a partner application, measuring devices, background research via AI)
>
> **Open points:** None

## Observations for the book

- **A6 implemented immediately:** Klaus's first action was to have language and form of address written into the house rules – exactly the remedy from Chapter 3. Done in 12 seconds, with a reason why the commit message carries “Projekt:” instead of a story ID.
- **A briefing in seven bullet points** was enough for a complete vision (target group, benefit, distinction, persona, constraints). The team added the persona details “often wearing gloves, little time” by itself.
- **Point 7 in the briefing is exemplary:** Klaus sets the focus (“full focus on these requirements”) but asks for “determining questions” where extensions affect the stack – the team asked exactly this question (question 2) and turns it into a requirement for the architecture.
- **The team recognizes a technical constraint by itself:** working in a Linux cloud without Mac/Xcode → recommends a PWA instead of an App Store app and spells out the costs of the store route (Apple account $99/year, tests only on the device). This makes Klaus's “focus on iOS” feasible without a Mac.
- **Recommendations:** 2 of 2 recommendations accepted; in the multiple-choice questions, Klaus narrowed down (catalog without copper) and expanded (five extension ideas of his own).
- **Pace:** briefing → vision draft 20 s; briefing → clarifying questions 40 s; answer → revised vision 13 s; Klaus's own time: about 8 min for the briefing, about 6 min for the clarifying questions.
- **The team moves on without being asked:** After the vision, it created features and first stories and had them checked by requirements analysis – transition to Chapter 9.
- **No pull request so far:** Everything is on the working branch; the team only wants a PR “as soon as there is something of substance to approve”.

## Deviations from the book plan (to be checked for the profile/Chapters 9–14)

- The profile names “search by trade name” and “import” for release 1 – not contained in the briefing; the stories search by material number and short name.
- The profile names “smartphone and tablet” – vision: focus on iOS/iPhone as a PWA.
- Catalog without copper materials (deliberate narrowing).
