'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const {compare, report} = require('./diff.js');
const changes = (a,b) => compare(a,b).changes;
const run = (...args) => spawnSync(process.execPath, ['cli.js', ...args], {encoding:'utf8',cwd:__dirname});
const pair = ['examples/before.md','examples/after.md'];
test('sample including tasks', () => {
  const r = compare(...pair.map(p => fs.readFileSync(p, 'utf8')));
  assert.deepEqual(r.before,{sections:4,open:1,done:1});
  assert.deepEqual(r.after,{sections:4,open:2,done:2});
  assert.deepEqual(r.changes.map(c => c.kind),['edited','edited','added','removed']);
});
test('no phantom change for BOM/CRLF and blank lines at section end', () =>
  assert.deepEqual(changes('\uFEFF# A\r\nx\r\n\r\n','# A\nx'),[]));
test('preamble and no headings', () => {
  assert.deepEqual(changes('x','y')[0].path,[]);
  assert.deepEqual(changes('',''),[]);
});
test('parent bodies exclude children', () => {
  assert.deepEqual(changes('# A\n## B\nold','# A\n## B\nnew').map(c => c.path),[['A','B']]);
});
test('same title in different parents', () => {
  const a = '# D\n## Q\n# E\n## Q';
  assert.deepEqual(changes(a,a+'\nx')[0].path,['E','Q']);
});
test('duplicate siblings keep descendants separate', () => {
  const a = '# D\n## Q\n# D\n## Q';
  const r = compare(a,a+'\nx');
  assert.deepEqual(r.warnings,['duplicate-headings']);
  assert.deepEqual(r.changes[0].path,['D [2]','Q']);
});
test('fences and task text', () => {
  const text = '# Plan\n~~~~md\n# Not a title\n~~~\n- [x] Code\n~~~~\n1. [X] OK\n  * [ ] A';
  assert.deepEqual(compare('',text).after,{sections:1,open:1,done:1});
  assert.deepEqual(compare('','\x60\x60\x60\n## Not a heading').warnings,['unclosed-fence']);
});
test('inserting a section does not move the rest', () => {
  const old = '# A\n# B';
  assert.deepEqual(changes(old,'# New\n'+old).map(c=>c.kind),['added']);
});
test('a reorder costs one move', () =>
  assert.deepEqual(changes('# A\n# B\n# C','# C\n# A\n# B').map(c=>c.kind),['moved']));
test('edit plus move', () => {
  const c = changes('# A\n# B\n# C','# C\nitem\n# A\n# B')[0];
  assert.equal(c.moved,true);
  assert.equal(c.kind,'edited');
});
test('non-ASCII headings and closing hashes', () => {
  const c = changes('## 待办 ###\n- [ ] a','## 待办\n- [x] a')[0];
  assert.deepEqual(c.path,['待办']);
  assert.equal(c.after.done,1);
});
test('no source body, paths redacted on request', () => {
  for (const x of [true,false]) {
    const r = compare('## Alpha\nonePrivate','## Alpha\ntwoPrivate',x);
    for (const s of [report(r),JSON.stringify(r)]) {
      assert.equal(s.includes('Private'),false);
      assert.equal(s.includes('Alpha'),!x);
    }
  }
});
test('plain text report strips control codes', () =>
  assert.doesNotMatch(report(compare('','# \x1b[31mHello\u202e')),/[\x1b\u202e]/));
test('CLI produces redacted JSON', () => {
  const out = run('--json','--redact',...pair);
  assert.equal(out.status,0);
  assert.equal(JSON.parse(out.stdout).changes.length,4);
  assert.doesNotMatch(out.stdout,/Atlas|Release review/);
});
test('CLI check codes', () => {
  assert.equal(run('--check',...pair).status,1);
  assert.equal(run('--check',pair[0],pair[0]).status,0);
});
test('CLI bad arguments, directory input and missing paths fail safely', () => {
  for (const items of [['--bad',...pair],['.',pair[0]],['missing-private-name',pair[0]]]) {
    const r = run(...items);
    assert.equal(r.status,2);
    assert.doesNotMatch(r.stderr,/missing-private-name/);
  }
});
test('long internal whitespace and literal trailing hashes survive', () => {
  const name = 'Heading' + ' '.repeat(50000) + 'C##';
  assert.equal(changes('', '# ' + name)[0].path[0], name);
  assert.equal(changes('', '# ##')[0].path[0], '');
});
test('rejects runaway outline expansion and excessive headings', () => {
  assert.throws(() => compare('', '# ' + 'x'.repeat(100000) + '\n' + '## short\n'.repeat(50)), /outline-limit/);
  assert.throws(() => compare('', '# A\n'.repeat(10001)), /outline-limit/);
});
test('full-size plain text stays out of the report', () => {
  const body = 'x'.repeat(2 * 1024 * 1024);
  assert.equal(compare(body,body).changes.length,0);
  assert.equal(report(compare('',body,true)).includes('xxx'),false);
});
test('offline build pins both embedded scripts and blocks connections', () => {
  const {createHash} = require('node:crypto');
  const html = require('node:child_process').execFileSync(process.execPath,['bundle.js'],{cwd:__dirname,encoding:'utf8'});
  const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m=>m[1]);
  assert.equal(scripts.length,2);
  assert.doesNotMatch(html,/<script src/);
  assert.match(html,/connect-src 'none'/);
  for (const code of scripts) assert.ok(html.includes("'sha256-"+createHash('sha256').update(code).digest('base64')+"'"));
});
test('release example is consistent with the README', () => {
  const result = run('--redact',...pair);
  assert.equal(result.status,0);
  assert.ok(fs.readFileSync(require('node:path').join(__dirname,'README.md'),'utf8').includes(result.stdout.trim()));
});
