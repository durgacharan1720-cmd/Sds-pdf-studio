/* === SDS PDF Studio v9.0-r3 — core/ipad-pwa.js === */
/* === SDS PDF Studio v9.0-r2 — r1_10_ipad_pwa.js ===
 * Round 1 iPadOS PWA Hardening & Diagnostics Module:
 *  - Non-blocking Safari 7-Day ITP Storage Warning Banner (sessionStorage dismissal)
 *  - Live Storage, Cache & Module Diagnostics Modal (storage estimate, SDSModules, SW cache, clear non-doc caches)
 *  - VisualViewport 100dvh iPad keyboard-resize guard (--sds-vvh CSS var)
 *  - Safe window.__sdsSafeSpeak(text, opts) wrapper stripping '<' and '>' for iOS 26 WebKit TTS wedge bug
 *  - Command bus registration via window.SDSCmd.registerMany(...)
 */
(function () {
  'use strict';

  const MODULE_VERSION = 'v9.0-r2';
  const ITP_DISMISS_KEY = 'r1Pwa_itpBannerDismissed';
  const STYLE_ID = 'r1Pwa_styles';
  const BANNER_ID = 'r1Pwa_itpBanner';
  const OVERLAY_ID = 'r1Pwa_diagOverlay';
  const MODAL_ID = 'r1Pwa_diagModal';
  const KB_SHRINK_THRESHOLD_PX = 120;

  if (window.__sdsR1IpadPwa) return;

  const state = {
    lastPersistence: null,
    bannerDismissed: false,
    modalOpen: false,
    confirmingClear: false,
    warming: false,
    clearing: false,
    moduleFilter: 'all',
    lastEstimate: null,
    lastCaches: [],
    lastSwInfo: null,
    lastUpdated: null,
    statusMessage: '',
    statusKind: 'info',
    unsubs: []
  };

  try {
    state.bannerDismissed = window.sessionStorage.getItem(ITP_DISMISS_KEY) === '1';
  } catch (_) {
    state.bannerDismissed = false;
  }

  /* -------------------- DOM-ready guard helper -------------------- */
  function onDomReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  /* -------------------- Formatting & safety helpers -------------------- */
  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return 'N/A';
    if (n === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const idx = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
    const val = n / Math.pow(1024, idx);
    return (idx === 0 ? Math.round(val) : val.toFixed(val >= 100 ? 0 : val >= 10 ? 1 : 2)) + ' ' + units[idx];
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isDocumentCacheName(name) {
    const lower = String(name || '').toLowerCase();
    return (
      lower.includes('doc') ||
      lower.includes('user-file') ||
      lower.includes('opfs') ||
      lower.includes('indexeddb') ||
      lower.includes('sds-vault') ||
      lower.includes('sds_pdf_studio_v9')
    );
  }

  function sanitizeSpeakText(text) {
    // Strip angle brackets to prevent the iOS 26 WebKit speechSynthesis wedge bug.
    return String(text == null ? '' : text)
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* -------------------- Safe TTS Wrapper -------------------- */
  function safeSpeak(text, opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const clean = sanitizeSpeakText(text);
    if (!clean) return false;
    if (typeof window.speechSynthesis === 'undefined' || typeof window.SpeechSynthesisUtterance === 'undefined') {
      return false;
    }
    try {
      const synth = window.speechSynthesis;
      if (options.cancel !== false && (synth.speaking || synth.pending)) {
        synth.cancel();
      }
      if (synth.paused && typeof synth.resume === 'function') {
        synth.resume();
      }
      const utter = new window.SpeechSynthesisUtterance(clean);
      if (options.lang) utter.lang = String(options.lang);
      if (typeof options.rate === 'number' && Number.isFinite(options.rate)) {
        utter.rate = Math.min(4, Math.max(0.1, options.rate));
      }
      if (typeof options.pitch === 'number' && Number.isFinite(options.pitch)) {
        utter.pitch = Math.min(2, Math.max(0, options.pitch));
      }
      if (typeof options.volume === 'number' && Number.isFinite(options.volume)) {
        utter.volume = Math.min(1, Math.max(0, options.volume));
      }
      if (options.voice) utter.voice = options.voice;
      if (typeof options.onStart === 'function') utter.onstart = options.onStart;
      if (typeof options.onEnd === 'function') utter.onend = options.onEnd;
      if (typeof options.onError === 'function') utter.onerror = options.onError;
      synth.speak(utter);
      return true;
    } catch (err) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[r1Pwa] safeSpeak error:', err);
      }
      return false;
    }
  }

  window.__sdsSafeSpeak = safeSpeak;

  /* -------------------- VisualViewport 100dvh guard -------------------- */
  let vvhRaf = 0;

  function applyViewportVar() {
    vvhRaf = 0;
    const root = document.documentElement;
    if (!root || !root.style) return;
    const vv = window.visualViewport;
    const height = vv && Number.isFinite(vv.height) && vv.height > 0 ? Math.round(vv.height) : window.innerHeight;
    if (Number.isFinite(height) && height > 0) {
      root.style.setProperty('--sds-vvh', height + 'px');
    }
    const kbOpen = vv ? Math.max(0, window.innerHeight - vv.height) > KB_SHRINK_THRESHOLD_PX : false;
    if (kbOpen) {
      root.setAttribute('data-sds-kb-open', '1');
    } else {
      root.removeAttribute('data-sds-kb-open');
    }
  }

  function scheduleViewportVar() {
    if (vvhRaf) return;
    if (typeof window.requestAnimationFrame === 'function') {
      vvhRaf = window.requestAnimationFrame(applyViewportVar);
    } else {
      applyViewportVar();
    }
  }

  function mountViewportGuard() {
    applyViewportVar();
    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
      window.visualViewport.addEventListener('resize', scheduleViewportVar, { passive: true });
      window.visualViewport.addEventListener('scroll', scheduleViewportVar, { passive: true });
    }
    window.addEventListener('resize', scheduleViewportVar, { passive: true });
    window.addEventListener('orientationchange', scheduleViewportVar, { passive: true });
  }

  /* -------------------- Styles (no blur, >=40px tap targets, <=14px selects) -------------------- */
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      :root { --sds-vvh: 100dvh; }

      #${BANNER_ID} {
        position: fixed;
        left: 12px;
        right: 12px;
        bottom: max(12px, env(safe-area-inset-bottom, 0px));
        z-index: 9400;
        max-width: 720px;
        margin: 0 auto;
        background: #1e2430;
        color: #f3f6fb;
        border: 1px solid #3a465c;
        border-radius: 12px;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
        padding: 12px 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.4;
      }
      #${BANNER_ID} .r1Pwa_bannerRow {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      #${BANNER_ID} .r1Pwa_bannerBody {
        flex: 1 1 280px;
        min-width: 0;
      }
      #${BANNER_ID} .r1Pwa_bannerTitle {
        font-weight: 600;
        font-size: 13.5px;
        color: #ffd580;
        margin: 0 0 4px 0;
      }
      #${BANNER_ID} .r1Pwa_bannerSteps {
        margin: 6px 0 0 0;
        padding-left: 18px;
        color: #d6deeb;
        font-size: 12.5px;
      }
      #${BANNER_ID} .r1Pwa_bannerSteps li {
        margin: 2px 0;
      }
      #${BANNER_ID} .r1Pwa_bannerActions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      #${OVERLAY_ID} {
        position: fixed;
        inset: 0;
        height: var(--sds-vvh, 100dvh);
        z-index: 100050;
        background: rgba(12, 16, 24, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));
        box-sizing: border-box;
      }
      #${MODAL_ID} {
        width: 100%;
        max-width: 680px;
        max-height: calc(var(--sds-vvh, 100dvh) - 24px);
        display: flex;
        flex-direction: column;
        background: #141923;
        color: #eef2f8;
        border: 1px solid #2e384b;
        border-radius: 14px;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.48);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.45;
        overflow: hidden;
      }
      #${MODAL_ID} .r1Pwa_header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 16px;
        border-bottom: 1px solid #283142;
        background: #19202d;
        flex-shrink: 0;
      }
      #${MODAL_ID} .r1Pwa_title {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        color: #ffffff;
      }
      #${MODAL_ID} .r1Pwa_subtitle {
        font-size: 11.5px;
        color: #9aa7bd;
        margin-top: 2px;
      }
      #${MODAL_ID} .r1Pwa_scroll {
        padding: 14px 16px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      #${MODAL_ID} .r1Pwa_card {
        background: #1b2230;
        border: 1px solid #2c3648;
        border-radius: 10px;
        padding: 12px;
      }
      #${MODAL_ID} .r1Pwa_cardHead {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
        flex-wrap: wrap;
      }
      #${MODAL_ID} .r1Pwa_cardTitle {
        margin: 0;
        font-size: 13px;
        font-weight: 600;
        color: #e2e8f5;
      }
      #${MODAL_ID} .r1Pwa_kvGrid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        gap: 8px;
      }
      #${MODAL_ID} .r1Pwa_kv {
        background: #131822;
        border: 1px solid #252e3f;
        border-radius: 8px;
        padding: 8px 10px;
      }
      #${MODAL_ID} .r1Pwa_kvLabel {
        font-size: 11px;
        color: #8f9db5;
      }
      #${MODAL_ID} .r1Pwa_kvVal {
        font-size: 13.5px;
        font-weight: 600;
        color: #f3f6fb;
        margin-top: 2px;
        word-break: break-word;
      }
      #${MODAL_ID} .r1Pwa_barTrack {
        height: 8px;
        border-radius: 999px;
        background: #0f131b;
        border: 1px solid #263042;
        overflow: hidden;
        margin-top: 10px;
      }
      #${MODAL_ID} .r1Pwa_barFill {
        height: 100%;
        background: #4f8cff;
        width: 0%;
        transition: width 160ms ease;
      }
      #${MODAL_ID} .r1Pwa_modList {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      #${MODAL_ID} .r1Pwa_modItem {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 8px;
        background: #131822;
        border: 1px solid #252e3f;
      }
      #${MODAL_ID} .r1Pwa_badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.02em;
      }
      #${MODAL_ID} .r1Pwa_badgeOk {
        background: #143627;
        color: #7ee2b8;
        border: 1px solid #225c42;
      }
      #${MODAL_ID} .r1Pwa_badgeWarn {
        background: #3d2c14;
        color: #ffd580;
        border: 1px solid #6b4c1f;
      }
      #${MODAL_ID} .r1Pwa_badgeMuted {
        background: #232a38;
        color: #a7b4c9;
        border: 1px solid #353f52;
      }
      #${MODAL_ID} .r1Pwa_select {
        font-size: 12.5px;
        line-height: 1.2;
        background: #121721;
        color: #e6ecf5;
        border: 1px solid #334057;
        border-radius: 8px;
        padding: 0 10px;
        min-height: 40px;
        max-height: 40px;
      }
      #${MODAL_ID} .r1Pwa_actions,
      #${MODAL_ID} .r1Pwa_footer {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      #${MODAL_ID} .r1Pwa_footer {
        justify-content: space-between;
        padding: 12px 16px;
        border-top: 1px solid #283142;
        background: #19202d;
        flex-shrink: 0;
      }
      #${MODAL_ID} .r1Pwa_status {
        font-size: 12px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid #2d384c;
        background: #131822;
        color: #d6deeb;
      }
      #${MODAL_ID} .r1Pwa_statusOk {
        border-color: #225c42;
        background: #102a1f;
        color: #9bf0cb;
      }
      #${MODAL_ID} .r1Pwa_statusWarn {
        border-color: #6b4c1f;
        background: #2e210e;
        color: #ffe09e;
      }
      #${MODAL_ID} .r1Pwa_statusErr {
        border-color: #702d34;
        background: #2e1518;
        color: #ffb3ba;
      }
      #${MODAL_ID} .r1Pwa_confirmBar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 8px;
        padding: 8px 10px;
        border-radius: 8px;
        background: #2e1c14;
        border: 1px solid #754229;
        color: #ffd7ba;
        font-size: 12px;
      }
      #${MODAL_ID} .r1Pwa_cacheList {
        margin: 8px 0 0 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      #${MODAL_ID} .r1Pwa_cacheItem {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 9px;
        background: #131822;
        border: 1px solid #252e3f;
        border-radius: 7px;
        font-size: 12px;
      }
      .r1Pwa_btn {
        min-height: 40px;
        min-width: 40px;
        padding: 0 13px;
        border-radius: 8px;
        border: 1px solid #39465e;
        background: #232c3d;
        color: #f3f6fb;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        box-sizing: border-box;
        touch-action: manipulation;
      }
      .r1Pwa_btn:hover:not(:disabled) {
        background: #2d384d;
      }
      .r1Pwa_btn:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .r1Pwa_btnPrimary {
        background: #2c62d6;
        border-color: #4678e8;
        color: #ffffff;
      }
      .r1Pwa_btnPrimary:hover:not(:disabled) {
        background: #366ee6;
      }
      .r1Pwa_btnDanger {
        background: #6b252c;
        border-color: #8f343d;
        color: #ffecef;
      }
      .r1Pwa_btnDanger:hover:not(:disabled) {
        background: #802d36;
      }
      .r1Pwa_btnGhost {
        background: transparent;
        border-color: #39465e;
        color: #d6deeb;
      }
      .r1Pwa_btnClose {
        padding: 0;
        font-size: 18px;
        line-height: 1;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  /* -------------------- Safari 7-Day ITP Warning Banner -------------------- */
  function dismissItpBanner() {
    state.bannerDismissed = true;
    try {
      window.sessionStorage.setItem(ITP_DISMISS_KEY, '1');
    } catch (_) {}
    const el = document.getElementById(BANNER_ID);
    if (el) el.remove();
  }

  function showItpBanner(force) {
    if (!force && state.bannerDismissed) return false;
    onDomReady(() => {
      ensureStyles();
      if (document.getElementById(BANNER_ID)) return;
      const banner = document.createElement('aside');
      banner.id = BANNER_ID;
      banner.setAttribute('role', 'status');
      banner.setAttribute('aria-live', 'polite');
      banner.innerHTML = `
        <div class="r1Pwa_bannerRow">
          <div class="r1Pwa_bannerBody">
            <p class="r1Pwa_bannerTitle">Safari Storage Notice (7-Day Eviction Risk)</p>
            <div>Your browser may clear local app data after 7 days of inactivity unless installed to your Home Screen.</div>
            <ol class="r1Pwa_bannerSteps">
              <li>Tap the <strong>Share</strong> icon in Safari's toolbar.</li>
              <li>Scroll and select <strong>Add to Home Screen</strong>.</li>
              <li>Reopen SDS PDF Studio from your Home Screen icon for persistent offline storage.</li>
            </ol>
          </div>
          <div class="r1Pwa_bannerActions">
            <button type="button" id="r1Pwa_bannerDiagBtn" class="r1Pwa_btn r1Pwa_btnPrimary">Diagnostics</button>
            <button type="button" id="r1Pwa_bannerDismissBtn" class="r1Pwa_btn r1Pwa_btnGhost r1Pwa_btnClose" aria-label="Dismiss storage notice">&times;</button>
          </div>
        </div>
      `;
      const diagBtn = banner.querySelector('#r1Pwa_bannerDiagBtn');
      const dismissBtn = banner.querySelector('#r1Pwa_bannerDismissBtn');
      if (diagBtn) diagBtn.addEventListener('click', () => openDiagnostics());
      if (dismissBtn) dismissBtn.addEventListener('click', () => dismissItpBanner());
      document.body.appendChild(banner);
    });
    return true;
  }

  function handlePersistenceEvent(payload) {
    state.lastPersistence = payload || null;
    if (payload && payload.riskSevenDayEviction === true && !state.bannerDismissed) {
      showItpBanner(false);
    } else if (payload && payload.riskSevenDayEviction === false) {
      const existing = document.getElementById(BANNER_ID);
      if (existing) existing.remove();
    }
    if (state.modalOpen) renderModal();
  }

  async function checkPersistence() {
    if (window.SDSStore && typeof window.SDSStore.checkPersistence === 'function') {
      const res = await window.SDSStore.checkPersistence();
      handlePersistenceEvent(res);
      return res;
    }
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    const ua = navigator.userAgent || '';
    const isWebKitSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|Edg/i.test(ua);
    let persisted = false;
    try {
      if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
    } catch (_) {}
    const res = {
      isStandalone,
      isWebKitSafari,
      persisted,
      riskSevenDayEviction: isWebKitSafari && !isStandalone && !persisted
    };
    handlePersistenceEvent(res);
    return res;
  }

  /* -------------------- Diagnostics Data Collectors -------------------- */
  async function collectStorageEstimate() {
    let usage = null;
    let quota = null;
    let persisted = state.lastPersistence ? !!state.lastPersistence.persisted : null;
    try {
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        if (est && typeof est.usage === 'number') usage = est.usage;
        if (est && typeof est.quota === 'number') quota = est.quota;
      }
      if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
    } catch (_) {}
    const pct =
      usage != null && quota != null && quota > 0
        ? Math.min(100, Math.max(0, (usage / quota) * 100))
        : null;
    state.lastEstimate = { usage, quota, pct, persisted };
    return state.lastEstimate;
  }

  async function collectCacheInfo() {
    const out = [];
    if (typeof window.caches !== 'undefined' && typeof window.caches.keys === 'function') {
      try {
        const keys = await window.caches.keys();
        for (const name of keys) {
          let count = null;
          try {
            const c = await window.caches.open(name);
            const reqs = await c.keys();
            count = reqs.length;
          } catch (_) {}
          out.push({
            name,
            count,
            protectedDoc: isDocumentCacheName(name)
          });
        }
      } catch (_) {}
    }
    state.lastCaches = out;
    return out;
  }

  async function collectSwInfo() {
    const info = {
      supported: !!(navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function'),
      controlled: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
      registrations: 0,
      activeState: 'none',
      waiting: false,
      scriptURL: '',
      moduleVersion: window.SDSModules ? window.SDSModules.version || MODULE_VERSION : MODULE_VERSION
    };
    if (info.supported) {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        info.registrations = regs.length;
        if (regs.length > 0) {
          const r = regs[0];
          if (r.active) {
            info.activeState = r.active.state || 'active';
            info.scriptURL = r.active.scriptURL || '';
          } else if (r.installing) {
            info.activeState = r.installing.state || 'installing';
            info.scriptURL = r.installing.scriptURL || '';
          }
          info.waiting = !!r.waiting;
        }
      } catch (_) {}
    }
    state.lastSwInfo = info;
    return info;
  }

  function getModuleStatuses() {
    const mods = window.SDSModules;
    if (!mods || !mods.manifest) return [];
    return Object.keys(mods.manifest).map((key) => {
      const entry = mods.manifest[key] || {};
      const isLoaded = typeof mods.isLoaded === 'function' ? !!mods.isLoaded(key) : false;
      return {
        key,
        label: entry.label || key,
        src: entry.src || '',
        loaded: isLoaded
      };
    });
  }

  async function refreshDiagnostics() {
    await Promise.all([
      collectStorageEstimate(),
      collectCacheInfo(),
      collectSwInfo()
    ]);
    state.lastUpdated = new Date().toISOString();
    if (state.modalOpen) renderModal();
    return {
      estimate: state.lastEstimate,
      caches: state.lastCaches,
      sw: state.lastSwInfo,
      modules: getModuleStatuses(),
      persistence: state.lastPersistence,
      vvh: document.documentElement.style.getPropertyValue('--sds-vvh') || '100dvh'
    };
  }

  async function warmAllModules() {
    if (state.warming) return false;
    const mods = window.SDSModules;
    if (!mods || typeof mods.ensureAll !== 'function') {
      state.statusKind = 'warn';
      state.statusMessage = 'Module loader (SDSModules) is not available.';
      if (state.modalOpen) renderModal();
      return false;
    }
    state.warming = true;
    state.statusKind = 'info';
    state.statusMessage = 'Warming all modules for offline use...';
    if (state.modalOpen) renderModal();
    try {
      await mods.ensureAll({ silent: false });
      await refreshDiagnostics();
      const list = getModuleStatuses();
      const loadedCount = list.filter((m) => m.loaded).length;
      state.statusKind = loadedCount === list.length ? 'ok' : 'warn';
      state.statusMessage =
        loadedCount === list.length
          ? 'All ' + loadedCount + ' modules loaded and ready for offline use.'
          : loadedCount + ' of ' + list.length + ' modules loaded. Some modules may be unavailable offline.';
      return loadedCount === list.length;
    } catch (err) {
      state.statusKind = 'err';
      state.statusMessage = 'Warm failed: ' + (err && err.message ? err.message : 'unknown error');
      return false;
    } finally {
      state.warming = false;
      if (state.modalOpen) renderModal();
    }
  }

  async function clearNonDocumentCaches() {
    if (state.clearing) return { deleted: [], kept: [] };
    if (typeof window.caches === 'undefined' || typeof window.caches.keys !== 'function') {
      state.statusKind = 'warn';
      state.statusMessage = 'Cache Storage API is not supported in this browser.';
      if (state.modalOpen) renderModal();
      return { deleted: [], kept: [] };
    }
    state.clearing = true;
    state.confirmingClear = false;
    const deleted = [];
    const kept = [];
    try {
      const keys = await window.caches.keys();
      for (const name of keys) {
        if (isDocumentCacheName(name)) {
          kept.push(name);
          continue;
        }
        const ok = await window.caches.delete(name);
        if (ok) deleted.push(name);
      }
      await refreshDiagnostics();
      state.statusKind = 'ok';
      state.statusMessage =
        deleted.length > 0
          ? 'Cleared ' + deleted.length + ' non-document cache(s). Document storage was untouched.'
          : 'No non-document caches found to clear.';
      return { deleted, kept };
    } catch (err) {
      state.statusKind = 'err';
      state.statusMessage = 'Failed to clear caches: ' + (err && err.message ? err.message : 'unknown error');
      return { deleted, kept };
    } finally {
      state.clearing = false;
      if (state.modalOpen) renderModal();
    }
  }

  function exportDiagnosticsReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      moduleVersion: MODULE_VERSION,
      userAgent: navigator.userAgent || '',
      viewportVar: document.documentElement.style.getPropertyValue('--sds-vvh') || '',
      persistence: state.lastPersistence,
      storage: state.lastEstimate,
      serviceWorker: state.lastSwInfo,
      caches: state.lastCaches,
      modules: getModuleStatuses()
    };
    const json = JSON.stringify(report, null, 2);
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      return window.SDSExport.download(json, 'sds-pwa-diagnostics.json', 'application/json');
    }
    return false;
  }

  /* -------------------- Diagnostics Modal Rendering -------------------- */
  function buildStatusBannerHtml() {
    if (!state.statusMessage) return '';
    let cls = 'r1Pwa_status';
    if (state.statusKind === 'ok') cls += ' r1Pwa_statusOk';
    else if (state.statusKind === 'warn') cls += ' r1Pwa_statusWarn';
    else if (state.statusKind === 'err') cls += ' r1Pwa_statusErr';
    return '<div id="r1Pwa_statusBox" class="' + cls + '">' + escapeHtml(state.statusMessage) + '</div>';
  }

  function renderModal() {
    const overlay = document.getElementById(OVERLAY_ID);
    const modal = document.getElementById(MODAL_ID);
    if (!overlay || !modal) return;

    const est = state.lastEstimate || { usage: null, quota: null, pct: null, persisted: null };
    const sw = state.lastSwInfo || {
      supported: false,
      controlled: false,
      registrations: 0,
      activeState: 'unknown',
      waiting: false,
      scriptURL: '',
      moduleVersion: MODULE_VERSION
    };
    const allMods = getModuleStatuses();
    const filteredMods = allMods.filter((m) => {
      if (state.moduleFilter === 'loaded') return m.loaded;
      if (state.moduleFilter === 'unloaded') return !m.loaded;
      return true;
    });
    const loadedCount = allMods.filter((m) => m.loaded).length;
    const vvhVal = document.documentElement.style.getPropertyValue('--sds-vvh') || '100dvh';
    const pctText = est.pct != null ? est.pct.toFixed(est.pct < 1 ? 2 : 1) + '%' : 'N/A';
    const pctWidth = est.pct != null ? Math.min(100, Math.max(0, est.pct)).toFixed(1) + '%' : '0%';
    const itpRisk = state.lastPersistence && state.lastPersistence.riskSevenDayEviction === true;

    const modsHtml =
      filteredMods.length === 0
        ? '<li class="r1Pwa_modItem"><span>No modules match this filter.</span></li>'
        : filteredMods
            .map(
              (m) => `
          <li class="r1Pwa_modItem" data-r1pwa-mod="${escapeHtml(m.key)}">
            <div>
              <strong>${escapeHtml(m.label)}</strong>
              <div style="font-size:11px;color:#8f9db5;">${escapeHtml(m.key)}</div>
            </div>
            <span class="r1Pwa_badge ${m.loaded ? 'r1Pwa_badgeOk' : 'r1Pwa_badgeMuted'}">${m.loaded ? 'Loaded' : 'Unloaded'}</span>
          </li>`
            )
            .join('');

    const cachesHtml =
      state.lastCaches.length === 0
        ? '<div style="font-size:12px;color:#9aa7bd;margin-top:8px;">No Cache Storage entries detected.</div>'
        : '<ul class="r1Pwa_cacheList">' +
          state.lastCaches
            .map(
              (c) => `
            <li class="r1Pwa_cacheItem">
              <span style="word-break:break-all;">${escapeHtml(c.name)}</span>
              <span class="r1Pwa_badge ${c.protectedDoc ? 'r1Pwa_badgeOk' : 'r1Pwa_badgeMuted'}">
                ${c.protectedDoc ? 'Doc Protected' : 'App Cache'}${c.count != null ? ' &middot; ' + c.count : ''}
              </span>
            </li>`
            )
            .join('') +
          '</ul>';

    const confirmClearHtml = state.confirmingClear
      ? `
      <div id="r1Pwa_clearConfirm" class="r1Pwa_confirmBar">
        <span>Clear all non-document Cache Storage entries? IndexedDB &amp; OPFS documents stay intact.</span>
        <div class="r1Pwa_actions">
          <button type="button" id="r1Pwa_clearYesBtn" class="r1Pwa_btn r1Pwa_btnDanger">Confirm Clear</button>
          <button type="button" id="r1Pwa_clearNoBtn" class="r1Pwa_btn r1Pwa_btnGhost">Cancel</button>
        </div>
      </div>`
      : '';

    modal.innerHTML = `
      <div class="r1Pwa_header">
        <div>
          <h2 id="r1Pwa_diagTitle" class="r1Pwa_title">iPadOS PWA Diagnostics</h2>
          <div class="r1Pwa_subtitle">Version ${escapeHtml(MODULE_VERSION)} &middot; Viewport ${escapeHtml(vvhVal)}</div>
        </div>
        <button type="button" id="r1Pwa_closeBtn" class="r1Pwa_btn r1Pwa_btnGhost r1Pwa_btnClose" aria-label="Close diagnostics">&times;</button>
      </div>
      <div class="r1Pwa_scroll">
        ${buildStatusBannerHtml()}

        <section class="r1Pwa_card" aria-label="Storage estimate">
          <div class="r1Pwa_cardHead">
            <h3 class="r1Pwa_cardTitle">Storage Quota &amp; Persistence</h3>
            <span class="r1Pwa_badge ${itpRisk ? 'r1Pwa_badgeWarn' : 'r1Pwa_badgeOk'}">
              ${itpRisk ? '7-Day ITP Risk' : est.persisted ? 'Persistent' : 'Standard'}
            </span>
          </div>
          <div class="r1Pwa_kvGrid">
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Usage</div>
              <div id="r1Pwa_storageUsage" class="r1Pwa_kvVal">${escapeHtml(formatBytes(est.usage))}</div>
            </div>
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Quota</div>
              <div id="r1Pwa_storageQuota" class="r1Pwa_kvVal">${escapeHtml(formatBytes(est.quota))}</div>
            </div>
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Used %</div>
              <div id="r1Pwa_storagePct" class="r1Pwa_kvVal">${escapeHtml(pctText)}</div>
            </div>
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Persisted</div>
              <div id="r1Pwa_storagePersisted" class="r1Pwa_kvVal">${est.persisted === true ? 'Yes' : est.persisted === false ? 'No' : 'Unknown'}</div>
            </div>
          </div>
          <div class="r1Pwa_barTrack" aria-hidden="true">
            <div class="r1Pwa_barFill" style="width:${escapeHtml(pctWidth)};"></div>
          </div>
        </section>

        <section class="r1Pwa_card" aria-label="Modules status">
          <div class="r1Pwa_cardHead">
            <h3 class="r1Pwa_cardTitle">SDSModules (${loadedCount}/${allMods.length} Loaded)</h3>
            <select id="r1Pwa_modFilter" class="r1Pwa_select" aria-label="Filter modules">
              <option value="all"${state.moduleFilter === 'all' ? ' selected' : ''}>All (${allMods.length})</option>
              <option value="loaded"${state.moduleFilter === 'loaded' ? ' selected' : ''}>Loaded (${loadedCount})</option>
              <option value="unloaded"${state.moduleFilter === 'unloaded' ? ' selected' : ''}>Unloaded (${allMods.length - loadedCount})</option>
            </select>
          </div>
          <ul id="r1Pwa_modList" class="r1Pwa_modList">${modsHtml}</ul>
          <div class="r1Pwa_actions" style="margin-top:10px;">
            <button type="button" id="r1Pwa_warmBtn" class="r1Pwa_btn r1Pwa_btnPrimary"${state.warming ? ' disabled' : ''}>
              ${state.warming ? 'Warming Modules...' : 'Warm All Modules for Offline'}
            </button>
          </div>
        </section>

        <section class="r1Pwa_card" aria-label="Service Worker and caches">
          <div class="r1Pwa_cardHead">
            <h3 class="r1Pwa_cardTitle">Service Worker &amp; Caches</h3>
            <span class="r1Pwa_badge ${sw.controlled ? 'r1Pwa_badgeOk' : 'r1Pwa_badgeMuted'}">
              ${sw.controlled ? 'Controlled' : 'Not Controlled'}
            </span>
          </div>
          <div class="r1Pwa_kvGrid">
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">SW State</div>
              <div id="r1Pwa_swState" class="r1Pwa_kvVal">${escapeHtml(sw.supported ? sw.activeState : 'Unsupported')}</div>
            </div>
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Registrations</div>
              <div id="r1Pwa_swRegs" class="r1Pwa_kvVal">${sw.registrations}</div>
            </div>
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Waiting Update</div>
              <div id="r1Pwa_swWaiting" class="r1Pwa_kvVal">${sw.waiting ? 'Yes' : 'No'}</div>
            </div>
            <div class="r1Pwa_kv">
              <div class="r1Pwa_kvLabel">Module Manifest Ver</div>
              <div id="r1Pwa_swVersion" class="r1Pwa_kvVal">${escapeHtml(sw.moduleVersion)}</div>
            </div>
          </div>
          ${cachesHtml}
          <div class="r1Pwa_actions" style="margin-top:10px;">
            <button type="button" id="r1Pwa_clearCachesBtn" class="r1Pwa_btn r1Pwa_btnDanger"${state.clearing ? ' disabled' : ''}>
              ${state.clearing ? 'Clearing...' : 'Clear Non-Document Caches'}
            </button>
          </div>
          ${confirmClearHtml}
        </section>
      </div>
      <div class="r1Pwa_footer">
        <div class="r1Pwa_actions">
          <button type="button" id="r1Pwa_refreshBtn" class="r1Pwa_btn">Refresh</button>
          <button type="button" id="r1Pwa_exportBtn" class="r1Pwa_btn r1Pwa_btnGhost">Export JSON</button>
        </div>
        <button type="button" id="r1Pwa_doneBtn" class="r1Pwa_btn r1Pwa_btnPrimary">Done</button>
      </div>
    `;

    const closeBtn = modal.querySelector('#r1Pwa_closeBtn');
    const doneBtn = modal.querySelector('#r1Pwa_doneBtn');
    const refreshBtn = modal.querySelector('#r1Pwa_refreshBtn');
    const exportBtn = modal.querySelector('#r1Pwa_exportBtn');
    const warmBtn = modal.querySelector('#r1Pwa_warmBtn');
    const filterSel = modal.querySelector('#r1Pwa_modFilter');
    const clearBtn = modal.querySelector('#r1Pwa_clearCachesBtn');
    const clearYes = modal.querySelector('#r1Pwa_clearYesBtn');
    const clearNo = modal.querySelector('#r1Pwa_clearNoBtn');

    if (closeBtn) closeBtn.addEventListener('click', () => closeDiagnostics());
    if (doneBtn) doneBtn.addEventListener('click', () => closeDiagnostics());
    if (refreshBtn) refreshBtn.addEventListener('click', () => refreshDiagnostics());
    if (exportBtn) exportBtn.addEventListener('click', () => exportDiagnosticsReport());
    if (warmBtn) warmBtn.addEventListener('click', () => warmAllModules());
    if (filterSel) {
      filterSel.addEventListener('change', (e) => {
        state.moduleFilter = e.target.value || 'all';
        renderModal();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.confirmingClear = true;
        renderModal();
      });
    }
    if (clearYes) clearYes.addEventListener('click', () => clearNonDocumentCaches());
    if (clearNo) {
      clearNo.addEventListener('click', () => {
        state.confirmingClear = false;
        renderModal();
      });
    }
  }

  function handleKeydown(e) {
    if (e.key === 'Escape' && state.modalOpen) {
      closeDiagnostics();
    }
  }

  function openDiagnostics() {
    onDomReady(() => {
      ensureStyles();
      applyViewportVar();
      let overlay = document.getElementById(OVERLAY_ID);
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = OVERLAY_ID;
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'r1Pwa_diagTitle');
        const modal = document.createElement('div');
        modal.id = MODAL_ID;
        overlay.appendChild(modal);
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) closeDiagnostics();
        });
        document.body.appendChild(overlay);
      }
      state.modalOpen = true;
      state.confirmingClear = false;
      renderModal();
      document.addEventListener('keydown', handleKeydown);
      refreshDiagnostics().catch(() => {});
    });
    return true;
  }

  function closeDiagnostics() {
    state.modalOpen = false;
    state.confirmingClear = false;
    document.removeEventListener('keydown', handleKeydown);
    const overlay = document.getElementById(OVERLAY_ID);
    if (overlay) overlay.remove();
  }

  /* -------------------- Bus & Command Registration -------------------- */
  function wireBus() {
    if (!window.SDSBus || typeof window.SDSBus.on !== 'function') return;
    state.unsubs.push(window.SDSBus.on('store:persistence', handlePersistenceEvent));
    state.unsubs.push(window.SDSBus.on('module:loading', () => { if (state.modalOpen) renderModal(); }));
    state.unsubs.push(window.SDSBus.on('module:ready', () => { if (state.modalOpen) renderModal(); }));
    state.unsubs.push(window.SDSBus.on('module:error', () => { if (state.modalOpen) renderModal(); }));
  }

  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return;
    window.SDSCmd.registerMany([
      {
        id: 'r1.pwa.diagnostics',
        label: 'iPadOS PWA Diagnostics (Storage, Cache & Modules)',
        category: 'PWA & System',
        keywords: 'ipad pwa storage quota cache modules service worker diagnostics offline itp',
        run: () => openDiagnostics()
      },
      {
        id: 'r1.pwa.warmOffline',
        label: 'Warm All Modules for Offline',
        category: 'PWA & System',
        keywords: 'offline preload warm modules cache pwa',
        run: () => warmAllModules()
      },
      {
        id: 'r1.pwa.clearNonDocCaches',
        label: 'Clear Non-Document Caches',
        category: 'PWA & System',
        keywords: 'clear cache storage cleanup app cache pwa',
        run: () => clearNonDocumentCaches()
      },
      {
        id: 'r1.pwa.checkPersistence',
        label: 'Check Safari Storage Persistence (ITP Risk)',
        category: 'PWA & System',
        keywords: 'safari itp 7-day eviction persistence storage check',
        run: () => checkPersistence()
      },
      {
        id: 'r1.pwa.showItpBanner',
        label: 'Show Safari Add to Home Screen Tip',
        category: 'PWA & System',
        keywords: 'safari home screen tip itp banner install pwa',
        run: () => {
          state.bannerDismissed = false;
          try { window.sessionStorage.removeItem(ITP_DISMISS_KEY); } catch (_) {}
          return showItpBanner(true);
        }
      },
      {
        id: 'r1.pwa.testSafeSpeak',
        label: 'Test Safe Speech Synthesis (iOS TTS Guard)',
        category: 'PWA & System',
        keywords: 'tts speech synthesis speak ios 26 webkit safe',
        run: () => safeSpeak('SDS PDF Studio speech check complete.', { cancel: true })
      }
    ]);
  }

  /* -------------------- Public API -------------------- */
  window.__sdsR1IpadPwa = {
    version: MODULE_VERSION,
    openDiagnostics,
    closeDiagnostics,
    refreshDiagnostics,
    warmAllModules,
    clearNonDocumentCaches,
    checkPersistence,
    showItpBanner,
    dismissItpBanner,
    updateViewportVar: applyViewportVar,
    safeSpeak,
    sanitizeSpeakText,
    getState() {
      return {
        modalOpen: state.modalOpen,
        bannerDismissed: state.bannerDismissed,
        warming: state.warming,
        clearing: state.clearing,
        lastPersistence: state.lastPersistence,
        lastEstimate: state.lastEstimate,
        lastSwInfo: state.lastSwInfo,
        cacheCount: state.lastCaches.length,
        lastUpdated: state.lastUpdated
      };
    }
  };

  /* -------------------- Boot -------------------- */
  wireBus();
  registerCommands();
  onDomReady(() => {
    ensureStyles();
    mountViewportGuard();
  });
})();
