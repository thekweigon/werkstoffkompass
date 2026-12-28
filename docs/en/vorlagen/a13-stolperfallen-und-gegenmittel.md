# A13 Pitfalls and remedies

**What for:** Spotting typical mistakes early.
**When:** To look things up when something is stuck. And once before every release.
**Explained in:** Chapter 15.

| Pitfall | Consequence | Remedy |
|---|---|---|
| Decision only in the chat | The next session knows nothing about it | “Record that in the story, in the ADR or in the CLAUDE.md.” |
| Agreement forgotten (e.g. language, form of address) | Uncertainty about whether requirements get forgotten too | Agreements into the house rules; secure requirements with tests per criterion |
| Story too big | Long implementation, hard to test | Ask for it to be split |
| Business assumption not stated | Team guesses, result doesn’t fit | Rule into the briefing (“Must”, “Must not”) |
| Approval 1 waved through | Rebuilding after the code | Checklist A8; when in doubt, “Change” |
| Delivery without handover | Result sits there, nobody knows about it | Define the handover in the delivery contract (A10) |
| “Done” is not reported | You wait although everything is ready | Rule: “Report finished states on your own initiative.” |
| Waiting points outside the cloud (device, account, access) | Work comes to a standstill | Name them early; plan preview and manual test |
| Many small “just quickly” changes | Process gets bypassed, tests are missing | Small things, too, go through `/story` and `/deliver` |
| Credentials in the chat or in the repository | Security incident | Only in the local file; example values in `.env.example` |
| No fixed times | Your role becomes a never-ending task | Time windows in the role note (A1) |
