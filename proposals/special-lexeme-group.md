# Special lexeme group (handoff from the maw)

**Status:** proposal, 1/3 plank (germ). No change to `lexemes.json`, the schema, or any parser.
**Custody stamp:** 202612132000 (Pacific, from Eric's dispatch of 2026-12-13; stamp unconfirmed to the minute).
**Source:** Eric's 2026-12-13 dispatch, point 2: "a special group of lexeme" for the Latin lexeme system,
handed to this repository to review and set up. Drafted from the maw side; Lexicon decides the shape.
Every word below is marked per the repo rules: [L] classical Latin, [N] project coinage or sense, [P] proposal.
Where a claim could not be checked from this repo, it says "unconfirmed".

## The idea

Add a **special group** of lexemes to the master: words that name states and places rather than calls.
Today `lexemes.json` holds calls, actions, modifiers, nods, seal phrases and Signum marks. The group would
hold the vocabulary the maw and its sibling repositories already lean on, so those words are guarded in one
place instead of drifting across copies.

## Candidate material (unconfirmed unless a source is named)

The dispatch brief grouped existing Latin terms into three layers. Only the first is already in the master.

| Layer | Terms named in the brief | In `lexemes.json` today |
| --- | --- | --- |
| Workflow and governance | prima recensio, inspectio, observatio, coniunctio, ratihabitio, annuit, ultima probatio | Yes (live entries) |
| Entry and threshold | adsum, limen, introitus | No. Brief calls them proposed entry lexemes replacing "log in" wording. [P] |
| Sanctuary and stasis | Ante Primum Gradum, Umbra Singularis, Status Naught / Recessus Zero, Intervallum Halitus, Campus Sparstone | No. Brief says these name five internal cradles in RFC-0002. Latin quality unconfirmed. [N] |

A fourth, smaller set came from the maw process list: names of processes (sparklization, pixelization, and
the thesis seeds fractalization, nullification, rubegoldbergization, discombobulation). These are English
coinages with no Latin form yet. [N], Latin unconfirmed.

## Judicium

1. **Which layer does the special group extend?** Options: (a) threshold only; (b) sanctuary only;
   (c) all three as separate groups; (d) one group with a `layer` field.
   **Recommendation:** (d), but start with threshold and sanctuary only, since workflow is already live.
2. **Schema.** `kind` today has eight values and no group field. A group needs either a new `kind` value
   or an optional `group` property in `schema/lexemes.schema.json`.
   **Recommendation:** an optional `group` property, so existing entries and parsers are untouched.
3. **Parser safety.** The seeded cue parser reads bare words. New words must not become calls by accident.
   **Recommendation:** mark group entries `parser: false` and keep them out of any caret-call list until ruled.
4. **Latin check.** Each [P] or [N] term needs an owner ruling on its Latin form before it moves to
   `lexemes.json`. Do not fill gaps from memory.
5. **Healing words.** A separate single-purpose repository for words in recovery is planned, with its own
   title (not decided). This repository should hold only the lexeme records and a status flag pointing at it;
   the content of that sanctuary stays there. Keep the sensitive anchor wording out of public titles and filenames here.

## Not in this proposal

No entries are added, no files are retired, nothing is sealed. The owner rules which words move into
`lexemes.json`.
