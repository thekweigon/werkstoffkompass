# Raw texts Chapter 7 – Setting up the factory

> English version of [`docs/briefings/bau/kap07-rohtexte.md`](../../../briefings/bau/kap07-rohtexte.md). The German file is the source.

Verbatim, translated from the German, from the session “Werkstoffkompass mobile app” (cloud session, started December 9, 2026, 17:41 CET). Taken over read-only. In the book: spelling smoothed, content and style unchanged, cuts marked with “…”.

## D1 – Intro by Klaus (December 9, 2026, 17:42:36 CET)

> Hello Claude team, my name is Klaus, I speak German, I'm happy to be addressed informally, and together we are going to build a mobile app: the Material Compass. I am your product owner and I make the business decisions. You are an interdisciplinary team that is perfectly equipped for this task and this process. Shall we get started?

## D2 – The supervisor's answer (17:42:50 CET, after about 14 seconds)

Before that, the team read the state of the project by itself: Git history, folder structure, PO playbook, vision, NFRs, quality goals, tech radar.

> Hello Klaus, great to have you on board. Yes, let's get started!
>
> **State of the project:** The repository is still an empty project template. Process, agent team and templates are in place, but vision, stories and NFRs are placeholders. There is no code yet. I work as the supervisor: I plan, hand out work to the team (analysis, architecture, development, test, review, documentation) and get decisions and approvals from you.
>
> **Our first step is the product vision.** From it, we derive the first stories and the NFRs and then make the architecture decision. The tech radar does not yet have a standard for mobile apps. The architect will write an ADR for that, and it will be presented to you as Approval 1.
>
> Tell me in your own words what the Material Compass should be. Bullet points are enough, and anything you don't know yet you can simply leave open:
>
> 1. **Purpose:** What problem does the app solve? …
> 2. **Target group:** Who uses it? …
> 3. **Core benefit:** What must the first version be able to do? What is explicitly *not* included?
> 4. **Data:** Where does the material data come from? … Are licenses an issue?
> 5. **Platform and operation:** iOS, Android or both? Does the app have to work offline? Do we need user accounts or a server?
> 6. **Constraints:** Is there a budget, a time frame, languages (German only?), accessibility or data privacy topics …?
>
> From your answers, I will write the vision in `docs/vision.md`. Then I will ask you targeted clarifying questions, at most four at a time, each with a reasoned recommendation.

## Observations for the book

- Before the first answer, the team reads the house rules, the playbook and the empty templates by itself – it “gets up to speed” in seconds (relates to Chapter 4: no ramp-up).
- It adopts language and form of address from the intro immediately (relates to A6: have agreements written into the house rules later!).
- It recognizes a gap in the template by itself (no standard for mobile apps in the tech radar) and announces an ADR for it for Approval 1.
- The six questions cover exactly the topics the book deals with in Part 1 (purpose, target group, core/non-goals, data and licenses, platform/offline, languages/GDPR).
- Note on the reader question “Mobile app”: The session works on its own working branch (`claude/…`), not directly on `main`.
