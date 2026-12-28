# Raw texts Chapter 10 – Approval 1 (December 9, 2026)

> English version of [`docs/briefings/bau/kap10-rohtexte.md`](../../../briefings/bau/kap10-rohtexte.md). The German file is the source.

Source: build session “Werkstoffkompass mobile app”, recorded read-only; commits in the repo `werkstoffkompass`. Times in CET (UTC+1). The team's wording unchanged (translated from the German), shortened with “…”.

## Timeline (from commits and session)

| Time (CET) | Event |
|---|---|
| 18:09:57 | Commit “Stories US-001 bis US-004 geprüft, NFRs und Qualitätsziele angepasst” (stories US-001 to US-004 checked, NFRs and quality goals adjusted); architect starts (ADRs, check chain, plans) |
| 18:17 | Klaus asks: “When do you need requirements for the design?” |
| 18:17 | Team (after about 10 s): “At the latest before the user interface is built, so directly after Approval 1 …” – five questions (appearance, style, light/dark, conditions in use, app icon and name) |
| 18:20 | Klaus: “On 1. your choice, 2. like an iOS app, 3. yes, 4. nothing special, 5. your choice” |
| 18:20:19 | Commit “Gestaltungsvorgaben des PO in die Vision aufgenommen” (PO's design requirements added to the vision) |
| 18:23:48 | Commit “Architektur Release 1 (ADR 0001–0007, arc42, Prüfkette, Pläne US-001 bis US-004) zur Freigabe” (architecture release 1 (ADR 0001–0007, arc42, check chain, plans US-001 to US-004) for approval) – architect about 14 minutes |
| 18:24 | Short version for Approval 1 and selection dialog with four questions |
| 18:26:49 | Commit “Freigabe 1 erteilt – ADR 0001–0007 angenommen, Entscheidungen des PO im Plan vermerkt” (Approval 1 given – ADR 0001–0007 accepted, PO's decisions noted in the plan) |
| 18:27 | Confirmation by the team, frontend developer builds the scaffold |
| 18:30:50 | First code commit “US-001: Gerüst, Werkzeuge, Router und Plattform-Ports (T1)” (US-001: scaffold, tools, router and platform ports (T1)) |

## Design question (18:17)

> **At the latest before the user interface is built**, so directly after Approval 1 and before the first frontend task for US-001. Until then, the architect and the data analyst work on things that do not depend on the design: scaffold, catalog and check chain. …
> 1. Appearance: Is there a brand, logo, colors or font …? Or do we have a free hand?
> 2. Style: Should the app feel like an iOS app …, or should it have a design of its own?
> 3. Light/dark: Should it follow the system setting, that is, have a dark mode, or be light only?
> 4. Conditions in use: Is there anything special beyond what we already know? We know about gloves and work…
> 5. App icon and name on the home screen: Is there a requirement, or should the team make a proposal?
> If you specify nothing, the team will use a plain, iOS-like style: system font, high contrast, a restrained accent color, dark mode according to the system setting, a simple compass motif as the icon …

Team's answer after Klaus's requirements (18:20): “Free design … Style like an iOS app … Dark mode is mandatory and follows the system setting. We check the contrast in both modes. Design variables: colors and fonts are defined centrally so that they can easily be changed later. … After that, Approval 1 comes to you. There you can also decide whether you would like to see a clickable mockup of the three views before the build.”

## Short version for Approval 1 (18:24, verbatim, translated from the German, names anonymized)

> Klaus, the architect is done. Everything is committed and pushed, and the check chain is green. Here is the short version for **Approval 1**:
>
> **Solution approach**
> - The app is a static web app with TypeScript, React, Vite and Tailwind, as planned in the tech radar. At runtime, it depends only on React. We write the router and the multilingual support as small modules of our own.
> - The catalog is a JSON file with a versioned schema. The schema is the contract, also for a later exchange with ⟦another system⟧. The app loads the catalog through an interface. A later server or offline use then becomes just another implementation of this interface.
> - Sorting, search, filters and the display of content values are domain logic without any reference to a framework, in an area of their own. The device functions are encapsulated separately. This way the app can later be packed into a native shell, for example for the ⟦measuring devices⟧ connection via Bluetooth.
> - For multiple languages, there are text files per language. A new language only needs new files and no new code.
> - Detail pages have addresses of their own such as `…#/material/1.4301`. This works on any simple web hosting.
> - The design follows the iOS style with central design variables and a dark mode according to the system setting. We check the contrast in both modes.
>
> **ADRs 0001–0007:** stack, catalog format, multilingual support, routing, later path to the native app, check chain and design. They are in `docs/architecture/adr/`.
>
> **Sequence (plans in `docs/plan/`)**
> - Day 1: scaffold and demo catalog run in parallel. The demo catalog comprises 40–50 materials with sources. Then come multilingual support, domain logic and design, also in parallel. At the end of the day, the overview is in place.
> - Day 2: search and filter, detail view and language switcher are built in parallel. Then come testing, review and docs.
>
> **New dependencies:** At runtime, only `react` and `react-dom`. Everything else is development tools for build, tests, lint and checking the catalog. We deliberately left out additional libraries for router, translation and PWA.
>
> **There are two risks you should know about:**
> 1. **Safari's browser engine (WebKit) is missing in our cloud**, and the download is blocked. Locally, we therefore test with Chromium in iPhone size. The real Safari test is done by the GitHub check (CI) on every pull request.
> 2. **The sources of the demo data:** The data analyst has no web search. If that is not enough, I will research the sources and supply them.
>
> **On the workflow:** Our project process calls for one branch per story. But this cloud session may only push to its working branch. I therefore propose a joint release pull request for US-001 to US-004. The merge is then your Approval 2.

## Selection dialog (18:24) and Klaus's answers

1. **Approval 1:** “Do you approve the architecture for release 1? This includes ADR 0001–0007, the plans US-001 to US-004, the dependencies and a joint release pull request instead of one branch per story. Also provisionally planned is this order of the groups: steels, stainless steels, aluminum, the same in every language.” Options: “Approve (Recommended) – The team starts immediately with the scaffold and demo catalog.” / “Change – Write to me what should be different; no code is written before then.”
   **Klaus (answer of his own):** “I approve and will name a source for demo data right away”
2. **Hosting:** “Where should the app be hosted on the web later? Your GitHub repository is private, and GitHub Pages needs a paid plan for that (GitHub Pro, about $4/month). Release 1 can be tested independently of this.” Options: Cloudflare Pages (Recommended) – “Free, HTTPS, also for private repositories; publishing automatically via GitHub. You need a Cloudflare account.” / GitHub Pages / Netlify / “Decide later – We build and test first; we will settle the hosting before the release.”
   **Klaus:** “Decide later”
3. **iPhone test:** “Will you do a short manual test on your iPhone before the release? The reason: Safari's browser engine is missing in our cloud.” Options: “Yes, about 10 minutes (Recommended) – With a checklist: add to the home screen, VoiceOver, dark mode, French.” / “No, automated only – We rely on the WebKit tests in the GitHub check.”
   **Klaus:** “Yes, about 10 minutes (Recommended)”
4. **App name:** “What should the app be called on the home screen, and what should it look like?” Options: “‘Werkstoffe’ (Materials) + compass (Recommended) – Full name ‘Werkstoffkompass’ (Material Compass), under the icon the short name ‘Werkstoffe’, because iOS cuts off longer names. Icon: a compass needle on an element tile.” / “‘Werkstoffkompass’ unshortened – iOS may then show ‘Werkstoffko…’.”
   **Klaus:** “‘Werkstoffe’ + compass (Recommended)”

## Confirmation by the team (18:27)

> Thanks for the approval, Klaus! I have recorded, committed and pushed your decisions:
> - The ADRs 0001–0007 are now set to **accepted**, with a date.
> - The **group order** is approved as planned: steels, stainless steels, aluminum.
> - The **name** on the home screen is “Werkstoffe”, in full “Werkstoffkompass”, with a compass needle as the icon.
> - The **hosting** is open and will be decided before the release.
> - Before the release, you will do a **manual test on the iPhone**. The tester creates the checklist for it.
>
> **Running right now:** The frontend developer is building the scaffold. … The demo data are not needed for that yet.
> **I am waiting for your source for the demo data.** …

## Excerpts from the ADRs (repo, as of release)

- ADR-0001 options: A tech radar standard (TypeScript, React + Vite, Tailwind); B Preact or Svelte; C native iOS app (Swift) – “contradicts the PO decision for a PWA, not doable in 2 days, no web path for other platforms”. Decision A; consequence: “Every additional runtime dependency needs a justification in the plan.”
- ADR-0005 extension path: “Release 1 builds none of this, but must not block it.” Options: A ports, later a native shell around the same web app; B a native shell right now (“App Store process, signing, extra effort > 2 days, not required”); C later native redevelopment (“repeating the whole app”). Decision A. Consequence: “A native shell requires an ADR of its own (… App Store, signing, CI on macOS).”
- ADR-0006 check chain and test browsers: “WebKit is missing, and the download is blocked by the network proxy (finding 2026-12-09).” Option A: locally Chromium with a warning, in CI WebKit mandatory – disadvantage: “Safari quirks only show up in CI, not locally”. Decision A, “supplemented by a short manual test on a real iPhone before the release”. Consequence: “Green locally means: everything except WebKit is verified. A PR is only ready for acceptance with a green CI run (incl. WebKit).” Ten check stages (lint, guards, types, texts, catalog, unit tests ≥ 80% coverage, size budget 500 KB, E2E with accessibility in light and dark, dependency audit, traceability).
- ADR-0004 routing: “Hosting is still open (question to the PO) and is static” → hash addresses, run on any static hosting.
