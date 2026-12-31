# Lexicon pull request legacy record · 202612252305 (Pacific)

Club of Aces, 1/3 plank: a working carbonite, not a ruling. Written so that
every idea, missed step and lesson from lexicon's pull requests stays on record
before the old PR branches are deleted. Merging this record is the owner's,
under `^^^probatio` and `^^^sigillum`. Deleting branches is the owner's, after
the seal.

Working in VS Code: see [../VSCODE.md](../VSCODE.md) for the tasks and
Copilot prompts that help develop this record.

## Marks

- **[PR]** found in the pull request itself (description, commit, review,
  comment or check), with where.
- **[S]** a suggestion from this review (Claude), not in the pull request.
- **[R]** carried from an earlier working record kept outside this repo (the
  lexicon state report 202612120332 or the lex final review 202612222326).
- Each finding was checked against `main` at 927abca on 202612252305.

## What was read

- 10 pull requests: #1, #2, #3, #4, #6, #7, #8, #9, #10, #11. There is no #5
  on GitHub (not found as a pull request or an issue), so there is nothing to
  keep for it. #13 was added on 202612301851, on the owner's ask.
- 11 branches besides `main` when this record was written. A twelfth,
  `repo-standard-20261227` (PR #13), appeared on Dec 27; #13 merged on
  Dec 30 (Pacific) and has its own record, [pr-13.md](pr-13.md). The ten old
  branches were deleted on GitHub on Dec 27, after this record was written;
  see [branches.md](branches.md).
- For each pull request: the description, every commit, every review and
  review comment (the owner's `^^^observatio` notes, Copilot's review, the
  free review bot), the checks, and the diff. Each branch was compared with
  `main`.

## Headline

**Every branch's content is already on `main`.** Ten branches are ancestors
of `main`. The eleventh old branch, `claude/refresh-parser-seed`, was squash-merged as
51b1152; its three commits are not on `main` by hash, but its final tree is
identical to 51b1152 (`git diff 51b1152 origin/claude/refresh-parser-seed` is
empty). Nothing unique would be lost by deleting any branch.

Deleting a branch does not delete its pull request. GitHub keeps each pull
request's commits under `refs/pull/<n>/head`, and the PR page keeps the diff,
the reviews and a Restore branch button.

## Pull requests

| # | Record | Branch | Merged (UTC) | Merge commit |
| --- | --- | --- | --- | --- |
| 1 | [Seed the master lexicon from custos](pr-01.md) | `copilot/copilot-setup-lexicon` | 2026-12-13 05:35 | 87f606e |
| 2 | [Seed: custos origin files, Signum, Copilot instructions](pr-02.md) | `seed/custos-origin` | 2026-12-09 12:40 | 67ac5c7 |
| 3 | [Seed cue-parser refuses cues with no author association](pr-03.md) | `fix/cue-parser-owner-fails-closed` | 2026-12-13 03:26 | 9e05768 |
| 4 | [Move the master to the ^^^ call form; add sigillum](pr-04.md) | `claude/lexicon-triple-caret` | 2026-12-13 05:14 (into PR 1's branch) | ec9b86a |
| 6 | [Refresh the seeded cue parser to custos main](pr-06.md) | `claude/refresh-parser-seed` | 2026-12-13 06:08 (squash) | 51b1152 |
| 7 | [Propose a special lexeme group](pr-07.md) | `claude/project-thread-fsp6zr` | 2026-12-23 07:24 | 927abca |
| 8 | [lex, a terminal word lookup (1 of 4)](pr-08.md) | `lex/print-modes` | 2026-12-23 07:18 | 977fd62 |
| 9 | [lex -i, the interactive screen (2 of 4)](pr-09.md) | `lex/interactive` | 2026-12-23 07:18 | 2f6781d |
| 10 | [lex drift, the carbonite check (3 of 4)](pr-10.md) | `lex/drift` | 2026-12-23 07:18 | 58b46d1 |
| 11 | [Master to the Dec 2026 rulings; tiers; lex tier (4 of 4)](pr-11.md) | `lex/master-rulings` | 2026-12-23 07:18 | cf12591 |
| 13 | [Repo Standard pilot](pr-13.md) (added 202612301851) | `repo-standard-20261227` | 2026-12-31 02:48 | b179e7f |

The branch table is in [branches.md](branches.md).

## Open items, all pull requests together

### Quick fixes (small, each fits one short PR, or one tier 2 PR together)

1. **Noisy search.** `lex /con` prints 85 lines on `main`, because most Latin
   senses say "unconfirmed". Search words and jobs by default, Latin senses on
   request. [PR] #8 observatio, item 1.
2. **Empty input reads as a miss.** `lex /` and `lex ""` say nothing matched
   and exit 1. Print the usage instead. [PR] #8 observatio, item 2.
3. **Road words listed twice on the screen.** The road words appear under ROAD
   and again in their group, so the list looks longer than the master.
   [PR] #9 observatio, item 2.
4. **Clearer message for a JSON copy that is not a master copy.** On `main`,
   `lex drift` on a JSON file whose entries have no `word` field lists every
   master word as missing. Say "not a lexemes.json copy" instead.
   [PR] #10 observatio, item 3.
5. **Stale header in `.github/copilot-instructions.md`.** Its first comment
   still reads "Draft carbonite 202612090411 ... Goes in the repo ... in
   Eric's seed commit". Replace it with a current stamp line. [S]
   **Done 202612301836** on this record's branch, with the VS Code kit.
6. **The @-mention rule and the seed copies.** The rule bans writing `@claude`
   and other seat handles in docs, but the read-only seed copies contain them.
   Copilot raised this on #2 and nobody answered. Exempt verbatim copies under
   `seed/`. [PR] #2 Copilot review comment.
7. **Write the seed refresh rule down.** The instructions say files under
   `seed/` are never edited, but the owner's practice since #3 and #6 is to
   refresh a seed copy and its `SOURCE.md` row together, from a named custos
   commit. Put that rule in the instructions so the next contributor does not
   have to rediscover it. [PR] #3 and #6 review threads; [S] the wording.
8. **Seat jobs say "in caret calls".** Under the ruled form a seat name comes
   last in a `^^^` call and assigns the work. The four seat entries could say
   that. [S]
9. **CHANGELOG order.** The Unreleased list has the Dec 18 to 22 lines at the
   top and the Dec 9 to 13 lines below in no set order. Newest first, or
   grouped by date, would read better. [S]

10. **`STATE.md` is stale** since #13 merged: it lists #12 and #13 as the open
    PRs and calls the legacy review done. [S] #13 record.
11. **Two PR description conventions:** the #13 template and the "three short
    lines" in `.github/copilot-instructions.md`. Point one to the other. [S]
12. **The PR template's road differs from the master's road.** [S] #13 record.

### Words and rulings that wait on the owner

- **Ruled, not yet in the master:** `tabula`, `curator`, `vigila` (the
  curator's call) and `iter peractum`. [PR] #11 Judicium and observatio,
  item 4. Before adding `vigila`, note that it has had two jobs: "subscribe
  and notify" in `proposals/subscribe-word.md`, and "one watching pass" on the
  custos branch `claude/latin-lexeme-expansion`. [R] state report, item 4.
- **Open proposals:** `incipe`, nod overlap, `::seat`, the subscribe word, and
  the special lexeme group (five Judicium questions in
  `proposals/special-lexeme-group.md`). [PR] #1 and #7.
- **Parked custos proposals (about 20 words)** on custos branch
  `claude/latin-lexeme-expansion` were never copied into `proposals/` here.
  [R] state report, plan step 5.
- **LICENSE:** the only Repo Standard file still missing; the owner's choice.
  [PR] #13.
- **No release tag yet.** The setup plan said the owner tags v1.0.0 when
  ready; no tag exists, and the master now reads 1.1.0-candidate. Tagging is
  the owner's. [PR] #1 description (original prompt); [S] the reminder.
- **Repo settings from the setup plan, not done:** the About box still reads
  "lexeme domus" instead of the planned description, and `main` has no branch
  protection, so `build-check` is not a required check. Settings are the
  owner's. [PR] #1 description and Copilot review; [S]
- **Branches stay after merge** because "Automatically delete head branches"
  is off. With this legacy step in place, leaving it off is reasonable: a
  branch goes only after its record is sealed. [S]
- **Settled, kept for the record:** `probatio` stays owner only (sealed on
  #11). `sigillum` is the seal word (ruled, entered on #4). The old caret names
  stay as dated markers (#4).

### Carbonites and other repos

- The seed's Latin workflow docs and `SKILL.md` are still the custos 9be35f4
  copies, older than custos #559. Refreshing them is its own step.
  [PR] #6 description.
- Custos still holds the old road, and its `latin-lexemes.txt` never mentions
  `sigillum` (`lex drift seed/custos/docs/latin-lexemes.txt` reports it on
  `main`). Custos needs its own PR. [PR] #10, #11.
- Copies of `lexemes.json` in radix and hodie are behind 1.1.0-candidate.
  Wire `lex drift` into their checks, one PR in each repo. [PR] #10 Judicium,
  #11 observatio.
- Turn custos's own word lists into checked carbonites of this master.
  [R] state report, plan step 6.
- The seed was copied without history; `git filter-repo` can add it later.
  [PR] #2, `seed/custos/SOURCE.md`.

### Process lessons

- **The free review bot mostly skipped.** It posted 18 "rate limit
  exceeded" notes and reviewed only part of the work. Either drop it or stop
  counting on it. [PR] issue comments on #1, #3, #4, #6, #9, #10, #11; [S] the
  advice.
- **Cues here are read by people, not by a workflow.** Lexicon runs only
  `check.yml`, so a `^^^` cue in this repo is not logged or acted on by a bot.
  A misspelled cue (`^^^obsevatio prima` on #4) went by unflagged. A small
  cue-record workflow, or a note in the README, would make that clear. [S]
- **Stacked pull requests.** #4 targeted PR 1's branch; #9 to #11 stacked on
  #8. Merge in order and use merge commits (not squash) to keep each diff
  clean. [PR] #4, #9, #10, #11 descriptions; [R] lex final review.
- **Under `^^^observatio`, draft and hold.** Observations were drafted, held
  and posted on the owner's word; a push after an observation clears the
  ticks. [PR] #8 to #11 observatio comments; [R] lex final review.

## How to repeat this for custos and maw

1. List every pull request (`gh api 'repos/<owner>/<repo>/pulls?state=all&per_page=100'`,
   paging with `&page=N`) and every branch (`git branch -r`).
2. For each branch, count commits not on main (`git rev-list --count
   origin/main..<branch>`). If any, check whether a squash merge carried them:
   `git diff <merge commit> <branch>` should be empty. A non-empty diff is
   content to keep or move before deleting.
3. For each pull request, read the description, commits, reviews, review
   comments, issue comments and checks, then write one file with the same
   headings as the files here, marking each finding [PR], [S] or [R].
4. Check each finding against main before writing it as open.
5. End with a branch table: safe to delete after the seal, or keep, and why.
6. Open the record as a draft PR. The owner seals; then the owner deletes.

Custos has hundreds of pull requests. There, start with the pull requests
whose branches still exist (those are the ones about to be deleted), and
group the rest by month in one file each, rather than one file per PR.
