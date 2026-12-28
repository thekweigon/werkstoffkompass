# A3 Data protection traffic light and checklist

**What for:** A simple rule for what may go into the AI, what only after review and what never. Plus the steps that should be done before you start.
**When:** Before setting up the factory. After that, the traffic light belongs permanently in the `CLAUDE.md`.
**Explained in:** Chapter 5 and in the excursus “Local AI”.

**The traffic light as a template**

| Light | What | For us, for example |
|---|---|---|
| **Green** – may go in | Requirements, business rules, code, made-up test data, public information | … |
| **Yellow** – only after review | Trade and business secrets, customer data without personal reference, supposedly anonymized real data, licensed data | … |
| **Red** – never | Personnel data, health data, passwords and keys, customer data with personal reference, confidential data without permission | … |

**Text block for the `CLAUDE.md`**

```text
## Data protection traffic light (PO decision, <date>)
- Green (allowed): <list>
- Yellow (only after asking the PO): <list>
- Red (never, not even as an example): <list>
- Tests and examples use only made-up data.
- Credentials never in the chat and never in the repository; example values in .env.example.
- If it is unclear which zone something belongs to: ask, don't assume.
```

**Checklist: Is your project ready for privacy?**

- ☐ The person responsible for privacy in our company (or our legal counsel) is informed.
- ☐ We have asked our attorney or privacy contact which privacy rules apply to us.
- ☐ We use a business plan, not a personal subscription.
- ☐ Commercial terms and the data processing agreement (DPA) are on file, with a date.
- ☐ The traffic light for our project is in `CLAUDE.md`.
- ☐ The team tests only with made-up data.
- ☐ Credentials are never in the chat or in the repository.
- ☐ All accounts have a second factor.
- ☐ Data protection rules for the finished software are in the vision and the briefings.
- ☐ If the software can record employees' behavior or performance: HR, legal and – where we have one – the union are involved.

**Additional questions: Local AI, yes or no?**

- ☐ I know which data must not leave the company, and why.
- ☐ I have checked whether it is enough to keep this data out of the cloud.
- ☐ I know the model I would need and its memory requirements.
- ☐ I have checked the model’s license.
- ☐ There is someone who looks after a local computer.
- ☐ I have tried out the quality with a real task.
