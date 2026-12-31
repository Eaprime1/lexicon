'use strict';

// Tests for scripts/desk-screen.js (desk -i, lex desk). No terminal is needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const { render, handleKey, initialState, listFor } = require('./desk-screen.js');
const lexScreen = require('./lex-screen.js');
const { readJson, masterPath } = require('./build.js');

const master = readJson(masterPath);
const key = (name, sequence = name) => ({ name, sequence, ctrl: false });
const data = {
  pullsNote: 'test data',
  pulls: [{
    number: 14, title: 'Bump actions', draft: false, author: 'dependabot[bot]', branch: 'dependabot/x',
    updated: '2026-12-30', url: 'https://github.com/Eaprime1/lexicon/pull/14', state: 'paused (observatio)',
    ignored: 0, cues: [{ word: 'observatio', words: [], by: 'Eaprime1', at: '2026-12-31T07:40:00Z' }],
  }],
  branches: [
    { name: 'main', remote: false, tip: 'b24c823', date: '2026-12-30', subject: 'Merge', ahead: 0, behind: 0, base: 'origin/main' },
    { name: 'origin/dependabot/x', remote: true, tip: '181199b', date: '2026-12-31', subject: 'Bump', ahead: 1, behind: 4, base: 'origin/main' },
  ],
  legacy: [{ path: 'legacy/202612252305_pr-legacy/pr-08.md', title: 'PR 8', pr: 8, text: '# PR 8\n\nA record.' }],
};
const press = (state, ...keys) => keys.reduce((current, item) => handleKey(data, master, current, item, 10), state);

test('every tab draws lines exactly the terminal width', () => {
  for (const tab of [0, 1, 2, 3]) {
    for (const [cols, rows] of [[60, 10], [100, 20]]) {
      const lines = render(data, master, { ...initialState(), tab }, cols, rows);
      assert.equal(lines.length, rows);
      for (const line of lines) assert.equal([...line].length, cols);
    }
  }
});

test('tab 1 is lex -i itself, with the tab bar on top', () => {
  const lines = render(data, master, initialState(), 90, 14);
  const lex = lexScreen.render(master, lexScreen.initialState(), 90, 14);
  assert.deepEqual(lines.slice(1, -1), lex.slice(1, -1));
  assert.match(lines[0], /\[1 Words\]/);
});

test('number keys and Tab switch tabs; in a search, numbers are typed', () => {
  assert.equal(press(initialState(), key('2', '2')).tab, 1);
  assert.equal(press(initialState(), key('tab', '\t'), key('tab', '\t')).tab, 2);
  const searching = press(initialState(), key('slash', '/'), key('2', '2'));
  assert.equal(searching.tab, 0);
  assert.equal(searching.words.query, '2');
});

test('the pull request tab shows the state and the calls', () => {
  const text = render(data, master, press(initialState(), key('2', '2')), 100, 20).join('\n');
  assert.match(text, /paused \(observatio\)/);
  assert.match(text, /\^\^\^observatio/);
});

test('the branch tab links a branch to its open pull request', () => {
  const state = press(initialState(), key('3', '3'), key('down'));
  const text = render(data, master, state, 100, 20).join('\n');
  assert.match(text, /open PR: {2}#14/);
});

test('moving stays inside the list, u asks for an update, q quits', () => {
  const state = press(initialState(), key('3', '3'), key('down'), key('down'), key('down'));
  assert.equal(state.picks[2], data.branches.length - 1);
  assert.equal(press(state, key('u')).refresh, true);
  assert.equal(press(state, key('q')).quit, true);
  assert.equal(listFor({ ...data, pulls: [] }, 1).length, 0);
});
