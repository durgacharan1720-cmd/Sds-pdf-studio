#!/usr/bin/env node
/**
 * SDS PDF Studio — Layer 5 Blind 25-Task Benchmark Scorer
 * Validates benchmark spec and computes weighted composite scores across competitors.
 *
 * Usage:
 *   node scripts/benchmark-scorer.mjs --validate
 *   node scripts/benchmark-scorer.mjs --score <results.json>
 *
 * License: MIT
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPEC_PATH = path.join(__dirname, 'benchmark-25-tasks.json');
const spec = JSON.parse(fs.readFileSync(SPEC_PATH, 'utf8'));

function validateSpec() {
  const weightsSum = Object.values(spec.scoringWeights).reduce((a, b) => a + b, 0);
  const ids = spec.tasks.map((t) => t.id);
  const uniqueIds = new Set(ids).size;
  const ok =
    spec.tasks.length === 25 &&
    uniqueIds === 25 &&
    Math.abs(weightsSum - 1.0) < 1e-9 &&
    spec.competitors.includes('SDS PDF Studio');
  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] Benchmark Spec Validation — tasks=${spec.tasks.length}, uniqueIds=${uniqueIds}, weightsSum=${weightsSum.toFixed(2)}, competitors=${spec.competitors.length}`
  );
  process.exit(ok ? 0 : 1);
}

function scoreRun(resultsPath) {
  const run = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
  const w = spec.scoringWeights;
  const totals = {};
  for (const comp of spec.competitors) totals[comp] = { compositeSum: 0, count: 0, wins: 0 };

  for (const task of spec.tasks) {
    const entry = run.scores?.[task.id];
    if (!entry) continue;
    let bestComp = null;
    let bestScore = -1;
    for (const comp of spec.competitors) {
      const m = entry[comp];
      if (!m) continue;
      const composite =
        (m.visualFidelity || 0) * w.visualFidelity +
        (m.compressionOrOutputEfficiency || 0) * w.compressionOrOutputEfficiency +
        (m.accuracyOrOcrWer || 0) * w.accuracyOrOcrWer +
        (m.peakRamEfficiency || 0) * w.peakRamEfficiency +
        (m.wallClockSpeed || 0) * w.wallClockSpeed;
      totals[comp].compositeSum += composite;
      totals[comp].count += 1;
      if (composite > bestScore) {
        bestScore = composite;
        bestComp = comp;
      }
    }
    if (bestComp) totals[bestComp].wins += 1;
  }

  console.log('| Tool | Tasks Scored | Avg Composite (/100) | Task Wins |');
  console.log('|---|---:|---:|---:|');
  for (const [comp, stat] of Object.entries(totals)) {
    const avg = stat.count ? (stat.compositeSum / stat.count).toFixed(2) : 'N/A';
    console.log(`| ${comp} | ${stat.count} | ${avg} | ${stat.wins} |`);
  }
}

const args = process.argv.slice(2);
if (args.includes('--validate')) {
  validateSpec();
} else if (args.includes('--score')) {
  scoreRun(args[args.indexOf('--score') + 1]);
} else {
  console.log('Usage: node scripts/benchmark-scorer.mjs --validate | --score <results.json>');
}
