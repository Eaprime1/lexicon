'use strict';

// Tests for scripts/lex-drift.js (lex drift <path>). Run with: node --test scripts/lex-drift.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { drift, diffLines, kindOf, mentions } = require('./lex-drift.js');
const { run } = require('./lex.js');
const { readJson, masterPath, glossary, quickReference } = require('./build.js');

const master = readJson(masterPath);
const masterText = fs.readFileSync(masterPath, 'utf8');

function copyOfMaster(change) {
  const copy = JSON.parse(masterText);
  change(copy);
  return JSON.stringify(copy, null, 2);
}

test('each kind of copy is recognised', () => {
  assert.equal(kindOf(masterText), 'json');
  assert.equal(kindOf(quickReference(master)), 'quick-reference');
  assert.equal(kindOf(glossary(master)), 'glossary');
  assert.equal(kindOf('probatio, sigillum'), 'text');
  assert.equal(kindOf('{"not": "a master"}'), 'text');
});

test('exact copies show no drift', () => {
  assert.deepEqual(drift(master, masterText).lines, []);
  assert.deepEqual(drift(master, quickReference(master)).lines, []);
  assert.deepEqual(drift(master, glossary(master)).lines, []);
  assert.deepEqual(drift(master, glossary(master).replace(/\n/g, '\r\n')).lines, []);
});

test('a JSON copy reports missing, extra and changed words', () => {
  const text = copyOfMaster((copy) => {
    copy.entries = copy.entries.filter((entry) => entry.word !== 'sigillum');
    copy.entries.push({ ...copy.entries[0], word: 'novus' });
    copy.entries.find((entry) => entry.word === 'probatio').job = 'changed';
    copy.stamp = '202601010000';
  });
  const { lines } = drift(master, text);
  assert.ok(lines.includes('missing word: sigillum'));
  assert.ok(lines.includes('extra word (not in the master): novus'));
  assert.ok(lines.includes('changed: probatio job'));
  assert.ok(lines.includes('changed: stamp'));
});

test('a generated copy shows the master line and the copy line that differ', () => {
  const edited = quickReference(master).replace('Orient and make no changes.', 'Orient only.');
  const { lines } = drift(master, edited);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^- master line \d+: .*Orient and make no changes\.$/);
  assert.match(lines[1], /^\+ copy line \d+: .*Orient only\.$/);
});

test('diffLines finds added and removed lines', () => {
  assert.deepEqual(diffLines('a\nb\nc\n', 'a\nc\nd\n'), ['- master line 2: b', '+ copy line 3: d']);
});

test('a plain text copy lists master words it never mentions, but not sibling marks', () => {
  const words = master.entries.filter((entry) => entry.status !== 'sibling').map((entry) => entry.word);
  const text = words.filter((word) => word !== 'sigillum').join('\n');
  assert.deepEqual(drift(master, text).lines, ['not mentioned: sigillum']);
});

test('a plain text copy counts only whole words, not words inside longer ones', () => {
  const lines = drift(master, 'The primary goal is checked.').lines;
  assert.ok(lines.includes('not mentioned: prima'));
  assert.ok(lines.includes('not mentioned: check'));
  assert.equal(mentions('see ultima probatio here', 'ultima probatio'), true);
  assert.equal(mentions('ultima\n  probatio', 'ultima probatio'), true);
  assert.equal(mentions('use sync-labels.', 'sync-labels'), true);
  assert.equal(mentions('prima.', 'prima'), true);
  assert.equal(mentions('suprema', 'prima'), false);
});

test('lex drift reads a file and sets the exit code', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lex-drift-'));
  try {
    const good = path.join(dir, 'quick-reference.txt');
    fs.writeFileSync(good, quickReference(master));
    assert.equal(run(['drift', good], master).code, 0);
    assert.match(run(['drift', good], master).out, /No drift\./);

    const bad = path.join(dir, 'lexemes.json');
    fs.writeFileSync(bad, copyOfMaster((copy) => copy.entries.pop()));
    const result = run(['drift', bad], master);
    assert.equal(result.code, 1);
    assert.match(result.out, /Drift found:/);

    assert.equal(run(['drift', path.join(dir, 'missing.txt')], master).code, 2);
    assert.equal(run(['drift'], master).code, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
