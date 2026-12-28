# A12 Approval 2 checklist and release notes skeleton

**What for:** Approving the release. Merging the release pull request is your Approval 2.
**When:** When the team has prepared the release with `/release` and all checks are green.
**Explained in:** Chapter 13.

**Checklist**

- ☐ All stories in scope are at “done”.
- ☐ There is a test for every acceptance criterion; the result is in the final report.
- ☐ The check chain (CI) in the pull request is green, on the latest state, not on an older one.
- ☐ The review has no open blockers.
- ☐ My acceptance is done (A11), manual test and retest on the latest state.
- ☐ Nothing is in that was explicitly excluded.
- ☐ Known limitations are in the release notes, not just in the chat.
- ☐ Hosting is set up; the preview runs where the release will run later.
- ☐ I know what happens after the merge: Who sets the version, who checks production?
- ☐ Only then merge. The team never merges without my explicit approval.

**After the merge**

- ☐ The team has confirmed that production shows exactly the state I tested.
- ☐ Version and release are created (tag and release notes on GitHub).
- ☐ The status overview is at “released”.
- ☐ The review dates from the pilot profile are in the calendar.

**Release notes skeleton**

```markdown
# <product> <version> – <date>

## New
- <story ID>: <what users can do now, in one sentence>

## Known limitations
- <e.g. translation not yet reviewed by an expert (beta)>
- <e.g. demo data, no guarantee>

## Not included (planned for later)
- <…>

## Notes for users
- <e.g. clear website data, add the app to the home screen again>
```

**Planning for the last mile**

“Done” does not yet mean “ready for release”. Between the last finished piece and the release lie hosting, checks on real devices, corrections and your retest. That often takes longer than expected. Plan it as a separate stage, not as an afterthought.
