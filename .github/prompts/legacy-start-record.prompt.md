---
agent: 'agent'
description: 'Start a legacy record in another repo (custos, maw) using lexicon as the model'
---

# Start a legacy record in this repository

Use Eaprime1/lexicon's `legacy/` folder as the model. Build the same kind of
record for the repository open in this window: ${input:repo:owner/repo}.

1. Make `legacy/README.md` and a dated folder `legacy/YYYYMMDDHHMM_pr-legacy/`
   (Pacific time).
2. List every pull request (`gh pr list --state all --limit 1000`) and every
   remote branch (`git branch -r`).
3. If there are more than about 30 PRs, start with the PRs whose branches still
   exist, one file each, and group older PRs by month, one file per month.
4. For each, follow `.github/prompts/legacy-review-pr.prompt.md` (copy it from
   lexicon if it is not here).
5. Build `branches.md` with a branch check like lexicon's
   `scripts/legacy-branches.js` (copy it if useful).
6. Write `index.md` with the marks, the table of records, and the rollup.
7. Mark the record Club of Aces, 1/3 plank. Leave it for me as a draft; do
   not push, merge or delete anything.
