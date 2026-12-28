# A7 Briefing template

**What for:** Writing down a new request so that the team can turn it into a testable story.
**When:** For every request after the vision, sent with `/story`.
**Explained in:** Chapter 9.

```text
/story
Goal:        <Who> should be able to <do what>, so that <benefit>.
Reason:      <observation, customer request, metric – with a number, if available>
Must:        <business rules that are not negotiable>
Must not:    <limits: data, security, law, existing behavior>
Success:     <how you can tell it works – measurable>
Open:        <what you don't know yet yourself>
```

Two lines you never leave out: **Goal** and **Open**. Without a goal, the team optimizes a solution instead of a benefit. Without “Open”, it guesses instead of asking.

**Three rules for good briefings**

| Rule | Instead of … | Better … |
|---|---|---|
| One topic per briefing | Search, export and new colors in one message | three briefings, one after the other |
| Goals instead of solutions | “Build a dropdown with all elements” | “Receiving should be able to filter quickly by an element while wearing gloves” |
| Terms with meaning | “Content” | “Content in mass percent, as a min–max range” |

You change an existing story with one sentence, not with a new story: “Change US-002: The element filter should also support a minimum content.”

**Checklist: Is your story ready for approval?**

- ☐ In the sentence at the top, I recognize my users and their benefit.
- ☐ Every acceptance criterion describes something I could check.
- ☐ I have read the additional criteria from the requirements analysis and consciously confirmed or deleted them.
- ☐ My decisions are in the story’s notes, with a date.
- ☐ Whatever explicitly does not belong in this release is marked as “later”.
- ☐ The story has the status “checked”.
