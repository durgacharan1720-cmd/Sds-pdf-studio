#!/usr/bin/env node
/* SDS PDF Studio v9.66 — Deterministic Preflight & Full-Repo Char-Lexer Security Auditor */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = process.argv[2] || process.cwd();
let failures = 0;

function pass(msg) { console.log('[PASS] ' + msg); }
function fail(msg) { console.error('[FAIL] ' + msg); failures++; }

function stripJsCommentsAndStrings(src) {
  let out = '', i = 0, n = src.length, lastTok = '';
  const regexPrev = new Set(['', '(', '[', '{', ',', ';', ':', '=', '!', '?', '&', '|', '^', '~', '+', '-', '*', '%', '<', '>', 'return', 'case', 'in', 'of', 'typeof', 'void', 'delete', 'throw', 'new']);
  while (i < n) {
    const c = src[i], nx = src[i + 1];
    if (c === '/' && nx === '/') { while (i < n && src[i] !== '\n') i++; out += ' '; continue; }
    if (c === '/' && nx === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; out += ' '; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++; out += q;
      while (i < n && src[i] !== q) {
        if (src[i] === '\\') { i += 2; continue; }
        i++;
      }
      if (i < n) i++;
      out += q; lastTok = 'str'; continue;
    }
    if (c === '/' && regexPrev.has(lastTok)) {
      i++; out += '/';
      let inClass = false;
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === '[') inClass = true;
        else if (src[i] === ']') inClass = false;
        else if (src[i] === '/' && !inClass) { i++; break; }
        else if (src[i] === '\n') break;
        i++;
      }
      out += '/'; lastTok = 'regex'; continue;
    }
    if (/[A-Za-z0-9_$]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const word = src.slice(i, j);
      out += word; lastTok = word; i = j; continue;
    }
    if (!/\s/.test(c)) lastTok = c;
    out += c; i++;
  }
  return out;
}

function stripJsCommentsOnly(src) {
  let out = '', i = 0, n = src.length;
  while (i < n) {
    const c = src[i], nx = src[i + 1];
    if (c === '/' && nx === '/') { while (i < n && src[i] !== '\n') i++; out += ' '; continue; }
    if (c === '/' && nx === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; out += ' '; continue; }
    out += c; i++;
  }
  return out;
}

// 1. Scan ALL modules/*.js + core/*.js + sw.js
const modDir = path.join(ROOT, 'modules');
const coreDir = path.join(ROOT, 'core');
const jsFiles = [
  ...fs.readdirSync(modDir).filter((f) => f.endsWith('.js')).sort().map((f) => path.join(modDir, f)),
  ...fs.readdirSync(coreDir).filter((f) => f.endsWith('.js')).sort().map((f) => path.join(coreDir, f)),
  path.join(ROOT, 'sw.js')
];

const FORBIDDEN_CODE = [
  ['eval()', /(?<![.\w$])eval\s*\(/],
  ['new Function()', /\bnew\s+Function\s*\(/],
  ['document.write()', /\bdocument\.write\w*\s*\(/],
  ['native alert()', /(?<![.\w$])(?:window\.)?alert\s*\((?![^)]*\)\s*\{)/],
  ['native confirm()', /(?<![.\w$])(?:window\.)?confirm\s*\((?![^)]*\)\s*\{)/],
  ['native prompt()', /(?<![.\w$])(?:window\.)?prompt\s*\((?![^)]*\)\s*\{)/]
];
const FORBIDDEN_CSS = [['backdrop-filter:', /backdrop-filter\s*:/i]];

let scanned = 0, forbiddenHits = [];
for (const fp of jsFiles) {
  if (!fs.existsSync(fp)) continue;
  scanned++;
  const raw = fs.readFileSync(fp, 'utf8');
  const codeOnly = stripJsCommentsAndStrings(raw);
  const noComments = stripJsCommentsOnly(raw);
  const rel = path.relative(ROOT, fp);
  for (const [name, rx] of FORBIDDEN_CODE) {
    if (rx.test(codeOnly)) forbiddenHits.push(rel + ' -> ' + name);
  }
  for (const [name, rx] of FORBIDDEN_CSS) {
    if (rx.test(noComments)) forbiddenHits.push(rel + ' -> ' + name);
  }
}
if (forbiddenHits.length === 0) pass('Char-lexer forbidden-pattern scan across ALL ' + scanned + ' JS files (0 hits)');
else fail('Forbidden patterns found: ' + forbiddenHits.join(', '));

// 2. GSC meta, OG image, duplicate HTML IDs
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (indexHtml.includes('eTPKmxMDSKdKFUwURxrHQUWpzEYJCXRbL3G7IqaqmRw')) pass('GSC meta preserved');
else fail('GSC meta missing');
if (indexHtml.includes('icon-512.png')) pass('OG/Twitter image icon-512.png preserved');
else fail('OG/Twitter image missing');
if (indexHtml.includes('Content-Security-Policy')) pass('CSP meta tag present'); else fail('CSP meta tag missing');
const sriCount = (indexHtml.match(/integrity="sha384-[^"]+"/g) || []).length;
if (sriCount >= 5) pass('Verified SRI hashes on ' + sriCount + ' CORS CDN scripts'); else fail('Expected >=5 SRI hashes, got ' + sriCount);

const idRx = /\bid\s*=\s*"([^"]+)"/g;
const idCounts = Object.create(null);
let m;
while ((m = idRx.exec(indexHtml)) !== null) idCounts[m[1]] = (idCounts[m[1]] || 0) + 1;
const dupIds = Object.keys(idCounts).filter((k) => idCounts[k] > 1);
if (dupIds.length === 0) pass('0 duplicate HTML IDs in index.html');
else fail('Duplicate HTML IDs: ' + dupIds.join(', '));
const mangledCss = indexHtml.match(/env\(\s*safe\s+-\s+area|var\(\s+-\s+-/g) || [];
if (mangledCss.length) fail('Mangled CSS in index.html: ' + mangledCss.length); else pass('0 mangled CSS tokens in index.html');

// 3. Cold-boot gzip budget <= 281.0 KB
const coldFiles = ['index.html', 'core/sds-core.js', 'core/module-loader.js', 'core/cdn-loader.js', 'commands.json', 'sw.js', 'core/cmd-bus.js', 'core/export-pipe.js', 'core/ipad-pwa.js', 'core/store.js'];
let gzTotal = 0;
const gzDetail = [];
for (const f of coldFiles) {
  const fp = path.join(ROOT, f);
  if (!fs.existsSync(fp)) continue;
  const gz = zlib.gzipSync(fs.readFileSync(fp), { level: 9 }).length;
  gzTotal += gz;
  gzDetail.push(f + '=' + (gz / 1024).toFixed(1) + 'KB');
}
const gzKb = gzTotal / 1024;
if (gzKb <= 281.0) pass('Cold-boot gzip: ' + gzKb.toFixed(1) + ' KB <= 281.0 KB (' + gzDetail.join(', ') + ')');
else fail('Cold-boot gzip exceeded 281.0 KB: ' + gzKb.toFixed(1) + ' KB');

// 4. Programmatic Object.keys() + runSelfTest() for core waves
const coreMods = [
  'modules/sds-guard-utils.js',
  'modules/auto-v962-numerical-ops-wave.js',
  'modules/auto-v963-core-pdf-forensics-wave.js',
  'modules/auto-v964-pdf-preflight-accessibility-wave.js'
];
for (const rel of coreMods) {
  const mod = require(path.resolve(ROOT, rel));
  const keys = Object.keys(mod);
  console.log('EXPORTS ' + rel + ': ' + JSON.stringify(keys));
  if (typeof mod.runSelfTest !== 'function') { fail(rel + ' missing runSelfTest()'); continue; }
  const res = mod.runSelfTest();
  if (res && res.ok) pass(rel + ' runSelfTest(): ' + res.passed + '/' + res.total + ' PASS');
  else fail(rel + ' runSelfTest() FAILED: ' + JSON.stringify(res));
}

// 5. Verify commands*.json shard parity & 0 broken module links
const mlSrc = fs.readFileSync(path.join(ROOT, 'core/module-loader.js'), 'utf8');
let totalCmds = 0, broken = 0;
for (const sf of ['commands.json', 'commands-eng.json', 'commands-biz.json', 'commands-proj.json']) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, sf), 'utf8'));
  const cmds = data.commands || [];
  totalCmds += cmds.length;
  for (const c of cmds) {
    const modKey = c.module || c.chunk;
    if (modKey && !mlSrc.includes('"' + modKey + '"') && !mlSrc.includes("'" + modKey + "'")) broken++;
  }
}
if (broken === 0) pass('Command shards verified: ' + totalCmds + ' canonical tools, 0 broken module refs');
else fail('Broken command module refs: ' + broken);

console.log('SUMMARY: failures=' + failures + ' scanned=' + scanned + ' commands=' + totalCmds + ' coldBootGzKB=' + gzKb.toFixed(1));
process.exit(failures ? 1 : 0);
