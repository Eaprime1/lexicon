'use strict';

// desk -i: the lex screen with three more tabs: pull requests and their ^^^ calls,
// branches, and legacy records. Tab 1 is lex -i itself (same drawing, same keys).
// Read-only, Node.js standard library only. render and handleKey are plain functions
// so they can be tested without a terminal. Stamp 202612302355 (Pacific).

const lexScreen = require('./lex-screen.js');
const { fit } = lexScreen;

const TABS = ['Words', 'Pull requests', 'Branches', 'Legacy'];
const LIST_WIDTH = 24;

function initialState() {
  return { tab: 0, words: lexScreen.initialState(), picks: [0, 0, 0, 0], offsets: [0, 0, 0, 0], detail: 0, quit: false };
}

function wrap(text, width) {
  const out = [];
  for (const paragraph of String(text).split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && line.length + 1 + word.length > width) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

// The rows of the list for tabs 2 to 4: { label, detail(width) }.
function listFor(data, tab) {
  if (tab === 1) {
    if (!data.pulls.length) return [];
    return data.pulls.map((pr) => ({
      label: `#${pr.number}${pr.draft ? ' draft' : ''} ${pr.state}`,
      detail: (width) => [
        ...wrap(`#${pr.number} ${pr.title}`, width),
        '',
        `state:    ${pr.state}${pr.draft ? ' (draft)' : ''}`,
        `branch:   ${pr.branch}`,
        `author:   ${pr.author}`,
        `updated:  ${pr.updated}`,
        ...(pr.ignored ? [`note:     ${pr.ignored} owner-only call(s) by others not counted`] : []),
        '',
        `CALLS (${pr.cues.length})`,
        ...(pr.cues.length
          ? pr.cues.map((cue) => `  ^^^${[cue.word, ...cue.words].join(' ')}  · ${cue.by} ${cue.at.slice(0, 16)}`)
          : ['  no ^^^ call yet']),
        '',
        ...wrap(pr.url, width),
      ],
    }));
  }
  if (tab === 2) {
    return data.branches.map((branch) => {
      const pr = data.pulls.find((item) => branch.name.replace(/^origin\//, '') === item.branch);
      return {
        label: branch.name,
        detail: (width) => [
          ...wrap(branch.name, width),
          '',
          `tip:      ${branch.tip}  ${branch.date}`,
          `where:    ${branch.remote ? 'on GitHub (remote)' : 'this computer (local)'}`,
          `vs ${branch.base}: +${branch.ahead} ahead, −${branch.behind} behind`,
          `open PR:  ${pr ? `#${pr.number} (${pr.state})` : 'none'}`,
          '',
          ...wrap(branch.subject, width),
          '',
          'Deleting a branch is the owner\'s, after the seal.',
        ],
      };
    });
  }
  return data.legacy.map((record) => ({
    label: record.path.split('/').pop().replace(/\.md$/, ''),
    detail: (width) => [record.path, '', ...wrap(record.text || record.title, width)],
  }));
}

function render(data, master, state, cols, rows) {
  const tabBar = ` ${TABS.map((name, index) => (index === state.tab ? `[${index + 1} ${name}]` : `${index + 1} ${name}`)).join(' ')} `;
  const rule = (text) => (text + '─'.repeat(cols)).slice(0, cols - 2);
  if (state.tab === 0) {
    const lines = lexScreen.render(master, state.words, cols, rows);
    if (lines.length < 2) return lines;
    lines[0] = `┌${rule(tabBar)}┐`;
    const help = state.words.mode === 'search' ? ' type to search · Enter keep · Esc clear ' : ' ↑↓ move · / search · 1-4 tabs · q quit ';
    lines[lines.length - 1] = `└${rule(help)}┘`;
    return lines;
  }
  if (cols < 60 || rows < 10) return [fit('desk: make the terminal at least 60x10. q quits.', cols)];
  const list = listFor(data, state.tab);
  const body = rows - 2;
  const right = cols - LIST_WIDTH - 4;
  const pick = Math.min(state.picks[state.tab], Math.max(0, list.length - 1));
  const offset = state.offsets[state.tab];
  const left = list.slice(offset, offset + body).map((row, index) => `${index + offset === pick ? '>' : ' '} ${row.label}`);
  let detail;
  if (!list.length) {
    detail = state.tab === 1 ? ['No open pull requests.', '', data.pullsNote || ''] : ['Nothing here.'];
  } else {
    detail = list[pick].detail(right - 1).slice(state.detail);
  }
  const lines = [`┌${rule(tabBar)}┐`];
  for (let index = 0; index < body; index += 1) {
    lines.push(`│${fit(left[index] || '', LIST_WIDTH)}│ ${fit(detail[index] || '', right)}│`);
  }
  const help = ` ↑↓ move · PgUp/PgDn read · u update · 1-4 tabs · q quit · ${data.pullsNote || ''} `;
  lines.push(`└${rule(help)}┘`);
  return lines;
}

function handleKey(data, master, state, key, listHeight = 20) {
  const name = key.name;
  const text = key.sequence || '';
  if (key.ctrl && name === 'c') return { ...state, quit: true };
  const searching = state.tab === 0 && state.words.mode === 'search';
  if (!searching) {
    if (/^[1-4]$/.test(text)) return { ...state, tab: Number(text) - 1, detail: 0 };
    if (name === 'tab') return { ...state, tab: (state.tab + 1) % TABS.length, detail: 0 };
  }
  if (state.tab === 0) {
    const words = lexScreen.handleKey(master, state.words, key, listHeight);
    return { ...state, words, quit: words.quit };
  }
  if (name === 'q' || name === 'escape') return { ...state, quit: true };
  if (name === 'u') return { ...state, refresh: true };
  const count = listFor(data, state.tab).length;
  const picks = [...state.picks];
  const offsets = [...state.offsets];
  const move = (to) => {
    const pick = Math.max(0, Math.min(count - 1, to));
    picks[state.tab] = pick;
    if (pick < offsets[state.tab]) offsets[state.tab] = pick;
    if (pick >= offsets[state.tab] + listHeight) offsets[state.tab] = pick - listHeight + 1;
    return { ...state, picks, offsets, detail: 0 };
  };
  if (name === 'down' || name === 'j') return move(state.picks[state.tab] + 1);
  if (name === 'up' || name === 'k') return move(state.picks[state.tab] - 1);
  if (name === 'home' || text === 'g') return move(0);
  if (name === 'end' || text === 'G') return move(count - 1);
  if (name === 'pagedown' || name === 'space') return { ...state, detail: state.detail + Math.max(1, listHeight - 2) };
  if (name === 'pageup' || name === 'b') return { ...state, detail: Math.max(0, state.detail - Math.max(1, listHeight - 2)) };
  return state;
}

// Run the desk in the terminal. Local data at once; GitHub follows when it answers.
function start(options = {}, input = process.stdin, output = process.stdout) {
  const desk = require('./desk.js');
  const { readJson, masterPath } = require('./build.js');
  const master = readJson(masterPath);
  const data = {
    pulls: [],
    pullsNote: options.offline ? 'GitHub skipped (offline)' : 'reading GitHub…',
    branches: desk.branches(),
    legacy: desk.legacy(),
  };
  const load = (update) => {
    if (options.offline) return;
    desk.snapshot({ branches: data.branches }).then((fresh) => {
      update((state) => {
        data.pulls = fresh.pulls;
        data.pullsNote = fresh.pullsNote;
        return { ...state };
      });
    });
  };
  let update = null;
  const app = {
    name: 'desk -i',
    hint: 'Try node scripts/desk.js for a summary.',
    initial: initialState(),
    render: (state, cols, rows) => render(data, master, state, cols, rows),
    handleKey: (state, key, rows) => {
      const next = handleKey(data, master, state, key, rows);
      if (next.refresh) {
        data.pullsNote = 'reading GitHub…';
        if (update) load(update);
        return { ...next, refresh: false };
      }
      return next;
    },
  };
  return lexScreen.runTerminal(app, input, output, {
    ...options,
    onStart: (fn) => {
      update = fn;
      load(fn);
    },
  });
}

module.exports = { TABS, initialState, listFor, render, handleKey, start };
