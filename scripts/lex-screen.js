'use strict';

// lex -i: the interactive screen. A word list on the left, the chosen word on the right.
// Read-only, Node.js standard library only. The drawing and the keys are plain functions
// (items, render, handleKey) so they can be tested without a terminal.

const readline = require('node:readline');
const { formatEntry } = require('./lex.js');

const LIST_WIDTH = 24;
const MIN_COLS = 60;
const MIN_ROWS = 10;
const GROUPS = [
  ['ACTIONS', ['action']],
  ['MODIFIERS', ['modifier']],
  ['CHECK-INS AND NODS', ['check-in', 'nod']],
  ['NAMES', ['name']],
  ['VERBS', ['verb']],
  ['SEAL PHRASES', ['seal-phrase']],
  ['SIGNUM MARKS', ['signum']],
];

function normalize(text) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

// The rows of the left list: headers and words. With a search, only the matching words.
function items(master, query) {
  const rows = [];
  const wanted = normalize(query || '');
  if (wanted) {
    const found = master.entries.filter((entry) =>
      [entry.word, entry.latin, entry.job].some((text) => normalize(text).includes(wanted)),
    );
    rows.push({ type: 'header', text: `MATCHES (${found.length})` });
    for (const entry of found) rows.push({ type: 'entry', entry });
    return rows;
  }
  rows.push({ type: 'header', text: 'ROAD' });
  for (const word of master.road.sequence) {
    const entry = master.entries.find((item) => normalize(item.word) === normalize(word));
    if (entry) rows.push({ type: 'entry', entry });
  }
  for (const [title, kinds] of GROUPS) {
    const entries = master.entries.filter((entry) => kinds.includes(entry.kind));
    if (!entries.length) continue;
    rows.push({ type: 'header', text: title });
    for (const entry of entries) rows.push({ type: 'entry', entry });
  }
  return rows;
}

function selectable(rows) {
  return rows.map((row, index) => (row.type === 'entry' ? index : -1)).filter((index) => index >= 0);
}

function initialState() {
  return { mode: 'browse', query: '', pick: 0, offset: 0, quit: false };
}

function fit(text, width) {
  return text.length > width ? `${text.slice(0, Math.max(0, width - 1))}…` : text.padEnd(width);
}

// Draw the whole screen as an array of lines, each exactly cols wide.
function render(master, state, cols, rowsAvailable) {
  if (cols < MIN_COLS || rowsAvailable < MIN_ROWS) {
    return [fit(`lex: make the terminal at least ${MIN_COLS}x${MIN_ROWS}. q quits.`, cols)];
  }
  const rows = items(master, state.query);
  const picks = selectable(rows);
  const body = rowsAvailable - 2;
  const right = cols - LIST_WIDTH - 4;
  const chosen = picks.length ? rows[picks[Math.min(state.pick, picks.length - 1)]] : null;

  const left = [];
  if (state.mode === 'search' || state.query) left.push(`/ ${state.query}${state.mode === 'search' ? '_' : ''}`);
  const listHeight = body - left.length;
  const visible = rows.slice(state.offset, state.offset + listHeight);
  for (const row of visible) {
    if (row.type === 'header') left.push(row.text);
    else left.push(`${row === chosen ? '>' : ' '} ${row.entry.word}`);
  }
  if (!picks.length) left.push('  (no word matches)');

  const detail = chosen
    ? formatEntry(master, chosen.entry, right - 1).trimEnd().split('\n')
    : ['Nothing matches the search.', '', 'Backspace to edit it, Esc to clear it.'];

  const title = ` lex · latin lexeme · master ${master.stamp} `;
  const help = state.mode === 'search'
    ? ' type to search · Enter keep · Esc clear '
    : ' ↑↓ move · / search · r road · q quit ';
  const rule = (text) => (text + '─'.repeat(cols)).slice(0, cols - 2);
  const lines = [`┌${rule(title)}┐`];
  for (let index = 0; index < body; index += 1) {
    lines.push(`│${fit(left[index] || '', LIST_WIDTH)}│ ${fit(detail[index] || '', right)}│`);
  }
  lines.push(`└${rule(help)}┘`);
  return lines;
}

// Keep the chosen word on screen.
function scroll(master, state, listHeight) {
  const rows = items(master, state.query);
  const picks = selectable(rows);
  if (!picks.length) return { ...state, pick: 0, offset: 0 };
  const pick = Math.max(0, Math.min(state.pick, picks.length - 1));
  const row = picks[pick];
  let offset = state.offset;
  // Show the group header above the first word too.
  const top = pick === 0 ? 0 : row;
  if (top < offset) offset = top;
  if (row >= offset + listHeight) offset = row - listHeight + 1;
  return { ...state, pick, offset: Math.max(0, offset) };
}

// Apply one key press. key is readline's keypress object: { name, sequence, ctrl }.
function handleKey(master, state, key, listHeight = 20) {
  const name = key.name;
  const text = key.sequence || '';
  if (key.ctrl && name === 'c') return { ...state, quit: true };

  if (state.mode === 'search') {
    if (name === 'escape') return scroll(master, { ...state, mode: 'browse', query: '', pick: 0, offset: 0 }, listHeight);
    if (name === 'return' || name === 'enter') return { ...state, mode: 'browse' };
    if (name === 'backspace') return scroll(master, { ...state, query: state.query.slice(0, -1), pick: 0, offset: 0 }, listHeight);
    if (name === 'up' || name === 'down') return handleKey(master, { ...state, mode: 'browse' }, key, listHeight);
    if (text.length === 1 && text >= ' ' && text !== '\x7f') {
      return scroll(master, { ...state, query: state.query + text, pick: 0, offset: 0 }, listHeight);
    }
    return state;
  }

  const count = selectable(items(master, state.query)).length;
  const move = (pick) => scroll(master, { ...state, pick }, listHeight);
  if (name === 'down' || name === 'j') return move(Math.min(count - 1, state.pick + 1));
  if (name === 'up' || name === 'k') return move(Math.max(0, state.pick - 1));
  if (name === 'pagedown') return move(Math.min(count - 1, state.pick + listHeight));
  if (name === 'pageup') return move(Math.max(0, state.pick - listHeight));
  if (name === 'home' || text === 'g') return move(0);
  if (name === 'end' || text === 'G') return move(count - 1);
  if (text === '/') return { ...state, mode: 'search' };
  if (name === 'r') return { ...initialState() };
  if (name === 'q') return { ...state, quit: true };
  if (name === 'escape') return state.query ? { ...initialState() } : { ...state, quit: true };
  return state;
}

// Run a screen app in the terminal. Returns a promise of the exit code.
// app = { name, initial, render(state, cols, rows), handleKey(state, key, rows) }.
// options.onStart(update) runs once the screen is up; update(fn) changes the state
// from outside (for data that arrives later) and redraws.
// The terminal is always given back (raw mode off, cursor shown, normal screen): on q, on an error
// while drawing, on a kill signal, and when the process exits for any other reason.
function runTerminal(app, input = process.stdin, output = process.stdout, options = {}) {
  if (!input.isTTY || !output.isTTY) {
    process.stderr.write(`${app.name} needs an interactive terminal. ${app.hint || ''}\n`);
    return Promise.resolve(2);
  }
  const exit = options.exit || ((code) => process.exit(code));
  return new Promise((resolve) => {
    let state = app.initial;
    let restored = false;
    const size = () => ({ cols: output.columns || 80, rows: output.rows || 24 });
    const draw = () => {
      const { cols, rows } = size();
      output.write(`\x1b[H${app.render(state, cols, rows).join('\r\n')}\x1b[J`);
    };
    const restore = () => {
      if (restored) return;
      restored = true;
      input.removeListener('keypress', onKey);
      output.removeListener('resize', draw);
      process.removeListener('exit', restore);
      for (const [signal, handler] of signalHandlers) process.removeListener(signal, handler);
      if (input.setRawMode) input.setRawMode(false);
      input.pause();
      output.write('\x1b[?25h\x1b[?1049l');
    };
    const signalHandlers = [
      ['SIGTERM', 143],
      ['SIGHUP', 129],
    ].map(([signal, code]) => [signal, () => {
      restore();
      exit(code);
    }]);
    const finish = (code) => {
      restore();
      resolve(code);
    };
    const safely = (step) => {
      try {
        step();
        if (state.quit) finish(0);
        else if (!restored) draw();
      } catch (error) {
        finish(1);
        process.stderr.write(`${app.name} stopped: ${error.message}\n`);
      }
    };
    const onKey = (_text, key) => {
      if (!key) return;
      safely(() => {
        state = app.handleKey(state, key, size().rows - 2);
      });
    };
    process.once('exit', restore);
    for (const [signal, handler] of signalHandlers) process.once(signal, handler);
    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    input.resume();
    output.write('\x1b[?1049h\x1b[?25l');
    input.on('keypress', onKey);
    output.on('resize', draw);
    safely(() => {});
    if (options.onStart) {
      options.onStart((change) => {
        if (!restored) safely(() => {
          state = change(state);
        });
      });
    }
  });
}

// Run lex -i in the terminal. Returns an exit code.
function start(master, input = process.stdin, output = process.stdout, options = {}) {
  const app = {
    name: 'lex -i',
    hint: 'Try lex, lex <word> or lex road.',
    initial: initialState(),
    render: (state, cols, rows) => render(master, state, cols, rows),
    handleKey: (state, key, rows) => handleKey(master, state, key, rows),
  };
  return runTerminal(app, input, output, options);
}

module.exports = { items, render, handleKey, initialState, start, runTerminal, fit };
