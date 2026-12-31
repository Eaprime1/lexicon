# Branch table · 202612252305 (Pacific)

Club of Aces, 1/3 plank: working carbonite. Index: [index.md](index.md).

Checked against `main` at 927abca. "Safe after seal" means: every line of
content on the branch is on `main`, the PR page keeps the diff and reviews,
and GitHub keeps the commits under `refs/pull/<n>/head`. Deleting is the
owner's, after this record is sealed.

| Branch | PR | Commits not on main | Recommendation | Reason |
| --- | --- | --- | --- | --- |
| `seed/custos-origin` | #2 | 0 | Safe after seal | Ancestor of `main` |
| `copilot/copilot-setup-lexicon` | #1 | 0 | Safe after seal | Ancestor of `main` (is `main` at 87f606e) |
| `fix/cue-parser-owner-fails-closed` | #3 | 0 | Safe after seal | Ancestor of `main` |
| `claude/lexicon-triple-caret` | #4 | 0 | Safe after seal | Ancestor of `main`, via #1 |
| `claude/refresh-parser-seed` | #6 | 3 by hash | Safe after seal | Squash-merged as 51b1152; final tree identical (`git diff` empty); commits kept in `refs/pull/6/head` |
| `claude/project-thread-fsp6zr` | #7 | 0 | Safe after seal | Ancestor of `main` |
| `lex/print-modes` | #8 | 0 | Safe after seal | Ancestor of `main` |
| `lex/interactive` | #9 | 0 | Safe after seal | Ancestor of `main` |
| `lex/drift` | #10 | 0 | Safe after seal | Ancestor of `main` |
| `lex/master-rulings` | #11 | 0 | Safe after seal | Ancestor of `main` |
| `legacy/pr-record-202612252305` | #12 (this record) | 2 | Keep until merged | Holds this record and the VS Code kit |
| `repo-standard-20261227` | #13 | 0 | Safe after seal | Created Dec 27, merged Dec 30 (Pacific) as b179e7f; ancestor of `main`. Record: [pr-13.md](pr-13.md) |
| `dependabot/github_actions/actions-0d991c6fca` | #14, open | 1 | Keep until #14 closes | Dependabot's first PR (from #13's `dependabot.yml`): bumps the two pinned actions. Not reviewed here |
| `main` | | | Keep | The master |

No old branch needs to be kept for its content.

~~Refreshed 202612301836 (Pacific) with `node scripts/legacy-branches.js`; the
ten old branches still read the same.~~ Correction 202612301851: that run read
stale local copies of the branches (fetched without `--prune`). Checked with
`git ls-remote` on GitHub: **the ten old branches were already deleted, on
Dec 27** (per `STATE.md` from #13), after this record was written on Dec 25.
Their pull requests still keep the commits under `refs/pull/<n>/head`. The
rows above are kept as the record of what each branch held. Branches on GitHub
at 202612301851: `main`, `legacy/pr-record-202612252305` (#12),
`repo-standard-20261227` (#13, merged) and
`dependabot/github_actions/actions-0d991c6fca` (#14).
