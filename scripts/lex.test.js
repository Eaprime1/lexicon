'use strict';

// Tests for scripts/lex.js. Run with: node --test scripts/lex.test.js
// Uses a small fixture so the tests do not change when the master's words change,
// plus one smoke test against the real lexemes.json.

const test = require('node:test');
const assert = require('node:assert/strict');
const { run, findEntry, search, suggestions } = require('./lex.js');
const { readJson, masterPath } = require('./build.js');

function entry(word, kind, job, extra = {}) {
  return {
    word,
    kind,
    latin: `${word} sense`,
    job,
    mark: 'N',
    status: 'live',
    parser: true,
    owner_only: false,
    scope: 'global',
    since: '2026-12-19',
    source: 'fixture',
    ...extra,
  };
}

const fixture = {
  version: 'test',
  stamp: '202612190000',
  entries: [
    entry('recensio', 'action', 'Review the work.'),
    entry('probatio', 'action', 'The check before the seal.'),
    entry('ultima probatio', 'seal-phrase', 'The final seal.', { owner_only: true }),
    entry('sigillum', 'action', 'The seal word.', { parser: false, status: 'words-only' }),
    entry('Quill', 'signum', 'A record mark.', { status: 'sibling', parser: false }),
  ],
  road: {
    sequence: ['recensio', 'probatio', 'ultima probatio'],
    owner_only: ['probatio', 'ultima probatio'],
    loop: 'Flags go back.',
    previous: ['old', 'road'],
  },
  tiers: [
    { tier: 2, name: 'Deuce', for: 'a typo', journey: 'one checkbox', gates: 'none' },
    { tier: 3, name: 'Triad', for: 'an ordinary change', journey: 'three lines', gates: 'probatio clear' },
  ],
  notation: {
    call_sigil: '^^^',
    call_form: '^^^<trigger> [modifiers] [name]',
    triggers: ['probatio', 'sigillum'],
    seats: ['claude'],
    legacy_sigil: 'legacy',
    generated_docs: [],
  },
};

test('finds a word ignoring case and extra spaces', () => {
  assert.equal(findEntry(fixture, 'PROBATIO').word, 'probatio');
  assert.equal(findEntry(fixture, '  ultima   probatio ').word, 'ultima probatio');
  assert.equal(findEntry(fixture, 'quill').word, 'Quill');
  assert.equal(findEntry(fixture, 'missing'), null);
});

test('one word shows its fields, who may call it, and its road step', () => {
  const result = run(['probatio'], fixture);
  assert.equal(result.code, 0);
  assert.match(result.out, /^probatio {2}\[N\] {2}action/);
  assert.match(result.out, /Who: {6}owner only/);
  assert.match(result.out, /Road: {5}step 2 of 3/);
  assert.match(result.out, /Parser: {3}reads it/);
});

test('a phrase can be given as several arguments', () => {
  const result = run(['ultima', 'probatio'], fixture);
  assert.equal(result.code, 0);
  assert.match(result.out, /^ultima probatio/);
});

test('a word outside the road shows no road line and its words-only status', () => {
  const result = run(['sigillum'], fixture);
  assert.doesNotMatch(result.out, /Road:/);
  assert.match(result.out, /Who: {6}any seat/);
  assert.match(result.out, /does not read it/);
});

test('road lists every step in order and marks the owner steps', () => {
  const { out, code } = run(['road'], fixture);
  assert.equal(code, 0);
  const steps = out.split('\n').filter((line) => /^\s*\d+\./.test(line));
  assert.deepEqual(
    steps.map((line) => line.trim().split(/\s{2,}/)[0]),
    ['1. recensio', '2. probatio', '3. ultima probatio'],
  );
  assert.match(steps[0], /seat/);
  assert.match(steps[1], /owner/);
});

test('road shows its notes and the earlier road', () => {
  const { out } = run(['road'], fixture);
  assert.match(out, /Flags go back\./);
  assert.match(out, /Earlier road: old > road/);
});

test('tier lists every tier, or one, and refuses an unknown tier', () => {
  const all = run(['tier'], fixture);
  assert.equal(all.code, 0);
  assert.match(all.out, /TIER 2, Deuce[\s\S]*TIER 3, Triad/);
  assert.match(all.out, /lower tier wins/);
  const one = run(['tier', '3'], fixture);
  assert.match(one.out, /^TIER 3, Triad/);
  assert.doesNotMatch(one.out, /Deuce/);
  assert.match(one.out, /Gates: {4}probatio clear/);
  assert.equal(run(['tier', '4'], fixture).code, 1);
  assert.equal(run(['tier', '2', '3'], fixture).code, 2);
  assert.equal(run(['tier'], { ...fixture, tiers: undefined }).code, 1);
});

test('search matches word, Latin sense or job', () => {
  assert.deepEqual(search(fixture, 'seal').map((item) => item.word), ['probatio', 'ultima probatio', 'sigillum']);
  assert.deepEqual(search(fixture, 'record').map((item) => item.word), ['Quill']);
  const result = run(['/nothing-here'], fixture);
  assert.equal(result.code, 1);
  assert.match(result.err, /No word/);
});

test('an unknown word fails and suggests near misses', () => {
  const result = run(['sigil'], fixture);
  assert.equal(result.code, 1);
  assert.match(result.err, /not in the master/);
  assert.deepEqual(suggestions(fixture, 'sigil'), ['sigillum']);
});

test('no arguments prints the whole card; help and bad options behave', () => {
  assert.match(run([], fixture).out, /LATIN WORKFLOW QUICK REFERENCE/);
  assert.match(run(['--help'], fixture).out, /^Usage: lex/);
  assert.equal(run(['--nope'], fixture).code, 2);
});

test('every word in the real master can be looked up', () => {
  const master = readJson(masterPath);
  for (const item of master.entries) {
    const result = run(item.word.split(' '), master);
    assert.equal(result.code, 0, item.word);
    assert.ok(result.out.startsWith(item.word), item.word);
  }
  assert.equal(run(['road'], master).code, 0);
  assert.deepEqual(master.tiers.map((tier) => tier.tier), [2, 3, 5, 7]);
  assert.equal(run(['tier'], master).code, 0);
});

test('peractum is in the real master as a ^^^ trigger (ruling 202701012004)', () => {
  const master = readJson(masterPath);
  const found = findEntry(master, 'peractum');
  assert.ok(found, 'peractum has an entry');
  assert.equal(found.kind, 'action');
  assert.ok(master.notation.triggers.includes('peractum'), 'peractum is a trigger');
  assert.equal(found.parser, false, 'the seeded custos parser does not read it yet');
});
