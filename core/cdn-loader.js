/* === SDS PDF Studio v9.0-r1 — core/cdn-loader.js ===
 * On-demand, license-safe, version-pinned CDN Loader for Round 1-3 Pro libraries.
 * Avoids AGPL MuPDF, proprietary HyperFormula 4.0, and frozen SheetJS 0.18.5.
 */
(function () {
  'use strict';
  if (window.SDSCdn) return;

  const REGISTRY = {
    cantooPdfLib: {
      type: 'script',
      global: 'PDFLib',
      urls: [
        'https://cdn.jsdelivr.net/npm/@cantoo/pdf-lib@2.5.2/dist/pdf-lib.min.js',
        'https://unpkg.com/@cantoo/pdf-lib@2.5.2/dist/pdf-lib.min.js'
      ]
    },
    xlsx: {
      type: 'script',
      global: 'XLSX',
      urls: [
        'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'
      ]
    },
    docx: {
      type: 'script',
      global: 'docx',
      urls: [
        'https://cdn.jsdelivr.net/npm/docx@9.2.0/dist/index.iife.js',
        'https://unpkg.com/docx@9.2.0/dist/index.iife.js'
      ]
    },
    pptxgenjs: {
      type: 'script',
      global: 'PptxGenJS',
      urls: [
        'https://cdn.jsdelivr.net/npm/pptxgenjs@4.0.1/dist/pptxgen.bundle.js',
        'https://unpkg.com/pptxgenjs@4.0.1/dist/pptxgen.bundle.js'
      ]
    },
    chartjs: {
      type: 'script',
      global: 'Chart',
      urls: [
        'https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js',
        'https://unpkg.com/chart.js@4.4.7/dist/chart.umd.js'
      ]
    },
    katex: {
      type: 'script',
      global: 'katex',
      css: 'https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css',
      urls: [
        'https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.21/katex.min.js'
      ]
    },
    tesseract: {
      type: 'script',
      global: 'Tesseract',
      urls: [
        'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
        'https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js'
      ]
    },
    docScanner: {
      type: 'esm',
      urls: [
        'https://cdn.jsdelivr.net/npm/@quannqit/doc-scanner@0.2.3/+esm'
      ]
    },
    pdfToDocx: {
      type: 'esm',
      urls: [
        'https://cdn.jsdelivr.net/npm/pdf-to-docx-browser@0.2.1/+esm'
      ]
    },
    yjs: {
      type: 'esm',
      urls: [
        'https://cdn.jsdelivr.net/npm/yjs@13.6.24/+esm'
      ]
    }
  };

  const inflight = new Map();

  function loadCss(href) {
    if (!href || document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onerror = () => { try { link.remove(); } catch (_) {} };
    document.head.appendChild(link);
  }

  function injectScript(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.crossOrigin = 'anonymous';
      const timer = setTimeout(() => { s.remove(); reject(new Error('Timeout: ' + url)); }, timeoutMs || 15000);
      s.onload = () => { clearTimeout(timer); resolve(true); };
      s.onerror = () => { clearTimeout(timer); s.remove(); reject(new Error('Failed: ' + url)); };
      document.head.appendChild(s);
    });
  }

  const SDSCdn = {
    registry: REGISTRY,
    async load(key) {
      const entry = REGISTRY[key];
      if (!entry) throw new Error('Unknown CDN library: ' + key);
      const alreadyReady = key === 'cantooPdfLib'
        ? !!(window.PDFLib && window.PDFLib.PDFDocument && typeof window.PDFLib.PDFDocument.prototype.encrypt === 'function')
        : !!(entry.global && window[entry.global]);
      if (entry.type === 'script' && alreadyReady) {
        if (entry.css) loadCss(entry.css);
        return window[entry.global];
      }
      if (inflight.has(key)) return inflight.get(key);

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('Offline: cannot fetch ' + key + ' from CDN');
      }

      const promise = (async () => {
        if (window.SDSBus) window.SDSBus.emit('cdn:loading', { key });
        if (entry.css) loadCss(entry.css);
        let lastErr = null;
        for (const url of entry.urls) {
          try {
            if (entry.type === 'esm') {
              const mod = await Promise.race([
                import(/* webpackIgnore: true */ url),
                new Promise((_, rej) => setTimeout(() => rej(new Error('ESM timeout: ' + url)), 12000))
              ]);
              if (!mod) throw new Error('Empty ESM module: ' + url);
              if (window.SDSBus) window.SDSBus.emit('cdn:ready', { key, url });
              return mod;
            } else {
              await injectScript(url, 12000);
              if (entry.global && !window[entry.global]) {
                throw new Error('Global ' + entry.global + ' missing after loading ' + url);
              }
              const val = entry.global ? window[entry.global] : true;
              if (window.SDSBus) window.SDSBus.emit('cdn:ready', { key, url });
              return val;
            }
          } catch (err) {
            lastErr = err;
          }
        }
        inflight.delete(key);
        if (window.SDSBus) window.SDSBus.emit('cdn:error', { key, error: lastErr });
        throw lastErr || new Error('Failed to load ' + key);
      })();

      inflight.set(key, promise);
      return promise;
    }
  };

  window.SDSCdn = SDSCdn;
})();
