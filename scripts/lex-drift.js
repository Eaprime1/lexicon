'use strict';

// lex drift <path>: compare a carbonite copy with the master and list what differs.
// Read-only. It understands three kinds of copy:
//   1. a copy of lexemes.json         -> words missing, extra, or with changed fields
//   2. a copy of a generated document -> the lines that differ from a fresh build
//      (docs/quick-reference.txt or docs/glossary.md, known by their first line)
//   3. any other text file            -> master words the file never mentions as whole words
// Exit code: 0 no drift, 1 drift found, 2 the copy could not be read.

const { glossary, quickReference, generatedHeader } = require('./build.js');

const QUICK_HEADER = 'GENERATED FROM lexemes.json. DO NOT HAND-EDIT.';
const MAX_LINES = 40;

function normalize(text) {
  return String(text).trim().toLowerCase().replace(/\s+/g, ' ');
}

function kindOf(text) {
  const first = text.split('\n', 1)[0].trim();
  if (first === QUICK_HEADER) return 'quick-reference';
  if (first === generatedHeader) return 'glossary';
  try {
    const data = JSON.parse(text);
    if (data && Array.isArray(data.entries)) return 'json';
  } catch {
    // Not JSON: fall through to a plain text copy.
  }
  return 'text';
}

function compareJson(master, copy) {
  const lines = [];
  const byWord = (entries) => new Map(entries.map((entry) => [normalize(entry.word), entry]));
  const mine = byWord(master.entries);
  const theirs = byWord(copy.entries);
  for (const [key, entry] of mine) {
    if (!theirs.has(key)) lines.push(`missing word: ${entry.word}`);
  }
  for (const [key, entry] of theirs) {
    if (!mine.has(key)) lines.push(`extra word (not in the master): ${entry.word}`);
  }
  for (const [key, entry] of mine) {
    const other = theirs.get(key);
    if (!other) continue;
    const fields = new Set([...Object.keys(entry), ...Object.keys(other)]);
    for (const field of fields) {
      if (JSON.stringify(entry[field]) !== JSON.stringify(other[field])) {
        lines.push(`changed: ${entry.word} ${field}`);
        lines.push(`  master: ${JSON.stringify(entry[field])}`);
        lines.push(`  copy:   ${JSON.stringify(other[field])}`);
      }
    }
  }
  for (const part of ['version', 'stamp', 'road', 'notation']) {
    if (JSON.stringify(master[part]) !== JSON.stringify(copy[part])) {
      lines.push(`changed: ${part}`);
      if (typeof master[part] !== 'object') {
        lines.push(`  master: ${JSON.stringify(master[part])}`);
        lines.push(`  copy:   ${JSON.stringify(copy[part])}`);
      }
    }
  }
  return lines;
}

// Lines that differ between two texts, as "- master" and "+ copy" lines, by longest common subsequence.
function diffLines(expected, actual) {
  const a = expected.replace(/\n$/, '').split('\n');
  const b = actual.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const lines = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (i < a.length && (j >= b.length || table[i + 1][j] >= table[i][j + 1])) {
      lines.push(`- master line ${i + 1}: ${a[i]}`);
      i += 1;
    } else {
      lines.push(`+ copy line ${j + 1}: ${b[j]}`);
      j += 1;
    }
  }
  return lines;
}

// True when the word (or phrase) stands on its own in the text, not inside a longer word:
// "prima" is not found in "primary", nor "check" in "checked".
function mentions(haystack, word) {
  const parts = normalize(word).split(' ').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(^|[^a-z0-9])${parts.join('\\s+')}($|[^a-z0-9])`).test(haystack);
}

function compareText(master, text) {
  const haystack = normalize(text);
  return master.entries
    .filter((entry) => entry.status !== 'sibling' && !mentions(haystack, entry.word))
    .map((entry) => `not mentioned: ${entry.word}`);
}

// Compare the text of a copy with the master. Returns { kind, lines }; no lines means no drift.
function drift(master, text) {
  const kind = kindOf(text);
  if (kind === 'json') return { kind, lines: compareJson(master, JSON.parse(text)) };
  if (kind === 'quick-reference') return { kind, lines: diffLines(quickReference(master), text) };
  if (kind === 'glossary') return { kind, lines: diffLines(glossary(master), text) };
  return { kind, lines: compareText(master, text) };
}

const KIND_NAMES = {
  json: 'a copy of lexemes.json',
  'quick-reference': 'a copy of the generated quick reference',
  glossary: 'a copy of the generated glossary',
  text: 'a plain text copy (checked for master words it never mentions as whole words)',
};

function report(master, text, label) {
  const { kind, lines } = drift(master, text);
  const head = `${label}: ${KIND_NAMES[kind]}, master ${master.version} · custody stamp ${master.stamp}`;
  if (!lines.length) return { out: `${head}\nNo drift.\n`, err: '', code: 0 };
  const shown = lines.slice(0, MAX_LINES);
  if (lines.length > MAX_LINES) shown.push(`... and ${lines.length - MAX_LINES} more lines`);
  return { out: `${head}\nDrift found:\n${shown.map((line) => `  ${line}`).join('\n')}\n`, err: '', code: 1 };
}

module.exports = { drift, report, diffLines, kindOf, mentions };
