---
agent: 'agent'
description: 'Rebuild the legacy branch table from git'
---

# Rebuild the branch table

1. Run `git fetch origin --prune`, then `node scripts/legacy-branches.js`.
2. Update `legacy/202612252305_pr-legacy/branches.md` from its output: one row
   per branch with its PR number, commits not on main, a recommendation and the
   reason.
3. Recommendation rules:
   - Content on main or in its history, and its PR merged or closed: **Safe after seal**.
   - Content not on main or in its history: **Keep**, and say what is on the branch
     (`git log --oneline origin/main..origin/<branch>`).
   - A branch with an open PR: **Keep until that PR closes**.
4. Add `Refreshed YYYYMMDDHHMM (Pacific)` under the title.
5. Change only `branches.md`. Delete no branch; deleting is the owner's after the seal.
