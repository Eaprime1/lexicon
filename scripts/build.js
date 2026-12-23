'use strict';

const fs = require('node:fs');
const path = require('node:path');
const parser = require('../seed/custos/.github/scripts/cue-parser.js');

const root = path.resolve(__dirname, '..');
const masterPath = path.join(root, 'lexemes.json');
const schemaPath = path.join(root, 'schema/lexemes.schema.json');
const outputPaths = ['docs/glossary.md', 'docs/quick-reference.txt'];
const generatedHeader = '<!-- Generated from lexemes.json by scripts/build.js; do not hand-edit. -->';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function typeMatches(type, value) {
  if (type === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value);
  if (type === 'array') return Array.isArray(value);
  if (type === 'integer') return Number.isInteger(value);
  if (type === 'null') return value === null;
  return typeof value === type;
}

function validate(schema, value, location, errors) {
  if (schema.type && !typeMatches(schema.type, value)) {
    errors.push(`${location}: expected ${schema.type}`);
    return;
  }

  if (Object.hasOwn(schema, 'const') && value !== schema.const) {
    errors.push(`${location}: expected ${JSON.stringify(schema.const)}`);
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${location}: expected one of ${schema.enum.join(', ')}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(`${location}: must contain at least ${schema.minLength} characters`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(`${location}: does not match ${schema.pattern}`);
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(`${location}: must contain at least ${schema.minItems} items`);
    }
    if (schema.uniqueItems) {
      const items = value.map((item) => JSON.stringify(item));
      if (new Set(items).size !== items.length) errors.push(`${location}: items must be unique`);
    }
    if (schema.items) value.forEach((item, index) => validate(schema.items, item, `${location}[${index}]`, errors));
  }
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required || []) {
      if (!Object.hasOwn(value, key)) errors.push(`${location}.${key}: is required`);
    }
    for (const [key, property] of Object.entries(value)) {
      if (schema.properties && Object.hasOwn(schema.properties, key)) {
        validate(schema.properties[key], property, `${location}.${key}`, errors);
      } else if (schema.additionalProperties === false) {
        errors.push(`${location}.${key}: additional property is not allowed`);
      } else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        validate(schema.additionalProperties, property, `${location}.${key}`, errors);
      }
    }
  }
}

function parserReads(entry) {
  const word = entry.word.toLowerCase();
  if (entry.kind === 'name') return parser.DEFAULT_NAMES.includes(word);

  const words = word.split(/\s+/);
  const known = [...parser.ACTIONS, ...parser.MODIFIERS, ...parser.VERBS, ...(parser.TRIGGERS || [])];
  return words.every((item) => known.includes(item));
}

function validateMaster() {
  const schema = readJson(schemaPath);
  const master = readJson(masterPath);
  const errors = [];
  validate(schema, master, '$', errors);
  if (errors.length) return failed(errors);

  const words = master.entries.map((entry) => entry.word.toLowerCase());
  if (new Set(words).size !== words.length) errors.push('$.entries: words must be unique, ignoring case');
  master.entries.forEach((entry, index) => {
    if (entry.parser !== parserReads(entry)) {
      errors.push(`$.entries[${index}].parser: must match the seeded cue parser`);
    }
  });
  const known = new Set(words);
  for (const [field, list] of [['sequence', master.road.sequence], ['owner_only', master.road.owner_only]]) {
    list.forEach((word, index) => {
      if (!known.has(word.toLowerCase())) errors.push(`$.road.${field}[${index}]: "${word}" has no entry`);
    });
  }
  if (errors.length) return failed(errors);
  return master;
}

// Print the validation errors and return null, so --check exits cleanly on a bad master.
function failed(errors) {
  console.error(`Lexicon validation failed:\n${errors.map((error) => `- ${error}`).join('\n')}`);
  return null;
}

function entriesOf(master, kind) {
  return master.entries.filter((entry) => entry.kind === kind);
}

function glossary(master) {
  const sections = [
    ['Names', 'name'],
    ['Actions', 'action'],
    ['Modifiers', 'modifier'],
    ['Check-ins and nods', ['check-in', 'nod']],
    ['Verbs', 'verb'],
    ['Seal phrases', 'seal-phrase'],
    ['Signum marks', 'signum'],
  ];
  const lines = [
    generatedHeader,
    '',
    '# Lexicon glossary',
    '',
    `Version: ${master.version} · custody stamp: ${master.stamp}`,
    '',
    'This master records the vocabulary and its project job. A dictionary sense marked unconfirmed',
    'has not been verified from a cited external source.',
    '',
  ];

  for (const [title, kinds] of sections) {
    const acceptedKinds = Array.isArray(kinds) ? kinds : [kinds];
    const entries = master.entries.filter((entry) => acceptedKinds.includes(entry.kind));
    if (!entries.length) continue;
    lines.push(`## ${title}`, '');
    for (const entry of entries) {
      lines.push(
        `### ${entry.word}`,
        '',
        `- Kind: ${entry.kind}; mark: ${entry.mark}; status: ${entry.status}.`,
        `- Latin: ${entry.latin}`,
        `- Job: ${entry.job}`,
        `- Parser: ${entry.parser ? 'yes' : 'no'}; owner only: ${entry.owner_only ? 'yes' : 'no'}; scope: ${entry.scope}.`,
        `- Since: ${entry.since}; source: \`${entry.source}\`.`,
        '',
      );
    }
  }
  if (master.tiers) {
    lines.push('## Tiers', '', 'The final stages are sized to the pull request.', '');
    lines.push('| Tier | For | Journey record | Gates before sigillum |', '| --- | --- | --- | --- |');
    for (const tier of master.tiers) {
      lines.push(`| ${tier.tier}, ${tier.name} | ${tier.for} | ${tier.journey} | ${tier.gates} |`);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

function quickReference(master) {
  const lines = [
    'GENERATED FROM lexemes.json. DO NOT HAND-EDIT.',
    'LATIN WORKFLOW QUICK REFERENCE',
    `version ${master.version} · custody stamp ${master.stamp}`,
    '------------------------------------------------------------',
    '',
    'HOW TO CALL',
    `  ${master.notation.call_form}`,
    `  ${master.notation.call_sigil}probatio                     everyone`,
    `  ${master.notation.call_sigil}probatio claude              one contributor, named last`,
    `  ${master.notation.call_sigil}observatio ultima claude     modifiers sit between the word and the name`,
    `  Triggers: ${master.notation.triggers.join(' ')}. Names: ${master.notation.seats.join(' ')}`,
    '  Start of a line; not in quotes or code. One, two or four carets are not a call.',
    `  Legacy form retained by the parser: ${master.notation.legacy_sigil}`,
    '',
  ];
  const groups = [
    ['ACTIONS (the work)', 'action'],
    ['MODIFIERS (the scope or tempo)', 'modifier'],
    ['CHECK-IN CUES AND NODS', ['check-in', 'nod']],
    ['VERBS (parser cues and maintenance commands)', 'verb'],
    ['SEAL PHRASES', 'seal-phrase'],
    ['SIGNUM MARKS (records, not calls)', 'signum'],
  ];
  for (const [title, kinds] of groups) {
    const acceptedKinds = Array.isArray(kinds) ? kinds : [kinds];
    const entries = master.entries.filter((entry) => acceptedKinds.includes(entry.kind));
    lines.push(title);
    for (const entry of entries) lines.push(`  ${entry.word.padEnd(22)} ${entry.job}`);
    lines.push('');
  }
  lines.push('THE ROAD');
  lines.push(`  ${master.road.sequence.join('  >  ')}`);
  for (const note of [master.road.loop, master.road.working]) if (note) lines.push(`  ${note}`);
  if (master.road.previous) lines.push(`  Earlier road: ${master.road.previous.join(' > ')}`);
  lines.push('');
  if (master.tiers) {
    lines.push('TIERS (the paperwork grows with the PR)');
    for (const tier of master.tiers) {
      lines.push(`  ${`${tier.tier} ${tier.name}`.padEnd(22)} ${tier.for}`);
      lines.push(`  ${''.padEnd(22)} journey: ${tier.journey}`);
      lines.push(`  ${''.padEnd(22)} gates: ${tier.gates}`);
    }
    lines.push('');
  }
  lines.push('OWNER ONLY');
  for (const word of master.road.owner_only) lines.push(`  ${word}`);
  lines.push('');
  const markers = master.entries.filter((entry) => entry.status === 'marker');
  if (markers.length) {
    lines.push('OLD CARET NAMES (dated markers, not live names)');
    lines.push(`  ${markers.map((entry) => entry.word).join(' ')}`);
    lines.push(`  ${master.notation.call_sigil} itself means everyone now; name a seat last to assign the work.`);
    lines.push('');
  }
  const wordsOnly = master.entries.filter((entry) => !entry.parser && entry.status !== 'sibling');
  if (wordsOnly.length) {
    lines.push('WORDS NOT READ BY THE SEEDED PARSER');
    for (const entry of wordsOnly) lines.push(`  ${entry.word}`);
    lines.push('');
  }
  lines.push('REMEMBER');
  lines.push('  A call is a mode, not a keyword.');
  lines.push('  A contributor never seals and never merges.');
  return `${lines.join('\n').trimEnd()}\n`;
}

function outputs(master) {
  return new Map([
    [outputPaths[0], glossary(master)],
    [outputPaths[1], quickReference(master)],
  ]);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !['--write', '--check'].includes(args[0]))) {
    console.error('Usage: node scripts/build.js [--write|--check]');
    process.exitCode = 2;
    return;
  }

  const mode = args[0] || 'dry-run';
  if (mode === '--check' || mode === '--write') {
    const master = validateMaster();
    if (!master) {
      process.exitCode = 1;
      return;
    }
    const generated = outputs(master);
    if (mode === '--write') {
      for (const [relativePath, content] of generated) {
        const filePath = path.join(root, relativePath);
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, content);
        console.log(`Wrote ${relativePath}`);
      }
      return;
    }
    const differences = [];
    for (const [relativePath, content] of generated) {
      const filePath = path.join(root, relativePath);
      if (!fs.existsSync(filePath) || fs.readFileSync(filePath, 'utf8') !== content) {
        differences.push(relativePath);
      }
    }
    if (differences.length) {
      console.error(`Generated files differ: ${differences.join(', ')}. Run node scripts/build.js --write.`);
      process.exitCode = 1;
      return;
    }
    console.log(`Schema and ${generated.size} generated documents are valid and current.`);
    return;
  }

  const master = readJson(masterPath);
  for (const relativePath of outputs(master).keys()) console.log(`Would write ${relativePath}`);
  console.log('Dry run only. Run node scripts/build.js --write to update generated documents.');
}

module.exports = { readJson, validateMaster, glossary, quickReference, masterPath, generatedHeader };

if (require.main === module) main();
