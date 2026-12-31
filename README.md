# Lexicon

The master of the Latin workflow vocabulary: calls, actions, modifiers, nods,
and seal phrases, alongside its sibling Signum marks.

[`lexemes.json`](lexemes.json) is the single source of truth. Files in `docs/`
marked as generated are carbonites: checked copies built from that master.
The origin records from custos live under `seed/custos/` and are read-only.
Legacy and archive records (written before anything leaves the active repo)
live under [`legacy/`](legacy/README.md).

## Look up a word: `lex`

`scripts/lex.js` reads `lexemes.json` directly and prints to the terminal.
It writes nothing and needs only Node.js.

- `node scripts/lex.js` prints the whole card (the same text as the quick
  reference).
- `node scripts/lex.js probatio` shows one word: Latin sense, job, who may
  call it, whether the parser reads it, its step on the road, and its source.
  A phrase works too: `node scripts/lex.js ultima probatio`.
- `node scripts/lex.js road` shows the road of a pull request in order.
- `node scripts/lex.js tier` shows the four paperwork tiers (2, 3, 5, 7), and
  `node scripts/lex.js tier 3` shows one.
- `node scripts/lex.js /seal` searches words, Latin senses and jobs.
- `node scripts/lex.js -i` opens the interactive screen: the road and the
  word groups on the left, the chosen word on the right. Arrow keys or `j`
  and `k` move, `/` searches, `r` goes back to the road, `q` quits.
- `node scripts/lex.js drift <path>` compares a copy with the master and lists
  what differs: a copy of `lexemes.json` (missing, extra or changed words), a
  copy of a generated document (the lines that differ), or any other text file
  (master words it never mentions). It exits 1 when it finds drift, so other
  repositories can run it in their checks.

To type just `lex`, add an alias such as
`alias lex='node ~/lexicon/scripts/lex.js'` to your shell profile, with the
path to your clone. Tests:
`node --test scripts/lex.test.js scripts/lex-screen.test.js scripts/lex-drift.test.js scripts/legacy-branches.test.js scripts/desk.test.js scripts/desk-screen.test.js`.
In VS Code, the same checks and these lookups are tasks: see
[legacy/VSCODE.md](legacy/VSCODE.md).

## Work the repository: the desk

The desk shows the work in one place: the master's words, the open pull
requests with their `^^^` calls and where each stands, the branches, and the
legacy records. It reads only, needs only Node.js, and has two faces.

- **Terminal:** `node scripts/desk.js -i` (or `lex desk`). Tab 1 is `lex -i`
  itself; `2` pull requests, `3` branches, `4` legacy. Arrow keys move,
  PgUp/PgDn read a long record, `u` re-reads GitHub, `q` quits.
  `node scripts/desk.js` prints the same as a summary.
- **Web page, on this computer:** `node scripts/desk.js serve`, then open
  http://localhost:8787. Each load is built fresh from this clone and GitHub.
- **Web page, published:** `docs/desk/index.html` reads `docs/desk/data.json`.
  `node scripts/desk.js snapshot` says what that file would hold;
  `snapshot --write` writes it. If GitHub Pages serves `docs/`, the page is at
  `/desk/`, and its **Refresh from GitHub** button reads the pull requests live.

Add `--offline` to skip GitHub. `GITHUB_TOKEN`, if set, raises GitHub's rate
limit and is never written. Cue rules live in one file,
`docs/desk/desk-core.js`, used by both faces: a call is `^^^` and a trigger
word (probatio, renovata, sigillum, recensio, observatio) at the start of a
line, and owner-only calls count only from the owner. Branches are as git sees
them, so run `git fetch --prune` first.

## Build and check

The build uses only the Node.js standard library:

- `node scripts/build.js` prints the documents it would write (dry run).
- `node scripts/build.js --write` generates the glossary and quick reference.
- `node scripts/build.js --check` validates the master against its schema and
  checks that generated documents are current.
