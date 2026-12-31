# Changelog

## Unreleased

- Add the desk: one read-only view of the work in this repository, in the
  terminal (`node scripts/desk.js -i`, or `lex desk`, with `lex -i` as its
  first tab) and as a web page (`docs/desk/`, served locally with
  `node scripts/desk.js serve` or published from `docs/desk/data.json`). It
  shows the words, open pull requests with their `^^^` calls and state,
  branches, and legacy records. `lex -i`'s terminal loop is now a shared
  `runTerminal` (202612302355).
- Run the check workflow on Node 24 (current LTS); Node 20 reached end of life in
  April 2026 (202612302355).
- Add a VS Code kit for the legacy record: read-only tasks, four Copilot Chat
  prompt files, and `scripts/legacy-branches.js`, which tells whether each
  branch's content is on main, squash merges included (202612301836).
- Add `legacy/`, with the first record: every pull request (#1 to #11) and every
  branch reviewed before the old branches are deleted (202612252305).
- Bring the master up to the owner's Dec 2026 rulings (version 1.1.0-candidate): the road
  is probatio > sigillum > coniunctio with the emenda loop, probatio is the check and no
  longer seals, sigillum is the seal, and the earlier road is kept as `road.previous`.
  Add the four paperwork tiers (2, 3, 5, 7) to the master, the schema, the generated
  docs, and `lex tier` (lex mission, PR 4).
- Add `lex drift <path>`: compare a carbonite copy with the master and list what
  differs, exiting 1 on drift (lex mission, PR 3).
- Add `lex -i`, the interactive screen: word list and chosen word side by side, with
  search (lex mission, PR 2).
- Add `lex`, a read-only terminal lookup for the master: the whole card, one word,
  the road, and search (lex mission, PR 1). `scripts/build.js` now exports its helpers.
- Add the seed-derived lexeme master, schema, generated glossary and quick
  reference.
- Preserve the Signum source as a sibling document and record unresolved
  vocabulary choices under `proposals/`.
- Add a standard-library build/check script and pull-request check workflow.
- Move the call form to `^^^<trigger> [modifiers] [name]` (custos #557) and add `sigillum` as the seal word.
- Refresh the seeded cue parser to custos `main` after #557, and read its `^^^` triggers in the build (`sigillum` and `observatio` now show as read).
- Add `ultima recensio` (the final review pass on the road) as an entry, from the seed's v2 workflow.
- Keep the old caret names `omnes`, `cuncti`, `unexusi` and `custos` as dated markers of the old
  form, not live names (owner's ruling, Dec 12 2026).
