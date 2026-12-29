/* === SDS PDF Studio v9.0-r1 — core/store.js ===
 * Safe IndexedDB + OPFS Store, Safari 7-Day ITP Storage Guard, and iPadOS 16.7MP Canvas Memory Guard.
 */
(function () {
  'use strict';
  if (window.SDSStore && window.SDSCanvasGuard) return;

  const DB_NAME = 'sds_pdf_studio_v9';
  const DB_VER = 1;
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { dbPromise = null; reject(req.error); };
      } catch (err) {
        dbPromise = null;
        reject(err);
      }
    });
    return dbPromise;
  }

  const SDSStore = {
    async put(storeName, value) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(value);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    },
    async get(storeName, key) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    },
    async remove(storeName, key) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    },
    async getOpfsDir() {
      if (!navigator.storage || typeof navigator.storage.getDirectory !== 'function') return null;
      try { return await navigator.storage.getDirectory(); } catch (_) { return null; }
    },
    async checkPersistence() {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
      const ua = navigator.userAgent || '';
      const isWebKitSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|Edg/i.test(ua);
      let persisted = false;
      try {
        if (navigator.storage && navigator.storage.persisted) {
          persisted = await navigator.storage.persisted();
          if (!persisted && navigator.storage.persist) {
            persisted = await navigator.storage.persist();
          }
        }
      } catch (_) {}
      const riskSevenDayEviction = isWebKitSafari && !isStandalone && !persisted;
      if (window.SDSBus) {
        window.SDSBus.emit('store:persistence', { isStandalone, isWebKitSafari, persisted, riskSevenDayEviction });
      }
      return { isStandalone, isWebKitSafari, persisted, riskSevenDayEviction };
    }
  };

  // Safari / iPadOS Canvas Memory Guard: 16.7 MP single-canvas limit & ~220 MB pool LRU
  const MAX_CANVAS_PIXELS = 16000000; // safe margin below 16,777,216 (4096x4096)
  const MAX_POOL_BYTES = 220 * 1024 * 1024;
  const activeCanvases = new Map();

  const SDSCanvasGuard = {
    MAX_CANVAS_PIXELS,
    MAX_POOL_BYTES,
    stats() {
      let totalBytes = 0;
      for (const e of activeCanvases.values()) totalBytes += (e && e.bytes) || 0;
      return { count: activeCanvases.size, totalBytes, maxPoolBytes: MAX_POOL_BYTES, maxCanvasPixels: MAX_CANVAS_PIXELS };
    },
    releaseAll() {
      let released = 0;
      for (const [k, e] of activeCanvases) {
        if (e && e.canvas) {
          try { e.canvas.width = 0; e.canvas.height = 0; } catch (_) {}
        }
        activeCanvases.delete(k);
        released++;
      }
      return released;
    },
    clampSize(cssW, cssH, dpr) {
      const ratio = Math.max(1, dpr || window.devicePixelRatio || 1);
      let w = Math.max(1, Math.round(cssW * ratio));
      let h = Math.max(1, Math.round(cssH * ratio));
      const pixels = w * h;
      if (pixels > MAX_CANVAS_PIXELS) {
        const shrink = Math.sqrt(MAX_CANVAS_PIXELS / pixels);
        w = Math.max(1, Math.floor(w * shrink));
        h = Math.max(1, Math.floor(h * shrink));
        return { width: w, height: h, scale: ratio * shrink, clamped: true };
      }
      return { width: w, height: h, scale: ratio, clamped: false };
    },
    track(key, canvas) {
      if (!canvas) return;
      const prev = activeCanvases.get(key);
      if (prev && prev.canvas && prev.canvas !== canvas) {
        try { prev.canvas.width = 0; prev.canvas.height = 0; } catch (_) {}
      }
      const bytes = (canvas.width || 0) * (canvas.height || 0) * 4;
      activeCanvases.delete(key);
      activeCanvases.set(key, { canvas, bytes, ts: Date.now() });
      this.enforceBudget();
    },
    release(key) {
      const entry = activeCanvases.get(key);
      if (entry && entry.canvas) {
        entry.canvas.width = 0;
        entry.canvas.height = 0;
      }
      activeCanvases.delete(key);
    },
    enforceBudget() {
      let total = 0;
      for (const e of activeCanvases.values()) total += e.bytes;
      for (const [k, e] of activeCanvases) {
        if (total <= MAX_POOL_BYTES) break;
        if (e.canvas) { e.canvas.width = 0; e.canvas.height = 0; }
        total -= e.bytes;
        activeCanvases.delete(k);
      }
    }
  };

  window.SDSStore = SDSStore;
  window.SDSCanvasGuard = SDSCanvasGuard;
  // Run non-blocking persistence check after idle
  setTimeout(() => { SDSStore.checkPersistence().catch(() => {}); }, 2500);
})();
