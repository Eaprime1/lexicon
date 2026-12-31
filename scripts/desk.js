#!/usr/bin/env node
'use strict';

// desk: one view of the work in this repository, for the terminal and the web page.
// It gathers the master's words, the open pull requests and their ^^^ calls, the branches,
// and the legacy records. Node.js standard library only.
// Read-only by default. Only `snapshot --write` writes, and only docs/desk/data.json.
// GITHUB_TOKEN is used if set, to raise GitHub's rate limit; it is never written anywhere.
// Stamp 202612302355 (Pacific).

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const { readJson, masterPath } = require('./build.js');
const core = require('../docs/desk/desk-core.js');

const root = path.resolve(__dirname, '..');
const pageDir = path.join(root, 'docs', 'desk');
const snapshotPath = path.join(pageDir, 'data.json');
const USAGE = [
  'Usage: node scripts/desk.js                  summary in the terminal',
  '       node scripts/desk.js -i               the desk screen (lex -i plus pull requests, branches, legacy)',
  '       node scripts/desk.js serve [port]     the web page on this computer (default 8787)',
  '       node scripts/desk.js snapshot         say what docs/desk/data.json would hold (dry run)',
  '       node scripts/desk.js snapshot --write write docs/desk/data.json for the published page',
  '       add --offline to any of these to skip GitHub',
].join('\n');

// A custody stamp, YYYYMMDDHHMM in Pacific time.
function stamp(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.year}${parts.month}${parts.day}${parts.hour}${parts.minute}`;
}

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

// Branches as git on this computer sees them. Run git fetch --prune first for current remotes.
function branches() {
  try {
    const refs = git(['for-each-ref', '--format=%(refname)\t%(objectname:short)\t%(committerdate:short)\t%(subject)',
      'refs/heads', 'refs/remotes/origin']);
    const hasRemoteMain = refs.includes('refs/remotes/origin/main\t');
    const base = hasRemoteMain ? 'origin/main' : 'main';
    return refs.split('\n').filter(Boolean).map((line) => {
      const [ref, tip, date, subject] = line.split('\t');
      const remote = ref.startsWith('refs/remotes/');
      const name = ref.replace(/^refs\/(heads|remotes)\//, '');
      if (name === 'origin/HEAD') return null;
      let ahead = 0;
      let behind = 0;
      try {
        [behind, ahead] = git(['rev-list', '--left-right', '--count', `${base}...${name}`]).split(/\s+/).map(Number);
      } catch {
        // A branch with no common history; leave the counts at 0.
      }
      return { name, remote, tip, date, subject, ahead, behind, base };
    }).filter(Boolean);
  } catch {
    return [];
  }
}

// The legacy records: each legacy/<stamp>_*/pr-NN.md with its first heading.
function legacy() {
  const dir = path.join(root, 'legacy');
  const records = [];
  if (!fs.existsSync(dir)) return records;
  for (const folder of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, folder);
    if (!fs.statSync(full).isDirectory()) continue;
    for (const file of fs.readdirSync(full).sort()) {
      if (!file.endsWith('.md')) continue;
      const text = fs.readFileSync(path.join(full, file), 'utf8');
      const heading = (text.split('\n').find((line) => line.startsWith('# ')) || `# ${file}`).slice(2).trim();
      const number = /^pr-(\d+)\.md$/.exec(file);
      records.push({
        path: `legacy/${folder}/${file}`,
        title: heading,
        pr: number ? Number(number[1]) : null,
        text,
      });
    }
  }
  return records;
}

function words(master) {
  return master.entries.map((entry) => ({
    word: entry.word, kind: entry.kind, mark: entry.mark, status: entry.status,
    latin: entry.latin, job: entry.job,
    owner_only: Boolean(entry.owner_only || master.road.owner_only.includes(entry.word)),
  }));
}

// Everything the desk shows, as one plain object.
async function snapshot(options = {}) {
  const master = readJson(masterPath);
  let pulls = [];
  let pullsNote = 'Skipped GitHub (offline).';
  if (!options.offline) {
    try {
      pulls = await core.fetchPulls(options.fetch || fetch, { token: process.env.GITHUB_TOKEN });
      pullsNote = `Read from GitHub at ${stamp()}.`;
    } catch (error) {
      pullsNote = `Could not read GitHub: ${error.message}`;
    }
  }
  return {
    generated: 'Built by scripts/desk.js from lexemes.json, git and GitHub; do not hand-edit.',
    stamp: stamp(),
    master: { version: master.version, stamp: master.stamp, count: master.entries.length },
    road: master.road.sequence,
    triggers: core.TRIGGERS,
    words: words(master),
    pulls,
    pullsNote,
    branches: options.branches || branches(),
    legacy: legacy().map(({ text, ...rest }) => (options.withText ? { ...rest, text } : rest)),
  };
}

function summary(data) {
  const lines = [`lexicon desk · ${data.stamp} (Pacific) · master ${data.master.stamp}, ${data.master.count} words`, ''];
  lines.push(`OPEN PULL REQUESTS (${data.pulls.length})  ${data.pullsNote}`);
  for (const pr of data.pulls) {
    lines.push(`  #${pr.number}${pr.draft ? ' draft' : ''}  ${pr.title}`);
    lines.push(`        ${pr.state}${pr.cues.length ? ` · last call ^^^${pr.cues[pr.cues.length - 1].word}` : ''} · ${pr.branch}`);
  }
  lines.push('', `BRANCHES (${data.branches.length})`);
  for (const branch of data.branches) {
    lines.push(`  ${branch.name.padEnd(40)} ${branch.tip}  +${branch.ahead} −${branch.behind}  ${branch.date}`);
  }
  lines.push('', `LEGACY RECORDS (${data.legacy.length})`);
  for (const record of data.legacy) lines.push(`  ${record.path}  ${record.title}`);
  lines.push('', `Road: ${data.road.join(' → ')}`);
  return `${lines.join('\n')}\n`;
}

// Serve the page on this computer only (127.0.0.1). data.json is built fresh on each load,
// so the page shows this clone's branches and today's pull requests.
function serve(port, options) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/data.json') {
      const data = await snapshot({ ...options, withText: true });
      response.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' });
      response.end(JSON.stringify({ ...data, live: true }));
      return;
    }
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!/^[a-z0-9-]+\.(html|js)$/.test(name)) {
      response.writeHead(404).end('Not found');
      return;
    }
    fs.readFile(path.join(pageDir, name), (error, body) => {
      if (error) response.writeHead(404).end('Not found');
      else response.writeHead(200, { 'Content-Type': types[path.extname(name)] }).end(body);
    });
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`lexicon desk at http://localhost:${port}  (Ctrl+C stops it)`);
  });
  return server;
}

async function main() {
  const args = process.argv.slice(2);
  const offline = args.includes('--offline');
  const rest = args.filter((arg) => arg !== '--offline');
  if (rest[0] === '--help' || rest[0] === '-h') {
    console.log(USAGE);
    return;
  }
  if (rest[0] === '-i') {
    process.exitCode = await require('./desk-screen.js').start({ offline });
    return;
  }
  if (rest[0] === 'serve') {
    serve(Number(rest[1]) || 8787, { offline });
    return;
  }
  if (rest[0] === 'snapshot') {
    // The published page shows GitHub's branches, not the local branches of whoever wrote it.
    const data = await snapshot({ offline, withText: true, branches: branches().filter((branch) => branch.remote) });
    const text = `${JSON.stringify(data, null, 2)}\n`;
    if (rest.includes('--write')) {
      fs.writeFileSync(snapshotPath, text);
      console.log(`Wrote docs/desk/data.json (${text.length} bytes). ${data.pullsNote}`);
    } else {
      console.log(`Would write docs/desk/data.json (${text.length} bytes): ${data.pulls.length} pull requests, `
        + `${data.branches.length} branches, ${data.legacy.length} legacy records. ${data.pullsNote}`);
      console.log('Dry run only. Add --write to write it.');
    }
    return;
  }
  if (rest.length) {
    process.stderr.write(`${USAGE}\n`);
    process.exitCode = 2;
    return;
  }
  process.stdout.write(summary(await snapshot({ offline })));
}

module.exports = { stamp, branches, legacy, words, snapshot, summary, serve };

if (require.main === module) main();
