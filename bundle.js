'use strict';
// Build the release HTML on stdout. Only the two embedded scripts may execute.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = f => fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n?/g,'\n');
let html = read('index.html');
const hashes = [];
for (const name of ['diff.js','app.js']) {
  const marker = (html.match(/<script src="[^"]+"><\/script>/g) || [])
    .find(tag => tag.startsWith('<script src="' + name + '?') || tag === '<script src="' + name + '"></script>');
  const code = read(name);
  if (!marker || /<\/script/i.test(code)) throw Error('Cannot embed ' + name);
  hashes.push("'sha256-" + createHash('sha256').update(code).digest('base64') + "'");
  html = html.replace(marker, () => '<script>' + code + '</script>');
}
if (!html.includes("script-src 'self'")) throw Error('Missing script policy');
process.stdout.write(html.replace("script-src 'self'",'script-src ' + hashes.join(' ')));
