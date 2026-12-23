'use strict';

// Tests for scripts/lex-screen.js (lex -i). Run with: node --test scripts/lex-screen.test.js
// The screen is tested through its plain functions; no terminal is needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const { items, render, handleKey, initialState, start } = require('./lex-screen.js');
const { readJson, masterPath } = require('./build.js');

const master = readJson(masterPath);
const key = (name, sequence = name) => ({ name, sequence, ctrl: false });

function press(state, ...keys) {
  return keys.reduce((current, item) => handleKey(master, current, item, 10), state);
}

function chosenWord(state) {
  const line = render(master, state, 90, 14).find((text) => text.startsWith('│> '));
  return line ? line.slice(3, 25).trim() : null;
}

test('the list opens on the road, in order, then the word groups', () => {
  const rows = items(master, '');
  assert.deepEqual(rows[0], { type: 'header', text: 'ROAD' });
  const road = rows.slice(1, 1 + master.road.sequence.length).map((row) => row.entry.word);
  assert.deepEqual(road, master.road.sequence);
  const headers = rows.filter((row) => row.type === 'header').map((row) => row.text);
  assert.ok(headers.includes('ACTIONS') && headers.includes('MODIFIERS'));
});

test('every line of the screen is exactly the terminal width', () => {
  for (const [cols, rows] of [[60, 10], [90, 14], [140, 40]]) {
    const lines = render(master, initialState(), cols, rows);
    assert.equal(lines.length, rows);
    for (const line of lines) assert.equal([...line].length, cols);
  }
});

test('a terminal that is too small gets a short message instead', () => {
  const lines = render(master, initialState(), 40, 8);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /at least/);
});

test('the right side shows the chosen word', () => {
  const screen = render(master, initialState(), 90, 14).join('\n');
  assert.match(screen, new RegExp(`│ ${master.road.sequence[0]} {2}\\[`));
  assert.match(screen, /Job: /);
});

test('arrow keys and j k move the choice, and it stops at the ends', () => {
  let state = initialState();
  assert.equal(chosenWord(state), master.road.sequence[0]);
  state = press(state, key('down'), key('j'));
  assert.equal(chosenWord(state), master.road.sequence[2]);
  state = press(state, key('up'), key('k'), key('k'), key('up'));
  assert.equal(state.pick, 0);
  state = press(state, key('end'));
  assert.equal(chosenWord(state), master.entries[master.entries.length - 1].word);
  state = press(state, key('down'));
  assert.equal(chosenWord(state), master.entries[master.entries.length - 1].word);
});

test('/ starts a search; typing filters; Enter keeps it; Esc clears it', () => {
  let state = press(initialState(), key('slash', '/'));
  assert.equal(state.mode, 'search');
  state = press(state, ...'sigillum'.split('').map((letter) => key(letter)));
  assert.equal(state.query, 'sigillum');
  assert.match(render(master, state, 90, 14).join('\n'), /│[> ] sigillum /);
  assert.match(render(master, state, 90, 14)[2], /MATCHES/);
  state = press(state, key('return', '\r'));
  assert.equal(state.mode, 'browse');
  assert.equal(state.query, 'sigillum');
  state = press(state, key('slash', '/'), key('escape', '\x1b'));
  assert.equal(state.query, '');
  assert.equal(state.mode, 'browse');
});

test('backspace edits the search, and a search with no match says so', () => {
  let state = press(initialState(), key('slash', '/'), key('z'), key('z'), key('z'));
  assert.match(render(master, state, 90, 14).join('\n'), /no word matches/);
  state = press(state, key('backspace', '\x7f'), key('backspace', '\x7f'), key('backspace', '\x7f'));
  assert.equal(state.query, '');
});

test('q typed in a search is text; q or Ctrl-C while browsing quits', () => {
  const searching = press(initialState(), key('slash', '/'), key('q'));
  assert.equal(searching.quit, false);
  assert.equal(searching.query, 'q');
  assert.equal(press(initialState(), key('q')).quit, true);
  assert.equal(handleKey(master, initialState(), { name: 'c', sequence: '\x03', ctrl: true }).quit, true);
});

test('r goes back to the road and clears a search', () => {
  const state = press(initialState(), key('slash', '/'), key('s'), key('return', '\r'), key('down'), key('r'));
  assert.deepEqual({ query: state.query, pick: state.pick }, { query: '', pick: 0 });
});

test('the list scrolls to keep the choice in view', () => {
  const state = press(initialState(), key('end'));
  const screen = render(master, state, 90, 12);
  assert.ok(screen.some((line) => line.startsWith('│> ')), 'the chosen word is on screen');
});

// A stand-in terminal: input that takes keys, output that records what is written.
function fakeTerminal() {
  const { EventEmitter } = require('node:events');
  const input = new EventEmitter();
  Object.assign(input, { isTTY: true, raw: false, setRawMode(on) { this.raw = on; }, resume() {}, pause() {} });
  const output = new EventEmitter();
  Object.assign(output, { isTTY: true, columns: 90, rows: 20, text: '', write(chunk) { this.text += chunk; } });
  return { input, output };
}
const RESTORE = '\x1b[?25h\x1b[?1049l';

test('quitting gives the terminal back and removes its handlers', async () => {
  const { input, output } = fakeTerminal();
  const before = process.listenerCount('SIGTERM');
  const done = start(master, input, output, { exit: () => {} });
  assert.equal(input.raw, true);
  assert.equal(process.listenerCount('SIGTERM'), before + 1);
  input.emit('keypress', 'q', key('q'));
  assert.equal(await done, 0);
  assert.equal(input.raw, false);
  assert.ok(output.text.endsWith(RESTORE));
  assert.equal(process.listenerCount('SIGTERM'), before);
});

test('a kill signal gives the terminal back before exiting', () => {
  const { input, output } = fakeTerminal();
  const codes = [];
  start(master, input, output, { exit: (code) => codes.push(code) });
  const handler = process.listeners('SIGTERM').at(-1);
  handler();
  assert.deepEqual(codes, [143]);
  assert.equal(input.raw, false);
  assert.ok(output.text.endsWith(RESTORE));
});

test('an error while drawing gives the terminal back and exits 1', async () => {
  const { input, output } = fakeTerminal();
  const done = start(master, input, output, { exit: () => {} });
  output.rows = undefined;
  output.columns = { toString() { throw new Error('broken size'); } };
  const write = process.stderr.write;
  process.stderr.write = () => true;
  try {
    input.emit('keypress', 'j', key('j'));
  } finally {
    process.stderr.write = write;
  }
  assert.equal(await done, 1);
  assert.equal(input.raw, false);
  assert.ok(output.text.endsWith(RESTORE));
});
