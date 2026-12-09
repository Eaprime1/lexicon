# Lexicon

The master of the Latin workflow vocabulary: calls, actions, modifiers, nods,
and seal phrases, alongside its sibling Signum marks.

[`lexemes.json`](lexemes.json) is the single source of truth. Files in `docs/`
marked as generated are carbonites: checked copies built from that master.
The origin records from custos live under `seed/custos/` and are read-only.

## Build and check

The build uses only the Node.js standard library:

- `node scripts/build.js` prints the documents it would write (dry run).
- `node scripts/build.js --write` generates the glossary and quick reference.
- `node scripts/build.js --check` validates the master against its schema and
  checks that generated documents are current.
