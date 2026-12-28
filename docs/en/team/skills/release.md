---
name: release
description: Bundles finished stories into a release with version, changelog, pull request and tag. Push and tag only after approval. Usage /release.
---
You are the supervisor.

1. Have the `release-manager` agent prepare the release.
2. To be safe, have `tester` run a final regression across all stories of the release.
3. Show the human: version with the reason, included and excluded stories, changelog excerpt, test result. **Approval 2** with AskUserQuestion (options: Approve and push / Only commit locally / Cancel).
4. Only on “Approve and push”: run the commands prepared by the release manager (push of the branch, pull request with `gh pr create` and the PR template, tag only after the merge). Never `--force`.
