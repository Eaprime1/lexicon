'use strict';

// Tests for docs/desk/desk-core.js and scripts/desk.js. Run with: node --test scripts/desk.test.js
// No network: GitHub is a stand-in fetch.

const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../docs/desk/desk-core.js');
const desk = require('./desk.js');

test('a call is ^^^ and a trigger word at the start of a line, then modifiers and a name', () => {
  assert.deepEqual(core.parseCues('^^^probatio'), [{ word: 'probatio', words: [] }]);
  assert.deepEqual(core.parseCues('Looks good.\n^^^observatio prima claude'), [
    { word: 'observatio', words: ['prima', 'claude'] },
  ]);
});

test('not calls: a space after ^^^, a single ^, non-trigger words, quotes, code, mid-line', () => {
  const text = [
    '^^^ probatio',
    '^probatio',
    '^^^prima',
    '> ^^^sigillum',
    '```',
    '^^^sigillum',
    '```',
    'please ^^^sigillum later',
    '`^^^probatio`',
  ].join('\n');
  assert.deepEqual(core.parseCues(text), []);
});

test('owner-only calls count only from the owner', () => {
  const cues = [
    { word: 'sigillum', words: [], by: 'someone', at: '1' },
    { word: 'probatio', words: [], by: 'Eaprime1', at: '2' },
  ];
  const result = core.cueState(cues);
  assert.equal(result.state, 'probatio called');
  assert.equal(result.ignored, 1);
});

test('the state follows the road: sealed beats everything, observatio pauses', () => {
  const by = 'Eaprime1';
  assert.equal(core.cueState([]).state, 'no call yet');
  assert.equal(core.cueState([{ word: 'recensio', by }]).state, 'in recensio');
  assert.equal(core.cueState([{ word: 'probatio', by }, { word: 'observatio', by }]).state, 'paused (observatio)');
  assert.equal(core.cueState([{ word: 'observatio', by }, { word: 'sigillum', by }]).state, 'sealed');
});

test('fetchPulls reads the PR, its comments and reviews, in time order, sending a token only if given', async () => {
  const seen = [];
  const answers = {
    'pulls?state=open&per_page=50': [{
      number: 7, title: 'A change', draft: true, user: { login: 'Eaprime1' }, head: { ref: 'feature/x' },
      body: 'Intent.', created_at: '2026-12-30T01:00:00Z', updated_at: '2026-12-30T03:00:00Z',
      html_url: 'https://github.com/Eaprime1/lexicon/pull/7',
    }],
    'issues/7/comments?per_page=100': [
      { body: '^^^sigillum', user: { login: 'Eaprime1' }, created_at: '2026-12-30T05:00:00Z' },
    ],
    'pulls/7/reviews?per_page=100': [
      { body: '^^^observatio', user: { login: 'Eaprime1' }, submitted_at: '2026-12-30T02:00:00Z' },
    ],
  };
  const fakeFetch = async (url, options) => {
    seen.push(options.headers.Authorization);
    const key = url.replace('https://api.github.com/repos/Eaprime1/lexicon/', '');
    return { ok: key in answers, status: 404, json: async () => answers[key] };
  };
  const [pr] = await core.fetchPulls(fakeFetch);
  assert.deepEqual(pr.cues.map((cue) => cue.word), ['observatio', 'sigillum']);
  assert.equal(pr.state, 'sealed');
  assert.equal(pr.branch, 'feature/x');
  assert.ok(seen.every((value) => value === undefined));
  await core.fetchPulls(fakeFetch, { token: 't' });
  assert.ok(seen.slice(3).every((value) => value === 'Bearer t'));
});

test('a GitHub error is reported, not thrown, by the snapshot', async () => {
  const data = await desk.snapshot({ fetch: async () => ({ ok: false, status: 403 }), branches: [] });
  assert.deepEqual(data.pulls, []);
  assert.match(data.pullsNote, /403/);
});

test('the offline snapshot holds the master words, the road and every legacy record', async () => {
  const data = await desk.snapshot({ offline: true, branches: [] });
  assert.equal(data.words.length, data.master.count);
  assert.ok(data.road.includes('sigillum'));
  assert.ok(data.legacy.some((record) => record.pr === 13));
  assert.ok(data.legacy.every((record) => !('text' in record)));
  const withText = await desk.snapshot({ offline: true, branches: [], withText: true });
  assert.ok(withText.legacy.every((record) => typeof record.text === 'string'));
  assert.match(desk.summary(data), /LEGACY RECORDS \(\d+\)/);
});

test('stamps are YYYYMMDDHHMM in Pacific time', () => {
  assert.equal(desk.stamp(new Date('2026-12-31T07:55:00Z')), '202612302355');
});
