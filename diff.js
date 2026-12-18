/* The browser and CLI share this pure, dependency-free implementation. */
'use strict';
const HandoffDiff = (() => {
  function sections(input) {
    const out = [], stack = [], seen = new Map();
    let fence = null, section, expanded = 0;
    function start(depth, heading, line) {
      while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
      const parent = stack.length ? stack[stack.length - 1] : null;
      // Repeating one long parent in many child paths can amplify small files.
      expanded += heading.length + (parent?.length ?? 0);
      if (out.length > 10000 || expanded > 4194304) throw new RangeError('outline-limit');
      const base = JSON.stringify([parent?.id ?? null, depth, heading]);
      const occurrence = (seen.get(base) || 0) + 1;
      seen.set(base, occurrence);
      // A reference to the parent path disambiguates repeated chapter names.
      const id = (parent ? parent.id : []).concat([[depth, heading, occurrence]]);
      const key = JSON.stringify(id);
      const label = heading + (occurrence > 1 ? ' [' + occurrence + ']' : '');
      const path = parent ? parent.path.concat(label) : [label];
      section = { id, key, path, length:heading.length + (parent?.length ?? 0), line, depth, open: 0, done: 0, body: [], occurrence };
      if (depth) stack.push(section);
      out.push(section);
    }
    start(0, '', 1);
    const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
    lines.forEach((s, i) => {
      const marker = s.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
      if (fence) {
        if (marker && marker[1][0] === fence[0] &&
            marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      } else if (marker && (marker[1][0] !== '\x60' || !marker[2].includes('\x60'))) {
        fence = marker[1];
      } else {
        const h = s.match(/^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/);
        if (h) {
          let name = (h[2] || '').trim();
          let end = name.length;
          while (end && name[end - 1] === '#') end--;
          if (!end || /[ \t]/.test(name[end - 1])) name = name.slice(0,end).trimEnd();
          start(h[1].length, name, i + 1);
          return;
        }
        const box = s.match(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[([ xX])\](?:[ \t]|$)/);
        if (box) section[box[1] === ' ' ? 'open' : 'done']++;
      }
      section.body.push(s);
    });
    for (const s of out) {
      while (s.body.length && !s.body[s.body.length - 1].trim()) s.body.pop();
      s.body = s.body.join('\n');
    }
    if (!out[0].body) out.shift();
    return { all: out, unclosed: !!fence, repeated: out.some(s => s.occurrence > 1) };
  }

  // Keep a longest ordered subsequence. Inserting a chapter does not move its neighbors.
  function stableKeys(shared) {
    const tails = [], prev = [];
    shared.forEach((s, i) => {
      let lo = 0, hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (shared[tails[mid]].line < s.line) lo = mid + 1;
        else hi = mid;
      }
      prev[i] = tails[lo - 1];
      tails[lo] = i;
    });
    const stable = new Set();
    for (let i = tails[tails.length - 1]; i !== undefined; i = prev[i]) stable.add(shared[i].key);
    return stable;
  }
  function compare(a, b, redact = false) {
    const left = sections(a), right = sections(b);
    const before = new Map(left.all.map(s => [s.key, s]));
    const after = new Map(right.all.map(s => [s.key, s]));
    const stable = stableKeys(right.all.map(s => before.get(s.key)).filter(Boolean));
    const changes = [];
    function push(old, now, kind, moved) {
      const describe = x => x ? {line:x.line, open:x.open, done:x.done} : null;
      const row = {kind, moved, before:describe(old), after:describe(now)};
      if (!redact) row.path = (now || old).depth ? (now || old).path : [];
      changes.push(row);
    }
    for (const s of right.all) {
      const old = before.get(s.key);
      if (!old) push(null, s, 'added', false);
      else if (old.body !== s.body) push(old, s, 'edited', !stable.has(s.key));
      else if (!stable.has(s.key)) push(old, s, 'moved', true);
    }
    for (const s of left.all) if (!after.has(s.key)) push(s, null, 'removed', false);
    const totals = list => list.reduce((t, s) => ({
      sections:t.sections + 1, open:t.open + s.open, done:t.done + s.done
    }), {sections:0, open:0, done:0});
    const warnings = [];
    if (left.repeated || right.repeated) warnings.push('duplicate-headings');
    if (left.unclosed || right.unclosed) warnings.push('unclosed-fence');
    return {before:totals(left.all), after:totals(right.all), warnings, changes};
  }
  function title(row) {
    if (!row.path) return '§' + (row.after ? 'B' + row.after.line : 'A' + row.before.line);
    // Avoid terminal escapes and bidi controls in shared reports.
    return row.path.length ? row.path.map(s => s.replace(/[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069]/g, ' ') || '(untitled)').join(' › ') : '(preamble)';
  }
  function report(r) {
    const lines = ['Handoff Diff | ' + r.changes.length + ' changed sections',
      'Open tasks: ' + r.before.open + ' -> ' + r.after.open +
      ' | Completed: ' + r.before.done + ' -> ' + r.after.done];
    for (const w of r.warnings) lines.push('! ' + w);
    for (const c of r.changes) {
      const tag = c.kind + (c.moved && c.kind === 'edited' ? '+moved' : '');
      lines.push('[' + tag + '] ' + title(c) + ' | A:' + (c.before?.line ?? '-') +
        ' -> B:' + (c.after?.line ?? '-') + ' | open ' +
        (c.before?.open ?? 0) + ' -> ' + (c.after?.open ?? 0));
    }
    return lines.join('\n');
  }
  return {compare, title, report};
})();
if (typeof module !== 'undefined') module.exports = HandoffDiff;
