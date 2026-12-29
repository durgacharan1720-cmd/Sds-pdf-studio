#!/usr/bin/env node
/**
 * SDS PDF Studio — Layer 3 External PDF Output Validator, True Redaction Forensic Auditor & Security Red-Teamer
 * Uses external third-party parsers: qpdf (--check, --qdf), pdftotext (Poppler), strings (binutils), optional verapdf.
 *
 * Usage:
 *   node scripts/external-pdf-validator.mjs --self-test
 *   node scripts/external-pdf-validator.mjs --audit <file.pdf> [--redacted "SECRET_TOKEN_1,SECRET_TOKEN_2"]
 *   node scripts/external-pdf-validator.mjs --scan-repo <dir>
 *
 * License: MIT
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function runCmd(cmd, args) {
  const res = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return {
    ok: res.status === 0,
    status: res.status,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    missing: Boolean(res.error && res.error.code === 'ENOENT')
  };
}

function auditPdf(pdfPath, redactedTokens = []) {
  const report = {
    file: pdfPath,
    exists: fs.existsSync(pdfPath),
    sizeBytes: fs.existsSync(pdfPath) ? fs.statSync(pdfPath).size : 0,
    qpdfCheck: null,
    verapdf: null,
    redactionAudit: { tokens: redactedTokens, leaks: [], pass: true },
    securityAudit: { activePayloadFlags: [], pass: true },
    overallPass: false
  };

  if (!report.exists) {
    report.error = 'File not found';
    return report;
  }

  // 1. Structural validation via qpdf --check
  const qCheck = runCmd('qpdf', ['--check', pdfPath]);
  report.qpdfCheck = {
    pass: qCheck.ok,
    status: qCheck.status,
    summary: (qCheck.stdout + '\n' + qCheck.stderr).trim().slice(0, 600)
  };

  // Optional veraPDF if installed
  const vCheck = runCmd('verapdf', ['--format', 'text', pdfPath]);
  if (!vCheck.missing) {
    report.verapdf = { pass: vCheck.ok, summary: vCheck.stdout.trim().slice(0, 400) };
  }

  // 2. Decompress all streams via qpdf --qdf for deep forensic inspection
  const tmpQdf = path.join(os.tmpdir(), `sds-qdf-${process.pid}-${Date.now()}.pdf`);
  const qdfRes = runCmd('qpdf', ['--qdf', '--object-streams=disable', pdfPath, tmpQdf]);
  const qdfContent = qdfRes.ok && fs.existsSync(tmpQdf) ? fs.readFileSync(tmpQdf, 'latin1') : '';

  // 3. Extract text via external Poppler pdftotext
  const txtRes = runCmd('pdftotext', [pdfPath, '-']);
  const extractedText = txtRes.ok ? txtRes.stdout : '';

  // 4. Raw printable strings scan (catches metadata, XMP, unreferenced objects, comments)
  const strRes = runCmd('strings', ['-n', '4', pdfPath]);
  const rawStrings = strRes.ok ? strRes.stdout : '';

  // 5. True Redaction Forensic Audit
  for (const token of redactedTokens) {
    if (!token) continue;
    const foundIn = [];
    if (extractedText.includes(token)) foundIn.push('pdftotext');
    if (qdfContent.includes(token)) foundIn.push('qpdf_qdf_streams');
    if (rawStrings.includes(token)) foundIn.push('raw_strings');
    if (foundIn.length > 0) {
      report.redactionAudit.leaks.push({ token, foundIn });
      report.redactionAudit.pass = false;
    }
  }

  // 6. Adversarial PDF Payload Scan (PayloadsAllThePDFs / PortSwigger patterns)
  const dangerPatterns = [
    { name: 'PDF_JAVASCRIPT', regex: /\/(JavaScript|JS)\b/i },
    { name: 'PDF_LAUNCH_ACTION', regex: /\/Launch\b/i },
    { name: 'PDF_SUBMIT_FORM', regex: /\/SubmitForm\b/i },
    { name: 'PDF_IMPORT_DATA', regex: /\/ImportData\b/i },
    { name: 'PDF_GOTOE_REMOTE', regex: /\/(GoToE|GoToR)\b/i },
    { name: 'PDF_OPEN_ACTION_URI', regex: /\/OpenAction[\s\S]{0,120}\/URI\b/i },
    { name: 'PDF_FONTMATRIX_EXPLOIT', regex: /\/FontMatrix\s*\[[^\]]{120,}\]/i }
  ];
  const inspectBlob = qdfContent || rawStrings;
  for (const pat of dangerPatterns) {
    if (pat.regex.test(inspectBlob)) {
      report.securityAudit.activePayloadFlags.push(pat.name);
      report.securityAudit.pass = false;
    }
  }

  if (fs.existsSync(tmpQdf)) {
    try { fs.unlinkSync(tmpQdf); } catch {}
  }

  report.overallPass = Boolean(
    report.qpdfCheck.pass &&
    report.redactionAudit.pass &&
    report.securityAudit.pass
  );
  return report;
}

function buildMinimalPdf(bodyStreamText, extraCatalogEntries = '') {
  const objects = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R ${extraCatalogEntries}>>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
    `5 0 obj\n<< /Length ${Buffer.byteLength(bodyStreamText, 'latin1')} >>\nstream\n${bodyStreamText}\nendstream\nendobj\n`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return pdf;
}

function runSelfTest() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sds-ext-val-'));
  const results = [];
  const check = (name, cond, detail = '') => {
    results.push({ name, pass: Boolean(cond), detail });
    console.log(`[${cond ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
  };

  try {
    // Case 1: Clean truly-redacted PDF (sentinel purged, only [REDACTED] present)
    const cleanPdf = path.join(tmpDir, 'clean-redacted.pdf');
    fs.writeFileSync(cleanPdf, buildMinimalPdf('BT /F1 12 Tf 72 720 Td (Public Report [REDACTED]) Tj ET'), 'latin1');
    const cleanAudit = auditPdf(cleanPdf, ['SECRET_AADHAAR_9999']);
    check('1. Clean truly-redacted PDF passes qpdf + redaction + security', cleanAudit.overallPass, `qpdf=${cleanAudit.qpdfCheck.pass}`);

    // Case 2: Leaky fake-redacted PDF (black box drawn over intact text stream)
    const leakyPdf = path.join(tmpDir, 'leaky-fake-redacted.pdf');
    fs.writeFileSync(
      leakyPdf,
      buildMinimalPdf('BT /F1 12 Tf 72 720 Td (SECRET_AADHAAR_9999) Tj ET\n0 0 0 rg 70 715 180 20 re f'),
      'latin1'
    );
    const leakyAudit = auditPdf(leakyPdf, ['SECRET_AADHAAR_9999']);
    check(
      '2. Leaky fake-redacted PDF is CAUGHT by pdftotext + qpdf --qdf + strings',
      !leakyAudit.redactionAudit.pass && leakyAudit.redactionAudit.leaks[0]?.foundIn.length === 3,
      `foundIn=${JSON.stringify(leakyAudit.redactionAudit.leaks[0]?.foundIn || [])}`
    );

    // Case 3: Adversarial PDF with /OpenAction /JavaScript exfiltration payload
    const evilPdf = path.join(tmpDir, 'adversarial-js.pdf');
    fs.writeFileSync(
      evilPdf,
      buildMinimalPdf(
        'BT /F1 12 Tf 72 720 Td (Invoice) Tj ET',
        '/OpenAction << /S /JavaScript /JS (app.alert(1)) >> '
      ),
      'latin1'
    );
    const evilAudit = auditPdf(evilPdf, []);
    check(
      '3. Adversarial /JavaScript PDF is FLAGGED by security red-teamer',
      !evilAudit.securityAudit.pass && evilAudit.securityAudit.activePayloadFlags.includes('PDF_JAVASCRIPT'),
      `flags=${JSON.stringify(evilAudit.securityAudit.activePayloadFlags)}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nExternal PDF Validator Self-Test: ${passed}/${results.length} PASS`);
  process.exit(passed === results.length ? 0 : 1);
}

function scanRepo(rootDir) {
  const findings = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'vendor') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|mjs|html)$/i.test(entry.name)) {
        const txt = fs.readFileSync(full, 'utf8');
        if (/isEvalSupported\s*:\s*true/.test(txt)) {
          findings.push({ file: full, issue: 'isEvalSupported: true detected (must be false)' });
        }
      }
    }
  };
  walk(rootDir);
  console.log(JSON.stringify({ scanned: rootDir, findingsCount: findings.length, findings }, null, 2));
  process.exit(findings.length === 0 ? 0 : 1);
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
} else if (args.includes('--scan-repo')) {
  const dir = args[args.indexOf('--scan-repo') + 1] || '.';
  scanRepo(dir);
} else if (args.includes('--audit')) {
  const pdfPath = args[args.indexOf('--audit') + 1];
  const redIdx = args.indexOf('--redacted');
  const tokens = redIdx >= 0 && args[redIdx + 1] ? args[redIdx + 1].split(',').map((s) => s.trim()) : [];
  const res = auditPdf(pdfPath, tokens);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.overallPass ? 0 : 1);
} else {
  console.log('Usage: node scripts/external-pdf-validator.mjs --self-test | --audit <pdf> [--redacted t1,t2] | --scan-repo <dir>');
}
