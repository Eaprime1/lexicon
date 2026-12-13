# Copilot instructions: Eaprime1/lexicon

<!-- Draft carbonite 202612090411 (Pacific). Diamond seed, 1/3 plank.
     Goes in the repo as .github/copilot-instructions.md, in Eric's seed commit. -->

This repository is the single master of the project's Latin workflow
vocabulary (Sense 1: the calls, actions, modifiers, nods and seal phrases
used in GitHub comments), plus its sibling Signum marks. Its keeper archetype
is **verba**: guard each word's meaning, keep every copy in step with the
master, and flag drift instead of quietly fixing it. Every other repository
(custos, radix, hodie, pixelator) holds a carbonite (a copy) and checks it
against this master.

## Rules that always hold
- **Nothing is deleted.** Retire a file by moving it, with its custody stamp
  and a one-line reason, never by removing it. The files under `seed/` are
  the origin record from custos and are never edited or removed.
- **Masters and carbonites.** `lexemes.json` is the master. Everything in
  `docs/` marked "generated" is a carbonite built from it. Never hand-edit a
  carbonite: change `lexemes.json`, then regenerate.
- **Dry run first.** Every script that writes, moves or renames prints what
  it would do by default and changes files only with `--write`.
- **Custody stamps** are `YYYYMMDDHHMM`, Pacific time, e.g. `202612090411`.
- **Planks.** 1/3 germ, 2/3 structure forming, 3/3 ready. A new or renamed
  word goes in `proposals/` and stays there until the owner rules it. Only
  the owner (Eric, GitHub `Eaprime1`) moves a word into `lexemes.json`.
- **No secrets, no location.** Never put keys, tokens, passwords, email
  addresses, home paths, or location data in any file, commit, comment or log.
- **Do not invent Latin.** Mark every word [L] classical Latin, [N] project
  coinage or project sense, or [P] proposal. If no word exists for a need,
  say so and propose one marked [P] in `proposals/`.
- **Unchecked claims stay marked.** If a fact cannot be checked from this
  repo or its `seed/` files, write "unconfirmed" next to it. Never fill a gap
  from memory.

## Mentions and calls
- Do not write `@claude`, `@gemini`, `@chatgpt`, `@perplexity` or any
  `@name` for an AI seat in issues, PRs, commits or docs. Those are real
  GitHub accounts and get notified. Write the seat name in backticks instead.
- A call is a line that starts with `^^^` and a trigger word, then any
  modifiers, then at most one name (`^^^probatio`, `^^^observatio ultima
  claude`). `^^^` means everyone; a name last assigns the work. A call is a
  mode, not a keyword: read the whole request before acting. Calls inside
  quotes, code or examples are not calls.
- Only the owner seals (`ultima probatio`) and merges (`coniunctio`). You
  never seal, never merge, and never tag a release.

## Working on a pull request
- Keep each PR to one purpose. Say in the description what you changed, why,
  and how you checked it (three short lines).
- Before you finish, run `node scripts/build.js --check`; it must exit 0.
- List anything you could not settle under a heading **Judicium** with the
  options and your recommendation, and leave that part undone.
- In PR descriptions and comments, use the Latin word for the act
  (recensio, probatio, emenda); plain English is fine in explanations.

## Repository map
- `lexemes.json` master; `schema/lexemes.schema.json` (JSON Schema 2020-12)
- `docs/` generated glossary and quick reference; `docs/signum.md` sibling
- `proposals/` unratified words, never read by any parser
- `seed/custos/` origin copies from custos, read-only
- `scripts/` build and check tools, Node standard library only
