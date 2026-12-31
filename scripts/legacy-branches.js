#!/usr/bin/env node
// legacy-branches: for each remote branch, say whether its content is on main
// or in main's history (a squash merge whose files main later changed counts:
// nothing is lost, because main's history still holds them).
// Read-only: runs git, prints a Markdown table, writes nothing.
// Usage: node scripts/legacy-branches.js [base]   (base defaults to origin/main)
// Run `git fetch origin --prune` first so the remote branches are current.
'use strict';

const { execFileSync } = require('node:child_process');

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// Decide what a branch holds that the base does not.
// ahead: commits on the branch not on the base; treeOnBase: the branch tip's
// tree matches some commit on the base (the squash-merge case).
function classify({ ahead, treeOnBase }) {
  if (ahead === 0) return { onBase: true, how: 'Ancestor of the base' };
  if (treeOnBase) {
    return { onBase: true, how: `${ahead} commit(s) not on the base by hash; tip tree matches a commit in the base's history (squash merge)` };
  }
  return { onBase: false, how: `${ahead} commit(s) not on the base; content differs. Review before deleting` };
}

function main() {
  const base = process.argv[2] || 'origin/main';
  const baseTrees = new Set(git(['log', '--format=%T', base]).split('\n'));
  const branches = git(['for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin'])
    .split('\n')
    .filter((name) => name && name !== base && name !== 'origin/HEAD' && name !== 'origin');
  const rows = branches.map((name) => {
    const ahead = Number(git(['rev-list', '--count', `${base}..${name}`]));
    const tree = git(['rev-parse', `${name}^{tree}`]);
    const result = classify({ ahead, treeOnBase: baseTrees.has(tree) });
    const tip = git(['rev-parse', '--short', name]);
    return `| \`${name.replace(/^origin\//, '')}\` | ${tip} | ${ahead} | ${result.onBase ? 'Yes' : '**No**'} | ${result.how} |`;
  });
  console.log(`Branches compared with ${base} at ${git(['rev-parse', '--short', base])}`);
  console.log('');
  console.log('| Branch | Tip | Commits not on base | Content on base or in its history | How |');
  console.log('| --- | --- | --- | --- | --- |');
  for (const row of rows) console.log(row);
}

module.exports = { classify };
if (require.main === module) main();
