---
agent: 'agent'
description: 'Refresh the legacy index rollup from the pr-NN.md records'
---

# Refresh the legacy index

Read every `legacy/202612252305_pr-legacy/pr-*.md` file and update the
"Open items, all pull requests together" part of `index.md` so it matches them.

- Keep the existing groups: Quick fixes; Words and rulings that wait on the
  owner; Carbonites and other repos; Process lessons.
- An item that a record now shows as done moves to the end of its group with
  how it ended. Do not remove it.
- Keep every [PR], [S] and [R] mark and the PR numbers each item came from.
- Run `node scripts/lex.js` or the tests where an item can be checked on `main`,
  and say what you ran.
- Add `Refreshed YYYYMMDDHHMM (Pacific)` under the title.
- Change only `index.md`. Do not push.
