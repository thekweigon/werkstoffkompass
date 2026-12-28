---
name: story
description: Creates a new user story from a short description and has it checked by the requirements-analyst. Usage /story <description>.
argument-hint: <short description of the requirement>
---
Create a new user story for: $ARGUMENTS

1. Determine the next free ID (highest `docs/stories/US-*.md` + 1, three digits: US-001).
2. Create `docs/stories/US-xxx-<kurzname>.md` from `docs/stories/_vorlage.md`: phrase role/function/benefit, first acceptance criteria in Given/When/Then format, status `neu` (new). Link the matching feature in `docs/features/` or create it.
3. Have the `requirements-analyst` agent check the story.
4. Show the human the story in compact form and ask the analyst's open questions with AskUserQuestion (at most 4 at a time). Incorporate the answers and set the status to `geprueft` (checked).
