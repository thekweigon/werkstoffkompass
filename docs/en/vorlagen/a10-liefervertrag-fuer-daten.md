# A10 Delivery contract for data

**What for:** Taking over data that comes from outside – for example from a specialist department, a service provider or a second AI team – cleanly and in a checkable way.
**When:** Before anyone delivers data for your project.
**Explained in:** Chapter 11.

A delivery consists of two parts: the result and the handover. If the handover is missing, the result just sits there, and nobody knows about it. The delivery contract covers both. The team writes it, you approve it.

**Structure**

| Section | What it contains |
|---|---|
| Purpose | What the data is needed for, what it is and what it is not |
| Storage | File name, location in the repository, format, character encoding |
| Scope | Quantities (minimum, maximum), groups, mandatory cases (e.g. also entries without a particular value) |
| Structure | Fields with meaning, mandatory or optional, allowed values; no additional fields |
| Business rules | Orderings, units, spellings (example: base element first) |
| Origin and rights | Sources with title, publisher, address, license, retrieval date; what must not be used |
| Example | One complete, valid record |
| Self-check | Which check the supplier runs before delivering, with the command |
| Delivery | By pull request into the team’s working branch; only the agreed files |
| Handover | Who notifies whom and how, immediately after the pull request |
| Acceptance | Who does the business spot check and who decides on the merge (you) |

**Text block for the handover**

```text
Delivery <name> is ready as pull request #<no>.
Contents: <files, scope>.
Self-check: <command> green.
Known limits: <e.g. not checked against standards>.
Please review and report whether a new delivery is needed.
The product owner decides on the merge.
```

**Checklist**

- ☐ The delivery contract is in the repository before anything is delivered.
- ☐ Origin and rights of every source are stated.
- ☐ The delivery comes as a pull request, not as a file in the chat.
- ☐ The handover has taken place: the receiving team knows about the delivery.
- ☐ I have done a business spot check (A11).
- ☐ The limits of the data are stated visibly alongside it, e.g. “demo data, no guarantee”.
