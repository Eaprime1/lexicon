#!/usr/bin/env node
'use strict';

// lex: look up words in the lexicon master from a terminal.
// Reads lexemes.json directly, so what it prints can never drift from the master.
// Read-only: it writes nothing. Node.js standard library only.

const fs = require('node:fs');
const { readJson, quickReference, masterPath } = require('./build.js');

const WIDTH = 72;
const USAGE = [
  'Usage: lex                  the whole card',
  '       lex <word>           one word (several words for a phrase: lex ultima probatio)',
  '       lex road             the road of a pull request',
  '       lex tier [2|3|5|7]   the paperwork tiers, or one tier',
  '       lex /<text>          search words, Latin senses and jobs',
  '       lex -i               the interactive screen (q quits)',
  '       lex desk             the desk: lex -i plus pull requests, branches, legacy',
  '       lex drift <path>     compare a copy with the master and list what differs',
  '       lex --help           this help',
].join('\n');

function normalize(text) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findEntry(master, query) {
  const wanted = normalize(query);
  return master.entries.find((entry) => normalize(entry.word) === wanted) || null;
}

function search(master, text) {
  const wanted = normalize(text);
  if (!wanted) return [];
  return master.entries.filter((entry) =>
    [entry.word, entry.latin, entry.job].some((field) => normalize(field).includes(wanted)),
  );
}

// Near misses for an unknown word: same start, or the query inside the word.
function suggestions(master, query) {
  const wanted = normalize(query);
  if (!wanted) return [];
  const head = wanted.slice(0, 3);
  return master.entries
    .map((entry) => entry.word)
    .filter((word) => {
      const lower = word.toLowerCase();
      return lower.startsWith(head) || lower.includes(wanted) || wanted.includes(lower);
    });
}

function wrap(text, indent, width = WIDTH) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (line && indent.length + line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.map((item, index) => (index === 0 ? item : indent + item)).join('\n');
}

function field(label, value, width = WIDTH) {
  const indent = ' '.repeat(10);
  return `${`${label}:`.padEnd(10)}${wrap(value, indent, width)}`;
}

function formatEntry(master, entry, width = WIDTH) {
  const step = master.road.sequence.findIndex((word) => normalize(word) === normalize(entry.word));
  const ownerOnly =
    entry.owner_only || master.road.owner_only.some((word) => normalize(word) === normalize(entry.word));
  const lines = [
    `${entry.word}  [${entry.mark}]  ${entry.kind}`,
    '',
    field('Latin', entry.latin, width),
    field('Job', entry.job, width),
    field('Who', ownerOnly ? 'owner only' : 'any seat', width),
    field('Status', entry.status, width),
    field('Parser', entry.parser ? 'reads it' : 'does not read it (words only)', width),
  ];
  if (step >= 0) lines.push(field('Road', `step ${step + 1} of ${master.road.sequence.length}`, width));
  lines.push(field('Since', entry.since, width), field('Source', entry.source, width));
  return `${lines.join('\n')}\n`;
}

function formatRoad(master) {
  const owner = new Set(master.road.owner_only.map(normalize));
  const lines = ['THE ROAD', ''];
  master.road.sequence.forEach((word, index) => {
    const entry = findEntry(master, word);
    const who = owner.has(normalize(word)) ? 'owner' : 'seat ';
    const job = entry ? entry.job : '(no entry in the master)';
    const label = `${String(index + 1).padStart(2)}. ${word.padEnd(17)}${who}  `;
    lines.push(label + wrap(job, ' '.repeat(label.length)));
  });
  const notes = [master.road.loop, master.road.working].filter(Boolean);
  if (notes.length) lines.push('', ...notes.map((note) => wrap(note, '')));
  if (master.road.previous) lines.push('', wrap(`Earlier road: ${master.road.previous.join(' > ')}`, '  '));
  lines.push('', `master ${master.version} · custody stamp ${master.stamp}`);
  return `${lines.join('\n')}\n`;
}

function formatTiers(master, which) {
  const tiers = master.tiers || [];
  if (!tiers.length) return { out: '', err: 'The master holds no tiers yet.\n', code: 1 };
  const chosen = which === undefined ? tiers : tiers.filter((tier) => String(tier.tier) === which);
  if (!chosen.length) {
    return { out: '', err: `No tier ${which}. Tiers: ${tiers.map((tier) => tier.tier).join(', ')}.\n`, code: 1 };
  }
  const blocks = chosen.map((tier) =>
    [
      `TIER ${tier.tier}, ${tier.name}`,
      field('For', tier.for),
      field('Journey', tier.journey),
      field('Gates', tier.gates),
    ].join('\n'),
  );
  const tail = which === undefined ? ['When unsure, the lower tier wins.'] : [];
  return { out: `${[...blocks, ...tail].join('\n\n')}\n`, err: '', code: 0 };
}

function formatSearch(master, text) {
  const found = search(master, text);
  if (!found.length) return { out: '', err: `No word, Latin sense or job contains "${text}".\n`, code: 1 };
  const width = Math.max(...found.map((entry) => entry.word.length)) + 2;
  const lines = found.map((entry) => {
    const label = `${entry.word.padEnd(width)}`;
    return label + wrap(entry.job, ' '.repeat(label.length));
  });
  return { out: `${lines.join('\n')}\n`, err: '', code: 0 };
}

// Turn arguments into { out, err, code } without touching the terminal, so it can be tested.
function run(args, master) {
  if (args.length === 1 && ['--help', '-h', 'help'].includes(args[0])) return { out: `${USAGE}\n`, err: '', code: 0 };
  if (!args.length) return { out: quickReference(master), err: '', code: 0 };

  if (args[0] === 'drift') {
    if (args.length !== 2) return { out: '', err: `Usage: lex drift <path>\n`, code: 2 };
    let text;
    try {
      text = fs.readFileSync(args[1], 'utf8');
    } catch (error) {
      return { out: '', err: `Cannot read ${args[1]}: ${error.code || error.message}\n`, code: 2 };
    }
    // Loaded here because lex-drift.js and build.js are only needed for this mode.
    return require('./lex-drift.js').report(master, text, args[1]);
  }

  const query = args.join(' ');
  if (query.startsWith('/')) return formatSearch(master, query.slice(1));

  // A real word always wins over a mode name.
  const entry = findEntry(master, query);
  if (entry) return { out: formatEntry(master, entry), err: '', code: 0 };
  if (normalize(query) === 'road') return { out: formatRoad(master), err: '', code: 0 };
  if (normalize(args[0]) === 'tier' || normalize(args[0]) === 'tiers') {
    if (args.length > 2) return { out: '', err: 'Usage: lex tier [2|3|5|7]\n', code: 2 };
    return formatTiers(master, args[1]);
  }
  if (query.startsWith('-')) return { out: '', err: `Unknown option ${query}.\n${USAGE}\n`, code: 2 };

  const near = suggestions(master, query);
  const hint = near.length ? ` Did you mean: ${near.join(', ')}?` : ' Try lex /<text> to search.';
  return { out: '', err: `"${query}" is not in the master.${hint}\n`, code: 1 };
}

function main() {
  const args = process.argv.slice(2);
  const master = readJson(masterPath);
  if (args.length === 1 && ['-i', '--interactive'].includes(args[0])) {
    // Loaded here, not at the top, because lex-screen.js requires this file.
    require('./lex-screen.js').start(master).then((code) => {
      process.exitCode = code;
    });
    return;
  }
  if (args[0] === 'desk') {
    // The desk screen: lex -i as tab 1, then pull requests, branches and legacy records.
    require('./desk-screen.js').start({ offline: args.includes('--offline') }).then((code) => {
      process.exitCode = code;
    });
    return;
  }
  const result = run(args, master);
  if (result.out) process.stdout.write(result.out);
  if (result.err) process.stderr.write(result.err);
  process.exitCode = result.code;
}

module.exports = { run, findEntry, search, suggestions, formatEntry, formatRoad, formatTiers };

if (require.main === module) main();
