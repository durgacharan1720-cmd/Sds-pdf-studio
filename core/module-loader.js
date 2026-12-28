/* === SDS PDF Studio v9.7-g — core/module-loader.js ===
 * On-demand Per-Category Lazy Module Loader, Lazy commands.json Pro Menu,
 * Global Input-Focus Shortcut Guard, and ? / Shift+? 4-Zone Dynamic Cheat Sheet.
 */
(function () {
  'use strict';
  if (window.SDSModules) return;

  const VERSION = 'v9.49';
  const MANIFEST = {};
  [["word","Word Studio","word-studio",[]],["sheet","Sheet Studio","sheet-studio",[]],["slide","Slide Studio","slide-studio",[]],["collab","Collaboration & AI Suite","collab-suite",[]],["extras","Templates, Charts & Equations","extras-suite",[]],["pdf-pro-core","PDF Pro Core & Waves 1\u20135"],["pdf-pro-primitives","PDF Core Primitives"],["pdf-pro-forms","PDF Forms, Signatures & /OCG","",["pdf-pro-primitives"]],["pdf-pro-ocr","PDF OCR, Layout & Tables","",["pdf-pro-primitives"]],["pdf-pro-security","PDF Security & Redaction","",["pdf-pro-primitives"]],["pdf-pro-a11y","PDF Accessibility (PDF/UA)","",["pdf-pro-primitives"]],["pdf-pro-diff","PDF Diff, Redline & XRef","",["pdf-pro-primitives"]],["pdf-pro-prepress","PDF Preflight & Prepress","",["pdf-pro-primitives"]],["pdf-pro-perf","PDF Streaming & iPad Perf","",["pdf-pro-primitives"]],["pdf-pro-collab","Zero-Server Live Collaboration"],["pdf-pro-indic","Indic / Anu Script & iPad Keyboard"],["pdf-pro-office","Engine Hardening & Office Parity"],["pdf-pro-flagship","Flagship Studios Batch 1"],["pdf-pro-flagship2","Flagship Studios Batch 2"],["pdf-pro-engine","Engine Hardening & Excel-365"],["pdf-pro-excel365","Excel-365 Formula Parity (+255)"],["pdf-pro-suite","Word, Slides, Sheets BI & PDF Macros"],["pdf-pro-excel365b","Excel-365 Formula Parity Batch 2 (+160)"],["pdf-pro-suite2","Academic Word, Teleprompter, Solver & AcroForm"],["pdf-pro-parity3","Long-Tail Word, Slides & Sheets Parity"],["pdf-pro-automate","PDF Automation & 530+ Formula Index"],["pdf-pro-design","Design, Diagrams & Vector Stamp Studio"],["pdf-pro-pub","E-Book, Imposition, LaTeX, Comic & Resume"],["pdf-pro-data","SQL, Stats, Fuzzy-Join, Monte Carlo & Geo-Maps"],["pdf-pro-dev","Wiki, Schema Diff, OpenAPI, Git Diff & Vault"],["pdf-pro-legal","Contract Risk, Court Bundle, Forensics & DPDP"],["pdf-pro-ops","Gantt CPM, Kanban, MoM, Form DB & Mail-Merge"],["pdf-pro-stem","CAS-Lite, Vector Diagrams, Units, Lab Fit & FSRS"],["pdf-pro-study","Bionic/RSVP, PDF/UA, Bilingual, CBT Sim & Voice"],["pdf-pro-os","4-Pane OS, BM25 Search, Vim Macros, Themes & Time-Machine"],["pdf-pro-ext","Mini-Plugins, Batch Hub, Cache Warmer, Profiler & Regression"],["pdf-pro-prepress2","CMYK Plates, PDF/X Preflight, Vector Path, Font Subset & Overprint"],["pdf-pro-acrobat","Byte-Range Reader, Incremental Save, XFA, PAdES-LTA & Action Wizard"],["pdf-pro-desktop","Desktop Mode, Hot-Folder Batch, System Fonts, Worker Pool & 1M Sheet"],["pdf-pro-desktop-gpu","WebGPU AI, 8K Blueprint Canvas, Dual-Monitor, Doc PiP & WebUSB"],["pdf-pro-word-typo","Knuth-Plass, OpenType/Liang, Baseline Grid, Float Wrap & Polish"],["pdf-pro-slides-cinema","60FPS Timeline, Morph/3D, Auto-Designer, Triggers & Video Export"],["pdf-pro-india-dtp","Legacy Indic, Shaper/ActualText, Matra Repair, ISO 15919 & DTP"],["pdf-pro-india-biz","GST BigInt/UPI, TallyPrime XML, e-Filing, SHCIL & QR Seal"],["pdf-pro-scan-print","Dewarp/Sauvola, Lossless CCITT G4 MRC, Spread Split, Imposition & TAC"],["pdf-pro-academic","LaTeX Math-SVG, BibTeX, 2-Col Journal, SI-Unit/Booktabs & Thesis PDF/A"],["pdf-pro-media","Rich-Media/VTT, Interactive Quiz, FSRS-4.5 Anki, Occlusion & Transcript"],["pdf-pro-cad-gis","ASCII DXF, Blueprint BOQ, Geodesic WGS84 GIS, UTM/GeoPDF & CAD Diff"],["pdf-pro-know-macro","Wiki-Links/Graph, BM25 Search, Safe Sheet Macros, Power-Query ETL & Vault"],["pdf-pro-enterprise-byob","BYOB S3/WebDAV Sync, Zero-Trust AES-GCM, WebRTC Leaf/Reaper, RBAC/DLP & Batch SLA"],["pdf-pro-orig-ux","Delta-Branches, Ghost-Paste, 1-Tap Rescue, Pin-Rail, Loupe & Slide Drift Heal"],["pdf-pro-orig-india-forensics","Suraksha Copy, FormFit KB/Duplex, KhulJa PDF, PayTrap UPI, TypoGraph & ChartCal"],["pdf-pro-orig-spec-doc","Margin Diff, Clause-DNA, Acronym Guard, Table-to-Formula, Citations & Fog Distiller"],["pdf-pro-orig-spec-ops","Bates-Plus Packet, Booklet Imposition, OMR Grader, Expense Ledger & Asset-Tag Sheet"],["pdf-pro-multi-sci","Beam FEA, Thermo/Psychro, Chem Stoichiometry, Biostats & WGS84 Survey"],["pdf-pro-multi-pro","Quant Finance, EOQ/M/M/1 Queue, RF/Acoustics, HVAC/Solar PV & CIDR/SRE"],["pdf-pro-multi-spec-eng","Fluids/Pumps, 3-Phase PF/Cable, PID/Bode & Materials Fatigue"],["pdf-pro-multi-spec-dom","Pharmacokinetics, Agronomy/NPK, ESG Scope 1-3 & WCAG/CMYK TAC"],["sds-mode-host","Unified Mode Workbench Host (Engineer / Business / Project)"],["biz-payroll-2026","Business Mode: People, Tax (2 packs)"],["biz-tax-captable","Business Mode: Tax, Board (2 packs)"],["proj-script-prompter","Project Mode: Hub, Script (2 packs)"],["proj-pack-rights","Project Mode: Assets, Publish (2 packs)"],["eng-core-ee","Engineer Mode: Calc, Circuit, CAD, Dev (8 packs)"],["eng-systems","Engineer Mode: Calc, Circuit, CAD, Signals, Dev, Labs (6 packs)"],["eng-specialists","Engineer Mode: Calc, Circuit, CAD, Signals, Dev, Labs (14 packs)"],["eng-frontier","Engineer Mode: Calc, Circuit, CAD, Signals, Dev, Labs (16 packs)"],["biz-money-ops","Business Mode: Money, CRM, Stock, People, Board (9 packs)"],["proj-studio-media","Project Mode: Studio, Board, Assets, Publish (7 packs)"],["heavy-bigdata-sql","Standard Mode: Sheets, Dev, Board (3 packs)"],["heavy-creative-pack","Standard Mode: PDF, Slides, Board, Assets (5 packs)"],["auto-v942-power-utils","Cross-Mode Power Utilities: QR/Code128, FFT, GSTIN/FX & SMPTE EDL"],["opt-v942-resilience-ux","Ultra-Hard File Resilience, OOXML Guard & v9.39/v9.40 Hardening"],["auto-v943-domain-engines","Cross-Mode Domain Engines: SHA-256/Merkle, ISO 286/GD&T, EMI/XIRR & Optics/Storage"],["opt-v943-v942audit-ux","v9.42 Cross-Audit Hardening & 1-Click Smart File Preflight UX"],["coord-v944-pro-engines","Forensic Diff, MNA Circuit Solver, DCF/Monte Carlo & CPM/PERT Gantt"],["opt-v944-pdf-engine-ux","Byte-Level PDF Repair, Privacy Sanitizer, Page-Tree Auditor & 1-Click Triage"],["opt-v944-office-mega-harden","Streaming OOXML Inspector, XLSX Formula Auditor, DOCX/PPTX Isolator & Batch Queue"],["auto-v944-std-pdf-automation","PDF AcroForm Inspector, Batch Bates/Watermark Planner & Forensic PII Redactor"],["auto-v944-eng-control-fea","2D Truss/Beam FEA Stiffness Solver & Routh-Hurwitz / RK4 PID Simulator"],["auto-v944-biz-proj-ops","Exact BigInt Double-Entry Ledger, SaaS Cohort LTV/CAC & SRT/VTT Chapter Syncer"],["opt-v945-v943audit-render-ux","v9.43 Hardening & Virtualized Page Grid / Tile-LRU Render Governor"],["opt-v945-a11y-mobile-workflows","Fuzzy Command Palette, Shortcut Auditor, Offline Draft Recovery & Mobile A11y"],["auto-v945-std-crypto-tables","Pure-JS AES-GCM/PBKDF2/HKDF/JWT Vault & Multi-Page PDF Table Extractor/Profiler"],["auto-v945-eng-thermo-fluids","IAPWS-IF97 Steam/Psychrometrics/HVAC & Darcy-Weisbach/Moody/NPSH/Orifice Solver"],["auto-v945-biz-proj-analytics","Multi-Warehouse EOQ/ABC-XYZ, GSTR-2B/HSN BigInt Recon & WCAG 2.2/APCA Palette"],["opt-v946-whitebox-v944-audit","v9.44 White-Box Audit & 9 Live Runtime Bug Patches"],["opt-v946-export-print-worker-ux","Print/PDF Preflight, 45s Blob Lifecycle Guard, Worker Pool & Export UX"],["opt-v947-ocr-scan-pipeline-ux","Phone-Scan Deskew, Adaptive Sauvola Binarizer, CCITT G4 MRC & 1-Click Fix"],["opt-v947-forms-annot-sync-ux","Bounded Undo Stack, True-Redact Verifier, Form Mask Navigator & UX Panel"],["auto-v946-std-regex-regexdiff","Thompson-NFA Linear-Time Regex Extractor & PDF Bookmark/TOC Builder"],["auto-v946-eng-geo-optics","WGS-84 Vincenty Geodesic/Ellipsoidal Area/UTM & ABCD Optical Bench + Fresnel"],["auto-v946-biz-proj-pricing","Indian TDS/TCS & Advance Tax BigInt, SaaS/Agency Pricing & Storyboard Lighting SVG"],["opt-v948-pwa-offline-sync-ux","PWA Quota LRU Pruner, Workspace Backup Bundle & 3-Way Drive Sync UX"],["opt-v948-tables-charts-export-ux","BOM/Delimiter Table Detector, Streaming CSV, OWASP Sanitizer & Wide Paginator"],["auto-v947-std-qr-barcode-vector","Offline QR Vector SVG (ISO 18004), UPI/vCard/Wi-Fi, Code128/EAN-13 & Label Sheets"],["auto-v947-eng-dsp-rf-antenna","FIR/IIR Butterworth Digital Filter Designer, RF Link/Fresnel & Microstrip/Antenna"],["auto-v947-biz-proj-legal-hr","India CTC Payroll & FY26-27 Tax BigInt, Contract Risk Scorer, SEO JSON-LD & Sitemap"],["opt-v949-whitebox-v945-audit","v9.45 White-Box Audit & 9 Live Runtime Bug Patches"],["opt-v949-touch-gesture-perf-ux","Pinch-Zoom Physics, Stylus Ink Smoothing & Touch Page-Reorder UX"],["opt-v950-whitebox-v946-audit","v9.46 White-Box Audit & 8 Live Runtime Bug Patches"],["opt-v950-search-compare-ux","Sub-10ms Trigram PDF Search, Indic NFC & Myers Revision Diff UX"],["auto-v948-std-markdown-epub-pack","CommonMark/GFM-to-Print-HTML, EPUB 3.0 Packager, BibTeX/RIS & APA/IEEE/MLA Citations"],["auto-v948-eng-chem-stoich-kinetics","Exact BigInt-RREF Chemical Balancer, Acid-Base Titration pH, Kinetics & Van der Waals"],["auto-v948-biz-proj-supply-gantt","Two-Phase Simplex LP, VAM Transportation, EOQ/ABC-XYZ, PERT/CPM & Monte-Carlo Gantt"],["opt-v951-whitebox-v947-audit","v9.47 White-Box Audit & 8 Live Runtime Patches (2 CRITICAL)"],["opt-v951-batch-memory-recovery-ux","Multi-File Batch Queue, iPad OOM Governor & Crash Checkpoint Recovery UX"],["coord-v949-frontier-engines","Booklet Imposition, Leak-Trace Watermark, QR/RKF45, Black-Scholes & CIEDE2000 LUT"],["auto-v949-std-diagnostics-pdf-audit","Zero-PII Sanitized Diagnostics, PDF Preflight, True-Redaction & /JS Threat Scanner"],["auto-v949-eng-biz-reliability-risk","Weibull Reliability/MTBF, System RBD, VaR/CVaR, Portfolio Correlation & Stress Lab"]].forEach(function (r) {
    MANIFEST[r[0]] = { src: './modules/' + (r[2] || r[0]) + '.js?v=' + VERSION, label: r[1], deps: r[3] || [] };
  });

  const loaded = new Set();
  const inflight = new Map();

  // Global Input-Focus Shortcut Guard: prevents single-key shortcuts (?, etc.) while typing
  function SDSIsTypingTarget(el) {
    const t = el || document.activeElement;
    if (!t || t === document.body || t === document.documentElement) return false;
    const tag = (t.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (t.isContentEditable) return true;
    if (typeof t.closest === 'function' && t.closest('[contenteditable="true"], [contenteditable=""], .sds-code-editor')) return true;
    return false;
  }
  window.SDSIsTypingTarget = SDSIsTypingTarget;

  // Detect active workspace tab dynamically
  function getActiveStudioTab() {
    const isVis = (id) => {
      const el = document.getElementById(id);
      if (!el) return false;
      return !el.classList.contains('hidden') && el.style.display !== 'none' && el.offsetParent !== null;
    };
    if (isVis('s3WordStage') || isVis('s3WordEditor')) return 'word';
    if (isVis('s5SheetStage') || isVis('s5GridWrap')) return 'sheet';
    if (isVis('s7SlideStage') || isVis('s7CanvasWrap')) return 'slide';
    return 'pdf';
  }
  window.SDSGetActiveTab = getActiveStudioTab;

  // Late-load DOMContentLoaded safety shim
  let lateLoadDepth = 0;
  const origDocAddListener = document.addEventListener.bind(document);
  document.addEventListener = function (type, listener, options) {
    if (lateLoadDepth > 0 && type === 'DOMContentLoaded' && document.readyState !== 'loading' && typeof listener === 'function') {
      queueMicrotask(() => {
        try { listener.call(document, new Event('DOMContentLoaded')); } catch (err) { console.warn('[SDSModules] Late DCL error:', err); }
      });
      return;
    }
    return origDocAddListener(type, listener, options);
  };

  function showSubtleToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('opacity-0', 'pointer-events-none');
    clearTimeout(window.__sdsModToastT);
    window.__sdsModToastT = setTimeout(() => el.classList.add('opacity-0', 'pointer-events-none'), 2200);
  }
  function showOfflineRetryBanner(label, retryFn) {
    let b = document.getElementById('sdsModRetryBanner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'sdsModRetryBanner';
      b.setAttribute('role', 'alert');
      b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:14px;z-index:99998;max-width:480px;margin:0 auto;background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:10px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 12px 30px rgba(0,0,0,0.45);font-size:13px;';
      document.body.appendChild(b);
    }
    b.textContent = '';
    const msg = document.createElement('span');
    msg.textContent = 'Offline or flaky network: could not load ' + label + '.';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:6px;shrink:0;';
    const rBtn = document.createElement('button');
    rBtn.id = 'sdsModRetryBtn';
    rBtn.type = 'button';
    rBtn.textContent = 'Retry';
    rBtn.style.cssText = 'min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #3b82f6;background:#2563eb;color:#fff;font-weight:700;cursor:pointer;';
    rBtn.addEventListener('click', () => {
      b.remove();
      if (typeof retryFn === 'function') retryFn();
    });
    const dBtn = document.createElement('button');
    dBtn.type = 'button';
    dBtn.textContent = '×';
    dBtn.setAttribute('aria-label', 'Dismiss');
    dBtn.style.cssText = 'min-width:40px;min-height:40px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font-size:16px;cursor:pointer;';
    dBtn.addEventListener('click', () => b.remove());
    actions.appendChild(rBtn);
    actions.appendChild(dBtn);
    b.appendChild(msg);
    b.appendChild(actions);
  }


  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      lateLoadDepth++;
      let settled = false;
      const done = (ok, err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        setTimeout(() => { lateLoadDepth = Math.max(0, lateLoadDepth - 1); }, 0);
        if (ok) resolve(true); else reject(err);
      };
      const timer = setTimeout(() => {
        try { s.remove(); } catch (_) {}
        done(false, new Error('Timeout loading module: ' + src));
      }, 15000);
      s.onload = () => done(true);
      s.onerror = () => { s.remove(); done(false, new Error('Failed to load module: ' + src)); };
      document.body.appendChild(s);
    });
  }

  let commandsPromise = null;
  let commandsCatalog = [];

  async function loadCommandsCatalog() {
    if (commandsCatalog.length) return commandsCatalog;
    if (commandsPromise) return commandsPromise;
    commandsPromise = fetch('./commands.json?v=' + VERSION)
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => {
        const list = (data && Array.isArray(data.commands)) ? data.commands : [];
        commandsCatalog = list;
        if (window.SDSCmd && typeof window.SDSCmd.registerMany === 'function') {
          window.SDSCmd.registerMany(list.map((c) => {
            const def = {
              id: c.id,
              label: c.label,
              category: c.category || 'Pro Studio',
              tab: c.tab || 'all',
              keywords: c.keywords || '',
              module: c.module || undefined
            };
            if (Array.isArray(c.globalApi) && c.globalApi.length === 2) {
              const [objName, fnName] = c.globalApi;
              const argVal = c.arg;
              def.run = () => {
                const host = window[objName];
                if (host && typeof host[fnName] === 'function') {
                  return argVal !== null && argVal !== undefined ? host[fnName](argVal) : host[fnName]();
                }
                return false;
              };
            }
            return def;
          }));
        }
        renderProMenuGrid('');
        if (window.SDSBus) window.SDSBus.emit('commands:ready', { count: list.length });
        return list;
      })
      .catch((err) => {
        commandsPromise = null;
        console.warn('[SDSModules] commands.json load failed:', err);
        const host = document.getElementById('sdsProMenuLazyHost');
        if (host) {
          host.textContent = '';
          const r = document.createElement('button');
          r.type = 'button';
          r.className = 'col-span-2 min-h-[40px] px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold';
          r.textContent = 'Offline — Retry loading Pro Suite';
          r.addEventListener('click', () => loadCommandsCatalog());
          host.appendChild(r);
        }
        return [];
      });
    return commandsPromise;
  }

  function renderProMenuGrid(filterText) {
    const host = document.getElementById('sdsProMenuLazyHost');
    if (!host) return;
    const badge = document.getElementById('sdsProMenuCountBadge');
    const q = String(filterText || '').trim().toLowerCase();
    const filtered = !q ? commandsCatalog : commandsCatalog.filter((c) =>
      (c.shortLabel || '').toLowerCase().includes(q) ||
      (c.label || '').toLowerCase().includes(q) ||
      (c.category || '').toLowerCase().includes(q) ||
      (c.keywords || '').toLowerCase().includes(q)
    );
    if (badge) badge.textContent = filtered.length + '/' + commandsCatalog.length;
    host.setAttribute('data-lazy-commands', 'ready');
    host.textContent = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'col-span-2 px-2 py-3 text-center text-xs text-slate-500';
      empty.textContent = 'No matching Pro tools.';
      host.appendChild(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    filtered.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-sds-r1-cmd', c.id);
      btn.className = (c.span2 ? 'col-span-2 ' : '') + 'min-h-[40px] px-2 py-1.5 rounded-lg text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1.5';
      const ico = document.createElement('span');
      ico.setAttribute('aria-hidden', 'true');
      ico.textContent = c.icon || '⚡';
      const txt = document.createElement('span');
      txt.className = 'truncate';
      txt.textContent = c.shortLabel || c.label;
      btn.appendChild(ico);
      btn.appendChild(txt);
      frag.appendChild(btn);
    });
    host.appendChild(frag);
  }

  const SDSModules = {
    version: VERSION,
    manifest: MANIFEST,
    isLoaded(key) {
      const k = (key === 'pdf' || key === 'pdf-pro') ? 'pdf-pro-core' : key;
      return loaded.has(k);
    },
    getLoaded() { return Array.from(loaded); },
    getCommands() { return commandsCatalog.slice(); },
    ensureCommands: loadCommandsCatalog,
    async ensure(key, opts) {
      if (key === 'pdf' || key === 'pdf-pro') key = 'pdf-pro-core';
      const entry = MANIFEST[key];
      if (!entry) return false;
      if (loaded.has(key)) return true;
      if (inflight.has(key)) return inflight.get(key);

      // Resolve declared dependencies first (e.g. pdf-pro-primitives)
      if (Array.isArray(entry.deps) && entry.deps.length) {
        for (const dep of entry.deps) {
          await this.ensure(dep, opts);
        }
      }

      const silent = !!(opts && opts.silent);
      let toastTimer = null;
      if (!silent) {
        toastTimer = setTimeout(() => showSubtleToast('Loading ' + entry.label + '…'), 140);
      }
      if (window.SDSBus) window.SDSBus.emit('module:loading', { key, label: entry.label });

      const p = loadScript(entry.src)
        .then(() => {
          clearTimeout(toastTimer);
          loaded.add(key);
          inflight.delete(key);
          if (window.SDSBus) window.SDSBus.emit('module:ready', { key, label: entry.label });
          return true;
        })
        .catch((err) => {
          clearTimeout(toastTimer);
          inflight.delete(key);
          if (!silent) {
            showSubtleToast('Could not load ' + entry.label + ' (offline?)');
            showOfflineRetryBanner(entry.label, () => SDSModules.ensure(key, opts).catch(() => {}));
          }
          if (window.SDSBus) window.SDSBus.emit('module:error', { key, error: err });
          throw err;
        });

      inflight.set(key, p);
      return p;
    },
    async ensureAll(opts) {
      for (const k of Object.keys(MANIFEST)) {
        try { await this.ensure(k, opts); } catch (_) {}
      }
    },
    async ensureForFilename(filename) {
      const ext = String(filename || '').split('.').pop().toLowerCase();
      if (['doc', 'docx', 'rtf', 'odt', 'md', 'txt'].includes(ext)) return this.ensure('word');
      if (['xls', 'xlsx', 'csv', 'tsv', 'ods'].includes(ext)) return this.ensure('sheet');
      if (['ppt', 'pptx', 'odp'].includes(ext)) return this.ensure('slide');
      return true;
    }
  };

  // Click-intercept & replay for studio entry buttons before modules warm up
  const TRIGGER_MAP = {
    s3ModeWordBtn: 'word',
    s3EmptyNewWordBtn: 'word',
    s3MoreNewWordBtn: 'word',
    s5ModeSheetBtn: 'sheet',
    s7ModeSlidesBtn: 'slide'
  };

  const pendingReplay = new Set();
  document.addEventListener('click', (e) => {
    const target = e.target && e.target.closest ? e.target.closest('button, [data-sds-module]') : null;
    if (!target) return;
    if (target.id === 's2MoreMenuBtn') {
      loadCommandsCatalog();
      return;
    }
    if (target.id === 'sdsCheatSheetTopBtn') {
      const pop = document.getElementById('s2MoreMenuPopover');
      if (pop) pop.classList.add('hidden');
      openUniversalOrFallbackCheatSheet();
      return;
    }
    if (target.id === 'powerStudioTopBtn') {
      const psM = document.getElementById('powerStudioModal');
      if (psM && psM.classList.contains('hidden')) {
        if (typeof window.openPowerStudio === 'function') {
          window.openPowerStudio('forms');
        } else {
          psM.classList.remove('hidden');
        }
      }
      return;
    }
    if (target.id === 'sdsRealDeviceSelfCheckBtn') {
      e.preventDefault();
      e.stopPropagation();
      const pop = document.getElementById('s2MoreMenuPopover');
      if (pop) pop.classList.add('hidden');
      SDSModules.ensure('pdf-pro-perf').then(() => {
        if (window.SDSRealDeviceCheck && typeof window.SDSRealDeviceCheck.open === 'function') {
          window.SDSRealDeviceCheck.open();
        }
      }).catch((err) => {
        if (typeof showModRetryBanner === 'function') showModRetryBanner('pdf-pro-perf', () => SDSModules.ensure('pdf-pro-perf'));
        else console.error('Self-Check load failed:', err);
      });
      return;
    }
    const modKey = target.getAttribute('data-sds-module') || TRIGGER_MAP[target.id];
    if (!modKey || loaded.has(modKey)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const replayKey = modKey + ':' + (target.id || target.getAttribute('data-sds-r1-launch') || 'btn');
    if (pendingReplay.has(replayKey)) return;
    pendingReplay.add(replayKey);
    SDSModules.ensure(modKey).then(() => {
      pendingReplay.delete(replayKey);
      setTimeout(() => { target.click(); }, 30);
    }).catch(() => { pendingReplay.delete(replayKey); });
  }, true);

  // Filter input inside More Menu
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'sdsProMenuFilter') {
      renderProMenuGrid(e.target.value);
    }
  });

  // Lazy-opener proxies
  const LAZY_OPENERS = {
    __sdsV73Open: 'word',
    __sdsV76Open: 'word',
    __sdsV81Open: 'word',
    __sdsV83Open: 'sheet',
    __sdsV74Open: 'slide',
    __sdsV84Open: 'slide',
    __sdsV75Open: 'collab',
    __sdsV82Open: 'collab',
    __sdsV77Open: 'pdf-pro-core',
    __sdsV85Open: 'pdf-pro-core'
  };
  for (const [fnName, modKey] of Object.entries(LAZY_OPENERS)) {
    if (typeof window[fnName] !== 'function') {
      const proxy = function (...args) {
        return SDSModules.ensure(modKey).then(() => {
          if (typeof window[fnName] === 'function' && window[fnName] !== proxy) {
            return window[fnName].apply(this, args);
          }
        });
      };
      proxy.__isSdsLazyProxy = true;
      window[fnName] = proxy;
    }
  }

  // Bridge Adapters: connect Template Gallery, Chart Builder, and LaTeX Editor into live Studios
  window.__sdsWordApplyTemplate = async function (tpl) {
    await SDSModules.ensure('word');
    const wordBtn = document.getElementById('s3ModeWordBtn');
    if (wordBtn) wordBtn.click();
    await new Promise((r) => setTimeout(r, 80));
    const ed = document.getElementById('s3WordEditor');
    if (!ed) return false;
    ed.innerHTML = tpl.html || ('<h1>' + (tpl.name || 'Document') + '</h1>');
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  };

  window.__sdsSheetApplyTemplate = async function (tpl) {
    await SDSModules.ensure('sheet');
    const sheetBtn = document.getElementById('s5ModeSheetBtn');
    if (sheetBtn) sheetBtn.click();
    await new Promise((r) => setTimeout(r, 80));
    const s5 = window.__sdsV6S5;
    if (!s5 || !tpl.rows || !tpl.rows.length) return false;
    const wb = typeof s5.getWorkbook === 'function' ? s5.getWorkbook() : (s5.workbook || s5.wb);
    const sh = wb && wb.sheets && wb.sheets[wb.activeSheetIdx || 0];
    if (!sh) return false;
    sh.cells = sh.cells || {};
    for (let r = 0; r < tpl.rows.length; r++) {
      const row = tpl.rows[r];
      for (let c = 0; c < row.length; c++) {
        const colLetter = String.fromCharCode(65 + c);
        const key = colLetter + (r + 1);
        const val = row[c];
        sh.cells[key] = typeof val === 'string' && val.startsWith('=') ? { raw: val, f: val } : { raw: String(val ?? ''), v: val };
      }
    }
    if (typeof s5.recalcAndRender === 'function') s5.recalcAndRender();
    else if (typeof s5.renderVirtualGrid === 'function') s5.renderVirtualGrid();
    return true;
  };

  window.__sdsSlideApplyTemplate = async function (tpl) {
    await SDSModules.ensure('slide');
    const slideBtn = document.getElementById('s7ModeSlidesBtn');
    if (slideBtn) slideBtn.click();
    await new Promise((r) => setTimeout(r, 80));
    const s7 = window.__sdsV6S7;
    if (!s7 || typeof s7.activeDeck !== 'function' || !tpl.slides || !tpl.slides.length) return false;
    const dk = s7.activeDeck();
    if (!dk) return false;
    dk.slides = tpl.slides.map((sl, i) => ({
      id: 'tpl_sl_' + Date.now() + '_' + i,
      bg: sl.bg || '#ffffff',
      notes: sl.notes || '',
      elements: [
        { id: 'tpl_t_' + i, type: 'text', x: 80, y: 70, w: 1120, h: 110, text: sl.title || '', fontSize: 42, bold: true, color: sl.color || '#0f172a' },
        { id: 'tpl_b_' + i, type: 'text', x: 80, y: 210, w: 1120, h: 420, text: String(sl.body || '').replace(/<[^>]+>/g, '\n').trim(), fontSize: 22, color: sl.color || '#334155' }
      ]
    }));
    if (typeof s7.renderAll === 'function') s7.renderAll();
    if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
    return true;
  };

  if (window.SDSBus) {
    window.SDSBus.on('chart:insert', async (payload) => {
      if (!payload || !payload.dataUrl) return;
      if (payload.target === 'word') {
        await SDSModules.ensure('word');
        const btn = document.getElementById('s3ModeWordBtn');
        if (btn) btn.click();
        setTimeout(() => {
          const ed = document.getElementById('s3WordEditor');
          if (ed) {
            const fig = document.createElement('figure');
            fig.style.cssText = 'margin:14px 0;text-align:center;';
            const img = document.createElement('img');
            img.src = payload.dataUrl;
            img.alt = payload.title || 'Chart';
            img.style.cssText = 'max-width:100%;height:auto;border-radius:6px;';
            fig.appendChild(img);
            ed.appendChild(fig);
            ed.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }, 80);
      } else if (payload.target === 'slides') {
        await SDSModules.ensure('slide');
        const btn = document.getElementById('s7ModeSlidesBtn');
        if (btn) btn.click();
        setTimeout(() => {
          const s7 = window.__sdsV6S7;
          const sl = s7 && typeof s7.activeSlide === 'function' ? s7.activeSlide() : null;
          if (sl && Array.isArray(sl.elements)) {
            sl.elements.push({ id: 'chart_' + Date.now(), type: 'image', src: payload.dataUrl, x: 180, y: 120, w: 920, h: 480 });
            if (typeof s7.renderAll === 'function') s7.renderAll();
            if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
          }
        }, 80);
      }
    });

    window.SDSBus.on('math:insert', async (payload) => {
      if (!payload || (!payload.html && !payload.latex)) return;
      if (payload.target === 'word') {
        await SDSModules.ensure('word');
        const btn = document.getElementById('s3ModeWordBtn');
        if (btn) btn.click();
        setTimeout(() => {
          const ed = document.getElementById('s3WordEditor');
          if (ed) {
            const span = document.createElement('div');
            span.className = 'sds-math-block';
            span.style.cssText = 'margin:10px 0;padding:8px 12px;background:#f8fafc;border-radius:6px;overflow-x:auto;';
            span.innerHTML = payload.html || payload.latex;
            ed.appendChild(span);
            ed.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }, 80);
      } else if (payload.target === 'slides') {
        await SDSModules.ensure('slide');
        const btn = document.getElementById('s7ModeSlidesBtn');
        if (btn) btn.click();
        setTimeout(() => {
          const s7 = window.__sdsV6S7;
          const sl = s7 && typeof s7.activeSlide === 'function' ? s7.activeSlide() : null;
          if (sl && Array.isArray(sl.elements)) {
            sl.elements.push({ id: 'math_' + Date.now(), type: 'text', x: 140, y: 260, w: 1000, h: 120, text: payload.latex || '', fontSize: 28, color: '#0f172a' });
            if (typeof s7.renderAll === 'function') s7.renderAll();
            if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
          }
        }, 80);
      }
    });
  }

  // Wire touch-friendly More Menu v9 Pro launchers directly (loads commands.json if needed)
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('[data-sds-r1-cmd]') : null;
    if (!btn) return;
    const cmdId = btn.getAttribute('data-sds-r1-cmd');
    const pop = document.getElementById('s2MoreMenuPopover');
    if (pop) pop.classList.add('hidden');
    if (window.SDSCmd && cmdId) {
      loadCommandsCatalog().then(() => window.SDSCmd.run(cmdId)).catch(() => {});
    }
  });

  // =========================================================================
  // ? / Shift+? 4-Zone Dynamic Tab-Aware Cheat Sheet (Wave 9 UX Upgrade)
  // =========================================================================
  const TAB_DATA = {
    pdf: {
      title: 'PDF Studio Mode',
      shortcuts: [
        ['Ctrl+K', 'Canonical Command Palette (81+ Pro Tools)'],
        ['?', 'Toggle Dynamic Tab-Aware Cheat Sheet'],
        ['Ctrl+V', 'Paste PDF / ZIP / Image directly'],
        ['Esc', 'Close active modal or cancel pick mode']
      ],
      chips: [
        { label: 'fx:BATES(0001)', value: 'fx:BATES(0001)' },
        { label: 'fx:REDACT(SSN)', value: 'fx:REDACT(SSN)' },
        { label: 'fx:PREFLIGHT(PDFA2B)', value: 'fx:PREFLIGHT(PDFA2B)' },
        { label: 'fx:PAGE_RANGE(1-5)', value: 'fx:PAGE_RANGE(1-5)' },
        { label: 'fx:OCR(eng)', value: 'fx:OCR(eng)' }
      ]
    },
    word: {
      title: 'Word Studio Mode',
      shortcuts: [
        ['Ctrl+K', 'Command Palette & Word Pro Tools'],
        ['?', 'Toggle Dynamic Cheat Sheet'],
        ['Ctrl+B / I / U', 'Bold, Italic, Underline'],
        ['Esc', 'Close active dialog']
      ],
      chips: [
        { label: 'fx:TOC()', value: 'fx:TOC()' },
        { label: 'fx:CITE(APA)', value: 'fx:CITE(APA)' },
        { label: 'fx:WORDCOUNT()', value: 'fx:WORDCOUNT()' },
        { label: 'fx:DATE_ISO()', value: 'fx:DATE_ISO()' }
      ]
    },
    sheet: {
      title: 'Sheet Studio Mode',
      shortcuts: [
        ['Ctrl+K', 'Command Palette & Sheet Pivot / Solver'],
        ['?', 'Toggle Dynamic Cheat Sheet'],
        ['Enter / Tab', 'Commit cell & move selection'],
        ['Esc', 'Cancel formula edit']
      ],
      chips: [
        { label: 'fx:SUM(A1:A10)', value: '=SUM(A1:A10)' },
        { label: 'fx:AVERAGE(B1:B10)', value: '=AVERAGE(B1:B10)' },
        { label: 'fx:XLOOKUP(A2,D:D,E:E)', value: '=XLOOKUP(A2,D:D,E:E)' },
        { label: 'fx:IF(A1>0,"OK","Check")', value: '=IF(A1>0,"OK","Check")' }
      ]
    },
    slide: {
      title: 'Slide Studio Mode',
      shortcuts: [
        ['Ctrl+K', 'Command Palette & Slide Master'],
        ['?', 'Toggle Dynamic Cheat Sheet'],
        ['Esc', 'Close modal / exit presenter']
      ],
      chips: [
        { label: 'fx:SLIDE_NUM()', value: 'fx:SLIDE_NUM()' },
        { label: 'fx:WCAG_CHECK()', value: 'fx:WCAG_CHECK()' },
        { label: 'fx:HANDOUT(2x2)', value: 'fx:HANDOUT(2x2)' }
      ]
    }
  };

  function evalFxPreview(expr) {
    const s = String(expr || '').trim();
    if (!s) return 'Type or tap an fx: chip to preview live output.';
    const up = s.toUpperCase();
    const today = new Date().toISOString().slice(0, 10);
    if (up.includes('BATES(')) {
      const m = s.match(/BATES\(([^)]*)\)/i);
      const start = (m && m[1]) ? m[1].trim() : '0001';
      return 'Preview: EXH-' + start + ', EXH-' + String((parseInt(start, 10) || 1) + 1).padStart(start.length, '0') + ' …';
    }
    if (up.includes('REDACT(')) return 'Preview: True vector glyph & stream purge pattern -> ' + s;
    if (up.includes('PREFLIGHT(')) return 'Preview: PDF/A compliance profile ready -> ' + s;
    if (up.includes('PAGE_RANGE(')) return 'Preview: Selected page subset -> ' + s;
    if (up.includes('OCR(')) return 'Preview: Offline Canvas2D + searchable text layer -> ' + s;
    if (up.includes('DATE_ISO')) return 'Preview: ' + today;
    if (up.includes('SUM(')) return 'Preview: Formula ' + (s.startsWith('=') ? s : '=' + s.replace(/^fx:/i, '')) + ' -> numeric range sum';
    if (up.includes('AVERAGE(')) return 'Preview: Formula ' + (s.startsWith('=') ? s : '=' + s.replace(/^fx:/i, '')) + ' -> arithmetic mean';
    if (up.includes('XLOOKUP(')) return 'Preview: Formula ' + (s.startsWith('=') ? s : '=' + s.replace(/^fx:/i, '')) + ' -> exact lookup';
    if (up.includes('IF(')) return 'Preview: Conditional expression -> ' + s;
    if (up.includes('TOC(')) return 'Preview: Auto-generated H1–H3 Table of Contents block';
    if (up.includes('WCAG_CHECK')) return 'Preview: Contrast ratio audit (>= 4.5:1 AA normal text)';
    return 'Preview: Ready to insert -> ' + s;
  }

  function insertChipValue(val) {
    const tab = getActiveStudioTab();
    if (tab === 'word') {
      const ed = document.getElementById('s3WordEditor');
      if (ed) {
        const p = document.createElement('p');
        p.textContent = val;
        ed.appendChild(p);
        ed.dispatchEvent(new Event('input', { bubbles: true }));
        showSubtleToast('Inserted into Word Studio: ' + val);
        return;
      }
    }
    if (tab === 'sheet') {
      const fbar = document.getElementById('s5FormulaInput') || document.querySelector('#s5SheetStage input[type="text"]');
      if (fbar) {
        fbar.value = val;
        fbar.dispatchEvent(new Event('input', { bubbles: true }));
        showSubtleToast('Inserted into Sheet formula bar: ' + val);
        return;
      }
    }
    const cpInput = document.getElementById('cmdPaletteInput');
    if (cpInput) {
      cpInput.value = val.replace(/^fx:/i, '');
      cpInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    showSubtleToast('Chip ready: ' + val);
  }

  function ensureCheatSheetModal() {
    let modal = document.getElementById('sdsCheatSheetModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'sdsCheatSheetModal';
    modal.className = 'hidden fixed inset-0 z-[9995] bg-slate-900/50 flex items-center justify-center p-3';
    modal.innerHTML =
      '<div role="dialog" aria-modal="true" aria-label="Dynamic Tab-Aware Cheat Sheet" ' +
      'class="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden" ' +
      'style="max-height: calc(var(--sds-vvh, 100dvh) - 24px);">' +
        '<div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">' +
          '<div class="flex items-center gap-2 min-w-0">' +
            '<span class="text-base" aria-hidden="true">⌨️</span>' +
            '<h2 id="sdsCsTitle" class="text-sm font-bold text-slate-900 truncate">Dynamic Cheat Sheet</h2>' +
            '<span id="sdsCsTabBadge" class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-700">PDF</span>' +
          '</div>' +
          '<button id="sdsCsCloseBtn" type="button" class="min-h-[40px] min-w-[40px] px-3 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200">Close</button>' +
        '</div>' +
        '<div class="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">' +
          '<section class="p-3 rounded-xl border border-slate-200 bg-slate-50/70">' +
            '<h3 class="font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px]">1. Active Mode Shortcuts</h3>' +
            '<div id="sdsCsZone1" class="space-y-1.5"></div>' +
          '</section>' +
          '<section class="p-3 rounded-xl border border-slate-200 bg-slate-50/70">' +
            '<h3 class="font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px]">2. Live fx: Preview</h3>' +
            '<input id="sdsCsFxInput" type="text" placeholder="Try fx:BATES(0001) or fx:SUM(A1:A10)" class="w-full min-h-[40px] px-2.5 py-1.5 text-base md:text-xs rounded-lg border border-slate-300 bg-white text-slate-900 mb-2" />' +
            '<div id="sdsCsFxPreview" class="p-2 rounded-lg bg-indigo-50 text-indigo-900 font-mono text-[11px] break-words"></div>' +
          '</section>' +
          '<section class="p-3 rounded-xl border border-slate-200 bg-slate-50/70">' +
            '<h3 class="font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px]">3. Click-to-Insert Chips</h3>' +
            '<div id="sdsCsZone3" class="flex flex-wrap gap-1.5"></div>' +
          '</section>' +
          '<section class="p-3 rounded-xl border border-slate-200 bg-slate-50/70">' +
            '<h3 class="font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px]">4. Top Ranked Tools</h3>' +
            '<div id="sdsCsZone4" class="space-y-1"></div>' +
          '</section>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    const closeBtn = modal.querySelector('#sdsCsCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    const fxIn = modal.querySelector('#sdsCsFxInput');
    const fxOut = modal.querySelector('#sdsCsFxPreview');
    if (fxIn && fxOut) {
      fxIn.addEventListener('input', () => { fxOut.textContent = evalFxPreview(fxIn.value); });
    }
    return modal;
  }

  async function openCheatSheet() {
    const modal = ensureCheatSheetModal();
    const tab = getActiveStudioTab();
    const info = TAB_DATA[tab] || TAB_DATA.pdf;
    modal.querySelector('#sdsCsTitle').textContent = 'Dynamic Cheat Sheet — ' + info.title;
    modal.querySelector('#sdsCsTabBadge').textContent = tab.toUpperCase();

    // Zone 1: Shortcuts
    const z1 = modal.querySelector('#sdsCsZone1');
    z1.textContent = '';
    info.shortcuts.forEach(([k, desc]) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 py-1 border-b border-slate-200/70 last:border-0';
      const dEl = document.createElement('span');
      dEl.className = 'text-slate-700';
      dEl.textContent = desc;
      const kEl = document.createElement('kbd');
      kEl.className = 'px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px] text-slate-800 shrink-0';
      kEl.textContent = k;
      row.appendChild(dEl);
      row.appendChild(kEl);
      z1.appendChild(row);
    });

    // Zone 2: Live fx: Preview
    const fxIn = modal.querySelector('#sdsCsFxInput');
    const fxOut = modal.querySelector('#sdsCsFxPreview');
    const defaultFx = info.chips[0] ? info.chips[0].value : 'fx:BATES(0001)';
    if (fxIn) fxIn.value = defaultFx;
    if (fxOut) fxOut.textContent = evalFxPreview(defaultFx);

    // Zone 3: Click-to-Insert Chips
    const z3 = modal.querySelector('#sdsCsZone3');
    z3.textContent = '';
    info.chips.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-mono text-[11px] hover:bg-indigo-50';
      b.textContent = ch.label;
      b.addEventListener('click', () => {
        if (fxIn) fxIn.value = ch.value;
        if (fxOut) fxOut.textContent = evalFxPreview(ch.value);
        insertChipValue(ch.value);
      });
      z3.appendChild(b);
    });

    // Zone 4: Top Ranked Tools from lazy commands.json
    const z4 = modal.querySelector('#sdsCsZone4');
    z4.textContent = 'Loading tools…';
    modal.classList.remove('hidden');
    const list = await loadCommandsCatalog();
    z4.textContent = '';
    const ranked = list.filter((c) => c.tab === tab || c.tab === 'all').slice(0, 6);
    ranked.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-left flex items-center justify-between gap-2';
      const l = document.createElement('span');
      l.className = 'truncate font-medium text-slate-800';
      l.textContent = (c.icon ? c.icon + ' ' : '') + (c.shortLabel || c.label);
      const tag = document.createElement('span');
      tag.className = 'text-[10px] text-slate-500 shrink-0';
      tag.textContent = c.category || 'Pro';
      b.appendChild(l);
      b.appendChild(tag);
      b.addEventListener('click', () => {
        modal.classList.add('hidden');
        if (window.SDSCmd) window.SDSCmd.run(c.id).catch(() => {});
      });
      z4.appendChild(b);
    });
  }
  function openUniversalOrFallbackCheatSheet() {
    if (window.SDSUniversalCheatSheet && typeof window.SDSUniversalCheatSheet.open === 'function') {
      return window.SDSUniversalCheatSheet.open();
    }
    SDSModules.ensure('pdf-pro-core').then(() => {
      if (window.SDSUniversalCheatSheet && typeof window.SDSUniversalCheatSheet.open === 'function') {
        window.SDSUniversalCheatSheet.open();
      } else {
        openUniversalOrFallbackCheatSheet();
      }
    }).catch(() => openCheatSheet());
  }
  window.SDSOpenCheatSheet = openUniversalOrFallbackCheatSheet;

  // Global ? / Shift+? listener with strict Input-Focus Shortcut Guard
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const cs = document.getElementById('sdsCheatSheetModal');
      if (cs && !cs.classList.contains('hidden')) {
        cs.classList.add('hidden');
        return;
      }
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?' || (e.shiftKey && e.code === 'Slash')) {
      if (SDSIsTypingTarget(e.target)) return;
      e.preventDefault();
      const cs = document.getElementById('sdsCheatSheetModal');
      if (cs && !cs.classList.contains('hidden')) {
        cs.classList.add('hidden');
      } else {
        openCheatSheet();
      }
    }
  });

  window.SDSModules = SDSModules;

  // Unified End-of-Scrollbar Mode Switcher (0 KB cold-boot mode tax: lazy-loads sds-mode-host only on non-Standard mode)
  (function initModeSwitcher() {
    const sel = document.getElementById('sdsStudioModeSelect');
    if (!sel) return;
    const applyMode = (mode) => {
      if (mode === 'Standard') {
        try { localStorage.setItem('sds_studio_mode', 'Standard'); } catch (_) {}
        if (window.SDSModeHost) window.SDSModeHost.setMode('Standard');
        else {
          const bar = document.getElementById('sdsModeTabBar');
          if (bar) { bar.classList.add('hidden'); bar.textContent = ''; }
        }
        return;
      }
      SDSModules.ensure('sds-mode-host').then(() => {
        if (window.SDSModeHost) window.SDSModeHost.setMode(mode);
      }).catch(() => {});
    };
    sel.addEventListener('change', () => applyMode(sel.value));
    try {
      const saved = localStorage.getItem('sds_studio_mode');
      if (saved && saved !== 'Standard' && ['Engineer', 'Business', 'Project'].includes(saved)) {
        sel.value = saved;
        applyMode(saved);
      }
    } catch (_) {}
  })();

})();
