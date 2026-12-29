#!/usr/bin/env node
'use strict';

/**
 * SDS PDF Studio — Automated Repo Pre-Flight Static Gate (v9.64)
 * Checks:
 *  1. Zero duplicate command IDs across all 4 shards (commands.json, commands-eng.json,
 *     commands-biz.json, commands-proj.json) & exact totalCommands parity.
 *  2. Zero forbidden runtime patterns (backdrop-filter:, alert(, confirm(, prompt(, eval(, new Function)
 *     across modern/new modules/*.js using a deterministic character-by-character JS lexer.
 *  3. Programmatic Object.keys() export verification for modules/sds-guard-utils.js and
 *     modules/auto-v964-pdf-preflight-accessibility-wave.js.
 *  4. node --check 100% PASS on all .js/.mjs files, 0 duplicate HTML IDs in index.html,
 *     GSC meta (eTPKmxMDSKdKFUwURxrHQUWpzEYJCXRbL3G7IqaqmRw) and OG image (PNG%20image.png) intact.
 *  5. Cold-boot gzip budget <= 285.0 KB (hard cap 314.0 KB), max single file < 25.0 MB.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { spawnSync } = require('child_process');

const args = process.argv.slice(2);
let rootDir = process.cwd();
let maxColdKb = 285.0;
const hardCapKb = 314.0;
const maxSingleBytes = 25 * 1024 * 1024;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--root' && args[i + 1]) {
    rootDir = path.resolve(args[++i]);
  } else if (args[i] === '--max-cold-kb' && args[i + 1]) {
    maxColdKb = Number(args[++i]);
  }
}

const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error('  [FAIL]', msg);
}
function pass(msg) {
  console.log('  [PASS]', msg);
}

function walkFiles(dir, out) {
  const list = out || [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, list);
    else if (entry.isFile()) list.push(full);
  }
  return list;
}

/**
 * Deterministic character-by-character JS lexer that strips string literals
 * ('...', "...", `...`), regex literals (/.../), and comments (//..., /*...*\/),
 * leaving only executable JS tokens so XSS test fixtures never false-positive.
 */
function stripJsNonCode(src) {
  const out = [];
  const n = src.length;
  let i = 0;
  let prevSig = ''; // last non-whitespace char or 'W' for identifier/number
  const regexPrevChars = new Set(['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '\n', '+', '-', '*', '%', '^', '~', '<', '>']);
  const regexPrevKeywords = new Set(['return', 'case', 'throw', 'in', 'of', 'typeof', 'void', 'delete', 'new', 'else', 'do']);
  let lastWord = '';

  while (i < n) {
    const ch = src[i];
    const next = i + 1 < n ? src[i + 1] : '';

    // Single-line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      out.push(' ');
      continue;
    }
    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      out.push(' ');
      continue;
    }
    // String or template literal
    if (ch === '\'' || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < n) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === q) {
          i++;
          break;
        }
        i++;
      }
      out.push('""');
      prevSig = '"';
      lastWord = '';
      continue;
    }
    // Regex literal
    if (ch === '/' && (regexPrevChars.has(prevSig) || regexPrevKeywords.has(lastWord))) {
      i++;
      let inClass = false;
      while (i < n) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === '[') {
          inClass = true;
        } else if (src[i] === ']') {
          inClass = false;
        } else if (src[i] === '/' && !inClass) {
          i++;
          while (i < n && /[a-z]/i.test(src[i])) i++;
          break;
        } else if (src[i] === '\n') {
          break;
        }
        i++;
      }
      out.push('/r/');
      prevSig = '/';
      lastWord = '';
      continue;
    }

    out.push(ch);
    if (/[A-Za-z0-9_$]/.test(ch)) {
      if (prevSig === 'W') lastWord += ch;
      else lastWord = ch;
      prevSig = 'W';
    } else if (!/\s/.test(ch)) {
      prevSig = ch;
      lastWord = '';
    }
    i++;
  }
  return out.join('');
}

console.log(`SDS PDF Studio Pre-Flight Audit — root: ${rootDir}`);

// 1. 4-Shard Command Deduplication & Total Parity
const shardFiles = ['commands.json', 'commands-eng.json', 'commands-biz.json', 'commands-proj.json'];
const seenIds = Object.create(null);
const dupIds = [];
let totalCmds = 0;
let declaredTotal = null;

for (const sf of shardFiles) {
  const p = path.join(rootDir, sf);
  if (!fs.existsSync(p)) {
    fail(`Missing command shard: ${sf}`);
    continue;
  }
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (sf === 'commands.json' && typeof data.totalCommands === 'number') {
    declaredTotal = data.totalCommands;
  }
  const list = Array.isArray(data.commands) ? data.commands : [];
  for (const c of list) {
    totalCmds++;
    if (!c || typeof c.id !== 'string' || !c.id) {
      fail(`Invalid command entry in ${sf}`);
      continue;
    }
    if (seenIds[c.id]) dupIds.push(`${c.id} (${seenIds[c.id]} & ${sf})`);
    else seenIds[c.id] = sf;
  }
}
if (dupIds.length) {
  fail(`Duplicate command IDs across shards: ${dupIds.slice(0, 10).join(', ')}`);
} else if (declaredTotal !== null && declaredTotal !== totalCmds) {
  fail(`totalCommands mismatch: declared=${declaredTotal} vs actual=${totalCmds}`);
} else {
  pass(`4-Shard Command Integrity: ${totalCmds} unique commands across ${shardFiles.length} shards (0 duplicates)`);
}

// 2. Forbidden Runtime Patterns Across Modern/New Modules (deterministic lexer)
const forbiddenCodeRegexes = [
  ['alert(', /\balert\s*\(/],
  ['confirm(', /\bconfirm\s*\(/],
  ['prompt(', /\bprompt\s*\(/],
  ['eval(', /\beval\s*\(/],
  ['new Function', /\bnew\s+Function\b/]
];
const backdropCssRx = /backdrop-filter\s*:/i;
const modDir = path.join(rootDir, 'modules');
const scannedMods = [];
const patternHits = [];
if (fs.existsSync(modDir)) {
  for (const fn of fs.readdirSync(modDir).sort()) {
    if (!fn.endsWith('.js')) continue;
    if (/^(sds-guard-utils|auto-v96[2-9]|auto-v9[7-9]|opt-v96[0-9])/.test(fn)) {
      scannedMods.push(fn);
      const src = fs.readFileSync(path.join(modDir, fn), 'utf8');
      if (backdropCssRx.test(src)) {
        patternHits.push(`${fn}:backdrop-filter:`);
      }
      const codeOnly = stripJsNonCode(src);
      for (const [label, rx] of forbiddenCodeRegexes) {
        if (rx.test(codeOnly)) {
          patternHits.push(`${fn}:${label}`);
        }
      }
    }
  }
}
if (patternHits.length) {
  fail(`Forbidden runtime patterns found: ${patternHits.join(', ')}`);
} else {
  pass(`Forbidden Runtime Pattern Gate (char-lexer): 0 hits across ${scannedMods.length} guarded modules (${scannedMods.join(', ')})`);
}

// 3. Programmatic Object.keys() Export Verification
const exportTargets = [
  'modules/sds-guard-utils.js',
  'modules/auto-v962-numerical-ops-wave.js',
  'modules/auto-v963-core-pdf-forensics-wave.js',
  'modules/auto-v964-pdf-preflight-accessibility-wave.js'
];
for (const rel of exportTargets) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing export target: ${rel}`);
    continue;
  }
  try {
    const mod = require(full);
    const keys = Object.keys(mod);
    if (!keys.length || typeof mod.runSelfTest !== 'function') {
      fail(`Export verification failed for ${rel}: keys=${JSON.stringify(keys)}`);
    } else {
      pass(`Programmatic Exports (${rel}): ${JSON.stringify(keys)}`);
    }
  } catch (err) {
    fail(`Failed to require ${rel}: ${err.message}`);
  }
}

// 3b. Verify commands*.json chunk/module references have 0 broken links
const loaderPath = path.join(rootDir, 'core/module-loader.js');
const loaderSrc = fs.existsSync(loaderPath) ? fs.readFileSync(loaderPath, 'utf8') : '';
const existingModBasenames = new Set(
  fs.existsSync(modDir) ? fs.readdirSync(modDir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)) : []
);
const brokenRefs = [];
let checkedRefs = 0;
for (const sf of shardFiles) {
  const sp = path.join(rootDir, sf);
  if (!fs.existsSync(sp)) continue;
  const d = JSON.parse(fs.readFileSync(sp, 'utf8'));
  for (const c of (d.commands || [])) {
    const ref = c.chunk || c.module;
    if (!ref) continue;
    checkedRefs++;
    const inLoader = loaderSrc.includes(`'${ref}'`) || loaderSrc.includes(`"${ref}"`) || loaderSrc.includes(`${ref}:`);
    const inFiles = existingModBasenames.has(ref);
    if (!inLoader && !inFiles) brokenRefs.push(`${sf}:${c.id}->${ref}`);
  }
}
if (brokenRefs.length) {
  fail(`Broken commands*.json chunk/module references (${brokenRefs.length}): ${brokenRefs.slice(0, 10).join(', ')}`);
} else {
  pass(`Command Chunk/Module Reference Integrity: ${checkedRefs}/${checkedRefs} references valid (0 broken links)`);
}

// 4. node --check on all .js/.mjs files + index.html ID uniqueness + GSC/OG meta
const allFiles = walkFiles(rootDir);
const jsFiles = allFiles.filter((f) => f.endsWith('.js') || f.endsWith('.mjs')).sort();
let jsBad = 0;
for (const jf of jsFiles) {
  const r = spawnSync(process.execPath, ['--check', jf], { encoding: 'utf8' });
  if (r.status !== 0) {
    jsBad++;
    fail(`node --check failed for ${path.relative(rootDir, jf)}: ${(r.stderr || '').trim()}`);
  }
}
if (jsBad === 0) {
  pass(`Syntax Check (node --check): ${jsFiles.length}/${jsFiles.length} JS/MJS files PASS`);
}

const indexPath = path.join(rootDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  fail('Missing index.html');
} else {
  const html = fs.readFileSync(indexPath, 'utf8');
  const idCounts = Object.create(null);
  const reId = /\bid="([^"]+)"/g;
  let m;
  while ((m = reId.exec(html)) !== null) {
    idCounts[m[1]] = (idCounts[m[1]] || 0) + 1;
  }
  const dupHtmlIds = Object.keys(idCounts).filter((k) => idCounts[k] > 1);
  const hasGsc = html.includes('eTPKmxMDSKdKFUwURxrHQUWpzEYJCXRbL3G7IqaqmRw');
  const hasOg = html.includes('PNG%20image.png');
  if (dupHtmlIds.length) fail(`Duplicate HTML IDs: ${dupHtmlIds.join(', ')}`);
  if (!hasGsc) fail('Missing GSC verification meta tag');
  if (!hasOg) fail('Missing OG/Twitter PNG%20image.png URL');
  if (!dupHtmlIds.length && hasGsc && hasOg) {
    pass(`HTML & SEO Gate: ${Object.keys(idCounts).length} unique IDs (0 duplicates) | GSC & OG meta intact`);
  }
}

// 5. Cold-Boot Gzip Budget & Max Single File Size
const coreCandidates = ['index.html', 'sw.js', 'manifest.webmanifest', 'commands.json'];
const coreDir = path.join(rootDir, 'core');
if (fs.existsSync(coreDir)) {
  for (const fn of fs.readdirSync(coreDir).sort()) {
    if (fn.endsWith('.js')) coreCandidates.push(path.join('core', fn));
  }
}
let totalColdGz = 0;
let coreOnlyGz = 0;
for (const rel of coreCandidates) {
  const p = path.join(rootDir, rel);
  if (!fs.existsSync(p)) continue;
  const gz = zlib.gzipSync(fs.readFileSync(p), { level: 9 }).length;
  totalColdGz += gz;
  if (rel !== 'commands.json') coreOnlyGz += gz;
}
const totalColdKb = totalColdGz / 1024;
const coreOnlyKb = coreOnlyGz / 1024;
if (totalColdKb > maxColdKb || totalColdKb > hardCapKb) {
  fail(`Cold-boot gzip exceeded budget: ${totalColdKb.toFixed(1)} KB > ${maxColdKb.toFixed(1)} KB (hard cap ${hardCapKb.toFixed(1)} KB)`);
} else {
  pass(`Cold-Boot Gzip Budget: core=${coreOnlyKb.toFixed(1)} KB | total=${totalColdKb.toFixed(1)} KB <= ${maxColdKb.toFixed(1)} KB (hard cap ${hardCapKb.toFixed(1)} KB)`);
}

let maxSingle = 0;
let maxSingleRel = '';
for (const f of allFiles) {
  const sz = fs.statSync(f).size;
  if (sz > maxSingle) {
    maxSingle = sz;
    maxSingleRel = path.relative(rootDir, f);
  }
}
if (maxSingle >= maxSingleBytes) {
  fail(`Single file exceeds 25.0 MB cap: ${maxSingleRel} (${(maxSingle / (1024 * 1024)).toFixed(2)} MB)`);
} else {
  pass(`Max Single File Cap: ${(maxSingle / (1024 * 1024)).toFixed(2)} MB (${maxSingleRel}) < 25.0 MB`);
}

console.log(`PREFLIGHT SUMMARY: ${failures.length === 0 ? 'PASS (0 failures)' : 'FAIL (' + failures.length + ' failures)'}`);
process.exit(failures.length === 0 ? 0 : 1);
