# Working on the legacy record in VS Code

Kit stamp 202612301836 (Pacific). Club of Aces, 1/3 plank.

Open this file first. Then open
[202612252305_pr-legacy/index.md](202612252305_pr-legacy/index.md) beside it
(right-click the tab, "Split Right"), so the rollup stays in view while you
work on one PR at a time.

## What is in the kit

- **Tasks** (`.vscode/tasks.json`). Run any of them with Ctrl+Shift+P, then
  "Tasks: Run Task". All of them only read: none writes, pushes or deletes.
  - `lexicon: check (build + all tests)`: the same checks CI runs. Also on
    "Tasks: Run Test Task".
  - `lex: look up a word`, `lex: search`, `lex: road`, `lex: tiers`,
    `lex: interactive screen`, `lex: drift check a copy`.
  - `legacy: branch table (is each branch on main?)`: fetches, then prints a
    table of every branch and whether its content is on main.
  - `legacy: compare one branch with main`: pick a branch, see its commits and
    files that are not on main.
  - `legacy: open a PR record`, `legacy: open the index`.
- **Copilot Chat prompts** (`.github/prompts/`). Type the name after a slash in
  Copilot Chat, in agent mode:
  - `/legacy-review-pr`: deep review of one PR into its `pr-NN.md`.
  - `/legacy-refresh-index`: bring the index rollup in line with the records.
  - `/legacy-branch-table`: rebuild `branches.md` from git.
  - `/legacy-start-record`: start the same kind of record in custos or maw.
- **Branch check script** (`scripts/legacy-branches.js`): the engine behind
  the branch table task. It also finds squash-merged branches, by matching the
  branch tip's files to a commit on main.

## Order to work in

1. Check out the record's branch: in the Source Control view or the terminal,
   `git checkout legacy/pr-record-202612252305`.
2. Run `lexicon: check`. Everything should pass before you start.
3. Run `legacy: branch table`. Compare its output with `branches.md`. A branch
   that shows **No** under "Content on base or in its history" needs a look before anything else.
4. Work through the PRs in `index.md`'s table, one at a time:
   open the record with `legacy: open a PR record`, then run
   `/legacy-review-pr` with that number to deepen it. Read what Copilot
   changed in the Source Control diff before keeping it.
5. Run `/legacy-refresh-index` so the rollup matches the records.
6. Commit on the record's branch and push. The changes join draft PR 12.
7. When the record says what you want it to say: `^^^probatio`, then
   `^^^sigillum`, then merge. Delete the old branches only after that,
   following `branches.md`.

## Good to know

- The ten old branches were deleted on GitHub on Dec 27. The "compare one
  branch with main" task still lists them, so those choices will fail; the
  branch table task reads GitHub live and is not affected.

- The tasks use `git`, `node` and, for the two "open" tasks, the `code`
  command. If `code` is not on your path, use Ctrl+P and type the file name.
- `/legacy-review-pr` reads PR comments through the `gh` command if it is
  signed in; otherwise it asks you to paste them.
- If you have the GitHub Pull Requests extension, you can read PR 12's
  comments and leave your `^^^` cues from inside VS Code too.
