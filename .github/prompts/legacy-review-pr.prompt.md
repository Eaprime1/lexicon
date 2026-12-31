---
agent: 'agent'
description: 'Deep legacy review of one lexicon pull request into its pr-NN.md record'
---

# Legacy review of one pull request

Review pull request #${input:pr:PR number, e.g. 8} of Eaprime1/lexicon and write
or refresh its record in `legacy/202612252305_pr-legacy/pr-NN.md` (two-digit
number, e.g. `pr-08.md`). This record exists so nothing is lost when the PR's
branch is deleted.

## Gather (read only)
1. If the `gh` command works in the terminal, run
   `gh pr view ${input:pr} --repo Eaprime1/lexicon --comments` and
   `gh pr diff ${input:pr} --repo Eaprime1/lexicon --name-only`.
   If it does not, ask me to paste the PR description and comments. Do not guess them.
2. Read the commits: `git log --oneline origin/main..origin/<branch>` and the
   PR's merge commit with `git show --stat <commit>`.
3. Read the existing `pr-NN.md`, `index.md` and `branches.md` before changing anything.

## Write
Keep the headings the other `pr-NN.md` files use:
What it did; Review findings and how each ended; Ideas raised, not carried
forward; Missed details or steps; Quick fixes or additions; On the branch, not
on main; Open questions.

- Mark every finding: **[PR]** found in the pull request (say where),
  **[S]** your own suggestion, **[R]** from an earlier record outside the repo.
- Before you call a finding open, check it against `main`: run the lex command,
  the test, or read the file. Say what you ran.
- Keep each finding to one or two plain sentences.
- Add a line at the top under the stamp: `Refreshed YYYYMMDDHHMM (Pacific)`.

## Rules
- Change only files under `legacy/`. Never edit `lexemes.json`, `seed/`, or
  anything in `docs/` by hand.
- Delete nothing. A finding that no longer holds stays, with how it ended.
- No `@` before a seat or person's name; write the name in backticks.
- No keys, tokens, passwords, home paths or location data.
- Do not push, merge, seal or delete branches. Leave the changes for me to read.
