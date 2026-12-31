'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { classify } = require('./legacy-branches');

test('a branch with no commits ahead is on the base', () => {
  assert.equal(classify({ ahead: 0, treeOnBase: false }).onBase, true);
});

test('a squash-merged branch is on the base when its tree matches', () => {
  const result = classify({ ahead: 3, treeOnBase: true });
  assert.equal(result.onBase, true);
  assert.match(result.how, /squash/);
});

test('a branch with unique content is not on the base', () => {
  const result = classify({ ahead: 2, treeOnBase: false });
  assert.equal(result.onBase, false);
  assert.match(result.how, /Review before deleting/);
});
