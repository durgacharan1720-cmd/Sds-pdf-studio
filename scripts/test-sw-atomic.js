#!/usr/bin/env node
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const swCode = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function createHarness(fetchImpl) {
  const store = new Map();
  const listeners = {};
  const cachesApi = {
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const m = store.get(name);
      return {
        async put(k, v) { m.set(typeof k === 'string' ? k : k.url, v); },
        async match(k, opts) {
          const key = typeof k === 'string' ? k : k.url;
          if (m.has(key)) return m.get(key);
          if (opts && opts.ignoreSearch) {
            const base = key.split('?')[0];
            for (const [ek, ev] of m.entries()) if (ek.split('?')[0] === base) return ev;
          }
          return undefined;
        },
        async keys() { return Array.from(m.keys()); },
        async delete(k) { return m.delete(typeof k === 'string' ? k : k.url); }
      };
    },
    async keys() { return Array.from(store.keys()); },
    async delete(name) { return store.delete(name); },
    async match(k, opts) {
      for (const name of store.keys()) {
        const hit = await (await cachesApi.open(name)).match(k, opts);
        if (hit) return hit;
      }
      return undefined;
    }
  };
  let skipWaitingCalled = false, claimCalled = false;
  const selfObj = {
    location: { href: 'https://durgacharan1720-cmd.github.io/Sds-pdf-studio/sw.js', origin: 'https://durgacharan1720-cmd.github.io' },
    addEventListener(type, fn) { listeners[type] = fn; },
    skipWaiting() { skipWaitingCalled = true; return Promise.resolve(); },
    clients: { claim() { claimCalled = true; return Promise.resolve(); } }
  };
  class FakeResp {
    constructor(body, init) {
      this.body = body;
      this.status = (init && init.status !== undefined) ? init.status : 200;
      this.ok = this.status >= 200 && this.status < 300;
      this.type = (init && init.type) || 'basic';
      this.headers = (init && init.headers) || {};
    }
    clone() { return new FakeResp(this.body, { status: this.status, type: this.type, headers: this.headers }); }
  }
  FakeResp.redirect = (u, s) => new FakeResp('', { status: s || 303 });
  const ctx = vm.createContext({
    self: selfObj, caches: cachesApi, fetch: fetchImpl, URL, Set, Promise, Response: FakeResp,
    Request: function(u) { this.url = u; this.method = 'GET'; }
  });
  vm.runInContext(swCode, ctx);
  return { store, listeners, cachesApi, FakeResp, getFlags: () => ({ skipWaitingCalled, claimCalled }) };
}

(async () => {
  // Test 1: Atomic install MUST reject if 1 shell asset returns 500, and activate MUST NOT delete old cache
  const h1 = createHarness(async (u) => {
    const url = typeof u === 'string' ? u : u.url;
    if (url.includes('sds-core.js')) return new h1.FakeResp('err', { status: 500 });
    return new h1.FakeResp('ok', { status: 200 });
  });
  await (await h1.cachesApi.open('sds-pdf-studio-shell-v9.82')).put('old', 'v982');
  await (await h1.cachesApi.open('sds-share-inbox')).put('/__sds_shared_file__', 'pdf');
  let p1; h1.listeners.install({ waitUntil(p) { p1 = p; } });
  let installRejected = false;
  try { await p1; } catch (_) { installRejected = true; }
  assert.strictEqual(installRejected, true, 'Partial install MUST reject atomically');
  let a1; h1.listeners.activate({ waitUntil(p) { a1 = p; } });
  await a1;
  assert.strictEqual(h1.store.has('sds-pdf-studio-shell-v9.82'), true, 'Old cache MUST survive failed install');
  console.log('[PASS] SW Test 1: Atomic install rejects on 500 and preserves old cache');

  // Test 2: Full install succeeds -> activate prunes old cache AND preserves sds-share-inbox
  let offline = false;
  const h2 = createHarness(async (u) => {
    if (offline) throw new TypeError('Failed to fetch');
    const url = typeof u === 'string' ? u : u.url;
    if (url.includes('cdn.tailwindcss.com')) return new h2.FakeResp('', { status: 0, type: 'opaque' });
    return new h2.FakeResp('body:' + url, { status: 200 });
  });
  await (await h2.cachesApi.open('sds-pdf-studio-shell-v9.82')).put('old', 'v982');
  await (await h2.cachesApi.open('sds-share-inbox')).put('/__sds_shared_file__', 'pdf');
  let p2; h2.listeners.install({ waitUntil(p) { p2 = p; } });
  await p2;
  let a2; h2.listeners.activate({ waitUntil(p) { a2 = p; } });
  await a2;
  assert.strictEqual(h2.store.has('sds-pdf-studio-shell-v9.82'), false, 'Old cache should be pruned after full atomic install');
  assert.strictEqual(h2.store.has('sds-share-inbox'), true, 'sds-share-inbox MUST be preserved');
  console.log('[PASS] SW Test 2: Full atomic install prunes old cache & preserves sds-share-inbox');

  // Test 3: Opaque CDN response MUST NOT be cached
  let rOpaque;
  h2.listeners.fetch({
    request: { method: 'GET', mode: 'no-cors', url: 'https://cdn.tailwindcss.com/3.4.17' },
    respondWith(p) { rOpaque = p; }, waitUntil() {}
  });
  await rOpaque;
  const cdnKeys = h2.store.has('sds-pdf-studio-cdn-v9.83') ? Array.from(h2.store.get('sds-pdf-studio-cdn-v9.83').keys()) : [];
  assert.strictEqual(cdnKeys.length, 0, 'Opaque CDN responses MUST NOT be cached');
  console.log('[PASS] SW Test 3: 0 opaque CDN responses cached');

  // Test 4: Offline fallback serves cached shell
  offline = true;
  let rOff;
  h2.listeners.fetch({
    request: { method: 'GET', mode: 'cors', url: 'https://durgacharan1720-cmd.github.io/Sds-pdf-studio/core/sds-core.js?v=v9.83' },
    respondWith(p) { rOff = p; }, waitUntil() {}
  });
  const offResp = await rOff;
  assert.strictEqual(offResp.status, 200, 'Offline shell asset MUST serve 200 from cache');
  console.log('[PASS] SW Test 4: Offline shell serves 200 from SHELL_CACHE');
})().catch(e => { console.error(e); process.exit(1); });
