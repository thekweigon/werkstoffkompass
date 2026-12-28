# A11 Acceptance checklist with manual test log

**What for:** The checks that no automated test can do.
**When:** When the team reports a story or a release as “done” and provides you with a preview.
**Explained in:** Chapter 12.

Tests, review and check chain run automatically. Five checks stay with people.

| Check | Why not automatic | How | Done |
|---|---|---|---|
| Business correctness | Tests only check what has been phrased as a criterion | Spot check with real cases from your everyday work | ☐ |
| Language and terms | Translations are derived, the source language is the reference | Review by a native speaker; until then, label as beta | ☐ |
| Legal texts, licenses, data rights | Liability lies with people | Clarify with an expert | ☐ |
| Usability on a real device | Accessibility is checked, understandability is not; the team doesn’t have your device | Manual test on the target device (log below) | ☐ |
| Metrics and success | Thresholds must make business sense | Compare the final report with the goals from the vision and the profile | ☐ |

**Spot check with real cases**

| No. | Case from everyday work | Expected | In the application | Matches? |
|---|---|---|---|---|
| 1 | … | … | … | ☐ |
| 2 | … | … | … | ☐ |
| 3 | … | … | … | ☐ |

Ten cases are usually enough. Deliberately include unusual ones too: long names, special characters, rare entries, the second language.

**Manual test log**

```text
Manual test – state <commit or version>   Date: ……   Device: ……
Preview address: ……
Preparation: website data cleared in the browser ☐

Check points (suggested by the team, added to by me):
1. ……………………………………  ☐ ok  ☐ error: ……
2. ……………………………………  ☐ ok  ☐ error: ……
3. ……………………………………  ☐ ok  ☐ error: ……
4. ……………………………………  ☐ ok  ☐ error: ……

Additionally: large text (accessibility) ☐   second language ☐
              back navigation ☐   landscape ☐   with gloves ☐

Result to the team: “Manual test is ok” / “Error: …”
```

> **Tip:** Ask the team to send you a short guide with four to six check points with every preview. It knows best what has changed. You know best what matters in everyday work.

**Testing for an environment the team doesn’t have**

Your AI team works in the cloud. It usually doesn’t have a smartphone, a particular browser or your operating system there. It checks with simulations. So ask:

- ☐ On which browsers and devices do you test automatically, and does that already run before every push?
- ☐ From when on is there a preview I can open on my device?
- ☐ What can only I check? That goes on my manual test list.
