// desk-core: the shared logic of the lexicon desk, used by the terminal
// (scripts/desk.js, scripts/desk-screen.js) and by the web page (docs/desk/index.html).
// One copy, so the terminal and the page always read cues the same way.
// Read-only: it reads GitHub's public API and writes nothing. No keys are stored here;
// a token, if any, is passed in by the caller and never saved.
// Stamp 202612302355 (Pacific).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DeskCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const OWNER = 'Eaprime1';
  const REPO = 'lexicon';

  // Trigger words that may start a ^^^ call (owner's rulings, Dec 12, 2026).
  // observatio is in use as the pause ("clutch in"); its trigger status is still to confirm.
  const TRIGGERS = ['probatio', 'renovata', 'sigillum', 'recensio', 'observatio'];
  const OWNER_ONLY = ['probatio', 'sigillum'];

  // Find the calls in one comment. A call is a line that starts with ^^^ and a trigger
  // word (no space), then modifiers, then at most one plain name. Lines inside fenced
  // code or block quotes are not calls.
  function parseCues(text) {
    const cues = [];
    let fenced = false;
    for (const raw of String(text || '').split(/\r?\n/)) {
      const line = raw.trim();
      if (/^(```|~~~)/.test(line)) {
        fenced = !fenced;
        continue;
      }
      if (fenced || line.startsWith('>')) continue;
      const match = /^\^\^\^([a-z]+)\b(.*)$/i.exec(line);
      if (!match) continue;
      const word = match[1].toLowerCase();
      if (!TRIGGERS.includes(word)) continue;
      const rest = match[2].trim().split(/\s+/).filter(Boolean).map((item) => item.toLowerCase());
      cues.push({ word, words: rest });
    }
    return cues;
  }

  // Where a pull request stands, from its calls in time order.
  function cueState(cues, owner = OWNER) {
    const byOwner = (cue) => cue.by && cue.by.toLowerCase() === owner.toLowerCase();
    const counted = cues.filter((cue) => !OWNER_ONLY.includes(cue.word) || byOwner(cue));
    const last = counted[counted.length - 1] || null;
    const has = (word) => counted.some((cue) => cue.word === word);
    let state = 'no call yet';
    if (has('sigillum')) state = 'sealed';
    else if (last && last.word === 'observatio') state = 'paused (observatio)';
    else if (has('probatio')) state = 'probatio called';
    else if (has('recensio')) state = 'in recensio';
    else if (last) state = `${last.word} called`;
    return { state, last, ignored: cues.length - counted.length };
  }

  // Turn GitHub's pull request and its comments into the small record the desk shows.
  // Only public fields: number, title, author login, branch, dates, and the calls.
  function prRecord(pr, comments, owner = OWNER) {
    const cues = [];
    for (const item of comments) {
      for (const cue of parseCues(item.body)) {
        cues.push({ ...cue, by: item.user ? item.user.login : '', at: item.at || '' });
      }
    }
    cues.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    const status = cueState(cues, owner);
    return {
      number: pr.number,
      title: pr.title,
      author: pr.user ? pr.user.login : '',
      draft: Boolean(pr.draft),
      branch: pr.head ? pr.head.ref : '',
      updated: pr.updated_at || '',
      url: pr.html_url || '',
      cues,
      state: status.state,
      ignored: status.ignored,
    };
  }

  // Read the open pull requests and their calls from GitHub's public API.
  // fetchImpl is fetch (browser or Node); token is optional and only sent, never kept.
  async function fetchPulls(fetchImpl, options = {}) {
    const owner = options.owner || OWNER;
    const repo = options.repo || REPO;
    const headers = { Accept: 'application/vnd.github+json' };
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    const get = async (path) => {
      const response = await fetchImpl(`https://api.github.com/repos/${owner}/${repo}/${path}`, { headers });
      if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`);
      return response.json();
    };
    const pulls = await get('pulls?state=open&per_page=50');
    const records = [];
    for (const pr of pulls) {
      const [comments, reviews] = await Promise.all([
        get(`issues/${pr.number}/comments?per_page=100`),
        get(`pulls/${pr.number}/reviews?per_page=100`),
      ]);
      const items = [
        { body: pr.body, user: pr.user, at: pr.created_at },
        ...comments.map((item) => ({ body: item.body, user: item.user, at: item.created_at })),
        ...reviews.map((item) => ({ body: item.body, user: item.user, at: item.submitted_at })),
      ];
      records.push(prRecord(pr, items, owner));
    }
    return records;
  }

  return { OWNER, REPO, TRIGGERS, OWNER_ONLY, parseCues, cueState, prRecord, fetchPulls };
});
