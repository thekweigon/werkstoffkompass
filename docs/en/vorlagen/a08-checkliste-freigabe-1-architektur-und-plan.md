# A8 Approval 1 checklist: architecture and plan

**What for:** Checking the team’s plan before the first line of code is written. Approval 1 is the cheapest place for corrections: a wrong plan costs minutes, wrong code costs hours.
**When:** When the team shows you the solution approach, architecture decisions (ADRs), task list and new dependencies.
**Explained in:** Chapter 10.

You don’t need any technical knowledge for this. You ask questions and pay attention to whether the answers fit your vision.

**Part 1: Does the plan fit the goal?**

- ☐ I understand, in my own words, how the team intends to solve the stories.
- ☐ The approach meets the goal of the story, not just the wording of the acceptance criteria.
- ☐ Nothing in the plan contradicts the non-goals of the vision (e.g. no server, no accounts, if those are excluded).
- ☐ Later extensions from the vision are not blocked. I have asked: “How do we get to … later?”

**Part 2: What is being decided, and what does it tie us to?**

- ☐ For every important technical decision there is an ADR with options, pros and cons and a recommendation.
- ☐ For every ADR I have asked: “What does this cost, and how do we get out again if it doesn’t work?”
- ☐ New dependencies (libraries, services) are justified: license, maintenance, costs.
- ☐ Running costs (hosting, services) are named or explicitly zero.

**Part 3: Is the plan doable?**

- ☐ No task is bigger than “L”. Otherwise I ask for it to be split.
- ☐ Tasks that change the same files run one after the other, not in parallel.
- ☐ I know how things will be checked: which tests, which check chain, on which browsers or devices.
- ☐ Waiting points that only I can resolve are named: access, data, device tests, external reviews, accounts with providers.

**Part 4: Leaving things open on purpose**

- ☐ Whatever doesn’t need to be decided yet is marked as “open until …”, with a latest date.
- ☐ Example hosting: It doesn’t have to be settled before building, but at the latest before the first preview, so that testing on real devices can start early.

**Your answer**

| Result | When | How you say it |
|---|---|---|
| Approve | All points met or deliberately left open | “Approval 1 granted. Record the decisions in the ADRs, with a date.” |
| Change | A point contradicts the vision, a task is too big, a dependency is not justified | “Change: … Please revise the plan and show it to me again.” |
| Ask for an explanation | You don’t understand a point | “Explain ADR … to me in three sentences, without jargon. Don’t change anything.” |

> **Caution:** Waving Approval 1 through is one of the most expensive pitfalls. Whatever you overlook here, the team builds thoroughly and correctly. Rebuilding it afterward costs many times as much.
