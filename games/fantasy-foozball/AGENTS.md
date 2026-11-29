# Fantasy Foozball — shared development rules

- Published source of truth: `ChocwitMirk/ChocwitMirk`, branch `main`, `games/fantasy-foozball/index.html` and its relative assets.
- Before editing, fetch remote changes, inspect local git status, branch, commit and diffs, and read CHANGELOG.md. Compare file hashes where copies are not tracked. Do not assume chat attachments are current.
- Preserve local unpublished work and coordinate concurrent editors; stop on divergence or conflicts. Never force-push or discard changes. Use separate branches/worktrees when practical.
- Back up the last working build before changes. Keep existing features and assets unless explicitly asked to change them.
- Test gameplay, desktop/controller/mobile inputs and relevant regressions before publishing. Record tests actually performed and any blockers.
- Update CHANGELOG.md with date, contributor/tool, starting commit, changed files, changes, tests, known issues and next steps. Commit and push verified changes; confirm the remote commit and deployment. Other editors must pull/reconcile before continuing.
- Keep local and published copies synchronized without overwriting unpublished work. Do not claim verification when local or remote contents are inaccessible.
