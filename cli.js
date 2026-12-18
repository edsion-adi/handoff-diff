#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const {compare, report} = require('./diff.js');
const flags = new Set(), paths = [];
let literal = false;
const usage = 'Usage: node cli.js [--json] [--redact] [--check] [--] BEFORE.md AFTER.md';
function read(path) {
  const stat = fs.lstatSync(path);
  if (!stat.isFile() || stat.size > 2097152) throw Error('file');
  const data = fs.readFileSync(path);
  if (data.includes(0)) throw Error('binary');
  return new TextDecoder('utf-8', {fatal:true}).decode(data);
}
try {
  for (const arg of process.argv.slice(2)) {
    if (!literal && arg === '--') literal = true;
    else if (!literal && arg.startsWith('-')) {
      if (!['--json','--check','--redact','--help'].includes(arg)) throw Error('usage');
      flags.add(arg);
    } else paths.push(arg);
  }
  if (flags.has('--help')) console.log(usage);
  else {
    if (paths.length !== 2) throw Error('usage');
    const result = compare(read(paths[0]), read(paths[1]), flags.has('--redact'));
    console.log(flags.has('--json') ? JSON.stringify(result, null, 2) : report(result));
    if (flags.has('--check') && (result.changes.length || result.warnings.length)) process.exitCode = 1;
  }
} catch (error) {
  if (error.message === 'outline-limit') console.error('Too many headings or very long heading paths. Split the documents.');
  else console.error(error.message === 'usage' ? usage : 'Cannot read input. Choose two regular UTF-8 text files up to 2 MiB each.');
  process.exitCode = 2;
}
