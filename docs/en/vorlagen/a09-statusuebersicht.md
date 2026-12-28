# A9 Status overview (STATUS.md)

**What for:** Keeping track of features, stories and your open decisions, without a separate project management tool.
**When:** From the first story on. The team maintains the file, you read it.
**Explained in:** Chapter 11.

**Instruction to the team (once)**

```text
Create docs/plan/STATUS.md as an overview for me and add the rule
to the CLAUDE.md: Update the file whenever a story's status changes
and at the end of every work step. The story files remain
the source of truth; STATUS.md is the view of them.
```

**Template**

```markdown
# Project status <project name>

As of: <date> · <release> · Branch <…> · Pull request <…>

## F-01 <feature>

| Story  | Title | Status | AC total | AC with test | Next step |
|--------|-------|--------|----------|--------------|-----------|
| US-001 | …     | …      | …        | …            | …         |

## Data
- Origin, deliveries, checks and approvals, with dates

## Open decisions and tasks for the PO
- …

## Still open before the release (team)
- …

## Backlog (notes, not blocking)
- …
```

**Status of a story, from left to right:** draft → checked → planned → in progress → in review → done → released.

**Three ways to keep track**

| Way | When | How it works |
|---|---|---|
| Ask | any time, briefly | “Where do we stand? What do you need from me?” |
| Read the status page | daily, in your time window | Open STATUS.md in the repository |
| Overview for others | for management or experts | “Summarize the status for our CEO in five sentences, without jargon.” |

> **Tip:** In long sessions, the chat alone is not enough as a workspace. Keep STATUS.md and the open pull request open next to the chat. Decisions and open points belong in the file, not in the chat history.
