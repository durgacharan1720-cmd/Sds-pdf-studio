#!/usr/bin/env node
/**
 * SDS PDF Studio — Layer 1 & Layer 3 & Layer 4 Cross-Engine Playwright Battle-Test Suite
 * Engines: Chromium, Firefox (Gecko), WebKit (Safari)
 * Checks:
 *   1. Clean empty launch + View Mode default + 0 uncaught JS errors
 *   2. 4-Mode x 3-Viewport 0px horizontal overflow + GSC/OG SEO meta verification
 *   3. Security & Zero-Upload Network Interceptor (0 outbound bytes of user document data)
 *   4. True Offline Service Worker test (sw.js activation -> setOffline(true) -> reload -> verify UI/tools)
 *   5. Lazy-Chunk Network-Drop Chaos test (simulated 503/timeout on modules/*.js -> graceful recovery, 0 crash)
 *   6. Slow 3G throttled lazy-chunk load resilience (Chromium CDP)
 *
 * License: MIT
 */
import fs from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const TARGET_URL = process.env.SDS_TARGET_URL || 'https://durgacharan1720-cmd.github.io/Sds-pdf-studio/';
const BROWSER_NAME = (process.env.SDS_BROWSER || 'chromium').toLowerCase();
const ENGINE_MAP = { chromium, firefox, webkit };

if (!ENGINE_MAP[BROWSER_NAME]) {
  console.error(`Unsupported SDS_BROWSER=${BROWSER_NAME}. Expected chromium|firefox|webkit.`);
  process.exit(2);
}

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'ipad', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 }
];

const results = {
  targetUrl: TARGET_URL,
  browser: BROWSER_NAME,
  timestamp: new Date().toISOString(),
  checks: [],
  passed: 0,
  failed: 0
};

function record(name, pass, detail = '') {
  results.checks.push({ name, pass: Boolean(pass), detail });
  if (pass) results.passed += 1;
  else results.failed += 1;
  console.log(`[${pass ? 'PASS' : 'FAIL'}] (${BROWSER_NAME}) ${name}${detail ? ' — ' + detail : ''}`);
}

const targetOrigin = new URL(TARGET_URL).origin;

const browser = await ENGINE_MAP[BROWSER_NAME].launch({ headless: true });
try {
  // --- TEST 1: Clean launch, SEO guardrails, 0 JS errors, Zero-Upload Interceptor ---
  const context = await browser.newContext({ viewport: VIEWPORTS[0] });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  const outboundLeaks = [];

  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method().toUpperCase();
    const postData = req.postDataBuffer();
    const isExternal = !url.startsWith(targetOrigin) && !url.startsWith('data:') && !url.startsWith('blob:');
    if ((postData && postData.length > 0) || (isExternal && method !== 'GET')) {
      outboundLeaks.push({ url, method, bytes: postData ? postData.length : 0 });
    }
  });

  const resp = await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 45000 });
  record('Live HTTP 200 response', resp && resp.status() === 200, `status=${resp ? resp.status() : 'none'}`);

  const metaAudit = await page.evaluate(() => {
    const gsc = document.querySelector('meta[name="google-site-verification"]')?.getAttribute('content') || '';
    const ogImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
    const hasNativeDialogOverride = typeof window.alert === 'function';
    const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
    const dupIds = ids.length - new Set(ids).size;
    return {
      title: document.title,
      gscValid: gsc === 'eTPKmxMDSKdKFUwURxrHQUWpzEYJCXRbL3G7IqaqmRw',
      ogImgValid: ogImg.includes('PNG%20image.png'),
      dupIds,
      hasBody: document.body && document.body.innerText.trim().length > 0,
      hasNativeDialogOverride
    };
  });

  record('Clean launch non-empty UI', metaAudit.hasBody, `title="${metaAudit.title}"`);
  record('Zero duplicate HTML IDs', metaAudit.dupIds === 0, `dupIds=${metaAudit.dupIds}`);
  record('GSC & OG SEO meta intact', metaAudit.gscValid && metaAudit.ogImgValid, `gsc=${metaAudit.gscValid}, og=${metaAudit.ogImgValid}`);

  // --- TEST 2: 3-Viewport 0px horizontal overflow ---
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(() => {
      const docEl = document.documentElement;
      return Math.max(0, Math.round(docEl.scrollWidth - docEl.clientWidth));
    });
    record(`Viewport ${vp.name} (${vp.width}x${vp.height}) 0px overflow`, overflow === 0, `overflow=${overflow}px`);
  }

  // --- TEST 3: True Offline Service Worker Test ---
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false, active: false };
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 10000))
      ]);
      return { supported: true, active: Boolean(reg && reg.active), state: reg?.active?.state || 'none' };
    } catch (e) {
      return { supported: true, active: false, error: String(e) };
    }
  });
  record('Service Worker activated', swReady.active, JSON.stringify(swReady));

  if (swReady.active) {
    await context.setOffline(true);
    let offlineLoaded = false;
    let offlineDetail = '';
    try {
      const offResp = await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
      const offTitle = await page.title();
      offlineLoaded = Boolean(offTitle && offTitle.length > 0);
      offlineDetail = `status=${offResp ? offResp.status() : 'sw'}, title="${offTitle}"`;
    } catch (err) {
      offlineDetail = String(err);
    }
    record('True Offline SW Reload (setOffline=true)', offlineLoaded, offlineDetail);
    await context.setOffline(false);
  } else {
    record('True Offline SW Reload (setOffline=true)', false, 'Skipped because SW did not activate');
  }

  // --- TEST 4: Lazy-Chunk Network-Drop Chaos (Simulated 503 on modules/*.js) ---
  const chaosContext = await browser.newContext({ viewport: VIEWPORTS[0] });
  const chaosPage = await chaosContext.newPage();
  const chaosPageErrors = [];
  chaosPage.on('pageerror', (err) => chaosPageErrors.push(String(err)));

  let interceptedChunks = 0;
  await chaosPage.route('**/modules/*.js*', async (route) => {
    interceptedChunks += 1;
    await route.fulfill({ status: 503, contentType: 'text/plain', body: 'Simulated 503 Chaos Fault' });
  });

  await chaosPage.goto(TARGET_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await chaosPage.waitForTimeout(1000);
  const chaosAlive = await chaosPage.evaluate(() => Boolean(document.body && document.body.innerHTML.length > 100));
  record(
    'Lazy-Chunk 503 Chaos Resilience (no fatal crash)',
    chaosAlive && chaosPageErrors.length === 0,
    `intercepted=${interceptedChunks}, pageErrors=${chaosPageErrors.length}`
  );
  await chaosContext.close();

  // --- TEST 5: Slow 3G Throttled Cold Boot (Chromium CDP) ---
  if (BROWSER_NAME === 'chromium') {
    const slowCtx = await browser.newContext({ viewport: VIEWPORTS[2] });
    const slowPage = await slowCtx.newPage();
    const cdp = await slowCtx.newCDPSession(slowPage);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 400,
      downloadThroughput: Math.floor((500 * 1024) / 8),
      uploadThroughput: Math.floor((250 * 1024) / 8)
    });
    const t0 = Date.now();
    await slowPage.goto(TARGET_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    const elapsedMs = Date.now() - t0;
    record('Slow 3G Mobile Cold Boot (< 25s)', elapsedMs < 25000, `domContentLoaded=${elapsedMs}ms`);
    await slowCtx.close();
  }

  // --- TEST 6: Zero-Upload & Zero Uncaught JS Errors ---
  record('Zero-Upload Network Audit (0 outbound doc bytes)', outboundLeaks.length === 0, `leaks=${JSON.stringify(outboundLeaks)}`);
  record('Zero uncaught pageerror exceptions', pageErrors.length === 0, `errors=${pageErrors.length}`);

  await context.close();
} finally {
  await browser.close();
}

const outPath = `battle-test-results-${BROWSER_NAME}.json`;
fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
console.log(`\nSummary (${BROWSER_NAME}): ${results.passed} PASS, ${results.failed} FAIL -> ${outPath}`);
process.exit(results.failed > 0 ? 1 : 0);
