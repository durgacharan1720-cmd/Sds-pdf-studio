/* === Collaboration Suite Lazy Module (SDS PDF Studio v9.0-r1) === */

/* --- [block 36] id="sdsV75P2pCollabScript" --- */
;
/* SDS PDF Studio v7.5 — Serverless P2P Live Co-Editing Engine
 * LWW-Map CRDT (Hybrid Logical Clock) + Web Crypto PBKDF2/AES-GCM-256 PIN + SDSP2P1 Signal Codec.
 * Pure headless JS: zero boot-time network, zero WebRTC until user starts/joins a session.
 */
(function (root) {
  'use strict';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSubtleCrypto() {
    if (root.crypto && root.crypto.subtle) return root.crypto;
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) return globalThis.crypto;
    return null;
  }

  function bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    var clean = String(b64 || '').replace(/\s+/g, '');
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(clean, 'base64'));
    var bin;
    try { bin = atob(clean); } catch (_) { throw new Error('Invalid base64 data'); }
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // ===== 1. Deterministic LWW-Map CRDT with Hybrid Logical Clock =====
  function compareClocks(a, b) {
    if (a.ts !== b.ts) return a.ts - b.ts;
    if (a.counter !== b.counter) return a.counter - b.counter;
    return String(a.peerId || '').localeCompare(String(b.peerId || ''));
  }

  function createCrdtDoc(peerId, options) {
    options = options || {};
    var id = String(peerId || ('peer-' + Math.random().toString(36).slice(2, 8)));
    var maxOps = Math.max(50, Number(options.maxOps || 1000));
    var entries = Object.create(null); // key -> op
    var opLog = [];
    var clockTs = 0;
    var clockCounter = 0;

    function tick(remoteOp) {
      var now = Date.now();
      if (remoteOp) {
        var maxTs = Math.max(now, clockTs, Number(remoteOp.ts || 0));
        if (maxTs === clockTs && maxTs === Number(remoteOp.ts || 0)) {
          clockCounter = Math.max(clockCounter, Number(remoteOp.counter || 0)) + 1;
        } else if (maxTs === clockTs) {
          clockCounter += 1;
        } else if (maxTs === Number(remoteOp.ts || 0)) {
          clockCounter = Number(remoteOp.counter || 0) + 1;
        } else {
          clockCounter = 0;
        }
        clockTs = maxTs;
      } else {
        if (now > clockTs) {
          clockTs = now;
          clockCounter = 0;
        } else {
          clockCounter += 1;
        }
      }
      return { ts: clockTs, counter: clockCounter };
    }

    function recordOp(op) {
      opLog.push(op);
      if (opLog.length > maxOps) opLog.splice(0, opLog.length - maxOps);
    }

    function set(key, value) {
      if (!key) throw new Error('CRDT key is required');
      var clk = tick();
      var op = {
        key: String(key),
        value: value,
        deleted: false,
        ts: clk.ts,
        counter: clk.counter,
        peerId: id
      };
      entries[op.key] = op;
      recordOp(op);
      return op;
    }

    function remove(key) {
      if (!key) return null;
      var clk = tick();
      var op = {
        key: String(key),
        value: null,
        deleted: true,
        ts: clk.ts,
        counter: clk.counter,
        peerId: id
      };
      entries[op.key] = op;
      recordOp(op);
      return op;
    }

    function mergeOp(op) {
      if (!op || !op.key) return false;
      var kStr = String(op.key);
      if (kStr === '__proto__' || kStr === 'constructor' || kStr === 'prototype') return false;
      var rTs = Number(op.ts);
      var rCtr = Number(op.counter || 0);
      if (!Number.isFinite(rTs) || rTs < 0 || rTs > Date.now() + 86400000) return false;
      if (!Number.isInteger(rCtr) || rCtr < 0 || rCtr > 1e9) return false;
      var current = entries[op.key];
      if (!current || compareClocks(op, current) > 0) {
        tick(op);
        entries[op.key] = {
          key: String(op.key),
          value: op.value,
          deleted: Boolean(op.deleted),
          ts: rTs,
          counter: rCtr,
          peerId: String(op.peerId || '')
        };
        recordOp(entries[op.key]);
        return true;
      }
      return false;
    }

    function mergeState(ops) {
      var applied = 0;
      (ops || []).forEach(function (op) {
        if (mergeOp(op)) applied += 1;
      });
      return applied;
    }

    function snapshot() {
      var out = Object.create(null);
      Object.keys(entries).forEach(function (k) {
        if (!entries[k].deleted) out[k] = entries[k].value;
      });
      return out;
    }

    function exportOps() {
      return Object.keys(entries).map(function (k) { return Object.assign({}, entries[k]); });
    }

    function stats() {
      var liveKeys = 0, tombstones = 0;
      Object.keys(entries).forEach(function (k) {
        if (entries[k].deleted) tombstones += 1;
        else liveKeys += 1;
      });
      return { peerId: id, liveKeys: liveKeys, tombstones: tombstones, opLogSize: opLog.length, maxOps: maxOps };
    }

    return {
      peerId: id,
      set: set,
      remove: remove,
      mergeOp: mergeOp,
      mergeState: mergeState,
      snapshot: snapshot,
      exportOps: exportOps,
      stats: stats
    };
  }

  // ===== 2. Zero-Server PBKDF2 + AES-GCM-256 PIN Encryption =====
  async function deriveAesKey(pin, saltBytes, cryptoObj) {
    var enc = new TextEncoder();
    var baseKey = await cryptoObj.subtle.importKey(
      'raw',
      enc.encode(String(pin || '')),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return cryptoObj.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptPayload(data, pin) {
    if (!pin || String(pin).length < 4) throw new Error('PIN must be at least 4 characters');
    var cryptoObj = getSubtleCrypto();
    if (!cryptoObj) throw new Error('Web Crypto API unavailable (requires HTTPS or localhost)');
    var salt = cryptoObj.getRandomValues(new Uint8Array(16));
    var iv = cryptoObj.getRandomValues(new Uint8Array(12));
    var key = await deriveAesKey(pin, salt, cryptoObj);
    var plaintext = new TextEncoder().encode(JSON.stringify(data));
    var cipherBuf = await cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plaintext);
    return {
      v: 1,
      alg: 'PBKDF2-AES-GCM-256',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf))
    };
  }

  async function decryptPayload(packet, pin) {
    if (!packet || !packet.salt || !packet.iv || !packet.ct) throw new Error('Invalid encrypted packet');
    var cryptoObj = getSubtleCrypto();
    if (!cryptoObj) throw new Error('Web Crypto API unavailable');
    try {
      var salt = base64ToBytes(packet.salt);
      var iv = base64ToBytes(packet.iv);
      var ct = base64ToBytes(packet.ct);
      if (salt.length !== 16 || iv.length !== 12) throw new Error('Invalid packet parameters');
      var key = await deriveAesKey(pin, salt, cryptoObj);
      var plainBuf = await cryptoObj.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct);
      return JSON.parse(new TextDecoder().decode(plainBuf));
    } catch (_) {
      throw new Error('Decryption failed: wrong PIN or tampered packet');
    }
  }

  // ===== 3. Serverless SDSP2P1 Signal Codec =====
  function encodeSignal(obj) {
    var json = JSON.stringify(obj || {});
    var bytes = new TextEncoder().encode(json);
    return 'SDSP2P1:' + bytesToBase64(bytes);
  }

  function decodeSignal(code) {
    var raw = String(code || '').trim();
    if (raw.indexOf('SDSP2P1:') !== 0) throw new Error('Invalid SDSP2P1 signal code');
    try {
      var bytes = base64ToBytes(raw.slice(8));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (_) { throw new Error('Malformed SDSP2P1 signal payload'); }
  }

  var api = {
    createCrdtDoc: createCrdtDoc,
    encryptPayload: encryptPayload,
    decryptPayload: decryptPayload,
    encodeSignal: encodeSignal,
    decodeSignal: decodeSignal,
    escHtml: escHtml
  };

  root.__sdsV75 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v7.5 — Lazy-Mounted Serverless P2P Live Co-Editing UI
 * Zero boot-time WebRTC connections, zero crypto work, zero modal DOM until tapped.
 * Registers dormant in window.__sdsV7Lazy; tears down cleanly on close & pagehide.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV75) return;
  var V75 = window.__sdsV75;
  var lazy = window.__sdsV7Lazy || null;

  var doc = null;
  var modalEl = null;
  var activeTab = 'pair';
  var lastPacketCode = '';
  var statusNote = 'Dormant until you generate or paste an encrypted sync packet.';

  function ensureDoc() {
    if (!doc) doc = V75.createCrdtDoc('device-' + Math.random().toString(36).slice(2, 6));
  }

  var _v75SessionEpoch = 0;
  var _v75CryptoBusy = false;
  function teardownSession() {
    _v75SessionEpoch += 1;
    _v75CryptoBusy = false;
    lastPacketCode = '';
    var pinEl = document.getElementById('v75PinInput');
    if (pinEl) pinEl.value = '';
    var sigEl = document.getElementById('v75SignalBox');
    if (sigEl) sigEl.value = '';
    if (modalEl) modalEl.classList.add('hidden');
  }

  function renderBadge() {
    var badge = document.getElementById('v75LazyBadge');
    if (!badge || !lazy) return;
    var st = lazy.status();
    badge.textContent = st.activeCount + ' active · ' + st.dormantCount + ' dormant' + (st.suspendedCount ? ' · ' + st.suspendedCount + ' paused' : '');
  }

  function renderTabBody() {
    if (!modalEl) return;
    ensureDoc();
    renderBadge();
    var body = document.getElementById('v75CollabTabBody');
    if (!body) return;

    if (activeTab === 'pair') {
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">End-to-end AES-GCM-256 PIN encrypted CRDT sync with zero cloud server.</div>' +
        '<label style="font-size:12px;font-weight:600;">Shared Room PIN (min 4 chars)<input id="v75PinInput" type="password" placeholder="e.g. 8429" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" /></label>' +
        '<div style="display:flex;gap:8px;">' +
        '<button type="button" id="v75ExportPacketBtn" style="flex:1;padding:9px 10px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Create Encrypted Sync Code</button>' +
        '<button type="button" id="v75ImportPacketBtn" style="flex:1;padding:9px 10px;border-radius:8px;border:1px solid #0f172a;background:#fff;color:#0f172a;font-weight:600;font-size:13px;cursor:pointer;">Merge Peer Sync Code</button>' +
        '</div>' +
        '<textarea id="v75SignalBox" rows="4" placeholder="SDSP2P1:... encrypted code appears here or paste peer code" style="width:100%;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-family:ui-monospace,monospace;">' + V75.escHtml(lastPacketCode) + '</textarea>' +
        '<div id="v75SyncStatus" style="font-size:12px;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;">' + V75.escHtml(statusNote) + '</div>';
    } else if (activeTab === 'pad') {
      var snap = doc.snapshot();
      var rows = Object.keys(snap).map(function (k) {
        return '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13px;"><strong>' + V75.escHtml(k) + ':</strong> ' + V75.escHtml(snap[k]) + '</div>';
      }).join('');
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">Peer ID: <code>' + V75.escHtml(doc.peerId) + '</code> · Live CRDT keys: <b>' + doc.stats().liveKeys + '</b></div>' +
        '<div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;">' +
        '<input id="v75CrdtKey" type="text" placeholder="Block key (e.g. title)" style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '<input id="v75CrdtVal" type="text" placeholder="Shared text value" style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '</div>' +
        '<button type="button" id="v75CrdtSetBtn" style="padding:9px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Save to Local CRDT</button>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + (rows || '<div style="font-size:13px;color:#64748b;">No shared blocks yet. Add a key/value above.</div>') + '</div>';
    } else {
      var st = lazy ? lazy.status() : { modules: [], profile: {} };
      var modList = (st.modules || []).map(function (m) {
        var pill = m.state === 'active' ? '#047857' : (m.state === 'suspended' ? '#b45309' : '#64748b');
        return '<div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:12px;">' +
          '<span><strong>' + V75.escHtml(m.label) + '</strong></span>' +
          '<span style="color:' + pill + ';font-weight:700;text-transform:uppercase;">' + V75.escHtml(m.state) + '</span></div>';
      }).join('');
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">iPadOS/Android On-Demand Lazy Gate keeps unused V7 studios dormant so memory stays low.</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + modList + '</div>' +
        '<button type="button" id="v75SuspendAllBtn" style="padding:9px 12px;border-radius:8px;border:1px solid #0f172a;background:#f8fafc;color:#0f172a;font-weight:600;font-size:13px;cursor:pointer;">Suspend All Other Studios Now</button>';
    }
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'v75P2pCollabModal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'z-index:99993;background:rgba(15,23,42,0.55);height:100dvh;';
    modalEl.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;touch-action:none;">' +
      '<div><div style="font-weight:700;font-size:14px;">Serverless P2P Live Co-Edit</div><div id="v75LazyBadge" style="font-size:11px;color:#64748b;">Lazy Ready</div></div>' +
      '<button type="button" id="v75CloseBtn" style="border:none;background:transparent;font-size:20px;cursor:pointer;padding:2px 8px;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;padding:10px 16px 0;border-bottom:1px solid #f1f5f9;">' +
      '<button type="button" data-v75-tab="pair" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;">PIN Sync</button>' +
      '<button type="button" data-v75-tab="pad" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">CRDT Pad</button>' +
      '<button type="button" data-v75-tab="ram" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Lazy RAM Gate</button>' +
      '</div>' +
      '<div id="v75CollabTabBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'v75CloseBtn') {
        teardownSession();
        if (lazy && lazy.profile.autoSuspendInactive) lazy.suspend('v75-p2p-collab');
        return;
      }
      var tabBtn = e.target.closest('[data-v75-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-v75-tab');
        modalEl.querySelectorAll('[data-v75-tab]').forEach(function (b) {
          b.style.background = b === tabBtn ? '#f1f5f9' : 'transparent';
        });
        renderTabBody();
        return;
      }
      if (e.target.id === 'v75ExportPacketBtn') {
        if (_v75CryptoBusy) return;
        _v75CryptoBusy = true;
        var expEpoch = _v75SessionEpoch;
        var pin = String((document.getElementById('v75PinInput') || {}).value || '');
        V75.encryptPayload({ peerId: doc.peerId, ops: doc.exportOps() }, pin)
          .then(function (pkt) {
            if (expEpoch !== _v75SessionEpoch) return;
            lastPacketCode = V75.encodeSignal(pkt);
            statusNote = 'Encrypted ' + doc.exportOps().length + ' CRDT op(s) with AES-GCM-256.';
            renderTabBody();
          })
          .catch(function (err) {
            if (expEpoch !== _v75SessionEpoch) return;
            statusNote = String(err && err.message ? err.message : err);
            renderTabBody();
          })
          .finally(function () { if (expEpoch === _v75SessionEpoch) _v75CryptoBusy = false; });
      } else if (e.target.id === 'v75ImportPacketBtn') {
        if (_v75CryptoBusy) return;
        _v75CryptoBusy = true;
        var impEpoch = _v75SessionEpoch;
        var pin2 = String((document.getElementById('v75PinInput') || {}).value || '');
        var code = String((document.getElementById('v75SignalBox') || {}).value || '');
        lastPacketCode = code;
        var setP2pErr = function (msg) {
          statusNote = msg;
          var stEl = document.getElementById('v75SyncStatus');
          if (stEl) stEl.textContent = msg;
          else renderTabBody();
        };
        try {
          var pkt = V75.decodeSignal(code);
          V75.decryptPayload(pkt, pin2)
            .then(function (payload) {
              if (impEpoch !== _v75SessionEpoch) return;
              var merged = doc.mergeState(payload.ops || []);
              statusNote = 'Merged ' + merged + ' new op(s) from ' + String(payload.peerId || 'peer') + '.';
              renderTabBody();
            })
            .catch(function (err) {
              if (impEpoch !== _v75SessionEpoch) return;
              setP2pErr(String(err && err.message ? err.message : err));
            })
            .finally(function () { if (impEpoch === _v75SessionEpoch) _v75CryptoBusy = false; });
        } catch (err) {
          _v75CryptoBusy = false;
          setP2pErr(String(err && err.message ? err.message : err));
        }
      } else if (e.target.id === 'v75CrdtSetBtn') {
        var k = String((document.getElementById('v75CrdtKey') || {}).value || '').trim();
        var v = String((document.getElementById('v75CrdtVal') || {}).value || '').trim();
        if (k) { doc.set(k, v); renderTabBody(); }
      } else if (e.target.id === 'v75SuspendAllBtn' && lazy) {
        lazy.suspendOthers('v75-p2p-collab');
        renderTabBody();
      }
    });

    return modalEl;
  }

  function openCollab() {
    var m = ensureModal();
    m.classList.remove('hidden');
    renderTabBody();
  }

  if (lazy) {
    lazy.register('v75-p2p-collab', {
      studio: 'collab',
      label: 'P2P Live Co-Edit',
      activate: function () {
        ensureDoc();
        return { doc: doc, open: openCollab };
      },
      suspend: function () {
        teardownSession();
      }
    });
  }

  window.addEventListener('pagehide', function () {
    teardownSession();
    if (lazy) lazy.suspendAll();
  });

  function mountTrigger() {
    var moreMenu = document.getElementById('s2MoreMenuPopover');
    if (!moreMenu || document.getElementById('v75P2pOpenBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v75P2pOpenBtn';
    btn.setAttribute('role', 'menuitem');
    btn.className = 'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 text-slate-800 text-xs font-semibold transition cursor-pointer text-left';
    btn.textContent = 'P2P Live Co-Edit';
    btn.title = 'Serverless PIN-Encrypted Co-Editing & Lazy RAM Gate';
    btn.addEventListener('click', function () {
      moreMenu.classList.add('hidden');
      if (lazy) lazy.activate('v75-p2p-collab');
      openCollab();
    });
    moreMenu.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger, { once: true });
  } else {
    mountTrigger();
  }

  window.__sdsV75Open = function () {
    if (lazy) lazy.activate('v75-p2p-collab');
    openCollab();
  };
})();
;

/* --- [block 41] id="sdsV82DocsCollabScript" --- */
;
/* SDS PDF Studio v8.0 Part V8-2 — Google Docs & Word Collaboration + Productivity Engine
 * 1. Threaded Margin Comments (add, reply, resolve, reopen, filter)
 * 2. 2-Document Redline Compare (unified <ins>/<del> diff + metrics)
 * 3. Auto-Correct & Smart Typography + Custom Text Expander Snippets
 * 4. Paper Themes (Print White, Warm Sepia, Night Ink) & Zen Focus CSS
 * 5. Citation & Bibliography Generator (APA, MLA, IEEE, Chicago)
 * 6. Clean Markdown & Standalone Styled HTML Exporters
 */
(function (root) {
  'use strict';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ===== 1. Threaded Margin Comments =====
  function createCommentsStore(options) {
    options = options || {};
    var maxThreads = Math.max(10, Number(options.maxThreads || 200));
    var threads = [];
    var seq = 1;

    function addComment(entry) {
      entry = entry || {};
      var thread = {
        id: 'cmt-' + seq++,
        anchorText: String(entry.anchorText || '').slice(0, 120),
        author: String(entry.author || 'You').trim() || 'You',
        text: String(entry.text || '').trim(),
        timestamp: entry.timestamp || new Date().toISOString(),
        status: 'open', // open | resolved
        replies: []
      };
      threads.unshift(thread);
      if (threads.length > maxThreads) threads.length = maxThreads;
      return thread;
    }

    function reply(id, author, text) {
      var t = threads.find(function (x) { return x.id === id; });
      if (!t || !String(text || '').trim()) return null;
      var rep = {
        id: 'rep-' + seq++,
        author: String(author || 'You').trim() || 'You',
        text: String(text).trim(),
        timestamp: new Date().toISOString()
      };
      t.replies.push(rep);
      return rep;
    }

    function resolve(id) {
      var t = threads.find(function (x) { return x.id === id; });
      if (!t) return null;
      t.status = 'resolved';
      return t;
    }

    function reopen(id) {
      var t = threads.find(function (x) { return x.id === id; });
      if (!t) return null;
      t.status = 'open';
      return t;
    }

    function list(filter) {
      filter = filter || {};
      return threads.filter(function (t) {
        if (filter.status && filter.status !== 'all' && t.status !== filter.status) return false;
        return true;
      });
    }

    return { addComment: addComment, reply: reply, resolve: resolve, reopen: reopen, list: list };
  }

  // ===== 2. 2-Document Word-Level Redline Compare =====
  function compareDocuments(docA, docB) {
    var a = String(docA || '').trim().split(/\s+/).filter(Boolean);
    var b = String(docB || '').trim().split(/\s+/).filter(Boolean);
    var m = a.length, n = b.length;

    // Guard huge inputs by falling back to line diff if m*n > 250000
    if (m * n > 250000) {
      var la = String(docA || '').split('\n');
      var lb = String(docB || '').split('\n');
      var setA = new Set(la), setB = new Set(lb);
      var removed = la.filter(function (x) { return x && !setB.has(x); });
      var added = lb.filter(function (x) { return x && !setA.has(x); });
      var html = removed.map(function (x) { return '<del style="background:#fee2e2;color:#991b1b;">' + escHtml(x) + '</del>'; }).join('<br>') +
        (removed.length && added.length ? '<br>' : '') +
        added.map(function (x) { return '<ins style="background:#dcfce7;color:#166534;">' + escHtml(x) + '</ins>'; }).join('<br>');
      return { html: html, addedCount: added.length, removedCount: removed.length, unchangedCount: Math.max(0, lb.length - added.length), mode: 'line' };
    }

    // LCS DP table
    var dp = Array.from({ length: m + 1 }, function () { return new Int32Array(n + 1); });
    for (var i = m - 1; i >= 0; i--) {
      for (var j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    var out = [], addedCount = 0, removedCount = 0, unchangedCount = 0;
    var x = 0, y = 0;
    while (x < m && y < n) {
      if (a[x] === b[y]) {
        out.push(escHtml(a[x]));
        unchangedCount += 1; x++; y++;
      } else if (dp[x + 1][y] >= dp[x][y + 1]) {
        out.push('<del style="background:#fee2e2;color:#991b1b;text-decoration:line-through;padding:0 2px;border-radius:3px;">' + escHtml(a[x]) + '</del>');
        removedCount += 1; x++;
      } else {
        out.push('<ins style="background:#dcfce7;color:#166534;text-decoration:underline;padding:0 2px;border-radius:3px;">' + escHtml(b[y]) + '</ins>');
        addedCount += 1; y++;
      }
    }
    while (x < m) {
      out.push('<del style="background:#fee2e2;color:#991b1b;text-decoration:line-through;padding:0 2px;border-radius:3px;">' + escHtml(a[x++]) + '</del>');
      removedCount += 1;
    }
    while (y < n) {
      out.push('<ins style="background:#dcfce7;color:#166534;text-decoration:underline;padding:0 2px;border-radius:3px;">' + escHtml(b[y++]) + '</ins>');
      addedCount += 1;
    }

    return {
      html: out.join(' '),
      addedCount: addedCount,
      removedCount: removedCount,
      unchangedCount: unchangedCount,
      mode: 'word'
    };
  }

  // ===== 3. Auto-Correct & Text Expander =====
  var DEFAULT_AUTOCORRECT = {
    '--': '\u2014',
    '...': '\u2026',
    '(c)': '\u00A9',
    '(r)': '\u00AE',
    '(tm)': '\u2122',
    '->': '\u2192',
    '<-': '\u2190',
    '<=>': '\u21D4'
  };

  function createTextExpander(customSnippets) {
    var snippets = Object.assign({}, DEFAULT_AUTOCORRECT, customSnippets || {});

    function setSnippet(trigger, expansion) {
      var key = String(trigger || '').trim();
      if (!key) return false;
      snippets[key] = String(expansion == null ? '' : expansion);
      return true;
    }

    function expand(text) {
      var out = String(text || '');
      // Longest triggers first so <=> matches before ->
      var keys = Object.keys(snippets).sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (out.indexOf(k) !== -1) out = out.split(k).join(snippets[k]);
      }
      return out;
    }

    function list() { return Object.assign({}, snippets); }
    return { setSnippet: setSnippet, expand: expand, list: list };
  }

  // ===== 4. Paper Themes & Zen Focus CSS =====
  var PAPER_THEMES = {
    white: { label: 'Print White', bg: '#ffffff', text: '#0f172a', border: '#e2e8f0' },
    sepia: { label: 'Warm Sepia', bg: '#fbf6ea', text: '#2c2219', border: '#e6d8be' },
    night: { label: 'Night Ink', bg: '#0f172a', text: '#e2e8f0', border: '#334155' }
  };

  function buildWriterThemeCss(themeKey, zenFocus) {
    var t = PAPER_THEMES[themeKey] || PAPER_THEMES.white;
    var css =
      '#s3WordEditor { background:' + t.bg + ' !important; color:' + t.text + ' !important; border-color:' + t.border + ' !important; }\n';
    if (zenFocus) {
      css +=
        '#s3WordEditor { max-width: 720px !important; margin: 16px auto !important; padding: 32px 36px !important; line-height: 1.75 !important; }\n' +
        '#s3WordRibbon, #s3WordDocBar { opacity: 0.25; transition: opacity 0.2s; }\n' +
        '#s3WordRibbon:hover, #s3WordDocBar:hover { opacity: 1; }\n';
    }
    return css;
  }

  // ===== 5. Citation & Bibliography Generator (APA / MLA / IEEE / Chicago) =====
  function formatCitation(meta, style) {
    meta = meta || {};
    var author = String(meta.author || 'Anonymous').trim();
    var year = String(meta.year || 'n.d.').trim();
    var title = String(meta.title || 'Untitled Work').trim();
    var publisher = String(meta.publisher || '').trim();
    var st = String(style || 'APA').toUpperCase();

    if (st === 'MLA') {
      return author + '. "' + title + '."' + (publisher ? ' ' + publisher + ',' : '') + ' ' + year + '.';
    }
    if (st === 'IEEE') {
      return author + ', "' + title + ',"' + (publisher ? ' ' + publisher + ',' : '') + ' ' + year + '.';
    }
    if (st === 'CHICAGO') {
      return author + '. ' + year + '. ' + title + '.' + (publisher ? ' ' + publisher + '.' : '');
    }
    // Default APA
    return author + ' (' + year + '). ' + title + '.' + (publisher ? ' ' + publisher + '.' : '');
  }

  // ===== 6. Clean Markdown & Standalone HTML Export =====
  function htmlToCleanMarkdown(html) {
    var s = String(html || '');
    s = s.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n\n');
    s = s.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n\n');
    s = s.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n\n');
    s = s.replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**');
    s = s.replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*');
    s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
    s = s.replace(/<br\s*\/?>/gi, '\n');
    s = s.replace(/<\/p>/gi, '\n\n');
    s = s.replace(/<[^>]+>/g, '');
    s = s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
    return s.replace(/\n{3,}/g, '\n\n').trim();
  }

  var SAFE_EXPORT_TAGS = new Set([
    'a', 'b', 'blockquote', 'br', 'caption', 'code', 'col', 'colgroup', 'dd',
    'del', 'div', 'dl', 'dt', 'em', 'figcaption', 'figure', 'h1', 'h2', 'h3',
    'h4', 'h5', 'h6', 'hr', 'i', 'img', 'ins', 'li', 'mark', 'ol', 'p', 'pre',
    's', 'small', 'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td',
    'tfoot', 'th', 'thead', 'tr', 'u', 'ul'
  ]);
  var SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);
  var SAFE_IMG_DATA_RE = /^data:image\/(?:png|jpe?g|gif|webp);base64,/i;

  function isSafeExportUrl(attrName, rawVal) {
    var trimmed = String(rawVal || '').replace(/[\u0000-\u0020]+/g, '');
    if (!trimmed || trimmed.charAt(0) === '#' || trimmed.charAt(0) === '/' || trimmed.charAt(0) === '.') return true;
    if (attrName === 'src' && SAFE_IMG_DATA_RE.test(trimmed)) return true;
    try {
      var parsed = new URL(trimmed, 'https://example.invalid/');
      return SAFE_LINK_PROTOCOLS.has(parsed.protocol);
    } catch (_) {
      return false;
    }
  }

  function sanitizeExportHtml(html) {
    if (typeof DOMParser === 'undefined') return escHtml(html);
    var doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    Array.from(doc.body.querySelectorAll('*')).forEach(function (el) {
      var tag = el.tagName.toLowerCase();
      if (!SAFE_EXPORT_TAGS.has(tag)) { el.remove(); return; }
      Array.from(el.attributes).forEach(function (attr) {
        var name = attr.name.toLowerCase();
        if (name.slice(0, 2) === 'on' || name === 'srcdoc' || name === 'formaction') {
          el.removeAttribute(attr.name);
          return;
        }
        if ((name === 'href' || name === 'src' || name === 'xlink:href') && !isSafeExportUrl(name, attr.value)) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return doc.body.innerHTML;
  }

  function buildStandaloneStyledHtml(title, bodyHtml) {
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + escHtml(title || 'Document') + '</title>' +
      '<style>body{font-family:Inter,system-ui,sans-serif;max-width:780px;margin:32px auto;padding:0 20px;line-height:1.65;color:#0f172a;}h1,h2,h3{break-after:avoid;}p,li{widows:3;orphans:3;}table{border-collapse:collapse;width:100%;}td,th{border:1px solid #cbd5e1;padding:6px 8px;}</style>' +
      '</head><body>' + sanitizeExportHtml(bodyHtml) + '</body></html>';
  }

  var api = {
    createCommentsStore: createCommentsStore,
    compareDocuments: compareDocuments,
    createTextExpander: createTextExpander,
    PAPER_THEMES: PAPER_THEMES,
    buildWriterThemeCss: buildWriterThemeCss,
    formatCitation: formatCitation,
    htmlToCleanMarkdown: htmlToCleanMarkdown,
    sanitizeExportHtml: sanitizeExportHtml,
    buildStandaloneStyledHtml: buildStandaloneStyledHtml,
    escHtml: escHtml
  };

  root.__sdsV82 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v8.0 Part V8-2 — Lazy-Mounted Collaboration & Productivity UI
 * Zero boot-time modal DOM; registered dormant in window.__sdsV7Lazy as 'v82-docs-collab'.
 * 32px trigger pill in #s3WordStatusBar, 40px+ modal buttons, 100dvh, 30s blob timers, 0 native dialogs.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV82) return;
  var V82 = window.__sdsV82;
  var lazy = window.__sdsV7Lazy || null;

  var modalEl = null;
  var themeStyleEl = null;
  var activeTab = 'comments';
  var commentFilter = 'open';
  var currentTheme = 'white';
  var zenMode = false;
  var comments = null;
  var expander = null;
  var lastCompare = null;
  var statusMsg = '';

  function ensureStores() {
    if (!comments) comments = V82.createCommentsStore();
    if (!expander) expander = V82.createTextExpander();
  }

  function getEditor() { return document.getElementById('s3WordEditor'); }

  function applyTheme() {
    if (!themeStyleEl) {
      themeStyleEl = document.createElement('style');
      themeStyleEl.id = 'sdsV82WriterThemeCss';
      document.head.appendChild(themeStyleEl);
    }
    themeStyleEl.textContent = V82.buildWriterThemeCss(currentTheme, zenMode);
  }

  function triggerDownload(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    window.__sdsClickAnchor(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  function renderTabBody() {
    if (!modalEl) return;
    ensureStores();
    var body = document.getElementById('v82CollabTabBody');
    if (!body) return;
    var banner = statusMsg ? '<div style="font-size:12px;color:#047857;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:8px 10px;">' + V82.escHtml(statusMsg) + '</div>' : '';

    if (activeTab === 'comments') {
      var list = comments.list({ status: commentFilter });
      var cards = list.map(function (c) {
        var reps = c.replies.map(function (r) {
          return '<div style="margin-top:4px;padding-left:8px;border-left:2px solid #cbd5e1;font-size:12px;"><strong>' + V82.escHtml(r.author) + ':</strong> ' + V82.escHtml(r.text) + '</div>';
        }).join('');
        return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;font-size:12px;display:flex;flex-direction:column;gap:6px;">' +
          '<div style="display:flex;justify-content:space-between;"><strong>' + V82.escHtml(c.author) + '</strong><span style="color:#64748b;">' + V82.escHtml(c.status.toUpperCase()) + '</span></div>' +
          (c.anchorText ? '<div style="font-style:italic;color:#475569;">"' + V82.escHtml(c.anchorText) + '"</div>' : '') +
          '<div>' + V82.escHtml(c.text) + '</div>' + reps +
          '<div style="display:flex;gap:6px;">' +
          '<button type="button" data-v82-act="' + (c.status === 'open' ? 'resolve' : 'reopen') + '" data-v82-id="' + V82.escHtml(c.id) + '" style="flex:1;padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;font-weight:600;cursor:pointer;">' + (c.status === 'open' ? 'Resolve' : 'Reopen') + '</button>' +
          '</div></div>';
      }).join('');
      body.innerHTML = banner +
        '<div style="display:flex;gap:6px;">' +
        '<button type="button" data-v82-filter="open" style="flex:1;padding:6px;border-radius:8px;border:1px solid #cbd5e1;background:' + (commentFilter === 'open' ? '#0f172a' : '#fff') + ';color:' + (commentFilter === 'open' ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">Open</button>' +
        '<button type="button" data-v82-filter="resolved" style="flex:1;padding:6px;border-radius:8px;border:1px solid #cbd5e1;background:' + (commentFilter === 'resolved' ? '#0f172a' : '#fff') + ';color:' + (commentFilter === 'resolved' ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">Resolved</button>' +
        '<button type="button" data-v82-filter="all" style="flex:1;padding:6px;border-radius:8px;border:1px solid #cbd5e1;background:' + (commentFilter === 'all' ? '#0f172a' : '#fff') + ';color:' + (commentFilter === 'all' ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">All</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
        '<input id="v82CommentInput" type="text" placeholder="Add margin comment..." style="flex:1;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
        '<button type="button" id="v82AddCommentBtn" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Post</button>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + (cards || '<div style="font-size:12px;color:#64748b;">No comments in this view.</div>') + '</div>';
    } else if (activeTab === 'compare') {
      body.innerHTML = banner +
        '<div style="font-size:12px;color:#475569;">Paste two versions to generate a word-level redline diff:</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<textarea id="v82DocA" rows="3" placeholder="Original version..." style="width:100%;font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></textarea>' +
        '<textarea id="v82DocB" rows="3" placeholder="Revised version..." style="width:100%;font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></textarea>' +
        '</div>' +
        '<button type="button" id="v82RunCompareBtn" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Compare Documents</button>' +
        (lastCompare ? '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;font-size:12px;background:#f8fafc;"><strong>+' + lastCompare.addedCount + ' added · -' + lastCompare.removedCount + ' removed</strong><div style="margin-top:6px;line-height:1.6;">' + lastCompare.html + '</div></div>' : '');
    } else if (activeTab === 'cite') {
      body.innerHTML = banner +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<input id="v82CiteAuthor" type="text" placeholder="Author (e.g. Knuth, D.)" style="font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '<input id="v82CiteYear" type="text" placeholder="Year (e.g. 2026)" style="font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '<input id="v82CiteTitle" type="text" placeholder="Title" style="font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '<select id="v82CiteStyle" style="font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;"><option value="APA">APA</option><option value="MLA">MLA</option><option value="IEEE">IEEE</option><option value="CHICAGO">Chicago</option></select>' +
        '</div>' +
        '<button type="button" id="v82InsertCiteBtn" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Insert Formatted Citation</button>' +
        '<div style="border-top:1px solid #e2e8f0;padding-top:10px;display:flex;gap:8px;">' +
        '<button type="button" id="v82RunAutoCorrectBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;font-weight:600;cursor:pointer;">Run Smart Auto-Correct</button>' +
        '</div>';
    } else {
      body.innerHTML = banner +
        '<div style="display:flex;gap:6px;">' +
        Object.keys(V82.PAPER_THEMES).map(function (k) {
          var active = currentTheme === k;
          return '<button type="button" data-v82-theme="' + k + '" style="flex:1;padding:8px;border-radius:8px;border:1px solid ' + (active ? '#0f172a' : '#cbd5e1') + ';background:' + (active ? '#0f172a' : '#fff') + ';color:' + (active ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">' + V82.escHtml(V82.PAPER_THEMES[k].label) + '</button>';
        }).join('') +
        '</div>' +
        '<button type="button" id="v82ToggleZenBtn" style="padding:8px 12px;border-radius:8px;border:1px solid #0f172a;background:' + (zenMode ? '#0f172a' : '#fff') + ';color:' + (zenMode ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">' + (zenMode ? 'Exit Zen Focus Mode' : 'Enter Zen Focus Mode') + '</button>' +
        '<div style="display:flex;gap:8px;border-top:1px solid #e2e8f0;padding-top:10px;">' +
        '<button type="button" id="v82ExportMdBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Export Markdown (.md)</button>' +
        '<button type="button" id="v82ExportHtmlBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #0f172a;background:#fff;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Export Styled HTML</button>' +
        '</div>';
    }
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'v82DocsCollabModal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'z-index:99997;background:rgba(15,23,42,0.55);height:100dvh;';
    modalEl.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;touch-action:none;">' +
      '<div><div style="font-weight:700;font-size:14px;">Review, Compare &amp; Cite (v8.0)</div><div style="font-size:11px;color:#64748b;">Comments · Diff · Citations · Zen &amp; Export</div></div>' +
      '<button type="button" id="v82CloseBtn" style="min-height:40px;min-width:40px;border:none;background:transparent;font-size:20px;cursor:pointer;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:4px;padding:10px 16px 0;border-bottom:1px solid #f1f5f9;overflow-x:auto;">' +
      '<button type="button" data-v82-tab="comments" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Comments</button>' +
      '<button type="button" data-v82-tab="compare" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Compare</button>' +
      '<button type="button" data-v82-tab="cite" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Citations</button>' +
      '<button type="button" data-v82-tab="zen" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Zen &amp; Export</button>' +
      '</div>' +
      '<div id="v82CollabTabBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'v82CloseBtn') {
        modalEl.classList.add('hidden');
        if (lazy && lazy.profile.autoSuspendInactive) lazy.suspend('v82-docs-collab');
        return;
      }
      var tabBtn = e.target.closest('[data-v82-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-v82-tab');
        statusMsg = '';
        modalEl.querySelectorAll('[data-v82-tab]').forEach(function (b) {
          b.style.background = b === tabBtn ? '#f1f5f9' : 'transparent';
        });
        renderTabBody();
        return;
      }
      var fltBtn = e.target.closest('[data-v82-filter]');
      if (fltBtn) { commentFilter = fltBtn.getAttribute('data-v82-filter'); renderTabBody(); return; }

      var actBtn = e.target.closest('[data-v82-act]');
      if (actBtn) {
        var cid = actBtn.getAttribute('data-v82-id');
        if (actBtn.getAttribute('data-v82-act') === 'resolve') comments.resolve(cid);
        else comments.reopen(cid);
        renderTabBody();
        return;
      }

      var thBtn = e.target.closest('[data-v82-theme]');
      if (thBtn) { currentTheme = thBtn.getAttribute('data-v82-theme'); applyTheme(); renderTabBody(); return; }

      var ed = getEditor();
      if (e.target.id === 'v82AddCommentBtn') {
        var txt = String((document.getElementById('v82CommentInput') || {}).value || '').trim();
        var sel = window.getSelection && window.getSelection();
        if (txt) {
          comments.addComment({ text: txt, anchorText: sel ? sel.toString() : '' });
          statusMsg = 'Comment added.';
          renderTabBody();
        }
      } else if (e.target.id === 'v82RunCompareBtn') {
        var a = String((document.getElementById('v82DocA') || {}).value || '');
        var b = String((document.getElementById('v82DocB') || {}).value || '');
        lastCompare = V82.compareDocuments(a, b);
        renderTabBody();
      } else if (e.target.id === 'v82InsertCiteBtn') {
        var formatted = V82.formatCitation({
          author: (document.getElementById('v82CiteAuthor') || {}).value,
          year: (document.getElementById('v82CiteYear') || {}).value,
          title: (document.getElementById('v82CiteTitle') || {}).value
        }, (document.getElementById('v82CiteStyle') || {}).value);
        if (ed) ed.insertAdjacentHTML('beforeend', '<p class="sds-citation" style="font-size:12px;color:#334155;">' + V82.escHtml(formatted) + '</p>');
        statusMsg = 'Citation inserted into document.';
        renderTabBody();
      } else if (e.target.id === 'v82RunAutoCorrectBtn' && ed) {
        var tw = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, null);
        var tNode;
        while ((tNode = tw.nextNode())) {
          var pTag = tNode.parentNode && tNode.parentNode.nodeName;
          if (pTag === 'CODE' || pTag === 'PRE' || pTag === 'SCRIPT' || pTag === 'STYLE') continue;
          tNode.nodeValue = expander.expand(tNode.nodeValue || '');
        }
        statusMsg = 'Smart typography & snippets applied.';
        renderTabBody();
      } else if (e.target.id === 'v82ToggleZenBtn') {
        zenMode = !zenMode;
        applyTheme();
        renderTabBody();
      } else if (e.target.id === 'v82ExportMdBtn' && ed) {
        triggerDownload(V82.htmlToCleanMarkdown(ed.innerHTML), 'sds-document.md', 'text/markdown;charset=utf-8');
        statusMsg = 'Exported Markdown (.md).';
        renderTabBody();
      } else if (e.target.id === 'v82ExportHtmlBtn' && ed) {
        triggerDownload(V82.buildStandaloneStyledHtml('SDS Document', ed.innerHTML), 'sds-document.html', 'text/html;charset=utf-8');
        statusMsg = 'Exported Styled HTML (.html).';
        renderTabBody();
      }
    });

    return modalEl;
  }

  function openCollab() {
    var m = ensureModal();
    m.classList.remove('hidden');
    renderTabBody();
  }

  if (lazy) {
    lazy.register('v82-docs-collab', {
      studio: 'docs-collab',
      label: 'Review & Cite (v8.0)',
      activate: function () { ensureStores(); return { open: openCollab, comments: comments }; },
      suspend: function () { lastCompare = null; if (modalEl) modalEl.classList.add('hidden'); }
    });
  }

  function mountTrigger() {
    var bar = document.getElementById('s3WordStatusBar');
    if (!bar || document.getElementById('v82DocsCollabOpenBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v82DocsCollabOpenBtn';
    btn.textContent = 'Review & Cite';
    btn.title = 'Threaded Comments, Document Compare, Citations, Zen Mode & Markdown Export';
    btn.style.cssText = 'margin-left:6px;padding:2px 8px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:11px;font-weight:600;cursor:pointer;min-height:32px;';
    btn.addEventListener('click', function () {
      if (lazy) lazy.activate('v82-docs-collab');
      openCollab();
    });
    bar.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger, { once: true });
  } else {
    mountTrigger();
  }

  window.__sdsV82Open = function () {
    if (lazy) lazy.activate('v82-docs-collab');
    openCollab();
  };
})();
;

/* === Round 1 Parity Upgrade (v9.0-r3 Hardened): r1_06_ai_copilot.js === */
;
/* === SDS PDF Studio v9.0-r2 — r1_06_ai_copilot.js ===
 * Round 1: Unified Side-Panel AI Copilot & 100% Offline Proofreading / Readability Analyzer.
 * Works across PDF, Word, Sheets, and Slides.
 * - Uses existing Gemini API key from localStorage ('pdf_markup_studio_gemini_cfg_v1') when configured.
 * - Full offline Proofreading & Readability Analyzer works with ZERO API key.
 * - Registers commands with window.SDSCmd.registerMany(...) under module: 'collab'.
 * - Exposes window.__sdsR1AiCopilot.
 */
(function () {
  'use strict';

  if (window.__sdsR1AiCopilot && window.__sdsR1AiCopilot.__initialized) return;

  const GEMINI_KEY_STORAGE = 'pdf_markup_studio_gemini_cfg_v1';
  const AUTO_FAILOVER_CHAIN = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.5-pro',
    'gemini-2.0-flash'
  ];
  const INVALID_CODENAMES = new Set([
    'gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon', 'gemini-4-argon',
    'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash',
    'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'
  ]);

  const TONES = ['Formal', 'Concise', 'Academic', 'Friendly'];
  const LANGUAGES = [
    'Spanish', 'French', 'German', 'Hindi', 'Telugu', 'Chinese (Simplified)',
    'Japanese', 'Korean', 'Arabic', 'Portuguese', 'Italian', 'Russian'
  ];
  const DOC_SCOPES = ['Auto', 'PDF', 'Word', 'Sheets', 'Slides'];

  const STOP_WORDS = new Set([
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for',
    'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his',
    'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my',
    'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if',
    'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like',
    'time', 'no', 'just', 'him', 'know', 'take', 'into', 'your', 'some', 'could',
    'them', 'see', 'other', 'than', 'then', 'now', 'only', 'come', 'its', 'over',
    'also', 'after', 'use', 'two', 'how', 'our', 'work', 'well', 'way', 'even',
    'new', 'want', 'because', 'any', 'these', 'most', 'us', 'is', 'am', 'are',
    'was', 'were', 'been', 'being', 'has', 'had', 'did', 'does', 'very', 'more'
  ]);

  const WORDY_PHRASES = [
    ['in order to', 'to'],
    ['due to the fact that', 'because'],
    ['at this point in time', 'now'],
    ['in the event that', 'if'],
    ['for the purpose of', 'to / for'],
    ['with regard to', 'regarding'],
    ['with respect to', 'about'],
    ['in spite of the fact that', 'although'],
    ['on a daily basis', 'daily'],
    ['at the present time', 'currently'],
    ['in the near future', 'soon'],
    ['has the ability to', 'can'],
    ['have the ability to', 'can'],
    ['is able to', 'can'],
    ['are able to', 'can'],
    ['a large number of', 'many'],
    ['the vast majority of', 'most'],
    ['make a decision', 'decide'],
    ['take into consideration', 'consider'],
    ['give consideration to', 'consider'],
    ['in a timely manner', 'promptly'],
    ['it is important to note that', '(cut filler)'],
    ['it should be noted that', '(cut filler)'],
    ['each and every', 'every'],
    ['first and foremost', 'first'],
    ['past history', 'history'],
    ['end result', 'result'],
    ['future plans', 'plans'],
    ['completely eliminate', 'eliminate'],
    ['basic fundamentals', 'fundamentals'],
    ['whether or not', 'whether'],
    ['as a matter of fact', 'in fact'],
    ['until such time as', 'until'],
    ['in close proximity to', 'near'],
    ['prior to', 'before'],
    ['subsequent to', 'after'],
    ['utilize', 'use'],
    ['commence', 'start']
  ];

  const IRREGULAR_PARTICIPLES = new Set([
    'beaten', 'become', 'begun', 'bent', 'bitten', 'blown', 'broken', 'brought',
    'built', 'bought', 'caught', 'chosen', 'cut', 'dealt', 'done', 'drawn',
    'driven', 'eaten', 'fallen', 'fed', 'felt', 'found', 'flown', 'forgotten',
    'forgiven', 'frozen', 'given', 'gone', 'grown', 'held', 'hidden', 'hit',
    'hurt', 'kept', 'known', 'laid', 'led', 'left', 'lent', 'let', 'lost',
    'made', 'meant', 'met', 'paid', 'put', 'read', 'ridden', 'risen', 'run',
    'said', 'seen', 'sold', 'sent', 'set', 'shaken', 'shown', 'shut', 'sold',
    'spent', 'spoken', 'spread', 'stolen', 'struck', 'sung', 'sunk', 'swept',
    'sworn', 'taken', 'taught', 'thought', 'thrown', 'told', 'torn', 'understood',
    'woken', 'won', 'worn', 'written', 'been'
  ]);

  let currentTab = 'copilot'; // 'copilot' | 'proofread'
  let activeAbortController = null;
  let lastResultText = '';

  function readGeminiConfig() {
    try {
      const raw = localStorage.getItem(GEMINI_KEY_STORAGE);
      if (!raw) return { apiKey: '', model: 'auto', configured: false };
      const cfg = JSON.parse(raw);
      const apiKey = (cfg && typeof cfg.apiKey === 'string') ? cfg.apiKey.trim() : '';
      const rawModel = (cfg && typeof cfg.model === 'string') ? cfg.model.trim() : 'auto';
      const model = (rawModel && !INVALID_CODENAMES.has(rawModel)) ? rawModel : 'auto';
      return { apiKey, model, configured: apiKey.length > 10 };
    } catch (_) {
      return { apiKey: '', model: 'auto', configured: false };
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showInlineToast(msg, isError) {
    const toast = document.getElementById('r1Ai_toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.background = isError ? '#991b1b' : '#0f172a';
    toast.style.borderColor = isError ? '#ef4444' : '#334155';
    toast.classList.add('r1Ai_show');
    clearTimeout(toast.__timer);
    toast.__timer = setTimeout(() => toast.classList.remove('r1Ai_show'), 2800);
  }

  function countSyllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    let cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const groups = cleaned.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function isPastParticiple(token) {
    const w = token.toLowerCase();
    if (IRREGULAR_PARTICIPLES.has(w)) return true;
    if (w.length >= 4 && /(ed|en)$/.test(w)) {
      if (new Set(['need', 'red', 'bed', 'fed', 'led', 'open', 'often', 'even', 'then', 'when', 'seven', 'eleven', 'green', 'between', 'screen', 'teen', 'keen', 'queen', 'seen', 'been', 'speed', 'seed', 'feed', 'bleed', 'breed']).has(w)) {
        return w === 'fed' || w === 'led' || w === 'seen' || w === 'been';
      }
      return true;
    }
    return false;
  }

  function analyzeOffline(rawText) {
    const text = String(rawText || '');
    const trimmed = text.trim();
    if (!trimmed) {
      return {
        words: 0, chars: 0, charsNoSpaces: 0, sentences: 0, paragraphs: 0,
        syllables: 0, fkGrade: 0, readingEase: 0, easeLabel: 'No text',
        readingMinutes: 0, readingSeconds: 0, speakingSeconds: 0,
        passiveMatches: [], repeatedConsecutive: [], overusedWords: [],
        wordyMatches: [], annotatedHtml: ''
      };
    }

    const wordsList = trimmed.match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)*/g) || [];
    const wordCount = wordsList.length;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s+/g, '').length;
    const sentenceMatches = trimmed.split(/[.!?]+(?:\s+|$)/).filter((s) => s.trim().length > 0);
    const sentences = Math.max(1, sentenceMatches.length);
    const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length || 1;

    let syllables = 0;
    const alphaWords = [];
    for (const w of wordsList) {
      if (/[A-Za-z]/.test(w)) {
        syllables += countSyllables(w);
        alphaWords.push(w);
      }
    }
    const evalWords = Math.max(1, alphaWords.length || wordCount);

    // Flesch-Kincaid Grade Level & Flesch Reading Ease
    const fkGradeRaw = 0.39 * (evalWords / sentences) + 11.8 * (syllables / evalWords) - 15.59;
    const fkGrade = Math.max(0, Math.round(fkGradeRaw * 10) / 10);
    const easeRaw = 206.835 - 1.015 * (evalWords / sentences) - 84.6 * (syllables / evalWords);
    const readingEase = Math.max(0, Math.min(100, Math.round(easeRaw * 10) / 10));

    let easeLabel = 'Standard';
    if (readingEase >= 90) easeLabel = 'Very Easy';
    else if (readingEase >= 80) easeLabel = 'Easy';
    else if (readingEase >= 70) easeLabel = 'Fairly Easy';
    else if (readingEase >= 60) easeLabel = 'Standard';
    else if (readingEase >= 50) easeLabel = 'Fairly Difficult';
    else if (readingEase >= 30) easeLabel = 'Difficult';
    else easeLabel = 'Very Difficult';

    // Reading time (~225 WPM), speaking time (~140 WPM)
    const totalReadSec = Math.ceil((wordCount / 225) * 60);
    const readingMinutes = Math.floor(totalReadSec / 60);
    const readingSeconds = totalReadSec % 60;
    const speakingSeconds = Math.ceil((wordCount / 140) * 60);

    // Collect highlight spans: { start, end, type, label }
    const spans = [];

    // 1. Passive-voice detector: be-verb + optional adverb + past participle
    const passiveMatches = [];
    const passiveRe = /\b(am|is|are|was|were|be|been|being)\s+((?:not|also|already|never|often|always|quickly|carefully|slowly|easily|widely|frequently|recently|currently|commonly|officially|automatically|directly|strictly|properly|completely|fully|partially|newly|jointly|well|badly|largely|mainly|mostly|just|still|even|now|soon|then)\s+)?([A-Za-z]+)\b/gi;
    let m;
    while ((m = passiveRe.exec(text)) !== null) {
      if (isPastParticiple(m[3])) {
        const matchStr = m[0];
        passiveMatches.push(matchStr);
        spans.push({
          start: m.index,
          end: m.index + matchStr.length,
          type: 'passive',
          tip: 'Possible passive voice — consider active voice'
        });
      }
    }

    // 2. Repeated consecutive words ("the the")
    const repeatedConsecutive = [];
    const repeatRe = /\b([A-Za-z]+)\s+\1\b/gi;
    while ((m = repeatRe.exec(text)) !== null) {
      repeatedConsecutive.push(m[0]);
      spans.push({
        start: m.index,
        end: m.index + m[0].length,
        type: 'repeat',
        tip: 'Consecutive repeated word'
      });
    }

    // 3. Overused non-stop words (>= 3 occurrences and >= 4% of words when wordCount >= 15)
    const freqMap = new Map();
    for (const w of alphaWords) {
      const lw = w.toLowerCase();
      if (lw.length < 4 || STOP_WORDS.has(lw)) continue;
      freqMap.set(lw, (freqMap.get(lw) || 0) + 1);
    }
    const overusedWords = [];
    const thresholdCount = wordCount >= 40 ? 4 : 3;
    for (const [word, count] of freqMap.entries()) {
      if (count >= thresholdCount && (count / evalWords) >= 0.03) {
        overusedWords.push({ word, count });
      }
    }
    overusedWords.sort((a, b) => b.count - a.count);

    // 4. Wordiness highlighter
    const wordyMatches = [];
    for (const [phrase, suggestion] of WORDY_PHRASES) {
      const escapedPhrase = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wRe = new RegExp('\\b' + escapedPhrase + '\\b', 'gi');
      while ((m = wRe.exec(text)) !== null) {
        wordyMatches.push({ phrase: m[0], suggestion });
        spans.push({
          start: m.index,
          end: m.index + m[0].length,
          type: 'wordy',
          tip: 'Wordy: try "' + suggestion + '"'
        });
      }
    }

    // Build non-overlapping annotated HTML (priority: repeat > wordy > passive)
    const priority = { repeat: 3, wordy: 2, passive: 1 };
    spans.sort((a, b) => (a.start - b.start) || (priority[b.type] - priority[a.type]));
    const merged = [];
    let cursorEnd = -1;
    for (const s of spans) {
      if (s.start < cursorEnd) continue;
      merged.push(s);
      cursorEnd = s.end;
    }

    let annotatedHtml = '';
    let pos = 0;
    for (const s of merged) {
      annotatedHtml += escapeHtml(text.slice(pos, s.start));
      const cls = s.type === 'passive' ? 'r1Ai_hl_passive' : (s.type === 'repeat' ? 'r1Ai_hl_repeat' : 'r1Ai_hl_wordy');
      annotatedHtml += '<mark class="' + cls + '" title="' + escapeHtml(s.tip) + '">' + escapeHtml(text.slice(s.start, s.end)) + '</mark>';
      pos = s.end;
    }
    annotatedHtml += escapeHtml(text.slice(pos)).replace(/\n/g, '<br>');
    annotatedHtml = annotatedHtml.replace(/\n/g, '<br>');

    return {
      words: wordCount,
      chars,
      charsNoSpaces,
      sentences,
      paragraphs,
      syllables,
      fkGrade,
      readingEase,
      easeLabel,
      readingMinutes,
      readingSeconds,
      speakingSeconds,
      passiveMatches,
      repeatedConsecutive,
      overusedWords: overusedWords.slice(0, 8),
      wordyMatches,
      annotatedHtml
    };
  }

  function buildPrompt(action, input, opts) {
    const scope = (opts && opts.scope && opts.scope !== 'Auto') ? ('Context: ' + opts.scope + ' document.\n\n') : '';
    switch (action) {
      case 'summarize':
        return scope + 'Summarize the following content clearly with a concise headline sentence followed by 3–6 crisp bullet points covering key facts, numbers, and conclusions:\n\n' + input;
      case 'rewrite':
        return scope + 'Rewrite the following text in a ' + (opts.tone || 'Formal') + ' tone. Preserve all facts, numbers, and meaning. Output only the rewritten text:\n\n' + input;
      case 'translate':
        return scope + 'Translate the following text accurately into ' + (opts.language || 'Spanish') + '. Preserve formatting, numbers, and tone. Output only the translation:\n\n' + input;
      case 'actions':
        return scope + 'Extract all concrete action items, tasks, owners, and deadlines from the following text as a structured checklist. If owner or deadline is unspecified, mark [TBD]:\n\n' + input;
      case 'excel':
        return 'You are an expert spreadsheet engineer. Explain or generate the exact Excel / Google Sheets formula for the following request. Provide: (1) Formula in a code line, (2) Short explanation of each argument, (3) One edge-case tip (e.g., blank cells, errors):\n\n' + input;
      case 'slides':
        return 'Generate a clean, structured slide deck outline based on the following topic or source text. For each slide include: Slide #, Title, 3–4 concise bullet points, and a 1-line visual/chart suggestion:\n\n' + input;
      default:
        return scope + input;
    }
  }

  function offlineFallbackResponse(action, input, opts) {
    const stats = analyzeOffline(input);
    const lines = input.trim().split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const sents = input.trim().split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

    if (action === 'summarize') {
      const top = sents.slice(0, 3).map((s) => '• ' + s).join('\n');
      return '[Offline Mode — No Gemini API Key configured]\nExtractive Summary (' + stats.words + ' words, Grade ' + stats.fkGrade + '):\n\n' + (top || '• ' + input.slice(0, 220)) + '\n\nConfigure your Gemini API key for full AI summarization.';
    }
    if (action === 'actions') {
      const cueRe = /\b(must|should|need to|needs to|will|please|action|todo|to-do|deadline|due|by\s+\w+|follow up|schedule|send|review|approve|submit|prepare|update|create|finalize)\b/i;
      const hits = lines.concat(sents).filter((x) => cueRe.test(x));
      const uniq = Array.from(new Set(hits)).slice(0, 10);
      return '[Offline Mode — Rule-Based Extraction]\n' + (uniq.length ? uniq.map((x) => '☐ ' + x).join('\n') : 'No obvious action verbs detected. Add sentences with "need to", "will", "due", etc., or configure a Gemini API key.');
    }
    if (action === 'excel') {
      return '[Offline Mode — Formula Helper]\nCommon Excel / Sheets patterns:\n• Lookup: =XLOOKUP(A2, D:D, E:E, "Not Found")\n• Conditional Sum: =SUMIFS(C:C, A:A, "North", B:B, ">100")\n• Dynamic Filter: =FILTER(A2:C100, B2:B100="Approved")\n• Safe Divide: =IFERROR(A2/B2, 0)\n• Clean Text: =TRIM(PROPER(A2))\n\nConfigure a Gemini API key to explain or generate custom formulas for:\n"' + input.slice(0, 160) + '"';
    }
    if (action === 'slides') {
      const title = lines[0] ? lines[0].slice(0, 60) : 'Untitled Presentation';
      return '[Offline Mode — Outline Template]\nSlide 1: ' + title + '\n  • Overview & objective\n  • Audience takeaway\n\nSlide 2: Key Context & Facts\n  • ' + (sents[0] || 'Core background point') + '\n  • Word count: ' + stats.words + ' | Read time: ' + stats.readingMinutes + 'm ' + stats.readingSeconds + 's\n\nSlide 3: Deep Dive\n  • ' + (sents[1] || 'Supporting analysis') + '\n\nSlide 4: Recommendations & Next Steps\n  • Priority action items\n  • Owners & timeline\n\nConfigure a Gemini API key to tailor a full custom deck outline.';
    }
    return '[Offline Mode — No Gemini API Key configured]\nAction "' + action + '"' + (opts && opts.tone ? ' (' + opts.tone + ')' : '') + (opts && opts.language ? ' (' + opts.language + ')' : '') + ' requires a Gemini API key.\n\nMeanwhile, switch to the "Offline Proofread" tab for 100% offline Readability, Passive-Voice, Repeated-Word, and Wordiness analysis.';
  }

  async function callGemini(promptText, signal) {
    const cfg = readGeminiConfig();
    if (!cfg.configured) {
      return { ok: false, offline: true, text: '', error: 'Gemini API key not configured.' };
    }
    const models = cfg.model && cfg.model !== 'auto'
      ? [cfg.model].concat(AUTO_FAILOVER_CHAIN.filter((m) => m !== cfg.model))
      : AUTO_FAILOVER_CHAIN.slice();

    let lastErr = null;
    for (const model of models) {
      try {
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.apiKey);
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: promptText }] }] }),
          signal
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          const msg = (data && data.error && data.error.message) || ('HTTP ' + resp.status);
          lastErr = new Error(msg);
          if (resp.status === 401 || resp.status === 403 || (resp.status === 400 && /api[_ ]?key|invalid/i.test(errText || ''))) break;
          continue;
        }
        const rawParts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
        const visibleParts = rawParts.filter((p) => !p.thought && typeof p.text === 'string' && p.text.length > 0);
        const finalParts = visibleParts.length ? visibleParts : rawParts.filter((p) => typeof p.text === 'string');
        const text = finalParts.map((p) => p.text || '').join('\n').trim();
        if (text) return { ok: true, offline: false, text, model };
        lastErr = new Error('Empty response from Gemini API.');
      } catch (err) {
        if (err && err.name === 'AbortError') throw err;
        lastErr = err;
      }
    }
    return { ok: false, offline: false, text: '', error: lastErr ? lastErr.message : 'Gemini request failed.' };
  }

  function injectStyles() {
    if (document.getElementById('r1Ai_styles')) return;
    const style = document.createElement('style');
    style.id = 'r1Ai_styles';
    style.textContent = `
      #r1Ai_drawer {
        position: fixed;
        top: 0;
        right: 0;
        width: min(440px, 100vw);
        height: var(--sds-vvh, 100dvh);
        background: #0f172a;
        color: #f1f5f9;
        border-left: 1px solid #334155;
        box-shadow: -8px 0 32px rgba(0, 0, 0, 0.45);
        z-index: 99990;
        display: none;
        flex-direction: column;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.45;
        box-sizing: border-box;
      }
      #r1Ai_drawer.r1Ai_open { display: flex; }
      #r1Ai_drawer *, #r1Ai_drawer *::before, #r1Ai_drawer *::after { box-sizing: border-box; }
      .r1Ai_header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        background: #111827;
        border-bottom: 1px solid #334155;
        gap: 8px;
      }
      .r1Ai_titleWrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .r1Ai_title { font-size: 14px; font-weight: 700; color: #f8fafc; white-space: nowrap; }
      .r1Ai_keyBadge {
        font-size: 11px;
        padding: 2px 7px;
        border-radius: 999px;
        font-weight: 600;
        border: 1px solid transparent;
        white-space: nowrap;
      }
      .r1Ai_keyBadge.r1Ai_online { background: #064e3b; color: #6ee7b7; border-color: #059669; }
      .r1Ai_keyBadge.r1Ai_offline { background: #334155; color: #e2e8f0; border-color: #475569; }
      .r1Ai_btn {
        min-height: 40px;
        min-width: 40px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #f1f5f9;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .r1Ai_btn:hover { background: #334155; border-color: #475569; }
      .r1Ai_btnPrimary { background: #2563eb; border-color: #3b82f6; color: #ffffff; }
      .r1Ai_btnPrimary:hover { background: #1d4ed8; }
      .r1Ai_btnDanger { background: #7f1d1d; border-color: #991b1b; color: #fecaca; }
      .r1Ai_tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        background: #111827;
        border-bottom: 1px solid #334155;
      }
      .r1Ai_tab {
        min-height: 42px;
        border: none;
        border-bottom: 2px solid transparent;
        background: transparent;
        color: #94a3b8;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .r1Ai_tab.r1Ai_active { color: #60a5fa; border-bottom-color: #3b82f6; background: #1e293b; }
      .r1Ai_body {
        flex: 1;
        overflow-y: auto;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .r1Ai_row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .r1Ai_label { font-size: 12px; font-weight: 600; color: #cbd5e1; }
      .r1Ai_select {
        min-height: 40px; height: 40px;
        min-height: 40px;
        padding: 0 8px;
        border-radius: 6px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #f8fafc;
        font-size: 13px;
        max-width: 100%;
      }
      .r1Ai_textarea {
        width: 100%;
        min-height: 118px;
        padding: 10px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #0b1220;
        color: #f8fafc;
        font-family: inherit;
        font-size: 13px;
        resize: vertical;
      }
      .r1Ai_textarea:focus { outline: 2px solid #3b82f6; outline-offset: 0; }
      .r1Ai_actionGrid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .r1Ai_output {
        width: 100%;
        min-height: 130px;
        max-height: 280px;
        overflow-y: auto;
        padding: 10px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #111827;
        color: #e2e8f0;
        white-space: pre-wrap;
        word-break: break-word;
        font-size: 13px;
      }
      .r1Ai_metrics {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }
      .r1Ai_card {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 8px;
        text-align: center;
      }
      .r1Ai_metricVal { font-size: 16px; font-weight: 700; color: #f8fafc; }
      .r1Ai_metricLbl { font-size: 11px; color: #94a3b8; }
      .r1Ai_preview {
        padding: 10px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #0b1220;
        color: #e2e8f0;
        max-height: 200px;
        overflow-y: auto;
        line-height: 1.6;
        word-break: break-word;
      }
      .r1Ai_hl_passive { background: rgba(245, 158, 11, 0.28); color: #fef3c7; border-bottom: 1px solid #f59e0b; border-radius: 3px; padding: 0 2px; }
      .r1Ai_hl_repeat { background: rgba(244, 63, 94, 0.30); color: #ffe4e6; border-bottom: 1px solid #f43f5e; border-radius: 3px; padding: 0 2px; }
      .r1Ai_hl_wordy { background: rgba(56, 189, 248, 0.26); color: #e0f2fe; border-bottom: 1px solid #38bdf8; border-radius: 3px; padding: 0 2px; }
      .r1Ai_legend { display: flex; gap: 10px; flex-wrap: wrap; font-size: 11px; color: #cbd5e1; }
      .r1Ai_listBox {
        background: #111827;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 12px;
        color: #cbd5e1;
      }
      .r1Ai_listBox strong { color: #f8fafc; }
      #r1Ai_toast {
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 10px 14px;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        z-index: 100000;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease;
      }
      #r1Ai_toast.r1Ai_show { opacity: 1; }
      .r1Ai_hidden { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  function updateKeyBadge() {
    const badge = document.getElementById('r1Ai_keyBadge');
    const keyBtn = document.getElementById('r1Ai_openKeyBtn');
    if (!badge) return;
    const cfg = readGeminiConfig();
    if (cfg.configured) {
      badge.textContent = 'Gemini Ready';
      badge.className = 'r1Ai_keyBadge r1Ai_online';
      if (keyBtn) keyBtn.classList.add('r1Ai_hidden');
    } else {
      badge.textContent = 'Offline Mode';
      badge.className = 'r1Ai_keyBadge r1Ai_offline';
      if (keyBtn) keyBtn.classList.remove('r1Ai_hidden');
    }
  }

  function switchTab(tab) {
    currentTab = tab === 'proofread' ? 'proofread' : 'copilot';
    const copilotTab = document.getElementById('r1Ai_tabCopilot');
    const proofTab = document.getElementById('r1Ai_tabProofread');
    const copilotPane = document.getElementById('r1Ai_paneCopilot');
    const proofPane = document.getElementById('r1Ai_paneProofread');
    if (copilotTab) copilotTab.classList.toggle('r1Ai_active', currentTab === 'copilot');
    if (proofTab) proofTab.classList.toggle('r1Ai_active', currentTab === 'proofread');
    if (copilotPane) copilotPane.classList.toggle('r1Ai_hidden', currentTab !== 'copilot');
    if (proofPane) proofPane.classList.toggle('r1Ai_hidden', currentTab !== 'proofread');
    if (currentTab === 'proofread') renderProofread();
  }

  function renderProofread() {
    const inputEl = document.getElementById('r1Ai_input');
    const outEl = document.getElementById('r1Ai_proofMetrics');
    const previewEl = document.getElementById('r1Ai_proofPreview');
    const issuesEl = document.getElementById('r1Ai_proofIssues');
    if (!inputEl || !outEl || !previewEl || !issuesEl) return;

    const a = analyzeOffline(inputEl.value);
    outEl.innerHTML =
      '<div class="r1Ai_card"><div class="r1Ai_metricVal">' + a.words + '</div><div class="r1Ai_metricLbl">Words</div></div>' +
      '<div class="r1Ai_card"><div class="r1Ai_metricVal">' + a.chars + '</div><div class="r1Ai_metricLbl">Chars (' + a.charsNoSpaces + ' ns)</div></div>' +
      '<div class="r1Ai_card"><div class="r1Ai_metricVal">' + a.sentences + '</div><div class="r1Ai_metricLbl">Sentences</div></div>' +
      '<div class="r1Ai_card"><div class="r1Ai_metricVal">' + a.fkGrade + '</div><div class="r1Ai_metricLbl">FK Grade</div></div>' +
      '<div class="r1Ai_card"><div class="r1Ai_metricVal">' + a.readingEase + '</div><div class="r1Ai_metricLbl">' + escapeHtml(a.easeLabel) + '</div></div>' +
      '<div class="r1Ai_card"><div class="r1Ai_metricVal">' + a.readingMinutes + 'm ' + a.readingSeconds + 's</div><div class="r1Ai_metricLbl">Read Time</div></div>';

    previewEl.innerHTML = a.annotatedHtml || '<span style="color:#64748b;">Paste or pull text above to analyze offline — zero API key required.</span>';

    const sections = [];
    if (a.passiveMatches.length) {
      sections.push('<div><strong>Passive voice (' + a.passiveMatches.length + '):</strong> ' + escapeHtml(a.passiveMatches.slice(0, 10).join(', ')) + '</div>');
    }
    if (a.repeatedConsecutive.length) {
      sections.push('<div><strong>Consecutive repeats (' + a.repeatedConsecutive.length + '):</strong> ' + escapeHtml(a.repeatedConsecutive.join(', ')) + '</div>');
    }
    if (a.overusedWords.length) {
      sections.push('<div><strong>Overused words:</strong> ' + escapeHtml(a.overusedWords.map((o) => o.word + ' (' + o.count + '×)').join(', ')) + '</div>');
    }
    if (a.wordyMatches.length) {
      const uniqueWordy = [];
      const seen = new Set();
      for (const w of a.wordyMatches) {
        const key = w.phrase.toLowerCase();
        if (!seen.has(key)) { seen.add(key); uniqueWordy.push('"' + w.phrase + '" → ' + w.suggestion); }
      }
      sections.push('<div><strong>Wordiness (' + a.wordyMatches.length + '):</strong> ' + escapeHtml(uniqueWordy.slice(0, 10).join('; ')) + '</div>');
    }
    if (!sections.length && a.words > 0) {
      sections.push('<div style="color:#6ee7b7;">No passive-voice, consecutive repeat, or wordiness issues detected.</div>');
    }
    issuesEl.innerHTML = sections.join('<div style="height:6px;"></div>') || '<span style="color:#64748b;">Diagnostics will appear here.</span>';
  }

  async function runAction(action) {
    const inputEl = document.getElementById('r1Ai_input');
    const outEl = document.getElementById('r1Ai_output');
    const statusEl = document.getElementById('r1Ai_status');
    const cancelBtn = document.getElementById('r1Ai_cancelBtn');
    const toneEl = document.getElementById('r1Ai_toneSelect');
    const langEl = document.getElementById('r1Ai_langSelect');
    const scopeEl = document.getElementById('r1Ai_scopeSelect');
    if (!inputEl || !outEl) return;

    const text = inputEl.value.trim();
    if (!text) {
      showInlineToast('Enter or pull some text first.', true);
      inputEl.focus();
      return;
    }

    if (action === 'proofread') {
      switchTab('proofread');
      renderProofread();
      return;
    }

    const opts = {
      tone: toneEl ? toneEl.value : 'Formal',
      language: langEl ? langEl.value : 'Spanish',
      scope: scopeEl ? scopeEl.value : 'Auto'
    };

    updateKeyBadge();
    const cfg = readGeminiConfig();
    if (!cfg.configured) {
      const fb = offlineFallbackResponse(action, text, opts);
      outEl.textContent = fb;
      lastResultText = fb;
      if (statusEl) statusEl.textContent = 'Offline fallback (no API key)';
      return;
    }

    if (activeAbortController) {
      try { activeAbortController.abort(); } catch (_) {}
    }
    activeAbortController = new AbortController();
    if (cancelBtn) cancelBtn.classList.remove('r1Ai_hidden');
    if (statusEl) statusEl.textContent = 'Running ' + action + ' via Gemini…';
    outEl.textContent = 'Thinking…';

    try {
      const prompt = buildPrompt(action, text, opts);
      const res = await callGemini(prompt, activeAbortController.signal);
      if (res.ok) {
        outEl.textContent = res.text;
        lastResultText = res.text;
        if (statusEl) statusEl.textContent = 'Done (' + res.model + ')';
      } else {
        const fb = offlineFallbackResponse(action, text, opts);
        outEl.textContent = 'Error: ' + res.error + '\n\n' + fb;
        lastResultText = fb;
        if (statusEl) statusEl.textContent = 'Gemini error — showed offline fallback';
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        if (statusEl) statusEl.textContent = 'Cancelled';
        outEl.textContent = 'Request cancelled.';
      } else {
        if (statusEl) statusEl.textContent = 'Error';
        outEl.textContent = 'Request failed: ' + (err && err.message ? err.message : String(err));
      }
    } finally {
      activeAbortController = null;
      if (cancelBtn) cancelBtn.classList.add('r1Ai_hidden');
    }
  }

  function pullSelection() {
    const inputEl = document.getElementById('r1Ai_input');
    if (!inputEl) return;
    let sel = '';
    try { sel = String(window.getSelection ? window.getSelection().toString() : '').trim(); } catch (_) {}
    if (sel) {
      inputEl.value = sel;
      showInlineToast('Pulled selected text (' + sel.length + ' chars).');
      if (currentTab === 'proofread') renderProofread();
    } else {
      showInlineToast('No text selected on page.', true);
    }
  }

  function ensureDrawer() {
    let drawer = document.getElementById('r1Ai_drawer');
    if (drawer) return drawer;

    injectStyles();

    drawer = document.createElement('aside');
    drawer.id = 'r1Ai_drawer';
    drawer.setAttribute('aria-label', 'AI Copilot and Offline Proofreading');
    drawer.innerHTML =
      '<div class="r1Ai_header">' +
        '<div class="r1Ai_titleWrap">' +
          '<span class="r1Ai_title">AI Copilot</span>' +
          '<span id="r1Ai_keyBadge" class="r1Ai_keyBadge r1Ai_offline">Offline Mode</span>' +
        '</div>' +
        '<div class="r1Ai_row">' +
          '<button type="button" id="r1Ai_openKeyBtn" class="r1Ai_btn" title="Configure Gemini API key">Set Key</button>' +
          '<button type="button" id="r1Ai_closeBtn" class="r1Ai_btn" aria-label="Close AI Copilot">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="r1Ai_tabs">' +
        '<button type="button" id="r1Ai_tabCopilot" class="r1Ai_tab r1Ai_active">AI Copilot</button>' +
        '<button type="button" id="r1Ai_tabProofread" class="r1Ai_tab">Offline Proofread</button>' +
      '</div>' +
      '<div class="r1Ai_body">' +
        '<div class="r1Ai_row" style="justify-content:space-between;">' +
          '<label class="r1Ai_label" for="r1Ai_scopeSelect">Doc:</label>' +
          '<select id="r1Ai_scopeSelect" class="r1Ai_select" aria-label="Document context">' +
            DOC_SCOPES.map((s) => '<option value="' + escapeHtml(s) + '">' + escapeHtml(s) + '</option>').join('') +
          '</select>' +
          '<button type="button" id="r1Ai_pullBtn" class="r1Ai_btn">Pull Selection</button>' +
          '<button type="button" id="r1Ai_clearBtn" class="r1Ai_btn">Clear</button>' +
        '</div>' +
        '<textarea id="r1Ai_input" class="r1Ai_textarea" placeholder="Paste text, formula prompt, or pull selected text from PDF, Word, Sheets, or Slides…"></textarea>' +

        '<div id="r1Ai_paneCopilot" style="display:flex;flex-direction:column;gap:8px;">' +
          '<div class="r1Ai_actionGrid">' +
            '<button type="button" id="r1Ai_btnSummarize" class="r1Ai_btn r1Ai_btnPrimary">Summarize</button>' +
            '<button type="button" id="r1Ai_btnActions" class="r1Ai_btn">Extract Actions</button>' +
            '<button type="button" id="r1Ai_btnExcel" class="r1Ai_btn">Excel Formula</button>' +
            '<button type="button" id="r1Ai_btnSlides" class="r1Ai_btn">Slide Outline</button>' +
          '</div>' +
          '<div class="r1Ai_row">' +
            '<select id="r1Ai_toneSelect" class="r1Ai_select" style="flex:1;" aria-label="Rewrite tone">' +
              TONES.map((t) => '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>').join('') +
            '</select>' +
            '<button type="button" id="r1Ai_btnRewrite" class="r1Ai_btn" style="min-width:116px;">Rewrite Tone</button>' +
          '</div>' +
          '<div class="r1Ai_row">' +
            '<select id="r1Ai_langSelect" class="r1Ai_select" style="flex:1;" aria-label="Target language">' +
              LANGUAGES.map((l) => '<option value="' + escapeHtml(l) + '">' + escapeHtml(l) + '</option>').join('') +
            '</select>' +
            '<button type="button" id="r1Ai_btnTranslate" class="r1Ai_btn" style="min-width:116px;">Translate</button>' +
          '</div>' +
          '<div class="r1Ai_row" style="justify-content:space-between;">' +
            '<span id="r1Ai_status" class="r1Ai_label">Ready</span>' +
            '<div class="r1Ai_row">' +
              '<button type="button" id="r1Ai_cancelBtn" class="r1Ai_btn r1Ai_btnDanger r1Ai_hidden">Cancel</button>' +
              '<button type="button" id="r1Ai_copyOutBtn" class="r1Ai_btn">Copy</button>' +
            '</div>' +
          '</div>' +
          '<div id="r1Ai_output" class="r1Ai_output">Output will appear here. Works with Gemini API when configured, and includes instant offline fallbacks.</div>' +
        '</div>' +

        '<div id="r1Ai_paneProofread" class="r1Ai_hidden" style="display:flex;flex-direction:column;gap:8px;">' +
          '<div class="r1Ai_row" style="justify-content:space-between;">' +
            '<span class="r1Ai_label">100% Offline Analyzer (0 API key)</span>' +
            '<button type="button" id="r1Ai_btnAnalyze" class="r1Ai_btn r1Ai_btnPrimary">Analyze</button>' +
          '</div>' +
          '<div id="r1Ai_proofMetrics" class="r1Ai_metrics"></div>' +
          '<div class="r1Ai_legend">' +
            '<span><mark class="r1Ai_hl_passive">Passive voice</mark></span>' +
            '<span><mark class="r1Ai_hl_repeat">Repeated word</mark></span>' +
            '<span><mark class="r1Ai_hl_wordy">Wordy phrase</mark></span>' +
          '</div>' +
          '<div id="r1Ai_proofPreview" class="r1Ai_preview"></div>' +
          '<div id="r1Ai_proofIssues" class="r1Ai_listBox"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(drawer);

    const toast = document.createElement('div');
    toast.id = 'r1Ai_toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);

    // Wire events
    document.getElementById('r1Ai_closeBtn').addEventListener('click', closeDrawer);
    document.getElementById('r1Ai_tabCopilot').addEventListener('click', () => switchTab('copilot'));
    document.getElementById('r1Ai_tabProofread').addEventListener('click', () => switchTab('proofread'));
    document.getElementById('r1Ai_pullBtn').addEventListener('click', pullSelection);
    document.getElementById('r1Ai_clearBtn').addEventListener('click', () => {
      document.getElementById('r1Ai_input').value = '';
      if (currentTab === 'proofread') renderProofread();
    });
    document.getElementById('r1Ai_openKeyBtn').addEventListener('click', () => {
      const modal = document.getElementById('geminiApiModal');
      if (modal) {
        closeDrawer(); modal.style.zIndex = '100001'; modal.classList.remove('hidden');
        const inp = document.getElementById('geminiApiKeyInput');
        if (inp) inp.focus();
      } else {
        showInlineToast('Open Studio API Settings to save a Gemini key.');
      }
    });
    document.getElementById('r1Ai_btnSummarize').addEventListener('click', () => runAction('summarize'));
    document.getElementById('r1Ai_btnActions').addEventListener('click', () => runAction('actions'));
    document.getElementById('r1Ai_btnExcel').addEventListener('click', () => runAction('excel'));
    document.getElementById('r1Ai_btnSlides').addEventListener('click', () => runAction('slides'));
    document.getElementById('r1Ai_btnRewrite').addEventListener('click', () => runAction('rewrite'));
    document.getElementById('r1Ai_btnTranslate').addEventListener('click', () => runAction('translate'));
    document.getElementById('r1Ai_btnAnalyze').addEventListener('click', () => renderProofread());
    document.getElementById('r1Ai_cancelBtn').addEventListener('click', () => {
      if (activeAbortController) activeAbortController.abort();
    });
    document.getElementById('r1Ai_copyOutBtn').addEventListener('click', async () => {
      const txt = lastResultText || (document.getElementById('r1Ai_output') || {}).textContent || '';
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        showInlineToast('Copied output to clipboard.');
      } catch (_) {
        showInlineToast('Select and copy text manually.', true);
      }
    });
    document.getElementById('r1Ai_input').addEventListener('input', () => {
      if (currentTab === 'proofread') renderProofread();
    });

    updateKeyBadge();
    return drawer;
  }

  function openDrawer(tab, initialAction) {
    const drawer = ensureDrawer();
    updateKeyBadge();
    drawer.classList.add('r1Ai_open');
    switchTab(tab || 'copilot');
    if (initialAction) {
      const inputEl = document.getElementById('r1Ai_input');
      if (inputEl && !inputEl.value.trim()) {
        let sel = '';
        try { sel = String(window.getSelection ? window.getSelection().toString() : '').trim(); } catch (_) {}
        if (sel) inputEl.value = sel;
      }
      if (initialAction === 'proofread') renderProofread();
      else if (inputEl && inputEl.value.trim()) runAction(initialAction);
    }
  }

  function closeDrawer() {
    const drawer = document.getElementById('r1Ai_drawer');
    if (drawer) drawer.classList.remove('r1Ai_open');
  }

  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return false;
    window.SDSCmd.registerMany([
      {
        id: 'r1.ai.open',
        label: 'AI Copilot: Open Side Panel',
        category: 'AI Copilot',
        keywords: 'ai copilot assistant gemini panel pdf word sheets slides',
        module: 'collab',
        run: () => openDrawer('copilot')
      },
      {
        id: 'r1.ai.summarize',
        label: 'AI Copilot: Summarize Text',
        category: 'AI Copilot',
        keywords: 'ai summarize summary tldr brief',
        module: 'collab',
        run: () => openDrawer('copilot', 'summarize')
      },
      {
        id: 'r1.ai.rewrite',
        label: 'AI Copilot: Rewrite Tone',
        category: 'AI Copilot',
        keywords: 'ai rewrite tone formal concise academic friendly',
        module: 'collab',
        run: () => openDrawer('copilot', 'rewrite')
      },
      {
        id: 'r1.ai.translate',
        label: 'AI Copilot: Translate (12 Languages)',
        category: 'AI Copilot',
        keywords: 'ai translate language spanish french german hindi telugu chinese japanese korean arabic portuguese italian russian',
        module: 'collab',
        run: () => openDrawer('copilot', 'translate')
      },
      {
        id: 'r1.ai.actions',
        label: 'AI Copilot: Extract Action Items',
        category: 'AI Copilot',
        keywords: 'ai action items tasks todo checklist extract',
        module: 'collab',
        run: () => openDrawer('copilot', 'actions')
      },
      {
        id: 'r1.ai.excel',
        label: 'AI Copilot: Explain / Generate Excel Formula',
        category: 'AI Copilot',
        keywords: 'ai excel sheets formula xlookup sumifs filter',
        module: 'collab',
        run: () => openDrawer('copilot', 'excel')
      },
      {
        id: 'r1.ai.slides',
        label: 'AI Copilot: Generate Slide Outline',
        category: 'AI Copilot',
        keywords: 'ai slides presentation outline deck',
        module: 'collab',
        run: () => openDrawer('copilot', 'slides')
      },
      {
        id: 'r1.ai.proofread',
        label: 'Offline Proofread & Readability Analyzer',
        category: 'AI Copilot',
        keywords: 'offline proofread readability flesch kincaid passive voice repeated word wordiness',
        module: 'collab',
        run: () => openDrawer('proofread', 'proofread')
      }
    ]);
    return true;
  }

  function init() {
    registerCommands();
    if (window.SDSBus && typeof window.SDSBus.on === 'function') {
      window.SDSBus.on('gemini:configChanged', updateKeyBadge);
    }
  }

  window.__sdsR1AiCopilot = {
    __initialized: true,
    version: '1.0.0',
    open: openDrawer,
    close: closeDrawer,
    runAction,
    analyzeOffline,
    readGeminiConfig,
    registerCommands,
    languages: LANGUAGES.slice(),
    tones: TONES.slice()
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
;

/* === Round 1 Parity Upgrade (v9.0-r3 Hardened): r1_07_collab_diff.js === */
;
/* === SDS PDF Studio v9.0-r2 — r1_07_collab_diff.js ===
 * Round 1: Local Version History Timeline (SDSStore), Line/Word Diff Viewer,
 * and Yjs CRDT Offline-Merge Packet Sync (SDSCdn.load('yjs')).
 * Self-contained IIFE; zero native dialogs, zero backdrop-blur, >=40px modal tap targets.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__sdsR1CollabDiff) return;

  var STORE_NAME = 'meta';
  var STORE_KEY = 'r1_collab_snapshots_v1';
  var AUTO_KEY = 'r1_collab_autosnap_v1';
  var MAX_SNAPSHOTS = 60;
  var AUTO_INTERVAL_MS = 60000;
  var YJS_PACKET_PREFIX = 'SDSYJS1:';

  var snapshots = [];
  var loadedFromStore = false;
  var autoSnapEnabled = false;
  var autoSnapTimer = null;
  var lastAutoText = '';

  var modalEl = null;
  var activeTab = 'history';
  var statusMsg = '';
  var statusKind = 'info'; // info | ok | err
  var diffMode = 'line'; // line | word
  var diffLeftId = '__active__';
  var diffRightId = '';
  var lastDiffResult = null;
  var yjsMod = null;
  var yjsDoc = null;
  var yjsLastPacket = '';
  var yjsBusy = false;
  var scratchText = '';
  var seq = 1;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function byteLength(str) {
    var s = String(str || '');
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
    return s.length;
  }

  function formatBytes(bytes) {
    var b = Math.max(0, Number(bytes || 0));
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso || '');
      return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (_) {
      return String(iso || '');
    }
  }

  function bytesToBase64(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
    if (typeof Buffer !== 'undefined') return Buffer.from(u8).toString('base64');
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < u8.length; i += chunk) {
      var slice = u8.subarray(i, Math.min(i + chunk, u8.length));
      bin += String.fromCharCode.apply(null, slice);
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    var clean = String(b64 || '').replace(/\s+/g, '');
    if (!clean) return new Uint8Array(0);
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(clean, 'base64'));
    var bin;
    try {
      bin = atob(clean);
    } catch (_) {
      throw new Error('Invalid Base64 packet encoding');
    }
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function setStatus(msg, kind) {
    statusMsg = String(msg || '');
    statusKind = kind || 'info';
  }

  function getActiveEditorEl() {
    return (
      document.getElementById('s3WordEditor') ||
      document.querySelector('[data-sds-active-editor="true"]') ||
      null
    );
  }

  function getActiveText() {
    var ed = getActiveEditorEl();
    if (ed) {
      if (typeof ed.value === 'string') return ed.value;
      return String(ed.innerText != null ? ed.innerText : ed.textContent || '');
    }
    var scratch = document.getElementById('r1Collab_scratchInput');
    if (scratch && typeof scratch.value === 'string') {
      scratchText = scratch.value;
    }
    return scratchText;
  }

  function setActiveText(text) {
    var next = String(text == null ? '' : text);
    scratchText = next;
    var ed = getActiveEditorEl();
    if (ed) {
      if (typeof ed.value === 'string') {
        ed.value = next;
      } else {
        ed.innerText = next;
      }
      try {
        ed.dispatchEvent(new Event('input', { bubbles: true }));
      } catch (_) {}
      return true;
    }
    var scratch = document.getElementById('r1Collab_scratchInput');
    if (scratch) scratch.value = next;
    return false;
  }

  function getActiveDocTitle() {
    var titleEl = document.getElementById('s3WordDocTitle') || document.querySelector('[data-sds-doc-title]');
    if (titleEl) {
      var val = typeof titleEl.value === 'string' ? titleEl.value : titleEl.textContent;
      if (val && String(val).trim()) return String(val).trim();
    }
    return 'Active Document';
  }

  // ===== 1. Persistent Snapshot Store (window.SDSStore) =====
  async function loadSnapshots() {
    if (loadedFromStore) return snapshots;
    loadedFromStore = true;
    if (!window.SDSStore || typeof window.SDSStore.get !== 'function') return snapshots;
    try {
      var rec = await window.SDSStore.get(STORE_NAME, STORE_KEY);
      if (rec && Array.isArray(rec.items)) {
        snapshots = rec.items.slice(0, MAX_SNAPSHOTS);
      }
      var autoRec = await window.SDSStore.get(STORE_NAME, AUTO_KEY);
      if (autoRec && typeof autoRec.enabled === 'boolean') {
        autoSnapEnabled = autoRec.enabled;
        if (autoSnapEnabled) startAutoTimer();
      }
    } catch (err) {
      setStatus('Storage read unavailable; using in-memory history.', 'info');
    }
    if (!diffRightId && snapshots.length) diffRightId = snapshots[0].id;
    return snapshots;
  }

  async function persistSnapshots() {
    if (!window.SDSStore || typeof window.SDSStore.put !== 'function') return false;
    try {
      await window.SDSStore.put(STORE_NAME, {
        key: STORE_KEY,
        updatedAt: new Date().toISOString(),
        items: snapshots.slice(0, MAX_SNAPSHOTS)
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  async function persistAutoFlag() {
    if (!window.SDSStore || typeof window.SDSStore.put !== 'function') return false;
    try {
      await window.SDSStore.put(STORE_NAME, {
        key: AUTO_KEY,
        enabled: autoSnapEnabled,
        updatedAt: new Date().toISOString()
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  async function createSnapshot(label, source, customText) {
    await loadSnapshots();
    var text = customText != null ? String(customText) : getActiveText();
    var size = byteLength(text);
    var nowIso = new Date().toISOString();
    var snap = {
      id: 'snap_' + Date.now() + '_' + (seq++),
      label: String(label || '').trim() || (source === 'auto' ? 'Auto-checkpoint' : 'Checkpoint ' + (snapshots.length + 1)),
      docTitle: getActiveDocTitle(),
      source: source || 'manual',
      timestamp: nowIso,
      bytes: size,
      lines: text ? text.split(/\r?\n/).length : 0,
      text: text
    };
    snapshots.unshift(snap);
    if (snapshots.length > MAX_SNAPSHOTS) snapshots.length = MAX_SNAPSHOTS;
    if (!diffRightId) diffRightId = snap.id;
    lastAutoText = text;
    var saved = await persistSnapshots();
    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('collab:snapshot:created', { id: snap.id, label: snap.label, source: snap.source, bytes: snap.bytes });
    }
    return { snapshot: snap, persisted: saved };
  }

  async function restoreSnapshot(id) {
    await loadSnapshots();
    var snap = snapshots.find(function (s) { return s.id === id; });
    if (!snap) return null;
    var current = getActiveText();
    if (current && current !== snap.text) {
      await createSnapshot('Pre-restore backup', 'backup', current);
    }
    setActiveText(snap.text);
    lastAutoText = snap.text;
    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('collab:snapshot:restored', { id: snap.id, label: snap.label });
    }
    return snap;
  }

  async function deleteSnapshot(id) {
    await loadSnapshots();
    var idx = snapshots.findIndex(function (s) { return s.id === id; });
    if (idx === -1) return false;
    snapshots.splice(idx, 1);
    if (diffLeftId === id) diffLeftId = '__active__';
    if (diffRightId === id) diffRightId = snapshots.length ? snapshots[0].id : '';
    await persistSnapshots();
    return true;
  }

  async function clearSnapshots() {
    snapshots = [];
    diffLeftId = '__active__';
    diffRightId = '';
    lastDiffResult = null;
    await persistSnapshots();
  }

  function startAutoTimer() {
    stopAutoTimer();
    autoSnapTimer = setInterval(function () {
      if (!autoSnapEnabled) return;
      var text = getActiveText();
      if (!text || text === lastAutoText) return;
      createSnapshot('Auto-snapshot', 'auto', text).then(function () {
        if (modalEl && !modalEl.classList.contains('hidden') && activeTab === 'history') {
          renderTabBody();
        }
      }).catch(function () {});
    }, AUTO_INTERVAL_MS);
  }

  function stopAutoTimer() {
    if (autoSnapTimer) {
      clearInterval(autoSnapTimer);
      autoSnapTimer = null;
    }
  }

  async function setAutoSnapshot(enabled) {
    autoSnapEnabled = Boolean(enabled);
    if (autoSnapEnabled) {
      lastAutoText = getActiveText();
      startAutoTimer();
    } else {
      stopAutoTimer();
    }
    await persistAutoFlag();
    return autoSnapEnabled;
  }

  // ===== 2. Line / Word Diff Engine =====
  function computeLineDiff(textA, textB) {
    var a = String(textA || '').replace(/\r\n/g, '\n').split('\n');
    var b = String(textB || '').replace(/\r\n/g, '\n').split('\n');
    if (textA === '' && textB === '') {
      return { mode: 'line', added: 0, removed: 0, unchanged: 0, similarity: 100, rows: [] };
    }
    var m = a.length;
    var n = b.length;
    var rows = [];
    var added = 0, removed = 0, unchanged = 0;

    if (m * n > 200000) {
      var setA = new Set(a);
      var setB = new Set(b);
      var i;
      for (i = 0; i < m; i++) {
        if (setB.has(a[i])) {
          rows.push({ type: 'eq', text: a[i], lnA: i + 1, lnB: '' });
          unchanged++;
        } else {
          rows.push({ type: 'del', text: a[i], lnA: i + 1, lnB: '' });
          removed++;
        }
      }
      for (i = 0; i < n; i++) {
        if (!setA.has(b[i])) {
          rows.push({ type: 'add', text: b[i], lnA: '', lnB: i + 1 });
          added++;
        }
      }
      var denomFast = Math.max(1, unchanged + added + removed);
      return {
        mode: 'line-fast',
        added: added,
        removed: removed,
        unchanged: unchanged,
        similarity: Math.round((unchanged / denomFast) * 100),
        rows: rows
      };
    }

    var dp = new Array(m + 1);
    for (var r = 0; r <= m; r++) dp[r] = new Int32Array(n + 1);
    for (var x = m - 1; x >= 0; x--) {
      for (var y = n - 1; y >= 0; y--) {
        dp[x][y] = a[x] === b[y] ? dp[x + 1][y + 1] + 1 : (dp[x + 1][y] >= dp[x][y + 1] ? dp[x + 1][y] : dp[x][y + 1]);
      }
    }

    var ix = 0, iy = 0;
    while (ix < m && iy < n) {
      if (a[ix] === b[iy]) {
        rows.push({ type: 'eq', text: a[ix], lnA: ix + 1, lnB: iy + 1 });
        unchanged++;
        ix++; iy++;
      } else if (dp[ix + 1][iy] >= dp[ix][iy + 1]) {
        rows.push({ type: 'del', text: a[ix], lnA: ix + 1, lnB: '' });
        removed++;
        ix++;
      } else {
        rows.push({ type: 'add', text: b[iy], lnA: '', lnB: iy + 1 });
        added++;
        iy++;
      }
    }
    while (ix < m) {
      rows.push({ type: 'del', text: a[ix], lnA: ix + 1, lnB: '' });
      removed++;
      ix++;
    }
    while (iy < n) {
      rows.push({ type: 'add', text: b[iy], lnA: '', lnB: iy + 1 });
      added++;
      iy++;
    }

    var denom = Math.max(1, unchanged + added + removed);
    return {
      mode: 'line',
      added: added,
      removed: removed,
      unchanged: unchanged,
      similarity: Math.round((unchanged / denom) * 100),
      rows: rows
    };
  }

  function computeWordDiff(textA, textB) {
    var a = String(textA || '').split(/(\s+)/).filter(function (t) { return t.length > 0; });
    var b = String(textB || '').split(/(\s+)/).filter(function (t) { return t.length > 0; });
    var m = a.length;
    var n = b.length;
    if (m * n > 200000) {
      return computeLineDiff(textA, textB);
    }

    var dp = new Array(m + 1);
    for (var r = 0; r <= m; r++) dp[r] = new Int32Array(n + 1);
    for (var x = m - 1; x >= 0; x--) {
      for (var y = n - 1; y >= 0; y--) {
        dp[x][y] = a[x] === b[y] ? dp[x + 1][y + 1] + 1 : (dp[x + 1][y] >= dp[x][y + 1] ? dp[x + 1][y] : dp[x][y + 1]);
      }
    }

    var tokens = [];
    var added = 0, removed = 0, unchanged = 0;
    var ix = 0, iy = 0;
    while (ix < m && iy < n) {
      if (a[ix] === b[iy]) {
        tokens.push({ type: 'eq', text: a[ix] });
        if (a[ix].trim()) unchanged++;
        ix++; iy++;
      } else if (dp[ix + 1][iy] >= dp[ix][iy + 1]) {
        tokens.push({ type: 'del', text: a[ix] });
        if (a[ix].trim()) removed++;
        ix++;
      } else {
        tokens.push({ type: 'add', text: b[iy] });
        if (b[iy].trim()) added++;
        iy++;
      }
    }
    while (ix < m) {
      tokens.push({ type: 'del', text: a[ix] });
      if (a[ix].trim()) removed++;
      ix++;
    }
    while (iy < n) {
      tokens.push({ type: 'add', text: b[iy] });
      if (b[iy].trim()) added++;
      iy++;
    }

    var denom = Math.max(1, unchanged + added + removed);
    return {
      mode: 'word',
      added: added,
      removed: removed,
      unchanged: unchanged,
      similarity: Math.round((unchanged / denom) * 100),
      tokens: tokens
    };
  }

  function resolveVersionText(id) {
    if (id === '__active__') return { label: 'Active Text', text: getActiveText() };
    var snap = snapshots.find(function (s) { return s.id === id; });
    if (!snap) return { label: 'Missing Snapshot', text: '' };
    return { label: snap.label, text: snap.text };
  }

  function runDiff(leftId, rightId, mode) {
    var left = resolveVersionText(leftId || '__active__');
    var right = resolveVersionText(rightId || (snapshots[0] ? snapshots[0].id : '__active__'));
    var res = (mode === 'word' ? computeWordDiff(right.text, left.text) : computeLineDiff(right.text, left.text));
    res.leftLabel = left.label;
    res.rightLabel = right.label;
    lastDiffResult = res;
    return res;
  }

  function renderDiffHtml(diff) {
    if (!diff) {
      return '<div style="font-size:12px;color:#64748b;padding:12px;text-align:center;">Choose two versions and tap Compare to inspect additions and deletions.</div>';
    }
    var stats =
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;">' +
      '<span style="font-weight:700;color:#166534;background:#dcfce7;padding:2px 8px;border-radius:999px;">+' + diff.added + ' added</span>' +
      '<span style="font-weight:700;color:#991b1b;background:#fee2e2;padding:2px 8px;border-radius:999px;">-' + diff.removed + ' removed</span>' +
      '<span style="color:#475569;font-weight:600;">=' + diff.unchanged + ' unchanged</span>' +
      '<span style="margin-left:auto;color:#0f172a;font-weight:700;">' + diff.similarity + '% similar (' + escHtml(diff.mode) + ')</span>' +
      '</div>';

    var body = '';
    if (diff.mode === 'word' && Array.isArray(diff.tokens)) {
      var htmlTokens = diff.tokens.map(function (t) {
        if (t.type === 'add') {
          return '<ins style="background:#dcfce7;color:#166534;text-decoration:none;border-radius:3px;padding:0 1px;">' + escHtml(t.text) + '</ins>';
        }
        if (t.type === 'del') {
          return '<del style="background:#fee2e2;color:#991b1b;text-decoration:line-through;border-radius:3px;padding:0 1px;">' + escHtml(t.text) + '</del>';
        }
        return escHtml(t.text);
      }).join('');
      body = '<div style="margin-top:8px;border:1px solid #e2e8f0;border-radius:8px;padding:10px;background:#fff;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.65;white-space:pre-wrap;word-break:break-word;max-height:300px;overflow-y:auto;">' +
        (htmlTokens || '<span style="color:#64748b;">No text differences found.</span>') +
        '</div>';
    } else {
      var lineHtml = (diff.rows || []).map(function (row) {
        var bg = row.type === 'add' ? '#dcfce7' : (row.type === 'del' ? '#fee2e2' : '#ffffff');
        var fg = row.type === 'add' ? '#166534' : (row.type === 'del' ? '#991b1b' : '#334155');
        var sym = row.type === 'add' ? '+' : (row.type === 'del' ? '-' : ' ');
        return '<div style="display:flex;gap:8px;padding:2px 8px;background:' + bg + ';color:' + fg + ';border-bottom:1px solid #f1f5f9;">' +
          '<span style="width:28px;flex-shrink:0;text-align:right;color:#94a3b8;user-select:none;">' + escHtml(row.lnA) + '</span>' +
          '<span style="width:28px;flex-shrink:0;text-align:right;color:#94a3b8;user-select:none;">' + escHtml(row.lnB) + '</span>' +
          '<span style="width:12px;flex-shrink:0;font-weight:700;user-select:none;">' + sym + '</span>' +
          '<span style="white-space:pre-wrap;word-break:break-word;flex:1;">' + escHtml(row.text) + '</span>' +
          '</div>';
      }).join('');
      body = '<div style="margin-top:8px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.5;max-height:300px;overflow-y:auto;">' +
        (lineHtml || '<div style="padding:10px;color:#64748b;">No text differences found.</div>') +
        '</div>';
    }

    return stats +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Base: <strong>' + escHtml(diff.rightLabel) + '</strong> &rarr; Target: <strong>' + escHtml(diff.leftLabel) + '</strong></div>' +
      body;
  }

  // ===== 3. Yjs CRDT Offline-Merge Packet Sync =====
  async function ensureYjs() {
    if (yjsMod && yjsDoc) return { Y: yjsMod, doc: yjsDoc };
    if (!window.SDSCdn || typeof window.SDSCdn.load !== 'function') {
      throw new Error('window.SDSCdn loader is not available');
    }
    var mod = await window.SDSCdn.load('yjs');
    if (!mod || typeof mod.Doc !== 'function') {
      throw new Error('Yjs module failed to expose Doc constructor');
    }
    yjsMod = mod;
    if (!yjsDoc) yjsDoc = new yjsMod.Doc();
    return { Y: yjsMod, doc: yjsDoc };
  }

  function syncActiveTextIntoYDoc(Y, doc, text) {
    var target = String(text == null ? '' : text);
    var ytext = doc.getText('body');
    var current = ytext.toString();
    if (current === target) return;
    doc.transact(function () {
      if (current.length) ytext.delete(0, current.length);
      if (target.length) ytext.insert(0, target);
      var ymeta = doc.getMap('meta');
      ymeta.set('updatedAt', new Date().toISOString());
      ymeta.set('title', getActiveDocTitle());
    }, 'local-sync');
  }

  async function exportYjsPacket() {
    var pair = await ensureYjs();
    var Y = pair.Y;
    var doc = pair.doc;
    syncActiveTextIntoYDoc(Y, doc, getActiveText());
    var update = Y.encodeStateAsUpdate(doc);
    var packet = YJS_PACKET_PREFIX + bytesToBase64(update);
    yjsLastPacket = packet;
    return {
      packet: packet,
      bytes: update.length,
      textLength: doc.getText('body').length
    };
  }

  async function importYjsPacket(rawPacket) {
    var trimmed = String(rawPacket || '').trim();
    if (!trimmed) throw new Error('Paste a peer SDSYJS1 packet first');
    var b64 = trimmed.indexOf(YJS_PACKET_PREFIX) === 0 ? trimmed.slice(YJS_PACKET_PREFIX.length) : trimmed;
    var update = base64ToBytes(b64);
    if (!update.length) throw new Error('Empty Yjs update packet');

    var pair = await ensureYjs();
    var Y = pair.Y;
    var doc = pair.doc;
    syncActiveTextIntoYDoc(Y, doc, getActiveText());
    var beforeText = doc.getText('body').toString();

    Y.applyUpdate(doc, update, 'peer-merge');
    var mergedText = doc.getText('body').toString();

    if (mergedText !== beforeText) {
      await createSnapshot('Pre-Yjs-merge backup', 'backup', beforeText);
      setActiveText(mergedText);
      lastAutoText = mergedText;
    }

    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('collab:yjs:merged', { bytes: update.length, changed: mergedText !== beforeText });
    }
    return {
      bytes: update.length,
      changed: mergedText !== beforeText,
      mergedText: mergedText
    };
  }

  function resetYjsDoc() {
    if (yjsDoc && typeof yjsDoc.destroy === 'function') {
      try { yjsDoc.destroy(); } catch (_) {}
    }
    yjsDoc = yjsMod ? new yjsMod.Doc() : null;
    yjsLastPacket = '';
  }

  function downloadText(content, filename, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    if (typeof window.__sdsClickAnchor === 'function') {
      window.__sdsClickAnchor(a);
    } else {
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  // ===== 4. Modal UI (Zero backdrop-blur, >=40px tap targets, <=14px selects) =====
  function renderStatusBanner() {
    if (!statusMsg) return '';
    var bg = statusKind === 'ok' ? '#ecfdf5' : (statusKind === 'err' ? '#fef2f2' : '#f8fafc');
    var fg = statusKind === 'ok' ? '#065f46' : (statusKind === 'err' ? '#991b1b' : '#334155');
    var bd = statusKind === 'ok' ? '#a7f3d0' : (statusKind === 'err' ? '#fecaca' : '#e2e8f0');
    return '<div id="r1Collab_status" style="font-size:12px;color:' + fg + ';background:' + bg + ';border:1px solid ' + bd + ';border-radius:8px;padding:8px 10px;">' + escHtml(statusMsg) + '</div>';
  }

  function renderVersionOptions(selectedId) {
    var opts = ['<option value="__active__"' + (selectedId === '__active__' ? ' selected' : '') + '>Active Document Text</option>'];
    snapshots.forEach(function (s) {
      opts.push(
        '<option value="' + escHtml(s.id) + '"' + (selectedId === s.id ? ' selected' : '') + '>' +
        escHtml(s.label) + ' (' + formatBytes(s.bytes) + ')' +
        '</option>'
      );
    });
    return opts.join('');
  }

  function renderTabBody() {
    if (!modalEl) return;
    var body = document.getElementById('r1Collab_body');
    if (!body) return;

    var hasEditor = Boolean(getActiveEditorEl());
    var scratchBlock = hasEditor ? '' :
      '<label style="display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:600;color:#475569;">' +
      'Active Text Buffer (no #s3WordEditor detected)' +
      '<textarea id="r1Collab_scratchInput" rows="2" placeholder="Paste or type text to checkpoint, diff, or sync..." style="width:100%;font-size:14px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-family:ui-monospace,monospace;">' + escHtml(scratchText) + '</textarea>' +
      '</label>';

    if (activeTab === 'history') {
      var listHtml = snapshots.map(function (s) {
        var badgeBg = s.source === 'auto' ? '#e0f2fe' : (s.source === 'backup' ? '#fef3c7' : '#dcfce7');
        var badgeFg = s.source === 'auto' ? '#075985' : (s.source === 'backup' ? '#92400e' : '#166534');
        return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#fff;display:flex;flex-direction:column;gap:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
          '<div style="min-width:0;">' +
          '<div style="font-size:13px;font-weight:700;color:#0f172a;word-break:break-word;">' + escHtml(s.label) + '</div>' +
          '<div style="font-size:11px;color:#64748b;margin-top:2px;">' + escHtml(formatTime(s.timestamp)) + ' &middot; ' + formatBytes(s.bytes) + ' &middot; ' + s.lines + ' line(s)</div>' +
          '</div>' +
          '<span style="font-size:10px;font-weight:700;text-transform:uppercase;padding:3px 7px;border-radius:999px;background:' + badgeBg + ';color:' + badgeFg + ';flex-shrink:0;">' + escHtml(s.source) + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" data-r1-collab-restore="' + escHtml(s.id) + '" style="flex:1;min-height:40px;padding:0 10px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Restore</button>' +
          '<button type="button" data-r1-collab-diff-vs="' + escHtml(s.id) + '" style="flex:1;min-height:40px;padding:0 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Diff vs Active</button>' +
          '<button type="button" data-r1-collab-del="' + escHtml(s.id) + '" style="min-height:40px;min-width:44px;padding:0 10px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-size:12px;font-weight:600;cursor:pointer;">Delete</button>' +
          '</div></div>';
      }).join('');

      body.innerHTML =
        renderStatusBanner() +
        scratchBlock +
        '<div style="display:flex;gap:8px;align-items:center;">' +
        '<input id="r1Collab_labelInput" type="text" placeholder="Checkpoint name (optional)" style="flex:1;min-height:40px;font-size:14px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" />' +
        '<button type="button" id="r1Collab_saveSnapBtn" style="min-height:40px;padding:0 14px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">Save Checkpoint</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">' +
        '<label style="display:inline-flex;align-items:center;gap:8px;min-height:40px;font-size:12px;font-weight:600;color:#334155;cursor:pointer;">' +
        '<input id="r1Collab_autoToggle" type="checkbox"' + (autoSnapEnabled ? ' checked' : '') + ' style="width:18px;height:18px;" />' +
        'Auto-snapshot every 60s on change' +
        '</label>' +
        '<div style="display:flex;gap:6px;">' +
        '<button type="button" id="r1Collab_exportHistBtn" style="min-height:40px;padding:0 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Export JSON</button>' +
        '<button type="button" id="r1Collab_clearHistBtn" style="min-height:40px;padding:0 10px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-size:12px;font-weight:600;cursor:pointer;">Clear</button>' +
        '</div></div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        (listHtml || '<div style="font-size:12px;color:#64748b;padding:12px;text-align:center;border:1px dashed #cbd5e1;border-radius:10px;">No checkpoints saved yet. Create one above to start your local timeline.</div>') +
        '</div>';
    } else if (activeTab === 'diff') {
      if (!diffRightId && snapshots.length) diffRightId = snapshots[0].id;
      body.innerHTML =
        renderStatusBanner() +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<label style="display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:600;color:#475569;">Base Version' +
        '<select id="r1Collab_diffBaseSelect" style="min-height:40px;font-size:13px;padding:0 8px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;width:100%;box-sizing:border-box;">' +
        renderVersionOptions(diffRightId) +
        '</select></label>' +
        '<label style="display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:600;color:#475569;">Compare Against' +
        '<select id="r1Collab_diffTargetSelect" style="min-height:40px;font-size:13px;padding:0 8px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;width:100%;box-sizing:border-box;">' +
        renderVersionOptions(diffLeftId) +
        '</select></label>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
        '<button type="button" data-r1-collab-diffmode="line" style="min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #0f172a;background:' + (diffMode === 'line' ? '#0f172a' : '#fff') + ';color:' + (diffMode === 'line' ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">Line Diff</button>' +
        '<button type="button" data-r1-collab-diffmode="word" style="min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #0f172a;background:' + (diffMode === 'word' ? '#0f172a' : '#fff') + ';color:' + (diffMode === 'word' ? '#fff' : '#0f172a') + ';font-size:12px;font-weight:600;cursor:pointer;">Word Diff</button>' +
        '<button type="button" id="r1Collab_runDiffBtn" style="flex:1;min-height:40px;padding:0 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Compare Now</button>' +
        '</div>' +
        '<div id="r1Collab_diffOut">' + renderDiffHtml(lastDiffResult) + '</div>';
    } else {
      body.innerHTML =
        renderStatusBanner() +
        scratchBlock +
        '<div style="font-size:12px;color:#475569;line-height:1.5;">Offline-first <strong>Yjs CRDT</strong> packet sync loaded on demand via <code>SDSCdn.load(\'yjs\')</code>. Export a compact Base64 state delta and merge peer edits with zero server.</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" id="r1Collab_yjsExportBtn" style="flex:1;min-height:40px;padding:0 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Export CRDT Delta</button>' +
        '<button type="button" id="r1Collab_yjsImportBtn" style="flex:1;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #0f172a;background:#fff;color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;">Import &amp; Merge Peer</button>' +
        '</div>' +
        '<textarea id="r1Collab_yjsPacketBox" rows="5" placeholder="SDSYJS1:... packet appears here or paste a peer packet to merge" style="width:100%;font-size:13px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">' + escHtml(yjsLastPacket) + '</textarea>' +
        '<div style="display:flex;gap:8px;">' +
        '<button type="button" id="r1Collab_yjsCopyBtn" style="flex:1;min-height:40px;padding:0 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Copy Packet</button>' +
        '<button type="button" id="r1Collab_yjsResetBtn" style="min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-size:12px;font-weight:600;cursor:pointer;">Reset CRDT State</button>' +
        '</div>';
    }
  }

  function updateTabButtons() {
    if (!modalEl) return;
    modalEl.querySelectorAll('[data-r1-collab-tab]').forEach(function (b) {
      var active = b.getAttribute('data-r1-collab-tab') === activeTab;
      b.style.background = active ? '#f1f5f9' : 'transparent';
      b.style.color = active ? '#0f172a' : '#64748b';
    });
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'r1Collab_modal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,0.62);height:100dvh;display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;';
    modalEl.innerHTML =
      '<div id="r1Collab_dialog" role="dialog" aria-modal="true" aria-label="Version History, Diff and Yjs Sync" style="background:#fff;color:#0f172a;border-radius:14px;max-width:640px;width:100%;max-height:88dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.32);font-family:Inter,system-ui,sans-serif;">' +
      '<div style="padding:10px 14px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
      '<div>' +
      '<div style="font-weight:700;font-size:14px;color:#0f172a;">Version History, Diff &amp; Yjs Sync</div>' +
      '<div style="font-size:11px;color:#64748b;">SDSStore Checkpoints &middot; Line/Word Diff &middot; Offline CRDT</div>' +
      '</div>' +
      '<button type="button" id="r1Collab_closeBtn" aria-label="Close" style="min-height:40px;min-width:40px;border:none;border-radius:8px;background:#f1f5f9;color:#0f172a;font-size:20px;line-height:1;cursor:pointer;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:4px;padding:8px 14px 0;border-bottom:1px solid #e2e8f0;overflow-x:auto;">' +
      '<button type="button" data-r1-collab-tab="history" style="min-height:40px;padding:0 12px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">History</button>' +
      '<button type="button" data-r1-collab-tab="diff" style="min-height:40px;padding:0 12px;border:none;border-radius:8px 8px 0 0;background:transparent;color:#64748b;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">Diff Viewer</button>' +
      '<button type="button" data-r1-collab-tab="yjs" style="min-height:40px;padding:0 12px;border:none;border-radius:8px 8px 0 0;background:transparent;color:#64748b;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">Yjs CRDT Sync</button>' +
      '</div>' +
      '<div id="r1Collab_body" style="padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('change', function (e) {
      if (e.target.id === 'r1Collab_autoToggle') {
        setAutoSnapshot(e.target.checked).then(function (enabled) {
          setStatus(enabled ? 'Auto-snapshot enabled (every 60s on change).' : 'Auto-snapshot paused.', 'ok');
          renderTabBody();
        });
      } else if (e.target.id === 'r1Collab_diffBaseSelect') {
        diffRightId = e.target.value;
      } else if (e.target.id === 'r1Collab_diffTargetSelect') {
        diffLeftId = e.target.value;
      }
    });

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'r1Collab_closeBtn') {
        closeModal();
        return;
      }
      var tabBtn = e.target.closest('[data-r1-collab-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-r1-collab-tab');
        statusMsg = '';
        updateTabButtons();
        renderTabBody();
        return;
      }
      var modeBtn = e.target.closest('[data-r1-collab-diffmode]');
      if (modeBtn) {
        diffMode = modeBtn.getAttribute('data-r1-collab-diffmode');
        if (lastDiffResult) {
          lastDiffResult = runDiff(diffLeftId, diffRightId, diffMode);
        }
        renderTabBody();
        return;
      }
      var restoreBtn = e.target.closest('[data-r1-collab-restore]');
      if (restoreBtn) {
        var rid = restoreBtn.getAttribute('data-r1-collab-restore');
        restoreSnapshot(rid).then(function (snap) {
          if (snap) setStatus('Restored "' + snap.label + '" (backup saved).', 'ok');
          renderTabBody();
        });
        return;
      }
      var diffVsBtn = e.target.closest('[data-r1-collab-diff-vs]');
      if (diffVsBtn) {
        diffRightId = diffVsBtn.getAttribute('data-r1-collab-diff-vs');
        diffLeftId = '__active__';
        activeTab = 'diff';
        lastDiffResult = runDiff(diffLeftId, diffRightId, diffMode);
        setStatus('Comparing Active Text against selected snapshot.', 'info');
        updateTabButtons();
        renderTabBody();
        return;
      }
      var delBtn = e.target.closest('[data-r1-collab-del]');
      if (delBtn) {
        deleteSnapshot(delBtn.getAttribute('data-r1-collab-del')).then(function () {
          setStatus('Snapshot deleted.', 'info');
          renderTabBody();
        });
        return;
      }

      var id = e.target.id;
      if (id === 'r1Collab_saveSnapBtn') {
        var lblEl = document.getElementById('r1Collab_labelInput');
        var lbl = lblEl ? lblEl.value : '';
        createSnapshot(lbl, 'manual').then(function (res) {
          setStatus('Saved "' + res.snapshot.label + '" (' + formatBytes(res.snapshot.bytes) + ')' + (res.persisted ? ' to IndexedDB.' : ' in memory.'), 'ok');
          renderTabBody();
        });
      } else if (id === 'r1Collab_exportHistBtn') {
        downloadText(JSON.stringify({ version: 'v9.0-r2', exportedAt: new Date().toISOString(), items: snapshots }, null, 2), 'sds-version-history.json', 'application/json;charset=utf-8');
        setStatus('Exported ' + snapshots.length + ' snapshot(s) to JSON.', 'ok');
        renderTabBody();
      } else if (id === 'r1Collab_clearHistBtn') {
        clearSnapshots().then(function () {
          setStatus('Cleared local snapshot history.', 'info');
          renderTabBody();
        });
      } else if (id === 'r1Collab_runDiffBtn') {
        var bSel = document.getElementById('r1Collab_diffBaseSelect');
        var tSel = document.getElementById('r1Collab_diffTargetSelect');
        if (bSel) diffRightId = bSel.value;
        if (tSel) diffLeftId = tSel.value;
        lastDiffResult = runDiff(diffLeftId, diffRightId, diffMode);
        setStatus('Diff ready: +' + lastDiffResult.added + ' / -' + lastDiffResult.removed + ' (' + lastDiffResult.similarity + '% similar).', 'ok');
        renderTabBody();
      } else if (id === 'r1Collab_yjsExportBtn') {
        if (yjsBusy) return;
        yjsBusy = true;
        setStatus('Loading Yjs & encoding CRDT state delta...', 'info');
        renderTabBody();
        exportYjsPacket()
          .then(function (res) {
            setStatus('Exported compact Yjs delta (' + formatBytes(res.bytes) + ', ' + res.textLength + ' chars).', 'ok');
          })
          .catch(function (err) {
            setStatus('Yjs export error: ' + String(err && err.message ? err.message : err), 'err');
          })
          .finally(function () {
            yjsBusy = false;
            renderTabBody();
          });
      } else if (id === 'r1Collab_yjsImportBtn') {
        if (yjsBusy) return;
        var box = document.getElementById('r1Collab_yjsPacketBox');
        var raw = box ? box.value : '';
        yjsLastPacket = raw;
        yjsBusy = true;
        setStatus('Loading Yjs & merging peer delta...', 'info');
        renderTabBody();
        importYjsPacket(raw)
          .then(function (res) {
            setStatus(res.changed ? 'Merged peer CRDT delta (' + formatBytes(res.bytes) + '). Active text updated.' : 'Peer delta applied (' + formatBytes(res.bytes) + '). Already in sync.', 'ok');
          })
          .catch(function (err) {
            setStatus('Yjs merge error: ' + String(err && err.message ? err.message : err), 'err');
          })
          .finally(function () {
            yjsBusy = false;
            renderTabBody();
          });
      } else if (id === 'r1Collab_yjsCopyBtn') {
        var copyBox = document.getElementById('r1Collab_yjsPacketBox');
        var textToCopy = copyBox ? copyBox.value : yjsLastPacket;
        if (!textToCopy) {
          setStatus('Nothing to copy yet. Export a CRDT delta first.', 'info');
          renderTabBody();
        } else if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(textToCopy).then(function () {
            setStatus('Copied SDSYJS1 packet to clipboard.', 'ok');
            renderTabBody();
          }).catch(function () {
            setStatus('Clipboard blocked; select and copy the packet text manually.', 'info');
            renderTabBody();
          });
        } else {
          setStatus('Select and copy the packet text manually.', 'info');
          renderTabBody();
        }
      } else if (id === 'r1Collab_yjsResetBtn') {
        resetYjsDoc();
        setStatus('Local Yjs CRDT state reset.', 'info');
        renderTabBody();
      }
    });

    return modalEl;
  }

  async function openModal(tab) {
    if (tab === 'history' || tab === 'diff' || tab === 'yjs') {
      activeTab = tab;
    }
    await loadSnapshots();
    var m = ensureModal();
    m.classList.remove('hidden');
    m.style.display = 'flex';
    updateTabButtons();
    renderTabBody();
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.add('hidden');
    modalEl.style.display = 'none';
  }

  function mountTrigger() {
    var moreMenu = document.getElementById('s2MoreMenuPopover');
    if (!moreMenu || document.getElementById('r1Collab_openBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'r1Collab_openBtn';
    btn.setAttribute('role', 'menuitem');
    btn.className = 'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 text-slate-800 text-xs font-semibold transition cursor-pointer text-left';
    btn.textContent = 'Version History & Yjs Diff';
    btn.title = 'Local Snapshots, Line/Word Diff Viewer & Offline Yjs CRDT Sync';
    btn.addEventListener('click', function () {
      moreMenu.classList.add('hidden');
      openModal('history');
    });
    moreMenu.appendChild(btn);
  }

  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return;
    window.SDSCmd.registerMany([
      {
        id: 'collab:version-history',
        label: 'Version History Timeline (Checkpoints)',
        category: 'Collaboration',
        module: 'collab',
        keywords: 'version history snapshot checkpoint restore timeline autosave',
        run: function () { return openModal('history'); }
      },
      {
        id: 'collab:save-checkpoint',
        label: 'Save Named Version Checkpoint',
        category: 'Collaboration',
        module: 'collab',
        keywords: 'save checkpoint snapshot backup version',
        run: async function (ctx) {
          var res = await createSnapshot(ctx && ctx.label ? ctx.label : '', 'manual');
          setStatus('Saved "' + res.snapshot.label + '" (' + formatBytes(res.snapshot.bytes) + ').', 'ok');
          return res;
        }
      },
      {
        id: 'collab:diff-viewer',
        label: 'Open Line / Word Diff Viewer',
        category: 'Collaboration',
        module: 'collab',
        keywords: 'diff compare redline additions deletions line word snapshot',
        run: function () { return openModal('diff'); }
      },
      {
        id: 'collab:yjs-sync',
        label: 'Yjs CRDT Offline-Merge Packet Sync',
        category: 'Collaboration',
        module: 'collab',
        keywords: 'yjs crdt offline merge packet delta base64 sync p2p',
        run: function () { return openModal('yjs'); }
      }
    ]);
  }

  function init() {
    mountTrigger();
    registerCommands();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.addEventListener('pagehide', function () {
    stopAutoTimer();
    closeModal();
  });

  window.__sdsR1CollabDiff = {
    open: openModal,
    close: closeModal,
    loadSnapshots: loadSnapshots,
    createSnapshot: createSnapshot,
    restoreSnapshot: restoreSnapshot,
    deleteSnapshot: deleteSnapshot,
    clearSnapshots: clearSnapshots,
    setAutoSnapshot: setAutoSnapshot,
    computeLineDiff: computeLineDiff,
    computeWordDiff: computeWordDiff,
    runDiff: runDiff,
    exportYjsPacket: exportYjsPacket,
    importYjsPacket: importYjsPacket,
    resetYjsDoc: resetYjsDoc
  };
})();
;

/* === Wave 2 Parity Upgrade (v9.0-r4): r2_06_offline_grammar_macros.js === */
;
/* === SDS PDF Studio v9.0-r4 — r2_06_offline_grammar_macros.js ===
 * Wave 2: Offline Grammar & Style Linter + Cross-Studio Macro Builder & Runner.
 * Self-contained IIFE, 100% offline (zero network/API calls).
 * Persists custom macros in window.SDSStore ('meta' store with { key, ... }).
 */
(function () {
  'use strict';
  if (window.__sdsR2GrammarMacros && window.__sdsR2GrammarMacros.__initialized) return;

  const STYLE_ID = 'r2Gram_styles';
  const ROOT_ID = 'r2Gram_modalRoot';
  const STORE_KEY = 'r2_grammar_macros_v1';
  const Z_INDEX = 98000;

  /* ---------------- HTML Escaping ---------------- */
  function escHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------------- Commonly Confused English Pairs (40 rules) ---------------- */
  // Each rule has: id, regex, suggestion, message, safe (boolean: safe for auto-fix?),
  // and optional replaceFn(match, ...groups).
  const CONFUSED_PAIR_RULES = [
    {
      id: 'affect-effect-verb',
      regex: /\b(will|would|can|could|may|might|must|should|to|not|doesn't|don't|didn't)\s+effect\b/gi,
      message: '"effect" after a modal/auxiliary is usually "affect" (verb: to influence).',
      suggestion: '$1 affect',
      safe: false
    },
    {
      id: 'affect-effect-noun',
      regex: /\b(the|an|this|that|its|no|big|major|side|net|positive|negative)\s+affect\b/gi,
      message: '"affect" after a determiner/adjective is usually "effect" (noun: result).',
      suggestion: '$1 effect',
      safe: false
    },
    {
      id: 'their-there-theyre',
      regex: /\b(over|go|went|stay|stayed|put|right|is|are|was|were)\s+their\b/gi,
      message: 'Check "their" (possessive) vs "there" (location/existential) vs "they\'re" (they are).',
      suggestion: '$1 there',
      safe: false
    },
    {
      id: 'theyre-their',
      regex: /\bthey're\s+(own|team|work|report|plan|data|name|house|car|role)\b/gi,
      message: 'Use "their" (possessive) instead of "they\'re" (they are).',
      suggestion: 'their $1',
      safe: true
    },
    {
      id: 'its-it-is',
      regex: /\bits\s+(a|an|the|not|very|too|always|never|been|going|important|clear|possible)\b/gi,
      message: 'Check "its" (possessive) vs "it\'s" (contraction of "it is" / "it has").',
      suggestion: "it's $1",
      safe: false
    },
    {
      id: 'it-is-possessive',
      regex: /\bit's\s+(own|purpose|value|goal|size|impact|design|origin|default)\b/gi,
      message: 'Use "its" (possessive) instead of "it\'s" (it is).',
      suggestion: 'its $1',
      safe: true
    },
    {
      id: 'loose-lose',
      regex: /\b(will|would|might|could|don't|didn't|to|can|cannot|never)\s+loose\b/gi,
      message: 'Use "lose" (misplace / fail to win) instead of "loose" (not tight).',
      suggestion: '$1 lose',
      safe: true
    },
    {
      id: 'principal-principle',
      regex: /\b(first|core|basic|guiding|key|ethical|moral|general)\s+principal\b/gi,
      message: 'Use "principle" (fundamental truth/rule) instead of "principal" (main/head).',
      suggestion: '$1 principle',
      safe: false
    },
    {
      id: 'accept-except',
      regex: /\b(will|would|must|can|cannot|to|please)\s+except\b/gi,
      message: 'Check "except" (exclude) vs "accept" (receive/agree to).',
      suggestion: '$1 accept',
      safe: false
    },
    {
      id: 'advice-advise',
      regex: /\b(please|will|would|can|to|strongly|we|i)\s+advice\b/gi,
      message: 'Use "advise" (verb) instead of "advice" (noun).',
      suggestion: '$1 advise',
      safe: true
    },
    {
      id: 'allusion-illusion',
      regex: /\b(optical|visual|grand|false|create an)\s+allusion\b/gi,
      message: 'Use "illusion" (false perception) instead of "allusion" (indirect reference).',
      suggestion: '$1 illusion',
      safe: false
    },
    {
      id: 'altar-alter',
      regex: /\b(will|would|can|could|to|not)\s+altar\b/gi,
      message: 'Use "alter" (change) instead of "altar" (sacred table).',
      suggestion: '$1 alter',
      safe: true
    },
    {
      id: 'ascent-assent',
      regex: /\b(give|gave|written|mutual|silent)\s+ascent\b/gi,
      message: 'Use "assent" (agreement) instead of "ascent" (upward climb).',
      suggestion: '$1 assent',
      safe: false
    },
    {
      id: 'bare-bear',
      regex: /\bbare\s+(in\s+mind|with\s+me|responsibility|the\s+cost)\b/gi,
      message: 'Use "bear" (carry/endure) instead of "bare" (uncovered).',
      suggestion: 'bear $1',
      safe: true
    },
    {
      id: 'beside-besides',
      regex: /\bbeside\s+(that|this|the\s+point)\b/gi,
      message: 'Check "beside" (next to) vs "besides" (in addition to).',
      suggestion: 'besides $1',
      safe: false
    },
    {
      id: 'breath-breathe',
      regex: /\b(to|can|cannot|can't|let|just)\s+breath\b/gi,
      message: 'Use "breathe" (verb) instead of "breath" (noun).',
      suggestion: '$1 breathe',
      safe: true
    },
    {
      id: 'capital-capitol',
      regex: /\b(working|venture|seed|human|social)\s+capitol\b/gi,
      message: 'Use "capital" (funds/main city/uppercase) instead of "capitol" (building).',
      suggestion: '$1 capital',
      safe: true
    },
    {
      id: 'cite-site-sight',
      regex: /\b(to|please|must|should|we)\s+(site|sight)\s+(sources|a\s+source|evidence|studies|references)\b/gi,
      message: 'Use "cite" (quote/reference) instead of "$2".',
      suggestion: '$1 cite $3',
      safe: true
    },
    {
      id: 'complement-compliment',
      regex: /\b(well|perfect|strong|great|nice)\s+compliment\s+to\b/gi,
      message: 'Check "complement" (completes/enhances) vs "compliment" (praise).',
      suggestion: '$1 complement to',
      safe: false
    },
    {
      id: 'council-counsel',
      regex: /\b(legal|general|seek|outside)\s+council\b/gi,
      message: 'Use "counsel" (advice/attorney) instead of "council" (assembly).',
      suggestion: '$1 counsel',
      safe: false
    },
    {
      id: 'desert-dessert',
      regex: /\b(for|after|sweet|chocolate|ice\s+cream)\s+desert\b/gi,
      message: 'Use "dessert" (sweet course) instead of "desert" (arid land/abandon).',
      suggestion: '$1 dessert',
      safe: false
    },
    {
      id: 'discreet-discrete',
      regex: /\b(separate|distinct|finite|independent)\s+discreet\b/gi,
      message: 'Use "discrete" (individually separate) instead of "discreet" (tactful).',
      suggestion: '$1 discrete',
      safe: false
    },
    {
      id: 'elicit-illicit',
      regex: /\b(to|will|may|might|could|can)\s+illicit\s+(a|an|the|any|feedback|response|data)\b/gi,
      message: 'Use "elicit" (draw out) instead of "illicit" (unlawful).',
      suggestion: '$1 elicit $2',
      safe: true
    },
    {
      id: 'eminent-imminent',
      regex: /\b(an|the|is|are|was|were)\s+eminent\s+(threat|danger|collapse|launch|deadline|risk)\b/gi,
      message: 'Check "imminent" (about to happen) vs "eminent" (distinguished).',
      suggestion: '$1 imminent $2',
      safe: false
    },
    {
      id: 'ensure-insure',
      regex: /\binsure\s+(that|the\s+quality|compliance|accuracy|consistency|safety)\b/gi,
      message: 'Use "ensure" (make certain) instead of "insure" (financial policy).',
      suggestion: 'ensure $1',
      safe: false
    },
    {
      id: 'farther-further',
      regex: /\bfarther\s+(analysis|research|details|information|discussion|review|notice)\b/gi,
      message: 'Use "further" (figurative/additional) instead of "farther" (physical distance).',
      suggestion: 'further $1',
      safe: false
    },
    {
      id: 'fewer-less',
      regex: /\bless\s+(items|pages|files|errors|issues|words|steps|slides|users|people|bugs|days)\b/gi,
      message: 'Use "fewer" for countable nouns instead of "less".',
      suggestion: 'fewer $1',
      safe: false
    },
    {
      id: 'hear-here',
      regex: /\b(can|could|will|did|didn't|to)\s+here\s+(you|me|that|it|them|this|us)\b/gi,
      message: 'Use "hear" (listen/perceive sound) instead of "here" (this place).',
      suggestion: '$1 hear $2',
      safe: true
    },
    {
      id: 'imply-infer',
      regex: /\b(data|report|article|author|text|study)\s+infers\b/gi,
      message: 'A speaker/text "implies"; a listener/reader "infers".',
      suggestion: '$1 implies',
      safe: false
    },
    {
      id: 'lead-led',
      regex: /\b(has|have|had|was|were|which|that)\s+lead\s+(to|by|the|a|an|us|them)\b/gi,
      message: 'Use "led" (past tense of lead) instead of "lead".',
      suggestion: '$1 led $2',
      safe: true
    },
    {
      id: 'passed-past',
      regex: /\b(has|have|had|already|just)\s+past\b/gi,
      message: 'Use "passed" (verb) instead of "past" (time/preposition).',
      suggestion: '$1 passed',
      safe: false
    },
    {
      id: 'peace-piece',
      regex: /\b(a|this|each|every|small|large)\s+peace\s+of\b/gi,
      message: 'Use "piece" (portion) instead of "peace" (harmony).',
      suggestion: '$1 piece of',
      safe: true
    },
    {
      id: 'peak-peek-pique',
      regex: /\b(will|would|might|to)\s+(peak|peek)\s+(interest|curiosity|my|your|their)\b/gi,
      message: 'Use "pique" (arouse/stimulate) instead of "$2".',
      suggestion: '$1 pique $3',
      safe: false
    },
    {
      id: 'personal-personnel',
      regex: /\b(key|all|medical|security|authorized|military|staff)\s+personal\b/gi,
      message: 'Use "personnel" (staff/employees) instead of "personal" (private).',
      suggestion: '$1 personnel',
      safe: false
    },
    {
      id: 'precede-proceed',
      regex: /\b(please|may|will|can|let's|to)\s+precede\s+(with|to)\b/gi,
      message: 'Use "proceed" (continue/move forward) instead of "precede" (come before).',
      suggestion: '$1 proceed $2',
      safe: true
    },
    {
      id: 'quiet-quite',
      regex: /\b(is|are|was|were|be|very|not)\s+quiet\s+(clear|good|sure|different|simple|easy|important|common)\b/gi,
      message: 'Use "quite" (fairly/completely) instead of "quiet" (silent).',
      suggestion: '$1 quite $2',
      safe: true
    },
    {
      id: 'stationary-stationery',
      regex: /\b(office|printed|branded|letterhead|paper)\s+stationary\b/gi,
      message: 'Use "stationery" (paper/writing supplies) instead of "stationary" (unmoving).',
      suggestion: '$1 stationery',
      safe: true
    },
    {
      id: 'than-then',
      regex: /\b(more|less|better|worse|faster|slower|larger|smaller|greater|rather|other|higher|lower)\s+then\b/gi,
      message: 'Use "than" (comparison) instead of "then" (time/sequence).',
      suggestion: '$1 than',
      safe: true
    },
    {
      id: 'weather-whether',
      regex: /\b(check|decide|determine|ask|know|wonder|depends\s+on|regardless\s+of)\s+weather\b/gi,
      message: 'Use "whether" (if/choice) instead of "weather" (climate).',
      suggestion: '$1 whether',
      safe: false
    },
    {
      id: 'whos-whose',
      regex: /\bwho's\s+(turn|fault|idea|book|car|name|team|report|file|document)\b/gi,
      message: 'Use "whose" (possessive) instead of "who\'s" (who is).',
      suggestion: 'whose $1',
      safe: true
    },
    {
      id: 'your-youre',
      regex: /\byour\s+(welcome|going|doing|looking|getting|making|about\s+to|sure\s+to)\b/gi,
      message: 'Use "you\'re" (you are) instead of "your" (possessive).',
      suggestion: "you're $1",
      safe: true
    },
    {
      id: 'youre-your',
      regex: /\byou're\s+(own|file|report|team|work|plan|name|browser|device|document|pdf)\b/gi,
      message: 'Use "your" (possessive) instead of "you\'re" (you are).',
      suggestion: 'your $1',
      safe: true
    },
    {
      id: 'lay-lie',
      regex: /\b(go|need\s+to|going\s+to|will)\s+lay\s+down\b/gi,
      message: 'Check "lie down" (recline) vs "lay down" (place an object).',
      suggestion: '$1 lie down',
      safe: false
    }
  ];

  /* ---------------- Wordy Phrase Rules ---------------- */
  const WORDY_RULES = [
    { regex: /\bdue to the fact that\b/gi, suggestion: 'because', message: 'Wordy phrase — consider "because".' },
    { regex: /\bin order to\b/gi, suggestion: 'to', message: 'Wordy phrase — consider "to".' },
    { regex: /\bat this point in time\b/gi, suggestion: 'now', message: 'Wordy phrase — consider "now".' },
    { regex: /\bfor the purpose of\b/gi, suggestion: 'for', message: 'Wordy phrase — consider "for" or "to".' },
    { regex: /\bin the event that\b/gi, suggestion: 'if', message: 'Wordy phrase — consider "if".' },
    { regex: /\ba large number of\b/gi, suggestion: 'many', message: 'Wordy phrase — consider "many".' },
    { regex: /\bhas the ability to\b/gi, suggestion: 'can', message: 'Wordy phrase — consider "can".' },
    { regex: /\bhave the ability to\b/gi, suggestion: 'can', message: 'Wordy phrase — consider "can".' },
    { regex: /\bmake a decision\b/gi, suggestion: 'decide', message: 'Wordy phrase — consider "decide".' },
    { regex: /\bwith regard to\b/gi, suggestion: 'about', message: 'Wordy phrase — consider "about".' },
    { regex: /\bin spite of the fact that\b/gi, suggestion: 'although', message: 'Wordy phrase — consider "although".' },
    { regex: /\bit is important to note that\b/gi, suggestion: 'notably,', message: 'Filler opener — trim or use "notably,".' },
    { regex: /\bprior to\b/gi, suggestion: 'before', message: 'Wordy phrase — consider "before".' },
    { regex: /\bsubsequent to\b/gi, suggestion: 'after', message: 'Wordy phrase — consider "after".' },
    { regex: /\butilize\b/gi, suggestion: 'use', message: 'Simpler wording: consider "use".' },
    { regex: /\bon a daily basis\b/gi, suggestion: 'daily', message: 'Wordy phrase — consider "daily".' },
    { regex: /\btake into consideration\b/gi, suggestion: 'consider', message: 'Wordy phrase — consider "consider".' },
    { regex: /\bin the near future\b/gi, suggestion: 'soon', message: 'Wordy phrase — consider "soon".' },
    { regex: /\bat the present time\b/gi, suggestion: 'currently', message: 'Wordy phrase — consider "currently".' },
    { regex: /\buntil such time as\b/gi, suggestion: 'until', message: 'Wordy phrase — consider "until".' }
  ];

  /* ---------------- Passive Voice Heuristic ---------------- */
  const IRREGULAR_PARTICIPLES =
    'built|chosen|done|drawn|driven|eaten|fallen|found|given|gone|grown|held|hidden|hurt|kept|known|laid|led|left|lost|made|meant|met|paid|put|read|run|said|seen|sent|set|shown|shut|sold|spent|spoken|stolen|struck|taken|taught|told|thought|thrown|understood|won|written';
  const PASSIVE_REGEX = new RegExp(
    '\\b(is|are|was|were|be|been|being)\\s+(?:\\w+ly\\s+)?([a-z]{3,}ed|' + IRREGULAR_PARTICIPLES + ')\\b',
    'gi'
  );

  /* ---------------- Replacement Case Preservation ---------------- */
  function expandTemplate(template, match, groups) {
    let out = template;
    groups.forEach((g, idx) => {
      out = out.replace(new RegExp('\\$' + (idx + 1), 'g'), g == null ? '' : g);
    });
    if (/^[A-Z]/.test(match) && /^[a-z]/.test(out)) {
      out = out.charAt(0).toUpperCase() + out.slice(1);
    }
    return out;
  }

  /* ---------------- Core Offline Linter Engine ---------------- */
  function lintText(text) {
    const src = String(text == null ? '' : text);
    const issues = [];
    let counter = 0;

    function addIssue(item) {
      counter += 1;
      issues.push({
        id: 'issue_' + counter,
        type: item.type, // 'spacing' | 'duplicate' | 'confused' | 'passive' | 'wordy'
        severity: item.severity, // 'error' | 'warn' | 'style'
        start: item.start,
        end: item.end,
        match: item.match,
        suggestion: item.suggestion,
        message: item.message,
        safe: Boolean(item.safe),
        ruleId: item.ruleId || item.type
      });
    }

    // 1. Double / multiple horizontal spaces between non-whitespace tokens (skip line-leading indent)
    const dblSpaceRe = /(\S)([ \t]{2,})(\S)/g;
    let m;
    while ((m = dblSpaceRe.exec(src)) !== null) {
      const start = m.index + m[1].length;
      const end = start + m[2].length;
      addIssue({
        type: 'spacing',
        severity: 'error',
        start,
        end,
        match: m[2],
        suggestion: ' ',
        message: 'Multiple consecutive spaces detected (' + m[2].length + ' spaces).',
        safe: true,
        ruleId: 'double-space'
      });
      dblSpaceRe.lastIndex = end;
    }

    // 2. Duplicated consecutive words (case-insensitive)
    const dupWordRe = /\b([A-Za-z]+)[ \t]+\1\b/gi;
    while ((m = dupWordRe.exec(src)) !== null) {
      addIssue({
        type: 'duplicate',
        severity: 'error',
        start: m.index,
        end: m.index + m[0].length,
        match: m[0],
        suggestion: m[1],
        message: 'Repeated consecutive word: "' + m[1] + '".',
        safe: true,
        ruleId: 'duplicate-word'
      });
    }

    // 3. Commonly confused English pairs
    CONFUSED_PAIR_RULES.forEach((rule) => {
      const re = new RegExp(rule.regex.source, rule.regex.flags);
      while ((m = re.exec(src)) !== null) {
        const groups = m.slice(1);
        const sug = expandTemplate(rule.suggestion, m[0], groups);
        addIssue({
          type: 'confused',
          severity: 'warn',
          start: m.index,
          end: m.index + m[0].length,
          match: m[0],
          suggestion: sug,
          message: rule.message,
          safe: rule.safe,
          ruleId: rule.id
        });
      }
    });

    // 4. Wordy phrases
    WORDY_RULES.forEach((rule) => {
      const re = new RegExp(rule.regex.source, rule.regex.flags);
      while ((m = re.exec(src)) !== null) {
        const sug = expandTemplate(rule.suggestion, m[0], m.slice(1));
        addIssue({
          type: 'wordy',
          severity: 'style',
          start: m.index,
          end: m.index + m[0].length,
          match: m[0],
          suggestion: sug,
          message: rule.message,
          safe: false,
          ruleId: 'wordy-phrase'
        });
      }
    });

    // 5. Passive voice heuristic
    const pRe = new RegExp(PASSIVE_REGEX.source, PASSIVE_REGEX.flags);
    while ((m = pRe.exec(src)) !== null) {
      addIssue({
        type: 'passive',
        severity: 'style',
        start: m.index,
        end: m.index + m[0].length,
        match: m[0],
        suggestion: '',
        message: 'Possible passive voice ("' + m[0] + '"). Consider rewriting in active voice.',
        safe: false,
        ruleId: 'passive-voice'
      });
    }

    // Sort by position in document
    issues.sort((a, b) => a.start - b.start || a.end - b.end);

    const words = src.trim() ? src.trim().split(/\s+/).length : 0;
    const summary = {
      words,
      total: issues.length,
      safeCount: issues.filter((i) => i.safe && i.suggestion !== '').length,
      errors: issues.filter((i) => i.severity === 'error').length,
      warnings: issues.filter((i) => i.severity === 'warn').length,
      style: issues.filter((i) => i.severity === 'style').length
    };

    return { text: src, issues, summary };
  }

  function applySingleFix(text, issue) {
    if (!issue || !issue.suggestion) return text;
    if (text.slice(issue.start, issue.end) === issue.match) {
      return text.slice(0, issue.start) + issue.suggestion + text.slice(issue.end);
    }
    const idx = text.indexOf(issue.match);
    if (idx !== -1) {
      return text.slice(0, idx) + issue.suggestion + text.slice(idx + issue.match.length);
    }
    return text;
  }

  function applyAllSafeFixes(text) {
    const res = lintText(text);
    const safeIssues = res.issues
      .filter((i) => i.safe && i.suggestion !== '')
      .sort((a, b) => b.start - a.start);
    let out = res.text;
    let applied = 0;
    for (let pass = 0; pass < 4; pass++) {
      const curIssues = (pass === 0 ? safeIssues : lintText(out).issues.filter((i) => i.safe && i.suggestion !== '').sort((a, b) => b.start - a.start));
      if (!curIssues.length) break;
      let passApplied = 0;
      let lastStart = Infinity;
      for (const issue of curIssues) {
        if (issue.end > lastStart) continue;
        if (out.slice(issue.start, issue.end) === issue.match) {
          out = out.slice(0, issue.start) + issue.suggestion + out.slice(issue.end);
          lastStart = issue.start;
          applied += 1;
          passApplied += 1;
        }
      }
      if (passApplied === 0) break;
    }
    return { text: out, applied };
  }

  /* ---------------- #s3WordEditor Integration ---------------- */
  function getWordEditorEl() {
    return document.getElementById('s3WordEditor');
  }

  function readWordEditorText() {
    const el = getWordEditorEl();
    if (!el) return null;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el.value;
    return el.innerText != null ? el.innerText : el.textContent || '';
  }

  function writeWordEditorText(newText) {
    const el = getWordEditorEl();
    if (!el) return false;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      el.value = newText;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    // Preserve paragraph breaks cleanly for contenteditable without injecting raw HTML
    const lines = String(newText).split(/\r?\n/);
    el.innerHTML = lines.map((line) => (line ? '<p>' + escHtml(line) + '</p>' : '<p><br></p>')).join('');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  function fixWordEditorAllSafe() {
    const el = getWordEditorEl();
    if (!el) return { ok: false, applied: 0, reason: '#s3WordEditor not found' };
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const { text, applied } = applyAllSafeFixes(el.value);
      if (applied > 0) writeWordEditorText(text);
      return { ok: true, applied, text };
    }
    let totalApplied = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE') return NodeFilter.FILTER_REJECT;
        return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const textNodes = [];
    let curNode;
    while ((curNode = walker.nextNode())) textNodes.push(curNode);
    for (const tn of textNodes) {
      const { text, applied } = applyAllSafeFixes(tn.nodeValue);
      if (applied > 0) {
        tn.nodeValue = text;
        totalApplied += applied;
      }
    }
    if (totalApplied > 0) {
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return { ok: true, applied: totalApplied, text: readWordEditorText() || '' };
  }

  /* ---------------- Starter Macros & SDSStore Persistence ---------------- */
  const STARTER_MACROS = [
    {
      id: 'starter_academic_polish',
      name: 'Academic Polish',
      builtIn: true,
      description: 'Run offline safe grammar fixes on the Word Editor, then open the Grammar Linter review tab.',
      steps: [
        { commandId: 'r2.grammar.fix_all_safe', label: 'Fix All Safe Grammar Issues', ctx: '' },
        { commandId: 'r2.grammar.open', label: 'Open Grammar Linter Review', ctx: '{"tab":"linter"}' }
      ]
    },
    {
      id: 'starter_pdf_release_pack',
      name: 'PDF Release Pack',
      builtIn: true,
      description: 'Lint text for typos before exporting a release PDF bundle, then verify status in Macro Runner.',
      steps: [
        { commandId: 'r2.grammar.fix_all_safe', label: 'Safe Proofread Word Editor', ctx: '' },
        { commandId: 'r2.macros.open', label: 'Show Release Pipeline Status', ctx: '{"tab":"macros"}' }
      ]
    },
    {
      id: 'starter_executive_deck_prep',
      name: 'Executive Deck Prep',
      builtIn: true,
      description: 'Clean up phrasing and prepare speaker notes by opening the Grammar Linter followed by Macro Runner.',
      steps: [
        { commandId: 'r2.grammar.fix_all_safe', label: 'Clean Double Spaces & Typos', ctx: '' },
        { commandId: 'r2.grammar.open', label: 'Review Passive & Wordy Phrases', ctx: '{"tab":"linter"}' }
      ]
    }
  ];

  let memoryMacros = STARTER_MACROS.map((m) => ({
    ...m,
    steps: m.steps.map((s) => ({ ...s }))
  }));
  let macrosLoaded = false;

  async function loadMacros() {
    if (window.SDSStore && typeof window.SDSStore.get === 'function') {
      try {
        const rec = await window.SDSStore.get('meta', STORE_KEY);
        if (rec && Array.isArray(rec.macros)) {
          const custom = rec.macros.filter((m) => m && m.id && !m.builtIn);
          memoryMacros = [
            ...STARTER_MACROS.map((m) => ({ ...m, steps: m.steps.map((s) => ({ ...s })) })),
            ...custom
          ];
          macrosLoaded = true;
          return memoryMacros;
        }
      } catch (err) {
        console.warn('[r2Gram] SDSStore.get failed, using in-memory macros:', err);
      }
    }
    macrosLoaded = true;
    return memoryMacros;
  }

  async function saveMacros() {
    const customOnly = memoryMacros.filter((m) => !m.builtIn);
    if (window.SDSStore && typeof window.SDSStore.put === 'function') {
      try {
        await window.SDSStore.put('meta', {
          key: STORE_KEY,
          macros: customOnly,
          updatedAt: new Date().toISOString()
        });
        return true;
      } catch (err) {
        console.warn('[r2Gram] SDSStore.put failed:', err);
        return false;
      }
    }
    return false;
  }

  /* ---------------- Macro Runner Engine ---------------- */
  let activeRunAbort = false;

  async function runMacroByIdOrObject(idOrObj, onLog) {
    if (!macrosLoaded) await loadMacros();
    const macro = typeof idOrObj === 'string'
      ? memoryMacros.find((m) => m.id === idOrObj || m.name.toLowerCase() === idOrObj.toLowerCase())
      : idOrObj;
    if (!macro || !Array.isArray(macro.steps)) {
      if (onLog) onLog({ stepIndex: -1, status: 'error', message: 'Macro not found.' });
      return { ok: false, results: [] };
    }

    window.__sdsR2MacroDepth = (window.__sdsR2MacroDepth || 0) + 1;
    if (window.__sdsR2MacroDepth > 3) {
      window.__sdsR2MacroDepth--;
      const msg = 'Macro recursion depth limit (3) exceeded.';
      if (onLog) onLog({ stepIndex: -1, status: 'error', message: msg });
      return { ok: false, results: [{ stepIndex: -1, status: 'error', message: msg }] };
    }
    try {
    activeRunAbort = false;
    const results = [];
    for (let i = 0; i < macro.steps.length; i++) {
      if (activeRunAbort) {
        if (onLog) onLog({ stepIndex: i, status: 'warn', message: 'Run aborted by user.' });
        break;
      }
      const step = macro.steps[i];
      let ctxObj;
      if (step.ctx && String(step.ctx).trim()) {
        try {
          ctxObj = JSON.parse(step.ctx);
        } catch (err) {
          const entry = {
            stepIndex: i,
            commandId: step.commandId,
            status: 'warn',
            message: 'Invalid JSON context; running with empty context.'
          };
          results.push(entry);
          if (onLog) onLog(entry);
        }
      }
      if (onLog) {
        onLog({
          stepIndex: i,
          commandId: step.commandId,
          status: 'running',
          message: 'Running ' + (step.label || step.commandId) + '...'
        });
      }
      if (!window.SDSCmd || typeof window.SDSCmd.run !== 'function') {
        const entry = {
          stepIndex: i,
          commandId: step.commandId,
          status: 'error',
          message: 'SDSCmd bus unavailable.'
        };
        results.push(entry);
        if (onLog) onLog(entry);
        continue;
      }
      try {
        const res = await window.SDSCmd.run(step.commandId, ctxObj);
        const ok = res !== false && !(res && typeof res === 'object' && res.ok === false);
        const entry = {
          stepIndex: i,
          commandId: step.commandId,
          status: ok ? 'ok' : 'warn',
          message: ok
            ? 'Completed: ' + (step.label || step.commandId)
            : 'Command not registered or returned false: ' + step.commandId
        };
        results.push(entry);
        if (onLog) onLog(entry);
      } catch (err) {
        const entry = {
          stepIndex: i,
          commandId: step.commandId,
          status: 'error',
          message: 'Error in ' + step.commandId + ': ' + (err && err.message ? err.message : String(err))
        };
        results.push(entry);
        if (onLog) onLog(entry);
      }
    }
    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('r2:macro:finished', { macroId: macro.id, name: macro.name, results });
    }
    return { ok: results.every((r) => r.status !== 'error'), results };
    } finally { window.__sdsR2MacroDepth = Math.max(0, (window.__sdsR2MacroDepth || 1) - 1); }
  }

  /* ---------------- Styles (solid overlay, >=40px tap targets, <=14px selects, 100dvh) ---------------- */
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + ROOT_ID + ' { position:fixed; inset:0; z-index:' + Z_INDEX + '; display:none; align-items:center; justify-content:center; background:rgba(15,23,42,0.72); padding:12px; box-sizing:border-box; max-height:100dvh; height:100dvh; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; color:#e2e8f0; }',
      '#' + ROOT_ID + '.r2Gram_open { display:flex; }',
      '#r2Gram_dialog { width:min(960px,100%); max-height:calc(100dvh - 24px); background:#0f172a; border:1px solid #334155; border-radius:14px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,0.45); }',
      '#r2Gram_header { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:#1e293b; border-bottom:1px solid #334155; }',
      '#r2Gram_title { font-size:16px; font-weight:700; color:#f8fafc; margin:0; }',
      '#r2Gram_tabs { display:flex; gap:8px; padding:10px 16px 0; background:#1e293b; border-bottom:1px solid #334155; }',
      '.r2Gram_tab { min-height:40px; padding:0 16px; border:1px solid transparent; border-bottom:none; border-radius:8px 8px 0 0; background:#0f172a; color:#94a3b8; font-size:14px; font-weight:600; cursor:pointer; }',
      '.r2Gram_tab.r2Gram_active { background:#0f172a; color:#38bdf8; border-color:#334155; }',
      '#r2Gram_body { padding:16px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:12px; }',
      '.r2Gram_panel { display:none; flex-direction:column; gap:12px; }',
      '.r2Gram_panel.r2Gram_active { display:flex; }',
      '.r2Gram_btn { min-height:40px; padding:0 14px; border-radius:8px; border:1px solid #475569; background:#1e293b; color:#f1f5f9; font-size:13px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; white-space:nowrap; }',
      '.r2Gram_btn:hover { background:#334155; }',
      '.r2Gram_btnPrimary { background:#0284c7; border-color:#0369a1; color:#fff; }',
      '.r2Gram_btnPrimary:hover { background:#0369a1; }',
      '.r2Gram_btnDanger { background:#991b1b; border-color:#7f1d1d; color:#fff; }',
      '.r2Gram_btnDanger:hover { background:#b91c1c; }',
      '.r2Gram_row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }',
      '.r2Gram_textarea { width:100%; min-height:150px; padding:10px 12px; border-radius:8px; border:1px solid #334155; background:#020617; color:#f8fafc; font-size:14px; line-height:1.5; resize:vertical; box-sizing:border-box; font-family:inherit; }',
      '.r2Gram_input { min-height:40px; padding:0 10px; border-radius:8px; border:1px solid #334155; background:#020617; color:#f8fafc; font-size:13px; box-sizing:border-box; }',
      '.r2Gram_select { min-height:40px; padding:0 10px; border-radius:8px; border:1px solid #334155; background:#020617; color:#f8fafc; font-size:13px; max-width:100%; box-sizing:border-box; }',
      '.r2Gram_stats { display:flex; flex-wrap:wrap; gap:8px; font-size:13px; color:#cbd5e1; }',
      '.r2Gram_badge { padding:4px 10px; border-radius:999px; background:#1e293b; border:1px solid #334155; font-size:12px; font-weight:600; }',
      '.r2Gram_badgeErr { border-color:#dc2626; color:#fca5a5; }',
      '.r2Gram_badgeWarn { border-color:#d97706; color:#fcd34d; }',
      '.r2Gram_badgeStyle { border-color:#0284c7; color:#7dd3fc; }',
      '.r2Gram_list { display:flex; flex-direction:column; gap:8px; }',
      '.r2Gram_card { background:#1e293b; border:1px solid #334155; border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:8px; }',
      '.r2Gram_cardHead { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; }',
      '.r2Gram_match { background:#0f172a; padding:2px 6px; border-radius:4px; color:#fca5a5; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px; }',
      '.r2Gram_sug { background:#0f172a; padding:2px 6px; border-radius:4px; color:#86efac; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px; }',
      '.r2Gram_statusBar { min-height:22px; font-size:13px; color:#38bdf8; }',
      '.r2Gram_log { background:#020617; border:1px solid #334155; border-radius:8px; padding:10px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px; max-height:160px; overflow-y:auto; display:flex; flex-direction:column; gap:4px; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ---------------- UI State & Rendering ---------------- */
  let state = {
    activeTab: 'linter',
    lastLint: null,
    editingMacroId: null,
    draftSteps: [],
    pendingDeleteId: null
  };

  function el(id) {
    return document.getElementById(id);
  }

  function setStatus(msg) {
    const bar = el('r2Gram_status');
    if (bar) bar.textContent = msg || '';
  }

  function ensureModal() {
    ensureStyles();
    if (el(ROOT_ID)) return el(ROOT_ID);

    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'r2Gram_title');

    root.innerHTML = [
      '<div id="r2Gram_dialog">',
      '  <div id="r2Gram_header">',
      '    <h2 id="r2Gram_title">Offline Grammar Linter &amp; Cross-Studio Macros</h2>',
      '    <button type="button" id="r2Gram_closeBtn" class="r2Gram_btn" aria-label="Close">Close</button>',
      '  </div>',
      '  <div id="r2Gram_tabs" role="tablist">',
      '    <button type="button" id="r2Gram_tabLinter" class="r2Gram_tab r2Gram_active" role="tab" aria-selected="true">Grammar Linter</button>',
      '    <button type="button" id="r2Gram_tabMacros" class="r2Gram_tab" role="tab" aria-selected="false">Macro Builder &amp; Runner</button>',
      '  </div>',
      '  <div id="r2Gram_body">',
      '    <div id="r2Gram_status" class="r2Gram_statusBar" aria-live="polite"></div>',
      '    <section id="r2Gram_panelLinter" class="r2Gram_panel r2Gram_active">',
      '      <div class="r2Gram_row">',
      '        <button type="button" id="r2Gram_btnLoadEditor" class="r2Gram_btn">Pull from Word Editor</button>',
      '        <button type="button" id="r2Gram_btnScan" class="r2Gram_btn r2Gram_btnPrimary">Analyze Text</button>',
      '        <button type="button" id="r2Gram_btnFixAll" class="r2Gram_btn r2Gram_btnPrimary">Fix All Safe</button>',
      '        <button type="button" id="r2Gram_btnApplyEditor" class="r2Gram_btn">Apply to Word Editor</button>',
      '        <button type="button" id="r2Gram_btnCopyText" class="r2Gram_btn">Copy Text</button>',
      '      </div>',
      '      <textarea id="r2Gram_inputText" class="r2Gram_textarea" placeholder="Paste text here or pull directly from #s3WordEditor. 100% offline — zero API calls."></textarea>',
      '      <div id="r2Gram_lintStats" class="r2Gram_stats"></div>',
      '      <div id="r2Gram_issueList" class="r2Gram_list"></div>',
      '    </section>',
      '    <section id="r2Gram_panelMacros" class="r2Gram_panel">',
      '      <div class="r2Gram_card">',
      '        <div class="r2Gram_cardHead">',
      '          <strong>Create / Edit Macro Pipeline</strong>',
      '          <button type="button" id="r2Gram_btnNewMacro" class="r2Gram_btn">New Blank Macro</button>',
      '        </div>',
      '        <div class="r2Gram_row">',
      '          <input type="text" id="r2Gram_macroName" class="r2Gram_input" style="flex:1;min-width:180px;" placeholder="Macro name (e.g., Weekly Report Polish)">',
      '          <input type="text" id="r2Gram_macroDesc" class="r2Gram_input" style="flex:2;min-width:220px;" placeholder="Short description">',
      '        </div>',
      '        <div class="r2Gram_row">',
      '          <select id="r2Gram_cmdSelect" class="r2Gram_select" style="flex:2;min-width:200px;"></select>',
      '          <input type="text" id="r2Gram_cmdCtx" class="r2Gram_input" style="flex:1;min-width:150px;" placeholder="Optional JSON ctx">',
      '          <button type="button" id="r2Gram_btnAddStep" class="r2Gram_btn">Add Step</button>',
      '        </div>',
      '        <div id="r2Gram_draftSteps" class="r2Gram_list"></div>',
      '        <div class="r2Gram_row">',
      '          <button type="button" id="r2Gram_btnSaveMacro" class="r2Gram_btn r2Gram_btnPrimary">Save Macro to SDSStore</button>',
      '          <button type="button" id="r2Gram_btnStopRun" class="r2Gram_btn r2Gram_btnDanger">Stop Run</button>',
      '        </div>',
      '      </div>',
      '      <div class="r2Gram_row" style="justify-content:space-between;">',
      '        <strong>Saved &amp; Starter Macros</strong>',
      '        <button type="button" id="r2Gram_btnRefreshCmds" class="r2Gram_btn">Refresh Commands</button>',
      '      </div>',
      '      <div id="r2Gram_macroList" class="r2Gram_list"></div>',
      '      <div id="r2Gram_runLog" class="r2Gram_log" aria-live="polite"><div>Macro runner log ready.</div></div>',
      '    </section>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(root);
    bindEvents();
    return root;
  }

  function renderLintResults(res) {
    state.lastLint = res;
    const statsEl = el('r2Gram_lintStats');
    const listEl = el('r2Gram_issueList');
    if (!statsEl || !listEl) return;

    const s = res.summary;
    statsEl.innerHTML = [
      '<span class="r2Gram_badge">Words: ' + escHtml(s.words) + '</span>',
      '<span class="r2Gram_badge">Issues: ' + escHtml(s.total) + '</span>',
      '<span class="r2Gram_badge r2Gram_badgeErr">Errors: ' + escHtml(s.errors) + '</span>',
      '<span class="r2Gram_badge r2Gram_badgeWarn">Warnings: ' + escHtml(s.warnings) + '</span>',
      '<span class="r2Gram_badge r2Gram_badgeStyle">Style: ' + escHtml(s.style) + '</span>',
      '<span class="r2Gram_badge">Safe Auto-Fix: ' + escHtml(s.safeCount) + '</span>'
    ].join('');

    if (!res.issues.length) {
      listEl.innerHTML = '<div class="r2Gram_card"><span>No grammar or style issues detected.</span></div>';
      return;
    }

    listEl.innerHTML = res.issues.map((issue, idx) => {
      const badgeCls = issue.severity === 'error'
        ? 'r2Gram_badgeErr'
        : (issue.severity === 'warn' ? 'r2Gram_badgeWarn' : 'r2Gram_badgeStyle');
      const fixBtn = issue.suggestion
        ? '<button type="button" class="r2Gram_btn r2Gram_btnPrimary" data-r2gram-fix="' + escHtml(idx) + '">Fix</button>'
        : '';
      const sugHtml = issue.suggestion
        ? ' &rarr; <span class="r2Gram_sug">' + escHtml(issue.suggestion) + '</span>'
        : '';
      return [
        '<div class="r2Gram_card">',
        '  <div class="r2Gram_cardHead">',
        '    <div class="r2Gram_row">',
        '      <span class="r2Gram_badge ' + badgeCls + '">' + escHtml(issue.type.toUpperCase()) + '</span>',
        '      <span class="r2Gram_match">' + escHtml(issue.match) + '</span>' + sugHtml,
        '    </div>',
        '    ' + fixBtn,
        '  </div>',
        '  <div style="font-size:13px;color:#cbd5e1;">' + escHtml(issue.message) + '</div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function populateCommandSelect() {
    const sel = el('r2Gram_cmdSelect');
    if (!sel) return;
    const cmds = (window.SDSCmd && typeof window.SDSCmd.list === 'function')
      ? window.SDSCmd.list()
      : [];
    if (!cmds.length) {
      sel.innerHTML = '<option value="r2.grammar.fix_all_safe">r2.grammar.fix_all_safe — Fix All Safe</option>';
      return;
    }
    sel.innerHTML = cmds.map((c) => {
      const id = c.id || '';
      const label = c.label || id;
      return '<option value="' + escHtml(id) + '">' + escHtml(id + ' — ' + label) + '</option>';
    }).join('');
  }

  function renderDraftSteps() {
    const container = el('r2Gram_draftSteps');
    if (!container) return;
    if (!state.draftSteps.length) {
      container.innerHTML = '<div style="font-size:13px;color:#94a3b8;">No steps added yet. Select a command above and click Add Step.</div>';
      return;
    }
    container.innerHTML = state.draftSteps.map((step, i) => [
      '<div class="r2Gram_card" style="padding:8px 10px;">',
      '  <div class="r2Gram_cardHead">',
      '    <div style="font-size:13px;"><strong>' + (i + 1) + '.</strong> ' + escHtml(step.commandId) + (step.ctx ? ' <code>' + escHtml(step.ctx) + '</code>' : '') + '</div>',
      '    <div class="r2Gram_row">',
      '      <button type="button" class="r2Gram_btn" data-r2gram-step-up="' + i + '">Up</button>',
      '      <button type="button" class="r2Gram_btn" data-r2gram-step-del="' + i + '">Remove</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('')).join('');
  }

  function renderMacroList() {
    const container = el('r2Gram_macroList');
    if (!container) return;
    if (!memoryMacros.length) {
      container.innerHTML = '<div class="r2Gram_card">No macros saved.</div>';
      return;
    }
    container.innerHTML = memoryMacros.map((macro) => {
      const delBtn = macro.builtIn
        ? '<span class="r2Gram_badge">Built-in</span>'
        : (state.pendingDeleteId === macro.id
          ? '<button type="button" class="r2Gram_btn r2Gram_btnDanger" data-r2gram-confirm-del="' + escHtml(macro.id) + '">Confirm Delete</button>'
          : '<button type="button" class="r2Gram_btn" data-r2gram-del="' + escHtml(macro.id) + '">Delete</button>');
      return [
        '<div class="r2Gram_card">',
        '  <div class="r2Gram_cardHead">',
        '    <div>',
        '      <strong>' + escHtml(macro.name) + '</strong>',
        '      <div style="font-size:12px;color:#94a3b8;">' + escHtml(macro.description || '') + ' (' + macro.steps.length + ' steps)</div>',
        '    </div>',
        '    <div class="r2Gram_row">',
        '      <button type="button" class="r2Gram_btn r2Gram_btnPrimary" data-r2gram-run="' + escHtml(macro.id) + '">Run</button>',
        '      <button type="button" class="r2Gram_btn" data-r2gram-edit="' + escHtml(macro.id) + '">Load in Builder</button>',
        '      ' + delBtn,
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function appendRunLog(entry) {
    const log = el('r2Gram_runLog');
    if (!log) return;
    const line = document.createElement('div');
    const prefix = entry.status === 'ok' ? '[OK] ' : (entry.status === 'error' ? '[ERR] ' : (entry.status === 'warn' ? '[WARN] ' : '[RUN] '));
    line.textContent = prefix + entry.message;
    line.style.color = entry.status === 'ok' ? '#86efac' : (entry.status === 'error' ? '#fca5a5' : (entry.status === 'warn' ? '#fcd34d' : '#7dd3fc'));
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function switchTab(tab) {
    const target = tab === 'macros' ? 'macros' : 'linter';
    state.activeTab = target;
    const tabL = el('r2Gram_tabLinter');
    const tabM = el('r2Gram_tabMacros');
    const panL = el('r2Gram_panelLinter');
    const panM = el('r2Gram_panelMacros');
    if (tabL && tabM && panL && panM) {
      tabL.classList.toggle('r2Gram_active', target === 'linter');
      tabM.classList.toggle('r2Gram_active', target === 'macros');
      tabL.setAttribute('aria-selected', target === 'linter' ? 'true' : 'false');
      tabM.setAttribute('aria-selected', target === 'macros' ? 'true' : 'false');
      panL.classList.toggle('r2Gram_active', target === 'linter');
      panM.classList.toggle('r2Gram_active', target === 'macros');
    }
    if (target === 'macros') {
      populateCommandSelect();
      renderDraftSteps();
      renderMacroList();
    }
  }

  function bindEvents() {
    const root = el(ROOT_ID);
    if (!root) return;

    root.addEventListener('click', (e) => {
      if (e.target === root) close();
    });

    el('r2Gram_closeBtn').addEventListener('click', close);
    el('r2Gram_tabLinter').addEventListener('click', () => switchTab('linter'));
    el('r2Gram_tabMacros').addEventListener('click', () => switchTab('macros'));

    el('r2Gram_btnLoadEditor').addEventListener('click', () => {
      const txt = readWordEditorText();
      if (txt == null) {
        setStatus('No #s3WordEditor found on this page. Paste text manually.');
        return;
      }
      el('r2Gram_inputText').value = txt;
      renderLintResults(lintText(txt));
      setStatus('Loaded text from #s3WordEditor.');
    });

    el('r2Gram_btnScan').addEventListener('click', () => {
      const txt = el('r2Gram_inputText').value;
      const res = lintText(txt);
      renderLintResults(res);
      setStatus('Found ' + res.summary.total + ' issue(s) (' + res.summary.safeCount + ' safe auto-fixable).');
    });

    el('r2Gram_btnFixAll').addEventListener('click', () => {
      const inputEl = el('r2Gram_inputText');
      const { text, applied } = applyAllSafeFixes(inputEl.value);
      inputEl.value = text;
      renderLintResults(lintText(text));
      setStatus('Applied ' + applied + ' safe fix(es).');
    });

    el('r2Gram_btnApplyEditor').addEventListener('click', () => {
      const ok = writeWordEditorText(el('r2Gram_inputText').value);
      setStatus(ok ? 'Applied updated text to #s3WordEditor.' : '#s3WordEditor not found.');
    });

    el('r2Gram_btnCopyText').addEventListener('click', async () => {
      const txt = el('r2Gram_inputText').value;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(txt);
          setStatus('Copied text to clipboard.');
          return;
        }
      } catch (_) {}
      el('r2Gram_inputText').select();
      setStatus('Text selected — press Ctrl+C / Cmd+C to copy.');
    });

    el('r2Gram_issueList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-r2gram-fix]');
      if (!btn || !state.lastLint) return;
      const idx = parseInt(btn.getAttribute('data-r2gram-fix'), 10);
      const issue = state.lastLint.issues[idx];
      if (!issue) return;
      const inputEl = el('r2Gram_inputText');
      inputEl.value = applySingleFix(inputEl.value, issue);
      renderLintResults(lintText(inputEl.value));
      setStatus('Applied fix: "' + issue.match + '" -> "' + issue.suggestion + '".');
    });

    el('r2Gram_btnRefreshCmds').addEventListener('click', () => {
      populateCommandSelect();
      setStatus('Refreshed registered SDSCmd list.');
    });

    el('r2Gram_btnNewMacro').addEventListener('click', () => {
      state.editingMacroId = null;
      state.draftSteps = [];
      el('r2Gram_macroName').value = '';
      el('r2Gram_macroDesc').value = '';
      el('r2Gram_cmdCtx').value = '';
      renderDraftSteps();
      setStatus('Ready to create a new macro.');
    });

    el('r2Gram_btnAddStep').addEventListener('click', () => {
      const commandId = el('r2Gram_cmdSelect').value;
      if (!commandId) return;
      const ctx = el('r2Gram_cmdCtx').value.trim();
      state.draftSteps.push({ commandId, label: commandId, ctx });
      el('r2Gram_cmdCtx').value = '';
      renderDraftSteps();
      setStatus('Added step: ' + commandId);
    });

    el('r2Gram_draftSteps').addEventListener('click', (e) => {
      const del = e.target.closest('[data-r2gram-step-del]');
      if (del) {
        const i = parseInt(del.getAttribute('data-r2gram-step-del'), 10);
        state.draftSteps.splice(i, 1);
        renderDraftSteps();
        return;
      }
      const up = e.target.closest('[data-r2gram-step-up]');
      if (up) {
        const i = parseInt(up.getAttribute('data-r2gram-step-up'), 10);
        if (i > 0) {
          const tmp = state.draftSteps[i - 1];
          state.draftSteps[i - 1] = state.draftSteps[i];
          state.draftSteps[i] = tmp;
          renderDraftSteps();
        }
      }
    });

    el('r2Gram_btnSaveMacro').addEventListener('click', async () => {
      const name = el('r2Gram_macroName').value.trim();
      const description = el('r2Gram_macroDesc').value.trim();
      if (!name) {
        setStatus('Enter a macro name before saving.');
        return;
      }
      if (!state.draftSteps.length) {
        setStatus('Add at least one command step before saving.');
        return;
      }
      const existing = state.editingMacroId
        ? memoryMacros.find((m) => m.id === state.editingMacroId && !m.builtIn)
        : null;
      if (existing) {
        existing.name = name;
        existing.description = description;
        existing.steps = state.draftSteps.map((s) => ({ ...s }));
      } else {
        const id = 'macro_' + Date.now();
        memoryMacros.push({
          id,
          name,
          description,
          builtIn: false,
          steps: state.draftSteps.map((s) => ({ ...s }))
        });
        state.editingMacroId = id;
      }
      const persisted = await saveMacros();
      renderMacroList();
      setStatus(persisted ? 'Saved macro "' + name + '" to SDSStore.' : 'Saved macro "' + name + '" in memory.');
    });

    el('r2Gram_btnStopRun').addEventListener('click', () => {
      activeRunAbort = true;
      setStatus('Stop requested for current macro run.');
    });

    el('r2Gram_macroList').addEventListener('click', async (e) => {
      const runBtn = e.target.closest('[data-r2gram-run]');
      if (runBtn) {
        const id = runBtn.getAttribute('data-r2gram-run');
        const log = el('r2Gram_runLog');
        if (log) log.innerHTML = '';
        setStatus('Running macro...');
        const res = await runMacroByIdOrObject(id, appendRunLog);
        setStatus(res.ok ? 'Macro completed.' : 'Macro completed with errors.');
        return;
      }
      const editBtn = e.target.closest('[data-r2gram-edit]');
      if (editBtn) {
        const id = editBtn.getAttribute('data-r2gram-edit');
        const macro = memoryMacros.find((m) => m.id === id);
        if (!macro) return;
        state.editingMacroId = macro.builtIn ? null : macro.id;
        el('r2Gram_macroName').value = macro.builtIn ? macro.name + ' (Copy)' : macro.name;
        el('r2Gram_macroDesc').value = macro.description || '';
        state.draftSteps = macro.steps.map((s) => ({ ...s }));
        renderDraftSteps();
        setStatus('Loaded "' + macro.name + '" into builder.');
        return;
      }
      const delBtn = e.target.closest('[data-r2gram-del]');
      if (delBtn) {
        state.pendingDeleteId = delBtn.getAttribute('data-r2gram-del');
        renderMacroList();
        return;
      }
      const confirmBtn = e.target.closest('[data-r2gram-confirm-del]');
      if (confirmBtn) {
        const id = confirmBtn.getAttribute('data-r2gram-confirm-del');
        memoryMacros = memoryMacros.filter((m) => m.id !== id || m.builtIn);
        state.pendingDeleteId = null;
        await saveMacros();
        renderMacroList();
        setStatus('Deleted custom macro.');
      }
    });
  }

  /* ---------------- Public API ---------------- */
  async function open(tab) {
    const root = ensureModal();
    await loadMacros();
    root.classList.add('r2Gram_open');
    switchTab(tab === 'macros' ? 'macros' : 'linter');
    if (tab !== 'macros') {
      const editorTxt = readWordEditorText();
      if (editorTxt != null && !el('r2Gram_inputText').value) {
        el('r2Gram_inputText').value = editorTxt;
        renderLintResults(lintText(editorTxt));
      }
    }
    return true;
  }

  function close() {
    const root = el(ROOT_ID);
    if (root) root.classList.remove('r2Gram_open');
  }

  /* ---------------- Command Registration ---------------- */
  const COMMANDS = [
    {
      id: 'r2.grammar.open',
      label: 'Offline Grammar & Style Linter',
      category: 'Grammar & Macros',
      keywords: 'grammar linter spell style passive wordy offline proofread',
      module: 'collab',
      run: (ctx) => open(ctx && ctx.tab ? ctx.tab : 'linter')
    },
    {
      id: 'r2.grammar.fix_all_safe',
      label: 'Fix All Safe Grammar Issues (#s3WordEditor)',
      category: 'Grammar & Macros',
      keywords: 'fix all safe double space duplicate word grammar editor',
      module: 'collab',
      run: () => {
        const res = fixWordEditorAllSafe();
        if (window.SDSBus) window.SDSBus.emit('r2:grammar:fixed_safe', res);
        return res;
      }
    },
    {
      id: 'r2.macros.open',
      label: 'Cross-Studio Macro Builder & Runner',
      category: 'Grammar & Macros',
      keywords: 'macro pipeline builder runner automation sdscmd',
      module: 'collab',
      run: (ctx) => open(ctx && ctx.tab ? ctx.tab : 'macros')
    },
    {
      id: 'r2.macros.run_academic_polish',
      label: 'Run Macro: Academic Polish',
      category: 'Grammar & Macros',
      keywords: 'macro academic polish starter grammar',
      module: 'collab',
      run: () => runMacroByIdOrObject('starter_academic_polish')
    },
    {
      id: 'r2.macros.run_pdf_release_pack',
      label: 'Run Macro: PDF Release Pack',
      category: 'Grammar & Macros',
      keywords: 'macro pdf release pack starter',
      module: 'collab',
      run: () => runMacroByIdOrObject('starter_pdf_release_pack')
    },
    {
      id: 'r2.macros.run_executive_deck_prep',
      label: 'Run Macro: Executive Deck Prep',
      category: 'Grammar & Macros',
      keywords: 'macro executive deck prep starter',
      module: 'collab',
      run: () => runMacroByIdOrObject('starter_executive_deck_prep')
    }
  ];

  function registerCommands() {
    if (window.SDSCmd && typeof window.SDSCmd.registerMany === 'function') {
      window.SDSCmd.registerMany(COMMANDS);
    }
  }

  function init() {
    registerCommands();
    loadMacros().catch(() => {});
  }

  window.__sdsR2GrammarMacros = {
    __initialized: true,
    open,
    close,
    lint: lintText,
    fixAllSafe: applyAllSafeFixes,
    fixWordEditorAllSafe,
    runMacro: runMacroByIdOrObject,
    getMacros: () => memoryMacros.slice(),
    loadMacros,
    registerCommands,
    confusedPairCount: CONFUSED_PAIR_RULES.length,
    commandIds: COMMANDS.map((c) => c.id)
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
;

/* === Wave 2 Parity Upgrade (v9.0-r4): r2_07_cloud_drive_qr_share.js === */
;
/* === SDS PDF Studio v9.0-r4 — r2_07_cloud_drive_qr_share.js ===
 * Wave 2: AES-256-GCM Encrypted Local Vault, Zero-Server Compressed Share Packet,
 * and Review Comments & Notes Audit Exporter (CSV + Markdown).
 */
(function () {
  'use strict';

  if (window.__sdsR2VaultShare && window.__sdsR2VaultShare.__initialized) return;

  const VERSION = '9.0-r4';
  const MODAL_ID = 'r2Vault_modal';
  const STYLE_ID = 'r2Vault_style';
  const VAULT_INDEX_KEY = 'r2Vault:index';
  const VAULT_ITEM_PREFIX = 'r2Vault:item:';
  const NOTES_META_KEY = 'r2Vault:review_notes';
  const PBKDF2_ITERATIONS = 120000;
  const SALT_BYTES = 16;
  const IV_BYTES = 12;
  const MAX_SHARE_LINK_CHARS = 8000;
  const SHARE_HASH_PREFIX = '#sds-import=';
  const SHARE_PACKET_PREFIX = 'SDS-SHARE-v1:';

  const state = {
    activeTab: 'vault',
    pendingDeleteId: null,
    pendingDeleteTimer: null,
    lastUnlockedText: '',
    lastDecodedText: '',
    lastShareUrl: '',
    lastPacket: '',
    notes: [],
    notesLoaded: false,
    built: false
  };

  /* -------------------- Security & Encoding Helpers -------------------- */

  function escHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function bytesToBase64(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < arr.length; i += chunkSize) {
      const slice = arr.subarray(i, Math.min(i + chunkSize, arr.length));
      binary += String.fromCharCode.apply(null, slice);
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const binary = atob(clean);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }

  function bytesToBase64Url(bytes) {
    return bytesToBase64(bytes)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  function base64UrlToBytes(b64url) {
    let clean = String(b64url || '').trim().replace(/-/g, '+').replace(/_/g, '/');
    clean = clean.replace(/[^A-Za-z0-9+/=]/g, '');
    const pad = clean.length % 4;
    if (pad === 2) clean += '==';
    else if (pad === 3) clean += '=';
    else if (pad === 1) throw new Error('Invalid Base64URL length');
    return base64ToBytes(clean);
  }

  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str == null ? '' : str));
    }
    const encoded = unescape(encodeURIComponent(String(str == null ? '' : str)));
    const out = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
    return out;
  }

  function utf8Decode(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(arr);
    }
    let s = '';
    for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
    return decodeURIComponent(escape(s));
  }

  function makeId(prefix) {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const rand = new Uint8Array(6);
      window.crypto.getRandomValues(rand);
      let hex = '';
      for (let i = 0; i < rand.length; i++) hex += rand[i].toString(16).padStart(2, '0');
      return prefix + Date.now().toString(36) + '_' + hex;
    }
    return prefix + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function formatBytes(n) {
    const num = Number(n) || 0;
    if (num < 1024) return num + ' B';
    if (num < 1024 * 1024) return (num / 1024).toFixed(1) + ' KB';
    return (num / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      return d.toLocaleString();
    } catch (_) {
      return String(iso);
    }
  }

  /* -------------------- Storage Adapter (SDSStore 'meta') -------------------- */

  async function metaPut(key, payload) {
    const record = Object.assign({ key: String(key) }, payload || {});
    if (window.SDSStore && typeof window.SDSStore.put === 'function') {
      try {
        await window.SDSStore.put('meta', record);
        return true;
      } catch (err) {
        console.warn('[r2Vault] SDSStore.put failed, falling back to localStorage:', err);
      }
    }
    try {
      localStorage.setItem(key, JSON.stringify(record));
      return true;
    } catch (err) {
      throw new Error('Local storage unavailable: ' + (err && err.message ? err.message : String(err)));
    }
  }

  async function metaGet(key) {
    if (window.SDSStore && typeof window.SDSStore.get === 'function') {
      try {
        const res = await window.SDSStore.get('meta', String(key));
        if (res != null) return res;
      } catch (err) {
        console.warn('[r2Vault] SDSStore.get failed, trying localStorage:', err);
      }
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  async function metaRemove(key) {
    if (window.SDSStore && typeof window.SDSStore.remove === 'function') {
      try {
        await window.SDSStore.remove('meta', String(key));
      } catch (err) {
        console.warn('[r2Vault] SDSStore.remove failed:', err);
      }
    }
    try {
      localStorage.removeItem(key);
    } catch (_) {}
    return true;
  }

  /* -------------------- Editor & Clipboard Helpers -------------------- */

  function getEditorElement() {
    return document.getElementById('s3WordEditor');
  }

  function readWordEditorText() {
    const el = getEditorElement();
    if (!el) return '';
    if (typeof el.value === 'string') return el.value;
    return el.innerText || el.textContent || '';
  }

  function writeWordEditorText(text) {
    const el = getEditorElement();
    if (!el) return false;
    const str = String(text == null ? '' : text);
    if (typeof el.value === 'string' && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) {
      el.value = str;
    } else {
      el.textContent = str;
    }
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) {}
    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('r2vault:restored', { length: str.length });
    }
    return true;
  }

  async function copyText(text) {
    const str = String(text == null ? '' : text);
    if (!str) return false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(str);
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (_) {
      return false;
    }
  }

  /* -------------------- AES-256-GCM Encrypted Local Vault -------------------- */

  function ensureWebCrypto() {
    if (!window.crypto || !window.crypto.subtle || typeof window.crypto.getRandomValues !== 'function') {
      throw new Error('Native Web Crypto API (crypto.subtle) is unavailable in this browser context. Use HTTPS or localhost.');
    }
    return window.crypto;
  }

  async function deriveAesKey(passphrase, saltBytes, iterations) {
    const cryptoApi = ensureWebCrypto();
    const baseKey = await cryptoApi.subtle.importKey(
      'raw',
      utf8Encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return cryptoApi.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: iterations || PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptPayload(plaintext, passphrase) {
    const cryptoApi = ensureWebCrypto();
    const salt = new Uint8Array(SALT_BYTES);
    const iv = new Uint8Array(IV_BYTES);
    cryptoApi.getRandomValues(salt);
    cryptoApi.getRandomValues(iv);
    const key = await deriveAesKey(passphrase, salt, PBKDF2_ITERATIONS);
    const plainBytes = utf8Encode(plaintext);
    const cipherBuf = await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plainBytes);
    return {
      alg: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(cipherBuf)),
      plaintextBytes: plainBytes.length
    };
  }

  async function decryptPayload(record, passphrase) {
    const cryptoApi = ensureWebCrypto();
    if (!record || !record.salt || !record.iv || !record.ciphertext) {
      throw new Error('Corrupted vault record.');
    }
    const salt = base64ToBytes(record.salt);
    const iv = base64ToBytes(record.iv);
    const ciphertext = base64ToBytes(record.ciphertext);
    const iterations = Number(record.iterations) || PBKDF2_ITERATIONS;
    const key = await deriveAesKey(passphrase, salt, iterations);
    const plainBuf = await cryptoApi.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ciphertext);
    return utf8Decode(new Uint8Array(plainBuf));
  }

  async function getVaultIndex() {
    const rec = await metaGet(VAULT_INDEX_KEY);
    if (rec && Array.isArray(rec.items)) return rec.items;
    return [];
  }

  async function saveVaultIndex(items) {
    await metaPut(VAULT_INDEX_KEY, {
      items: Array.isArray(items) ? items : [],
      updatedAt: new Date().toISOString()
    });
  }

  async function lockDraft(label, plaintext, passphrase) {
    const text = String(plaintext == null ? '' : plaintext);
    const pass = String(passphrase == null ? '' : passphrase);
    if (!text.trim()) throw new Error('Draft text is empty.');
    if (pass.length < 4) throw new Error('Passphrase must be at least 4 characters.');

    const id = makeId('vlt_');
    const cleanLabel = String(label || '').trim() || ('Draft ' + new Date().toLocaleDateString());
    const enc = await encryptPayload(text, pass);
    const now = new Date().toISOString();

    await metaPut(VAULT_ITEM_PREFIX + id, {
      id: id,
      label: cleanLabel,
      createdAt: now,
      updatedAt: now,
      alg: enc.alg,
      kdf: enc.kdf,
      iterations: enc.iterations,
      salt: enc.salt,
      iv: enc.iv,
      ciphertext: enc.ciphertext,
      plaintextBytes: enc.plaintextBytes
    });

    const items = await getVaultIndex();
    items.unshift({
      id: id,
      label: cleanLabel,
      createdAt: now,
      plaintextBytes: enc.plaintextBytes,
      alg: enc.alg,
      iterations: enc.iterations
    });
    await saveVaultIndex(items);

    if (window.SDSBus && typeof window.SDSBus.emit === 'function') {
      window.SDSBus.emit('r2vault:locked', { id: id, label: cleanLabel, bytes: enc.plaintextBytes });
    }
    return { id: id, label: cleanLabel, createdAt: now, plaintextBytes: enc.plaintextBytes };
  }

  async function listEntries() {
    return getVaultIndex();
  }

  async function unlockEntry(id, passphrase) {
    const pass = String(passphrase == null ? '' : passphrase);
    if (!id) throw new Error('Select a vault entry first.');
    if (!pass) throw new Error('Enter the vault passphrase.');
    const rec = await metaGet(VAULT_ITEM_PREFIX + id);
    if (!rec) throw new Error('Vault entry not found in local store.');
    try {
      const plaintext = await decryptPayload(rec, pass);
      return {
        id: rec.id,
        label: rec.label,
        createdAt: rec.createdAt,
        plaintext: plaintext
      };
    } catch (err) {
      const msg = err && err.message ? String(err.message) : '';
      if (/Web Crypto|HTTPS|secure context/i.test(msg)) throw err;
      throw new Error('Decryption failed: wrong passphrase or tampered data.');
    }
  }

  async function deleteEntry(id) {
    if (!id) return false;
    await metaRemove(VAULT_ITEM_PREFIX + id);
    const items = await getVaultIndex();
    const next = items.filter((item) => item && item.id !== id);
    await saveVaultIndex(next);
    return true;
  }

  /* -------------------- Zero-Server Compressed Share Packet -------------------- */

  async function gzipCompress(bytes) {
    if (typeof CompressionStream !== 'function') return null;
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      const readPromise = new Response(cs.readable).arrayBuffer();
      await writer.write(bytes);
      await writer.close();
      const out = await readPromise;
      return new Uint8Array(out);
    } catch (_) {
      return null;
    }
  }

  async function gzipDecompress(bytes) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('This browser cannot decompress gzip share packets (DecompressionStream unavailable).');
    }
    const MAX_DECOMPRESSED = 2 * 1024 * 1024;
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    const reader = ds.readable.getReader();
    const writePromise = writer.write(bytes).then(() => writer.close()).catch(() => {});
    const chunks = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_DECOMPRESSED) {
          try { await reader.cancel(); } catch (_) {}
          throw new Error('Share packet exceeds 2 MB decompressed safety limit.');
        }
        chunks.push(value);
      }
    }
    await writePromise;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) { out.set(c, offset); offset += c.byteLength; }
    return out;
  }

  async function encodeSharePacket(text, title) {
    const rawStr = String(text == null ? '' : text);
    if (!rawStr.trim()) throw new Error('Enter or pull draft text before generating a share packet.');

    const payloadObj = {
      v: 1,
      t: String(title || '').trim() || 'Shared Draft',
      ts: new Date().toISOString(),
      body: rawStr
    };
    const jsonBytes = utf8Encode(JSON.stringify(payloadObj));

    let mode = 'raw';
    let finalBytes = jsonBytes;
    const compressed = await gzipCompress(jsonBytes);
    if (compressed && compressed.length < jsonBytes.length) {
      mode = 'gz';
      finalBytes = compressed;
    }

    const encoded = bytesToBase64Url(finalBytes);
    const token = mode + '.' + encoded;
    const packet = SHARE_PACKET_PREFIX + token;
    const baseUrl = window.location.href.split('#')[0];
    const shareUrl = baseUrl + SHARE_HASH_PREFIX + token;

    return {
      mode: mode,
      token: token,
      packet: packet,
      shareUrl: shareUrl,
      originalBytes: jsonBytes.length,
      encodedBytes: encoded.length,
      tooLongForUrl: shareUrl.length > MAX_SHARE_LINK_CHARS
    };
  }

  async function decodeSharePacket(input) {
    let raw = String(input || '').trim();
    if (!raw) throw new Error('Paste a #sds-import= link or SDS-SHARE-v1 packet.');

    const hashIdx = raw.indexOf(SHARE_HASH_PREFIX);
    if (hashIdx !== -1) {
      raw = raw.slice(hashIdx + SHARE_HASH_PREFIX.length);
    } else if (raw.indexOf(SHARE_PACKET_PREFIX) === 0) {
      raw = raw.slice(SHARE_PACKET_PREFIX.length);
    } else if (raw.indexOf('#') === 0) {
      raw = raw.slice(1);
    }

    const ampIdx = raw.indexOf('&');
    if (ampIdx !== -1) {
      raw = raw.slice(0, ampIdx);
    }
    raw = raw.trim();

    let mode = 'raw';
    let b64part = raw;
    if (raw.startsWith('gz.')) {
      mode = 'gz';
      b64part = raw.slice(3);
    } else if (raw.startsWith('raw.')) {
      mode = 'raw';
      b64part = raw.slice(4);
    } else if (raw.startsWith('v1.')) {
      mode = 'gz';
      b64part = raw.slice(3);
    }

    if (!b64part) throw new Error('Share packet payload is empty.');
    const rawBytes = base64UrlToBytes(b64part);
    const jsonBytes = mode === 'gz' ? await gzipDecompress(rawBytes) : rawBytes;
    const decodedText = utf8Decode(jsonBytes);

    try {
      const parsed = JSON.parse(decodedText);
      if (parsed && typeof parsed === 'object' && typeof parsed.body === 'string') {
        return {
          mode: mode,
          title: String(parsed.t || 'Shared Draft'),
          createdAt: parsed.ts || '',
          body: parsed.body,
          bytes: jsonBytes.length
        };
      }
    } catch (_) {}

    return {
      mode: mode,
      title: 'Shared Text',
      createdAt: '',
      body: decodedText,
      bytes: jsonBytes.length
    };
  }

  /* -------------------- Review Comments & Notes Exporter -------------------- */

  async function loadNotes() {
    if (state.notesLoaded) return state.notes;
    const rec = await metaGet(NOTES_META_KEY);
    if (rec && Array.isArray(rec.items)) {
      state.notes = rec.items;
    } else {
      state.notes = [];
    }
    state.notesLoaded = true;
    return state.notes;
  }

  async function saveNotes() {
    await metaPut(NOTES_META_KEY, {
      items: state.notes,
      updatedAt: new Date().toISOString()
    });
  }

  async function addNote(note) {
    await loadNotes();
    const comment = String(note && note.comment || '').trim();
    if (!comment) throw new Error('Comment text is required.');
    const entry = {
      id: makeId('note_'),
      page: String(note.page || '1').trim() || '1',
      author: String(note.author || 'Reviewer').trim() || 'Reviewer',
      status: String(note.status || 'Open').trim() || 'Open',
      comment: comment,
      createdAt: new Date().toISOString()
    };
    state.notes.push(entry);
    await saveNotes();
    return entry;
  }

  async function removeNote(id) {
    await loadNotes();
    state.notes = state.notes.filter((n) => n && n.id !== id);
    await saveNotes();
    return true;
  }

  function csvCell(val) {
    let s = String(val == null ? '' : val);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function mdCell(val) {
    return String(val == null ? '' : val)
      .replace(/\|/g, '\\|')
      .replace(/\r?\n/g, '<br>');
  }

  function buildCsv(notes) {
    const header = ['ID', 'Page', 'Author', 'Status', 'Comment', 'CreatedAt'];
    const lines = [header.join(',')];
    for (const n of notes) {
      lines.push([
        csvCell(n.id),
        csvCell(n.page),
        csvCell(n.author),
        csvCell(n.status),
        csvCell(n.comment),
        csvCell(n.createdAt)
      ].join(','));
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  function buildMarkdown(notes) {
    const lines = [
      '# Review Comments & Notes Audit',
      '',
      'Exported: ' + new Date().toISOString(),
      'Total entries: ' + notes.length,
      '',
      '| # | Page | Author | Status | Comment | Created At |',
      '| - | ---- | ------ | ------ | ------- | ---------- |'
    ];
    notes.forEach((n, idx) => {
      lines.push(
        '| ' + (idx + 1) +
        ' | ' + mdCell(n.page) +
        ' | ' + mdCell(n.author) +
        ' | ' + mdCell(n.status) +
        ' | ' + mdCell(n.comment) +
        ' | ' + mdCell(n.createdAt) +
        ' |'
      );
    });
    return lines.join('\n') + '\n';
  }

  function downloadFile(data, filename, mime) {
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      return window.SDSExport.download(data, filename, mime);
    }
    try {
      const blob = new Blob([data], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { try { a.remove(); } catch (_) {} }, 1500);
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 45000);
      return true;
    } catch (_) {
      return false;
    }
  }

  async function exportReviewCsv() {
    await loadNotes();
    if (!state.notes.length) throw new Error('No review notes to export.');
    const csv = buildCsv(state.notes);
    const stamp = new Date().toISOString().slice(0, 10);
    return downloadFile(csv, 'sds_review_audit_' + stamp + '.csv', 'text/csv;charset=utf-8');
  }

  async function exportReviewMarkdown() {
    await loadNotes();
    if (!state.notes.length) throw new Error('No review notes to export.');
    const md = buildMarkdown(state.notes);
    const stamp = new Date().toISOString().slice(0, 10);
    return downloadFile(md, 'sds_review_audit_' + stamp + '.md', 'text/markdown;charset=utf-8');
  }

  function getNotesSnapshot() {
    return state.notes.slice();
  }

  /* -------------------- UI Construction & Styling -------------------- */

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + MODAL_ID + ' {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 98000;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  background: rgba(15, 23, 42, 0.78);',
      '  padding: 12px;',
      '  box-sizing: border-box;',
      '  height: 100dvh;',
      '  max-height: 100dvh;',
      '  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '}',
      '#' + MODAL_ID + '.r2v_open { display: flex; }',
      '#' + MODAL_ID + ' * { box-sizing: border-box; }',
      '.r2v_dialog {',
      '  width: 100%;',
      '  max-width: 720px;',
      '  max-height: calc(100dvh - 24px);',
      '  background: #0f172a;',
      '  color: #f8fafc;',
      '  border: 1px solid #334155;',
      '  border-radius: 14px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  overflow: hidden;',
      '  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);',
      '}',
      '.r2v_header {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  padding: 12px 16px;',
      '  background: #1e293b;',
      '  border-bottom: 1px solid #334155;',
      '}',
      '.r2v_title { font-size: 16px; font-weight: 700; margin: 0; color: #f8fafc; }',
      '.r2v_subtitle { font-size: 12px; color: #94a3b8; margin: 2px 0 0; }',
      '.r2v_close {',
      '  min-width: 40px;',
      '  min-height: 40px;',
      '  border: 1px solid #475569;',
      '  background: #0f172a;',
      '  color: #f8fafc;',
      '  border-radius: 8px;',
      '  font-size: 18px;',
      '  cursor: pointer;',
      '}',
      '.r2v_tabs {',
      '  display: flex;',
      '  gap: 6px;',
      '  padding: 8px 16px;',
      '  background: #162032;',
      '  border-bottom: 1px solid #334155;',
      '  overflow-x: auto;',
      '}',
      '.r2v_tab {',
      '  min-height: 40px;',
      '  padding: 0 14px;',
      '  border-radius: 8px;',
      '  border: 1px solid transparent;',
      '  background: transparent;',
      '  color: #cbd5e1;',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '.r2v_tab.r2v_active {',
      '  background: #2563eb;',
      '  color: #ffffff;',
      '  border-color: #3b82f6;',
      '}',
      '.r2v_body {',
      '  padding: 14px 16px 18px;',
      '  overflow-y: auto;',
      '  flex: 1 1 auto;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 12px;',
      '}',
      '.r2v_panel { display: none; flex-direction: column; gap: 12px; }',
      '.r2v_panel.r2v_active { display: flex; }',
      '.r2v_card {',
      '  background: #1e293b;',
      '  border: 1px solid #334155;',
      '  border-radius: 10px;',
      '  padding: 12px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 10px;',
      '}',
      '.r2v_card_title { font-size: 13px; font-weight: 700; color: #e2e8f0; margin: 0; }',
      '.r2v_row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }',
      '.r2v_grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; }',
      '.r2v_label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #cbd5e1; flex: 1 1 140px; }',
      '.r2v_input, .r2v_textarea {',
      '  width: 100%;',
      '  min-height: 40px;',
      '  padding: 8px 10px;',
      '  border-radius: 8px;',
      '  border: 1px solid #475569;',
      '  background: #0f172a;',
      '  color: #f8fafc;',
      '  font-size: 13px;',
      '  font-family: inherit;',
      '}',
      '.r2v_textarea { min-height: 84px; resize: vertical; line-height: 1.4; }',
      '.r2v_select {',
      '  width: 100%;',
      '  min-height: 40px;',
      '  padding: 6px 10px;',
      '  border-radius: 8px;',
      '  border: 1px solid #475569;',
      '  background: #0f172a;',
      '  color: #f8fafc;',
      '  font-size: 13px;',
      '}',
      '.r2v_btn {',
      '  min-height: 40px;',
      '  padding: 0 14px;',
      '  border-radius: 8px;',
      '  border: 1px solid #475569;',
      '  background: #334155;',
      '  color: #f8fafc;',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  cursor: pointer;',
      '}',
      '.r2v_btn:hover { background: #475569; }',
      '.r2v_btn_primary { background: #2563eb; border-color: #3b82f6; color: #ffffff; }',
      '.r2v_btn_primary:hover { background: #1d4ed8; }',
      '.r2v_btn_danger { background: #7f1d1d; border-color: #b91c1c; color: #fee2e2; }',
      '.r2v_btn_danger:hover { background: #991b1b; }',
      '.r2v_status {',
      '  font-size: 12px;',
      '  padding: 8px 10px;',
      '  border-radius: 8px;',
      '  border: 1px solid #334155;',
      '  background: #0f172a;',
      '  color: #cbd5e1;',
      '  display: none;',
      '  word-break: break-word;',
      '}',
      '.r2v_status.r2v_show { display: block; }',
      '.r2v_status.r2v_ok { border-color: #16a34a; color: #bbf7d0; background: #052e16; }',
      '.r2v_status.r2v_err { border-color: #dc2626; color: #fecaca; background: #450a0a; }',
      '.r2v_list { display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow-y: auto; }',
      '.r2v_item {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 8px 10px;',
      '  background: #0f172a;',
      '  border: 1px solid #334155;',
      '  border-radius: 8px;',
      '  font-size: 12px;',
      '}',
      '.r2v_item_main { min-width: 0; flex: 1 1 auto; }',
      '.r2v_item_title { font-weight: 700; color: #f1f5f9; word-break: break-word; }',
      '.r2v_item_meta { color: #94a3b8; font-size: 11px; margin-top: 2px; }',
      '.r2v_preview {',
      '  background: #0f172a;',
      '  border: 1px solid #334155;',
      '  border-radius: 8px;',
      '  padding: 10px;',
      '  font-size: 12px;',
      '  color: #e2e8f0;',
      '  white-space: pre-wrap;',
      '  word-break: break-word;',
      '  max-height: 150px;',
      '  overflow-y: auto;',
      '}',
      '.r2v_hint { font-size: 11px; color: #94a3b8; margin: 0; line-height: 1.4; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(msg, kind) {
    const el = $('r2Vault_status');
    if (!el) return;
    if (!msg) {
      el.className = 'r2v_status';
      el.textContent = '';
      return;
    }
    el.textContent = String(msg);
    el.className = 'r2v_status r2v_show ' + (kind === 'ok' ? 'r2v_ok' : kind === 'err' ? 'r2v_err' : '');
  }

  function buildModal() {
    if (state.built && $(MODAL_ID)) return $(MODAL_ID);
    injectStyles();

    const wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'r2Vault_heading');
    wrap.innerHTML = [
      '<div class="r2v_dialog">',
      '  <div class="r2v_header">',
      '    <div>',
      '      <h2 id="r2Vault_heading" class="r2v_title">Encrypted Vault &amp; Zero-Server Share</h2>',
      '      <p class="r2v_subtitle">AES-256-GCM local vault &bull; compressed #sds-import packet &bull; review audit export</p>',
      '    </div>',
      '    <button type="button" id="r2Vault_closeBtn" class="r2v_close" aria-label="Close">&times;</button>',
      '  </div>',
      '  <div class="r2v_tabs" role="tablist">',
      '    <button type="button" id="r2Vault_tab_vault" class="r2v_tab r2v_active" data-r2v-tab="vault" role="tab">Local Vault</button>',
      '    <button type="button" id="r2Vault_tab_share" class="r2v_tab" data-r2v-tab="share" role="tab">Share Packet</button>',
      '    <button type="button" id="r2Vault_tab_notes" class="r2v_tab" data-r2v-tab="notes" role="tab">Review Audit</button>',
      '  </div>',
      '  <div class="r2v_body">',
      '    <div id="r2Vault_status" class="r2v_status" role="status" aria-live="polite"></div>',

      /* ----- TAB 1: LOCAL VAULT ----- */
      '    <section id="r2Vault_panel_vault" class="r2v_panel r2v_active">',
      '      <div class="r2v_card">',
      '        <h3 class="r2v_card_title">Lock Draft (AES-256-GCM / PBKDF2 120k)</h3>',
      '        <div class="r2v_grid2">',
      '          <label class="r2v_label">Vault Label<input id="r2Vault_label" class="r2v_input" type="text" placeholder="e.g. Contract v3 Draft"></label>',
      '          <label class="r2v_label">Passphrase<input id="r2Vault_lockPass" class="r2v_input" type="password" autocomplete="new-password" placeholder="Min 4 characters"></label>',
      '        </div>',
      '        <label class="r2v_label">Draft Text<textarea id="r2Vault_draftText" class="r2v_textarea" placeholder="Paste text or click Pull from Editor..."></textarea></label>',
      '        <div class="r2v_row">',
      '          <button type="button" id="r2Vault_pullEditorBtn" class="r2v_btn">Pull from #s3WordEditor</button>',
      '          <button type="button" id="r2Vault_lockBtn" class="r2v_btn r2v_btn_primary">Encrypt &amp; Save</button>',
      '        </div>',
      '      </div>',
      '      <div class="r2v_card">',
      '        <h3 class="r2v_card_title">Saved Encrypted Entries</h3>',
      '        <div id="r2Vault_entryList" class="r2v_list"><p class="r2v_hint">Loading vault entries...</p></div>',
      '        <div class="r2v_grid2">',
      '          <label class="r2v_label">Selected Entry<select id="r2Vault_entrySelect" class="r2v_select"></select></label>',
      '          <label class="r2v_label">Unlock Passphrase<input id="r2Vault_unlockPass" class="r2v_input" type="password" autocomplete="current-password" placeholder="Enter passphrase"></label>',
      '        </div>',
      '        <div class="r2v_row">',
      '          <button type="button" id="r2Vault_unlockBtn" class="r2v_btn r2v_btn_primary">Unlock &amp; Preview</button>',
      '          <button type="button" id="r2Vault_restoreBtn" class="r2v_btn">Restore to Editor</button>',
      '          <button type="button" id="r2Vault_copyUnlockedBtn" class="r2v_btn">Copy Decrypted</button>',
      '        </div>',
      '        <div id="r2Vault_unlockedPreview" class="r2v_preview" style="display:none;"></div>',
      '      </div>',
      '    </section>',

      /* ----- TAB 2: SHARE PACKET ----- */
      '    <section id="r2Vault_panel_share" class="r2v_panel">',
      '      <div class="r2v_card">',
      '        <h3 class="r2v_card_title">Generate Zero-Server Share Link / Packet</h3>',
      '        <label class="r2v_label">Title<input id="r2Vault_shareTitle" class="r2v_input" type="text" placeholder="Shared Draft"></label>',
      '        <label class="r2v_label">Draft Content<textarea id="r2Vault_shareInput" class="r2v_textarea" placeholder="Short draft to compress into #sds-import=..."></textarea></label>',
      '        <div class="r2v_row">',
      '          <button type="button" id="r2Vault_sharePullBtn" class="r2v_btn">Pull from #s3WordEditor</button>',
      '          <button type="button" id="r2Vault_shareGenBtn" class="r2v_btn r2v_btn_primary">Encode Share Packet</button>',
      '        </div>',
      '        <label class="r2v_label">Encoded Link / Packet<textarea id="r2Vault_shareOutput" class="r2v_textarea" readonly placeholder="Generated #sds-import link will appear here"></textarea></label>',
      '        <div class="r2v_row">',
      '          <button type="button" id="r2Vault_copyLinkBtn" class="r2v_btn">Copy Share Link</button>',
      '          <button type="button" id="r2Vault_copyPacketBtn" class="r2v_btn">Copy Packet</button>',
      '        </div>',
      '        <p id="r2Vault_shareStats" class="r2v_hint">Uses native gzip CompressionStream with UTF-8 Base64URL fallback (zero server).</p>',
      '      </div>',
      '      <div class="r2v_card">',
      '        <h3 class="r2v_card_title">Import &amp; Decode Packet</h3>',
      '        <label class="r2v_label">Paste Link or Packet<textarea id="r2Vault_importInput" class="r2v_textarea" placeholder="https://...#sds-import=... or SDS-SHARE-v1:..."></textarea></label>',
      '        <div class="r2v_row">',
      '          <button type="button" id="r2Vault_decodeBtn" class="r2v_btn r2v_btn_primary">Decode Safely</button>',
      '          <button type="button" id="r2Vault_importRestoreBtn" class="r2v_btn">Restore to Editor</button>',
      '          <button type="button" id="r2Vault_importCopyBtn" class="r2v_btn">Copy Decoded</button>',
      '        </div>',
      '        <div id="r2Vault_importPreview" class="r2v_preview" style="display:none;"></div>',
      '      </div>',
      '    </section>',

      /* ----- TAB 3: REVIEW AUDIT ----- */
      '    <section id="r2Vault_panel_notes" class="r2v_panel">',
      '      <div class="r2v_card">',
      '        <h3 class="r2v_card_title">Add Review Comment / Note</h3>',
      '        <div class="r2v_grid2">',
      '          <label class="r2v_label">Page<input id="r2Vault_notePage" class="r2v_input" type="text" value="1" placeholder="1"></label>',
      '          <label class="r2v_label">Author<input id="r2Vault_noteAuthor" class="r2v_input" type="text" placeholder="Reviewer"></label>',
      '          <label class="r2v_label">Status<select id="r2Vault_noteStatus" class="r2v_select"><option value="Open">Open</option><option value="Resolved">Resolved</option><option value="Needs Review">Needs Review</option><option value="Approved">Approved</option></select></label>',
      '        </div>',
      '        <label class="r2v_label">Comment<textarea id="r2Vault_noteComment" class="r2v_textarea" placeholder="Enter review comment or note..."></textarea></label>',
      '        <div class="r2v_row">',
      '          <button type="button" id="r2Vault_noteAddBtn" class="r2v_btn r2v_btn_primary">Add Note</button>',
      '          <button type="button" id="r2Vault_exportCsvBtn" class="r2v_btn">Export CSV</button>',
      '          <button type="button" id="r2Vault_exportMdBtn" class="r2v_btn">Export Markdown</button>',
      '        </div>',
      '      </div>',
      '      <div class="r2v_card">',
      '        <h3 class="r2v_card_title">Audit Entries</h3>',
      '        <div id="r2Vault_noteList" class="r2v_list"><p class="r2v_hint">No review notes yet.</p></div>',
      '      </div>',
      '    </section>',

      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(wrap);
    bindEvents(wrap);
    state.built = true;
    return wrap;
  }

  function switchTab(tab) {
    const valid = ['vault', 'share', 'notes'];
    const target = valid.indexOf(tab) !== -1 ? tab : 'vault';
    state.activeTab = target;
    valid.forEach((name) => {
      const btn = $('r2Vault_tab_' + name);
      const panel = $('r2Vault_panel_' + name);
      if (btn) btn.classList.toggle('r2v_active', name === target);
      if (panel) panel.classList.toggle('r2v_active', name === target);
    });
    if (target === 'vault') renderVaultEntries();
    if (target === 'notes') renderNotesList();
  }

  async function renderVaultEntries() {
    const listEl = $('r2Vault_entryList');
    const selectEl = $('r2Vault_entrySelect');
    if (!listEl || !selectEl) return;

    const prevSelected = selectEl.value;
    let items = [];
    try {
      items = await listEntries();
    } catch (err) {
      listEl.innerHTML = '<p class="r2v_hint">Failed to read local vault: ' + escHtml(err.message) + '</p>';
      return;
    }

    if (!items.length) {
      listEl.innerHTML = '<p class="r2v_hint">No encrypted vault entries yet. Lock a draft above to save it locally.</p>';
      selectEl.innerHTML = '<option value="">(No saved entries)</option>';
      return;
    }

    selectEl.innerHTML = items.map((item) =>
      '<option value="' + escHtml(item.id) + '">' + escHtml(item.label) + ' (' + escHtml(formatBytes(item.plaintextBytes)) + ')</option>'
    ).join('');
    if (prevSelected && items.some((i) => i.id === prevSelected)) {
      selectEl.value = prevSelected;
    }

    listEl.innerHTML = items.map((item) => {
      const armed = state.pendingDeleteId === item.id;
      return (
        '<div class="r2v_item">' +
          '<div class="r2v_item_main">' +
            '<div class="r2v_item_title">' + escHtml(item.label) + '</div>' +
            '<div class="r2v_item_meta">' + escHtml(formatDate(item.createdAt)) + ' &bull; ' +
              escHtml(formatBytes(item.plaintextBytes)) + ' &bull; ' + escHtml(item.alg || 'AES-256-GCM') + '</div>' +
          '</div>' +
          '<button type="button" class="r2v_btn r2v_btn_danger" data-r2v-del="' + escHtml(item.id) + '">' +
            (armed ? 'Confirm' : 'Delete') +
          '</button>' +
        '</div>'
      );
    }).join('');
  }

  async function renderNotesList() {
    const listEl = $('r2Vault_noteList');
    if (!listEl) return;
    await loadNotes();
    if (!state.notes.length) {
      listEl.innerHTML = '<p class="r2v_hint">No review notes yet. Add a comment above to export CSV or Markdown.</p>';
      return;
    }
    listEl.innerHTML = state.notes.map((n) => (
      '<div class="r2v_item">' +
        '<div class="r2v_item_main">' +
          '<div class="r2v_item_title">p.' + escHtml(n.page) + ' &bull; ' + escHtml(n.author) + ' [' + escHtml(n.status) + ']</div>' +
          '<div class="r2v_item_meta">' + escHtml(n.comment) + '</div>' +
        '</div>' +
        '<button type="button" class="r2v_btn" data-r2v-note-del="' + escHtml(n.id) + '">Remove</button>' +
      '</div>'
    )).join('');
  }

  function bindEvents(wrap) {
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close();
    });

    $('r2Vault_closeBtn').addEventListener('click', close);

    wrap.querySelectorAll('[data-r2v-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-r2v-tab')));
    });

    $('r2Vault_pullEditorBtn').addEventListener('click', () => {
      const txt = readWordEditorText();
      if (!txt) {
        setStatus('No text found in #s3WordEditor.', 'err');
        return;
      }
      $('r2Vault_draftText').value = txt;
      setStatus('Pulled ' + txt.length + ' characters from #s3WordEditor.', 'ok');
    });

    $('r2Vault_lockBtn').addEventListener('click', async () => {
      try {
        const res = await lockDraft(
          $('r2Vault_label').value,
          $('r2Vault_draftText').value,
          $('r2Vault_lockPass').value
        );
        $('r2Vault_lockPass').value = '';
        setStatus('Encrypted & locked "' + res.label + '" (' + formatBytes(res.plaintextBytes) + ').', 'ok');
        await renderVaultEntries();
        $('r2Vault_entrySelect').value = res.id;
      } catch (err) {
        setStatus(err.message || 'Encryption failed.', 'err');
      }
    });

    $('r2Vault_entryList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-r2v-del]');
      if (!btn) return;
      const id = btn.getAttribute('data-r2v-del');
      if (state.pendingDeleteId !== id) {
        state.pendingDeleteId = id;
        if (state.pendingDeleteTimer) clearTimeout(state.pendingDeleteTimer);
        state.pendingDeleteTimer = setTimeout(() => {
          state.pendingDeleteId = null;
          renderVaultEntries();
        }, 4000);
        renderVaultEntries();
        return;
      }
      if (state.pendingDeleteTimer) clearTimeout(state.pendingDeleteTimer);
      state.pendingDeleteId = null;
      await deleteEntry(id);
      setStatus('Deleted vault entry.', 'ok');
      await renderVaultEntries();
    });

    $('r2Vault_unlockBtn').addEventListener('click', async () => {
      try {
        const id = $('r2Vault_entrySelect').value;
        const pass = $('r2Vault_unlockPass').value;
        const res = await unlockEntry(id, pass);
        state.lastUnlockedText = res.plaintext;
        const preview = $('r2Vault_unlockedPreview');
        preview.textContent = res.plaintext;
        preview.style.display = 'block';
        $('r2Vault_unlockPass').value = '';
        setStatus('Unlocked "' + res.label + '" (' + res.plaintext.length + ' chars).', 'ok');
      } catch (err) {
        state.lastUnlockedText = '';
        const preview = $('r2Vault_unlockedPreview');
        if (preview) { preview.textContent = ''; preview.style.display = 'none'; }
        setStatus(err.message || 'Unlock failed.', 'err');
      }
    });

    $('r2Vault_restoreBtn').addEventListener('click', () => {
      if (!state.lastUnlockedText) {
        setStatus('Unlock an entry first.', 'err');
        return;
      }
      const ok = writeWordEditorText(state.lastUnlockedText);
      if (ok) setStatus('Restored decrypted draft into #s3WordEditor.', 'ok');
      else setStatus('#s3WordEditor not found in DOM; use Copy Decrypted.', 'err');
    });

    $('r2Vault_copyUnlockedBtn').addEventListener('click', async () => {
      if (!state.lastUnlockedText) {
        setStatus('Unlock an entry first.', 'err');
        return;
      }
      const ok = await copyText(state.lastUnlockedText);
      setStatus(ok ? 'Copied decrypted text to clipboard.' : 'Clipboard copy unavailable.', ok ? 'ok' : 'err');
    });

    /* Share tab */
    $('r2Vault_sharePullBtn').addEventListener('click', () => {
      const txt = readWordEditorText();
      if (!txt) {
        setStatus('No text found in #s3WordEditor.', 'err');
        return;
      }
      $('r2Vault_shareInput').value = txt;
      setStatus('Pulled ' + txt.length + ' characters from #s3WordEditor.', 'ok');
    });

    $('r2Vault_shareGenBtn').addEventListener('click', async () => {
      try {
        const res = await encodeSharePacket($('r2Vault_shareInput').value, $('r2Vault_shareTitle').value);
        state.lastShareUrl = res.shareUrl;
        state.lastPacket = res.packet;
        $('r2Vault_shareOutput').value = res.shareUrl;
        $('r2Vault_shareStats').textContent =
          'Mode: ' + (res.mode === 'gz' ? 'gzip + Base64URL' : 'UTF-8 raw + Base64URL') +
          ' | Original: ' + formatBytes(res.originalBytes) +
          ' | Encoded: ' + res.encodedBytes + ' chars' +
          (res.tooLongForUrl ? ' | Warning: long URL, prefer Copy Packet.' : '');
        setStatus('Generated share link (' + res.mode + ').', 'ok');
      } catch (err) {
        setStatus(err.message || 'Share encoding failed.', 'err');
      }
    });

    $('r2Vault_copyLinkBtn').addEventListener('click', async () => {
      const val = state.lastShareUrl || $('r2Vault_shareOutput').value;
      if (!val) { setStatus('Generate a share link first.', 'err'); return; }
      const ok = await copyText(val);
      setStatus(ok ? 'Copied share link.' : 'Clipboard copy unavailable.', ok ? 'ok' : 'err');
    });

    $('r2Vault_copyPacketBtn').addEventListener('click', async () => {
      const val = state.lastPacket;
      if (!val) { setStatus('Generate a share packet first.', 'err'); return; }
      const ok = await copyText(val);
      setStatus(ok ? 'Copied SDS-SHARE-v1 packet.' : 'Clipboard copy unavailable.', ok ? 'ok' : 'err');
    });

    $('r2Vault_decodeBtn').addEventListener('click', async () => {
      try {
        const res = await decodeSharePacket($('r2Vault_importInput').value);
        state.lastDecodedText = res.body;
        const preview = $('r2Vault_importPreview');
        preview.textContent = '[' + res.title + ' | ' + res.mode + ']\n\n' + res.body;
        preview.style.display = 'block';
        setStatus('Decoded "' + res.title + '" (' + formatBytes(res.bytes) + ').', 'ok');
      } catch (err) {
        setStatus(err.message || 'Decode failed.', 'err');
      }
    });

    $('r2Vault_importRestoreBtn').addEventListener('click', () => {
      if (!state.lastDecodedText) { setStatus('Decode a packet first.', 'err'); return; }
      const ok = writeWordEditorText(state.lastDecodedText);
      if (ok) setStatus('Restored decoded draft into #s3WordEditor.', 'ok');
      else setStatus('#s3WordEditor not found in DOM; use Copy Decoded.', 'err');
    });

    $('r2Vault_importCopyBtn').addEventListener('click', async () => {
      if (!state.lastDecodedText) { setStatus('Decode a packet first.', 'err'); return; }
      const ok = await copyText(state.lastDecodedText);
      setStatus(ok ? 'Copied decoded text.' : 'Clipboard copy unavailable.', ok ? 'ok' : 'err');
    });

    /* Review Notes tab */
    $('r2Vault_noteAddBtn').addEventListener('click', async () => {
      try {
        await addNote({
          page: $('r2Vault_notePage').value,
          author: $('r2Vault_noteAuthor').value,
          status: $('r2Vault_noteStatus').value,
          comment: $('r2Vault_noteComment').value
        });
        $('r2Vault_noteComment').value = '';
        await renderNotesList();
        setStatus('Added review note.', 'ok');
      } catch (err) {
        setStatus(err.message || 'Could not add note.', 'err');
      }
    });

    $('r2Vault_noteList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-r2v-note-del]');
      if (!btn) return;
      await removeNote(btn.getAttribute('data-r2v-note-del'));
      await renderNotesList();
      setStatus('Removed review note.', 'ok');
    });

    $('r2Vault_exportCsvBtn').addEventListener('click', async () => {
      try {
        const ok = await exportReviewCsv();
        setStatus(ok ? 'Exported review audit CSV.' : 'CSV export blocked (empty).', ok ? 'ok' : 'err');
      } catch (err) {
        setStatus(err.message || 'CSV export failed.', 'err');
      }
    });

    $('r2Vault_exportMdBtn').addEventListener('click', async () => {
      try {
        const ok = await exportReviewMarkdown();
        setStatus(ok ? 'Exported review audit Markdown.' : 'Markdown export blocked (empty).', ok ? 'ok' : 'err');
      } catch (err) {
        setStatus(err.message || 'Markdown export failed.', 'err');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('r2v_open')) close();
    });
  }

  /* -------------------- Public API & Command Registration -------------------- */

  function open(tab) {
    const wrap = buildModal();
    wrap.classList.add('r2v_open');
    setStatus('', '');
    switchTab(tab || state.activeTab || 'vault');
    if ((tab || state.activeTab) === 'vault' && !$('r2Vault_draftText').value) {
      const ed = readWordEditorText();
      if (ed) $('r2Vault_draftText').value = ed;
    }
    if ((tab || state.activeTab) === 'share' && !$('r2Vault_shareInput').value) {
      const ed = readWordEditorText();
      if (ed) $('r2Vault_shareInput').value = ed;
    }
  }

  function close() {
    const wrap = $(MODAL_ID);
    if (wrap) wrap.classList.remove('r2v_open');
  }

  async function importFromHash() {
    const hash = window.location.hash || '';
    if (hash.indexOf(SHARE_HASH_PREFIX) === -1) return null;
    open('share');
    $('r2Vault_importInput').value = hash;
    try {
      const res = await decodeSharePacket(hash);
      state.lastDecodedText = res.body;
      const preview = $('r2Vault_importPreview');
      preview.textContent = '[' + res.title + ' | ' + res.mode + ']\n\n' + res.body;
      preview.style.display = 'block';
      setStatus('Imported share link "' + res.title + '".', 'ok');
      return res;
    } catch (err) {
      setStatus('Failed to decode #sds-import link: ' + err.message, 'err');
      return null;
    }
  }

  const COMMANDS = [
    {
      id: 'collab.vault.open',
      label: 'Encrypted Local Vault (AES-256-GCM)',
      category: 'Vault & Share',
      keywords: 'vault encrypt lock decrypt aes pbkdf2 passphrase draft local',
      module: 'collab',
      run: () => open('vault')
    },
    {
      id: 'collab.share.packet',
      label: 'Zero-Server Share Link / Packet',
      category: 'Vault & Share',
      keywords: 'share link packet gzip base64url sds-import handoff qr',
      module: 'collab',
      run: () => open('share')
    },
    {
      id: 'collab.review.audit',
      label: 'Review Comments & Notes Audit (CSV / MD)',
      category: 'Vault & Share',
      keywords: 'review comments notes export csv markdown audit table',
      module: 'collab',
      run: () => open('notes')
    },
    {
      id: 'collab.review.exportCsv',
      label: 'Export Review Audit CSV',
      category: 'Vault & Share',
      keywords: 'export csv review notes audit',
      module: 'collab',
      run: () => exportReviewCsv().catch((err) => { open('notes'); setStatus(err.message, 'err'); })
    },
    {
      id: 'collab.review.exportMd',
      label: 'Export Review Audit Markdown',
      category: 'Vault & Share',
      keywords: 'export markdown md review notes audit',
      module: 'collab',
      run: () => exportReviewMarkdown().catch((err) => { open('notes'); setStatus(err.message, 'err'); })
    }
  ];

  function registerCommands() {
    if (window.SDSCmd && typeof window.SDSCmd.registerMany === 'function') {
      window.SDSCmd.registerMany(COMMANDS);
    }
  }

  const api = {
    __initialized: true,
    version: VERSION,
    open: open,
    close: close,
    lockDraft: lockDraft,
    unlockEntry: unlockEntry,
    listEntries: listEntries,
    deleteEntry: deleteEntry,
    encodeSharePacket: encodeSharePacket,
    decodeSharePacket: decodeSharePacket,
    addNote: addNote,
    removeNote: removeNote,
    getNotes: getNotesSnapshot,
    exportReviewCsv: exportReviewCsv,
    exportReviewMarkdown: exportReviewMarkdown,
    importFromHash: importFromHash,
    commands: COMMANDS.map((c) => c.id)
  };

  window.__sdsR2VaultShare = api;

  function init() {
    registerCommands();
    if ((window.location.hash || '').indexOf(SHARE_HASH_PREFIX) !== -1) {
      importFromHash();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
;

/* === Wave 3 Final-Mile Parity Upgrade (v9.0-r6): r3_06_ai_citation_summarizer_translate.js === */
;
(() => {
  'use strict';

  if (window.__sdsR3AiTools && window.__sdsR3AiTools.__initialized) {
    return;
  }

  const PREFIX = 'r3AiT_';
  const STYLE_ID = `${PREFIX}styles`;
  const OVERLAY_ID = `${PREFIX}overlay`;
  const MODAL_ID = `${PREFIX}modal`;
  const TOAST_ID = `${PREFIX}toast`;
  const EDITOR_SELECTOR = '#s3WordEditor';

  const STOP_WORDS = new Set([
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
    'any', 'are', 'aren', 'as', 'at', 'be', 'because', 'been', 'before', 'being',
    'below', 'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does',
    'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had',
    'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him',
    'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
    'just', 'll', 'me', 'might', 'more', 'most', 'must', 'my', 'myself', 'no',
    'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our',
    'ours', 'ourselves', 'out', 'over', 'own', 're', 's', 'same', 'shall', 'she',
    'should', 'so', 'some', 'such', 't', 'than', 'that', 'the', 'their', 'theirs',
    'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those',
    'through', 'to', 'too', 'under', 'until', 'up', 've', 'very', 'was', 'we',
    'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why',
    'will', 'with', 'would', 'you', 'your', 'yours', 'yourself', 'yourselves',
    'also', 'may', 'one', 'two', 'three', 'used', 'using', 'use', 'within',
    'without', 'however', 'therefore', 'thus', 'hence', 'well', 'even', 'still'
  ]);

  const TONE_RULES = [
    { phrase: 'at this point in time', replacement: 'now', category: 'Wordiness' },
    { phrase: 'at the present time', replacement: 'currently', category: 'Wordiness' },
    { phrase: 'due to the fact that', replacement: 'because', category: 'Wordiness' },
    { phrase: 'in spite of the fact that', replacement: 'although', category: 'Wordiness' },
    { phrase: 'despite the fact that', replacement: 'although', category: 'Wordiness' },
    { phrase: 'for the purpose of', replacement: 'to', category: 'Wordiness' },
    { phrase: 'in the event that', replacement: 'if', category: 'Wordiness' },
    { phrase: 'with the exception of', replacement: 'except', category: 'Wordiness' },
    { phrase: 'with regard to', replacement: 'regarding', category: 'Wordiness' },
    { phrase: 'with respect to', replacement: 'regarding', category: 'Wordiness' },
    { phrase: 'in reference to', replacement: 'regarding', category: 'Wordiness' },
    { phrase: 'as a consequence of', replacement: 'because of', category: 'Wordiness' },
    { phrase: 'on the grounds that', replacement: 'because', category: 'Wordiness' },
    { phrase: 'in close proximity to', replacement: 'near', category: 'Wordiness' },
    { phrase: 'a large number of', replacement: 'many', category: 'Wordiness' },
    { phrase: 'a significant number of', replacement: 'many', category: 'Wordiness' },
    { phrase: 'a wide variety of', replacement: 'many', category: 'Wordiness' },
    { phrase: 'a majority of', replacement: 'most', category: 'Wordiness' },
    { phrase: 'a sufficient amount of', replacement: 'enough', category: 'Wordiness' },
    { phrase: 'an excessive amount of', replacement: 'too much', category: 'Wordiness' },
    { phrase: 'has the ability to', replacement: 'can', category: 'Weak Verb' },
    { phrase: 'have the ability to', replacement: 'can', category: 'Weak Verb' },
    { phrase: 'is able to', replacement: 'can', category: 'Weak Verb' },
    { phrase: 'are able to', replacement: 'can', category: 'Weak Verb' },
    { phrase: 'in order to', replacement: 'to', category: 'Wordiness' },
    { phrase: 'so as to', replacement: 'to', category: 'Wordiness' },
    { phrase: 'prior to', replacement: 'before', category: 'Formalism' },
    { phrase: 'subsequent to', replacement: 'after', category: 'Formalism' },
    { phrase: 'in addition to', replacement: 'besides', category: 'Wordiness' },
    { phrase: 'on a daily basis', replacement: 'daily', category: 'Wordiness' },
    { phrase: 'on a weekly basis', replacement: 'weekly', category: 'Wordiness' },
    { phrase: 'on a regular basis', replacement: 'regularly', category: 'Wordiness' },
    { phrase: 'in the near future', replacement: 'soon', category: 'Wordiness' },
    { phrase: 'until such time as', replacement: 'until', category: 'Wordiness' },
    { phrase: 'take into consideration', replacement: 'consider', category: 'Weak Verb' },
    { phrase: 'make a decision', replacement: 'decide', category: 'Weak Verb' },
    { phrase: 'give consideration to', replacement: 'consider', category: 'Weak Verb' },
    { phrase: 'conduct an investigation', replacement: 'investigate', category: 'Weak Verb' },
    { phrase: 'perform an analysis', replacement: 'analyze', category: 'Weak Verb' },
    { phrase: 'provide assistance to', replacement: 'help', category: 'Weak Verb' },
    { phrase: 'reach a conclusion', replacement: 'conclude', category: 'Weak Verb' },
    { phrase: 'come to the conclusion', replacement: 'conclude', category: 'Weak Verb' },
    { phrase: 'it is important to note that', replacement: 'notably,', category: 'Filler' },
    { phrase: 'it should be noted that', replacement: 'notably,', category: 'Filler' },
    { phrase: 'needless to say', replacement: 'clearly', category: 'Filler' },
    { phrase: 'for all intents and purposes', replacement: 'essentially', category: 'Filler' },
    { phrase: 'in my personal opinion', replacement: 'in my view', category: 'Redundancy' },
    { phrase: 'each and every', replacement: 'every', category: 'Redundancy' },
    { phrase: 'first and foremost', replacement: 'first', category: 'Redundancy' },
    { phrase: 'basic fundamentals', replacement: 'fundamentals', category: 'Redundancy' },
    { phrase: 'end result', replacement: 'result', category: 'Redundancy' },
    { phrase: 'future plans', replacement: 'plans', category: 'Redundancy' },
    { phrase: 'past history', replacement: 'history', category: 'Redundancy' },
    { phrase: 'unexpected surprise', replacement: 'surprise', category: 'Redundancy' },
    { phrase: 'completely eliminate', replacement: 'eliminate', category: 'Redundancy' },
    { phrase: 'absolutely essential', replacement: 'essential', category: 'Redundancy' },
    { phrase: 'very unique', replacement: 'unique', category: 'Redundancy' },
    { phrase: 'utilize', replacement: 'use', category: 'Formalism' },
    { phrase: 'utilizes', replacement: 'uses', category: 'Formalism' },
    { phrase: 'utilized', replacement: 'used', category: 'Formalism' },
    { phrase: 'utilizing', replacement: 'using', category: 'Formalism' },
    { phrase: 'commence', replacement: 'start', category: 'Formalism' },
    { phrase: 'terminate', replacement: 'end', category: 'Formalism' },
    { phrase: 'facilitate', replacement: 'enable', category: 'Formalism' },
    { phrase: 'endeavor', replacement: 'try', category: 'Formalism' },
    { phrase: 'ascertain', replacement: 'determine', category: 'Formalism' },
    { phrase: 'approximately', replacement: 'about', category: 'Formalism' },
    { phrase: 'literally', replacement: '', category: 'Filler' },
    { phrase: 'basically', replacement: '', category: 'Filler' },
    { phrase: 'actually', replacement: '', category: 'Filler' }
  ].sort((a, b) => b.phrase.length - a.phrase.length);

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT']);

  const state = {
    activeTab: 'summarize',
    lastSummary: null,
    lastTone: null,
    disabledRules: new Set(),
    sourceLang: 'English',
    targetLang: 'Target Language',
    glossaryText: 'executive summary = resumen ejecutivo\nkey terms = términos clave\nreadability = legibilidad',
    pairs: [],
    toastTimer: null
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function preserveCase(original, replacement) {
    if (!replacement) return '';
    if (original === original.toUpperCase() && original !== original.toLowerCase()) {
      return replacement.toUpperCase();
    }
    if (original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
      return replacement.charAt(0).toUpperCase() + replacement.slice(1);
    }
    return replacement;
  }

  function getWordEditor() {
    return document.querySelector(EDITOR_SELECTOR);
  }

  function getEditorText() {
    const editor = getWordEditor();
    if (!editor) return '';
    if (typeof editor.innerText === 'string' && editor.innerText.trim()) {
      return editor.innerText.replace(/\r\n/g, '\n').trim();
    }
    return (editor.textContent || '').replace(/\r\n/g, '\n').trim();
  }

  function countSyllables(word) {
    const clean = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return 0;
    if (clean.length <= 3) return 1;
    let w = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    w = w.replace(/^y/, '');
    const groups = w.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function splitParagraphs(text) {
    if (!text) return [];
    return String(text)
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  }

  function splitSentences(text) {
    if (!text) return [];
    const normalized = String(text).replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
    if (!normalized) return [];
    const protectedText = normalized
      .replace(/\b(?:e\.g|i\.e|a\.m|p\.m|[A-Z](?:\.[A-Z])+)\./gi, (m) => m.replace(/\./g, '\u0000'))
      .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|Inc|Ltd|Co|Fig|No|Vol|pp)\./gi, '$1\u0000')
      .replace(/(\d)\.(\d)/g, '$1\u0001$2');
    const raw = protectedText.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [protectedText];
    return raw
      .map((s) => s.replace(/\u0000/g, '.').replace(/\u0001/g, '.').trim())
      .filter((s) => s.length > 0);
  }

  function tokenize(text) {
    const matches = String(text || '').toLowerCase().match(/[a-z0-9'-]+/g) || [];
    return matches.map((w) => w.replace(/^['-]+|['-]+$/g, '')).filter((w) => w.length > 1);
  }

  function summarizeText(text, maxSentences = 5) {
    const raw = String(text || '').replace(/\r\n/g, '\n').trim();
    const clampedMax = Math.max(1, Math.min(7, Number.parseInt(maxSentences, 10) || 5));

    if (!raw) {
      return {
        summary: '',
        summarySentences: [],
        keyTerms: [],
        stats: {
          words: 0,
          sentences: 0,
          paragraphs: 0,
          readingTimeMinutes: 0,
          readingTimeLabel: '0 min',
          fleschKincaidGrade: 0,
          syllables: 0
        },
        markdownBrief: ''
      };
    }

    const paragraphs = splitParagraphs(raw);
    const sentences = splitSentences(raw);
    const allWords = tokenize(raw);
    const wordCount = allWords.length;
    const sentenceCount = Math.max(1, sentences.length);
    const paragraphCount = Math.max(1, paragraphs.length);

    let totalSyllables = 0;
    for (let i = 0; i < allWords.length; i += 1) {
      totalSyllables += countSyllables(allWords[i]);
    }

    const avgSentenceLen = wordCount / sentenceCount;
    const avgSyllablesPerWord = wordCount > 0 ? totalSyllables / wordCount : 0;
    const fkRaw = 0.39 * avgSentenceLen + 11.8 * avgSyllablesPerWord - 15.59;
    const fleschKincaidGrade = Math.max(0, Math.round(fkRaw * 10) / 10);

    const readingTimeMinutes = wordCount > 0 ? Math.max(0.1, Math.round((wordCount / 220) * 10) / 10) : 0;
    const readingTimeLabel = readingTimeMinutes < 1
      ? `${Math.max(10, Math.round(readingTimeMinutes * 60))} sec`
      : `${readingTimeMinutes.toFixed(readingTimeMinutes % 1 === 0 ? 0 : 1)} min`;

    // Build TF-IDF scores per sentence treating each sentence as a mini-document
    const docFreq = new Map();
    const globalFreq = new Map();
    const sentTokens = sentences.map((s) => {
      const tokens = tokenize(s).filter((t) => !STOP_WORDS.has(t) && !/^\d+$/.test(t) && t.length > 2);
      const unique = new Set(tokens);
      unique.forEach((t) => docFreq.set(t, (docFreq.get(t) || 0) + 1));
      tokens.forEach((t) => globalFreq.set(t, (globalFreq.get(t) || 0) + 1));
      return tokens;
    });

    const totalDocs = Math.max(1, sentences.length);
    const termScores = new Map();
    globalFreq.forEach((tf, term) => {
      const df = docFreq.get(term) || 1;
      const idf = Math.log((totalDocs + 1) / (df + 0.5)) + 1;
      termScores.set(term, tf * idf);
    });

    const keyTerms = Array.from(termScores.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([term, score]) => ({
        term,
        count: globalFreq.get(term) || 0,
        score: Math.round(score * 100) / 100
      }));

    // Score sentences using TF-IDF + sentence position + mild length normalization
    const scoredSentences = sentences.map((sentence, idx) => {
      const tokens = sentTokens[idx];
      let tfidfSum = 0;
      if (tokens.length > 0) {
        const localFreq = new Map();
        tokens.forEach((t) => localFreq.set(t, (localFreq.get(t) || 0) + 1));
        localFreq.forEach((cnt, term) => {
          const tf = cnt / tokens.length;
          const df = docFreq.get(term) || 1;
          const idf = Math.log((totalDocs + 1) / (df + 0.5)) + 1;
          tfidfSum += tf * idf;
        });
      }

      // Position bonus: first sentence and early sentences carry thesis; final sentence carries conclusion
      let positionBonus = 0;
      if (idx === 0) positionBonus = 0.55;
      else if (idx === 1) positionBonus = 0.3;
      else if (idx === sentences.length - 1 && sentences.length > 2) positionBonus = 0.25;
      else positionBonus = Math.max(0, 0.2 * (1 - idx / totalDocs));

      const rawWordLen = tokenize(sentence).length;
      let lengthFactor = 1.0;
      if (rawWordLen < 6) lengthFactor = 0.55;
      else if (rawWordLen > 45) lengthFactor = 0.85;

      const score = (tfidfSum + positionBonus) * lengthFactor;
      return { index: idx, text: sentence, score };
    });

    const pickCount = Math.min(clampedMax, sentences.length);
    const chosen = scoredSentences
      .slice()
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, pickCount)
      .sort((a, b) => a.index - b.index);

    const summarySentences = chosen.map((c) => c.text);
    const summary = summarySentences.join(' ');

    const mdLines = [
      '## Executive Summary',
      '',
      summary,
      '',
      '### Readability & Metrics',
      `- **Words:** ${wordCount}`,
      `- **Sentences:** ${sentences.length}`,
      `- **Paragraphs:** ${paragraphs.length}`,
      `- **Reading Time:** ${readingTimeLabel}`,
      `- **Flesch-Kincaid Grade Level:** ${fleschKincaidGrade}`,
      '',
      '### Top Key Terms',
      keyTerms.length ? keyTerms.map((k) => `- **${k.term}** (${k.count}×)`).join('\n') : '- _None detected_'
    ];

    return {
      summary,
      summarySentences,
      keyTerms,
      stats: {
        words: wordCount,
        sentences: sentences.length,
        paragraphs: paragraphs.length,
        readingTimeMinutes,
        readingTimeLabel,
        fleschKincaidGrade,
        syllables: totalSyllables
      },
      markdownBrief: mdLines.join('\n')
    };
  }

  function buildRuleRegex(phrase) {
    return new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'gi');
  }

  function analyzeTone(text) {
    const raw = String(text || '');
    const words = tokenize(raw);
    const findings = [];
    let totalMatches = 0;

    for (let i = 0; i < TONE_RULES.length; i += 1) {
      const rule = TONE_RULES[i];
      const rx = buildRuleRegex(rule.phrase);
      const matches = raw.match(rx);
      if (matches && matches.length > 0) {
        totalMatches += matches.length;
        findings.push({
          phrase: rule.phrase,
          replacement: rule.replacement,
          category: rule.category,
          count: matches.length,
          enabled: !state.disabledRules.has(rule.phrase)
        });
      }
    }

    const density = words.length > 0 ? (totalMatches / words.length) * 100 : 0;
    const score = Math.max(0, Math.min(100, Math.round(100 - density * 14)));

    return {
      wordCount: words.length,
      totalMatches,
      uniquePhrases: findings.length,
      ruleLibrarySize: TONE_RULES.length,
      concisenessScore: score,
      findings
    };
  }

  function applyToneReplacementsToString(str, disabledSet) {
    let out = str;
    let replacements = 0;
    for (let i = 0; i < TONE_RULES.length; i += 1) {
      const rule = TONE_RULES[i];
      if (disabledSet && disabledSet.has(rule.phrase)) continue;
      const rx = buildRuleRegex(rule.phrase);
      out = out.replace(rx, (match) => {
        replacements += 1;
        return preserveCase(match, rule.replacement);
      });
    }
    if (replacements > 0) {
      // Tidy duplicate spaces caused by empty filler removals, without collapsing newlines
      out = out.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([,.;:!?])/g, '$1');
      if (/^[A-Za-z0-9]/.test(String(input || ''))) out = out.replace(/^\s*[,;:]?\s*/, '');
    }
    return { text: out, replacements };
  }

  function refineWordEditorSafe() {
    const editor = getWordEditor();
    if (!editor) {
      return { ok: false, reason: 'Editor #s3WordEditor not found', replacements: 0, nodesUpdated: 0 };
    }

    const walker = document.createTreeWalker(
      editor,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          let parent = node.parentNode;
          while (parent && parent !== editor) {
            if (parent.nodeType === 1 && SKIP_TAGS.has(parent.tagName)) {
              return NodeFilter.FILTER_REJECT;
            }
            parent = parent.parentNode;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const textNodes = [];
    let current = walker.nextNode();
    while (current) {
      textNodes.push(current);
      current = walker.nextNode();
    }

    let totalReplacements = 0;
    let nodesUpdated = 0;

    for (let i = 0; i < textNodes.length; i += 1) {
      const node = textNodes[i];
      const original = node.nodeValue;
      const result = applyToneReplacementsToString(original, state.disabledRules);
      if (result.replacements > 0 && result.text !== original) {
        node.nodeValue = result.text;
        totalReplacements += result.replacements;
        nodesUpdated += 1;
      }
    }

    if (nodesUpdated > 0) {
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }

    return {
      ok: true,
      replacements: totalReplacements,
      nodesUpdated,
      scannedNodes: textNodes.length
    };
  }

  function parseGlossary(glossaryText) {
    const entries = [];
    const lines = String(glossaryText || '').split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      let sep = null;
      if (line.includes('=')) sep = '=';
      else if (line.includes('->')) sep = '->';
      else if (line.includes(':')) sep = ':';
      if (!sep) continue;
      const parts = line.split(sep);
      if (parts.length < 2) continue;
      const source = parts[0].trim();
      const target = parts.slice(1).join(sep).trim();
      if (source && target) {
        entries.push({ source, target });
      }
    }
    return entries;
  }

  function checkGlossaryPair(sourceText, targetText, glossary) {
    const srcLower = String(sourceText || '').toLowerCase();
    const tgtLower = String(targetText || '').toLowerCase();
    const matched = [];
    const missing = [];

    for (let i = 0; i < glossary.length; i += 1) {
      const entry = glossary[i];
      const escTerm = escapeRegExp(entry.source);
      const leadBound = /^\w/.test(entry.source) ? '\\b' : '(?<!\\w)';
      const trailBound = /\w$/.test(entry.source) ? '\\b' : '(?!\\w)';
      const srcRx = new RegExp(leadBound + escTerm + trailBound, 'i');
      if (srcRx.test(srcLower)) {
        if (tgtLower.includes(entry.target.toLowerCase())) {
          matched.push(entry);
        } else {
          missing.push(entry);
        }
      }
    }
    return { matched, missing };
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {
      // Ignore copy errors in restricted contexts
    }
    document.body.removeChild(ta);
  }

  function showToast(message, isError = false) {
    const toast = document.getElementById(TOAST_ID);
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove(`${PREFIX}toast_err`, `${PREFIX}toast_show`);
    if (isError) toast.classList.add(`${PREFIX}toast_err`);
    // Force reflow for transition replay
    void toast.offsetWidth;
    toast.classList.add(`${PREFIX}toast_show`);
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.remove(`${PREFIX}toast_show`);
    }, 3200);
  }

  function insertSummaryCallout(result) {
    const editor = getWordEditor();
    if (!editor) {
      showToast('No #s3WordEditor found on this page — use Copy Markdown Brief instead.', true);
      return;
    }
    if (!result || !result.summary) {
      showToast('Generate a summary first before inserting.', true);
      return;
    }

    const callout = document.createElement('blockquote');
    callout.className = `${PREFIX}summary_callout`;
    callout.setAttribute('data-r3-callout', 'summary');
    callout.style.cssText = 'border-left:4px solid #2563eb;background:#eff6ff;color:#1e293b;padding:12px 16px;margin:0 0 16px 0;border-radius:6px;';

    const title = document.createElement('strong');
    title.textContent = 'Executive Summary';
    title.style.cssText = 'display:block;font-size:15px;margin-bottom:6px;color:#1d4ed8;';

    const body = document.createElement('p');
    body.textContent = result.summary;
    body.style.cssText = 'margin:0 0 8px 0;line-height:1.5;';

    const meta = document.createElement('div');
    meta.style.cssText = 'font-size:12px;color:#475569;';
    const terms = result.keyTerms.map((k) => k.term).join(', ');
    meta.textContent = `Words: ${result.stats.words} | Reading Time: ${result.stats.readingTimeLabel} | FK Grade: ${result.stats.fleschKincaidGrade}${terms ? ` | Key Terms: ${terms}` : ''}`;

    callout.appendChild(title);
    callout.appendChild(body);
    callout.appendChild(meta);

    editor.insertBefore(callout, editor.firstChild);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    showToast('Executive Summary callout inserted at top of #s3WordEditor.');
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .${PREFIX}overlay {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background: rgba(15, 23, 42, 0.8);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 12px;
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .${PREFIX}overlay.${PREFIX}open {
        display: flex;
      }
      .${PREFIX}modal {
        width: min(1080px, 100%);
        height: min(860px, calc(100dvh - 24px));
        max-height: calc(100dvh - 24px);
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 24px 60px rgba(2, 6, 23, 0.45);
      }
      .${PREFIX}header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        background: #0f172a;
        color: #f8fafc;
        border-bottom: 1px solid #1e293b;
        flex-shrink: 0;
      }
      .${PREFIX}title_wrap {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .${PREFIX}title {
        font-size: 16px;
        font-weight: 700;
        margin: 0;
        line-height: 1.25;
      }
      .${PREFIX}subtitle {
        font-size: 12px;
        color: #94a3b8;
        margin: 2px 0 0 0;
      }
      .${PREFIX}close_btn {
        min-width: 40px;
        min-height: 40px;
        border: 1px solid #334155;
        border-radius: 8px;
        background: #1e293b;
        color: #f8fafc;
        font-size: 18px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .${PREFIX}close_btn:hover {
        background: #334155;
      }
      .${PREFIX}tabs {
        display: flex;
        gap: 6px;
        padding: 8px 16px;
        background: #f1f5f9;
        border-bottom: 1px solid #e2e8f0;
        overflow-x: auto;
        flex-shrink: 0;
      }
      .${PREFIX}tab {
        min-height: 40px;
        padding: 0 14px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #334155;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .${PREFIX}tab.${PREFIX}active {
        background: #2563eb;
        border-color: #2563eb;
        color: #ffffff;
      }
      .${PREFIX}body {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-height: 0;
      }
      .${PREFIX}panel {
        display: none;
        flex-direction: column;
        gap: 12px;
      }
      .${PREFIX}panel.${PREFIX}active {
        display: flex;
      }
      .${PREFIX}row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
      }
      .${PREFIX}btn {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .${PREFIX}btn:hover {
        background: #e2e8f0;
      }
      .${PREFIX}btn_primary {
        background: #2563eb;
        border-color: #2563eb;
        color: #ffffff;
      }
      .${PREFIX}btn_primary:hover {
        background: #1d4ed8;
      }
      .${PREFIX}btn_success {
        background: #059669;
        border-color: #059669;
        color: #ffffff;
      }
      .${PREFIX}btn_success:hover {
        background: #047857;
      }
      .${PREFIX}select {
        min-height: 40px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
      }
      .${PREFIX}input,
      .${PREFIX}textarea {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 13px;
        line-height: 1.45;
        color: #0f172a;
        background: #ffffff;
        font-family: inherit;
      }
      .${PREFIX}input {
        min-height: 40px;
      }
      .${PREFIX}textarea {
        min-height: 110px;
        resize: vertical;
      }
      .${PREFIX}label {
        font-size: 12px;
        font-weight: 700;
        color: #334155;
        display: block;
        margin-bottom: 4px;
      }
      .${PREFIX}stats_grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
        gap: 8px;
      }
      .${PREFIX}stat_card {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 10px 12px;
      }
      .${PREFIX}stat_val {
        font-size: 18px;
        font-weight: 700;
        color: #0f172a;
      }
      .${PREFIX}stat_lbl {
        font-size: 11px;
        color: #64748b;
        margin-top: 2px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .${PREFIX}summary_box {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-left: 4px solid #2563eb;
        border-radius: 8px;
        padding: 12px 14px;
        line-height: 1.55;
        font-size: 14px;
        color: #1e293b;
      }
      .${PREFIX}chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .${PREFIX}chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 10px;
        border-radius: 999px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        font-size: 12px;
        font-weight: 600;
        color: #1e293b;
      }
      .${PREFIX}chip_warn {
        background: #fef3c7;
        border-color: #f59e0b;
        color: #92400e;
        cursor: pointer;
        min-height: 32px;
      }
      .${PREFIX}chip_ok {
        background: #d1fae5;
        border-color: #10b981;
        color: #065f46;
      }
      .${PREFIX}tone_list {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
      }
      .${PREFIX}tone_item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-bottom: 1px solid #e2e8f0;
        font-size: 13px;
      }
      .${PREFIX}tone_item:last-child {
        border-bottom: none;
      }
      .${PREFIX}tone_item_left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1;
      }
      .${PREFIX}tone_item_left input[type="checkbox"] {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
      }
      .${PREFIX}tone_old {
        text-decoration: line-through;
        color: #b91c1c;
        font-weight: 600;
      }
      .${PREFIX}tone_new {
        color: #047857;
        font-weight: 700;
      }
      .${PREFIX}badge {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: #e2e8f0;
        color: #334155;
        white-space: nowrap;
      }
      .${PREFIX}pair_list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .${PREFIX}pair_card {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 10px;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .${PREFIX}pair_grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      @media (max-width: 720px) {
        .${PREFIX}pair_grid {
          grid-template-columns: 1fr;
        }
      }
      .${PREFIX}pair_head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        color: #475569;
      }
      .${PREFIX}note {
        font-size: 12px;
        color: #64748b;
        margin: 0;
      }
      .${PREFIX}toast {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(16px);
        background: #0f172a;
        color: #f8fafc;
        padding: 10px 16px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        z-index: 100000;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
        max-width: calc(100vw - 32px);
        text-align: center;
      }
      .${PREFIX}toast.${PREFIX}toast_err {
        background: #991b1b;
      }
      .${PREFIX}toast.${PREFIX}toast_show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      @media (pointer: coarse) {
        .${PREFIX}input,
        .${PREFIX}textarea {
          font-size: 16px;
        }
        .${PREFIX}select {
          font-size: 14px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildModal() {
    if (document.getElementById(OVERLAY_ID)) return;
    injectStyles();

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = `${PREFIX}overlay`;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'AI Writing, Summarizer & Bilingual Workbench');

    overlay.innerHTML = `
      <div id="${MODAL_ID}" class="${PREFIX}modal">
        <div class="${PREFIX}header">
          <div class="${PREFIX}title_wrap">
            <h2 class="${PREFIX}title">Offline Summarizer, Tone Refiner &amp; Bilingual Workbench</h2>
            <p class="${PREFIX}subtitle">100% local JS processing &bull; TreeWalker-safe editing for #s3WordEditor</p>
          </div>
          <button type="button" id="${PREFIX}close_btn" class="${PREFIX}close_btn" aria-label="Close modal">&times;</button>
        </div>

        <div class="${PREFIX}tabs" role="tablist">
          <button type="button" class="${PREFIX}tab ${PREFIX}active" data-tab="summarize" role="tab">1. Summarize &amp; Brief</button>
          <button type="button" class="${PREFIX}tab" data-tab="tone" role="tab">2. Tone Refiner (${TONE_RULES.length} rules)</button>
          <button type="button" class="${PREFIX}tab" data-tab="bilingual" role="tab">3. Bilingual Workbench</button>
        </div>

        <div class="${PREFIX}body">
          <!-- TAB 1: SUMMARIZE -->
          <section id="${PREFIX}panel_summarize" class="${PREFIX}panel ${PREFIX}active">
            <div>
              <label class="${PREFIX}label" for="${PREFIX}sum_input">Source Text (auto-loaded from #s3WordEditor or paste below)</label>
              <textarea id="${PREFIX}sum_input" class="${PREFIX}textarea" placeholder="Paste text here or click Load from Editor..."></textarea>
            </div>
            <div class="${PREFIX}row">
              <button type="button" id="${PREFIX}sum_load_btn" class="${PREFIX}btn">Load from #s3WordEditor</button>
              <select id="${PREFIX}sum_max_select" class="${PREFIX}select" aria-label="Summary sentence count">
                <option value="3">3 sentences</option>
                <option value="4">4 sentences</option>
                <option value="5" selected>5 sentences</option>
                <option value="6">6 sentences</option>
                <option value="7">7 sentences</option>
              </select>
              <button type="button" id="${PREFIX}sum_run_btn" class="${PREFIX}btn ${PREFIX}btn_primary">Generate Summary</button>
              <button type="button" id="${PREFIX}sum_insert_btn" class="${PREFIX}btn ${PREFIX}btn_success">Insert Summary Callout</button>
              <button type="button" id="${PREFIX}sum_copy_btn" class="${PREFIX}btn">Copy Markdown Brief</button>
            </div>
            <div id="${PREFIX}sum_output"></div>
          </section>

          <!-- TAB 2: TONE REFINER -->
          <section id="${PREFIX}panel_tone" class="${PREFIX}panel">
            <p class="${PREFIX}note">Scans for ${TONE_RULES.length} curated academic &amp; business wordiness, weak-verb, redundancy, formalism, and filler phrases. <strong>Safe In-Place Refine</strong> uses <code>document.createTreeWalker(SHOW_TEXT)</code> so headings, tables, links, and formatting in <code>#s3WordEditor</code> are never destroyed.</p>
            <div>
              <label class="${PREFIX}label" for="${PREFIX}tone_input">Preview Text (auto-loaded from #s3WordEditor or paste text)</label>
              <textarea id="${PREFIX}tone_input" class="${PREFIX}textarea" placeholder="Paste text here to inspect wordy/weak phrases..."></textarea>
            </div>
            <div class="${PREFIX}row">
              <button type="button" id="${PREFIX}tone_load_btn" class="${PREFIX}btn">Load from #s3WordEditor</button>
              <button type="button" id="${PREFIX}tone_scan_btn" class="${PREFIX}btn ${PREFIX}btn_primary">Analyze Tone</button>
              <button type="button" id="${PREFIX}tone_refine_btn" class="${PREFIX}btn ${PREFIX}btn_success">Safe In-Place Refine (#s3WordEditor)</button>
              <button type="button" id="${PREFIX}tone_copy_btn" class="${PREFIX}btn">Copy Refined Preview</button>
            </div>
            <div id="${PREFIX}tone_output"></div>
          </section>

          <!-- TAB 3: BILINGUAL WORKBENCH -->
          <section id="${PREFIX}panel_bilingual" class="${PREFIX}panel">
            <div class="${PREFIX}pair_grid">
              <div>
                <label class="${PREFIX}label" for="${PREFIX}bi_src_lang">Source Language Label</label>
                <input id="${PREFIX}bi_src_lang" class="${PREFIX}input" type="text" value="English" />
              </div>
              <div>
                <label class="${PREFIX}label" for="${PREFIX}bi_tgt_lang">Target Language Label</label>
                <input id="${PREFIX}bi_tgt_lang" class="${PREFIX}input" type="text" value="Target Language" />
              </div>
            </div>
            <div>
              <label class="${PREFIX}label" for="${PREFIX}bi_glossary">Custom Glossary (one per line: <code>Source Term = Target Term</code>)</label>
              <textarea id="${PREFIX}bi_glossary" class="${PREFIX}textarea" style="min-height:80px;"></textarea>
            </div>
            <div class="${PREFIX}row">
              <button type="button" id="${PREFIX}bi_load_btn" class="${PREFIX}btn ${PREFIX}btn_primary">Split #s3WordEditor into Pairs</button>
              <button type="button" id="${PREFIX}bi_add_btn" class="${PREFIX}btn">+ Add Blank Pair</button>
              <button type="button" id="${PREFIX}bi_export_md_btn" class="${PREFIX}btn">Copy Markdown Table</button>
              <button type="button" id="${PREFIX}bi_export_html_btn" class="${PREFIX}btn">Copy HTML Table</button>
              <button type="button" id="${PREFIX}bi_insert_html_btn" class="${PREFIX}btn ${PREFIX}btn_success">Insert Table into Editor</button>
            </div>
            <div id="${PREFIX}bi_pairs" class="${PREFIX}pair_list"></div>
          </section>
        </div>
      </div>
    `;

    const toast = document.createElement('div');
    toast.id = TOAST_ID;
    toast.className = `${PREFIX}toast`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    document.body.appendChild(overlay);
    document.body.appendChild(toast);

    bindEvents(overlay);
  }

  function renderSummaryOutput(res) {
    const out = document.getElementById(`${PREFIX}sum_output`);
    if (!out) return;
    if (!res || !res.summary) {
      out.innerHTML = `<p class="${PREFIX}note">Enter or load text and click <strong>Generate Summary</strong>.</p>`;
      return;
    }

    const termsHtml = res.keyTerms.length
      ? res.keyTerms
          .map((k) => `<span class="${PREFIX}chip">${escapeHtml(k.term)} <span style="color:#64748b;font-weight:500;">${k.count}&times;</span></span>`)
          .join('')
      : `<span class="${PREFIX}note">No key terms extracted.</span>`;

    out.innerHTML = `
      <div class="${PREFIX}stats_grid">
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.stats.words}</div><div class="${PREFIX}stat_lbl">Words</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.stats.sentences}</div><div class="${PREFIX}stat_lbl">Sentences</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.stats.paragraphs}</div><div class="${PREFIX}stat_lbl">Paragraphs</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${escapeHtml(res.stats.readingTimeLabel)}</div><div class="${PREFIX}stat_lbl">Reading Time</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.stats.fleschKincaidGrade}</div><div class="${PREFIX}stat_lbl">FK Grade</div></div>
      </div>
      <div>
        <span class="${PREFIX}label">Executive Summary (${res.summarySentences.length} sentence${res.summarySentences.length === 1 ? '' : 's'})</span>
        <div class="${PREFIX}summary_box">${escapeHtml(res.summary)}</div>
      </div>
      <div>
        <span class="${PREFIX}label">Top ${res.keyTerms.length} Key Terms (TF-IDF)</span>
        <div class="${PREFIX}chips">${termsHtml}</div>
      </div>
    `;
  }

  function renderToneOutput(res) {
    const out = document.getElementById(`${PREFIX}tone_output`);
    if (!out) return;
    if (!res) {
      out.innerHTML = `<p class="${PREFIX}note">Click <strong>Analyze Tone</strong> to scan for wordy or weak phrases.</p>`;
      return;
    }

    const headerHtml = `
      <div class="${PREFIX}stats_grid">
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.concisenessScore}/100</div><div class="${PREFIX}stat_lbl">Conciseness</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.totalMatches}</div><div class="${PREFIX}stat_lbl">Total Hits</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.uniquePhrases}</div><div class="${PREFIX}stat_lbl">Unique Rules</div></div>
        <div class="${PREFIX}stat_card"><div class="${PREFIX}stat_val">${res.wordCount}</div><div class="${PREFIX}stat_lbl">Words</div></div>
      </div>
    `;

    if (res.findings.length === 0) {
      out.innerHTML = `${headerHtml}<div class="${PREFIX}summary_box" style="background:#ecfdf5;border-color:#a7f3d0;border-left-color:#059669;color:#065f46;">Clean prose — no wordy or weak phrases matched against the ${TONE_RULES.length}-rule dictionary.</div>`;
      return;
    }

    const itemsHtml = res.findings
      .map((f) => {
        const checked = f.enabled ? 'checked' : '';
        const replLabel = f.replacement ? escapeHtml(f.replacement) : '<em>(remove)</em>';
        return `
          <div class="${PREFIX}tone_item">
            <label class="${PREFIX}tone_item_left">
              <input type="checkbox" class="${PREFIX}rule_toggle" data-phrase="${escapeHtml(f.phrase)}" ${checked} />
              <span>
                <span class="${PREFIX}tone_old">${escapeHtml(f.phrase)}</span>
                &rarr;
                <span class="${PREFIX}tone_new">${replLabel}</span>
              </span>
            </label>
            <div class="${PREFIX}row" style="gap:6px;flex-wrap:nowrap;">
              <span class="${PREFIX}badge">${escapeHtml(f.category)}</span>
              <span class="${PREFIX}badge" style="background:#dbeafe;color:#1e40af;">${f.count}&times;</span>
            </div>
          </div>
        `;
      })
      .join('');

    out.innerHTML = `${headerHtml}<div class="${PREFIX}tone_list">${itemsHtml}</div>`;

    out.querySelectorAll(`.${PREFIX}rule_toggle`).forEach((cb) => {
      cb.addEventListener('change', (ev) => {
        const phrase = ev.currentTarget.getAttribute('data-phrase');
        if (ev.currentTarget.checked) state.disabledRules.delete(phrase);
        else state.disabledRules.add(phrase);
      });
    });
  }

  function renderBilingualPairs() {
    const container = document.getElementById(`${PREFIX}bi_pairs`);
    if (!container) return;
    const glossary = parseGlossary(state.glossaryText);

    if (state.pairs.length === 0) {
      container.innerHTML = `<p class="${PREFIX}note">No paragraphs yet. Click <strong>Split #s3WordEditor into Pairs</strong> or <strong>+ Add Blank Pair</strong>.</p>`;
      return;
    }

    container.innerHTML = state.pairs
      .map((pair, idx) => {
        const check = checkGlossaryPair(pair.source, pair.target, glossary);
        const missingHtml = check.missing
          .map(
            (m) =>
              `<button type="button" class="${PREFIX}chip ${PREFIX}chip_warn" data-pair-idx="${idx}" data-insert="${escapeHtml(m.target)}" title="Click to append target term">Missing: ${escapeHtml(m.source)} &rarr; ${escapeHtml(m.target)}</button>`
          )
          .join('');
        const matchedHtml = check.matched
          .map(
            (m) =>
              `<span class="${PREFIX}chip ${PREFIX}chip_ok">&#10003; ${escapeHtml(m.source)} &rarr; ${escapeHtml(m.target)}</span>`
          )
          .join('');
        const glossaryRow = missingHtml || matchedHtml
          ? `<div class="${PREFIX}chips">${missingHtml}${matchedHtml}</div>`
          : '';

        return `
          <div class="${PREFIX}pair_card" data-pair="${idx}">
            <div class="${PREFIX}pair_head">
              <span>Paragraph Pair #${idx + 1}</span>
              <button type="button" class="${PREFIX}btn" data-remove-idx="${idx}" style="min-height:32px;padding:0 10px;font-size:12px;">Remove</button>
            </div>
            <div class="${PREFIX}pair_grid">
              <div>
                <label class="${PREFIX}label">${escapeHtml(state.sourceLang)}</label>
                <textarea class="${PREFIX}textarea ${PREFIX}bi_src_ta" data-idx="${idx}" style="min-height:86px;">${escapeHtml(pair.source)}</textarea>
              </div>
              <div>
                <label class="${PREFIX}label">${escapeHtml(state.targetLang)}</label>
                <textarea class="${PREFIX}textarea ${PREFIX}bi_tgt_ta" data-idx="${idx}" style="min-height:86px;" placeholder="Enter translation...">${escapeHtml(pair.target)}</textarea>
              </div>
            </div>
            ${glossaryRow}
          </div>
        `;
      })
      .join('');

    container.querySelectorAll(`.${PREFIX}bi_src_ta`).forEach((ta) => {
      ta.addEventListener('input', (ev) => {
        const i = Number(ev.currentTarget.getAttribute('data-idx'));
        if (state.pairs[i]) {
          state.pairs[i].source = ev.currentTarget.value;
          updatePairGlossaryRow(i);
        }
      });
    });

    container.querySelectorAll(`.${PREFIX}bi_tgt_ta`).forEach((ta) => {
      ta.addEventListener('input', (ev) => {
        const i = Number(ev.currentTarget.getAttribute('data-idx'));
        if (state.pairs[i]) {
          state.pairs[i].target = ev.currentTarget.value;
          updatePairGlossaryRow(i);
        }
      });
    });

    container.querySelectorAll('[data-insert]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        const i = Number(ev.currentTarget.getAttribute('data-pair-idx'));
        const term = ev.currentTarget.getAttribute('data-insert');
        if (!state.pairs[i]) return;
        const sep = state.pairs[i].target.trim().length > 0 ? ' ' : '';
        state.pairs[i].target += `${sep}${term}`;
        renderBilingualPairs();
      });
    });

    container.querySelectorAll('[data-remove-idx]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        const i = Number(ev.currentTarget.getAttribute('data-remove-idx'));
        state.pairs.splice(i, 1);
        renderBilingualPairs();
      });
    });
  }

  function updatePairGlossaryRow(idx) {
    const card = document.querySelector(`[data-pair="${idx}"]`);
    if (!card || !state.pairs[idx]) return;
    const glossary = parseGlossary(state.glossaryText);
    const check = checkGlossaryPair(state.pairs[idx].source, state.pairs[idx].target, glossary);
    let row = card.querySelector(`.${PREFIX}chips`);
    const missingHtml = check.missing
      .map(
        (m) =>
          `<button type="button" class="${PREFIX}chip ${PREFIX}chip_warn" data-pair-idx="${idx}" data-insert="${escapeHtml(m.target)}" title="Click to append target term">Missing: ${escapeHtml(m.source)} &rarr; ${escapeHtml(m.target)}</button>`
      )
      .join('');
    const matchedHtml = check.matched
      .map(
        (m) =>
          `<span class="${PREFIX}chip ${PREFIX}chip_ok">&#10003; ${escapeHtml(m.source)} &rarr; ${escapeHtml(m.target)}</span>`
      )
      .join('');
    if (!missingHtml && !matchedHtml) {
      if (row) row.remove();
      return;
    }
    if (!row) {
      row = document.createElement('div');
      row.className = `${PREFIX}chips`;
      card.appendChild(row);
    }
    row.innerHTML = `${missingHtml}${matchedHtml}`;
    row.querySelectorAll('[data-insert]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        const i = Number(ev.currentTarget.getAttribute('data-pair-idx'));
        const term = ev.currentTarget.getAttribute('data-insert');
        if (!state.pairs[i]) return;
        const sep = state.pairs[i].target.trim().length > 0 ? ' ' : '';
        state.pairs[i].target += `${sep}${term}`;
        renderBilingualPairs();
      });
    });
  }

  function buildBilingualMarkdownTable() {
    const srcH = state.sourceLang || 'Source';
    const tgtH = state.targetLang || 'Target';
    const cleanCell = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const lines = [
      `| ${cleanCell(srcH)} | ${cleanCell(tgtH)} |`,
      '| --- | --- |'
    ];
    state.pairs.forEach((p) => {
      lines.push(`| ${cleanCell(p.source)} | ${cleanCell(p.target)} |`);
    });
    return lines.join('\n');
  }

  function buildBilingualHtmlTable() {
    const srcH = escapeHtml(state.sourceLang || 'Source');
    const tgtH = escapeHtml(state.targetLang || 'Target');
    const rows = state.pairs
      .map(
        (p) =>
          `<tr><td style="border:1px solid #cbd5e1;padding:8px;vertical-align:top;">${escapeHtml(p.source)}</td><td style="border:1px solid #cbd5e1;padding:8px;vertical-align:top;">${escapeHtml(p.target)}</td></tr>`
      )
      .join('\n');
    return `<table style="width:100%;border-collapse:collapse;margin:12px 0;">\n<thead><tr><th style="border:1px solid #cbd5e1;background:#f1f5f9;padding:8px;text-align:left;width:50%;">${srcH}</th><th style="border:1px solid #cbd5e1;background:#f1f5f9;padding:8px;text-align:left;width:50%;">${tgtH}</th></tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table>`;
  }

  function switchTab(tabName) {
    const valid = ['summarize', 'tone', 'bilingual'];
    const target = valid.includes(tabName) ? tabName : 'summarize';
    state.activeTab = target;

    const overlay = document.getElementById(OVERLAY_ID);
    if (!overlay) return;

    overlay.querySelectorAll(`.${PREFIX}tab`).forEach((btn) => {
      const active = btn.getAttribute('data-tab') === target;
      btn.classList.toggle(`${PREFIX}active`, active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    valid.forEach((name) => {
      const panel = document.getElementById(`${PREFIX}panel_${name}`);
      if (panel) panel.classList.toggle(`${PREFIX}active`, name === target);
    });
  }

  function bindEvents(overlay) {
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) close();
    });

    document.getElementById(`${PREFIX}close_btn`).addEventListener('click', close);

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && overlay.classList.contains(`${PREFIX}open`)) {
        close();
      }
    });

    overlay.querySelectorAll(`.${PREFIX}tab`).forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    // Tab 1: Summarizer
    const sumInput = document.getElementById(`${PREFIX}sum_input`);
    const sumMaxSelect = document.getElementById(`${PREFIX}sum_max_select`);

    document.getElementById(`${PREFIX}sum_load_btn`).addEventListener('click', () => {
      const txt = getEditorText();
      if (!txt) {
        showToast('No text found in #s3WordEditor.', true);
        return;
      }
      sumInput.value = txt;
      showToast('Loaded text from #s3WordEditor.');
    });

    document.getElementById(`${PREFIX}sum_run_btn`).addEventListener('click', () => {
      const txt = sumInput.value.trim() || getEditorText();
      if (!txt) {
        showToast('Provide or load text to summarize.', true);
        return;
      }
      if (!sumInput.value.trim()) sumInput.value = txt;
      state.lastSummary = summarizeText(txt, Number(sumMaxSelect.value));
      renderSummaryOutput(state.lastSummary);
    });

    document.getElementById(`${PREFIX}sum_insert_btn`).addEventListener('click', () => {
      if (!state.lastSummary) {
        const txt = sumInput.value.trim() || getEditorText();
        if (txt) {
          state.lastSummary = summarizeText(txt, Number(sumMaxSelect.value));
          renderSummaryOutput(state.lastSummary);
        }
      }
      insertSummaryCallout(state.lastSummary);
    });

    document.getElementById(`${PREFIX}sum_copy_btn`).addEventListener('click', () => {
      if (!state.lastSummary || !state.lastSummary.markdownBrief) {
        showToast('Generate a summary first.', true);
        return;
      }
      copyToClipboard(state.lastSummary.markdownBrief).then(() => {
        showToast('Markdown Brief copied to clipboard.');
      });
    });

    // Tab 2: Tone Refiner
    const toneInput = document.getElementById(`${PREFIX}tone_input`);

    document.getElementById(`${PREFIX}tone_load_btn`).addEventListener('click', () => {
      const txt = getEditorText();
      if (!txt) {
        showToast('No text found in #s3WordEditor.', true);
        return;
      }
      toneInput.value = txt;
      state.lastTone = analyzeTone(txt);
      renderToneOutput(state.lastTone);
      showToast('Loaded and analyzed #s3WordEditor.');
    });

    document.getElementById(`${PREFIX}tone_scan_btn`).addEventListener('click', () => {
      const txt = toneInput.value.trim() || getEditorText();
      if (!txt) {
        showToast('Provide or load text to analyze.', true);
        return;
      }
      if (!toneInput.value.trim()) toneInput.value = txt;
      state.lastTone = analyzeTone(txt);
      renderToneOutput(state.lastTone);
    });

    document.getElementById(`${PREFIX}tone_refine_btn`).addEventListener('click', () => {
      const res = refineWordEditorSafe();
      if (!res.ok) {
        showToast(res.reason, true);
        return;
      }
      const updated = getEditorText();
      if (updated) {
        toneInput.value = updated;
        state.lastTone = analyzeTone(updated);
        renderToneOutput(state.lastTone);
      }
      showToast(`Safe TreeWalker refine complete: ${res.replacements} replacement${res.replacements === 1 ? '' : 's'} across ${res.nodesUpdated} text node${res.nodesUpdated === 1 ? '' : 's'}.`);
    });

    document.getElementById(`${PREFIX}tone_copy_btn`).addEventListener('click', () => {
      const txt = toneInput.value;
      if (!txt.trim()) {
        showToast('Nothing to refine or copy.', true);
        return;
      }
      const res = applyToneReplacementsToString(txt, state.disabledRules);
      copyToClipboard(res.text).then(() => {
        showToast(`Copied refined preview (${res.replacements} edit${res.replacements === 1 ? '' : 's'}).`);
      });
    });

    // Tab 3: Bilingual Workbench
    const srcLangInput = document.getElementById(`${PREFIX}bi_src_lang`);
    const tgtLangInput = document.getElementById(`${PREFIX}bi_tgt_lang`);
    const glossaryInput = document.getElementById(`${PREFIX}bi_glossary`);
    glossaryInput.value = state.glossaryText;

    srcLangInput.addEventListener('input', () => {
      state.sourceLang = srcLangInput.value.trim() || 'Source';
      renderBilingualPairs();
    });

    tgtLangInput.addEventListener('input', () => {
      state.targetLang = tgtLangInput.value.trim() || 'Target';
      renderBilingualPairs();
    });

    glossaryInput.addEventListener('input', () => {
      state.glossaryText = glossaryInput.value;
      renderBilingualPairs();
    });

    document.getElementById(`${PREFIX}bi_load_btn`).addEventListener('click', () => {
      const txt = getEditorText();
      if (!txt) {
        showToast('No text found in #s3WordEditor to split.', true);
        return;
      }
      const paras = splitParagraphs(txt);
      state.pairs = paras.map((p) => ({ source: p, target: '' }));
      renderBilingualPairs();
      showToast(`Split into ${state.pairs.length} paragraph pair${state.pairs.length === 1 ? '' : 's'}.`);
    });

    document.getElementById(`${PREFIX}bi_add_btn`).addEventListener('click', () => {
      state.pairs.push({ source: '', target: '' });
      renderBilingualPairs();
    });

    document.getElementById(`${PREFIX}bi_export_md_btn`).addEventListener('click', () => {
      if (state.pairs.length === 0) {
        showToast('Add or load paragraph pairs first.', true);
        return;
      }
      copyToClipboard(buildBilingualMarkdownTable()).then(() => {
        showToast('Bilingual Markdown table copied.');
      });
    });

    document.getElementById(`${PREFIX}bi_export_html_btn`).addEventListener('click', () => {
      if (state.pairs.length === 0) {
        showToast('Add or load paragraph pairs first.', true);
        return;
      }
      copyToClipboard(buildBilingualHtmlTable()).then(() => {
        showToast('Bilingual HTML table copied.');
      });
    });

    document.getElementById(`${PREFIX}bi_insert_html_btn`).addEventListener('click', () => {
      const editor = getWordEditor();
      if (!editor) {
        showToast('No #s3WordEditor found — use Copy HTML Table instead.', true);
        return;
      }
      if (state.pairs.length === 0) {
        showToast('Add or load paragraph pairs first.', true);
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.className = `${PREFIX}bilingual_export`;
      wrapper.innerHTML = buildBilingualHtmlTable();
      editor.appendChild(wrapper);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      showToast('Bilingual table appended to #s3WordEditor.');
    });
  }

  function open(tab) {
    buildModal();
    const overlay = document.getElementById(OVERLAY_ID);
    overlay.classList.add(`${PREFIX}open`);
    switchTab(tab || state.activeTab);

    const editorText = getEditorText();
    const sumInput = document.getElementById(`${PREFIX}sum_input`);
    const toneInput = document.getElementById(`${PREFIX}tone_input`);

    if (editorText && sumInput && !sumInput.value.trim()) {
      sumInput.value = editorText;
      state.lastSummary = summarizeText(editorText, Number(document.getElementById(`${PREFIX}sum_max_select`).value));
      renderSummaryOutput(state.lastSummary);
    } else if (!state.lastSummary) {
      renderSummaryOutput(null);
    }

    if (editorText && toneInput && !toneInput.value.trim()) {
      toneInput.value = editorText;
      state.lastTone = analyzeTone(editorText);
      renderToneOutput(state.lastTone);
    } else if (!state.lastTone) {
      renderToneOutput(null);
    }

    if (state.pairs.length === 0 && editorText) {
      state.pairs = splitParagraphs(editorText).map((p) => ({ source: p, target: '' }));
    }
    renderBilingualPairs();
  }

  function close() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (overlay) overlay.classList.remove(`${PREFIX}open`);
  }

  const api = {
    __initialized: true,
    open,
    close,
    summarizeText,
    analyzeTone,
    refineWordEditorSafe
  };

  window.__sdsR3AiTools = api;

  if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
    window.SDSCmd.register({
      id: 'r3-open-ai-tools',
      label: 'Open AI Summarizer, Tone Refiner & Bilingual Workbench',
      category: 'AI & Writing',
      module: 'collab',
      keywords: 'summarize summary tfidf readability tone refine wordiness translate bilingual glossary',
      run: () => open('summarize')
    });
  }
})();
;

/* === Wave 3 Final-Mile Parity Upgrade (v9.0-r6): r3_07_collab_approval_audit_signature.js === */
;
/* === SDS PDF Studio v9.0-r6 — r3_07_collab_approval_audit_signature.js ===
 * Wave 3 Feature Pack #7:
 *  1) SHA-256 Document Integrity Certificate & Verifier (WebCrypto)
 *  2) Structured Reviewer Sign-Off & Approval Tracker (MD + safe CSV)
 *  3) Named Snapshot Timeline & Line-by-Line LCS Diff (2-tap restore)
 */
(function () {
  'use strict';

  if (window.__sdsR3CollabAudit && window.__sdsR3CollabAudit.__initialized) return;

  const VERSION = '9.0-r6';
  const MODAL_ID = 'r3CAud_modal';
  const STYLE_ID = 'r3CAud_style';
  const REVIEWERS_META_KEY = 'r3CAud:reviewers';
  const SNAPSHOTS_META_KEY = 'r3CAud:snapshots';
  const MAX_SNAPSHOTS = 20;
  const MAX_LCS_CELLS = 400000;
  const BLOB_REVOKE_MS = 45000;
  const STATUS_OPTIONS = ['Pending', 'Approved', 'Changes Requested'];

  const state = {
    built: false,
    isOpen: false,
    activeTab: 'integrity',
    loaded: false,
    lastCert: null,
    droppedFile: null,
    droppedBytes: null,
    verifyFile: null,
    verifyBytes: null,
    verifyResult: null,
    reviewers: [],
    snapshots: [],
    selectedLeftId: '',
    selectedRightId: '',
    lastDiff: null,
    pendingConfirmKey: null,
    pendingConfirmTimer: null,
    statusMessage: '',
    statusTone: 'info'
  };

  /* -------------------- General Helpers -------------------- */

  function escHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeId(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatBytes(n) {
    const num = Number(n) || 0;
    if (num < 1024) return num + ' B';
    if (num < 1024 * 1024) return (num / 1024).toFixed(1) + ' KB';
    return (num / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function csvSafeCell(value) {
    let s = String(value == null ? '' : value);
    if (/^[=+\-@\t\r]/.test(s) || /^\s+[=+\-@]/.test(s)) {
      s = "'" + s;
    }
    if (/[",\r\n]/.test(s)) {
      s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    try {
      a.click();
    } finally {
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 0);
      setTimeout(function () {
        try {
          URL.revokeObjectURL(url);
        } catch (_err) {
          /* ignore */
        }
      }, BLOB_REVOKE_MS);
    }
  }

  function downloadText(text, filename, mimeType) {
    const blob = new Blob([String(text == null ? '' : text)], {
      type: mimeType || 'text/plain;charset=utf-8'
    });
    downloadBlob(blob, filename);
  }

  function toUint8Array(input) {
    if (input == null) return new Uint8Array(0);
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    if (typeof input === 'string') {
      if (typeof TextEncoder !== 'undefined') {
        return new TextEncoder().encode(input);
      }
      const arr = new Uint8Array(input.length);
      for (let i = 0; i < input.length; i++) arr[i] = input.charCodeAt(i) & 0xff;
      return arr;
    }
    if (Array.isArray(input)) return new Uint8Array(input);
    throw new TypeError('Unsupported byte input type for SHA-256 hashing');
  }

  function bytesToHex(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let out = '';
    for (let i = 0; i < arr.length; i++) {
      out += arr[i].toString(16).padStart(2, '0');
    }
    return out;
  }

  function normalizeHexDigest(raw) {
    return String(raw || '').replace(/[\s:\-]/g, '').toLowerCase();
  }

  function safeFilenameSlug(raw) {
    return String(raw || 'document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'document';
  }

  function setStatus(msg, tone) {
    state.statusMessage = String(msg || '');
    state.statusTone = tone || 'info';
    const el = document.getElementById('r3CAud_status');
    if (!el) return;
    el.textContent = state.statusMessage;
    el.className = 'r3CAud_status r3CAud_status_' + state.statusTone;
    el.style.display = state.statusMessage ? 'block' : 'none';
  }

  function clearPendingConfirm() {
    state.pendingConfirmKey = null;
    if (state.pendingConfirmTimer) {
      clearTimeout(state.pendingConfirmTimer);
      state.pendingConfirmTimer = null;
    }
  }

  function requestTwoTapConfirm(key, onConfirmed) {
    if (state.pendingConfirmKey === key) {
      clearPendingConfirm();
      onConfirmed();
      return true;
    }
    clearPendingConfirm();
    state.pendingConfirmKey = key;
    state.pendingConfirmTimer = setTimeout(function () {
      state.pendingConfirmKey = null;
      state.pendingConfirmTimer = null;
      renderActiveTab();
    }, 4500);
    renderActiveTab();
    return false;
  }

  /* -------------------- Storage Adapter (SDSStore 'meta' + localStorage) -------------------- */

  async function metaPut(key, payload) {
    const record = Object.assign({ key: String(key) }, payload || {});
    let stored = false;
    if (window.SDSStore && typeof window.SDSStore.put === 'function') {
      try {
        await window.SDSStore.put('meta', record);
        stored = true;
      } catch (err) {
        console.warn('[r3CAud] SDSStore.put failed, falling back to localStorage:', err);
      }
    }
    if (!stored) {
      try {
        window.localStorage.setItem(String(key), JSON.stringify(record));
        stored = true;
      } catch (err) {
        console.warn('[r3CAud] localStorage.setItem failed:', err);
      }
    }
    return stored;
  }

  async function metaGet(key) {
    if (window.SDSStore && typeof window.SDSStore.get === 'function') {
      try {
        const res = await window.SDSStore.get('meta', String(key));
        if (res != null) return res;
      } catch (err) {
        console.warn('[r3CAud] SDSStore.get failed, trying localStorage:', err);
      }
    }
    try {
      const raw = window.localStorage.getItem(String(key));
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  async function loadPersistedData() {
    if (state.loaded) return;
    const revRec = await metaGet(REVIEWERS_META_KEY);
    if (revRec && Array.isArray(revRec.items)) {
      state.reviewers = revRec.items.slice();
    } else if (Array.isArray(revRec)) {
      state.reviewers = revRec.slice();
    }
    const snapRec = await metaGet(SNAPSHOTS_META_KEY);
    if (snapRec && Array.isArray(snapRec.items)) {
      state.snapshots = snapRec.items.slice(0, MAX_SNAPSHOTS);
    } else if (Array.isArray(snapRec)) {
      state.snapshots = snapRec.slice(0, MAX_SNAPSHOTS);
    }
    if (state.snapshots.length >= 2) {
      state.selectedLeftId = state.snapshots[1].id;
      state.selectedRightId = state.snapshots[0].id;
    } else if (state.snapshots.length === 1) {
      state.selectedLeftId = state.snapshots[0].id;
      state.selectedRightId = state.snapshots[0].id;
    }
    state.loaded = true;
  }

  async function persistReviewers() {
    await metaPut(REVIEWERS_META_KEY, {
      updatedAt: nowIso(),
      items: state.reviewers
    });
  }

  async function persistSnapshots() {
    if (state.snapshots.length > MAX_SNAPSHOTS) {
      state.snapshots = state.snapshots.slice(0, MAX_SNAPSHOTS);
    }
    await metaPut(SNAPSHOTS_META_KEY, {
      updatedAt: nowIso(),
      items: state.snapshots
    });
  }

  /* -------------------- Core Engine: WebCrypto SHA-256 -------------------- */

  async function computeSha256Hex(bytes) {
    const arr = toUint8Array(bytes);
    if (!window.crypto || !window.crypto.subtle || typeof window.crypto.subtle.digest !== 'function') {
      throw new Error('WebCrypto crypto.subtle.digest is unavailable (requires HTTPS or localhost).');
    }
    const buf = arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength);
    const digest = await window.crypto.subtle.digest('SHA-256', buf);
    return bytesToHex(new Uint8Array(digest));
  }

  function getActivePdfInfo() {
    const bridge = window.__studioBridge;
    const pdfBytes = bridge && bridge.state && bridge.state.pdfBytes;
    if (!pdfBytes) return null;
    const arr = toUint8Array(pdfBytes);
    if (!arr.length) return null;
    const name =
      (bridge.state && (bridge.state.fileName || bridge.state.filename || bridge.state.title)) ||
      'active-document.pdf';
    return {
      sourceType: 'active-pdf',
      sourceLabel: 'Active PDF',
      fileName: String(name),
      mimeType: 'application/pdf',
      bytes: arr
    };
  }

  function getWordEditorInfo() {
    const editor = document.getElementById('s3WordEditor');
    if (!editor) return null;
    const html = typeof editor.innerHTML === 'string' ? editor.innerHTML : '';
    const text = typeof editor.innerText === 'string' ? editor.innerText : (editor.textContent || '');
    return {
      sourceType: 'word-editor-html',
      sourceLabel: 'Word Editor HTML (#s3WordEditor)',
      fileName: 'word-editor-document.html',
      mimeType: 'text/html;charset=utf-8',
      html: html,
      text: text,
      bytes: toUint8Array(html)
    };
  }

  async function generateCertificateForSource(sourceKey) {
    let info = null;
    if (sourceKey === 'active-pdf') {
      info = getActivePdfInfo();
      if (!info) throw new Error('No active PDF bytes found in __studioBridge.state.pdfBytes.');
    } else if (sourceKey === 'word-html') {
      info = getWordEditorInfo();
      if (!info) throw new Error('Word editor (#s3WordEditor) was not found in the DOM.');
    } else if (sourceKey === 'dropped-file') {
      if (!state.droppedBytes || !state.droppedFile) {
        throw new Error('Drop or select a local file first.');
      }
      info = {
        sourceType: 'local-file',
        sourceLabel: 'Dropped Local File',
        fileName: state.droppedFile.name || 'local-file',
        mimeType: state.droppedFile.type || 'application/octet-stream',
        bytes: state.droppedBytes
      };
    } else {
      throw new Error('Unknown fingerprint source: ' + sourceKey);
    }

    const sha256 = await computeSha256Hex(info.bytes);
    const cert = {
      schema: 'sds-pdf-studio/integrity-cert/v1',
      studioVersion: VERSION,
      certificateId: makeId('CERT'),
      issuedAt: nowIso(),
      algorithm: 'SHA-256',
      digestHex: sha256,
      sourceType: info.sourceType,
      sourceLabel: info.sourceLabel,
      fileName: info.fileName,
      mimeType: info.mimeType,
      byteLength: info.bytes.byteLength,
      reviewersCount: state.reviewers.length,
      approvedCount: state.reviewers.filter(function (r) { return r.status === 'Approved'; }).length
    };
    state.lastCert = cert;
    return cert;
  }

  function buildPrintableCertHtml(cert) {
    const issued = escHtml(cert.issuedAt);
    const digest = escHtml(cert.digestHex);
    const fileName = escHtml(cert.fileName);
    const sourceLabel = escHtml(cert.sourceLabel);
    const certId = escHtml(cert.certificateId);
    const sizeText = escHtml(formatBytes(cert.byteLength) + ' (' + cert.byteLength + ' bytes)');
    const mime = escHtml(cert.mimeType);
    const revSummary = escHtml(cert.approvedCount + ' approved / ' + cert.reviewersCount + ' reviewers');

    return (
      '<!DOCTYPE html>\n' +
      '<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>Certificate of Integrity - ' + fileName + '</title>\n' +
      '<style>\n' +
      'body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px;}\n' +
      '.cert{max-width:760px;margin:0 auto;background:#ffffff;border:2px solid #0f172a;border-radius:10px;padding:32px;}\n' +
      '.head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #cbd5e1;padding-bottom:16px;margin-bottom:20px;gap:12px;flex-wrap:wrap;}\n' +
      'h1{margin:0;font-size:22px;letter-spacing:-0.01em;}\n' +
      '.sub{color:#475569;font-size:13px;margin-top:4px;}\n' +
      '.badge{background:#0f766e;color:#fff;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;}\n' +
      'table{width:100%;border-collapse:collapse;margin-top:12px;}\n' +
      'th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;vertical-align:top;}\n' +
      'th{width:190px;color:#475569;font-weight:600;}\n' +
      '.hash{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;word-break:break-all;background:#f1f5f9;padding:12px;border-radius:6px;border:1px solid #cbd5e1;margin-top:16px;}\n' +
      '.foot{margin-top:24px;font-size:12px;color:#64748b;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;}\n' +
      '@media print{body{background:#fff;padding:0;}.cert{border-radius:0;}}\n' +
      '</style>\n</head>\n<body>\n' +
      '<div class="cert">\n' +
      '  <div class="head">\n' +
      '    <div><h1>Certificate of Document Integrity</h1><div class="sub">SDS PDF Studio v' + escHtml(cert.studioVersion || VERSION) + ' • Local WebCrypto Verification</div></div>\n' +
      '    <span class="badge">SHA-256 VERIFIED</span>\n' +
      '  </div>\n' +
      '  <table>\n' +
      '    <tr><th>Certificate ID</th><td>' + certId + '</td></tr>\n' +
      '    <tr><th>Issued At (ISO-8601)</th><td>' + issued + '</td></tr>\n' +
      '    <tr><th>Source</th><td>' + sourceLabel + '</td></tr>\n' +
      '    <tr><th>Document Name</th><td>' + fileName + '</td></tr>\n' +
      '    <tr><th>MIME Type</th><td>' + mime + '</td></tr>\n' +
      '    <tr><th>Byte Length</th><td>' + sizeText + '</td></tr>\n' +
      '    <tr><th>Sign-Off Snapshot</th><td>' + revSummary + '</td></tr>\n' +
      '  </table>\n' +
      '  <div class="hash"><strong>SHA-256 Digest (Hex):</strong><br>' + digest + '</div>\n' +
      '  <div class="foot">\n' +
      '    <span>Schema: ' + escHtml(cert.schema) + '</span>\n' +
      '    <span>Generated locally; zero server upload</span>\n' +
      '  </div>\n' +
      '</div>\n</body>\n</html>\n'
    );
  }

  function exportCertificateJson() {
    if (!state.lastCert) {
      setStatus('Generate a SHA-256 certificate first.', 'warn');
      return;
    }
    const name = 'integrity-cert-' + safeFilenameSlug(state.lastCert.fileName) + '.json';
    downloadText(JSON.stringify(state.lastCert, null, 2), name, 'application/json;charset=utf-8');
    setStatus('Downloaded JSON certificate: ' + name, 'ok');
  }

  function exportCertificateHtml() {
    if (!state.lastCert) {
      setStatus('Generate a SHA-256 certificate first.', 'warn');
      return;
    }
    const name = 'integrity-cert-' + safeFilenameSlug(state.lastCert.fileName) + '.html';
    downloadText(buildPrintableCertHtml(state.lastCert), name, 'text/html;charset=utf-8');
    setStatus('Downloaded printable HTML certificate: ' + name, 'ok');
  }

  /* -------------------- Core Engine: Sign-Off Matrix Export -------------------- */

  function buildSignOffCsv() {
    const header = ['Name', 'Role', 'Status', 'Note', 'Timestamp (ISO)'];
    const lines = [header.map(csvSafeCell).join(',')];
    for (let i = 0; i < state.reviewers.length; i++) {
      const r = state.reviewers[i];
      lines.push([
        csvSafeCell(r.name),
        csvSafeCell(r.role),
        csvSafeCell(r.status),
        csvSafeCell(r.note),
        csvSafeCell(r.updatedAt)
      ].join(','));
    }
    return lines.join('\r\n');
  }

  function buildSignOffMarkdown() {
    const escapeMd = function (val) {
      return String(val == null ? '' : val).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    };
    const lines = [
      '# Reviewer Sign-Off Matrix',
      '',
      '- Generated: ' + nowIso(),
      '- Total Reviewers: ' + state.reviewers.length,
      '- Approved: ' + state.reviewers.filter(function (r) { return r.status === 'Approved'; }).length,
      '- Pending: ' + state.reviewers.filter(function (r) { return r.status === 'Pending'; }).length,
      '- Changes Requested: ' + state.reviewers.filter(function (r) { return r.status === 'Changes Requested'; }).length,
      ''
    ];
    if (state.lastCert) {
      lines.push('- Linked SHA-256: `' + state.lastCert.digestHex + '` (' + state.lastCert.fileName + ')');
      lines.push('');
    }
    lines.push('| Name | Role | Status | Note | Timestamp (ISO) |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (let i = 0; i < state.reviewers.length; i++) {
      const r = state.reviewers[i];
      lines.push(
        '| ' +
        escapeMd(r.name) + ' | ' +
        escapeMd(r.role) + ' | ' +
        escapeMd(r.status) + ' | ' +
        escapeMd(r.note) + ' | ' +
        escapeMd(r.updatedAt) + ' |'
      );
    }
    if (!state.reviewers.length) {
      lines.push('| _No reviewers added_ | - | - | - | - |');
    }
    lines.push('');
    return lines.join('\n');
  }

  /* -------------------- Core Engine: Snapshot Timeline & LCS Diff -------------------- */

  function splitLines(text) {
    const normalized = String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (normalized === '') return [];
    return normalized.split('\n');
  }

  function diffLines(a, b) {
    const linesA = splitLines(a);
    const linesB = splitLines(b);
    let prefix = 0;
    const minLen = Math.min(linesA.length, linesB.length);
    while (prefix < minLen && linesA[prefix] === linesB[prefix]) prefix++;

    let suffix = 0;
    while (
      suffix < minLen - prefix &&
      linesA[linesA.length - 1 - suffix] === linesB[linesB.length - 1 - suffix]
    ) {
      suffix++;
    }

    const midA = linesA.slice(prefix, linesA.length - suffix);
    const midB = linesB.slice(prefix, linesB.length - suffix);
    const result = [];

    for (let i = 0; i < prefix; i++) {
      result.push({ type: 'context', text: linesA[i], lineA: i + 1, lineB: i + 1 });
    }

    const m = midA.length;
    const n = midB.length;
    if (m === 0 && n > 0) {
      for (let j = 0; j < n; j++) {
        result.push({ type: 'add', text: midB[j], lineA: null, lineB: prefix + j + 1 });
      }
    } else if (n === 0 && m > 0) {
      for (let i = 0; i < m; i++) {
        result.push({ type: 'del', text: midA[i], lineA: prefix + i + 1, lineB: null });
      }
    } else if (m > 0 && n > 0) {
      if (m * n <= MAX_LCS_CELLS) {
        const dp = new Array(m + 1);
        for (let i = 0; i <= m; i++) {
          dp[i] = new Int32Array(n + 1);
        }
        for (let i = m - 1; i >= 0; i--) {
          for (let j = n - 1; j >= 0; j--) {
            if (midA[i] === midB[j]) {
              dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
              const down = dp[i + 1][j];
              const right = dp[i][j + 1];
              dp[i][j] = down >= right ? down : right;
            }
          }
        }
        let i = 0;
        let j = 0;
        while (i < m && j < n) {
          if (midA[i] === midB[j]) {
            result.push({ type: 'context', text: midA[i], lineA: prefix + i + 1, lineB: prefix + j + 1 });
            i++;
            j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            result.push({ type: 'del', text: midA[i], lineA: prefix + i + 1, lineB: null });
            i++;
          } else {
            result.push({ type: 'add', text: midB[j], lineA: null, lineB: prefix + j + 1 });
            j++;
          }
        }
        while (i < m) {
          result.push({ type: 'del', text: midA[i], lineA: prefix + i + 1, lineB: null });
          i++;
        }
        while (j < n) {
          result.push({ type: 'add', text: midB[j], lineA: null, lineB: prefix + j + 1 });
          j++;
        }
      } else {
        /* Fallback for huge docs to stay responsive */
        for (let i = 0; i < m; i++) {
          result.push({ type: 'del', text: midA[i], lineA: prefix + i + 1, lineB: null });
        }
        for (let j = 0; j < n; j++) {
          result.push({ type: 'add', text: midB[j], lineA: null, lineB: prefix + j + 1 });
        }
      }
    }

    for (let k = 0; k < suffix; k++) {
      const idxA = linesA.length - suffix + k;
      const idxB = linesB.length - suffix + k;
      result.push({ type: 'context', text: linesA[idxA], lineA: idxA + 1, lineB: idxB + 1 });
    }

    let added = 0;
    let removed = 0;
    let unchanged = 0;
    for (let i = 0; i < result.length; i++) {
      if (result[i].type === 'add') added++;
      else if (result[i].type === 'del') removed++;
      else unchanged++;
    }

    return {
      lines: result,
      stats: { added: added, removed: removed, unchanged: unchanged }
    };
  }

  async function saveSnapshot(label, overrideContent) {
    await loadPersistedData();
    const editor = document.getElementById('s3WordEditor');
    let content = '';
    let htmlContent = '';
    if (typeof overrideContent === 'string') {
      content = overrideContent;
      htmlContent = overrideContent;
    } else if (editor) {
      htmlContent = typeof editor.innerHTML === 'string' ? editor.innerHTML : '';
      content = typeof editor.innerText === 'string' ? editor.innerText : (editor.textContent || '');
    } else {
      throw new Error('Word editor (#s3WordEditor) not found.');
    }

    const bytes = toUint8Array(content);
    let sha256Short = '';
    try {
      const hex = await computeSha256Hex(bytes);
      sha256Short = hex.slice(0, 12);
    } catch (_err) {
      sha256Short = '';
    }

    const snap = {
      id: makeId('SNAP'),
      label: String(label || '').trim() || ('Snapshot ' + (state.snapshots.length + 1)),
      createdAt: nowIso(),
      sizeBytes: bytes.byteLength,
      lineCount: splitLines(content).length,
      sha256Short: sha256Short,
      content: content,
      htmlContent: htmlContent
    };

    state.snapshots.unshift(snap);
    if (state.snapshots.length > MAX_SNAPSHOTS) {
      state.snapshots = state.snapshots.slice(0, MAX_SNAPSHOTS);
    }
    state.selectedRightId = snap.id;
    if (!state.selectedLeftId || !state.snapshots.some(function (s) { return s.id === state.selectedLeftId; })) {
      state.selectedLeftId = state.snapshots.length > 1 ? state.snapshots[1].id : snap.id;
    }
    await persistSnapshots();
    if (state.isOpen && state.activeTab === 'snapshots') {
      renderActiveTab();
    }
    return snap;
  }

  function restoreSnapshotById(id) {
    const snap = state.snapshots.find(function (s) { return s.id === id; });
    if (!snap) {
      setStatus('Snapshot not found.', 'err');
      return false;
    }
    const editor = document.getElementById('s3WordEditor');
    if (!editor) {
      setStatus('Word editor (#s3WordEditor) is not available on this view.', 'err');
      return false;
    }
    if (typeof snap.htmlContent === 'string' && snap.htmlContent.length > 0) {
      let safeHtml = snap.htmlContent;
      if (typeof DOMParser === 'function') {
        try {
          const doc = new DOMParser().parseFromString(safeHtml, 'text/html');
          doc.querySelectorAll('script,style,iframe,object,embed,svg,math,form,meta,link,base').forEach(function (el) { el.remove(); });
          doc.body.querySelectorAll('*').forEach(function (el) {
            Array.from(el.attributes).forEach(function (a) {
              const nm = a.name.toLowerCase();
              const vl = String(a.value || '').trim();
              if (nm.startsWith('on') || ((nm === 'href' || nm === 'src') && /^(?:javascript|vbscript|data:(?!image\/(?:png|jpe?g|gif|webp);base64,))/i.test(vl))) {
                el.removeAttribute(a.name);
              }
            });
          });
          safeHtml = doc.body.innerHTML;
        } catch (_) {
          safeHtml = '';
        }
      } else {
        safeHtml = '';
      }
      if (safeHtml) editor.innerHTML = safeHtml;
      else editor.textContent = snap.content || '';
    } else {
      editor.textContent = snap.content || '';
    }
    try {
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_err) {
      /* ignore */
    }
    setStatus('Restored snapshot "' + snap.label + '".', 'ok');
    renderActiveTab();
    return true;
  }

  /* -------------------- Styles -------------------- */

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:2147482000;background:#0f172a;background-color:rgba(15,23,42,0.92);display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;}',
      '#' + MODAL_ID + '.r3CAud_open{display:flex;}',
      '.r3CAud_dialog{width:100%;max-width:980px;height:calc(100dvh - 24px);max-height:calc(100dvh - 24px);background:#ffffff;border-radius:12px;border:1px solid #cbd5e1;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.45);}',
      '.r3CAud_header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#0f172a;color:#f8fafc;flex-shrink:0;}',
      '.r3CAud_title{margin:0;font-size:16px;font-weight:700;line-height:1.25;}',
      '.r3CAud_subtitle{font-size:12px;color:#cbd5e1;margin-top:2px;}',
      '.r3CAud_closeBtn{min-width:44px;min-height:44px;padding:0 12px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font-size:14px;font-weight:600;cursor:pointer;}',
      '.r3CAud_closeBtn:hover{background:#334155;}',
      '.r3CAud_tabs{display:flex;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;overflow-x:auto;flex-shrink:0;}',
      '.r3CAud_tab{min-height:42px;padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;}',
      '.r3CAud_tabActive{background:#0f766e;color:#ffffff;border-color:#0f766e;}',
      '.r3CAud_status{margin:8px 16px 0 16px;padding:10px 12px;border-radius:8px;font-size:13px;font-weight:500;display:none;flex-shrink:0;}',
      '.r3CAud_status_info{background:#e0f2fe;color:#0c4a6e;border:1px solid #7dd3fc;}',
      '.r3CAud_status_ok{background:#dcfce7;color:#14532d;border:1px solid #86efac;}',
      '.r3CAud_status_warn{background:#fef3c7;color:#78350f;border:1px solid #fcd34d;}',
      '.r3CAud_status_err{background:#fee2e2;color:#7f1d1d;border:1px solid #fca5a5;}',
      '.r3CAud_body{flex:1;overflow-y:auto;padding:16px;-webkit-overflow-scrolling:touch;}',
      '.r3CAud_card{background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:14px;margin-bottom:14px;}',
      '.r3CAud_cardTitle{margin:0 0 8px 0;font-size:14px;font-weight:700;color:#0f172a;}',
      '.r3CAud_muted{font-size:12px;color:#475569;margin:0 0 10px 0;}',
      '.r3CAud_row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.r3CAud_btn{min-height:40px;padding:8px 14px;border-radius:8px;border:1px solid #94a3b8;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;}',
      '.r3CAud_btn:hover{background:#f1f5f9;}',
      '.r3CAud_btnPrimary{background:#0f766e;color:#ffffff;border-color:#0f766e;}',
      '.r3CAud_btnPrimary:hover{background:#115e59;}',
      '.r3CAud_btnDanger{background:#b91c1c;color:#ffffff;border-color:#b91c1c;}',
      '.r3CAud_btnDanger:hover{background:#991b1b;}',
      '.r3CAud_btnWarn{background:#d97706;color:#ffffff;border-color:#d97706;}',
      '.r3CAud_input,.r3CAud_textarea{min-height:40px;padding:8px 10px;border-radius:8px;border:1px solid #94a3b8;background:#ffffff;color:#0f172a;font-size:14px;box-sizing:border-box;}',
      '.r3CAud_select{min-height:40px;padding:8px 10px;border-radius:8px;border:1px solid #94a3b8;background:#ffffff;color:#0f172a;font-size:14px;max-width:100%;box-sizing:border-box;}',
      '.r3CAud_textarea{width:100%;min-height:70px;resize:vertical;font-family:inherit;}',
      '.r3CAud_dropzone{border:2px dashed #64748b;border-radius:10px;padding:16px;text-align:center;background:#ffffff;cursor:pointer;margin-top:10px;}',
      '.r3CAud_dropzoneOver{border-color:#0f766e;background:#f0fdfa;}',
      '.r3CAud_mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;word-break:break-all;}',
      '.r3CAud_certBox{background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-top:10px;}',
      '.r3CAud_kpiRow{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:12px;}',
      '.r3CAud_kpi{background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:10px;text-align:center;}',
      '.r3CAud_kpiNum{font-size:20px;font-weight:700;color:#0f172a;}',
      '.r3CAud_kpiLbl{font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:0.04em;}',
      '.r3CAud_tableWrap{overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;}',
      '.r3CAud_table{width:100%;border-collapse:collapse;font-size:13px;}',
      '.r3CAud_table th,.r3CAud_table td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top;}',
      '.r3CAud_table th{background:#f1f5f9;font-size:12px;color:#334155;}',
      '.r3CAud_badge{display:inline-block;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;}',
      '.r3CAud_badgeApproved{background:#dcfce7;color:#14532d;}',
      '.r3CAud_badgePending{background:#fef3c7;color:#78350f;}',
      '.r3CAud_badgeChanges{background:#fee2e2;color:#7f1d1d;}',
      '.r3CAud_diffBox{border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;max-height:360px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;}',
      '.r3CAud_diffLine{display:flex;gap:8px;padding:2px 8px;white-space:pre-wrap;word-break:break-word;border-bottom:1px solid #f1f5f9;}',
      '.r3CAud_diffAdd{background:#dcfce7;color:#14532d;}',
      '.r3CAud_diffDel{background:#fee2e2;color:#7f1d1d;}',
      '.r3CAud_diffCtx{background:#ffffff;color:#334155;}',
      '.r3CAud_diffGutter{min-width:34px;color:#64748b;user-select:none;text-align:right;flex-shrink:0;}',
      '.r3CAud_diffSigil{min-width:12px;font-weight:700;user-select:none;flex-shrink:0;}',
      '@media (pointer: coarse){.r3CAud_input,.r3CAud_textarea{font-size:16px;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* -------------------- Modal Shell & Tab Rendering -------------------- */

  function buildModal() {
    if (state.built && document.getElementById(MODAL_ID)) return;
    injectStyles();

    const overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Collab Approval, Audit & SHA-256 Integrity');

    overlay.innerHTML =
      '<div class="r3CAud_dialog">' +
      '  <div class="r3CAud_header">' +
      '    <div>' +
      '      <h2 class="r3CAud_title">Integrity, Approvals &amp; Snapshot Audit</h2>' +
      '      <div class="r3CAud_subtitle">SDS PDF Studio v' + escHtml(VERSION) + ' • SHA-256 • Sign-Off Matrix • LCS Diff</div>' +
      '    </div>' +
      '    <button type="button" class="r3CAud_closeBtn" id="r3CAud_closeBtn" aria-label="Close">Close</button>' +
      '  </div>' +
      '  <div class="r3CAud_tabs" role="tablist">' +
      '    <button type="button" role="tab" class="r3CAud_tab" id="r3CAud_tab_integrity" data-tab="integrity">SHA-256 Integrity</button>' +
      '    <button type="button" role="tab" class="r3CAud_tab" id="r3CAud_tab_approvals" data-tab="approvals">Reviewer Sign-Off</button>' +
      '    <button type="button" role="tab" class="r3CAud_tab" id="r3CAud_tab_snapshots" data-tab="snapshots">Snapshot Timeline</button>' +
      '  </div>' +
      '  <div id="r3CAud_status" class="r3CAud_status" role="status" aria-live="polite"></div>' +
      '  <div id="r3CAud_body" class="r3CAud_body"></div>' +
      '</div>';

    document.body.appendChild(overlay);

    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) close();
    });

    const closeBtn = document.getElementById('r3CAud_closeBtn');
    if (closeBtn) closeBtn.addEventListener('click', close);

    const tabs = overlay.querySelectorAll('.r3CAud_tab');
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        const t = this.getAttribute('data-tab');
        if (t) {
          state.activeTab = t;
          clearPendingConfirm();
          renderActiveTab();
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.isOpen) close();
    });

    state.built = true;
  }

  function updateTabButtons() {
    const tabs = document.querySelectorAll('#' + MODAL_ID + ' .r3CAud_tab');
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i].getAttribute('data-tab');
      const active = t === state.activeTab;
      tabs[i].classList.toggle('r3CAud_tabActive', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function renderActiveTab() {
    updateTabButtons();
    const body = document.getElementById('r3CAud_body');
    if (!body) return;
    if (state.activeTab === 'approvals') renderApprovalsTab(body);
    else if (state.activeTab === 'snapshots') renderSnapshotsTab(body);
    else renderIntegrityTab(body);
  }

  /* -------------------- Tab 1: SHA-256 Integrity & Verifier -------------------- */

  function renderIntegrityTab(container) {
    const pdfInfo = getActivePdfInfo();
    const wordInfo = getWordEditorInfo();
    const cert = state.lastCert;
    const vr = state.verifyResult;

    let certHtml = '<div class="r3CAud_muted">No certificate generated yet in this session.</div>';
    if (cert) {
      certHtml =
        '<div class="r3CAud_certBox">' +
        '  <div class="r3CAud_row" style="justify-content:space-between;margin-bottom:6px;">' +
        '    <strong>' + escHtml(cert.fileName) + '</strong>' +
        '    <span class="r3CAud_badge r3CAud_badgeApproved">' + escHtml(cert.sourceLabel) + '</span>' +
        '  </div>' +
        '  <div class="r3CAud_muted">ID: ' + escHtml(cert.certificateId) + ' • ' + escHtml(formatBytes(cert.byteLength)) + ' • ' + escHtml(cert.issuedAt) + '</div>' +
        '  <div class="r3CAud_mono" style="background:#f1f5f9;padding:8px;border-radius:6px;border:1px solid #cbd5e1;">' + escHtml(cert.digestHex) + '</div>' +
        '  <div class="r3CAud_row" style="margin-top:10px;">' +
        '    <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_dlCertJson">Download JSON Certificate</button>' +
        '    <button type="button" class="r3CAud_btn" id="r3CAud_dlCertHtml">Download Printable HTML</button>' +
        '    <button type="button" class="r3CAud_btn" id="r3CAud_copyDigest">Copy Digest</button>' +
        '  </div>' +
        '</div>';
    }

    let verifyHtml = '';
    if (vr) {
      const cls = vr.match ? 'r3CAud_status_ok' : (vr.error ? 'r3CAud_status_warn' : 'r3CAud_status_err');
      const label = vr.match ? 'MATCH — Document Integrity Verified' : (vr.error ? 'INVALID INPUT' : 'TAMPERED — SHA-256 Digest Mismatch');
      verifyHtml =
        '<div class="r3CAud_status ' + cls + '" style="display:block;margin:10px 0 0 0;">' +
        '  <strong>' + escHtml(label) + '</strong>' +
        (vr.message ? '<div style="margin-top:4px;font-size:12px;">' + escHtml(vr.message) + '</div>' : '') +
        (vr.computedHex ? '<div class="r3CAud_mono" style="margin-top:6px;">Computed: ' + escHtml(vr.computedHex) + '</div>' : '') +
        (vr.expectedHex ? '<div class="r3CAud_mono">Expected: ' + escHtml(vr.expectedHex) + '</div>' : '') +
        '</div>';
    }

    container.innerHTML =
      '<div class="r3CAud_card">' +
      '  <h3 class="r3CAud_cardTitle">1. Compute SHA-256 Integrity Certificate</h3>' +
      '  <p class="r3CAud_muted">Real WebCrypto <code>SHA-256</code> hashing executed strictly locally in your browser.</p>' +
      '  <div class="r3CAud_row">' +
      '    <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_hashPdf">' + (pdfInfo ? 'Hash Active PDF (' + escHtml(formatBytes(pdfInfo.bytes.byteLength)) + ')' : 'Hash Active PDF (none loaded)') + '</button>' +
      '    <button type="button" class="r3CAud_btn" id="r3CAud_hashWord">' + (wordInfo ? 'Hash Word Editor HTML (' + escHtml(formatBytes(wordInfo.bytes.byteLength)) + ')' : 'Hash Word Editor HTML (not found)') + '</button>' +
      '  </div>' +
      '  <div id="r3CAud_dropzone" class="r3CAud_dropzone">' +
      '    <div><strong>Drop a local file here</strong> or pick a file to fingerprint</div>' +
      '    <div class="r3CAud_muted" style="margin:6px 0 8px 0;">' + (state.droppedFile ? 'Selected: ' + escHtml(state.droppedFile.name) + ' (' + escHtml(formatBytes(state.droppedBytes ? state.droppedBytes.byteLength : 0)) + ')' : 'PDF, DOCX, HTML, TXT, or any binary file') + '</div>' +
      '    <input type="file" id="r3CAud_certFileInput" class="r3CAud_input" style="max-width:100%;">' +
      '    <div class="r3CAud_row" style="justify-content:center;margin-top:8px;">' +
      '      <button type="button" class="r3CAud_btn" id="r3CAud_hashDropped">Hash Selected File</button>' +
      '    </div>' +
      '  </div>' +
      certHtml +
      '</div>' +
      '<div class="r3CAud_card">' +
      '  <h3 class="r3CAud_cardTitle">2. Verify File Against Expected SHA-256 Digest</h3>' +
      '  <p class="r3CAud_muted">Paste a 64-character hex digest and choose a target to verify whether it matches or was tampered with.</p>' +
      '  <input type="text" id="r3CAud_expectedDigest" class="r3CAud_input r3CAud_mono" style="width:100%;margin-bottom:8px;" placeholder="Paste 64-char SHA-256 hex digest..." value="' + escHtml(cert ? cert.digestHex : '') + '">' +
      '  <div class="r3CAud_row" style="margin-bottom:8px;">' +
      '    <input type="file" id="r3CAud_verifyFileInput" class="r3CAud_input" style="flex:1;min-width:200px;">' +
      '    <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_verifyFileBtn">Verify Selected File</button>' +
      '    <button type="button" class="r3CAud_btn" id="r3CAud_verifyPdfBtn">Verify Active PDF</button>' +
      '    <button type="button" class="r3CAud_btn" id="r3CAud_verifyWordBtn">Verify Word HTML</button>' +
      '  </div>' +
      verifyHtml +
      '</div>';

    const bindHashBtn = function (id, sourceKey) {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', function () {
        generateCertificateForSource(sourceKey)
          .then(function (c) {
            setStatus('SHA-256 generated for ' + c.fileName, 'ok');
            renderActiveTab();
          })
          .catch(function (err) {
            setStatus(err.message || String(err), 'err');
          });
      });
    };
    bindHashBtn('r3CAud_hashPdf', 'active-pdf');
    bindHashBtn('r3CAud_hashWord', 'word-html');
    bindHashBtn('r3CAud_hashDropped', 'dropped-file');

    const dz = document.getElementById('r3CAud_dropzone');
    const fileInput = document.getElementById('r3CAud_certFileInput');
    const loadCertFile = function (file) {
      if (!file) return;
      file.arrayBuffer().then(function (buf) {
        state.droppedFile = file;
        state.droppedBytes = new Uint8Array(buf);
        setStatus('Loaded file: ' + file.name + ' (' + formatBytes(state.droppedBytes.byteLength) + ')', 'info');
        renderActiveTab();
      }).catch(function (err) {
        setStatus('Failed to read file: ' + (err.message || err), 'err');
      });
    };
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        if (this.files && this.files[0]) loadCertFile(this.files[0]);
      });
    }
    if (dz) {
      dz.addEventListener('dragover', function (ev) {
        ev.preventDefault();
        dz.classList.add('r3CAud_dropzoneOver');
      });
      dz.addEventListener('dragleave', function () {
        dz.classList.remove('r3CAud_dropzoneOver');
      });
      dz.addEventListener('drop', function (ev) {
        ev.preventDefault();
        dz.classList.remove('r3CAud_dropzoneOver');
        if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
          loadCertFile(ev.dataTransfer.files[0]);
        }
      });
    }

    const dlJson = document.getElementById('r3CAud_dlCertJson');
    if (dlJson) dlJson.addEventListener('click', exportCertificateJson);
    const dlHtml = document.getElementById('r3CAud_dlCertHtml');
    if (dlHtml) dlHtml.addEventListener('click', exportCertificateHtml);
    const copyBtn = document.getElementById('r3CAud_copyDigest');
    if (copyBtn && cert) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(cert.digestHex)
            .then(function () { setStatus('SHA-256 digest copied to clipboard.', 'ok'); })
            .catch(function () { setStatus('Could not copy automatically. Select the digest box to copy.', 'warn'); });
        } else {
          setStatus('Clipboard API unavailable. Select the digest box to copy.', 'warn');
        }
      });
    }

    const verifyInput = document.getElementById('r3CAud_verifyFileInput');
    if (verifyInput) {
      verifyInput.addEventListener('change', function () {
        const f = this.files && this.files[0];
        if (!f) return;
        f.arrayBuffer().then(function (buf) {
          state.verifyFile = f;
          state.verifyBytes = new Uint8Array(buf);
          setStatus('Ready to verify: ' + f.name, 'info');
        }).catch(function (err) {
          setStatus('Failed to read verify file: ' + (err.message || err), 'err');
        });
      });
    }

    const runVerify = async function (targetMode) {
      const inp = document.getElementById('r3CAud_expectedDigest');
      const expected = normalizeHexDigest(inp ? inp.value : '');
      if (!/^[a-f0-9]{64}$/.test(expected)) {
        state.verifyResult = {
          match: false,
          error: true,
          message: 'Expected digest must be exactly 64 hexadecimal characters (0-9, a-f).',
          expectedHex: expected
        };
        renderActiveTab();
        return;
      }
      let targetBytes = null;
      let targetName = '';
      if (targetMode === 'file') {
        if (!state.verifyBytes) {
          setStatus('Select a file to verify first.', 'warn');
          return;
        }
        targetBytes = state.verifyBytes;
        targetName = state.verifyFile ? state.verifyFile.name : 'selected file';
      } else if (targetMode === 'pdf') {
        const p = getActivePdfInfo();
        if (!p) {
          setStatus('No active PDF loaded in __studioBridge.state.pdfBytes.', 'warn');
          return;
        }
        targetBytes = p.bytes;
        targetName = p.fileName;
      } else {
        const w = getWordEditorInfo();
        if (!w) {
          setStatus('Word editor (#s3WordEditor) not found.', 'warn');
          return;
        }
        targetBytes = w.bytes;
        targetName = w.fileName;
      }
      try {
        const computed = await computeSha256Hex(targetBytes);
        const match = computed === expected;
        state.verifyResult = {
          match: match,
          error: false,
          computedHex: computed,
          expectedHex: expected,
          message: match
            ? targetName + ' matches the expected SHA-256 fingerprint.'
            : targetName + ' does NOT match the expected SHA-256 fingerprint.'
        };
        setStatus(match ? 'Integrity Match verified.' : 'Tampered / Mismatch detected!', match ? 'ok' : 'err');
        renderActiveTab();
      } catch (err) {
        setStatus(err.message || String(err), 'err');
      }
    };

    const vfBtn = document.getElementById('r3CAud_verifyFileBtn');
    if (vfBtn) vfBtn.addEventListener('click', function () { runVerify('file'); });
    const vpBtn = document.getElementById('r3CAud_verifyPdfBtn');
    if (vpBtn) vpBtn.addEventListener('click', function () { runVerify('pdf'); });
    const vwBtn = document.getElementById('r3CAud_verifyWordBtn');
    if (vwBtn) vwBtn.addEventListener('click', function () { runVerify('word'); });
  }

  /* -------------------- Tab 2: Reviewer Sign-Off Tracker -------------------- */

  function statusBadgeClass(st) {
    if (st === 'Approved') return 'r3CAud_badgeApproved';
    if (st === 'Changes Requested') return 'r3CAud_badgeChanges';
    return 'r3CAud_badgePending';
  }

  function renderApprovalsTab(container) {
    const total = state.reviewers.length;
    const approved = state.reviewers.filter(function (r) { return r.status === 'Approved'; }).length;
    const pending = state.reviewers.filter(function (r) { return r.status === 'Pending'; }).length;
    const changes = state.reviewers.filter(function (r) { return r.status === 'Changes Requested'; }).length;

    let rowsHtml = '';
    if (!state.reviewers.length) {
      rowsHtml = '<tr><td colspan="5" class="r3CAud_muted" style="text-align:center;padding:18px;">No reviewers recorded yet. Add one above.</td></tr>';
    } else {
      for (let i = 0; i < state.reviewers.length; i++) {
        const r = state.reviewers[i];
        const delKey = 'delRev:' + r.id;
        const armed = state.pendingConfirmKey === delKey;
        const opts = STATUS_OPTIONS.map(function (opt) {
          return '<option value="' + escHtml(opt) + '"' + (r.status === opt ? ' selected' : '') + '>' + escHtml(opt) + '</option>';
        }).join('');

        rowsHtml +=
          '<tr>' +
          '  <td><strong>' + escHtml(r.name) + '</strong><div class="r3CAud_muted" style="margin:2px 0 0 0;">' + escHtml(r.role || 'Reviewer') + '</div></td>' +
          '  <td>' +
          '    <span class="r3CAud_badge ' + statusBadgeClass(r.status) + '" style="margin-bottom:4px;">' + escHtml(r.status) + '</span><br>' +
          '    <select class="r3CAud_select r3CAud_revStatusSel" data-id="' + escHtml(r.id) + '">' + opts + '</select>' +
          '  </td>' +
          '  <td><input type="text" class="r3CAud_input r3CAud_revNoteInp" data-id="' + escHtml(r.id) + '" value="' + escHtml(r.note || '') + '" placeholder="Add note..." style="width:100%;min-width:160px;"></td>' +
          '  <td class="r3CAud_mono" style="font-size:11px;">' + escHtml(r.updatedAt) + '</td>' +
          '  <td><button type="button" class="r3CAud_btn ' + (armed ? 'r3CAud_btnDanger' : '') + ' r3CAud_revDelBtn" data-id="' + escHtml(r.id) + '">' + (armed ? 'Tap Again to Delete' : 'Delete') + '</button></td>' +
          '</tr>';
      }
    }

    container.innerHTML =
      '<div class="r3CAud_kpiRow">' +
      '  <div class="r3CAud_kpi"><div class="r3CAud_kpiNum">' + total + '</div><div class="r3CAud_kpiLbl">Total</div></div>' +
      '  <div class="r3CAud_kpi"><div class="r3CAud_kpiNum" style="color:#14532d;">' + approved + '</div><div class="r3CAud_kpiLbl">Approved</div></div>' +
      '  <div class="r3CAud_kpi"><div class="r3CAud_kpiNum" style="color:#78350f;">' + pending + '</div><div class="r3CAud_kpiLbl">Pending</div></div>' +
      '  <div class="r3CAud_kpi"><div class="r3CAud_kpiNum" style="color:#7f1d1d;">' + changes + '</div><div class="r3CAud_kpiLbl">Changes Req.</div></div>' +
      '</div>' +
      '<div class="r3CAud_card">' +
      '  <h3 class="r3CAud_cardTitle">Add Reviewer Sign-Off Entry</h3>' +
      '  <div class="r3CAud_row" style="margin-bottom:8px;">' +
      '    <input type="text" id="r3CAud_revName" class="r3CAud_input" placeholder="Reviewer Name *" style="flex:1;min-width:160px;">' +
      '    <input type="text" id="r3CAud_revRole" class="r3CAud_input" placeholder="Role (e.g. Legal, QA)" style="flex:1;min-width:140px;">' +
      '    <select id="r3CAud_revStatus" class="r3CAud_select">' +
      '      <option value="Pending">Pending</option>' +
      '      <option value="Approved">Approved</option>' +
      '      <option value="Changes Requested">Changes Requested</option>' +
      '    </select>' +
      '  </div>' +
      '  <div class="r3CAud_row">' +
      '    <input type="text" id="r3CAud_revNote" class="r3CAud_input" placeholder="Approval note or requested changes..." style="flex:1;min-width:200px;">' +
      '    <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_addRevBtn">Add Reviewer</button>' +
      '  </div>' +
      '</div>' +
      '<div class="r3CAud_card">' +
      '  <div class="r3CAud_row" style="justify-content:space-between;margin-bottom:10px;">' +
      '    <h3 class="r3CAud_cardTitle" style="margin:0;">Sign-Off Matrix (Saved Locally)</h3>' +
      '    <div class="r3CAud_row">' +
      '      <button type="button" class="r3CAud_btn" id="r3CAud_exportMdBtn">Export Markdown</button>' +
      '      <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_exportCsvBtn">Export Safe CSV</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="r3CAud_tableWrap">' +
      '    <table class="r3CAud_table">' +
      '      <thead><tr><th>Reviewer / Role</th><th>Status</th><th>Note</th><th>Timestamp (ISO)</th><th>Action</th></tr></thead>' +
      '      <tbody>' + rowsHtml + '</tbody>' +
      '    </table>' +
      '  </div>' +
      '</div>';

    const addBtn = document.getElementById('r3CAud_addRevBtn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        const nameEl = document.getElementById('r3CAud_revName');
        const roleEl = document.getElementById('r3CAud_revRole');
        const statusEl = document.getElementById('r3CAud_revStatus');
        const noteEl = document.getElementById('r3CAud_revNote');
        const name = nameEl ? nameEl.value.trim() : '';
        if (!name) {
          setStatus('Reviewer name is required.', 'warn');
          return;
        }
        const entry = {
          id: makeId('REV'),
          name: name,
          role: roleEl ? roleEl.value.trim() : '',
          status: statusEl && STATUS_OPTIONS.indexOf(statusEl.value) !== -1 ? statusEl.value : 'Pending',
          note: noteEl ? noteEl.value.trim() : '',
          updatedAt: nowIso()
        };
        state.reviewers.unshift(entry);
        persistReviewers().then(function () {
          setStatus('Added reviewer: ' + entry.name, 'ok');
          renderActiveTab();
        });
      });
    }

    const sels = container.querySelectorAll('.r3CAud_revStatusSel');
    for (let i = 0; i < sels.length; i++) {
      sels[i].addEventListener('change', function () {
        const id = this.getAttribute('data-id');
        const r = state.reviewers.find(function (x) { return x.id === id; });
        if (!r) return;
        r.status = this.value;
        r.updatedAt = nowIso();
        persistReviewers().then(function () {
          setStatus('Updated ' + r.name + ' → ' + r.status, 'ok');
          renderActiveTab();
        });
      });
    }

    const noteInps = container.querySelectorAll('.r3CAud_revNoteInp');
    for (let i = 0; i < noteInps.length; i++) {
      noteInps[i].addEventListener('change', function () {
        const id = this.getAttribute('data-id');
        const r = state.reviewers.find(function (x) { return x.id === id; });
        if (!r) return;
        r.note = this.value.trim();
        r.updatedAt = nowIso();
        persistReviewers().then(function () {
          setStatus('Saved note for ' + r.name, 'ok');
          renderActiveTab();
        });
      });
    }

    const delBtns = container.querySelectorAll('.r3CAud_revDelBtn');
    for (let i = 0; i < delBtns.length; i++) {
      delBtns[i].addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        requestTwoTapConfirm('delRev:' + id, function () {
          state.reviewers = state.reviewers.filter(function (x) { return x.id !== id; });
          persistReviewers().then(function () {
            setStatus('Reviewer removed.', 'info');
            renderActiveTab();
          });
        });
      });
    }

    const mdBtn = document.getElementById('r3CAud_exportMdBtn');
    if (mdBtn) {
      mdBtn.addEventListener('click', function () {
        downloadText(buildSignOffMarkdown(), 'signoff-matrix.md', 'text/markdown;charset=utf-8');
        setStatus('Exported Sign-Off Matrix as Markdown.', 'ok');
      });
    }
    const csvBtn = document.getElementById('r3CAud_exportCsvBtn');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        downloadText(buildSignOffCsv(), 'signoff-matrix.csv', 'text/csv;charset=utf-8');
        setStatus('Exported formula-safe CSV Sign-Off Matrix.', 'ok');
      });
    }
  }

  /* -------------------- Tab 3: Named Snapshot Timeline & Diff -------------------- */

  function renderDiffHtml(diffObj) {
    if (!diffObj || !diffObj.lines) return '';
    const stats = diffObj.stats || { added: 0, removed: 0, unchanged: 0 };
    let html =
      '<div class="r3CAud_row" style="margin:10px 0 6px 0;">' +
      '  <span class="r3CAud_badge r3CAud_badgeApproved">+' + stats.added + ' added</span>' +
      '  <span class="r3CAud_badge r3CAud_badgeChanges">-' + stats.removed + ' removed</span>' +
      '  <span class="r3CAud_badge" style="background:#e2e8f0;color:#334155;">' + stats.unchanged + ' unchanged</span>' +
      '</div>' +
      '<div class="r3CAud_diffBox">';

    if (!diffObj.lines.length) {
      html += '<div class="r3CAud_diffLine r3CAud_diffCtx">Both snapshots are empty.</div>';
    } else {
      const maxRows = 800;
      const renderCount = Math.min(diffObj.lines.length, maxRows);
      for (let i = 0; i < renderCount; i++) {
        const ln = diffObj.lines[i];
        const cls = ln.type === 'add' ? 'r3CAud_diffAdd' : (ln.type === 'del' ? 'r3CAud_diffDel' : 'r3CAud_diffCtx');
        const sigil = ln.type === 'add' ? '+' : (ln.type === 'del' ? '-' : ' ');
        const gA = ln.lineA != null ? String(ln.lineA) : '';
        const gB = ln.lineB != null ? String(ln.lineB) : '';
        html +=
          '<div class="r3CAud_diffLine ' + cls + '">' +
          '  <span class="r3CAud_diffGutter">' + escHtml(gA) + '</span>' +
          '  <span class="r3CAud_diffGutter">' + escHtml(gB) + '</span>' +
          '  <span class="r3CAud_diffSigil">' + sigil + '</span>' +
          '  <span>' + escHtml(ln.text === '' ? ' ' : ln.text) + '</span>' +
          '</div>';
      }
      if (diffObj.lines.length > maxRows) {
        html += '<div class="r3CAud_diffLine r3CAud_diffCtx">… ' + (diffObj.lines.length - maxRows) + ' more diff line(s) truncated for UI responsiveness.</div>';
      }
    }
    html += '</div>';
    return html;
  }

  function renderSnapshotsTab(container) {
    const editor = document.getElementById('s3WordEditor');
    const optionsHtml = state.snapshots.map(function (s) {
      return '<option value="' + escHtml(s.id) + '">' + escHtml(s.label + ' (' + s.createdAt.slice(0, 19).replace('T', ' ') + ')') + '</option>';
    }).join('');

    let listHtml = '';
    if (!state.snapshots.length) {
      listHtml = '<tr><td colspan="4" class="r3CAud_muted" style="text-align:center;padding:18px;">No snapshots saved yet. Save up to ' + MAX_SNAPSHOTS + ' named snapshots of #s3WordEditor.</td></tr>';
    } else {
      for (let i = 0; i < state.snapshots.length; i++) {
        const s = state.snapshots[i];
        const resKey = 'restoreSnap:' + s.id;
        const delKey = 'delSnap:' + s.id;
        const resArmed = state.pendingConfirmKey === resKey;
        const delArmed = state.pendingConfirmKey === delKey;
        listHtml +=
          '<tr>' +
          '  <td><strong>' + escHtml(s.label) + '</strong>' + (s.sha256Short ? '<div class="r3CAud_mono" style="font-size:11px;color:#475569;">sha256: ' + escHtml(s.sha256Short) + '…</div>' : '') + '</td>' +
          '  <td>' + escHtml(formatBytes(s.sizeBytes)) + '<div class="r3CAud_muted" style="margin:2px 0 0 0;">' + escHtml(s.lineCount) + ' lines</div></td>' +
          '  <td class="r3CAud_mono" style="font-size:11px;">' + escHtml(s.createdAt) + '</td>' +
          '  <td>' +
          '    <div class="r3CAud_row">' +
          '      <button type="button" class="r3CAud_btn ' + (resArmed ? 'r3CAud_btnWarn' : 'r3CAud_btnPrimary') + ' r3CAud_snapRestoreBtn" data-id="' + escHtml(s.id) + '">' + (resArmed ? 'Tap Again to Restore' : 'Restore') + '</button>' +
          '      <button type="button" class="r3CAud_btn ' + (delArmed ? 'r3CAud_btnDanger' : '') + ' r3CAud_snapDelBtn" data-id="' + escHtml(s.id) + '">' + (delArmed ? 'Confirm Delete' : 'Delete') + '</button>' +
          '    </div>' +
          '  </td>' +
          '</tr>';
      }
    }

    container.innerHTML =
      '<div class="r3CAud_card">' +
      '  <h3 class="r3CAud_cardTitle">Save Named Snapshot (' + state.snapshots.length + ' / ' + MAX_SNAPSHOTS + ')</h3>' +
      '  <p class="r3CAud_muted">' + (editor ? 'Captures current text & HTML from <code>#s3WordEditor</code> locally.' : 'Note: <code>#s3WordEditor</code> is not present in the current DOM.') + '</p>' +
      '  <div class="r3CAud_row">' +
      '    <input type="text" id="r3CAud_snapLabel" class="r3CAud_input" placeholder="Snapshot label (e.g. Draft v2 - Legal Edits)" style="flex:1;min-width:200px;">' +
      '    <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_saveSnapBtn">Save Snapshot</button>' +
      '  </div>' +
      '</div>' +
      '<div class="r3CAud_card">' +
      '  <h3 class="r3CAud_cardTitle">Compare Two Snapshots (Line-by-Line LCS Diff)</h3>' +
      '  <div class="r3CAud_row">' +
      '    <label style="font-size:12px;font-weight:600;">From:</label>' +
      '    <select id="r3CAud_diffLeft" class="r3CAud_select" style="flex:1;min-width:160px;">' + optionsHtml + '</select>' +
      '    <label style="font-size:12px;font-weight:600;">To:</label>' +
      '    <select id="r3CAud_diffRight" class="r3CAud_select" style="flex:1;min-width:160px;">' + optionsHtml + '</select>' +
      '    <button type="button" class="r3CAud_btn r3CAud_btnPrimary" id="r3CAud_runDiffBtn">Compare</button>' +
      '  </div>' +
      (state.lastDiff ? renderDiffHtml(state.lastDiff) : '<div class="r3CAud_muted" style="margin-top:8px;">Select two snapshots and click Compare to highlight additions (+) and removals (-).</div>') +
      '</div>' +
      '<div class="r3CAud_card">' +
      '  <h3 class="r3CAud_cardTitle">Saved Timeline</h3>' +
      '  <div class="r3CAud_tableWrap">' +
      '    <table class="r3CAud_table">' +
      '      <thead><tr><th>Label</th><th>Size</th><th>Timestamp (ISO)</th><th>Actions (2-Tap Confirm)</th></tr></thead>' +
      '      <tbody>' + listHtml + '</tbody>' +
      '    </table>' +
      '  </div>' +
      '</div>';

    const leftSel = document.getElementById('r3CAud_diffLeft');
    const rightSel = document.getElementById('r3CAud_diffRight');
    if (leftSel && state.selectedLeftId) leftSel.value = state.selectedLeftId;
    if (rightSel && state.selectedRightId) rightSel.value = state.selectedRightId;

    const saveBtn = document.getElementById('r3CAud_saveSnapBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        const lbl = document.getElementById('r3CAud_snapLabel');
        saveSnapshot(lbl ? lbl.value : '')
          .then(function (snap) {
            setStatus('Saved snapshot "' + snap.label + '" (' + formatBytes(snap.sizeBytes) + ').', 'ok');
            renderActiveTab();
          })
          .catch(function (err) {
            setStatus(err.message || String(err), 'err');
          });
      });
    }

    const diffBtn = document.getElementById('r3CAud_runDiffBtn');
    if (diffBtn) {
      diffBtn.addEventListener('click', function () {
        const lId = leftSel ? leftSel.value : '';
        const rId = rightSel ? rightSel.value : '';
        state.selectedLeftId = lId;
        state.selectedRightId = rId;
        const leftSnap = state.snapshots.find(function (s) { return s.id === lId; });
        const rightSnap = state.snapshots.find(function (s) { return s.id === rId; });
        if (!leftSnap || !rightSnap) {
          setStatus('Save at least one snapshot before comparing.', 'warn');
          return;
        }
        state.lastDiff = diffLines(leftSnap.content, rightSnap.content);
        setStatus(
          'Diff complete: +' + state.lastDiff.stats.added + ' / -' + state.lastDiff.stats.removed,
          'info'
        );
        renderActiveTab();
      });
    }

    const resBtns = container.querySelectorAll('.r3CAud_snapRestoreBtn');
    for (let i = 0; i < resBtns.length; i++) {
      resBtns[i].addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        requestTwoTapConfirm('restoreSnap:' + id, function () {
          restoreSnapshotById(id);
        });
      });
    }

    const delBtns = container.querySelectorAll('.r3CAud_snapDelBtn');
    for (let i = 0; i < delBtns.length; i++) {
      delBtns[i].addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        requestTwoTapConfirm('delSnap:' + id, function () {
          state.snapshots = state.snapshots.filter(function (s) { return s.id !== id; });
          if (state.selectedLeftId === id) state.selectedLeftId = '';
          if (state.selectedRightId === id) state.selectedRightId = '';
          state.lastDiff = null;
          persistSnapshots().then(function () {
            setStatus('Snapshot deleted.', 'info');
            renderActiveTab();
          });
        });
      });
    }
  }

  /* -------------------- Public Open/Close & Registration -------------------- */

  async function open(tab) {
    buildModal();
    await loadPersistedData();
    if (tab === 'integrity' || tab === 'approvals' || tab === 'snapshots') {
      state.activeTab = tab;
    }
    const overlay = document.getElementById(MODAL_ID);
    if (overlay) {
      overlay.classList.add('r3CAud_open');
    }
    state.isOpen = true;
    clearPendingConfirm();
    renderActiveTab();
  }

  function close() {
    clearPendingConfirm();
    const overlay = document.getElementById(MODAL_ID);
    if (overlay) {
      overlay.classList.remove('r3CAud_open');
    }
    state.isOpen = false;
  }

  function registerCommand() {
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      window.SDSCmd.register({
        id: 'r3-open-collab-audit',
        label: 'Integrity Certificate, Approvals & Snapshot Diff',
        category: 'Collab & Audit',
        keywords: 'sha256 integrity certificate verify approval sign-off reviewer snapshot diff timeline',
        module: 'collab',
        run: function () { open('integrity'); }
      });
    }
  }

  const api = {
    open: open,
    close: close,
    computeSha256Hex: computeSha256Hex,
    saveSnapshot: saveSnapshot,
    diffLines: diffLines
  };
  Object.defineProperty(api, '__initialized', { value: true, enumerable: false });

  window.__sdsR3CollabAudit = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerCommand, { once: true });
  } else {
    registerCommand();
  }
})();
;


/* === Wave 4 Pack: r4_06_ai_study_flashcards_mindmap_rubric.js === */
(() => {
  'use strict';

  if (window.__sdsR4AiStudy && window.__sdsR4AiStudy.__initialized) {
    return;
  }

  const PREFIX = 'r4AStu_';
  const STYLE_ID = `${PREFIX}styles`;
  const OVERLAY_ID = `${PREFIX}overlay`;
  const MODAL_ID = `${PREFIX}modal`;
  const TOAST_ID = `${PREFIX}toast`;
  const EDITOR_SELECTOR = '#s3WordEditor';
  const BLOB_REVOKE_MS = 60000;

  const STOP_WORDS = new Set([
    'a', 'about', 'above', 'across', 'after', 'again', 'against', 'all', 'almost',
    'alone', 'along', 'already', 'also', 'although', 'always', 'am', 'among', 'an',
    'and', 'another', 'any', 'anybody', 'anyone', 'anything', 'are', 'aren', 'around',
    'as', 'at', 'away', 'back', 'be', 'became', 'because', 'become', 'becomes',
    'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can',
    'cannot', 'could', 'did', 'didn', 'do', 'does', 'doesn', 'doing', 'done', 'down',
    'during', 'each', 'either', 'else', 'enough', 'even', 'ever', 'every', 'everyone',
    'everything', 'few', 'first', 'for', 'found', 'from', 'further', 'get', 'gets',
    'given', 'go', 'going', 'good', 'got', 'great', 'had', 'has', 'have', 'having',
    'he', 'her', 'here', 'hers', 'herself', 'high', 'him', 'himself', 'his', 'how',
    'however', 'i', 'if', 'important', 'in', 'into', 'is', 'isn', 'it', 'its',
    'itself', 'just', 'keep', 'kind', 'know', 'large', 'last', 'later', 'least',
    'less', 'let', 'like', 'likely', 'll', 'long', 'look', 'made', 'make', 'makes',
    'many', 'may', 'me', 'might', 'more', 'most', 'much', 'must', 'my', 'myself',
    'need', 'never', 'new', 'next', 'no', 'non', 'nor', 'not', 'now', 'number',
    'of', 'off', 'often', 'on', 'once', 'one', 'only', 'or', 'other', 'others',
    'our', 'ours', 'ourselves', 'out', 'over', 'own', 'part', 'per', 'perhaps',
    'possible', 'put', 'rather', 're', 'really', 'right', 's', 'said', 'same',
    'second', 'see', 'seem', 'seems', 'seen', 'several', 'shall', 'she', 'should',
    'show', 'shown', 'shows', 'since', 'small', 'so', 'some', 'someone', 'something',
    'sometimes', 'still', 'such', 't', 'take', 'taken', 'than', 'that', 'the',
    'their', 'theirs', 'them', 'themselves', 'then', 'there', 'therefore', 'these',
    'they', 'thing', 'things', 'think', 'this', 'those', 'though', 'three', 'through',
    'thus', 'time', 'to', 'today', 'together', 'too', 'toward', 'towards', 'two',
    'under', 'until', 'up', 'upon', 'us', 'use', 'used', 'using', 've', 'very',
    'via', 'was', 'wasn', 'way', 'we', 'well', 'were', 'weren', 'what', 'when',
    'where', 'whether', 'which', 'while', 'who', 'whom', 'whose', 'why', 'will',
    'with', 'within', 'without', 'would', 'yet', 'you', 'your', 'yours', 'yourself'
  ]);

  const IRREGULAR_PARTICIPLES = new Set([
    'been', 'begun', 'born', 'borne', 'broken', 'brought', 'built', 'bought',
    'caught', 'chosen', 'come', 'cost', 'cut', 'dealt', 'done', 'drawn', 'driven',
    'eaten', 'fallen', 'fed', 'felt', 'found', 'fought', 'forgotten', 'forgiven',
    'frozen', 'given', 'gone', 'grown', 'heard', 'held', 'hidden', 'hit', 'hurt',
    'kept', 'known', 'laid', 'led', 'left', 'lent', 'let', 'lost', 'made', 'meant',
    'met', 'paid', 'put', 'read', 'ridden', 'risen', 'run', 'said', 'saw', 'seen',
    'sold', 'sent', 'set', 'shown', 'shut', 'sold', 'sought', 'spent', 'spoken',
    'spread', 'stood', 'stolen', 'struck', 'sung', 'sunk', 'swept', 'sworn', 'taken',
    'taught', 'thought', 'thrown', 'told', 'understood', 'won', 'worn', 'written',
    'analyzed', 'achieved', 'addressed', 'adopted', 'affected', 'allocated', 'applied',
    'approved', 'assessed', 'assigned', 'based', 'caused', 'changed', 'collected',
    'combined', 'compared', 'completed', 'conducted', 'confirmed', 'considered',
    'constructed', 'controlled', 'created', 'defined', 'delivered', 'demonstrated',
    'derived', 'described', 'designed', 'determined', 'developed', 'discussed',
    'distributed', 'documented', 'eliminated', 'enabled', 'enforced', 'enhanced',
    'ensured', 'established', 'evaluated', 'examined', 'executed', 'expected',
    'explained', 'expressed', 'extracted', 'focused', 'followed', 'formed',
    'generated', 'handled', 'highlighted', 'identified', 'illustrated', 'implemented',
    'improved', 'included', 'increased', 'indicated', 'induced', 'informed',
    'initiated', 'installed', 'integrated', 'intended', 'interpreted', 'introduced',
    'investigated', 'involved', 'isolated', 'issued', 'justified', 'launched',
    'limited', 'linked', 'located', 'maintained', 'managed', 'measured', 'mentioned',
    'mitigated', 'modeled', 'modified', 'monitored', 'moved', 'noted', 'observed',
    'obtained', 'offered', 'operated', 'optimized', 'ordered', 'organized', 'outlined',
    'performed', 'planned', 'prepared', 'presented', 'preserved', 'prevented',
    'processed', 'produced', 'projected', 'promoted', 'proposed', 'protected',
    'provided', 'published', 'pursued', 'raised', 'reached', 'realized', 'received',
    'recommended', 'recorded', 'reduced', 'reflected', 'related', 'released',
    'removed', 'replaced', 'reported', 'represented', 'requested', 'required',
    'resolved', 'restricted', 'retained', 'revealed', 'reviewed', 'revised',
    'scheduled', 'secured', 'selected', 'separated', 'shared', 'shifted', 'simplified',
    'simulated', 'solved', 'specified', 'standardized', 'started', 'stated', 'stored',
    'structured', 'studied', 'submitted', 'suggested', 'summarized', 'supported',
    'targeted', 'tested', 'tracked', 'trained', 'transferred', 'transformed',
    'translated', 'treated', 'triggered', 'updated', 'utilized', 'validated',
    'verified', 'viewed'
  ]);

  const WORDY_RULES = [
    { phrase: 'at this point in time', fix: 'now' },
    { phrase: 'at the present time', fix: 'currently' },
    { phrase: 'due to the fact that', fix: 'because' },
    { phrase: 'in spite of the fact that', fix: 'although' },
    { phrase: 'despite the fact that', fix: 'although' },
    { phrase: 'for the purpose of', fix: 'to' },
    { phrase: 'in the event that', fix: 'if' },
    { phrase: 'with the exception of', fix: 'except' },
    { phrase: 'with regard to', fix: 'regarding' },
    { phrase: 'with respect to', fix: 'regarding' },
    { phrase: 'in reference to', fix: 'regarding' },
    { phrase: 'as a consequence of', fix: 'because of' },
    { phrase: 'on the grounds that', fix: 'because' },
    { phrase: 'in close proximity to', fix: 'near' },
    { phrase: 'a large number of', fix: 'many' },
    { phrase: 'a significant number of', fix: 'many' },
    { phrase: 'a wide variety of', fix: 'many' },
    { phrase: 'a majority of', fix: 'most' },
    { phrase: 'a sufficient amount of', fix: 'enough' },
    { phrase: 'has the ability to', fix: 'can' },
    { phrase: 'have the ability to', fix: 'can' },
    { phrase: 'is able to', fix: 'can' },
    { phrase: 'are able to', fix: 'can' },
    { phrase: 'in order to', fix: 'to' },
    { phrase: 'so as to', fix: 'to' },
    { phrase: 'prior to', fix: 'before' },
    { phrase: 'subsequent to', fix: 'after' },
    { phrase: 'in the near future', fix: 'soon' },
    { phrase: 'on a daily basis', fix: 'daily' },
    { phrase: 'take into consideration', fix: 'consider' },
    { phrase: 'make a decision', fix: 'decide' },
    { phrase: 'conduct an investigation', fix: 'investigate' },
    { phrase: 'it is important to note that', fix: 'note that' },
    { phrase: 'in my opinion', fix: '(omit or state directly)' },
    { phrase: 'very unique', fix: 'unique' },
    { phrase: 'completely eliminate', fix: 'eliminate' },
    { phrase: 'end result', fix: 'result' },
    { phrase: 'future plans', fix: 'plans' }
  ];

  const HEDGE_WORDS = [
    'arguably', 'basically', 'somewhat', 'relatively', 'essentially', 'generally',
    'virtually', 'practically', 'perhaps', 'possibly', 'apparently', 'seemingly',
    'literally', 'actually', 'totally', 'extremely', 'really', 'quite'
  ];

  const SAMPLE_DOC = [
    '# Executive Briefing: Renewable Grid Storage',
    '',
    '**Battery Energy Storage Systems (BESS)**: Grid-scale lithium-iron-phosphate installations that absorb excess solar or wind power and discharge it during peak demand.',
    'Levelized Cost of Storage (LCOS) is defined as the discounted lifetime cost of a storage project divided by total electricity discharged.',
    'Round-trip efficiency refers to the ratio of electrical energy retrieved from storage to the energy originally put in, typically averaging 86% for modern LFP systems.',
    '',
    '## Key Performance Drivers',
    '- Capital cost declined by 42% between 2021 and 2025 across North American utility tenders.',
    '- Four-hour duration assets deliver peak-shaving revenue and frequency regulation within 250 milliseconds.',
    '- Thermal runaway risk is significantly reduced by liquid-cooled LFP cell architectures.',
    '',
    '## Strategic Risks & Mitigations',
    'Due to the fact that interconnection queues average 38 months, project schedules are often delayed by transmission upgrade bottlenecks. It is important to note that diversified supplier contracts were established by leading utilities in order to mitigate supply concentration. {{c1::Lithium-iron-phosphate (LFP)}} cells sacrifice 15% energy density compared to NMC chemistries but achieve over 6,000 charge cycles.',
    '',
    '## Actionable Recommendations',
    '- Prioritize co-located solar-plus-storage sites to cut interconnection wait times by 14 months.',
    '- Target 90% availability guarantees in EPC contracts with liquidated damages.',
    '- Re-evaluate revenue stacking quarterly against ERCOT and CAISO ancillary service clearing prices (NREL, 2025).'
  ].join('\n');

  const state = {
    activeTab: 'flashcards',
    cards: [],
    cardFilter: 'all',
    cardSearch: '',
    drill: {
      active: false,
      queue: [],
      currentId: null,
      revealed: false,
      reviewed: 0,
      againCount: 0,
      goodCount: 0,
      easyCount: 0
    },
    map: {
      maxNodes: 14,
      minWeight: 1,
      layout: 'force',
      lastResult: null,
      selectedNodeId: null
    },
    rubric: {
      lastResult: null,
      filter: 'all'
    },
    sourceText: '',
    toastTimer: null
  };

  /* -------------------- Utilities -------------------- */

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function formulaSafeCell(val) {
    const s = String(val == null ? '' : val).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!s.length) return s;
    if (/^[ \t]*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[ \t]*$/.test(s)) {
      return s;
    }
    const trimmed = s.trimStart();
    if ((trimmed.length > 0 && /^[=+\-@]/.test(trimmed)) || /^[\t\r]/.test(s)) {
      return "'" + s;
    }
    return s;
  }

  function csvQuote(val) {
    const safe = formulaSafeCell(val);
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function tsvCell(val) {
    return formulaSafeCell(val).replace(/\t/g, ' ').replace(/\n/g, '<br>');
  }

  function stripTags(html) {
    const s = String(html == null ? '' : html);
    if (typeof DOMParser !== 'undefined') {
      try {
        const doc = new DOMParser().parseFromString(s, 'text/html');
        doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
        return (doc.body && doc.body.textContent) || '';
      } catch (_e) {
        // fall through to regex strip
      }
    }
    return s
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
  }

  function normalizeWhitespace(str) {
    return String(str == null ? '' : str).replace(/[ \t]+/g, ' ').trim();
  }

  function slugId(prefix, idx) {
    return `${prefix}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function triggerDownload(filename, content, mimeType) {
    try {
      const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch (_err) { /* noop */ }
      }, BLOB_REVOKE_MS);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function showToast(msg, kind) {
    let el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.className = `${PREFIX}toast`;
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.dataset.kind = kind || 'info';
    el.classList.add(`${PREFIX}toast_show`);
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.classList.remove(`${PREFIX}toast_show`);
    }, 3200);
  }

  function getEditorPayload() {
    if (typeof document === 'undefined') return { html: '', text: '' };
    const el = document.querySelector(EDITOR_SELECTOR);
    if (!el) return { html: '', text: '' };
    return {
      html: el.innerHTML || '',
      text: (el.innerText || el.textContent || '').trim()
    };
  }

  function htmlToMarkdownLike(html) {
    if (!html || !/<[a-z][\s\S]*>/i.test(html)) return String(html || '');
    let s = String(html);
    s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
    s = s.replace(/<style[\s\S]*?<\/style>/gi, '');
    s = s.replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl, inner) => {
      return `\n${'#'.repeat(Number(lvl))} ${normalizeWhitespace(stripTags(inner))}\n`;
    });
    s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner) => {
      return `\n- ${normalizeWhitespace(stripTags(inner))}`;
    });
    s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t, inner) => {
      const clean = normalizeWhitespace(stripTags(inner));
      return clean ? `**${clean}**` : '';
    });
    s = s.replace(/<br\s*\/?>/gi, '\n');
    s = s.replace(/<\/(p|div|tr|blockquote|section)>/gi, '\n');
    s = s.replace(/<[^>]+>/g, '');
    s = s.replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
    return s.replace(/\n{3,}/g, '\n\n').trim();
  }

  function splitSentences(text) {
    const clean = String(text || '')
      .replace(/\r\n/g, '\n')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^\s*[-*•]\s+/gm, '');
    const blocks = clean.split(/\n+/);
    const out = [];
    for (const block of blocks) {
      const b = block.trim();
      if (!b) continue;
      // Split on sentence boundaries while avoiding common abbreviations and decimals
      const protectedStr = b
        .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Jr|Sr|vs|etc|e\.g|i\.e|Fig|No|Eq)\./gi, '$1\u0000')
        .replace(/(\d)\.(\d)/g, '$1\u0001$2');
      const parts = protectedStr.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(\[])/);
      for (const p of parts) {
        const restored = p.replace(/\u0000/g, '.').replace(/\u0001/g, '.').trim();
        if (restored.length >= 4) out.push(restored);
      }
    }
    return out;
  }

  function countSyllables(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    let s = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    s = s.replace(/^y/, '');
    const groups = s.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function tokenizeWords(text) {
    const m = String(text || '').match(/[A-Za-z0-9]+(?:[-'’][A-Za-z0-9]+)*/g);
    return m || [];
  }

  function extractKeyphrases(text, maxCount) {
    const clean = stripTags(htmlToMarkdownLike(text))
      .replace(/\{\{c\d+::([^}:]+)(?:::[^}]+)?\}\}/g, '$1');
    const sentences = splitSentences(clean);
    const uni = new Map();
    const bi = new Map();
    const capBonus = new Set();

    for (const sent of sentences) {
      const rawTokens = sent.match(/[A-Za-z][A-Za-z0-9-]{1,}/g) || [];
      const cleaned = [];
      for (let i = 0; i < rawTokens.length; i++) {
        const tok = rawTokens[i];
        const lower = tok.toLowerCase().replace(/^-+|-+$/g, '');
        if (lower.length < 3 || STOP_WORDS.has(lower) || /^\d+$/.test(lower)) {
          cleaned.push(null);
          continue;
        }
        if (i > 0 && /^[A-Z][a-zA-Z0-9-]{2,}$/.test(tok)) {
          capBonus.add(lower);
        }
        if (/^[A-Z]{2,6}$/.test(tok)) {
          capBonus.add(lower);
        }
        cleaned.push(lower);
        uni.set(lower, (uni.get(lower) || 0) + 1);
      }
      for (let i = 0; i < cleaned.length - 1; i++) {
        const a = cleaned[i];
        const b = cleaned[i + 1];
        if (a && b && a !== b) {
          const phrase = `${a} ${b}`;
          bi.set(phrase, (bi.get(phrase) || 0) + 1);
        }
      }
    }

    const candidates = [];
    for (const [term, count] of uni.entries()) {
      const bonus = capBonus.has(term) ? 1.28 : 1.0;
      const lenBonus = Math.min(1.25, 0.9 + term.length * 0.03);
      candidates.push({ term, count, score: count * bonus * lenBonus, isBigram: false });
    }
    for (const [phrase, count] of bi.entries()) {
      if (count >= 2) {
        candidates.push({ term: phrase, count, score: count * 1.65, isBigram: true });
      }
    }
    candidates.sort((a, b) => b.score - a.score || b.count - a.count);

    const selected = [];
    const seenSub = new Set();
    const limit = Math.max(3, Math.min(30, Number(maxCount) || 14));
    for (const c of candidates) {
      if (selected.length >= limit) break;
      if (c.isBigram) {
        selected.push(c);
        c.term.split(' ').forEach((p) => seenSub.add(p));
      } else {
        // Avoid drowning a strong bigram unless the unigram occurs strictly more often
        if (seenSub.has(c.term) && c.count <= 2) continue;
        selected.push(c);
      }
    }
    return { phrases: selected, sentences };
  }

  function titleCasePhrase(phrase) {
    return String(phrase || '').replace(/\b([a-z])([a-z]*)/g, (_m, a, b) => a.toUpperCase() + b);
  }

  /* -------------------- Feature 1: Flashcards & Leitner Drill -------------------- */

  function generateFlashcards(inputTextOrHtml, options) {
    const opts = options || {};
    const maxCards = Math.max(5, Math.min(150, Number(opts.maxCards) || 60));
    const mdText = htmlToMarkdownLike(inputTextOrHtml || '');
    const lines = mdText.split(/\r?\n/);
    const cards = [];
    const seenKeys = new Set();

    function pushCard(card) {
      if (cards.length >= maxCards) return;
      const front = normalizeWhitespace(card.front);
      const back = normalizeWhitespace(card.back);
      if (!front || !back || front.length < 2 || back.length < 2) return;
      const dedupeKey = `${card.type}:${front.toLowerCase().slice(0, 80)}`;
      if (seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);
      cards.push({
        id: slugId('card', cards.length + 1),
        type: card.type, // 'definition' | 'bold' | 'heading' | 'cloze'
        front,
        back,
        tags: card.tags || card.type,
        box: 1
      });
    }

    // 1. Existing explicit cloze deletions {{c1::...}}
    const explicitClozeRe = /\{\{c\d+::([^}:]+)(?:::([^}]+))?\}\}/g;
    const allSentences = splitSentences(mdText);
    for (const sent of allSentences) {
      if (explicitClozeRe.test(sent)) {
        explicitClozeRe.lastIndex = 0;
        const answers = [];
        let match;
        while ((match = explicitClozeRe.exec(sent)) !== null) {
          answers.push(match[1].trim());
        }
        pushCard({
          type: 'cloze',
          front: sent,
          back: answers.join('; '),
          tags: 'cloze explicit'
        });
      }
      explicitClozeRe.lastIndex = 0;
    }

    // 2. Headings -> bullets
    let currentHeading = '';
    let currentBullets = [];
    function flushHeading() {
      if (currentHeading && currentBullets.length > 0) {
        const cleanHeading = currentHeading.replace(/\*\*/g, '').trim();
        pushCard({
          type: 'heading',
          front: `${cleanHeading} — key points?`,
          back: currentBullets.map((b) => `• ${b}`).join('\n'),
          tags: 'heading summary'
        });
      }
      currentHeading = '';
      currentBullets = [];
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      const hMatch = line.match(/^#{1,4}\s+(.+)$/);
      if (hMatch) {
        flushHeading();
        currentHeading = hMatch[1].trim();
        continue;
      }
      const bMatch = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
      if (bMatch && currentHeading) {
        currentBullets.push(bMatch[1].replace(/\*\*/g, '').trim());
        continue;
      }
      if (!line && currentHeading && currentBullets.length > 0) {
        flushHeading();
      }
    }
    flushHeading();

    // 3. Term: Definition lines (supports ":", "—", " – ")
    for (const rawLine of lines) {
      const line = rawLine.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '');
      if (!line || /^#{1,4}\s+/.test(line)) continue;
      const cleanLine = line.replace(/\*\*/g, '').replace(/__/g, '');
      const defMatch = cleanLine.match(/^([A-Za-z][A-Za-z0-9()\/&,\-\s]{1,65}?)\s*(?::|\s[—–]\s)\s+(.{12,})$/);
      if (defMatch) {
        const term = defMatch[1].trim();
        const def = defMatch[2].trim();
        if (!/^(note|warning|tip|example|http|https|date|author|subject|step \d+)$/i.test(term)) {
          pushCard({
            type: 'definition',
            front: `What is ${term}?`,
            back: def,
            tags: 'definition term-colon'
          });
        }
      }
    }

    // 4. "X is defined as Y" / "X refers to Y" / "X is known as Y" / "X means Y"
    const defSentRe = /^([A-Z][A-Za-z0-9()\/&,\-\s]{1,70}?)\s+(is defined as|are defined as|refers to|is known as|denotes|means|is characterized by)\s+(.{10,})$/;
    for (const sent of allSentences) {
      const plain = sent.replace(/\*\*/g, '').replace(/\{\{c\d+::([^}:]+)(?:::[^}]+)?\}\}/g, '$1');
      const m = plain.match(defSentRe);
      if (m) {
        const term = m[1].trim();
        const verb = m[2].trim();
        const rest = m[3].trim().replace(/\.$/, '') + '.';
        if (term.split(/\s+/).length <= 9) {
          pushCard({
            type: 'definition',
            front: `${term} (${verb}...)`,
            back: `${term} ${verb} ${rest}`,
            tags: 'definition pattern'
          });
        }
      }
    }

    // 5. Bolded terms (**term** / __term__)
    const boldRe = /(?:\*\*|__)([^*_]{2,60}?)(?:\*\*|__)/g;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || /^#{1,4}\s+/.test(line)) continue;
      let m;
      boldRe.lastIndex = 0;
      while ((m = boldRe.exec(line)) !== null) {
        const term = m[1].trim();
        const context = line
          .replace(/^(?:[-*•]|\d+[.)])\s+/, '')
          .replace(/\*\*/g, '')
          .replace(/__/g, '')
          .trim();
        if (term.length >= 3 && context.length > term.length + 10) {
          const masked = context.replace(term, `[${term.replace(/[^\s]/g, '_')}]`);
          pushCard({
            type: 'bold',
            front: `Key Term: ${term}\nContext?`,
            back: context,
            tags: 'bold-term'
          });
          if (masked !== context) {
            pushCard({
              type: 'cloze',
              front: context.replace(term, `{{c1::${term}}}`),
              back: term,
              tags: 'cloze bold'
            });
          }
        }
      }
    }

    // 6. Auto-generated cloze cards from high-signal numeric/acronym sentences
    const { phrases } = extractKeyphrases(mdText, 12);
    const keyTerms = phrases.map((p) => p.term);
    let autoClozeCount = 0;
    for (const sent of allSentences) {
      if (autoClozeCount >= 10 || cards.length >= maxCards) break;
      const plain = sent.replace(/\*\*/g, '').replace(/__/g, '').trim();
      if (plain.length < 30 || plain.length > 260 || /\{\{c\d+::/.test(plain)) continue;
      // Prefer percentage/metric or keyphrase
      const metricMatch = plain.match(/\b(\d+(?:[.,]\d+)?\s*(?:%|percent|ms|seconds|minutes|hours|months|years|cycles|GW|MW|kW|USD|\$))\b/i);
      if (metricMatch) {
        const target = metricMatch[1];
        pushCard({
          type: 'cloze',
          front: plain.replace(target, `{{c1::${target}}}`),
          back: target,
          tags: 'cloze metric'
        });
        autoClozeCount++;
        continue;
      }
      for (const kt of keyTerms) {
        const rx = new RegExp(`\\b(${kt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'i');
        const km = plain.match(rx);
        if (km && km[1].length >= 4) {
          pushCard({
            type: 'cloze',
            front: plain.replace(km[1], `{{c1::${km[1]}}}`),
            back: km[1],
            tags: 'cloze keyword'
          });
          autoClozeCount++;
          break;
        }
      }
    }

    return cards;
  }

  function exportCardsCsv(cards) {
    const rows = [['Front', 'Back', 'Type', 'Tags', 'LeitnerBox'].map(csvQuote).join(',')];
    for (const c of cards) {
      rows.push([c.front, c.back, c.type, c.tags, String(c.box || 1)].map(csvQuote).join(','));
    }
    return rows.join('\r\n');
  }

  function exportCardsTsv(cards) {
    const rows = [];
    for (const c of cards) {
      rows.push([tsvCell(c.front), tsvCell(c.back), tsvCell(c.tags || c.type)].join('\t'));
    }
    return rows.join('\r\n');
  }

  function formatClozeDisplay(text, reveal) {
    const raw = String(text || '');
    const parts = [];
    const re = /\{\{c\d+::([^}:]+)(?:::([^}]+))?\}\}/g;
    let last = 0;
    let m;
    while ((m = re.exec(raw)) !== null) {
      if (m.index > last) {
        parts.push(escHtml(raw.slice(last, m.index)));
      }
      if (reveal) {
        parts.push(`<mark class="${PREFIX}cloze_reveal">${escHtml(m[1])}</mark>`);
      } else {
        const hint = m[2] ? ` (${escHtml(m[2])})` : '';
        parts.push(`<span class="${PREFIX}cloze_blank">[...${hint}]</span>`);
      }
      last = m.index + m[0].length;
    }
    if (last < raw.length) parts.push(escHtml(raw.slice(last)));
    return parts.join('');
  }

  /* -------------------- Feature 2: Offline SVG Concept Map -------------------- */

  function buildConceptMapSvg(inputText, options) {
    const opts = options || {};
    const maxNodes = Math.max(4, Math.min(26, Number(opts.maxNodes) || 14));
    const minWeight = Math.max(1, Number(opts.minWeight) || 1);
    const layoutMode = opts.layout === 'radial' ? 'radial' : 'force';
    const width = Number(opts.width) || 820;
    const height = Number(opts.height) || 500;
    const cx = width / 2;
    const cy = height / 2;

    const { phrases, sentences } = extractKeyphrases(inputText || '', maxNodes);
    const nodes = phrases.map((p, idx) => ({
      id: `n${idx}`,
      label: titleCasePhrase(p.term),
      term: p.term,
      count: p.count,
      score: Number(p.score.toFixed(2)),
      degree: 0,
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      r: 18
    }));

    const nodeCount = nodes.length;
    const maxTf = nodes.reduce((m, n) => Math.max(m, n.count), 1);
    nodes.forEach((n) => {
      n.r = Math.round(18 + (n.count / maxTf) * 18);
    });

    // Co-occurrence edges across sentences
    const edgeMap = new Map();
    const nodeSamples = new Map();
    for (const sent of sentences) {
      const lower = sent.toLowerCase();
      const hitIndices = [];
      for (let i = 0; i < nodeCount; i++) {
        const term = nodes[i].term;
        const rx = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (rx.test(lower)) {
          hitIndices.push(i);
          if (!nodeSamples.has(nodes[i].id)) {
            nodeSamples.set(nodes[i].id, sent.replace(/\*\*/g, '').slice(0, 180));
          }
        }
      }
      for (let i = 0; i < hitIndices.length; i++) {
        for (let j = i + 1; j < hitIndices.length; j++) {
          const a = hitIndices[i];
          const b = hitIndices[j];
          const key = a < b ? `${a}:${b}` : `${b}:${a}`;
          edgeMap.set(key, (edgeMap.get(key) || 0) + 1);
        }
      }
    }

    let edges = [];
    for (const [key, weight] of edgeMap.entries()) {
      if (weight < minWeight) continue;
      const [a, b] = key.split(':').map(Number);
      edges.push({
        source: nodes[a].id,
        target: nodes[b].id,
        a,
        b,
        weight
      });
      nodes[a].degree++;
      nodes[b].degree++;
    }

    // If strict minWeight yielded zero edges and we have nodes, keep top weak links
    if (edges.length === 0 && nodeCount >= 2 && minWeight > 1) {
      for (const [key, weight] of edgeMap.entries()) {
        const [a, b] = key.split(':').map(Number);
        edges.push({ source: nodes[a].id, target: nodes[b].id, a, b, weight });
        nodes[a].degree++;
        nodes[b].degree++;
      }
    }

    // Deterministic radial initialization
    const rxBase = Math.min(width, height) * 0.34;
    const ryBase = Math.min(width, height) * 0.31;
    if (nodeCount === 1) {
      nodes[0].x = cx;
      nodes[0].y = cy;
    } else {
      // Put highest-score node at center if force mode or radial hub
      const hubFirst = [...nodes].sort((a, b) => (b.degree + b.score * 0.3) - (a.degree + a.score * 0.3));
      const orderMap = new Map(hubFirst.map((n, i) => [n.id, i]));
      nodes.forEach((n) => {
        const rank = orderMap.get(n.id);
        if (rank === 0 && nodeCount >= 4) {
          n.x = cx;
          n.y = cy;
        } else {
          const ringCount = nodeCount >= 4 ? nodeCount - 1 : nodeCount;
          const ringIdx = nodeCount >= 4 ? rank - 1 : rank;
          const angle = (ringIdx / ringCount) * Math.PI * 2 - Math.PI / 2;
          const radiusScale = layoutMode === 'radial' ? 1.0 : (0.88 + (rank % 2) * 0.22);
          n.x = cx + Math.cos(angle) * rxBase * radiusScale;
          n.y = cy + Math.sin(angle) * ryBase * radiusScale;
        }
      });
    }

    // Deterministic force-directed relaxation
    if (layoutMode === 'force' && nodeCount >= 2) {
      const iters = 90;
      const kRepel = 5200;
      const kSpring = 0.035;
      const idealLen = Math.min(width, height) * 0.26;
      const gravity = 0.025;
      const damping = 0.82;

      for (let step = 0; step < iters; step++) {
        // Repulsion
        for (let i = 0; i < nodeCount; i++) {
          for (let j = i + 1; j < nodeCount; j++) {
            const ni = nodes[i];
            const nj = nodes[j];
            let dx = nj.x - ni.x;
            let dy = nj.y - ni.y;
            let dist = Math.hypot(dx, dy);
            if (dist < 1) {
              dx = 1;
              dy = 0.5 * ((i + j) % 2 ? 1 : -1);
              dist = Math.hypot(dx, dy);
            }
            const minSep = ni.r + nj.r + 36;
            const force = kRepel / (dist * dist) + (dist < minSep ? (minSep - dist) * 0.45 : 0);
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            ni.vx -= fx;
            ni.vy -= fy;
            nj.vx += fx;
            nj.vy += fy;
          }
        }
        // Spring attraction along edges
        for (const e of edges) {
          const ni = nodes[e.a];
          const nj = nodes[e.b];
          const dx = nj.x - ni.x;
          const dy = nj.y - ni.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const displacement = dist - idealLen;
          const force = displacement * kSpring * (1 + Math.min(2, e.weight * 0.25));
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          ni.vx += fx;
          ni.vy += fy;
          nj.vx -= fx;
          nj.vy -= fy;
        }
        // Center gravity & integrate
        for (const n of nodes) {
          n.vx += (cx - n.x) * gravity;
          n.vy += (cy - n.y) * gravity;
          n.vx *= damping;
          n.vy *= damping;
          n.x += Math.max(-18, Math.min(18, n.vx));
          n.y += Math.max(-18, Math.min(18, n.vy));
          const padX = n.r + 34;
          const padY = n.r + 28;
          n.x = Math.max(padX, Math.min(width - padX, n.x));
          n.y = Math.max(padY, Math.min(height - padY, n.y));
        }
      }
    }

    const palette = ['#2563eb', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#0369a1'];
    const maxWeight = edges.reduce((m, e) => Math.max(m, e.weight), 1);

    const edgeSvg = edges.map((e) => {
      const ni = nodes[e.a];
      const nj = nodes[e.b];
      const sw = (1.2 + (e.weight / maxWeight) * 3.0).toFixed(1);
      const op = (0.32 + (e.weight / maxWeight) * 0.45).toFixed(2);
      return `<line class="${PREFIX}map_edge" data-source="${escXml(e.source)}" data-target="${escXml(e.target)}" x1="${ni.x.toFixed(1)}" y1="${ni.y.toFixed(1)}" x2="${nj.x.toFixed(1)}" y2="${nj.y.toFixed(1)}" stroke="#64748b" stroke-width="${sw}" stroke-opacity="${op}" />`;
    }).join('');

    const nodeSvg = nodes.map((n, idx) => {
      const fill = palette[idx % palette.length];
      const shortLabel = n.label.length > 18 ? `${n.label.slice(0, 16)}…` : n.label;
      const fontSize = n.r >= 28 ? 12 : 11;
      return [
        `<g class="${PREFIX}map_node" data-node-id="${escXml(n.id)}" tabindex="0" role="button" aria-label="${escXml(n.label)}, frequency ${n.count}" style="cursor:pointer;">`,
        `<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.r}" fill="${fill}" fill-opacity="0.9" stroke="#ffffff" stroke-width="2.5" />`,
        `<text x="${n.x.toFixed(1)}" y="${(n.y + 4).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="${fontSize}" font-weight="600">${escXml(n.count)}</text>`,
        `<rect x="${(n.x - Math.max(36, shortLabel.length * 3.6)).toFixed(1)}" y="${(n.y + n.r + 4).toFixed(1)}" width="${(Math.max(36, shortLabel.length * 3.6) * 2).toFixed(1)}" height="18" rx="4" fill="#ffffff" fill-opacity="0.92" />`,
        `<text x="${n.x.toFixed(1)}" y="${(n.y + n.r + 17).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11.5" font-weight="600">${escXml(shortLabel)}</text>`,
        `</g>`
      ].join('');
    }).join('');

    const emptyNotice = nodeCount === 0
      ? `<text x="${cx}" y="${cy}" text-anchor="middle" fill="#64748b" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="14">Paste or load document text to generate a concept map.</text>`
      : '';

    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Concept Map Entity Graph">`,
      `<rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1" />`,
      `<text x="18" y="26" fill="#334155" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="12" font-weight="700">Concept Map · ${nodeCount} keyphrases · ${edges.length} co-occurrence edges (${escXml(layoutMode)})</text>`,
      `<g class="${PREFIX}map_edges">${edgeSvg}</g>`,
      `<g class="${PREFIX}map_nodes">${nodeSvg}</g>`,
      emptyNotice,
      `</svg>`
    ].join('');

    return {
      svg,
      nodes: nodes.map((n) => ({
        id: n.id,
        label: n.label,
        term: n.term,
        count: n.count,
        score: n.score,
        degree: n.degree,
        sample: nodeSamples.get(n.id) || ''
      })),
      edges: edges.map((e) => ({ source: e.source, target: e.target, weight: e.weight })),
      stats: { nodeCount, edgeCount: edges.length, layout: layoutMode, width, height }
    };
  }

  /* -------------------- Feature 3: Academic & Executive Rubric Grader -------------------- */

  function isPassiveSentence(sentence) {
    const s = String(sentence || '');
    const rx = /\b(am|is|are|was|were|be|been|being)\s+(?:[a-z]+ly\s+)?([a-z]{3,})\b/gi;
    let m;
    while ((m = rx.exec(s)) !== null) {
      const candidate = m[2].toLowerCase();
      if (IRREGULAR_PARTICIPLES.has(candidate)) {
        return { matched: m[0], participle: candidate };
      }
      if (/ed$/.test(candidate) && candidate.length > 4 && !/^(bed|red|shed|wed|need|seed|speed|feed|indeed)$/.test(candidate)) {
        return { matched: m[0], participle: candidate };
      }
    }
    return null;
  }

  function clampScore(v) {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  function letterGrade(score) {
    if (score >= 93) return 'A';
    if (score >= 90) return 'A-';
    if (score >= 87) return 'B+';
    if (score >= 83) return 'B';
    if (score >= 80) return 'B-';
    if (score >= 77) return 'C+';
    if (score >= 73) return 'C';
    if (score >= 70) return 'C-';
    if (score >= 60) return 'D';
    return 'F';
  }

  function gradeDocumentRubric(inputTextOrHtml) {
    const mdText = htmlToMarkdownLike(inputTextOrHtml || '');
    const plain = mdText
      .replace(/\{\{c\d+::([^}:]+)(?:::[^}]+)?\}\}/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/__/g, '')
      .trim();
    const lines = mdText.split(/\r?\n/);
    const sentences = splitSentences(plain);
    const words = tokenizeWords(plain);
    const wordCount = words.length;
    const sentCount = Math.max(1, sentences.length);

    if (wordCount === 0) {
      return {
        overallScore: 0,
        grade: 'N/A',
        wordCount: 0,
        sentenceCount: 0,
        readingMinutes: 0,
        dimensions: [],
        callouts: [{ line: 1, category: 'Structure', severity: 'warn', snippet: '(Empty document)', suggestion: 'Paste or load text from #s3WordEditor to grade.' }]
      };
    }

    // 1. Clarity / Readability (Flesch Reading Ease & FK Grade)
    let syllables = 0;
    for (const w of words) syllables += countSyllables(w);
    const avgWordsPerSent = wordCount / sentCount;
    const avgSyllPerWord = syllables / wordCount;
    const fre = 206.835 - 1.015 * avgWordsPerSent - 84.6 * avgSyllPerWord;
    const fkGrade = 0.39 * avgWordsPerSent + 11.8 * avgSyllPerWord - 15.59;
    // Ideal executive/academic range: FRE 40–70, FK Grade 8–13
    let clarityScore = 100;
    if (fre < 40) clarityScore -= (40 - fre) * 1.4;
    else if (fre > 80) clarityScore -= (fre - 80) * 0.6;
    if (avgWordsPerSent > 24) clarityScore -= (avgWordsPerSent - 24) * 2.2;
    clarityScore = clampScore(clarityScore);

    // 2. Structure / Headings
    let headingCount = 0;
    let bulletCount = 0;
    const paragraphs = plain.split(/\n{2,}/).filter((p) => p.trim().length > 0);
    for (const l of lines) {
      const t = l.trim();
      if (/^#{1,4}\s+/.test(t)) headingCount++;
      if (/^(?:[-*•]|\d+[.)])\s+/.test(t)) bulletCount++;
    }
    const longParas = paragraphs.filter((p) => tokenizeWords(p).length > 130).length;
    let structureScore = 52;
    if (headingCount >= 1) structureScore += 18;
    if (headingCount >= 3) structureScore += 12;
    if (bulletCount >= 2) structureScore += 12;
    if (paragraphs.length >= 2) structureScore += 6;
    structureScore -= longParas * 10;
    structureScore = clampScore(structureScore);

    // 3. Evidence / Numeric Density
    const numericMatches = plain.match(/\b\d+(?:[.,]\d+)?%?\b/g) || [];
    const currencyMatches = plain.match(/[$€£¥]\s?\d+(?:[.,]\d+)?/g) || [];
    const citationMatches = plain.match(/\([A-Z][a-zA-Z]+(?: et al\.)?,?\s*\d{4}\)|\[\d+\]/g) || [];
    const evidenceTotal = numericMatches.length + currencyMatches.length + citationMatches.length * 2;
    const evidencePer100 = (evidenceTotal / wordCount) * 100;
    const evidenceScore = clampScore(Math.min(100, 30 + evidencePer100 * 11));

    // 4. Active vs. Passive Voice
    let passiveCount = 0;
    const passiveHits = [];
    sentences.forEach((sent, idx) => {
      const hit = isPassiveSentence(sent);
      if (hit) {
        passiveCount++;
        passiveHits.push({ idx, sent, hit });
      }
    });
    const passivePct = (passiveCount / sentCount) * 100;
    // <= 10% passive => near 100; penalize proportionally above 10%
    const voiceScore = clampScore(passivePct <= 10 ? 100 - passivePct * 0.6 : 94 - (passivePct - 10) * 1.9);

    // 5. Sentence Length Variety (Std Dev of sentence word counts)
    const sentLengths = sentences.map((s) => tokenizeWords(s).length);
    const meanLen = sentLengths.reduce((a, b) => a + b, 0) / sentCount;
    const variance = sentLengths.reduce((acc, n) => acc + Math.pow(n - meanLen, 2), 0) / sentCount;
    const stdDev = Math.sqrt(variance);
    let varietyScore;
    if (sentCount < 3) {
      varietyScore = 65;
    } else if (stdDev >= 5 && stdDev <= 13) {
      varietyScore = 96;
    } else if (stdDev < 5) {
      varietyScore = 55 + stdDev * 7;
    } else {
      varietyScore = 96 - (stdDev - 13) * 2.5;
    }
    varietyScore = clampScore(varietyScore);

    // 6. Conciseness (wordy phrases, hedges, >32-word sentences)
    const callouts = [];
    let wordyHits = 0;
    let hedgeHits = 0;
    let longSentHits = 0;

    lines.forEach((rawLine, lineIdx) => {
      const cleanLine = rawLine.trim().replace(/\*\*/g, '').replace(/__/g, '');
      if (!cleanLine || /^#{1,4}\s+/.test(cleanLine)) return;
      const lower = cleanLine.toLowerCase();
      for (const rule of WORDY_RULES) {
        if (lower.includes(rule.phrase)) {
          wordyHits++;
          callouts.push({
            line: lineIdx + 1,
            category: 'Conciseness',
            severity: 'warn',
            snippet: rule.phrase,
            suggestion: `Replace "${rule.phrase}" with "${rule.fix}".`
          });
        }
      }
      for (const hw of HEDGE_WORDS) {
        const rx = new RegExp(`\\b${hw}\\b`, 'i');
        if (rx.test(cleanLine)) {
          hedgeHits++;
          if (callouts.length < 40) {
            callouts.push({
              line: lineIdx + 1,
              category: 'Clarity',
              severity: 'info',
              snippet: hw,
              suggestion: `Consider removing hedge "${hw}" for stronger executive tone.`
            });
          }
        }
      }
    });

    passiveHits.forEach((p) => {
      callouts.push({
        line: p.idx + 1,
        category: 'Voice',
        severity: 'warn',
        snippet: p.hit.matched,
        suggestion: `Passive voice ("${p.hit.matched}") in: "${p.sent.slice(0, 75)}${p.sent.length > 75 ? '…' : ''}". Rewrite with an active subject.`
      });
    });

    sentences.forEach((sent, idx) => {
      const wc = tokenizeWords(sent).length;
      if (wc > 32) {
        longSentHits++;
        callouts.push({
          line: idx + 1,
          category: 'Readability',
          severity: 'warn',
          snippet: `${wc} words`,
          suggestion: `Split this ${wc}-word sentence: "${sent.slice(0, 70)}…"`
        });
      }
    });

    if (headingCount === 0 && wordCount > 120) {
      callouts.push({
        line: 1,
        category: 'Structure',
        severity: 'warn',
        snippet: 'No headings detected',
        suggestion: 'Add section headings (e.g., ## Overview, ## Key Metrics, ## Next Steps) to improve scannability.'
      });
    }
    if (evidencePer100 < 2 && wordCount > 80) {
      callouts.push({
        line: 1,
        category: 'Evidence',
        severity: 'info',
        snippet: `${evidencePer100.toFixed(1)} metrics / 100 words`,
        suggestion: 'Add quantitative figures, dates, percentages, or citations to strengthen credibility.'
      });
    }

    const penalty = wordyHits * 8 + hedgeHits * 2.5 + longSentHits * 5;
    const concisenessScore = clampScore(100 - Math.min(75, penalty * (120 / Math.max(120, wordCount))));

    const dimensions = [
      {
        key: 'clarity',
        label: 'Clarity & Readability',
        score: clarityScore,
        weight: 0.20,
        metric: `FRE ${Math.round(fre)} · FK Grade ${Math.max(1, fkGrade).toFixed(1)}`
      },
      {
        key: 'structure',
        label: 'Structure & Headings',
        score: structureScore,
        weight: 0.16,
        metric: `${headingCount} headings · ${bulletCount} bullets · ${paragraphs.length} paras`
      },
      {
        key: 'evidence',
        label: 'Evidence & Numeric Density',
        score: evidenceScore,
        weight: 0.18,
        metric: `${evidenceTotal} markers (${evidencePer100.toFixed(1)} / 100w)`
      },
      {
        key: 'voice',
        label: 'Active vs. Passive Voice',
        score: voiceScore,
        weight: 0.16,
        metric: `${Math.round(passivePct)}% passive (${passiveCount}/${sentCount} sent.)`
      },
      {
        key: 'variety',
        label: 'Sentence Length Variety',
        score: varietyScore,
        weight: 0.12,
        metric: `Mean ${meanLen.toFixed(1)}w · SD ${stdDev.toFixed(1)}w`
      },
      {
        key: 'conciseness',
        label: 'Conciseness',
        score: concisenessScore,
        weight: 0.18,
        metric: `${wordyHits} wordy · ${hedgeHits} hedges · ${longSentHits} long`
      }
    ];

    const overallScore = clampScore(
      dimensions.reduce((sum, d) => sum + d.score * d.weight, 0)
    );

    return {
      overallScore,
      grade: letterGrade(overallScore),
      wordCount,
      sentenceCount: sentCount,
      readingMinutes: Math.max(1, Math.round(wordCount / 220)),
      dimensions,
      callouts: callouts.slice(0, 35)
    };
  }

  function buildScoreRingSvg(score, grade) {
    const r = 46;
    const circ = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, Number(score) || 0));
    const dashOffset = circ * (1 - pct / 100);
    const color = pct >= 80 ? '#059669' : pct >= 60 ? '#d97706' : '#dc2626';
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="Overall score ${pct} out of 100, grade ${escXml(grade)}">`,
      `<circle cx="60" cy="60" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="11" />`,
      `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 60 60)" />`,
      `<text x="60" y="57" text-anchor="middle" fill="#0f172a" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="26" font-weight="800">${pct}</text>`,
      `<text x="60" y="77" text-anchor="middle" fill="${color}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="13" font-weight="700">Grade ${escXml(grade)}</text>`,
      `</svg>`
    ].join('');
  }

  /* -------------------- Styles (solid overlay, 100dvh, 40px+ targets, 16px mobile inputs) -------------------- */

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${OVERLAY_ID} {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100dvh;
        background: rgba(15, 23, 42, 0.72);
        z-index: 2147482900;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 12px;
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      }
      #${OVERLAY_ID}.${PREFIX}open { display: flex; }
      #${MODAL_ID} {
        width: 100%;
        max-width: 1040px;
        height: calc(100dvh - 24px);
        max-height: calc(100dvh - 24px);
        background: #ffffff;
        color: #0f172a;
        border-radius: 14px;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-sizing: border-box;
      }
      .${PREFIX}header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 16px;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
        flex-shrink: 0;
      }
      .${PREFIX}title {
        font-size: 16px;
        font-weight: 700;
        color: #0f172a;
        margin: 0;
      }
      .${PREFIX}subtitle {
        font-size: 12px;
        color: #64748b;
        margin: 2px 0 0 0;
      }
      .${PREFIX}tabs {
        display: flex;
        gap: 6px;
        padding: 8px 16px;
        border-bottom: 1px solid #e2e8f0;
        background: #ffffff;
        overflow-x: auto;
        flex-shrink: 0;
      }
      .${PREFIX}tab {
        min-height: 40px;
        padding: 8px 14px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #334155;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .${PREFIX}btn, .${PREFIX}tab, .${PREFIX}drill_face {
        touch-action: manipulation;
      }
      .${PREFIX}tab[aria-selected="true"] {
        background: #1d4ed8;
        border-color: #1d4ed8;
        color: #ffffff;
      }
      .${PREFIX}body {
        flex: 1;
        overflow-y: auto;
        padding: 14px 16px 24px 16px;
        box-sizing: border-box;
      }
      .${PREFIX}panel { display: none; }
      .${PREFIX}panel.${PREFIX}panel_active { display: block; }
      .${PREFIX}source_bar {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 14px;
        padding: 10px 12px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #f8fafc;
      }
      .${PREFIX}row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .${PREFIX}btn {
        min-height: 40px;
        min-width: 40px;
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        box-sizing: border-box;
      }
      .${PREFIX}btn:hover { background: #f1f5f9; }
      .${PREFIX}btn_primary {
        background: #1d4ed8;
        border-color: #1d4ed8;
        color: #ffffff;
      }
      .${PREFIX}btn_primary:hover { background: #1e40af; }
      .${PREFIX}btn_success {
        background: #059669;
        border-color: #059669;
        color: #ffffff;
      }
      .${PREFIX}btn_danger {
        background: #dc2626;
        border-color: #dc2626;
        color: #ffffff;
      }
      .${PREFIX}btn_warn {
        background: #d97706;
        border-color: #d97706;
        color: #ffffff;
      }
      .${PREFIX}input, .${PREFIX}textarea, .${PREFIX}select {
        font-size: 16px;
        line-height: 1.4;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        min-height: 40px;
        box-sizing: border-box;
        font-family: inherit;
      }
      .${PREFIX}textarea {
        width: 100%;
        min-height: 100px;
        resize: vertical;
      }
      .${PREFIX}card_grid {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 12px;
      }
      .${PREFIX}card_item {
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 10px 12px;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .${PREFIX}badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        background: #e2e8f0;
        color: #334155;
      }
      .${PREFIX}badge_cloze { background: #ede9fe; color: #5b21b6; }
      .${PREFIX}badge_definition { background: #dbeafe; color: #1e40af; }
      .${PREFIX}badge_bold { background: #fef3c7; color: #92400e; }
      .${PREFIX}badge_heading { background: #d1fae5; color: #065f46; }
      .${PREFIX}cloze_blank {
        display: inline-block;
        padding: 0 6px;
        border-radius: 4px;
        background: #ede9fe;
        color: #5b21b6;
        font-weight: 700;
      }
      .${PREFIX}cloze_reveal {
        padding: 0 4px;
        border-radius: 4px;
        background: #bbf7d0;
        color: #14532d;
        font-weight: 700;
      }
      .${PREFIX}drill_box {
        border: 2px solid #cbd5e1;
        border-radius: 12px;
        padding: 20px;
        background: #f8fafc;
        margin-top: 12px;
        text-align: center;
      }
      .${PREFIX}drill_face {
        min-height: 110px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 17px;
        line-height: 1.5;
        color: #0f172a;
        white-space: pre-wrap;
        padding: 12px;
        border-radius: 10px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        margin: 12px 0;
        cursor: pointer;
      }
      .${PREFIX}map_stage {
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        background: #f8fafc;
        overflow: hidden;
        margin-top: 12px;
      }
      .${PREFIX}map_stage svg {
        width: 100%;
        height: auto;
        display: block;
      }
      .${PREFIX}map_detail {
        margin-top: 10px;
        padding: 10px 12px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #f8fafc;
        font-size: 13px;
        color: #334155;
      }
      .${PREFIX}map_dim { opacity: 0.2; }
      .${PREFIX}rubric_top {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        align-items: center;
        padding: 14px;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        background: #f8fafc;
        margin-top: 10px;
      }
      .${PREFIX}dims {
        flex: 1;
        min-width: 240px;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px;
      }
      .${PREFIX}dim_card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 10px;
      }
      .${PREFIX}bar_track {
        height: 8px;
        border-radius: 999px;
        background: #e2e8f0;
        overflow: hidden;
        margin: 6px 0;
      }
      .${PREFIX}bar_fill {
        height: 100%;
        border-radius: 999px;
      }
      .${PREFIX}callout {
        border: 1px solid #e2e8f0;
        border-left: 4px solid #d97706;
        border-radius: 8px;
        padding: 8px 12px;
        background: #ffffff;
        font-size: 13px;
        line-height: 1.45;
      }
      .${PREFIX}callout[data-sev="info"] { border-left-color: #2563eb; }
      .${PREFIX}toast {
        position: fixed;
        bottom: 18px;
        left: 50%;
        transform: translateX(-50%) translateY(16px);
        background: #0f172a;
        color: #ffffff;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        opacity: 0;
        pointer-events: none;
        z-index: 2147483000;
        transition: opacity 0.18s ease, transform 0.18s ease;
        max-width: calc(100% - 24px);
        text-align: center;
      }
      .${PREFIX}toast.${PREFIX}toast_show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      @media (max-width: 640px) {
        #${OVERLAY_ID} { padding: 0; }
        #${MODAL_ID} {
          height: 100dvh;
          max-height: 100dvh;
          border-radius: 0;
        }
        .${PREFIX}input, .${PREFIX}textarea, .${PREFIX}select { font-size: 16px; width: 100%; }
      }
    `;
    document.head.appendChild(style);
  }

  /* -------------------- Modal UI -------------------- */

  function buildModal() {
    injectStyles();
    if (document.getElementById(OVERLAY_ID)) return;

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Study Engine: Anki Flashcards, Concept Map & Rubric Grader');

    overlay.innerHTML = `
      <div id="${MODAL_ID}">
        <div class="${PREFIX}header">
          <div>
            <h2 class="${PREFIX}title">Study Engine · Flashcards, Concept Map &amp; Rubric</h2>
            <p class="${PREFIX}subtitle">100% offline · Zero external CDN · Formula-safe Anki export</p>
          </div>
          <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_close" aria-label="Close Study Engine">✕ Close</button>
        </div>

        <div class="${PREFIX}tabs" role="tablist">
          <button type="button" class="${PREFIX}tab" role="tab" data-tab="flashcards" aria-selected="true">Anki Flashcards &amp; Drill</button>
          <button type="button" class="${PREFIX}tab" role="tab" data-tab="mindmap" aria-selected="false">Concept Map (SVG)</button>
          <button type="button" class="${PREFIX}tab" role="tab" data-tab="rubric" aria-selected="false">Rubric Grader</button>
        </div>

        <div class="${PREFIX}body">
          <div class="${PREFIX}source_bar">
            <div class="${PREFIX}row" style="justify-content:space-between;">
              <strong style="font-size:13px;">Source Text (from <code>#s3WordEditor</code> or pasted below)</strong>
              <div class="${PREFIX}row">
                <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_load_editor">Load #s3WordEditor</button>
                <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_load_sample">Load Sample</button>
                <button type="button" class="${PREFIX}btn ${PREFIX}btn_primary" id="${PREFIX}btn_run_all">Analyze All</button>
              </div>
            </div>
            <textarea id="${PREFIX}source_input" class="${PREFIX}textarea" placeholder="Paste Markdown, plain text, or load from #s3WordEditor..."></textarea>
          </div>

          <!-- Panel 1: Flashcards -->
          <section class="${PREFIX}panel ${PREFIX}panel_active" id="${PREFIX}panel_flashcards">
            <div class="${PREFIX}row" style="justify-content:space-between;">
              <div class="${PREFIX}row">
                <button type="button" class="${PREFIX}btn ${PREFIX}btn_primary" id="${PREFIX}btn_gen_cards">Generate Cards</button>
                <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_add_card">+ Blank Card</button>
                <button type="button" class="${PREFIX}btn ${PREFIX}btn_success" id="${PREFIX}btn_start_drill">Start Leitner Drill</button>
              </div>
              <div class="${PREFIX}row">
                <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_export_csv">Export Anki .csv</button>
                <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_export_tsv">Export Anki .tsv</button>
              </div>
            </div>

            <div id="${PREFIX}drill_container" style="display:none;"></div>

            <div class="${PREFIX}row" style="margin-top:12px;">
              <select id="${PREFIX}card_filter" class="${PREFIX}select" aria-label="Filter cards by type">
                <option value="all">All Types</option>
                <option value="definition">Definitions</option>
                <option value="cloze">Cloze {{c1::...}}</option>
                <option value="bold">Bold Terms</option>
                <option value="heading">Headings → Bullets</option>
              </select>
              <input type="search" id="${PREFIX}card_search" class="${PREFIX}input" style="flex:1;min-width:180px;" placeholder="Filter card text or tags..." />
              <span id="${PREFIX}card_count" style="font-size:12px;color:#64748b;font-weight:600;">0 cards</span>
            </div>

            <div id="${PREFIX}cards_list" class="${PREFIX}card_grid"></div>
          </section>

          <!-- Panel 2: Concept Map -->
          <section class="${PREFIX}panel" id="${PREFIX}panel_mindmap">
            <div class="${PREFIX}row" style="justify-content:space-between;">
              <div class="${PREFIX}row">
                <select id="${PREFIX}map_layout" class="${PREFIX}select" aria-label="Graph layout">
                  <option value="force">Force Layout</option>
                  <option value="radial">Radial Layout</option>
                </select>
                <select id="${PREFIX}map_max_nodes" class="${PREFIX}select" aria-label="Max keyphrases">
                  <option value="10">10 nodes</option>
                  <option value="14" selected>14 nodes</option>
                  <option value="18">18 nodes</option>
                  <option value="22">22 nodes</option>
                </select>
                <select id="${PREFIX}map_min_weight" class="${PREFIX}select" aria-label="Min edge weight">
                  <option value="1" selected>Min co-occur: 1</option>
                  <option value="2">Min co-occur: 2</option>
                </select>
                <button type="button" class="${PREFIX}btn ${PREFIX}btn_primary" id="${PREFIX}btn_build_map">Rebuild Map</button>
              </div>
              <div class="${PREFIX}row">
                <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_dl_svg">Download SVG</button>
                <button type="button" class="${PREFIX}btn ${PREFIX}btn_success" id="${PREFIX}btn_insert_svg">Insert into Word Studio</button>
              </div>
            </div>
            <div id="${PREFIX}map_stage" class="${PREFIX}map_stage"></div>
            <div id="${PREFIX}map_detail" class="${PREFIX}map_detail">Click any node in the graph to highlight its connections and inspect its co-occurrence context.</div>
          </section>

          <!-- Panel 3: Rubric Grader -->
          <section class="${PREFIX}panel" id="${PREFIX}panel_rubric">
            <div class="${PREFIX}row" style="justify-content:space-between;">
              <div class="${PREFIX}row">
                <button type="button" class="${PREFIX}btn ${PREFIX}btn_primary" id="${PREFIX}btn_grade_doc">Grade Document</button>
                <select id="${PREFIX}rubric_filter" class="${PREFIX}select" aria-label="Filter callouts">
                  <option value="all">All Callouts</option>
                  <option value="Conciseness">Conciseness</option>
                  <option value="Voice">Passive Voice</option>
                  <option value="Readability">Long Sentences</option>
                  <option value="Clarity">Clarity / Hedges</option>
                  <option value="Structure">Structure</option>
                  <option value="Evidence">Evidence</option>
                </select>
              </div>
              <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_copy_rubric">Copy Rubric Report</button>
            </div>
            <div id="${PREFIX}rubric_output"></div>
          </section>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    bindEvents(overlay);
  }

  function getActiveSourceInput() {
    const el = document.getElementById(`${PREFIX}source_input`);
    if (el && el.value.trim()) return el.value;
    const editor = getEditorPayload();
    return editor.html || editor.text || '';
  }

  function switchTab(tab) {
    state.activeTab = tab;
    const overlay = document.getElementById(OVERLAY_ID);
    if (!overlay) return;
    overlay.querySelectorAll(`.${PREFIX}tab`).forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.tab === tab ? 'true' : 'false');
    });
    overlay.querySelectorAll(`.${PREFIX}panel`).forEach((p) => {
      p.classList.toggle(`${PREFIX}panel_active`, p.id === `${PREFIX}panel_${tab}`);
    });
  }

  /* -------------------- Renderers -------------------- */

  function getFilteredCards() {
    const q = state.cardSearch.trim().toLowerCase();
    return state.cards.filter((c) => {
      if (state.cardFilter !== 'all' && c.type !== state.cardFilter) return false;
      if (q) {
        const hay = `${c.front} ${c.back} ${c.tags} ${c.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderCardsList() {
    const container = document.getElementById(`${PREFIX}cards_list`);
    const countEl = document.getElementById(`${PREFIX}card_count`);
    if (!container) return;
    const list = getFilteredCards();
    if (countEl) countEl.textContent = `${list.length} / ${state.cards.length} cards`;

    if (list.length === 0) {
      container.innerHTML = `<div style="padding:18px;text-align:center;color:#64748b;border:1px dashed #cbd5e1;border-radius:10px;">No flashcards match. Click <strong>Generate Cards</strong> or add a blank card.</div>`;
      return;
    }

    container.innerHTML = list.map((c) => `
      <div class="${PREFIX}card_item" data-card-id="${escHtml(c.id)}">
        <div class="${PREFIX}row" style="justify-content:space-between;">
          <div class="${PREFIX}row">
            <span class="${PREFIX}badge ${PREFIX}badge_${escHtml(c.type)}">${escHtml(c.type)}</span>
            <span class="${PREFIX}badge">Box ${Number(c.box) || 1}/5</span>
          </div>
          <button type="button" class="${PREFIX}btn" data-action="delete" data-id="${escHtml(c.id)}" aria-label="Delete card">Delete</button>
        </div>
        <label style="font-size:12px;font-weight:600;color:#475569;">Front
          <textarea class="${PREFIX}textarea" style="min-height:56px;margin-top:4px;" data-field="front" data-id="${escHtml(c.id)}">${escHtml(c.front)}</textarea>
        </label>
        <label style="font-size:12px;font-weight:600;color:#475569;">Back
          <textarea class="${PREFIX}textarea" style="min-height:56px;margin-top:4px;" data-field="back" data-id="${escHtml(c.id)}">${escHtml(c.back)}</textarea>
        </label>
        <label style="font-size:12px;font-weight:600;color:#475569;">Tags
          <input type="text" class="${PREFIX}input" style="width:100%;margin-top:4px;" data-field="tags" data-id="${escHtml(c.id)}" value="${escHtml(c.tags || '')}" />
        </label>
      </div>
    `).join('');
  }

  function renderDrill() {
    const box = document.getElementById(`${PREFIX}drill_container`);
    if (!box) return;
    if (!state.drill.active) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    const d = state.drill;
    const card = state.cards.find((c) => c.id === d.currentId);
    if (!card) {
      box.innerHTML = `
        <div class="${PREFIX}drill_box">
          <h3 style="margin:0 0 6px 0;">Session Complete</h3>
          <p style="margin:0 0 12px 0;color:#475569;font-size:14px;">
            Reviewed: <strong>${d.reviewed}</strong> · Again: <strong>${d.againCount}</strong> · Good: <strong>${d.goodCount}</strong> · Easy: <strong>${d.easyCount}</strong>
          </p>
          <button type="button" class="${PREFIX}btn ${PREFIX}btn_primary" id="${PREFIX}btn_end_drill">Close Drill</button>
        </div>
      `;
      const endBtn = document.getElementById(`${PREFIX}btn_end_drill`);
      if (endBtn) endBtn.onclick = () => { state.drill.active = false; renderDrill(); renderCardsList(); };
      return;
    }

    const faceHtml = card.type === 'cloze'
      ? formatClozeDisplay(card.front, d.revealed)
      : escHtml(d.revealed ? card.back : card.front);

    box.innerHTML = `
      <div class="${PREFIX}drill_box">
        <div class="${PREFIX}row" style="justify-content:space-between;font-size:12px;color:#475569;font-weight:600;">
          <span><span class="${PREFIX}badge ${PREFIX}badge_${escHtml(card.type)}">${escHtml(card.type)}</span> · Leitner Box ${Number(card.box) || 1}/5</span>
          <span>Remaining: ${d.queue.length + 1} · Done: ${d.reviewed}</span>
        </div>
        <div class="${PREFIX}drill_face" id="${PREFIX}drill_face" role="button" tabindex="0" aria-label="Flip flashcard">${faceHtml}</div>
        ${d.revealed ? `
          <div class="${PREFIX}row" style="justify-content:center;">
            <button type="button" class="${PREFIX}btn ${PREFIX}btn_danger" data-rate="again">Again (Box 1)</button>
            <button type="button" class="${PREFIX}btn ${PREFIX}btn_warn" data-rate="good">Good (+1 Box)</button>
            <button type="button" class="${PREFIX}btn ${PREFIX}btn_success" data-rate="easy">Easy (+2 Box)</button>
            <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_end_drill">Exit</button>
          </div>
        ` : `
          <div class="${PREFIX}row" style="justify-content:center;">
            <button type="button" class="${PREFIX}btn ${PREFIX}btn_primary" id="${PREFIX}btn_flip_card">Reveal Answer</button>
            <button type="button" class="${PREFIX}btn" id="${PREFIX}btn_end_drill">Exit</button>
          </div>
        `}
      </div>
    `;

    const flip = () => {
      state.drill.revealed = !state.drill.revealed;
      renderDrill();
    };
    const face = document.getElementById(`${PREFIX}drill_face`);
    if (face) {
      face.onclick = flip;
      face.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
    }
    const flipBtn = document.getElementById(`${PREFIX}btn_flip_card`);
    if (flipBtn) flipBtn.onclick = flip;
    const endBtn = document.getElementById(`${PREFIX}btn_end_drill`);
    if (endBtn) endBtn.onclick = () => { state.drill.active = false; renderDrill(); renderCardsList(); };

    box.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.onclick = () => {
        const rate = btn.dataset.rate;
        d.reviewed++;
        if (rate === 'again') {
          card.box = 1;
          d.againCount++;
          // Re-queue near the front
          const pos = Math.min(2, d.queue.length);
          d.queue.splice(pos, 0, card.id);
        } else if (rate === 'good') {
          card.box = Math.min(5, (card.box || 1) + 1);
          d.goodCount++;
        } else {
          card.box = Math.min(5, (card.box || 1) + 2);
          d.easyCount++;
        }
        d.currentId = d.queue.shift() || null;
        d.revealed = false;
        renderDrill();
      };
    });
  }

  function renderMap() {
    const stage = document.getElementById(`${PREFIX}map_stage`);
    const detail = document.getElementById(`${PREFIX}map_detail`);
    if (!stage) return;
    const res = state.map.lastResult;
    if (!res) {
      stage.innerHTML = `<div style="padding:24px;text-align:center;color:#64748b;">Click <strong>Rebuild Map</strong> to generate an offline SVG concept map.</div>`;
      return;
    }
    stage.innerHTML = res.svg;
    const svgEl = stage.querySelector('svg');
    if (!svgEl) return;

    function applyHighlight(nodeId) {
      state.map.selectedNodeId = nodeId;
      const connected = new Set();
      if (nodeId) connected.add(nodeId);
      svgEl.querySelectorAll(`.${PREFIX}map_edge`).forEach((edgeEl) => {
        const s = edgeEl.getAttribute('data-source');
        const t = edgeEl.getAttribute('data-target');
        const hit = !nodeId || s === nodeId || t === nodeId;
        edgeEl.classList.toggle(`${PREFIX}map_dim`, !hit);
        if (nodeId && hit) {
          connected.add(s);
          connected.add(t);
          edgeEl.setAttribute('stroke', '#1d4ed8');
        } else {
          edgeEl.setAttribute('stroke', '#64748b');
        }
      });
      svgEl.querySelectorAll(`.${PREFIX}map_node`).forEach((nodeEl) => {
        const id = nodeEl.getAttribute('data-node-id');
        nodeEl.classList.toggle(`${PREFIX}map_dim`, Boolean(nodeId) && !connected.has(id));
      });

      if (!detail) return;
      if (!nodeId) {
        detail.textContent = 'Click any node in the graph to highlight its connections and inspect its co-occurrence context.';
        return;
      }
      const node = res.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const neighbors = res.edges
        .filter((e) => e.source === nodeId || e.target === nodeId)
        .map((e) => {
          const otherId = e.source === nodeId ? e.target : e.source;
          const other = res.nodes.find((n) => n.id === otherId);
          return other ? `${other.label} (${e.weight})` : null;
        })
        .filter(Boolean);
      detail.innerHTML = `
        <div><strong>${escHtml(node.label)}</strong> · Frequency: <strong>${node.count}</strong> · TF Score: <strong>${node.score}</strong> · Connections: <strong>${neighbors.length}</strong></div>
        ${neighbors.length ? `<div style="margin-top:4px;">Linked terms: ${escHtml(neighbors.join(', '))}</div>` : ''}
        ${node.sample ? `<div style="margin-top:4px;color:#475569;font-style:italic;">"${escHtml(node.sample)}"</div>` : ''}
      `;
    }

    svgEl.addEventListener('click', (e) => {
      const nodeEl = e.target.closest(`.${PREFIX}map_node`);
      if (nodeEl) {
        const id = nodeEl.getAttribute('data-node-id');
        applyHighlight(state.map.selectedNodeId === id ? null : id);
      } else {
        applyHighlight(null);
      }
    });
    svgEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const nodeEl = e.target.closest(`.${PREFIX}map_node`);
        if (nodeEl) {
          e.preventDefault();
          const id = nodeEl.getAttribute('data-node-id');
          applyHighlight(state.map.selectedNodeId === id ? null : id);
        }
      }
    });
  }

  function renderRubric() {
    const out = document.getElementById(`${PREFIX}rubric_output`);
    if (!out) return;
    const res = state.rubric.lastResult;
    if (!res) {
      out.innerHTML = `<div style="padding:20px;text-align:center;color:#64748b;margin-top:12px;border:1px dashed #cbd5e1;border-radius:10px;">Click <strong>Grade Document</strong> to score your text across 6 rubric dimensions.</div>`;
      return;
    }

    const ring = buildScoreRingSvg(res.overallScore, res.grade);
    const dimsHtml = res.dimensions.map((d) => {
      const col = d.score >= 80 ? '#059669' : d.score >= 60 ? '#d97706' : '#dc2626';
      return `
        <div class="${PREFIX}dim_card">
          <div class="${PREFIX}row" style="justify-content:space-between;font-size:13px;">
            <strong>${escHtml(d.label)}</strong>
            <strong style="color:${col};">${d.score}/100</strong>
          </div>
          <div class="${PREFIX}bar_track"><div class="${PREFIX}bar_fill" style="width:${d.score}%;background:${col};"></div></div>
          <div style="font-size:11.5px;color:#64748b;">${escHtml(d.metric)}</div>
        </div>
      `;
    }).join('');

    const filteredCallouts = res.callouts.filter((c) => state.rubric.filter === 'all' || c.category === state.rubric.filter);
    const calloutsHtml = filteredCallouts.length
      ? filteredCallouts.map((c) => `
          <div class="${PREFIX}callout" data-sev="${escHtml(c.severity)}">
            <div class="${PREFIX}row" style="justify-content:space-between;margin-bottom:2px;">
              <strong><span class="${PREFIX}badge">${escHtml(c.category)}</span> Line/Sent #${c.line}</strong>
              <code style="font-size:12px;color:#475569;">${escHtml(c.snippet)}</code>
            </div>
            <div>${escHtml(c.suggestion)}</div>
          </div>
        `).join('')
      : `<div style="padding:12px;color:#059669;font-size:13px;font-weight:600;">No callouts in this category. Clean writing!</div>`;

    out.innerHTML = `
      <div class="${PREFIX}rubric_top">
        <div style="text-align:center;">
          ${ring}
          <div style="font-size:12px;color:#475569;font-weight:600;">${res.wordCount} words · ${res.sentenceCount} sent · ~${res.readingMinutes}m read</div>
        </div>
        <div class="${PREFIX}dims">${dimsHtml}</div>
      </div>
      <h3 style="margin:14px 0 8px 0;font-size:14px;">Line-Level Improvement Callouts (${filteredCallouts.length})</h3>
      <div class="${PREFIX}card_grid">${calloutsHtml}</div>
    `;
  }

  /* -------------------- Actions -------------------- */

  function runFlashcards() {
    const src = getActiveSourceInput();
    if (!src.trim()) {
      showToast('Paste text or load #s3WordEditor first.');
      return;
    }
    state.cards = generateFlashcards(src);
    state.drill.active = false;
    renderDrill();
    renderCardsList();
    showToast(`Generated ${state.cards.length} flashcard${state.cards.length === 1 ? '' : 's'}.`);
  }

  function runMap() {
    const src = getActiveSourceInput();
    const layoutEl = document.getElementById(`${PREFIX}map_layout`);
    const maxEl = document.getElementById(`${PREFIX}map_max_nodes`);
    const minEl = document.getElementById(`${PREFIX}map_min_weight`);
    state.map.layout = layoutEl ? layoutEl.value : state.map.layout;
    state.map.maxNodes = maxEl ? Number(maxEl.value) : state.map.maxNodes;
    state.map.minWeight = minEl ? Number(minEl.value) : state.map.minWeight;
    state.map.lastResult = buildConceptMapSvg(src, {
      layout: state.map.layout,
      maxNodes: state.map.maxNodes,
      minWeight: state.map.minWeight
    });
    state.map.selectedNodeId = null;
    renderMap();
  }

  function runRubric() {
    const src = getActiveSourceInput();
    state.rubric.lastResult = gradeDocumentRubric(src);
    renderRubric();
  }

  function bindEvents(overlay) {
    const closeBtn = document.getElementById(`${PREFIX}btn_close`);
    if (closeBtn) closeBtn.onclick = close;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains(`${PREFIX}open`)) {
        close();
      }
    });

    overlay.querySelectorAll(`.${PREFIX}tab`).forEach((btn) => {
      btn.onclick = () => {
        switchTab(btn.dataset.tab);
        if (btn.dataset.tab === 'mindmap' && !state.map.lastResult) runMap();
        if (btn.dataset.tab === 'rubric' && !state.rubric.lastResult) runRubric();
      };
    });

    const srcEl = document.getElementById(`${PREFIX}source_input`);
    document.getElementById(`${PREFIX}btn_load_editor`).onclick = () => {
      const ed = getEditorPayload();
      if (!ed.text && !ed.html) {
        showToast('No content found in #s3WordEditor.');
        return;
      }
      srcEl.value = htmlToMarkdownLike(ed.html || ed.text);
      showToast('Loaded active #s3WordEditor content.');
    };
    document.getElementById(`${PREFIX}btn_load_sample`).onclick = () => {
      srcEl.value = SAMPLE_DOC;
      showToast('Sample document loaded.');
    };
    document.getElementById(`${PREFIX}btn_run_all`).onclick = () => {
      if (!srcEl.value.trim()) srcEl.value = SAMPLE_DOC;
      runFlashcards();
      runMap();
      runRubric();
    };

    // Flashcards bindings
    document.getElementById(`${PREFIX}btn_gen_cards`).onclick = runFlashcards;
    document.getElementById(`${PREFIX}btn_add_card`).onclick = () => {
      state.cards.unshift({
        id: slugId('card', state.cards.length + 1),
        type: 'definition',
        front: 'New Question / Term',
        back: 'Answer / Definition',
        tags: 'custom',
        box: 1
      });
      renderCardsList();
    };
    document.getElementById(`${PREFIX}btn_start_drill`).onclick = () => {
      const list = getFilteredCards();
      if (list.length === 0) {
        showToast('Generate or add cards before starting drill.');
        return;
      }
      const ordered = [...list].sort((a, b) => (a.box || 1) - (b.box || 1)).map((c) => c.id);
      state.drill = {
        active: true,
        queue: ordered.slice(1),
        currentId: ordered[0],
        revealed: false,
        reviewed: 0,
        againCount: 0,
        goodCount: 0,
        easyCount: 0
      };
      renderDrill();
    };
    document.getElementById(`${PREFIX}btn_export_csv`).onclick = () => {
      if (state.cards.length === 0) { showToast('No cards to export.'); return; }
      const ok = triggerDownload('sds_anki_flashcards.csv', exportCardsCsv(state.cards), 'text/csv;charset=utf-8');
      showToast(ok ? `Exported ${state.cards.length} cards to Anki .csv` : 'CSV export failed.');
    };
    document.getElementById(`${PREFIX}btn_export_tsv`).onclick = () => {
      if (state.cards.length === 0) { showToast('No cards to export.'); return; }
      const ok = triggerDownload('sds_anki_flashcards.tsv', exportCardsTsv(state.cards), 'text/tab-separated-values;charset=utf-8');
      showToast(ok ? `Exported ${state.cards.length} cards to Anki .tsv` : 'TSV export failed.');
    };

    document.getElementById(`${PREFIX}card_filter`).onchange = (e) => {
      state.cardFilter = e.target.value;
      renderCardsList();
    };
    document.getElementById(`${PREFIX}card_search`).oninput = (e) => {
      state.cardSearch = e.target.value;
      renderCardsList();
    };

    const cardsList = document.getElementById(`${PREFIX}cards_list`);
    cardsList.addEventListener('input', (e) => {
      const id = e.target.dataset.id;
      const field = e.target.dataset.field;
      if (!id || !field) return;
      const card = state.cards.find((c) => c.id === id);
      if (card) card[field] = e.target.value;
    });
    cardsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="delete"]');
      if (!btn) return;
      const id = btn.dataset.id;
      state.cards = state.cards.filter((c) => c.id !== id);
      renderCardsList();
      showToast('Card removed.');
    });

    // Concept map bindings
    document.getElementById(`${PREFIX}btn_build_map`).onclick = runMap;
    document.getElementById(`${PREFIX}map_layout`).onchange = runMap;
    document.getElementById(`${PREFIX}map_max_nodes`).onchange = runMap;
    document.getElementById(`${PREFIX}map_min_weight`).onchange = runMap;
    document.getElementById(`${PREFIX}btn_dl_svg`).onclick = () => {
      if (!state.map.lastResult || !state.map.lastResult.svg) {
        runMap();
      }
      const ok = triggerDownload('sds_concept_map.svg', state.map.lastResult.svg, 'image/svg+xml;charset=utf-8');
      showToast(ok ? 'Downloaded sds_concept_map.svg' : 'SVG download failed.');
    };
    document.getElementById(`${PREFIX}btn_insert_svg`).onclick = () => {
      if (!state.map.lastResult || !state.map.lastResult.svg) runMap();
      const editor = document.querySelector(EDITOR_SELECTOR);
      if (!editor) {
        showToast('#s3WordEditor is not active. Use Download SVG instead.');
        return;
      }
      const svgStr = state.map.lastResult.svg;
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        let canvas = null;
        try {
          const natW = Math.max(320, img.naturalWidth || 900);
          const natH = Math.max(200, img.naturalHeight || 560);
          let outW = Math.min(1800, natW * 2);
          let outH = Math.min(1200, natH * 2);
          if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.clampSize === 'function') {
            const clamped = window.SDSCanvasGuard.clampSize(natW, natH, 2);
            if (clamped && clamped.width > 0 && clamped.height > 0) {
              outW = Math.floor(clamped.width);
              outH = Math.floor(clamped.height);
            }
          }
          canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.track === 'function') {
            try { window.SDSCanvasGuard.track('r4_study_map', canvas); } catch (_) {}
          }
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, 0, 0, outW, outH);
          const pngDataUrl = canvas.toDataURL('image/png');
          const fig = document.createElement('figure');
          fig.setAttribute('style', 'margin:16px 0;padding:8px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;');
          const imgEl = document.createElement('img');
          imgEl.src = pngDataUrl;
          imgEl.alt = 'Concept Map';
          imgEl.setAttribute('style', 'max-width:100%;height:auto;display:block;margin:0 auto;');
          fig.appendChild(imgEl);
          const cap = document.createElement('figcaption');
          cap.setAttribute('style', 'font-size:12px;color:#475569;text-align:center;margin-top:6px;');
          cap.textContent = `Concept Map (${state.map.lastResult.stats.nodeCount} keyphrases, ${state.map.lastResult.stats.edgeCount} edges)`;
          fig.appendChild(cap);
          editor.appendChild(fig);
          editor.dispatchEvent(new Event('input', { bubbles: true }));
          showToast('Concept map PNG inserted into #s3WordEditor.');
        } catch (_) {
          showToast('Could not rasterize concept map. Use Download SVG instead.');
        } finally {
          if (canvas) {
            if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.release === 'function') {
              try { window.SDSCanvasGuard.release('r4_study_map'); } catch (_) {}
            }
            try { canvas.width = 0; canvas.height = 0; } catch (_) {}
          }
          setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (_) {} }, 45000);
        }
      };
      img.onerror = () => {
        setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (_) {} }, 45000);
        showToast('Could not render SVG image. Use Download SVG instead.');
      };
      img.src = blobUrl;
    };

    // Rubric bindings
    document.getElementById(`${PREFIX}btn_grade_doc`).onclick = runRubric;
    document.getElementById(`${PREFIX}rubric_filter`).onchange = (e) => {
      state.rubric.filter = e.target.value;
      renderRubric();
    };
    document.getElementById(`${PREFIX}btn_copy_rubric`).onclick = () => {
      if (!state.rubric.lastResult) runRubric();
      const r = state.rubric.lastResult;
      const report = [
        `SDS Writing Rubric Report — Overall: ${r.overallScore}/100 (Grade ${r.grade})`,
        `Stats: ${r.wordCount} words, ${r.sentenceCount} sentences`,
        '',
        'Dimensions:',
        ...r.dimensions.map((d) => `- ${d.label}: ${d.score}/100 (${d.metric})`),
        '',
        'Callouts:',
        ...r.callouts.map((c) => `- [Line ${c.line} | ${c.category}] ${c.suggestion}`)
      ].join('\n');

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(report).then(
          () => showToast('Rubric report copied to clipboard.'),
          () => showToast('Clipboard permission denied; please copy manually.')
        );
      } else {
        showToast('Clipboard API unavailable in this browser.');
      }
    };
  }

  /* -------------------- Public API -------------------- */

  function open(tab) {
    buildModal();
    const overlay = document.getElementById(OVERLAY_ID);
    overlay.classList.add(`${PREFIX}open`);
    const targetTab = (tab === 'mindmap' || tab === 'rubric' || tab === 'flashcards') ? tab : state.activeTab;
    switchTab(targetTab);

    const srcEl = document.getElementById(`${PREFIX}source_input`);
    if (srcEl && !srcEl.value.trim()) {
      const ed = getEditorPayload();
      if (ed.html || ed.text) {
        srcEl.value = htmlToMarkdownLike(ed.html || ed.text);
      }
    }

    if (targetTab === 'flashcards') {
      if (state.cards.length === 0 && srcEl && srcEl.value.trim()) {
        state.cards = generateFlashcards(srcEl.value);
      }
      renderCardsList();
      renderDrill();
    } else if (targetTab === 'mindmap') {
      runMap();
    } else if (targetTab === 'rubric') {
      runRubric();
    }
  }

  function close() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (overlay) overlay.classList.remove(`${PREFIX}open`);
  }

  const api = {
    open,
    close,
    generateFlashcards,
    buildConceptMapSvg,
    gradeDocumentRubric
  };

  Object.defineProperty(api, '__initialized', { value: true, enumerable: false });
  window.__sdsR4AiStudy = api;

  if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
    window.SDSCmd.register({
      id: 'r4-open-ai-study',
      label: 'Study Engine: Anki Flashcards, Concept Map & Rubric Grader',
      category: 'AI & Writing',
      module: 'collab',
      keywords: 'anki flashcards cloze quiz concept map mind map graph rubric grader study',
      run: () => open('flashcards')
    });
  }
})();


/* === Wave 4 Pack: r4_07_collab_redline_compare_comments.js === */
(function () {
  'use strict';

  if (window.__sdsR4CollabRedline && typeof window.__sdsR4CollabRedline.open === 'function') {
    return;
  }

  const STORAGE_KEY = 'sds_r4_collab_redline_comments_v1';
  const META_KEY = 'r4CollabRedlineComments';
  const STYLE_ID = 'r4CRed_styles';
  const MODAL_ID = 'r4CRed_modal';
  const MAX_DP_CELLS = 250000;
  const BLOB_REVOKE_DELAY_MS = 60000;

  let _isOpen = false;
  let _activeTab = 'redline';
  let _commentFilter = 'all';
  let _baselineSource = 'paste';
  let _selectedDocIndex = -1;
  let _baselineText = '';
  let _currentDiff = null;
  let _comments = [];
  let _commentsLoaded = false;
  let _pendingConfirmKey = null;
  let _pendingConfirmTimer = null;
  let _replyTargetId = null;
  let _statusMsg = '';
  let _statusTone = 'info';
  let _statusTimer = null;
  let _cmdRegistered = false;
  let _modalEl = null;

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function csvCell(val) {
    let s = String(val == null ? '' : val);
    if (s.length && !/^[ \t]*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[ \t]*$/.test(s)) {
      if (/^[ \t\r\n]*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) {
        s = "'" + s;
      }
    }
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function genId(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatTs(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return String(iso);
    }
  }

  function setStatus(msg, tone) {
    _statusMsg = msg || '';
    _statusTone = tone || 'info';
    if (_statusTimer) clearTimeout(_statusTimer);
    renderStatus();
    if (_statusMsg) {
      _statusTimer = setTimeout(function () {
        _statusMsg = '';
        renderStatus();
      }, 4500);
    }
  }

  function renderStatus() {
    if (!_modalEl) return;
    const el = _modalEl.querySelector('#r4CRed_status');
    if (!el) return;
    if (!_statusMsg) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'r4CRed_status';
      return;
    }
    el.hidden = false;
    el.textContent = _statusMsg;
    el.className = 'r4CRed_status r4CRed_status_' + _statusTone;
  }

  function scheduleRevoke(url) {
    setTimeout(function () {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {
        /* ignore */
      }
    }, BLOB_REVOKE_DELAY_MS);
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1000);
    scheduleRevoke(url);
  }

  // ---- Editor Helpers ----

  function getEditorEl() {
    return document.getElementById('s3WordEditor');
  }

  function htmlToPlainText(html) {
    const normalized = String(html || '')
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, '\n');
    try {
      const parsed = new DOMParser().parseFromString(normalized, 'text/html');
      const txt = parsed && parsed.body ? (parsed.body.textContent || '') : '';
      return txt.replace(/\r\n/g, '\n');
    } catch (_) {
      return normalized.replace(/<[^>]*>/g, '').replace(/\r\n/g, '\n');
    }
  }

  function getEditorText() {
    const el = getEditorEl();
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      return String(el.value || '').replace(/\r\n/g, '\n');
    }
    return String(el.innerText != null ? el.innerText : (el.textContent || '')).replace(/\r\n/g, '\n');
  }

  function applyTextToEditor(text) {
    const el = getEditorEl();
    if (!el) {
      setStatus('Word editor (#s3WordEditor) not found on this page.', 'warn');
      return false;
    }
    const clean = String(text == null ? '' : text);
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      el.value = clean;
    } else {
      const lines = clean.replace(/\r\n/g, '\n').split('\n');
      el.innerHTML = lines
        .map(function (line) {
          return line.length ? '<p>' + esc(line) + '</p>' : '<p><br></p>';
        })
        .join('');
    }
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {
      const evt = document.createEvent('Event');
      evt.initEvent('input', true, true);
      el.dispatchEvent(evt);
    }
    try {
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) {
      /* ignore */
    }
    return true;
  }

  function getEditorSelection() {
    const el = getEditorEl();
    if (el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) {
      const start = el.selectionStart || 0;
      const end = el.selectionEnd || 0;
      if (end > start) {
        return String(el.value || '').slice(start, end).trim();
      }
    }
    try {
      const sel = window.getSelection ? window.getSelection() : null;
      if (sel && String(sel).trim()) {
        return String(sel).trim();
      }
    } catch (_) {
      /* ignore */
    }
    return '';
  }

  function getSavedDocs() {
    const state = window.__sdsWordState;
    if (!state || !state.docs) return [];
    const raw = state.docs;
    const list = Array.isArray(raw) ? raw : Object.keys(raw).map(function (k) {
      const item = raw[k];
      if (item && typeof item === 'object') {
        return Object.assign({ _key: k }, item);
      }
      return { id: k, title: k, content: String(item || '') };
    });
    return list.map(function (doc, idx) {
      if (typeof doc === 'string') {
        return { id: 'doc_' + idx, title: 'Document ' + (idx + 1), text: doc };
      }
      const title = doc.title || doc.name || doc.filename || doc.id || doc._key || ('Document ' + (idx + 1));
      let text = '';
      if (typeof doc.text === 'string') text = doc.text;
      else if (typeof doc.plainText === 'string') text = doc.plainText;
      else if (typeof doc.content === 'string') text = /<[a-z][\s\S]*>/i.test(doc.content) ? htmlToPlainText(doc.content) : doc.content;
      else if (typeof doc.html === 'string') text = htmlToPlainText(doc.html);
      else if (typeof doc.body === 'string') text = /<[a-z][\s\S]*>/i.test(doc.body) ? htmlToPlainText(doc.body) : doc.body;
      return {
        id: String(doc.id || doc._key || ('doc_' + idx)),
        title: String(title),
        text: text.replace(/\r\n/g, '\n')
      };
    });
  }

  // ---- Persistence (SDSStore 'meta', fallback localStorage) ----

  async function loadComments() {
    if (_commentsLoaded) return _comments;
    let loaded = null;
    let storeOk = false;

    if (window.SDSStore && typeof window.SDSStore.get === 'function') {
      try {
        const res = await window.SDSStore.get('meta', META_KEY);
        if (res && Array.isArray(res.comments)) {
          loaded = res.comments;
        } else if (Array.isArray(res)) {
          loaded = res;
        } else if (res && typeof res.value === 'string') {
          const parsed = JSON.parse(res.value);
          if (Array.isArray(parsed)) loaded = parsed;
        }
        storeOk = true;
      } catch (_) {
        storeOk = false;
      }
    }

    if (!storeOk && loaded === null) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) loaded = parsed;
        }
      } catch (_) {
        loaded = [];
      }
    }

    _comments = Array.isArray(loaded) ? loaded.map(normalizeComment) : [];
    _commentsLoaded = true;
    return _comments;
  }

  function normalizeComment(c) {
    return {
      id: c && c.id ? String(c.id) : genId('cmt'),
      quote: c && c.quote != null ? String(c.quote) : '',
      text: c && c.text != null ? String(c.text) : '',
      author: c && c.author ? String(c.author) : 'Reviewer',
      status: c && c.status === 'resolved' ? 'resolved' : 'open',
      createdAt: c && c.createdAt ? String(c.createdAt) : nowIso(),
      updatedAt: c && c.updatedAt ? String(c.updatedAt) : (c && c.createdAt ? String(c.createdAt) : nowIso()),
      replies: Array.isArray(c && c.replies)
        ? c.replies.map(function (r) {
            return {
              id: r && r.id ? String(r.id) : genId('rep'),
              author: r && r.author ? String(r.author) : 'Reviewer',
              text: r && r.text != null ? String(r.text) : '',
              createdAt: r && r.createdAt ? String(r.createdAt) : nowIso()
            };
          })
        : []
    };
  }

  async function saveComments() {
    let savedToStore = false;
    if (window.SDSStore) {
      try {
        if (typeof window.SDSStore.set === 'function') {
          await window.SDSStore.set('meta', META_KEY, { comments: _comments, updatedAt: nowIso() });
          savedToStore = true;
        } else if (typeof window.SDSStore.put === 'function') {
          await window.SDSStore.put('meta', { key: META_KEY, id: META_KEY, comments: _comments, updatedAt: nowIso() });
          savedToStore = true;
        }
      } catch (_) {
        savedToStore = false;
      }
    }
    if (!savedToStore) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(_comments));
      } catch (_) {
        /* ignore quota errors */
      }
    }
    return savedToStore;
  }

  // ---- Word-Level LCS Diff Engine (with DP cell cap fallback) ----

  function tokenizeWords(text) {
    const str = String(text == null ? '' : text).replace(/\r\n/g, '\n');
    if (!str.length) return [];
    const tokens = str.match(/\S+|\n+|[ \t]+/g);
    return tokens || [];
  }

  function lcsOps(a, b) {
    const n = a.length;
    const m = b.length;
    const dp = new Array(n + 1);
    for (let i = 0; i <= n; i++) {
      dp[i] = new Int32Array(m + 1);
    }
    for (let i = n - 1; i >= 0; i--) {
      const row = dp[i];
      const next = dp[i + 1];
      const ai = a[i];
      for (let j = m - 1; j >= 0; j--) {
        if (ai === b[j]) {
          row[j] = next[j + 1] + 1;
        } else {
          row[j] = next[j] >= row[j + 1] ? next[j] : row[j + 1];
        }
      }
    }
    const ops = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        ops.push({ type: 'eq', text: a[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', text: a[i] });
        i++;
      } else {
        ops.push({ type: 'ins', text: b[j] });
        j++;
      }
    }
    while (i < n) {
      ops.push({ type: 'del', text: a[i++] });
    }
    while (j < m) {
      ops.push({ type: 'ins', text: b[j++] });
    }
    return ops;
  }

  function fallbackGreedyOps(a, b) {
    const ops = [];
    let i = 0;
    let j = 0;
    const n = a.length;
    const m = b.length;
    const WINDOW = (n + m > 4000) ? 24 : 64;

    while (i < n && j < m) {
      if (a[i] === b[j]) {
        ops.push({ type: 'eq', text: a[i] });
        i++;
        j++;
        continue;
      }
      let bestShiftA = -1;
      let bestShiftB = -1;
      let bestDist = Infinity;

      const maxI = Math.min(n, i + WINDOW);
      const maxJ = Math.min(m, j + WINDOW);

      for (let di = 0; i + di < maxI; di++) {
        for (let dj = 0; j + dj < maxJ; dj++) {
          if (di === 0 && dj === 0) continue;
          if (di + dj >= bestDist) break;
          if (a[i + di] === b[j + dj]) {
            bestShiftA = di;
            bestShiftB = dj;
            bestDist = di + dj;
            break;
          }
        }
      }

      if (bestShiftA !== -1 && bestShiftB !== -1) {
        for (let k = 0; k < bestShiftA; k++) {
          ops.push({ type: 'del', text: a[i++] });
        }
        for (let k = 0; k < bestShiftB; k++) {
          ops.push({ type: 'ins', text: b[j++] });
        }
      } else {
        ops.push({ type: 'del', text: a[i++] });
        ops.push({ type: 'ins', text: b[j++] });
      }
    }
    while (i < n) ops.push({ type: 'del', text: a[i++] });
    while (j < m) ops.push({ type: 'ins', text: b[j++] });
    return ops;
  }

  function computeWordDiff(baselineText, currentText, options) {
    const opts = options || {};
    const maxCells = typeof opts.maxCells === 'number' && opts.maxCells > 0 ? opts.maxCells : MAX_DP_CELLS;
    const baseTokens = tokenizeWords(baselineText);
    const currTokens = tokenizeWords(currentText);

    // Trim common prefix and suffix to shrink DP table dramatically
    let prefixLen = 0;
    while (
      prefixLen < baseTokens.length &&
      prefixLen < currTokens.length &&
      baseTokens[prefixLen] === currTokens[prefixLen]
    ) {
      prefixLen++;
    }

    let suffixLen = 0;
    while (
      suffixLen < baseTokens.length - prefixLen &&
      suffixLen < currTokens.length - prefixLen &&
      baseTokens[baseTokens.length - 1 - suffixLen] === currTokens[currTokens.length - 1 - suffixLen]
    ) {
      suffixLen++;
    }

    const midA = baseTokens.slice(prefixLen, baseTokens.length - suffixLen);
    const midB = currTokens.slice(prefixLen, currTokens.length - suffixLen);
    const cellCount = midA.length * midB.length;

    let usedFallback = false;
    let midOps;
    if (midA.length === 0 && midB.length === 0) {
      midOps = [];
    } else if (cellCount <= maxCells) {
      midOps = lcsOps(midA, midB);
    } else {
      usedFallback = true;
      midOps = fallbackGreedyOps(midA, midB);
    }

    const allOps = [];
    for (let i = 0; i < prefixLen; i++) {
      allOps.push({ type: 'eq', text: baseTokens[i] });
    }
    for (let i = 0; i < midOps.length; i++) {
      allOps.push(midOps[i]);
    }
    for (let i = baseTokens.length - suffixLen; i < baseTokens.length; i++) {
      allOps.push({ type: 'eq', text: baseTokens[i] });
    }

    // Group into segments (equal strings + actionable change hunks)
    const segments = [];
    const hunks = [];
    let eqBuf = '';
    let delBuf = '';
    let insBuf = '';
    let hunkIndex = 0;

    function flushEq() {
      if (eqBuf) {
        segments.push({ type: 'eq', text: eqBuf });
        eqBuf = '';
      }
    }

    function flushHunk() {
      if (delBuf || insBuf) {
        const hunk = {
          id: 'hunk_' + (++hunkIndex),
          index: hunkIndex,
          delText: delBuf,
          insText: insBuf,
          status: 'pending'
        };
        hunks.push(hunk);
        segments.push({ type: 'hunk', hunkId: hunk.id });
        delBuf = '';
        insBuf = '';
      }
    }

    for (let i = 0; i < allOps.length; i++) {
      const op = allOps[i];
      if (op.type === 'eq') {
        flushHunk();
        eqBuf += op.text;
      } else if (op.type === 'del') {
        flushEq();
        delBuf += op.text;
      } else if (op.type === 'ins') {
        flushEq();
        insBuf += op.text;
      }
    }
    flushEq();
    flushHunk();

    const addedWords = allOps.filter(function (o) { return o.type === 'ins' && /\S/.test(o.text); }).length;
    const deletedWords = allOps.filter(function (o) { return o.type === 'del' && /\S/.test(o.text); }).length;

    return {
      algorithm: usedFallback ? 'windowed-fallback' : 'lcs-dp',
      dpCells: cellCount,
      maxCells: maxCells,
      segments: segments,
      hunks: hunks,
      ops: allOps,
      stats: {
        totalHunks: hunks.length,
        addedWords: addedWords,
        deletedWords: deletedWords
      },
      baselineText: String(baselineText == null ? '' : baselineText),
      currentText: String(currentText == null ? '' : currentText)
    };
  }

  function buildFinalizedText(diff) {
    if (!diff) return getEditorText();
    const hunkMap = {};
    diff.hunks.forEach(function (h) { hunkMap[h.id] = h; });
    return diff.segments
      .map(function (seg) {
        if (seg.type === 'eq') return seg.text;
        const h = hunkMap[seg.hunkId];
        if (!h) return '';
        // Pending or accepted: take proposed current text (insText).
        // Rejected: revert to baseline text (delText).
        return h.status === 'rejected' ? h.delText : h.insText;
      })
      .join('');
  }

  function getHunkCounts(diff) {
    const counts = { total: 0, pending: 0, accepted: 0, rejected: 0 };
    if (!diff || !diff.hunks) return counts;
    counts.total = diff.hunks.length;
    diff.hunks.forEach(function (h) {
      if (h.status === 'accepted') counts.accepted++;
      else if (h.status === 'rejected') counts.rejected++;
      else counts.pending++;
    });
    return counts;
  }

  function getCommentCounts() {
    const counts = { total: _comments.length, open: 0, resolved: 0, replies: 0 };
    _comments.forEach(function (c) {
      if (c.status === 'resolved') counts.resolved++;
      else counts.open++;
      counts.replies += Array.isArray(c.replies) ? c.replies.length : 0;
    });
    return counts;
  }

  // ---- Public API: Comments ----

  async function addComment(payload) {
    await loadComments();
    const input = payload && typeof payload === 'object' ? payload : { text: String(payload || '') };
    const text = String(input.text || '').trim();
    if (!text) {
      return null;
    }
    const comment = normalizeComment({
      id: genId('cmt'),
      quote: String(input.quote || '').trim(),
      text: text,
      author: String(input.author || 'Reviewer').trim() || 'Reviewer',
      status: 'open',
      createdAt: nowIso(),
      updatedAt: nowIso(),
      replies: []
    });
    _comments.unshift(comment);
    await saveComments();
    if (_isOpen) render();
    return comment;
  }

  async function addReply(commentId, text, author) {
    const body = String(text || '').trim();
    if (!body) return null;
    const c = _comments.find(function (item) { return item.id === commentId; });
    if (!c) return null;
    const reply = {
      id: genId('rep'),
      author: String(author || 'Reviewer').trim() || 'Reviewer',
      text: body,
      createdAt: nowIso()
    };
    c.replies.push(reply);
    c.updatedAt = nowIso();
    await saveComments();
    return reply;
  }

  async function toggleCommentStatus(commentId) {
    const c = _comments.find(function (item) { return item.id === commentId; });
    if (!c) return;
    c.status = c.status === 'resolved' ? 'open' : 'resolved';
    c.updatedAt = nowIso();
    await saveComments();
    render();
    setStatus(c.status === 'resolved' ? 'Comment marked resolved.' : 'Comment reopened.', 'ok');
  }

  async function deleteComment(commentId) {
    _comments = _comments.filter(function (item) { return item.id !== commentId; });
    await saveComments();
    render();
    setStatus('Comment deleted.', 'ok');
  }

  async function deleteReply(commentId, replyId) {
    const c = _comments.find(function (item) { return item.id === commentId; });
    if (!c) return;
    c.replies = c.replies.filter(function (r) { return r.id !== replyId; });
    c.updatedAt = nowIso();
    await saveComments();
    render();
    setStatus('Reply deleted.', 'ok');
  }

  // ---- Export Review Report (HTML / CSV) ----

  function buildReportHtml() {
    const diff = _currentDiff;
    const hc = getHunkCounts(diff);
    const cc = getCommentCounts();
    const generatedAt = formatTs(nowIso());

    let diffSection = '<p>No active redline comparison loaded.</p>';
    if (diff) {
      const hunkMap = {};
      diff.hunks.forEach(function (h) { hunkMap[h.id] = h; });
      const inlineHtml = diff.segments.map(function (seg) {
        if (seg.type === 'eq') return esc(seg.text);
        const h = hunkMap[seg.hunkId];
        if (!h) return '';
        let out = '';
        if (h.delText) out += '<del class="del">' + esc(h.delText) + '</del>';
        if (h.insText) out += '<ins class="ins">' + esc(h.insText) + '</ins>';
        return '<span class="hunk" data-status="' + esc(h.status) + '">' + out + ' <small>[' + esc(h.status) + ']</small></span>';
      }).join('');
      diffSection =
        '<p><strong>Algorithm:</strong> ' + esc(diff.algorithm) +
        ' &nbsp;|&nbsp; <strong>Hunks:</strong> ' + hc.total +
        ' (Pending: ' + hc.pending + ', Accepted: ' + hc.accepted + ', Rejected: ' + hc.rejected + ')</p>' +
        '<div class="diffbox">' + inlineHtml + '</div>';
    }

    const commentRows = _comments.length
      ? _comments.map(function (c) {
          const repliesHtml = c.replies.length
            ? '<ul>' + c.replies.map(function (r) {
                return '<li><strong>' + esc(r.author) + '</strong> (' + esc(formatTs(r.createdAt)) + '): ' + esc(r.text) + '</li>';
              }).join('') + '</ul>'
            : '';
          return '<div class="comment ' + esc(c.status) + '">' +
            '<div class="meta"><strong>' + esc(c.author) + '</strong> &middot; ' + esc(formatTs(c.createdAt)) +
            ' &middot; <span class="badge">' + esc(c.status.toUpperCase()) + '</span></div>' +
            (c.quote ? '<blockquote>&ldquo;' + esc(c.quote) + '&rdquo;</blockquote>' : '') +
            '<p>' + esc(c.text) + '</p>' +
            repliesHtml +
            '</div>';
        }).join('')
      : '<p>No review comments recorded.</p>';

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<title>SDS PDF Studio - Review Report</title>\n' +
      '<style>' +
      'body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#111827;line-height:1.5;}' +
      'h1,h2{margin:0 0 10px;} .sub{color:#4b5563;font-size:13px;margin-bottom:20px;}' +
      '.diffbox{white-space:pre-wrap;background:#f9fafb;border:1px solid #d1d5db;border-radius:8px;padding:14px;font-size:14px;}' +
      'ins.ins{background:#dcfce7;color:#166534;text-decoration:underline;}' +
      'del.del{background:#fee2e2;color:#991b1b;text-decoration:line-through;}' +
      '.comment{border:1px solid #d1d5db;border-left:4px solid #2563eb;border-radius:6px;padding:12px;margin:10px 0;}' +
      '.comment.resolved{border-left-color:#16a34a;opacity:.85;}' +
      '.meta{font-size:12px;color:#4b5563;margin-bottom:6px;}' +
      '.badge{font-weight:700;padding:1px 6px;border-radius:4px;background:#e5e7eb;color:#111827;}' +
      'blockquote{margin:6px 0;padding:6px 10px;background:#f3f4f6;border-left:3px solid #9ca3af;font-style:italic;}' +
      '</style>\n</head>\n<body>\n' +
      '<h1>SDS PDF Studio — Review Report</h1>\n' +
      '<div class="sub">Generated: ' + esc(generatedAt) + ' &nbsp;|&nbsp; Open Comments: ' + cc.open + ' &nbsp;|&nbsp; Resolved: ' + cc.resolved + '</div>\n' +
      '<h2>Word-Level Redline Summary</h2>\n' + diffSection + '\n' +
      '<h2>Threaded Review Comments (' + cc.total + ')</h2>\n' + commentRows + '\n' +
      '</body>\n</html>';
  }

  function buildReportCsv() {
    const header = ['Type', 'ID', 'ParentID', 'Status', 'Author', 'Timestamp', 'QuoteOrDeleted', 'TextOrInserted'];
    const rows = [header];

    if (_currentDiff && _currentDiff.hunks) {
      _currentDiff.hunks.forEach(function (h) {
        rows.push([
          'RedlineHunk',
          h.id,
          '',
          h.status,
          '',
          '',
          h.delText,
          h.insText
        ]);
      });
    }

    _comments.forEach(function (c) {
      rows.push([
        'Comment',
        c.id,
        '',
        c.status,
        c.author,
        c.createdAt,
        c.quote,
        c.text
      ]);
      (c.replies || []).forEach(function (r) {
        rows.push([
          'Reply',
          r.id,
          c.id,
          c.status,
          r.author,
          r.createdAt,
          '',
          r.text
        ]);
      });
    });

    return rows.map(function (r) {
      return r.map(csvCell).join(',');
    }).join('\r\n');
  }

  function exportReviewReport(format) {
    const fmt = String(format || 'html').toLowerCase() === 'csv' ? 'csv' : 'html';
    const stamp = new Date().toISOString().slice(0, 10);
    if (fmt === 'csv') {
      const csv = buildReportCsv();
      triggerDownload(csv, 'sds-review-report-' + stamp + '.csv', 'text/csv;charset=utf-8');
      setStatus('Exported review report as CSV.', 'ok');
      return csv;
    }
    const html = buildReportHtml();
    triggerDownload(html, 'sds-review-report-' + stamp + '.html', 'text/html;charset=utf-8');
    setStatus('Exported review report as HTML.', 'ok');
    return html;
  }

  // ---- Two-Click Inline Confirm (Zero window.confirm) ----

  function armConfirm(key, onConfirmed) {
    if (_pendingConfirmKey === key) {
      _pendingConfirmKey = null;
      if (_pendingConfirmTimer) clearTimeout(_pendingConfirmTimer);
      onConfirmed();
      return;
    }
    _pendingConfirmKey = key;
    if (_pendingConfirmTimer) clearTimeout(_pendingConfirmTimer);
    _pendingConfirmTimer = setTimeout(function () {
      _pendingConfirmKey = null;
      if (_isOpen) render();
    }, 5000);
    render();
  }

  // ---- Styles (Zero backdrop-filter, 100dvh, no 100vw, 40px+ tap targets, 16px inputs) ----

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.72);padding:12px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}',
      '#' + MODAL_ID + '[hidden]{display:none;}',
      '.r4CRed_dialog{width:100%;max-width:980px;max-height:100dvh;height:min(92dvh,860px);background:#ffffff;color:#0f172a;border-radius:14px;border:1px solid #cbd5e1;box-shadow:0 20px 50px rgba(0,0,0,0.32);display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;}',
      '.r4CRed_header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#0f172a;color:#f8fafc;flex-shrink:0;}',
      '.r4CRed_titleWrap{min-width:0;}',
      '.r4CRed_title{margin:0;font-size:17px;font-weight:700;line-height:1.25;}',
      '.r4CRed_subtitle{margin:2px 0 0;font-size:12px;color:#cbd5e1;}',
      '.r4CRed_closeBtn{min-width:44px;min-height:44px;border:1px solid #475569;border-radius:8px;background:#1e293b;color:#f8fafc;font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
      '.r4CRed_closeBtn:hover{background:#334155;}',
      '.r4CRed_tabs{display:flex;gap:6px;padding:8px 16px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;overflow-x:auto;flex-shrink:0;}',
      '.r4CRed_tab{min-height:42px;padding:0 14px;border:1px solid transparent;border-radius:8px;background:transparent;color:#334155;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;}',
      '.r4CRed_tab[aria-selected="true"]{background:#ffffff;color:#0f172a;border-color:#94a3b8;box-shadow:0 1px 2px rgba(0,0,0,0.06);}',
      '.r4CRed_pill{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;font-size:11px;font-weight:700;background:#e2e8f0;color:#1e293b;}',
      '.r4CRed_pillWarn{background:#fef3c7;color:#92400e;}',
      '.r4CRed_status{margin:10px 16px 0;padding:10px 12px;border-radius:8px;font-size:13px;font-weight:500;flex-shrink:0;}',
      '.r4CRed_status_info{background:#eff6ff;color:#1e40af;border:1px solid #bfdbfe;}',
      '.r4CRed_status_ok{background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;}',
      '.r4CRed_status_warn{background:#fffbeb;color:#92400e;border:1px solid #fde68a;}',
      '.r4CRed_body{flex:1 1 auto;overflow-y:auto;padding:14px 16px 20px;box-sizing:border-box;}',
      '.r4CRed_card{border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin-bottom:12px;background:#ffffff;}',
      '.r4CRed_row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.r4CRed_rowBetween{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;}',
      '.r4CRed_label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.02em;}',
      '.r4CRed_input,.r4CRed_select,.r4CRed_textarea{width:100%;box-sizing:border-box;font-size:16px;padding:10px 12px;border:1px solid #94a3b8;border-radius:8px;color:#0f172a;background:#ffffff;font-family:inherit;}',
      '.r4CRed_textarea{min-height:92px;resize:vertical;line-height:1.45;}',
      '.r4CRed_btn{min-height:42px;padding:0 14px;border-radius:8px;border:1px solid #94a3b8;background:#ffffff;color:#0f172a;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;}',
      '.r4CRed_btn:hover{background:#f1f5f9;}',
      '.r4CRed_btnPrimary{background:#1d4ed8;border-color:#1e40af;color:#ffffff;}',
      '.r4CRed_btnPrimary:hover{background:#1e40af;}',
      '.r4CRed_btnSuccess{background:#15803d;border-color:#166534;color:#ffffff;}',
      '.r4CRed_btnSuccess:hover{background:#166534;}',
      '.r4CRed_btnDanger{background:#b91c1c;border-color:#991b1b;color:#ffffff;}',
      '.r4CRed_btnDanger:hover{background:#991b1b;}',
      '.r4CRed_btnWarn{background:#d97706;border-color:#b45309;color:#ffffff;}',
      '.r4CRed_btnSm{min-height:40px;padding:0 10px;font-size:13px;}',
      '.r4CRed_btnActive{background:#0f172a;border-color:#0f172a;color:#ffffff;}',
      '.r4CRed_diffSurface{white-space:pre-wrap;word-break:break-word;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px;font-size:15px;line-height:1.6;}',
      '.r4CRed_ins{background:#dcfce7;color:#14532d;text-decoration:underline;border-radius:3px;padding:0 2px;}',
      '.r4CRed_del{background:#fee2e2;color:#7f1d1d;text-decoration:line-through;border-radius:3px;padding:0 2px;}',
      '.r4CRed_hunkChip{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px;margin:2px 2px;padding:2px 6px;border-radius:6px;border:1px dashed #64748b;background:#ffffff;vertical-align:baseline;}',
      '.r4CRed_hunkChip_accepted{border-color:#16a34a;border-style:solid;background:#f0fdf4;}',
      '.r4CRed_hunkChip_rejected{border-color:#dc2626;border-style:solid;background:#fef2f2;}',
      '.r4CRed_hunkList{display:flex;flex-direction:column;gap:8px;margin-top:10px;}',
      '.r4CRed_hunkCard{border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;}',
      '.r4CRed_hunkCard_accepted{border-left:4px solid #16a34a;background:#f0fdf4;}',
      '.r4CRed_hunkCard_rejected{border-left:4px solid #dc2626;background:#fef2f2;}',
      '.r4CRed_hunkCard_pending{border-left:4px solid #d97706;}',
      '.r4CRed_hunkText{font-size:14px;line-height:1.5;margin:6px 0;white-space:pre-wrap;word-break:break-word;}',
      '.r4CRed_commentCard{border:1px solid #cbd5e1;border-left:4px solid #2563eb;border-radius:8px;padding:12px;margin-bottom:10px;background:#ffffff;}',
      '.r4CRed_commentCard_resolved{border-left-color:#16a34a;background:#f8fafc;}',
      '.r4CRed_commentQuote{margin:6px 0;padding:8px 10px;border-left:3px solid #94a3b8;background:#f1f5f9;font-style:italic;font-size:14px;color:#334155;border-radius:0 6px 6px 0;}',
      '.r4CRed_commentBody{margin:6px 0;font-size:15px;line-height:1.45;white-space:pre-wrap;word-break:break-word;}',
      '.r4CRed_replies{margin:10px 0 0 16px;padding-left:12px;border-left:2px solid #cbd5e1;display:flex;flex-direction:column;gap:8px;}',
      '.r4CRed_replyItem{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:14px;}',
      '.r4CRed_meta{font-size:12px;color:#475569;}',
      '.r4CRed_statGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:12px;}',
      '.r4CRed_statBox{border:1px solid #cbd5e1;border-radius:8px;padding:12px;background:#f8fafc;text-align:center;}',
      '.r4CRed_statNum{font-size:26px;font-weight:800;line-height:1.1;color:#0f172a;}',
      '.r4CRed_statLbl{font-size:12px;font-weight:600;color:#475569;margin-top:4px;}',
      '.r4CRed_muted{color:#64748b;font-size:13px;}',
      '.r4CRed_badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.03em;background:#e2e8f0;color:#1e293b;}',
      '.r4CRed_badgeOpen{background:#dbeafe;color:#1e40af;}',
      '.r4CRed_badgeResolved{background:#dcfce7;color:#166534;}',
      '.r4CRed_badgePending{background:#fef3c7;color:#92400e;}',
      '.r4CRed_badgeRejected{background:#fee2e2;color:#991b1b;}',
      '.r4CRed_footer{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 16px;background:#f8fafc;border-top:1px solid #cbd5e1;flex-shrink:0;}',
      '@media (max-width:640px){#' + MODAL_ID + '{padding:0;}.r4CRed_dialog{height:100dvh;max-height:100dvh;border-radius:0;border:none;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  // ---- Modal Rendering ----

  function ensureModal() {
    if (_modalEl && document.body.contains(_modalEl)) return _modalEl;
    injectStyles();
    const wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.hidden = true;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Review Hub: Word-Level Redline Diff and Threaded Comments');
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) close();
    });
    document.body.appendChild(wrap);
    _modalEl = wrap;
    return wrap;
  }

  function renderRedlineTab() {
    const docs = getSavedDocs();
    const currText = getEditorText();
    const diff = _currentDiff;
    const hc = getHunkCounts(diff);

    const docOptions = docs.length
      ? docs.map(function (d, idx) {
          const sel = idx === _selectedDocIndex ? ' selected' : '';
          return '<option value="' + idx + '"' + sel + '>' + esc(d.title) + '</option>';
        }).join('')
      : '<option value="-1">No saved docs in __sdsWordState.docs</option>';

    let diffSection = '';
    if (!diff) {
      diffSection = '<div class="r4CRed_card"><p class="r4CRed_muted" style="margin:0;">Enter or choose a baseline document above, then click <strong>Compare Redline</strong> to generate a word-level LCS diff against <code>#s3WordEditor</code>.</p></div>';
    } else if (diff.hunks.length === 0) {
      diffSection = '<div class="r4CRed_card"><p style="margin:0;color:#166534;font-weight:600;">No differences detected. Baseline matches current editor text.</p></div>';
    } else {
      const hunkMap = {};
      diff.hunks.forEach(function (h) { hunkMap[h.id] = h; });

      const inlineMarkup = diff.segments.map(function (seg) {
        if (seg.type === 'eq') return esc(seg.text);
        const h = hunkMap[seg.hunkId];
        if (!h) return '';
        let body = '';
        if (h.status === 'accepted') {
          body = '<ins class="r4CRed_ins">' + esc(h.insText || '(deleted)') + '</ins>';
        } else if (h.status === 'rejected') {
          body = '<del class="r4CRed_del">' + esc(h.delText || '(omitted)') + '</del>';
        } else {
          if (h.delText) body += '<del class="r4CRed_del">' + esc(h.delText) + '</del>';
          if (h.insText) body += '<ins class="r4CRed_ins">' + esc(h.insText) + '</ins>';
        }
        return '<span class="r4CRed_hunkChip r4CRed_hunkChip_' + esc(h.status) + '" title="Change #' + h.index + ' (' + esc(h.status) + ')">' + body + '</span>';
      }).join('');

      const hunkCards = diff.hunks.map(function (h) {
        const badgeClass = h.status === 'accepted'
          ? 'r4CRed_badgeResolved'
          : (h.status === 'rejected' ? 'r4CRed_badgeRejected' : 'r4CRed_badgePending');
        return '<div class="r4CRed_hunkCard r4CRed_hunkCard_' + esc(h.status) + '">' +
          '<div class="r4CRed_rowBetween">' +
          '<div class="r4CRed_row"><strong>Change #' + h.index + '</strong> <span class="r4CRed_badge ' + badgeClass + '">' + esc(h.status) + '</span></div>' +
          '<div class="r4CRed_row">' +
          '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (h.status === 'accepted' ? 'r4CRed_btnSuccess' : '') + '" data-r4cred-act="accept-hunk" data-hunk-id="' + esc(h.id) + '">Accept</button>' +
          '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (h.status === 'rejected' ? 'r4CRed_btnDanger' : '') + '" data-r4cred-act="reject-hunk" data-hunk-id="' + esc(h.id) + '">Reject</button>' +
          '</div>' +
          '</div>' +
          '<div class="r4CRed_hunkText">' +
          (h.delText ? '<del class="r4CRed_del">' + esc(h.delText) + '</del> ' : '') +
          (h.insText ? '<ins class="r4CRed_ins">' + esc(h.insText) + '</ins>' : '') +
          '</div>' +
          '</div>';
      }).join('');

      diffSection =
        '<div class="r4CRed_card">' +
        '<div class="r4CRed_rowBetween" style="margin-bottom:8px;">' +
        '<div class="r4CRed_meta">' +
        '<strong>' + hc.total + '</strong> hunks &middot; ' +
        'Pending: <strong>' + hc.pending + '</strong> &middot; ' +
        'Accepted: <strong>' + hc.accepted + '</strong> &middot; ' +
        'Rejected: <strong>' + hc.rejected + '</strong> &middot; ' +
        'Engine: <code>' + esc(diff.algorithm) + '</code>' +
        (diff.algorithm === 'windowed-fallback' ? ' (DP cell cap applied)' : '') +
        '</div>' +
        '<div class="r4CRed_row">' +
        '<button type="button" class="r4CRed_btn r4CRed_btnSm r4CRed_btnSuccess" data-r4cred-act="accept-all">Accept All</button>' +
        '<button type="button" class="r4CRed_btn r4CRed_btnSm r4CRed_btnDanger" data-r4cred-act="reject-all">Reject All</button>' +
        '<button type="button" class="r4CRed_btn r4CRed_btnSm r4CRed_btnPrimary" data-r4cred-act="apply-editor">Apply Finalized Text to Word Editor</button>' +
        '</div>' +
        '</div>' +
        '<div class="r4CRed_label">Inline Word-Level Redline</div>' +
        '<div class="r4CRed_diffSurface">' + inlineMarkup + '</div>' +
        '<div class="r4CRed_label" style="margin-top:12px;">Change Hunks</div>' +
        '<div class="r4CRed_hunkList">' + hunkCards + '</div>' +
        '</div>';
    }

    return '' +
      '<div class="r4CRed_card">' +
      '<div class="r4CRed_rowBetween" style="margin-bottom:8px;">' +
      '<div class="r4CRed_row">' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (_baselineSource === 'paste' ? 'r4CRed_btnActive' : '') + '" data-r4cred-act="src-paste">Paste Baseline</button>' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (_baselineSource === 'doc' ? 'r4CRed_btnActive' : '') + '" data-r4cred-act="src-doc">Saved Doc (' + docs.length + ')</button>' +
      '</div>' +
      '<span class="r4CRed_meta">Current editor length: ' + currText.length + ' chars</span>' +
      '</div>' +
      (_baselineSource === 'doc'
        ? '<label class="r4CRed_label" for="r4CRed_docSelect">Select Saved Document Baseline</label>' +
          '<select id="r4CRed_docSelect" class="r4CRed_select" style="margin-bottom:8px;">' + docOptions + '</select>'
        : '<label class="r4CRed_label" for="r4CRed_baselineInput">Baseline Text</label>' +
          '<textarea id="r4CRed_baselineInput" class="r4CRed_textarea" placeholder="Paste the original/baseline text to compare against #s3WordEditor...">' + esc(_baselineText) + '</textarea>') +
      '<div class="r4CRed_row" style="margin-top:8px;">' +
      '<button type="button" class="r4CRed_btn r4CRed_btnPrimary" data-r4cred-act="run-diff">Compare Redline</button>' +
      '<button type="button" class="r4CRed_btn" data-r4cred-act="load-curr-baseline">Copy Current as Baseline</button>' +
      '</div>' +
      '</div>' +
      diffSection;
  }

  function renderCommentsTab() {
    const cc = getCommentCounts();
    const filtered = _comments.filter(function (c) {
      if (_commentFilter === 'open') return c.status === 'open';
      if (_commentFilter === 'resolved') return c.status === 'resolved';
      return true;
    });

    const listHtml = filtered.length
      ? filtered.map(function (c) {
          const isDelArmed = _pendingConfirmKey === ('del-cmt:' + c.id);
          const repliesHtml = c.replies.length
            ? '<div class="r4CRed_replies">' + c.replies.map(function (r) {
                const isRepArmed = _pendingConfirmKey === ('del-rep:' + c.id + ':' + r.id);
                return '<div class="r4CRed_replyItem">' +
                  '<div class="r4CRed_rowBetween">' +
                  '<span class="r4CRed_meta"><strong>' + esc(r.author) + '</strong> &middot; ' + esc(formatTs(r.createdAt)) + '</span>' +
                  '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (isRepArmed ? 'r4CRed_btnDanger' : '') + '" data-r4cred-act="delete-reply" data-cmt-id="' + esc(c.id) + '" data-rep-id="' + esc(r.id) + '">' + (isRepArmed ? 'Confirm Delete' : 'Delete') + '</button>' +
                  '</div>' +
                  '<div style="margin-top:4px;white-space:pre-wrap;">' + esc(r.text) + '</div>' +
                  '</div>';
              }).join('') + '</div>'
            : '';

          const replyForm = _replyTargetId === c.id
            ? '<div style="margin-top:10px;padding:10px;background:#f1f5f9;border-radius:8px;">' +
              '<label class="r4CRed_label" for="r4CRed_replyAuthor">Reply Author</label>' +
              '<input id="r4CRed_replyAuthor" class="r4CRed_input" type="text" value="Reviewer" style="margin-bottom:6px;">' +
              '<label class="r4CRed_label" for="r4CRed_replyText">Reply</label>' +
              '<textarea id="r4CRed_replyText" class="r4CRed_textarea" placeholder="Write a reply..."></textarea>' +
              '<div class="r4CRed_row" style="margin-top:6px;">' +
              '<button type="button" class="r4CRed_btn r4CRed_btnSm r4CRed_btnPrimary" data-r4cred-act="submit-reply" data-cmt-id="' + esc(c.id) + '">Post Reply</button>' +
              '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="cancel-reply">Cancel</button>' +
              '</div></div>'
            : '';

          return '<div class="r4CRed_commentCard r4CRed_commentCard_' + esc(c.status) + '">' +
            '<div class="r4CRed_rowBetween">' +
            '<div class="r4CRed_row">' +
            '<strong>' + esc(c.author) + '</strong>' +
            '<span class="r4CRed_badge ' + (c.status === 'resolved' ? 'r4CRed_badgeResolved' : 'r4CRed_badgeOpen') + '">' + esc(c.status) + '</span>' +
            '<span class="r4CRed_meta">' + esc(formatTs(c.createdAt)) + '</span>' +
            '</div>' +
            '<div class="r4CRed_row">' +
            '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="open-reply" data-cmt-id="' + esc(c.id) + '">Reply</button>' +
            '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="toggle-resolve" data-cmt-id="' + esc(c.id) + '">' + (c.status === 'resolved' ? 'Reopen' : 'Resolve') + '</button>' +
            '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (isDelArmed ? 'r4CRed_btnDanger' : '') + '" data-r4cred-act="delete-comment" data-cmt-id="' + esc(c.id) + '">' + (isDelArmed ? 'Confirm Delete' : 'Delete') + '</button>' +
            '</div>' +
            '</div>' +
            (c.quote ? '<div class="r4CRed_commentQuote">&ldquo;' + esc(c.quote) + '&rdquo;</div>' : '') +
            '<div class="r4CRed_commentBody">' + esc(c.text) + '</div>' +
            repliesHtml +
            replyForm +
            '</div>';
        }).join('')
      : '<div class="r4CRed_card"><p class="r4CRed_muted" style="margin:0;">No comments match the selected filter.</p></div>';

    return '' +
      '<div class="r4CRed_card">' +
      '<div class="r4CRed_rowBetween" style="margin-bottom:8px;">' +
      '<strong>New Review Comment</strong>' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="grab-selection">Use Selected Text</button>' +
      '</div>' +
      '<label class="r4CRed_label" for="r4CRed_cmtQuote">Anchored Quote (optional)</label>' +
      '<input id="r4CRed_cmtQuote" class="r4CRed_input" type="text" placeholder="Quoted passage from document..." style="margin-bottom:8px;">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-bottom:8px;">' +
      '<div><label class="r4CRed_label" for="r4CRed_cmtAuthor">Author</label>' +
      '<input id="r4CRed_cmtAuthor" class="r4CRed_input" type="text" value="Reviewer"></div>' +
      '</div>' +
      '<label class="r4CRed_label" for="r4CRed_cmtBody">Comment</label>' +
      '<textarea id="r4CRed_cmtBody" class="r4CRed_textarea" placeholder="Add a review note, question, or requested edit..."></textarea>' +
      '<div class="r4CRed_row" style="margin-top:8px;">' +
      '<button type="button" class="r4CRed_btn r4CRed_btnPrimary" data-r4cred-act="add-comment">Add Comment</button>' +
      '</div>' +
      '</div>' +
      '<div class="r4CRed_rowBetween" style="margin-bottom:10px;">' +
      '<div class="r4CRed_row">' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (_commentFilter === 'all' ? 'r4CRed_btnActive' : '') + '" data-r4cred-act="filter-all">All (' + cc.total + ')</button>' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (_commentFilter === 'open' ? 'r4CRed_btnActive' : '') + '" data-r4cred-act="filter-open">Open (' + cc.open + ')</button>' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm ' + (_commentFilter === 'resolved' ? 'r4CRed_btnActive' : '') + '" data-r4cred-act="filter-resolved">Resolved (' + cc.resolved + ')</button>' +
      '</div>' +
      '<div class="r4CRed_row">' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="export-html">Export Report (HTML)</button>' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="export-csv">Export Report (CSV)</button>' +
      '</div>' +
      '</div>' +
      listHtml;
  }

  function renderFinalizeTab() {
    const hc = getHunkCounts(_currentDiff);
    const cc = getCommentCounts();
    const cleanText = buildFinalizedText(_currentDiff);
    const ready = hc.pending === 0 && cc.open === 0;
    const isStripArmed = _pendingConfirmKey === 'strip-finalize';

    return '' +
      '<div class="r4CRed_statGrid">' +
      '<div class="r4CRed_statBox"><div class="r4CRed_statNum">' + hc.pending + '</div><div class="r4CRed_statLbl">Pending Redlines</div></div>' +
      '<div class="r4CRed_statBox"><div class="r4CRed_statNum">' + cc.open + '</div><div class="r4CRed_statLbl">Open Comments</div></div>' +
      '<div class="r4CRed_statBox"><div class="r4CRed_statNum">' + (hc.accepted + hc.rejected) + '</div><div class="r4CRed_statLbl">Resolved Hunks</div></div>' +
      '<div class="r4CRed_statBox"><div class="r4CRed_statNum">' + cc.resolved + '</div><div class="r4CRed_statLbl">Resolved Comments</div></div>' +
      '</div>' +
      '<div class="r4CRed_card" style="border-left:4px solid ' + (ready ? '#16a34a' : '#d97706') + ';">' +
      '<div style="font-weight:700;margin-bottom:4px;color:' + (ready ? '#166534' : '#92400e') + ';">' +
      (ready ? 'Ready for Client Handover' : 'Pending Review Items Remaining') +
      '</div>' +
      '<p class="r4CRed_muted" style="margin:0;">' +
      (ready
        ? 'Zero pending redlines and zero open comments remain. Stripping review metadata will apply clean text to #s3WordEditor and clear stored comment metadata.'
        : 'There are still ' + hc.pending + ' pending redline hunk(s) and ' + cc.open + ' open comment(s). You can still finalize and strip review metadata if approved for handover.') +
      '</p>' +
      '<div class="r4CRed_row" style="margin-top:10px;">' +
      '<button type="button" class="r4CRed_btn ' + (isStripArmed ? 'r4CRed_btnDanger' : 'r4CRed_btnSuccess') + '" data-r4cred-act="strip-finalize">' +
      (isStripArmed ? 'Confirm: Strip Metadata & Finalize' : 'Strip Review Metadata & Finalize') +
      '</button>' +
      '<button type="button" class="r4CRed_btn" data-r4cred-act="copy-clean">Copy Clean Text</button>' +
      '<button type="button" class="r4CRed_btn" data-r4cred-act="download-clean">Download Clean (.txt)</button>' +
      '</div>' +
      '</div>' +
      '<div class="r4CRed_card">' +
      '<div class="r4CRed_label">Clean Handover Text Preview</div>' +
      '<div class="r4CRed_diffSurface">' + esc(cleanText || '(empty document)') + '</div>' +
      '</div>';
  }

  function render() {
    const wrap = ensureModal();
    const hc = getHunkCounts(_currentDiff);
    const cc = getCommentCounts();

    let bodyHtml = '';
    if (_activeTab === 'comments') bodyHtml = renderCommentsTab();
    else if (_activeTab === 'finalize') bodyHtml = renderFinalizeTab();
    else bodyHtml = renderRedlineTab();

    wrap.innerHTML = '' +
      '<div class="r4CRed_dialog">' +
      '<div class="r4CRed_header">' +
      '<div class="r4CRed_titleWrap">' +
      '<h2 class="r4CRed_title">Review Hub: Redline &amp; Comments</h2>' +
      '<div class="r4CRed_subtitle">Word-level LCS diff, threaded review comments, and clean client handover</div>' +
      '</div>' +
      '<button type="button" class="r4CRed_closeBtn" data-r4cred-act="close" aria-label="Close Review Hub">&times;</button>' +
      '</div>' +
      '<div class="r4CRed_tabs" role="tablist">' +
      '<button type="button" class="r4CRed_tab" role="tab" aria-selected="' + (_activeTab === 'redline') + '" data-r4cred-act="tab-redline">Redline Compare <span class="r4CRed_pill ' + (hc.pending ? 'r4CRed_pillWarn' : '') + '">' + hc.pending + '</span></button>' +
      '<button type="button" class="r4CRed_tab" role="tab" aria-selected="' + (_activeTab === 'comments') + '" data-r4cred-act="tab-comments">Comments <span class="r4CRed_pill ' + (cc.open ? 'r4CRed_pillWarn' : '') + '">' + cc.open + '</span></button>' +
      '<button type="button" class="r4CRed_tab" role="tab" aria-selected="' + (_activeTab === 'finalize') + '" data-r4cred-act="tab-finalize">Clean Finalize</button>' +
      '</div>' +
      '<div id="r4CRed_status" class="r4CRed_status" hidden></div>' +
      '<div class="r4CRed_body">' + bodyHtml + '</div>' +
      '<div class="r4CRed_footer">' +
      '<span class="r4CRed_meta">Offline-ready &middot; SDSStore meta persistence</span>' +
      '<div class="r4CRed_row">' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="export-html">Export HTML</button>' +
      '<button type="button" class="r4CRed_btn r4CRed_btnSm" data-r4cred-act="export-csv">Export CSV</button>' +
      '</div>' +
      '</div>' +
      '</div>';

    renderStatus();
    bindEvents();
  }

  function bindEvents() {
    if (!_modalEl) return;

    const baselineInput = _modalEl.querySelector('#r4CRed_baselineInput');
    if (baselineInput) {
      baselineInput.addEventListener('input', function () {
        _baselineText = baselineInput.value;
      });
    }

    const docSelect = _modalEl.querySelector('#r4CRed_docSelect');
    if (docSelect) {
      docSelect.addEventListener('change', function () {
        _selectedDocIndex = parseInt(docSelect.value, 10);
      });
    }

    const actionEls = _modalEl.querySelectorAll('[data-r4cred-act]');
    actionEls.forEach(function (el) {
      el.addEventListener('click', function () {
        handleAction(el.getAttribute('data-r4cred-act'), el);
      });
    });
  }

  function handleAction(act, el) {
    switch (act) {
      case 'close':
        close();
        break;
      case 'tab-redline':
        _activeTab = 'redline';
        render();
        break;
      case 'tab-comments':
        _activeTab = 'comments';
        render();
        break;
      case 'tab-finalize':
        _activeTab = 'finalize';
        render();
        break;
      case 'src-paste':
        _baselineSource = 'paste';
        render();
        break;
      case 'src-doc':
        _baselineSource = 'doc';
        render();
        break;
      case 'load-curr-baseline':
        _baselineText = getEditorText();
        _baselineSource = 'paste';
        render();
        setStatus('Copied current #s3WordEditor text as baseline.', 'ok');
        break;
      case 'run-diff': {
        let base = _baselineText;
        if (_baselineSource === 'doc') {
          const docs = getSavedDocs();
          const idx = _selectedDocIndex >= 0 ? _selectedDocIndex : 0;
          if (docs[idx]) {
            base = docs[idx].text;
            _selectedDocIndex = idx;
          } else {
            setStatus('No saved document selected in __sdsWordState.docs.', 'warn');
            return;
          }
        }
        const curr = getEditorText();
        _currentDiff = computeWordDiff(base, curr);
        render();
        if (_currentDiff.algorithm === 'windowed-fallback') {
          setStatus('Large document detected: used fast windowed diff fallback to prevent freezing.', 'info');
        } else {
          setStatus('Compared baseline vs. editor: ' + _currentDiff.stats.totalHunks + ' change hunk(s) found.', 'ok');
        }
        break;
      }
      case 'accept-hunk': {
        const hid = el.getAttribute('data-hunk-id');
        if (_currentDiff) {
          const h = _currentDiff.hunks.find(function (item) { return item.id === hid; });
          if (h) {
            h.status = 'accepted';
            render();
          }
        }
        break;
      }
      case 'reject-hunk': {
        const hid = el.getAttribute('data-hunk-id');
        if (_currentDiff) {
          const h = _currentDiff.hunks.find(function (item) { return item.id === hid; });
          if (h) {
            h.status = 'rejected';
            render();
          }
        }
        break;
      }
      case 'accept-all':
        if (_currentDiff) {
          _currentDiff.hunks.forEach(function (h) { h.status = 'accepted'; });
          render();
          setStatus('Accepted all redline hunks.', 'ok');
        }
        break;
      case 'reject-all':
        if (_currentDiff) {
          _currentDiff.hunks.forEach(function (h) { h.status = 'rejected'; });
          render();
          setStatus('Rejected all redline hunks (reverted to baseline).', 'ok');
        }
        break;
      case 'apply-editor': {
        const finalText = buildFinalizedText(_currentDiff);
        if (applyTextToEditor(finalText)) {
          setStatus('Applied finalized text to #s3WordEditor.', 'ok');
        }
        break;
      }
      case 'grab-selection': {
        const sel = getEditorSelection();
        const quoteInput = _modalEl && _modalEl.querySelector('#r4CRed_cmtQuote');
        if (sel && quoteInput) {
          quoteInput.value = sel;
          setStatus('Captured selected text as anchor quote.', 'ok');
        } else {
          setStatus('No text selected. Highlight text in the editor first or type a quote.', 'warn');
        }
        break;
      }
      case 'add-comment': {
        const quoteEl = _modalEl.querySelector('#r4CRed_cmtQuote');
        const authorEl = _modalEl.querySelector('#r4CRed_cmtAuthor');
        const bodyEl = _modalEl.querySelector('#r4CRed_cmtBody');
        const body = bodyEl ? bodyEl.value.trim() : '';
        if (!body) {
          setStatus('Please enter a comment before submitting.', 'warn');
          return;
        }
        addComment({
          quote: quoteEl ? quoteEl.value : '',
          author: authorEl ? authorEl.value : 'Reviewer',
          text: body
        }).then(function () {
          setStatus('Comment added and saved.', 'ok');
        });
        break;
      }
      case 'open-reply':
        _replyTargetId = el.getAttribute('data-cmt-id');
        render();
        break;
      case 'cancel-reply':
        _replyTargetId = null;
        render();
        break;
      case 'submit-reply': {
        const cmtId = el.getAttribute('data-cmt-id');
        const rAuthor = _modalEl.querySelector('#r4CRed_replyAuthor');
        const rText = _modalEl.querySelector('#r4CRed_replyText');
        const text = rText ? rText.value.trim() : '';
        if (!text) {
          setStatus('Please enter a reply.', 'warn');
          return;
        }
        addReply(cmtId, text, rAuthor ? rAuthor.value : 'Reviewer').then(function () {
          _replyTargetId = null;
          render();
          setStatus('Reply posted.', 'ok');
        });
        break;
      }
      case 'toggle-resolve':
        toggleCommentStatus(el.getAttribute('data-cmt-id'));
        break;
      case 'delete-comment': {
        const cmtId = el.getAttribute('data-cmt-id');
        armConfirm('del-cmt:' + cmtId, function () {
          deleteComment(cmtId);
        });
        break;
      }
      case 'delete-reply': {
        const cmtId = el.getAttribute('data-cmt-id');
        const repId = el.getAttribute('data-rep-id');
        armConfirm('del-rep:' + cmtId + ':' + repId, function () {
          deleteReply(cmtId, repId);
        });
        break;
      }
      case 'filter-all':
        _commentFilter = 'all';
        render();
        break;
      case 'filter-open':
        _commentFilter = 'open';
        render();
        break;
      case 'filter-resolved':
        _commentFilter = 'resolved';
        render();
        break;
      case 'export-html':
        exportReviewReport('html');
        break;
      case 'export-csv':
        exportReviewReport('csv');
        break;
      case 'strip-finalize':
        armConfirm('strip-finalize', function () {
          const hasHunks = !!(_currentDiff && Array.isArray(_currentDiff.hunks) && _currentDiff.hunks.length > 0);
          let applied = false;
          if (hasHunks) {
            const clean = buildFinalizedText(_currentDiff);
            applied = applyTextToEditor(clean);
          }
          _currentDiff = null;
          _comments = [];
          saveComments().then(function () {
            render();
            setStatus(
              hasHunks
                ? (applied ? 'Review metadata stripped and clean finalized text applied to #s3WordEditor.' : 'Review metadata stripped (editor #s3WordEditor not present to update).')
                : 'Review metadata and comments stripped (active document HTML preserved).',
              'ok'
            );
          });
        });
        break;
      case 'copy-clean': {
        const clean = buildFinalizedText(_currentDiff);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(clean).then(function () {
            setStatus('Clean handover text copied to clipboard.', 'ok');
          }).catch(function () {
            setStatus('Could not copy automatically. Select text in preview below.', 'warn');
          });
        } else {
          setStatus('Clipboard API unavailable. Select text in preview below.', 'warn');
        }
        break;
      }
      case 'download-clean': {
        const clean = buildFinalizedText(_currentDiff);
        const stamp = new Date().toISOString().slice(0, 10);
        triggerDownload(clean, 'sds-clean-handover-' + stamp + '.txt', 'text/plain;charset=utf-8');
        setStatus('Clean handover file downloaded.', 'ok');
        break;
      }
      default:
        break;
    }
  }

  function onKeyDown(e) {
    if (!_isOpen) return;
    if (e.key === 'Escape') {
      close();
    }
  }

  // ---- Open / Close ----

  function open(tab) {
    if (tab === 'comments' || tab === 'finalize' || tab === 'redline') {
      _activeTab = tab;
    } else if (!_activeTab) {
      _activeTab = 'redline';
    }
    const wrap = ensureModal();
    wrap.hidden = false;
    _isOpen = true;
    document.addEventListener('keydown', onKeyDown);
    loadComments().then(function () {
      if (_isOpen) render();
    });
    render();
  }

  function close() {
    _isOpen = false;
    _replyTargetId = null;
    _pendingConfirmKey = null;
    if (_pendingConfirmTimer) clearTimeout(_pendingConfirmTimer);
    document.removeEventListener('keydown', onKeyDown);
    if (_modalEl) _modalEl.hidden = true;
  }

  // ---- Command Registration ----

  function registerCommand() {
    if (_cmdRegistered) return true;
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      window.SDSCmd.register({ id: 'r4-open-collab-redline', label: 'Review Hub: Word-Level Redline Diff & Threaded Comments', category: 'Collab & Audit', module: 'collab', keywords: 'redline track changes compare accept reject comments review threads finalize', run: () => open('redline') });
      _cmdRegistered = true;
      return true;
    }
    return false;
  }

  if (!registerCommand()) {
    let tries = 0;
    const retry = setInterval(function () {
      tries++;
      if (registerCommand() || tries >= 20) {
        clearInterval(retry);
      }
    }, 500);
  }

  // ---- Public Export ----

  window.__sdsR4CollabRedline = {
    open: open,
    close: close,
    computeWordDiff: computeWordDiff,
    addComment: addComment,
    exportReviewReport: exportReviewReport
  };
})();

/* ===== WAVE 5 PACK: r5_06_ai_exam_research_workbench.js ===== */
/* ============================================================================
 * SDS PDF Studio — Wave 5 Pack #6: AI Exam & Research Workbench
 * Target module: modules/collab-suite.js (module: 'collab')
 * Command ID:    r5-open-ai-examlab
 * Global API:    window.__sdsR5AiExamLab
 * CSS prefix:    r5AExm_
 *
 * 5 Large Engines (100% offline NLP/heuristics):
 *   1. Cornell Notes Auto-Formatter
 *   2. Cloze-Deletion Quiz Builder (+ Anki {{c1::...}} TSV export)
 *   3. Spaced-Repetition SM-2 Scheduler (SDSStore + localStorage fallback)
 *   4. Key-Term Extractor & Definition Card Generator (TF-IDF + patterns)
 *   5. Multi-Doc Synthesis Comparator (Jaccard/Cosine + shared/unique + outline)
 *
 * 15 Small Atomic Study & Writing Quick Actions:
 *   1. ELI5 Sentence Simplifier
 *   2. Passive-to-Active Voice Highlighter & Suggester
 *   3. Bullet List -> Flowing Prose Paragraphs
 *   4. Flowing Prose -> Structured Bullet Points
 *   5. Acronym Extractor & Expansion Table
 *   6. Reading Time & Flesch-Kincaid Grade Badge generator
 *   7. Extract All Numbers, Dates & Formulas list
 *   8. Extract All Questions (?) into a Review Checklist
 *   9. Generate 5-Question Quick Viva / Oral Prompt list
 *  10. Strip Filler Words
 *  11. Highlight Weak / Hedging Language
 *  12. Keyword Density Top-15 Frequency Bar
 *  13. One-Click Citation Needed ([citation needed]) detector
 *  14. Generate Markdown Study Cheat-Sheet (45s Blob download)
 *  15. Push Generated Notes cleanly into #s3WordEditor
 * ============================================================================ */
(function () {
  'use strict';

  const PREFIX = 'r5AExm_';
  const CMD_ID = 'r5-open-ai-examlab';
  const STORAGE_KEY_DECK = 'r5AExm_sm2_deck_v1';
  const BLOB_REVOKE_MS = 45000;
  const DAY_MS = 86400000;
  const MODAL_ID = PREFIX + 'modal';
  const STYLE_ID = PREFIX + 'style';

  const STOPWORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for',
    'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after',
    'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under',
    'again', 'further', 'once', 'here', 'there', 'where', 'why', 'how', 'all', 'any', 'both',
    'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
    'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should',
    'now', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'having', 'do', 'does', 'did', 'doing', 'this', 'that', 'these', 'those', 'it', 'its',
    'they', 'them', 'their', 'we', 'us', 'our', 'you', 'your', 'he', 'him', 'his', 'she',
    'her', 'i', 'me', 'my', 'as', 'of', 'which', 'who', 'whom', 'what', 'while', 'also',
    'may', 'might', 'must', 'could', 'would', 'shall', 'because', 'since', 'until', 'though',
    'although', 'however', 'therefore', 'thus', 'hence', 'such', 'like', 'well', 'even',
    'many', 'much', 'one', 'two', 'three', 'first', 'second', 'third', 'using', 'used', 'use'
  ]);

  const FILLER_PATTERNS = [
    { re: /\bin order to\b/gi, replace: 'to', label: 'in order to' },
    { re: /\bdue to the fact that\b/gi, replace: 'because', label: 'due to the fact that' },
    { re: /\bat this point in time\b/gi, replace: 'now', label: 'at this point in time' },
    { re: /\bfor the purpose of\b/gi, replace: 'for', label: 'for the purpose of' },
    { re: /\bit is important to note that\s+/gi, replace: '', label: 'it is important to note that' },
    { re: /\bbasically,?\s*/gi, replace: '', label: 'basically' },
    { re: /\bactually,?\s*/gi, replace: '', label: 'actually' },
    { re: /\bliterally\s+/gi, replace: '', label: 'literally' },
    { re: /\bvery\s+/gi, replace: '', label: 'very' },
    { re: /\breally\s+/gi, replace: '', label: 'really' },
    { re: /\bjust\s+/gi, replace: '', label: 'just' },
    { re: /\bquite\s+/gi, replace: '', label: 'quite' },
    { re: /\bsort of\s+/gi, replace: '', label: 'sort of' },
    { re: /\bkind of\s+/gi, replace: '', label: 'kind of' },
    { re: /\bessentially,?\s*/gi, replace: '', label: 'essentially' },
    { re: /\bpractically\s+/gi, replace: '', label: 'practically' },
    { re: /\btotally\s+/gi, replace: '', label: 'totally' },
    { re: /\babsolutely\s+/gi, replace: '', label: 'absolutely' },
    { re: /\bin my opinion,?\s*/gi, replace: '', label: 'in my opinion' }
  ];

  const HEDGING_WORDS = [
    'maybe', 'perhaps', 'possibly', 'probably', 'somewhat', 'slightly', 'might',
    'could', 'seem', 'seems', 'seemed', 'appear', 'appears', 'appeared', 'apparently',
    'arguably', 'relatively', 'largely', 'mostly', 'roughly', 'approximately',
    'tend to', 'tends to', 'suggests', 'indicates', 'supposedly', 'presumably',
    'kind of', 'sort of', 'unlikely', 'likely'
  ];

  const JARGON_MAP = {
    utilize: 'use',
    leverage: 'use',
    paradigm: 'model',
    methodology: 'method',
    subsequently: 'then',
    consequently: 'so',
    nevertheless: 'still',
    furthermore: 'also',
    moreover: 'also',
    notwithstanding: 'despite',
    facilitate: 'help',
    implement: 'do / build',
    demonstrate: 'show',
    approximately: 'about',
    sufficient: 'enough',
    commence: 'start',
    terminate: 'end',
    prior: 'before',
    ubiquitous: 'everywhere',
    amortize: 'spread cost over time',
    stochastic: 'random',
    deterministic: 'predictable',
    heuristic: 'rule of thumb',
    orthogonal: 'independent / right-angled',
    isotropic: 'same in all directions',
    equilibrium: 'balance',
    homologous: 'similar in structure',
    epistemology: 'theory of knowledge',
    empirical: 'based on observation'
  };

  /* ------------------------------------------------------------------------
   * Utility & Safety Helpers
   * ---------------------------------------------------------------------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function htmlToPlainText(html) {
    if (!html) return '';
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(String(html), 'text/html');
      return (doc.body && doc.body.textContent) ? doc.body.textContent.replace(/\u00a0/g, ' ') : '';
    } catch (_e) {
      return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }

  function csvSafeCell(value) {
    const s = String(value == null ? '' : value);
    // Exempt plain negative numbers such as -42, -3.14, -.5
    const isPlainNegativeNumber = /^\s*-\d*(?:\.\d+)?\s*$/.test(s) && /\d/.test(s);
    if (!isPlainNegativeNumber && /^[\s]*[=+\-@\t\r]/.test(s)) {
      return "'" + s;
    }
    return s;
  }

  function toCsvLine(cells) {
    return cells.map((c) => {
      const safe = csvSafeCell(c).replace(/"/g, '""');
      return '"' + safe + '"';
    }).join(',');
  }

  function toTsvLine(cells) {
    return cells.map((c) => {
      return csvSafeCell(c).replace(/[\t\r\n]+/g, ' ');
    }).join('\t');
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (_e) { /* noop */ }
    }, BLOB_REVOKE_MS);
  }

  function splitSentences(text) {
    const cleaned = String(text || '').replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    const parts = cleaned.match(/[^.!?\n]+(?:[.!?]+|$)/g) || [cleaned];
    return parts.map((s) => s.trim()).filter(Boolean);
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\-']+/g, ' ')
      .split(/\s+/)
      .map((t) => t.replace(/^[-']+|[-']+$/g, ''))
      .filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
  }

  function countSyllables(word) {
    let w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    w = w.replace(/^y/, '');
    const m = w.match(/[aeiouy]{1,2}/g);
    return m ? Math.max(1, m.length) : 1;
  }

  function uid(prefix) {
    return (prefix || 'c_') + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  /* ------------------------------------------------------------------------
   * SDSStore persistence with localStorage fallback
   * ---------------------------------------------------------------------- */
  async function storeGet(key, fallbackVal) {
    try {
      if (window.SDSStore && typeof window.SDSStore.get === 'function') {
        const rec = await window.SDSStore.get('meta', key);
        if (rec !== undefined && rec !== null) {
          return (typeof rec === 'object' && 'value' in rec) ? rec.value : rec;
        }
      }
    } catch (_e) { /* fall through to localStorage */ }
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (_e) { /* noop */ }
    return fallbackVal;
  }

  async function storePut(key, value) {
    let saved = false;
    try {
      if (window.SDSStore && typeof window.SDSStore.put === 'function') {
        await window.SDSStore.put('meta', { key, value });
        saved = true;
      }
    } catch (_e) { /* fall through to localStorage */ }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      saved = true;
    } catch (_e) { /* noop */ }
    return saved;
  }

  /* ------------------------------------------------------------------------
   * #s3WordEditor Integration (read & insert cleanly)
   * ---------------------------------------------------------------------- */
  function getWordEditorEl() {
    return document.getElementById('s3WordEditor');
  }

  function readWordEditorText() {
    const el = getWordEditorEl();
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      return String(el.value || '');
    }
    return htmlToPlainText(el.innerHTML || el.textContent || '');
  }

  function insertIntoWordEditor(htmlSnippet, plainFallback) {
    const el = getWordEditorEl();
    if (!el) {
      return { ok: false, message: 'No #s3WordEditor found on page. Copy or download instead.' };
    }
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const text = plainFallback != null ? String(plainFallback) : htmlToPlainText(htmlSnippet);
      el.value = (el.value ? el.value.trimEnd() + '\n\n' : '') + text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return { ok: true, message: 'Inserted plain text into #s3WordEditor.' };
    }
    // contenteditable or rich container: sanitize by keeping only safe inline tags via DOMParser
    const doc = new DOMParser().parseFromString(String(htmlSnippet || ''), 'text/html');
    const wrapper = document.createElement('div');
    wrapper.setAttribute('data-r5-source', 'r5-ai-exam-lab');
    wrapper.style.margin = '12px 0';
    // Strip any script/style/event attributes from parsed nodes before appending
    const cleanTree = (node) => {
      if (node.nodeType === 3) return document.createTextNode(node.nodeValue || '');
      if (node.nodeType !== 1) return null;
      const tag = node.tagName.toLowerCase();
      if (['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'textarea', 'select', 'button', 'input', 'link', 'meta', 'base'].includes(tag)) return null;
      const clone = document.createElement(tag);
      const allowedAttrs = ['style', 'colspan', 'rowspan', 'border', 'cellpadding', 'cellspacing'];
      for (const attr of allowedAttrs) {
        if (node.hasAttribute(attr)) {
          const val = node.getAttribute(attr) || '';
          if (attr === 'style' && /expression\s*\(|javascript:|vbscript:|url\s*\(|@import|behavior/i.test(val)) continue;
          clone.setAttribute(attr, val);
        }
      }
      for (const child of Array.from(node.childNodes)) {
        const cleanedChild = cleanTree(child);
        if (cleanedChild) clone.appendChild(cleanedChild);
      }
      return clone;
    };
    for (const child of Array.from(doc.body.childNodes)) {
      const cleanedChild = cleanTree(child);
      if (cleanedChild) wrapper.appendChild(cleanedChild);
    }
    el.appendChild(wrapper);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return { ok: true, message: 'Inserted formatted block into #s3WordEditor.' };
  }

  /* ------------------------------------------------------------------------
   * ENGINE 1: Cornell Notes Auto-Formatter
   * ---------------------------------------------------------------------- */
  function generateCueQuestion(text, idx) {
    const clean = String(text || '').trim();
    if (!clean) return 'Key point ' + (idx + 1) + '?';
    // Check explicit "Term: definition" or "Term is ..."
    const colon = clean.match(/^([A-Za-z0-9][^:]{1,48}):\s+/);
    if (colon) return 'What is ' + colon[1].trim() + '?';
    const def = clean.match(/^([A-Za-z0-9][A-Za-z0-9\s\-]{1,40}?)\s+(?:is|are|refers to|means|represents)\s+/i);
    if (def) return 'How would you define ' + def[1].trim() + '?';
    if (/\bbecause\b|\bsince\b|\btherefore\b|\bconsequently\b|\bresult\b/i.test(clean)) {
      const lead = tokenize(clean).slice(0, 3).join(' ');
      return 'Why does ' + (lead || 'this process') + ' happen?';
    }
    if (/\bsteps?\b|\bprocess\b|\bfirst\b|\bsecond\b|\bthen\b|\bhow\b/i.test(clean)) {
      const lead = tokenize(clean).slice(0, 3).join(' ');
      return 'How does ' + (lead || 'this procedure') + ' work?';
    }
    if (/\b\d+(?:\.\d+)?%|\b\d{4}\b|\bformula\b|=/i.test(clean)) {
      const lead = tokenize(clean).slice(0, 3).join(' ');
      return 'What key figure/formula relates to ' + (lead || 'this note') + '?';
    }
    const kw = tokenize(clean).slice(0, 3);
    if (kw.length) return 'What is the key idea behind ' + kw.join(', ') + '?';
    return 'What should you remember from section ' + (idx + 1) + '?';
  }

  function extractiveSummary(sentences, maxSentences) {
    const k = maxSentences || 3;
    if (sentences.length <= k) return sentences.join(' ');
    const freq = Object.create(null);
    sentences.forEach((s) => {
      tokenize(s).forEach((t) => { freq[t] = (freq[t] || 0) + 1; });
    });
    const scored = sentences.map((s, i) => {
      const toks = tokenize(s);
      if (!toks.length) return { i, s, score: 0 };
      let sc = toks.reduce((acc, t) => acc + (freq[t] || 0), 0) / Math.sqrt(toks.length);
      if (i === 0) sc *= 1.15;
      if (i === sentences.length - 1) sc *= 1.08;
      if (/\d|is defined as|means|important|summary|conclusion/i.test(s)) sc *= 1.12;
      return { i, s, score: sc };
    });
    const top = scored.slice().sort((a, b) => b.score - a.score).slice(0, k);
    top.sort((a, b) => a.i - b.i);
    return top.map((x) => x.s).join(' ');
  }

  function buildCornellNotes(text, opts) {
    const raw = String(text || '').trim();
    const title = (opts && opts.title) ? String(opts.title).trim() : 'Cornell Study Notes';
    if (!raw) {
      return { title, rows: [], summary: '', html: '', markdown: '' };
    }
    const blocks = raw.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
    const rows = [];
    const allSentences = [];

    const sourceChunks = blocks.length > 1 ? blocks : (() => {
      const lines = raw.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      if (lines.length > 2) return lines;
      const sents = splitSentences(raw);
      const grouped = [];
      for (let i = 0; i < sents.length; i += 2) {
        grouped.push(sents.slice(i, i + 2).join(' '));
      }
      return grouped;
    })();

    sourceChunks.forEach((chunk, idx) => {
      const cleaned = chunk.replace(/^[\s*\-•]+/, '').trim();
      if (!cleaned) return;
      const sents = splitSentences(cleaned);
      sents.forEach((s) => allSentences.push(s));
      const cue = generateCueQuestion(cleaned, idx);
      rows.push({ cue, notes: cleaned });
    });

    const summary = extractiveSummary(allSentences.length ? allSentences : rows.map((r) => r.notes), 3);

    const thStyle = 'border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;font-weight:700;color:#0f172a;';
    const tdCue = 'border:1px solid #cbd5e1;padding:6px;width:30%;vertical-align:top;font-weight:600;color:#1e293b;background:#f8fafc;';
    const tdNote = 'border:1px solid #cbd5e1;padding:6px;width:70%;vertical-align:top;color:#0f172a;';
    const tdSum = 'border:1px solid #cbd5e1;padding:6px;background:#fefce8;color:#0f172a;';

    const rowsHtml = rows.map((r) =>
      '<tr>' +
      '<td style="' + tdCue + '">' + esc(r.cue) + '</td>' +
      '<td style="' + tdNote + '">' + esc(r.notes) + '</td>' +
      '</tr>'
    ).join('');

    const html =
      '<table style="border-collapse:collapse;width:100%;font-family:system-ui,-apple-system,sans-serif;font-size:13px;border:1px solid #cbd5e1;">' +
      '<thead><tr><th colspan="2" style="' + thStyle + 'font-size:15px;">' + esc(title) + '</th></tr>' +
      '<tr><th style="' + thStyle + 'width:30%;">Cue Questions</th><th style="' + thStyle + 'width:70%;">Main Notes</th></tr></thead>' +
      '<tbody>' + rowsHtml +
      '<tr><td colspan="2" style="' + tdSum + '"><strong>Summary:</strong> ' + esc(summary) + '</td></tr></tbody>' +
      '</table>';

    const markdown = [
      '# ' + title,
      '',
      '| Cue Questions | Main Notes |',
      '| --- | --- |',
      ...rows.map((r) => '| ' + r.cue.replace(/\|/g, '\\|') + ' | ' + r.notes.replace(/\|/g, '\\|').replace(/\n/g, ' ') + ' |'),
      '',
      '**Summary:** ' + summary
    ].join('\n');

    return { title, rows, summary, html, markdown };
  }

  function buildStandalonePrintableHtml(title, bodyHtml) {
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title) + '</title>' +
      '<style>body{font-family:system-ui,-apple-system,sans-serif;margin:24px;color:#0f172a;line-height:1.45;}' +
      'h1{font-size:20px;margin:0 0 12px;}table{border-collapse:collapse;width:100%;}' +
      '@media print{body{margin:10mm;}}</style></head><body>' +
      bodyHtml +
      '</body></html>';
  }

  /* ------------------------------------------------------------------------
   * ENGINE 2: Cloze-Deletion Quiz Builder
   * ---------------------------------------------------------------------- */
  function buildClozeQuiz(text, opts) {
    const raw = String(text || '').trim();
    const densityPct = Math.max(10, Math.min(40, Number(opts && opts.density) || 20));
    if (!raw) {
      return { density: densityPct, items: [], ankiTsv: '', sourceText: '' };
    }
    const sentences = splitSentences(raw);
    const allTokens = tokenize(raw);
    const freq = Object.create(null);
    allTokens.forEach((t) => { freq[t] = (freq[t] || 0) + 1; });

    const items = [];
    const seenAnswers = new Set();

    sentences.forEach((sent, sIdx) => {
      const words = sent.match(/[A-Za-z0-9]+(?:[-'.][A-Za-z0-9]+)*%?/g) || [];
      if (words.length < 4) return;
      const candidates = [];
      words.forEach((w, wIdx) => {
        const low = w.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!low || low.length < 2) return;
        if (STOPWORDS.has(low)) return;
        let score = 0;
        const isNum = /\d/.test(w);
        const isAcronym = /^[A-Z]{2,6}$/.test(w);
        const isCapMid = wIdx > 0 && /^[A-Z][a-z]{2,}/.test(w);
        if (isNum) score += 3.5;
        if (isAcronym) score += 3.2;
        if (isCapMid) score += 2.6;
        if (low.length >= 8) score += 2.0;
        else if (low.length >= 6) score += 1.2;
        if ((freq[low] || 0) === 1) score += 0.9;
        else if ((freq[low] || 0) <= 3) score += 0.5;
        if (score >= 1.4 && !seenAnswers.has(low)) {
          candidates.push({ word: w, low, score, isNum, isAcronym });
        }
      });

      if (!candidates.length) return;
      candidates.sort((a, b) => b.score - a.score);
      const targetCount = Math.max(1, Math.min(2, Math.round((words.length * (densityPct / 100)) / 4)));
      const chosen = candidates.slice(0, targetCount);

      chosen.forEach((c) => {
        seenAnswers.add(c.low);
        const escaped = c.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('(^|[^A-Za-z0-9])' + escaped + '(?=$|[^A-Za-z0-9])');
        const blanked = sent.replace(re, (_, pre) => pre + '______');
        const ankiText = sent.replace(re, (_, pre) => pre + '{{c1::' + c.word + '}}');
        const hint = c.isNum
          ? 'Number/figure (' + c.word.length + ' chars)'
          : c.isAcronym
            ? 'Acronym starting with ' + c.word[0] + ' (' + c.word.length + ' letters)'
            : 'Starts with "' + c.word[0] + '", ' + c.word.length + ' chars';
        items.push({
          id: 'qz_' + sIdx + '_' + items.length,
          prompt: blanked,
          answer: c.word,
          hint,
          context: sent,
          ankiText
        });
      });
    });

    const tsvRows = [
      toTsvLine(['Text', 'Extra']),
      ...items.map((it) => toTsvLine([it.ankiText, 'Hint: ' + it.hint]))
    ];
    return {
      density: densityPct,
      items,
      ankiTsv: tsvRows.join('\n'),
      sourceText: raw
    };
  }

  /* ------------------------------------------------------------------------
   * ENGINE 3: Spaced-Repetition SM-2 Scheduler
   * ---------------------------------------------------------------------- */
  function sm2Schedule(card, quality, nowMs) {
    const now = Number.isFinite(nowMs) ? nowMs : Date.now();
    const rawQ = Number(quality);
    const q = Number.isFinite(rawQ) ? Math.max(0, Math.min(5, Math.round(rawQ))) : 0;
    const base = card || {};
    let reps = Number.isFinite(base.reps) ? Math.max(0, Math.floor(base.reps)) : 0;
    let interval = Number.isFinite(base.interval) ? Math.max(0, base.interval) : 0;
    let ef = Number.isFinite(base.ef) ? Math.max(1.3, base.ef) : 2.5;
    let lapses = Number.isFinite(base.lapses) ? Math.max(0, Math.floor(base.lapses)) : 0;
    let reviews = Number.isFinite(base.reviews) ? Math.max(0, Math.floor(base.reviews)) : 0;

    if (q < 3) {
      reps = 0;
      interval = 1;
      lapses += 1;
    } else {
      if (reps === 0) interval = 1;
      else if (reps === 1) interval = 6;
      else interval = Math.max(1, Math.round(interval * ef));
      reps += 1;
    }

    ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    ef = Math.max(1.3, Math.round(ef * 100) / 100);
    reviews += 1;

    return {
      id: base.id || uid('card_'),
      front: String(base.front || ''),
      back: String(base.back || ''),
      tag: String(base.tag || 'general'),
      reps,
      interval,
      ef,
      lapses,
      reviews,
      lastQuality: q,
      lastReviewed: now,
      dueDate: now + interval * DAY_MS
    };
  }

  /* ------------------------------------------------------------------------
   * ENGINE 4: Key-Term Extractor & Definition Card Generator
   * ---------------------------------------------------------------------- */
  function extractKeyTerms(text, opts) {
    const raw = String(text || '').trim();
    const maxTerms = Math.max(5, Math.min(50, Number(opts && opts.maxTerms) || 20));
    if (!raw) return [];

    const sentences = splitSentences(raw);
    const numDocs = Math.max(1, sentences.length);
    const tf = Object.create(null);
    const df = Object.create(null);
    const termContext = Object.create(null);
    const defMap = Object.create(null);

    // 1. Pattern-based definitions
    const patterns = [
      { re: /\b([A-Z][A-Za-z0-9\-\s]{1,36}?)\s+is\s+defined\s+as\s+([^.;\n]+)/g, name: 'is defined as' },
      { re: /\b([A-Za-z][A-Za-z0-9\-\s]{2,34}?)\s+(?:refers to|means|denotes|is known as)\s+([^.;\n]+)/gi, name: 'definition verb' },
      { re: /(?:^|\n)\s*([A-Z][A-Za-z0-9\-\s]{1,32}):\s+([^\n]{8,220})/g, name: 'colon definition' },
      { re: /\b([A-Z][A-Za-z0-9\-\s]{1,32})\s+[—–-]{1,2}\s+([^.;\n]{8,180})/g, name: 'dash definition' },
      { re: /\b([A-Z][A-Za-z0-9\-]{2,30})\s+is\s+(?:a|an|the)\s+([^.;\n]{8,160})/g, name: 'copula definition' }
    ];

    patterns.forEach(({ re, name }) => {
      let m;
      while ((m = re.exec(raw)) !== null) {
        const term = m[1].trim().replace(/\s+/g, ' ');
        const def = m[2].trim().replace(/\s+/g, ' ');
        if (term.length < 2 || term.split(' ').length > 5) continue;
        if (STOPWORDS.has(term.toLowerCase())) continue;
        const key = term.toLowerCase();
        if (!defMap[key]) {
          defMap[key] = { term, definition: def, pattern: name, context: m[0].trim() };
        }
      }
    });

    // 2. TF-IDF over unigrams & capitalized bigrams
    sentences.forEach((sent) => {
      const seenInSent = new Set();
      const toks = tokenize(sent);
      toks.forEach((t) => {
        tf[t] = (tf[t] || 0) + 1;
        if (!seenInSent.has(t)) {
          df[t] = (df[t] || 0) + 1;
          seenInSent.add(t);
        }
        if (!termContext[t]) termContext[t] = sent;
      });
      // Multi-word capitalized technical phrases
      const phrases = sent.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/g) || [];
      phrases.forEach((ph) => {
        const low = ph.toLowerCase();
        if (STOPWORDS.has(low.split(' ')[0])) return;
        tf[low] = (tf[low] || 0) + 1.4;
        if (!seenInSent.has(low)) {
          df[low] = (df[low] || 0) + 1;
          seenInSent.add(low);
        }
        if (!termContext[low]) termContext[low] = sent;
      });
    });

    const candidates = new Set([...Object.keys(defMap), ...Object.keys(tf)]);
    const scored = [];
    candidates.forEach((key) => {
      const count = tf[key] || 1;
      const docFreq = df[key] || 1;
      const idf = Math.log((numDocs + 1) / (docFreq + 0.5)) + 1;
      let score = count * idf;
      const info = defMap[key];
      if (info) score += 4.5;
      if (key.includes(' ')) score += 1.2;
      if (/^[a-z]{2,3}$/.test(key) && !info) return;
      scored.push({
        term: info ? info.term : key.replace(/\b\w/g, (ch) => ch.toUpperCase()),
        definition: info ? info.definition : (termContext[key] || ''),
        context: info ? info.context : (termContext[key] || ''),
        frequency: Math.round(count),
        score: Math.round(score * 100) / 100,
        pattern: info ? info.pattern : 'tf-idf'
      });
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxTerms);
  }

  /* ------------------------------------------------------------------------
   * ENGINE 5: Multi-Doc Synthesis Comparator
   * ---------------------------------------------------------------------- */
  function buildTfVector(text) {
    const vec = Object.create(null);
    tokenize(text).forEach((t) => { vec[t] = (vec[t] || 0) + 1; });
    return vec;
  }

  function jaccardSimilarity(setA, setB) {
    if (!setA.size && !setB.size) return 0;
    let inter = 0;
    setA.forEach((x) => { if (setB.has(x)) inter += 1; });
    const union = setA.size + setB.size - inter;
    return union ? inter / union : 0;
  }

  function cosineSimilarity(vecA, vecB) {
    const keys = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
    let dot = 0, magA = 0, magB = 0;
    keys.forEach((k) => {
      const a = vecA[k] || 0;
      const b = vecB[k] || 0;
      dot += a * b;
      magA += a * a;
      magB += b * b;
    });
    if (!magA || !magB) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  function compareSources(sourcesInput) {
    const rawList = Array.isArray(sourcesInput) ? sourcesInput : [];
    const sources = rawList
      .map((item, idx) => {
        if (typeof item === 'string') {
          return { label: 'Source ' + (idx + 1), text: item.trim() };
        }
        return { label: (item && item.label) ? String(item.label) : ('Source ' + (idx + 1)), text: String((item && item.text) || '').trim() };
      })
      .filter((s) => s.text.length > 0);

    if (sources.length < 2) {
      return {
        sources,
        pairs: [],
        sharedThemes: [],
        uniqueBySource: [],
        outline: 'Provide at least 2 non-empty sources to compare.'
      };
    }

    const vecs = sources.map((s) => buildTfVector(s.text));
    const sets = vecs.map((v) => new Set(Object.keys(v)));
    const pairs = [];
    for (let i = 0; i < sources.length; i++) {
      for (let j = i + 1; j < sources.length; j++) {
        pairs.push({
          a: sources[i].label,
          b: sources[j].label,
          jaccard: Math.round(jaccardSimilarity(sets[i], sets[j]) * 1000) / 10,
          cosine: Math.round(cosineSimilarity(vecs[i], vecs[j]) * 1000) / 10
        });
      }
    }

    // Shared themes: terms present in >= 2 sources
    const globalCount = Object.create(null);
    const sourcePresence = Object.create(null);
    vecs.forEach((v, sIdx) => {
      Object.keys(v).forEach((t) => {
        globalCount[t] = (globalCount[t] || 0) + v[t];
        if (!sourcePresence[t]) sourcePresence[t] = [];
        sourcePresence[t].push(sIdx);
      });
    });

    const sharedThemes = Object.keys(sourcePresence)
      .filter((t) => sourcePresence[t].length >= 2)
      .map((t) => ({ term: t, sources: sourcePresence[t].map((i) => sources[i].label), weight: globalCount[t] }))
      .sort((a, b) => (b.sources.length - a.sources.length) || (b.weight - a.weight))
      .slice(0, 15);

    const uniqueBySource = sources.map((s, sIdx) => {
      const uniqueTerms = Object.keys(vecs[sIdx])
        .filter((t) => sourcePresence[t].length === 1)
        .sort((a, b) => vecs[sIdx][b] - vecs[sIdx][a])
        .slice(0, 8);
      const sents = splitSentences(s.text);
      const distinctiveSentences = sents
        .map((sent) => {
          const toks = tokenize(sent);
          const uHits = toks.filter((t) => sourcePresence[t] && sourcePresence[t].length === 1).length;
          return { sent, score: uHits / Math.sqrt(Math.max(1, toks.length)) };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 2)
        .map((x) => x.sent);
      return { label: s.label, uniqueTerms, distinctiveSentences };
    });

    const outlineLines = [
      '## Unified Synthesis Outline',
      '',
      '### 1. Shared Foundations & Consensus',
      sharedThemes.length
        ? '- Core overlapping themes: ' + sharedThemes.slice(0, 8).map((t) => t.term).join(', ')
        : '- Limited direct lexical overlap; sources may use different terminology for related concepts.',
      ...pairs.map((p) => '- Overlap (' + p.a + ' vs ' + p.b + '): Jaccard ' + p.jaccard + '% | Cosine ' + p.cosine + '%'),
      '',
      '### 2. Source-Specific Perspectives & Unique Claims',
      ...uniqueBySource.flatMap((u) => [
        '- **' + u.label + '** unique focus: ' + (u.uniqueTerms.length ? u.uniqueTerms.join(', ') : 'none'),
        ...u.distinctiveSentences.map((ds) => '  - Claim: ' + ds)
      ]),
      '',
      '### 3. Open Questions & Synthesis Next Steps',
      '- Reconcile any terminology differences between shared themes and unique terms.',
      '- Check whether unique claims reinforce, refine, or contradict the consensus.',
      '- Draft a unified thesis combining the shared foundations with the strongest unique evidence.'
    ];

    return {
      sources,
      pairs,
      sharedThemes,
      uniqueBySource,
      outline: outlineLines.join('\n')
    };
  }

  /* ------------------------------------------------------------------------
   * 15 Small Atomic Study & Writing Quick Actions
   * ---------------------------------------------------------------------- */
  function runQuickStudyTool(toolId, inputText, opts) {
    const raw = String(inputText || '').trim();
    const sentences = splitSentences(raw);

    switch (toolId) {
      case 'eli5': {
        const simplified = [];
        const jargonFound = new Set();
        sentences.forEach((s) => {
          // Split long compound sentences on conjunctions/semicolons
          const chunks = s.length > 90
            ? s.split(/\s*(?:;|,\s+(?:and|but|which|because|although|however|while)\s+)\s*/i).filter(Boolean)
            : [s];
          chunks.forEach((c) => {
            let line = c.trim();
            if (!line) return;
            Object.keys(JARGON_MAP).forEach((j) => {
              const re = new RegExp('\\b' + j + '\\b', 'gi');
              if (re.test(line)) {
                jargonFound.add(j + ' -> ' + JARGON_MAP[j]);
                line = line.replace(re, j + ' [' + JARGON_MAP[j] + ']');
              }
            });
            if (!/[.!?]$/.test(line)) line += '.';
            simplified.push('- ' + line);
          });
        });
        const text = simplified.join('\n') +
          (jargonFound.size ? '\n\nJargon Decoder:\n- ' + Array.from(jargonFound).join('\n- ') : '\n\nJargon Decoder: No flagged jargon detected.');
        return { id: toolId, title: 'ELI5 Sentence Simplifier', text, html: '<pre style="white-space:pre-wrap;font-family:inherit;margin:0;">' + esc(text) + '</pre>' };
      }

      case 'passive': {
        const re = /\b(am|is|are|was|were|be|been|being)\s+([a-z]+(?:ed|en)|built|done|made|seen|taken|given|written|shown|found|known|held|kept|left|put|read|run|said|sent|set|told|thought|used|brought|caught|felt|heard|met|paid|sold|taught|won)\b(?:\s+by\s+([^.,;!?]+))?/gi;
        const hits = [];
        let m;
        while ((m = re.exec(raw)) !== null) {
          const phrase = m[0];
          const actor = m[3] ? m[3].trim() : null;
          const suggestion = actor
            ? 'Move actor first: "' + actor + ' ' + m[2] + ' ..."'
            : 'Identify the actor (who performs "' + m[2] + '") and make them the subject.';
          hits.push({ phrase, suggestion });
        }
        const markedHtml = esc(raw).replace(
          /\b(am|is|are|was|were|be|been|being)\s+([a-z]+(?:ed|en)|built|done|made|seen|taken|given|written|shown|found|known)\b/gi,
          '<mark style="background:#fde68a;padding:1px 3px;border-radius:3px;">$&</mark>'
        );
        const text = hits.length
          ? 'Found ' + hits.length + ' possible passive construction(s):\n' + hits.map((h, i) => (i + 1) + '. "' + h.phrase + '" — ' + h.suggestion).join('\n')
          : 'No obvious passive-voice constructions detected.';
        return {
          id: toolId,
          title: 'Passive-to-Active Voice Highlighter',
          text,
          html: '<div style="margin-bottom:8px;line-height:1.5;">' + markedHtml + '</div><div style="font-size:12px;color:#334155;">' + esc(text).replace(/\n/g, '<br>') + '</div>'
        };
      }

      case 'bulletsToProse': {
        const items = raw
          .split(/\n+/)
          .map((l) => l.replace(/^\s*(?:[-*•+]|\d+[.)])\s+/, '').trim())
          .filter(Boolean);
        if (!items.length) return { id: toolId, title: 'Bullets -> Prose', text: '', html: '' };
        const transitions = ['', 'Additionally, ', 'Furthermore, ', 'In turn, ', 'Moreover, ', 'Finally, '];
        const prose = items.map((it, i) => {
          const clean = it.replace(/[.!?]+$/, '');
          if (i === 0) return clean.charAt(0).toUpperCase() + clean.slice(1) + '.';
          const tr = i === items.length - 1 ? 'Finally, ' : transitions[Math.min(i, transitions.length - 2)];
          return tr + (tr ? clean.charAt(0).toLowerCase() + clean.slice(1) : clean) + '.';
        }).join(' ');
        return { id: toolId, title: 'Bullet List -> Flowing Prose', text: prose, html: '<p style="margin:0;line-height:1.55;">' + esc(prose) + '</p>' };
      }

      case 'proseToBullets': {
        const bullets = sentences.map((s) => '- ' + s);
        const text = bullets.join('\n');
        const html = '<ul style="margin:0;padding-left:20px;line-height:1.5;">' + sentences.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>';
        return { id: toolId, title: 'Flowing Prose -> Structured Bullets', text, html };
      }

      case 'acronyms': {
        const expanded = Object.create(null);
        const expRe = /([A-Za-z][A-Za-z\s\-]{3,60})\s*\(([A-Z]{2,8})\)/g;
        let em;
        while ((em = expRe.exec(raw)) !== null) {
          expanded[em[2]] = em[1].trim().split(/\s+/).slice(-em[2].length).join(' ');
        }
        const all = new Set();
        const acrRe = /\b[A-Z]{2,8}\b/g;
        let am;
        while ((am = acrRe.exec(raw)) !== null) {
          all.add(am[0]);
        }
        const rows = Array.from(all).sort().map((acr) => ({
          acronym: acr,
          expansion: expanded[acr] || '(not defined in text)'
        }));
        const text = rows.length
          ? rows.map((r) => r.acronym + ': ' + r.expansion).join('\n')
          : 'No acronyms found.';
        const html = rows.length
          ? '<table style="border-collapse:collapse;width:100%;border:1px solid #cbd5e1;">' +
            '<tr><th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Acronym</th><th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Expansion</th></tr>' +
            rows.map((r) => '<tr><td style="border:1px solid #cbd5e1;padding:6px;font-weight:600;">' + esc(r.acronym) + '</td><td style="border:1px solid #cbd5e1;padding:6px;">' + esc(r.expansion) + '</td></tr>').join('') +
            '</table>'
          : '<p style="margin:0;">No acronyms found.</p>';
        return { id: toolId, title: 'Acronym Extractor & Expansion Table', text, html, rows };
      }

      case 'readability': {
        const words = raw.match(/[A-Za-z0-9]+/g) || [];
        const wordCount = words.length;
        const sentCount = Math.max(1, sentences.length);
        const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);
        const fkGrade = wordCount
          ? Math.max(0, Math.round(((0.39 * (wordCount / sentCount)) + (11.8 * (syllables / wordCount)) - 15.59) * 10) / 10)
          : 0;
        const readMins200 = Math.max(1, Math.ceil(wordCount / 200));
        const readMins250 = Math.max(1, Math.ceil(wordCount / 250));
        const badgeHtml = '<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#0f172a;color:#fff;font-size:12px;font-weight:600;">' +
          'FK Grade ' + fkGrade + ' · ' + wordCount + ' words · ~' + readMins200 + ' min read</span>';
        const text = 'Flesch-Kincaid Grade: ' + fkGrade +
          '\nWords: ' + wordCount + ' | Sentences: ' + sentCount + ' | Syllables: ' + syllables +
          '\nReading Time: ~' + readMins200 + ' min (200 wpm) / ~' + readMins250 + ' min (250 wpm)';
        return { id: toolId, title: 'Reading Time & Flesch-Kincaid Grade Badge', text, html: badgeHtml + '<p style="margin:8px 0 0;font-size:13px;">' + esc(text).replace(/\n/g, '<br>') + '</p>', stats: { wordCount, sentCount, syllables, fkGrade, readMins200, readMins250 } };
      }

      case 'numbers': {
        const nums = Array.from(new Set(raw.match(/(?:[$€£₹]\s?\d[\d,]*(?:\.\d+)?|\b\d{4}[-\/]\d{1,2}[-\/]\d{1,2}\b|\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b|\b\d+(?:\.\d+)?%|\b\d+(?:[.,]\d+)?\s*(?:ms|s|min|hr|hrs|kg|g|mg|km|m|cm|mm|GB|MB|KB|Hz|kHz|MHz|GHz|K|C|F|J|kJ|W|kW|V|A|mol|L|mL)\b|\b\d{1,4}(?:,\d{3})*(?:\.\d+)?\b)/g) || []));
        const formulas = Array.from(new Set(raw.match(/[A-Za-z][A-Za-z0-9_]*\s*=\s*[^.;\n]{1,40}/g) || []));
        const lines = [];
        if (nums.length) lines.push('Numbers & Dates (' + nums.length + '):\n- ' + nums.join('\n- '));
        if (formulas.length) lines.push('Formulas / Equations (' + formulas.length + '):\n- ' + formulas.join('\n- '));
        const text = lines.length ? lines.join('\n\n') : 'No numbers, dates, or formulas detected.';
        return { id: toolId, title: 'Extracted Numbers, Dates & Formulas', text, html: '<pre style="white-space:pre-wrap;font-family:inherit;margin:0;">' + esc(text) + '</pre>', nums, formulas };
      }

      case 'questions': {
        const qs = sentences.filter((s) => s.includes('?'));
        const text = qs.length
          ? qs.map((q) => '- [ ] ' + q).join('\n')
          : 'No questions (?) found in the text.';
        const html = qs.length
          ? '<ul style="list-style:none;padding:0;margin:0;">' + qs.map((q) => '<li style="padding:4px 0;">&#9744; ' + esc(q) + '</li>').join('') + '</ul>'
          : '<p style="margin:0;">No questions (?) found in the text.</p>';
        return { id: toolId, title: 'Review Question Checklist', text, html, questions: qs };
      }

      case 'viva': {
        const terms = extractKeyTerms(raw, { maxTerms: 8 });
        const templates = [
          (t) => '1. Define "' + t + '" in your own words and give one concrete example.',
          (t) => '2. Explain the core mechanism or logic behind "' + t + '".',
          (t) => '3. How does "' + t + '" compare or connect with another concept in your notes?',
          (t) => '4. What is a common misconception or edge case involving "' + t + '"?',
          (t) => '5. If "' + t + '" failed or changed drastically, what outcome would you expect?'
        ];
        const fallback = ['the main argument', 'the primary method', 'the key evidence', 'the core limitation', 'the overall conclusion'];
        const prompts = templates.map((fn, i) => fn((terms[i] && terms[i].term) || fallback[i]));
        const text = prompts.join('\n');
        const html = '<ol style="margin:0;padding-left:20px;line-height:1.6;">' + prompts.map((p) => '<li>' + esc(p.replace(/^\d+\.\s*/, '')) + '</li>').join('') + '</ol>';
        return { id: toolId, title: '5-Question Quick Viva / Oral Prompts', text, html, prompts };
      }

      case 'stripFillers': {
        let cleaned = raw;
        let removedCount = 0;
        const hits = [];
        FILLER_PATTERNS.forEach((fp) => {
          const matches = cleaned.match(fp.re);
          if (matches && matches.length) {
            removedCount += matches.length;
            hits.push(fp.label + ' (' + matches.length + ')');
            cleaned = cleaned.replace(fp.re, fp.replace);
          }
        });
        cleaned = cleaned.replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,;!?])/g, '$1').trim();
        const header = 'Removed ' + removedCount + ' filler occurrence(s)' + (hits.length ? ': ' + hits.join(', ') : '.');
        return {
          id: toolId,
          title: 'Filler Words Stripped',
          text: cleaned,
          html: '<div style="font-size:12px;color:#0f766e;margin-bottom:6px;font-weight:600;">' + esc(header) + '</div><p style="margin:0;line-height:1.5;">' + esc(cleaned) + '</p>',
          removedCount
        };
      }

      case 'hedging': {
        const hedgeRe = new RegExp('\\b(' + HEDGING_WORDS.map((w) => w.replace(/\s+/g, '\\s+')).join('|') + ')\\b', 'gi');
        const counts = Object.create(null);
        let total = 0;
        let hm;
        while ((hm = hedgeRe.exec(raw)) !== null) {
          const k = hm[1].toLowerCase();
          counts[k] = (counts[k] || 0) + 1;
          total += 1;
        }
        const markedHtml = esc(raw).replace(
          hedgeRe,
          '<mark style="background:#fed7aa;padding:1px 3px;border-radius:3px;">$1</mark>'
        );
        const summary = total
          ? 'Found ' + total + ' hedging phrase(s): ' + Object.keys(counts).map((k) => k + ' (' + counts[k] + ')').join(', ')
          : 'No weak/hedging language detected.';
        return {
          id: toolId,
          title: 'Weak / Hedging Language Highlighter',
          text: summary + '\n\n' + raw,
          html: '<div style="font-size:12px;color:#9a3412;margin-bottom:6px;font-weight:600;">' + esc(summary) + '</div><div style="line-height:1.55;">' + markedHtml + '</div>',
          count: total
        };
      }

      case 'density': {
        const toks = tokenize(raw);
        const total = Math.max(1, toks.length);
        const freq = Object.create(null);
        toks.forEach((t) => { freq[t] = (freq[t] || 0) + 1; });
        const top = Object.keys(freq)
          .map((t) => ({ term: t, count: freq[t], pct: Math.round((freq[t] / total) * 1000) / 10 }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 15);
        const maxCount = top.length ? top[0].count : 1;
        const text = top.length
          ? top.map((x, i) => (i + 1) + '. ' + x.term + ' — ' + x.count + ' (' + x.pct + '%)').join('\n')
          : 'Not enough words to compute density.';
        const html = top.length
          ? top.map((x) => {
            const w = Math.max(4, Math.round((x.count / maxCount) * 100));
            return '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px;">' +
              '<span style="width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">' + esc(x.term) + '</span>' +
              '<div style="flex:1;background:#e2e8f0;border-radius:4px;height:12px;overflow:hidden;">' +
              '<div style="width:' + w + '%;background:#2563eb;height:100%;"></div></div>' +
              '<span style="width:68px;text-align:right;color:#334155;">' + x.count + ' (' + x.pct + '%)</span></div>';
          }).join('')
          : '<p style="margin:0;">Not enough words to compute density.</p>';
        return { id: toolId, title: 'Keyword Density Top-15 Frequency Bar', text, html, items: top };
      }

      case 'citationNeeded': {
        let flaggedCount = 0;
        const out = sentences.map((s) => {
          const hasStat = /\b\d+(?:\.\d+)?%|\b\d{1,3}(?:,\d{3})+|\b(?:study|studies|survey|research|report|percent|average|million|billion|found that)\b/i.test(s);
          const hasCite = /\[[^\]]+\]|\([A-Z][a-z]+[^)]*\d{4}\)|\(\d{4}\)/.test(s);
          if (hasStat && !hasCite) {
            flaggedCount += 1;
            return s + ' [citation needed]';
          }
          return s;
        }).join(' ');
        const msg = 'Flagged ' + flaggedCount + ' sentence(s) with unattributed stats/claims.';
        const html = '<div style="font-size:12px;color:#b91c1c;margin-bottom:6px;font-weight:600;">' + esc(msg) + '</div>' +
          '<p style="margin:0;line-height:1.55;">' + esc(out).replace(/\[citation needed\]/g, '<strong style="color:#b91c1c;">[citation needed]</strong>') + '</p>';
        return { id: toolId, title: 'Citation Needed Detector', text: out, html, flaggedCount };
      }

      case 'cheatSheet': {
        const cornell = buildCornellNotes(raw, { title: 'Study Cheat-Sheet' });
        const terms = extractKeyTerms(raw, { maxTerms: 10 });
        const nums = runQuickStudyTool('numbers', raw);
        const qs = runQuickStudyTool('questions', raw);
        const md = [
          '# Study Cheat-Sheet',
          '',
          '## Quick Summary',
          cornell.summary || '_No summary available._',
          '',
          '## Key Terms',
          ...(terms.length ? terms.map((t) => '- **' + t.term + '**: ' + t.definition) : ['- _No key terms extracted._']),
          '',
          '## Numbers, Dates & Formulas',
          nums.text,
          '',
          '## Review Checklist',
          qs.text
        ].join('\n');
        if (opts && opts.download !== false) {
          downloadBlob(md, 'sds-study-cheatsheet.md', 'text/markdown;charset=utf-8');
        }
        return { id: toolId, title: 'Markdown Study Cheat-Sheet', text: md, html: '<pre style="white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:12px;margin:0;">' + esc(md) + '</pre>' };
      }

      case 'pushEditor': {
        const payloadHtml = (opts && opts.html) ? opts.html : ('<div style="font-family:system-ui,sans-serif;line-height:1.5;">' + esc(raw).replace(/\n/g, '<br>') + '</div>');
        const res = insertIntoWordEditor(payloadHtml, raw);
        return { id: toolId, title: 'Push Notes to #s3WordEditor', text: res.message, html: '<p style="margin:0;font-weight:600;">' + esc(res.message) + '</p>', ok: res.ok };
      }

      default:
        return { id: toolId, title: 'Unknown Tool', text: 'Unknown quick study tool: ' + toolId, html: '<p>Unknown tool.</p>' };
    }
  }

  /* ------------------------------------------------------------------------
   * Modal UI State & Rendering
   * ---------------------------------------------------------------------- */
  const state = {
    open: false,
    activeTab: 'cornell',
    sourceText: '',
    cornell: null,
    cloze: null,
    clozeDensity: 20,
    clozeAnswers: {},
    clozeChecked: false,
    clozeHintsShown: {},
    deck: [],
    reviewCardId: null,
    reviewFlipped: false,
    deleteConfirmId: null,
    terms: [],
    synthSources: ['', '', ''],
    synthResult: null,
    quickOutput: null,
    toast: ''
  };

  let escapeHandlerBound = null;

  function showToast(msg) {
    state.toast = msg;
    const el = document.getElementById(PREFIX + 'toast');
    if (el) {
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => {
        if (el) el.style.display = 'none';
      }, 3200);
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const css = [
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,0.68);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;}',
      '.' + PREFIX + 'sheet{background:#ffffff;width:min(1080px,100%);height:min(92vh,100dvh);max-height:100dvh;border-radius:12px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,0.32);border:1px solid #cbd5e1;}',
      '.' + PREFIX + 'hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#0f172a;color:#f8fafc;flex-shrink:0;}',
      '.' + PREFIX + 'title{font-size:15px;font-weight:700;letter-spacing:0.01em;}',
      '.' + PREFIX + 'tabs{display:flex;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;overflow-x:auto;-webkit-overflow-scrolling:touch;flex-shrink:0;}',
      '.' + PREFIX + 'tab{min-height:40px;padding:0 12px;border:1px solid #cbd5e1;background:#ffffff;color:#1e293b;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;touch-action:manipulation;}',
      '.' + PREFIX + 'tab.' + PREFIX + 'active{background:#2563eb;border-color:#2563eb;color:#ffffff;}',
      '.' + PREFIX + 'body{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px;display:flex;flex-direction:column;gap:12px;}',
      '.' + PREFIX + 'btn{min-height:40px;min-width:40px;padding:0 12px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;touch-action:manipulation;display:inline-flex;align-items:center;justify-content:center;gap:6px;}',
      '.' + PREFIX + 'btn:hover{background:#f8fafc;}',
      '.' + PREFIX + 'btnPrimary{background:#2563eb;border-color:#2563eb;color:#ffffff;}',
      '.' + PREFIX + 'btnPrimary:hover{background:#1d4ed8;}',
      '.' + PREFIX + 'btnDanger{background:#dc2626;border-color:#dc2626;color:#ffffff;}',
      '.' + PREFIX + 'btnDark{background:#1e293b;border-color:#1e293b;color:#f8fafc;}',
      '.' + PREFIX + 'row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.' + PREFIX + 'input,.' + PREFIX + 'textarea,.' + PREFIX + 'select{box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-family:inherit;font-size:14px;color:#0f172a;background:#ffffff;min-height:40px;touch-action:manipulation;}',
      '.' + PREFIX + 'textarea{width:100%;min-height:110px;resize:vertical;line-height:1.45;}',
      '.' + PREFIX + 'card{border:1px solid #cbd5e1;border-radius:10px;padding:12px;background:#f8fafc;}',
      '.' + PREFIX + 'grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;}',
      '.' + PREFIX + 'toolGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px;}',
      '.' + PREFIX + 'statRow{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;}',
      '.' + PREFIX + 'stat{background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;text-align:center;}',
      '.' + PREFIX + 'statVal{font-size:18px;font-weight:700;color:#0f172a;}',
      '.' + PREFIX + 'statLbl{font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:0.04em;}',
      '.' + PREFIX + 'toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#0f172a;color:#ffffff;padding:10px 16px;border-radius:8px;font-size:13px;font-weight:600;z-index:99999;display:none;box-shadow:0 6px 20px rgba(0,0,0,0.28);}',
      '.' + PREFIX + 'tblWrap{overflow-x:auto;-webkit-overflow-scrolling:touch;}',
      '@media (pointer:coarse),(max-width:768px){',
      '  #' + MODAL_ID + '{padding:0;}',
      '  .' + PREFIX + 'sheet{height:100dvh;border-radius:0;border:none;}',
      '  .' + PREFIX + 'input,.' + PREFIX + 'textarea,.' + PREFIX + 'select{font-size:16px;}',
      '}'
    ].join('\n');
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  async function loadDeck() {
    const saved = await storeGet(STORAGE_KEY_DECK, []);
    state.deck = Array.isArray(saved) ? saved : [];
  }

  async function saveDeck() {
    await storePut(STORAGE_KEY_DECK, state.deck);
  }

  function getDueCards() {
    const now = Date.now();
    return state.deck.filter((c) => !c.dueDate || c.dueDate <= now).sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));
  }

  function renderActiveTab(body) {
    body.innerHTML = '';
    if (state.activeTab === 'cornell') renderCornellTab(body);
    else if (state.activeTab === 'cloze') renderClozeTab(body);
    else if (state.activeTab === 'sm2') renderSm2Tab(body);
    else if (state.activeTab === 'terms') renderTermsTab(body);
    else if (state.activeTab === 'synth') renderSynthTab(body);
    else if (state.activeTab === 'quick') renderQuickTab(body);
  }

  function makeSourceInputBlock(onInput) {
    const wrap = document.createElement('div');
    wrap.className = PREFIX + 'card';
    wrap.innerHTML =
      '<div class="' + PREFIX + 'row" style="justify-content:space-between;margin-bottom:6px;">' +
      '<strong style="font-size:13px;">Source Notes</strong>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="pull-editor">Pull from #s3WordEditor</button>' +
      '</div>' +
      '<textarea class="' + PREFIX + 'textarea" placeholder="Paste study notes, lecture text, or pull from #s3WordEditor...">' + esc(state.sourceText) + '</textarea>';
    const ta = wrap.querySelector('textarea');
    ta.addEventListener('input', () => {
      state.sourceText = ta.value;
      if (onInput) onInput(ta.value);
    });
    wrap.querySelector('[data-act="pull-editor"]').addEventListener('click', () => {
      const txt = readWordEditorText();
      if (!txt.trim()) {
        showToast('No text found in #s3WordEditor.');
        return;
      }
      state.sourceText = txt;
      ta.value = txt;
      showToast('Loaded ' + txt.length + ' chars from #s3WordEditor.');
    });
    return wrap;
  }

  function renderCornellTab(body) {
    if (!body || !body.isConnected) return;
    body.innerHTML = '';
    body.appendChild(makeSourceInputBlock());
    const actions = document.createElement('div');
    actions.className = PREFIX + 'row';
    actions.innerHTML =
      '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-act="gen">Auto-Format Cornell Notes</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="insert">Insert Table into #s3WordEditor</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="dl-html">Download Printable HTML</button>';
    body.appendChild(actions);

    const out = document.createElement('div');
    out.className = PREFIX + 'card ' + PREFIX + 'tblWrap';
    out.innerHTML = state.cornell && state.cornell.html
      ? state.cornell.html
      : '<p style="margin:0;color:#475569;font-size:13px;">Paste notes above and click <strong>Auto-Format Cornell Notes</strong>.</p>';
    body.appendChild(out);

    actions.querySelector('[data-act="gen"]').addEventListener('click', () => {
      if (!state.sourceText.trim()) { showToast('Add source notes first.'); return; }
      state.cornell = buildCornellNotes(state.sourceText, { title: 'Cornell Study Notes' });
      renderCornellTab(body);
    });
    actions.querySelector('[data-act="insert"]').addEventListener('click', () => {
      if (!state.cornell || !state.cornell.html) { showToast('Generate Cornell Notes first.'); return; }
      const res = insertIntoWordEditor(state.cornell.html, state.cornell.markdown);
      showToast(res.message);
    });
    actions.querySelector('[data-act="dl-html"]').addEventListener('click', () => {
      if (!state.cornell || !state.cornell.html) { showToast('Generate Cornell Notes first.'); return; }
      const doc = buildStandalonePrintableHtml(state.cornell.title, state.cornell.html);
      downloadBlob(doc, 'cornell-notes.html', 'text/html;charset=utf-8');
      showToast('Downloaded cornell-notes.html');
    });
  }

  function renderClozeTab(body) {
    if (!body || !body.isConnected) return;
    body.innerHTML = '';
    body.appendChild(makeSourceInputBlock());
    const ctrl = document.createElement('div');
    ctrl.className = PREFIX + 'row';
    ctrl.innerHTML =
      '<label style="font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:8px;">Blank Density: ' +
      '<input type="range" min="10" max="40" step="5" value="' + state.clozeDensity + '" style="min-height:40px;touch-action:manipulation;" data-act="density">' +
      '<span data-act="density-val">' + state.clozeDensity + '%</span></label>' +
      '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-act="gen">Build Cloze Quiz</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="check">Score Quiz</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="dl-anki">Export Anki TSV</button>';
    body.appendChild(ctrl);

    const slider = ctrl.querySelector('[data-act="density"]');
    slider.addEventListener('input', () => {
      state.clozeDensity = Number(slider.value);
      ctrl.querySelector('[data-act="density-val"]').textContent = state.clozeDensity + '%';
    });

    ctrl.querySelector('[data-act="gen"]').addEventListener('click', () => {
      if (!state.sourceText.trim()) { showToast('Add source notes first.'); return; }
      state.cloze = buildClozeQuiz(state.sourceText, { density: state.clozeDensity });
      state.clozeAnswers = {};
      state.clozeHintsShown = {};
      state.clozeChecked = false;
      renderClozeTab(body);
    });
    ctrl.querySelector('[data-act="check"]').addEventListener('click', () => {
      if (!state.cloze || !state.cloze.items.length) { showToast('Build a quiz first.'); return; }
      state.clozeChecked = true;
      renderClozeTab(body);
    });
    ctrl.querySelector('[data-act="dl-anki"]').addEventListener('click', () => {
      if (!state.cloze || !state.cloze.ankiTsv) { showToast('Build a quiz first.'); return; }
      downloadBlob(state.cloze.ankiTsv, 'sds-anki-cloze.tsv', 'text/tab-separated-values;charset=utf-8');
      showToast('Exported formula-safe sds-anki-cloze.tsv');
    });

    const list = document.createElement('div');
    list.className = PREFIX + 'card';
    if (!state.cloze || !state.cloze.items.length) {
      list.innerHTML = '<p style="margin:0;color:#475569;font-size:13px;">Click <strong>Build Cloze Quiz</strong> to generate fill-in-the-blank items from your notes.</p>';
      body.appendChild(list);
      return;
    }

    let correctCount = 0;
    const htmlParts = state.cloze.items.map((it, idx) => {
      const userVal = String(state.clozeAnswers[it.id] || '').trim();
      const isCorrect = state.clozeChecked && userVal.toLowerCase() === it.answer.toLowerCase();
      if (isCorrect) correctCount += 1;
      const borderCol = !state.clozeChecked ? '#cbd5e1' : (isCorrect ? '#16a34a' : '#dc2626');
      return '<div style="padding:10px;border:1px solid ' + borderCol + ';border-radius:8px;background:#ffffff;margin-bottom:8px;">' +
        '<div style="font-size:13px;margin-bottom:6px;"><strong>Q' + (idx + 1) + '.</strong> ' + esc(it.prompt) + '</div>' +
        '<div class="' + PREFIX + 'row">' +
        '<input type="text" class="' + PREFIX + 'input" data-qid="' + esc(it.id) + '" value="' + esc(state.clozeAnswers[it.id] || '') + '" placeholder="Fill in blank..." style="flex:1;min-width:160px;">' +
        '<button type="button" class="' + PREFIX + 'btn" data-hint="' + esc(it.id) + '">Hint</button>' +
        '</div>' +
        (state.clozeHintsShown[it.id] ? '<div style="font-size:12px;color:#0f766e;margin-top:4px;">Hint: ' + esc(it.hint) + '</div>' : '') +
        (state.clozeChecked ? '<div style="font-size:12px;margin-top:4px;font-weight:600;color:' + (isCorrect ? '#15803d' : '#b91c1c') + ';">' + (isCorrect ? 'Correct!' : 'Answer: ' + esc(it.answer)) + '</div>' : '') +
        '</div>';
    }).join('');

    const scoreBanner = state.clozeChecked
      ? '<div style="padding:8px 12px;background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;font-weight:700;margin-bottom:10px;">Score: ' + correctCount + ' / ' + state.cloze.items.length + ' (' + Math.round((correctCount / state.cloze.items.length) * 100) + '%)</div>'
      : '';
    list.innerHTML = scoreBanner + htmlParts;
    body.appendChild(list);

    list.querySelectorAll('input[data-qid]').forEach((inp) => {
      inp.addEventListener('input', () => {
        state.clozeAnswers[inp.getAttribute('data-qid')] = inp.value;
      });
    });
    list.querySelectorAll('button[data-hint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-hint');
        state.clozeHintsShown[id] = !state.clozeHintsShown[id];
        renderClozeTab(body);
      });
    });
  }

  function renderSm2Tab(body) {
    if (!body || !body.isConnected) return;
    body.innerHTML = '';
    const due = getDueCards();
    const mature = state.deck.filter((c) => (c.interval || 0) >= 21).length;
    const totalReviews = state.deck.reduce((a, c) => a + (c.reviews || 0), 0);
    const totalLapses = state.deck.reduce((a, c) => a + (c.lapses || 0), 0);
    const retention = totalReviews ? Math.max(0, Math.min(100, Math.round(((totalReviews - totalLapses) / totalReviews) * 100))) : 100;
    const avgEf = state.deck.length
      ? (state.deck.reduce((a, c) => a + (c.ef || 2.5), 0) / state.deck.length).toFixed(2)
      : '2.50';

    const stats = document.createElement('div');
    stats.className = PREFIX + 'statRow';
    stats.innerHTML =
      '<div class="' + PREFIX + 'stat"><div class="' + PREFIX + 'statVal">' + state.deck.length + '</div><div class="' + PREFIX + 'statLbl">Total Cards</div></div>' +
      '<div class="' + PREFIX + 'stat"><div class="' + PREFIX + 'statVal">' + due.length + '</div><div class="' + PREFIX + 'statLbl">Due Today</div></div>' +
      '<div class="' + PREFIX + 'stat"><div class="' + PREFIX + 'statVal">' + mature + '</div><div class="' + PREFIX + 'statLbl">Mature (21d+)</div></div>' +
      '<div class="' + PREFIX + 'stat"><div class="' + PREFIX + 'statVal">' + avgEf + '</div><div class="' + PREFIX + 'statLbl">Avg EF</div></div>' +
      '<div class="' + PREFIX + 'stat"><div class="' + PREFIX + 'statVal">' + retention + '%</div><div class="' + PREFIX + 'statLbl">Retention</div></div>';
    body.appendChild(stats);

    // Due Queue Review Box
    const rev = document.createElement('div');
    rev.className = PREFIX + 'card';
    const current = due.find((c) => c.id === state.reviewCardId) || due[0] || null;
    if (current) {
      state.reviewCardId = current.id;
      const preview = (q) => sm2Schedule(current, q).interval + 'd';
      rev.innerHTML =
        '<div style="font-size:12px;color:#475569;margin-bottom:6px;">Daily Due Queue (' + due.length + ' remaining) · EF ' + (current.ef || 2.5) + ' · Reps ' + (current.reps || 0) + '</div>' +
        '<div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;padding:16px;min-height:92px;margin-bottom:10px;">' +
        '<div style="font-size:15px;font-weight:700;margin-bottom:8px;">' + esc(current.front) + '</div>' +
        (state.reviewFlipped ? '<div style="border-top:1px dashed #cbd5e1;padding-top:8px;color:#1e293b;line-height:1.45;">' + esc(current.back) + '</div>' : '<div style="color:#64748b;font-size:13px;">Tap Flip to reveal answer</div>') +
        '</div>' +
        '<div class="' + PREFIX + 'row">' +
        '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnDark" data-act="flip">' + (state.reviewFlipped ? 'Hide Answer' : 'Flip Card') + '</button>' +
        '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnDanger" data-grade="1">Again (' + preview(1) + ')</button>' +
        '<button type="button" class="' + PREFIX + 'btn" data-grade="3">Hard (' + preview(3) + ')</button>' +
        '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-grade="4">Good (' + preview(4) + ')</button>' +
        '<button type="button" class="' + PREFIX + 'btn" data-grade="5">Easy (' + preview(5) + ')</button>' +
        '</div>';
      rev.querySelector('[data-act="flip"]').addEventListener('click', () => {
        state.reviewFlipped = !state.reviewFlipped;
        renderSm2Tab(body);
      });
      rev.querySelectorAll('[data-grade]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const q = Number(btn.getAttribute('data-grade'));
          const idx = state.deck.findIndex((c) => c.id === current.id);
          if (idx >= 0) {
            state.deck[idx] = sm2Schedule(state.deck[idx], q, Date.now());
            await saveDeck();
          }
          state.reviewFlipped = false;
          state.reviewCardId = null;
          renderSm2Tab(body);
        });
      });
    } else {
      rev.innerHTML = '<p style="margin:0;color:#15803d;font-weight:600;">All caught up! No cards due right now.</p>';
    }
    body.appendChild(rev);

    // Add Card + Import/Export
    const addBox = document.createElement('div');
    addBox.className = PREFIX + 'card';
    addBox.innerHTML =
      '<strong style="display:block;font-size:13px;margin-bottom:6px;">Add Flashcard / Deck Import-Export</strong>' +
      '<div class="' + PREFIX + 'grid2" style="margin-bottom:8px;">' +
      '<input type="text" class="' + PREFIX + 'input" data-f="front" placeholder="Front (question / term)">' +
      '<input type="text" class="' + PREFIX + 'input" data-f="back" placeholder="Back (answer / definition)">' +
      '</div>' +
      '<div class="' + PREFIX + 'row">' +
      '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-act="add">Add Card</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="exp-json">Export JSON</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="exp-csv">Export CSV</button>' +
      '<label class="' + PREFIX + 'btn" style="cursor:pointer;">Import JSON<input type="file" accept=".json,application/json" style="display:none;" data-act="imp-json"></label>' +
      '</div>';
    body.appendChild(addBox);

    addBox.querySelector('[data-act="add"]').addEventListener('click', async () => {
      const f = addBox.querySelector('[data-f="front"]').value.trim();
      const b = addBox.querySelector('[data-f="back"]').value.trim();
      if (!f || !b) { showToast('Both front and back are required.'); return; }
      state.deck.push({ id: uid('card_'), front: f, back: b, tag: 'manual', reps: 0, interval: 0, ef: 2.5, lapses: 0, reviews: 0, dueDate: Date.now() });
      await saveDeck();
      showToast('Card added to SM-2 deck.');
      renderSm2Tab(body);
    });
    addBox.querySelector('[data-act="exp-json"]').addEventListener('click', () => {
      downloadBlob(JSON.stringify(state.deck, null, 2), 'sds-sm2-deck.json', 'application/json;charset=utf-8');
      showToast('Exported sds-sm2-deck.json');
    });
    addBox.querySelector('[data-act="exp-csv"]').addEventListener('click', () => {
      const lines = [
        toCsvLine(['id', 'front', 'back', 'tag', 'reps', 'interval', 'ef', 'dueDate']),
        ...state.deck.map((c) => toCsvLine([c.id, c.front, c.back, c.tag || '', c.reps || 0, c.interval || 0, c.ef || 2.5, c.dueDate || 0]))
      ];
      downloadBlob(lines.join('\n'), 'sds-sm2-deck.csv', 'text/csv;charset=utf-8');
      showToast('Exported formula-safe sds-sm2-deck.csv');
    });
    addBox.querySelector('[data-act="imp-json"]').addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || '[]'));
          if (!Array.isArray(parsed)) throw new Error('Expected JSON array');
          let added = 0;
          parsed.forEach((item) => {
            if (item && item.front && item.back) {
              state.deck.push({
                id: item.id || uid('card_'),
                front: String(item.front),
                back: String(item.back),
                tag: String(item.tag || 'imported'),
                reps: Number.isFinite(Number(item.reps)) ? Math.max(0, Math.floor(Number(item.reps))) : 0,
                interval: Number.isFinite(Number(item.interval)) ? Math.max(0, Number(item.interval)) : 0,
                ef: Number.isFinite(Number(item.ef)) ? Math.max(1.3, Number(item.ef)) : 2.5,
                lapses: Number.isFinite(Number(item.lapses)) ? Math.max(0, Math.floor(Number(item.lapses))) : 0,
                reviews: Number.isFinite(Number(item.reviews)) ? Math.max(0, Math.floor(Number(item.reviews))) : 0,
                dueDate: Number.isFinite(Number(item.dueDate)) ? Number(item.dueDate) : Date.now()
              });
              added += 1;
            }
          });
          await saveDeck();
          showToast('Imported ' + added + ' card(s).');
          renderSm2Tab(body);
        } catch (_e) {
          showToast('Invalid JSON deck file.');
        }
      };
      reader.readAsText(file);
    });

    // Deck table
    const tbl = document.createElement('div');
    tbl.className = PREFIX + 'card ' + PREFIX + 'tblWrap';
    if (!state.deck.length) {
      tbl.innerHTML = '<p style="margin:0;color:#475569;font-size:13px;">Your SM-2 deck is empty. Add cards here or push from Key Terms.</p>';
    } else {
      tbl.innerHTML = '<table style="border-collapse:collapse;width:100%;font-size:12px;">' +
        '<tr><th style="border:1px solid #cbd5e1;padding:6px;text-align:left;background:#f1f5f9;">Front</th>' +
        '<th style="border:1px solid #cbd5e1;padding:6px;text-align:left;background:#f1f5f9;">Interval</th>' +
        '<th style="border:1px solid #cbd5e1;padding:6px;text-align:left;background:#f1f5f9;">EF</th>' +
        '<th style="border:1px solid #cbd5e1;padding:6px;text-align:left;background:#f1f5f9;">Action</th></tr>' +
        state.deck.map((c) => {
          const confirming = state.deleteConfirmId === c.id;
          return '<tr><td style="border:1px solid #cbd5e1;padding:6px;">' + esc(c.front) + '</td>' +
            '<td style="border:1px solid #cbd5e1;padding:6px;">' + (c.interval || 0) + 'd</td>' +
            '<td style="border:1px solid #cbd5e1;padding:6px;">' + (c.ef || 2.5) + '</td>' +
            '<td style="border:1px solid #cbd5e1;padding:6px;">' +
            (confirming
              ? '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnDanger" data-del-yes="' + esc(c.id) + '">Confirm</button> ' +
                '<button type="button" class="' + PREFIX + 'btn" data-del-no="1">Cancel</button>'
              : '<button type="button" class="' + PREFIX + 'btn" data-del="' + esc(c.id) + '">Delete</button>') +
            '</td></tr>';
        }).join('') +
        '</table>';
      tbl.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
        state.deleteConfirmId = b.getAttribute('data-del');
        renderSm2Tab(body);
      }));
      tbl.querySelectorAll('[data-del-no]').forEach((b) => b.addEventListener('click', () => {
        state.deleteConfirmId = null;
        renderSm2Tab(body);
      }));
      tbl.querySelectorAll('[data-del-yes]').forEach((b) => b.addEventListener('click', async () => {
        const id = b.getAttribute('data-del-yes');
        state.deck = state.deck.filter((c) => c.id !== id);
        state.deleteConfirmId = null;
        await saveDeck();
        renderSm2Tab(body);
      }));
    }
    body.appendChild(tbl);
  }

  function renderTermsTab(body) {
    if (!body || !body.isConnected) return;
    body.innerHTML = '';
    body.appendChild(makeSourceInputBlock());
    const actions = document.createElement('div');
    actions.className = PREFIX + 'row';
    actions.innerHTML =
      '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-act="gen">Extract Key Terms & Definitions</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="push-sm2">Push All to SM-2 Deck</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="push-ed">Insert Glossary into #s3WordEditor</button>';
    body.appendChild(actions);

    actions.querySelector('[data-act="gen"]').addEventListener('click', () => {
      if (!state.sourceText.trim()) { showToast('Add source notes first.'); return; }
      state.terms = extractKeyTerms(state.sourceText, { maxTerms: 20 });
      renderTermsTab(body);
    });
    actions.querySelector('[data-act="push-sm2"]').addEventListener('click', async () => {
      if (!state.terms.length) { showToast('Extract key terms first.'); return; }
      state.terms.forEach((t) => {
        state.deck.push({
          id: uid('card_'),
          front: 'Define: ' + t.term,
          back: t.definition || t.context,
          tag: 'key-term',
          reps: 0, interval: 0, ef: 2.5, lapses: 0, reviews: 0, dueDate: Date.now()
        });
      });
      await saveDeck();
      showToast('Pushed ' + state.terms.length + ' card(s) to SM-2 deck.');
    });
    actions.querySelector('[data-act="push-ed"]').addEventListener('click', () => {
      if (!state.terms.length) { showToast('Extract key terms first.'); return; }
      const html = '<table style="border-collapse:collapse;width:100%;border:1px solid #cbd5e1;">' +
        '<tr><th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Term</th><th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Definition / Context</th></tr>' +
        state.terms.map((t) => '<tr><td style="border:1px solid #cbd5e1;padding:6px;font-weight:600;">' + esc(t.term) + '</td><td style="border:1px solid #cbd5e1;padding:6px;">' + esc(t.definition || t.context) + '</td></tr>').join('') +
        '</table>';
      const md = state.terms.map((t) => '- **' + t.term + '**: ' + (t.definition || t.context)).join('\n');
      showToast(insertIntoWordEditor(html, md).message);
    });

    const box = document.createElement('div');
    box.className = PREFIX + 'card ' + PREFIX + 'tblWrap';
    if (!state.terms.length) {
      box.innerHTML = '<p style="margin:0;color:#475569;font-size:13px;">Click <strong>Extract Key Terms & Definitions</strong> to build an editable glossary.</p>';
    } else {
      box.innerHTML = '<table style="border-collapse:collapse;width:100%;font-size:12px;">' +
        '<tr><th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Term</th>' +
        '<th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Definition (editable)</th>' +
        '<th style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;text-align:left;">Score</th></tr>' +
        state.terms.map((t, i) =>
          '<tr><td style="border:1px solid #cbd5e1;padding:6px;width:24%;"><input type="text" class="' + PREFIX + 'input" data-ti="' + i + '" value="' + esc(t.term) + '" style="width:100%;"></td>' +
          '<td style="border:1px solid #cbd5e1;padding:6px;width:66%;"><input type="text" class="' + PREFIX + 'input" data-di="' + i + '" value="' + esc(t.definition || t.context) + '" style="width:100%;"></td>' +
          '<td style="border:1px solid #cbd5e1;padding:6px;width:10%;text-align:center;">' + t.score + '</td></tr>'
        ).join('') + '</table>';
      box.querySelectorAll('[data-ti]').forEach((inp) => inp.addEventListener('input', () => {
        state.terms[Number(inp.getAttribute('data-ti'))].term = inp.value;
      }));
      box.querySelectorAll('[data-di]').forEach((inp) => inp.addEventListener('input', () => {
        state.terms[Number(inp.getAttribute('data-di'))].definition = inp.value;
      }));
    }
    body.appendChild(box);
  }

  function renderSynthTab(body) {
    if (!body || !body.isConnected) return;
    body.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = PREFIX + 'grid2';
    [0, 1, 2].forEach((i) => {
      const card = document.createElement('div');
      card.className = PREFIX + 'card';
      card.innerHTML =
        '<strong style="display:block;font-size:13px;margin-bottom:6px;">Source ' + (i + 1) + (i === 2 ? ' (optional)' : '') + '</strong>' +
        '<textarea class="' + PREFIX + 'textarea" data-si="' + i + '" placeholder="Paste excerpt ' + (i + 1) + '...">' + esc(state.synthSources[i] || '') + '</textarea>';
      card.querySelector('textarea').addEventListener('input', (ev) => {
        state.synthSources[i] = ev.target.value;
      });
      grid.appendChild(card);
    });
    body.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = PREFIX + 'row';
    actions.innerHTML =
      '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-act="cmp">Compare & Synthesize</button>' +
      '<button type="button" class="' + PREFIX + 'btn" data-act="push-ed">Push Outline to #s3WordEditor</button>';
    body.appendChild(actions);

    actions.querySelector('[data-act="cmp"]').addEventListener('click', () => {
      state.synthResult = compareSources(state.synthSources);
      renderSynthTab(body);
    });
    actions.querySelector('[data-act="push-ed"]').addEventListener('click', () => {
      if (!state.synthResult || !state.synthResult.outline) { showToast('Run comparison first.'); return; }
      const html = '<pre style="white-space:pre-wrap;font-family:system-ui,sans-serif;">' + esc(state.synthResult.outline) + '</pre>';
      showToast(insertIntoWordEditor(html, state.synthResult.outline).message);
    });

    const out = document.createElement('div');
    out.className = PREFIX + 'card';
    if (!state.synthResult) {
      out.innerHTML = '<p style="margin:0;color:#475569;font-size:13px;">Paste 2–3 excerpts and click <strong>Compare & Synthesize</strong>.</p>';
    } else {
      const pairHtml = state.synthResult.pairs.map((p) =>
        '<div style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;display:inline-block;margin:0 6px 6px 0;font-size:12px;">' +
        '<strong>' + esc(p.a) + ' vs ' + esc(p.b) + '</strong>: Jaccard ' + p.jaccard + '% · Cosine ' + p.cosine + '%</div>'
      ).join('');
      const sharedHtml = state.synthResult.sharedThemes.length
        ? state.synthResult.sharedThemes.map((t) => '<span style="display:inline-block;padding:3px 8px;margin:2px;background:#dcfce7;color:#14532d;border-radius:999px;font-size:12px;">' + esc(t.term) + '</span>').join('')
        : '<span style="color:#64748b;font-size:12px;">No shared keywords detected.</span>';
      out.innerHTML =
        '<div style="margin-bottom:8px;">' + pairHtml + '</div>' +
        '<div style="margin-bottom:8px;"><strong style="font-size:12px;">Shared Themes:</strong><div style="margin-top:4px;">' + sharedHtml + '</div></div>' +
        '<pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin:0;">' + esc(state.synthResult.outline) + '</pre>';
    }
    body.appendChild(out);
  }

  const QUICK_TOOLS = [
    { id: 'eli5', label: '1. ELI5 Simplifier' },
    { id: 'passive', label: '2. Passive Voice Check' },
    { id: 'bulletsToProse', label: '3. Bullets -> Prose' },
    { id: 'proseToBullets', label: '4. Prose -> Bullets' },
    { id: 'acronyms', label: '5. Acronym Table' },
    { id: 'readability', label: '6. Read Time & FK Grade' },
    { id: 'numbers', label: '7. Numbers & Formulas' },
    { id: 'questions', label: '8. Question Checklist' },
    { id: 'viva', label: '9. 5-Q Viva Prompts' },
    { id: 'stripFillers', label: '10. Strip Filler Words' },
    { id: 'hedging', label: '11. Highlight Hedging' },
    { id: 'density', label: '12. Keyword Density Bar' },
    { id: 'citationNeeded', label: '13. [citation needed]' },
    { id: 'cheatSheet', label: '14. MD Cheat-Sheet DL' },
    { id: 'pushEditor', label: '15. Push to #s3WordEditor' }
  ];

  function renderQuickTab(body) {
    if (!body || !body.isConnected) return;
    body.innerHTML = '';
    body.appendChild(makeSourceInputBlock());
    const grid = document.createElement('div');
    grid.className = PREFIX + 'toolGrid';
    QUICK_TOOLS.forEach((tool) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = PREFIX + 'btn';
      btn.textContent = tool.label;
      btn.addEventListener('click', () => {
        if (!state.sourceText.trim() && tool.id !== 'pushEditor') {
          showToast('Add source notes first.');
          return;
        }
        const hasPriorOutput = state.quickOutput && state.quickOutput.id !== 'pushEditor';
        const opts = tool.id === 'pushEditor' && hasPriorOutput
          ? { html: state.quickOutput.html }
          : undefined;
        const textArg = tool.id === 'pushEditor' && hasPriorOutput
          ? state.quickOutput.text
          : state.sourceText;
        state.quickOutput = runQuickStudyTool(tool.id, textArg, opts);
        if (tool.id === 'cheatSheet') showToast('Downloaded sds-study-cheatsheet.md');
        if (tool.id === 'pushEditor') showToast(state.quickOutput.text);
        renderQuickTab(body);
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);

    const out = document.createElement('div');
    out.className = PREFIX + 'card ' + PREFIX + 'tblWrap';
    if (state.quickOutput) {
      out.innerHTML =
        '<div class="' + PREFIX + 'row" style="justify-content:space-between;margin-bottom:8px;">' +
        '<strong>' + esc(state.quickOutput.title) + '</strong>' +
        '<button type="button" class="' + PREFIX + 'btn" data-act="push-out">Push Output to #s3WordEditor</button>' +
        '</div>' +
        '<div>' + state.quickOutput.html + '</div>';
      out.querySelector('[data-act="push-out"]').addEventListener('click', () => {
        showToast(insertIntoWordEditor(state.quickOutput.html, state.quickOutput.text).message);
      });
    } else {
      out.innerHTML = '<p style="margin:0;color:#475569;font-size:13px;">Run any of the 15 quick study & writing actions above.</p>';
    }
    body.appendChild(out);
  }

  function renderModal() {
    injectStyles();
    let modal = document.getElementById(MODAL_ID);
    if (!modal) {
      modal = document.createElement('div');
      modal.id = MODAL_ID;
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'AI Exam & Research Workbench');
      modal.innerHTML =
        '<div class="' + PREFIX + 'sheet">' +
        '<div class="' + PREFIX + 'hdr">' +
        '<span class="' + PREFIX + 'title">AI Exam & Research Workbench</span>' +
        '<button type="button" class="' + PREFIX + 'btn ' + PREFIX + 'btnDark" data-act="close" aria-label="Close">Close</button>' +
        '</div>' +
        '<div class="' + PREFIX + 'tabs" role="tablist"></div>' +
        '<div class="' + PREFIX + 'body"></div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', (ev) => {
        if (ev.target === modal) close();
      });
      modal.querySelector('[data-act="close"]').addEventListener('click', () => close());
    }

    let toast = document.getElementById(PREFIX + 'toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = PREFIX + 'toast';
      toast.className = PREFIX + 'toast';
      document.body.appendChild(toast);
    }

    const tabs = [
      { id: 'cornell', label: 'Cornell Notes' },
      { id: 'cloze', label: 'Cloze Quiz' },
      { id: 'sm2', label: 'SM-2 Scheduler' },
      { id: 'terms', label: 'Key Terms' },
      { id: 'synth', label: 'Multi-Doc Synthesis' },
      { id: 'quick', label: 'Quick Study Tools (15)' }
    ];
    const tabBar = modal.querySelector('.' + PREFIX + 'tabs');
    tabBar.innerHTML = '';
    tabs.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = PREFIX + 'tab' + (state.activeTab === t.id ? ' ' + PREFIX + 'active' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', state.activeTab === t.id ? 'true' : 'false');
      b.textContent = t.label;
      b.addEventListener('click', () => {
        state.activeTab = t.id;
        renderModal();
      });
      tabBar.appendChild(b);
    });

    renderActiveTab(modal.querySelector('.' + PREFIX + 'body'));
  }

  async function open(tab) {
    if (tab && typeof tab === 'string') state.activeTab = tab;
    if (!state.sourceText) {
      const edText = readWordEditorText();
      if (edText.trim()) state.sourceText = edText;
    }
    await loadDeck();
    state.open = true;
    renderModal();
    // Once-only Escape keydown guard
    if (!escapeHandlerBound) {
      escapeHandlerBound = (ev) => {
        if (ev.key === 'Escape' && state.open) {
          ev.stopPropagation();
          close();
        }
      };
      document.addEventListener('keydown', escapeHandlerBound);
    }
  }

  function close() {
    state.open = false;
    const modal = document.getElementById(MODAL_ID);
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    if (escapeHandlerBound) {
      document.removeEventListener('keydown', escapeHandlerBound);
      escapeHandlerBound = null;
    }
  }

  /* ------------------------------------------------------------------------
   * Command Registration & Global API
   * ---------------------------------------------------------------------- */
  function registerCommand() {
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      try {
        window.SDSCmd.register({
          id: CMD_ID,
          label: 'AI: Exam & Research Workbench',
          category: 'Wave 5',
          module: 'collab',
          keywords: 'cornell notes cloze quiz spaced repetition sm2 flashcards key terms synthesis study',
          run: () => open()
        });
      } catch (_e) { /* noop */ }
    }
  }

  registerCommand();

  window.__sdsR5AiExamLab = {
    __loaded: true,
    open,
    close,
    buildCornellNotes,
    buildClozeQuiz,
    sm2Schedule,
    extractKeyTerms,
    compareSources,
    runQuickStudyTool
  };
})();

/* ===== WAVE 5 PACK: r5_07_collab_review_governance_hub.js ===== */
/* SDS PDF Studio - Wave 5 Pack #7
 * Team Review & Governance Hub (modules/collab-suite.js)
 * 5 Large Engines + 15 Atomic Governance/Compliance Micro-Tools
 * Self-contained IIFE, zero external dependencies.
 */
(function () {
  'use strict';

  const MODULE_ID = 'r5-open-collab-gov';
  const CSS_PREFIX = 'r5CGov_';
  const STORE_LEDGER_KEY = 'r5_cg_signoff_ledger_v1';
  const STORE_CHECKLIST_KEY = 'r5_cg_checklist_v1';
  const BLOB_REVOKE_MS = 45000;

  if (typeof window !== 'undefined' && window.__sdsR5CollabGov && window.__sdsR5CollabGov.__loaded) {
    return;
  }

  /* =========================
   * Host & Safety Helpers
   * ========================= */

  const memoryStore = Object.create(null);

  function getEditorEl() {
    if (typeof document === 'undefined') return null;
    return document.getElementById('s3WordEditor');
  }

  function htmlToTextInert(html) {
    if (html === null || html === undefined) return '';
    const str = String(html);
    if (typeof DOMParser !== 'undefined') {
      const parser = new DOMParser();
      const doc = parser.parseFromString(str, 'text/html');
      return doc && doc.body ? (doc.body.textContent || '') : '';
    }
    return str.replace(/<[^>]{0,1000}>/g, '');
  }

  function readEditorText() {
    const el = getEditorEl();
    if (!el) return '';
    if (typeof el.value === 'string') return el.value;
    if (typeof el.innerText === 'string') return el.innerText;
    return el.textContent || '';
  }

  function writeEditorText(text) {
    const el = getEditorEl();
    if (!el) return false;
    const val = String(text == null ? '' : text);
    if (typeof el.value === 'string') {
      el.value = val;
    } else {
      el.textContent = val;
    }
    try {
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {
      /* ignore */
    }
    return true;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(text) {
    return String(text == null ? '' : text)
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .join('\n')
      .trim();
  }

  function sanitizeCsvCell(raw) {
    if (raw === null || raw === undefined) return '';
    let s = String(raw);
    const isPlainNegativeNumber = /^-\d+(\.\d+)?$/.test(s.trim());
    if (!isPlainNegativeNumber && /^\s*[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    if (/[",\n\r]/.test(s)) {
      s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function downloadBlob(content, filename, mimeType) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return { ok: false, reason: 'Download unavailable in this environment' };
    }
    const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
      try {
        URL.revokeObjectURL(url);
      } catch (_) {
        /* ignore */
      }
    }, BLOB_REVOKE_MS);
    return { ok: true, filename, revokeMs: BLOB_REVOKE_MS };
  }

  async function storePut(key, value) {
    memoryStore[key] = value;
    try {
      if (typeof window !== 'undefined' && window.SDSStore && typeof window.SDSStore.put === 'function') {
        await window.SDSStore.put('meta', { key, value });
        return true;
      }
    } catch (_) {
      /* fallback below */
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      }
    } catch (_) {
      /* ignore */
    }
    return false;
  }

  async function storeGet(key, fallback) {
    try {
      if (typeof window !== 'undefined' && window.SDSStore && typeof window.SDSStore.get === 'function') {
        const rec = await window.SDSStore.get('meta', key);
        if (rec !== undefined && rec !== null) {
          return Object.prototype.hasOwnProperty.call(rec, 'value') ? rec.value : rec;
        }
      }
    } catch (_) {
      /* fallback below */
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(key);
        if (raw !== null) return JSON.parse(raw);
      }
    } catch (_) {
      /* ignore */
    }
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : fallback;
  }

  async function sha256Hex(text) {
    const input = String(text == null ? '' : text);
    const subtle =
      typeof crypto !== 'undefined' && crypto && crypto.subtle
        ? crypto.subtle
        : null;
    if (subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const buf = await subtle.digest('SHA-256', data);
      const arr = Array.from(new Uint8Array(buf));
      return arr.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Minimal deterministic fallback for non-secure test contexts without WebCrypto
    if (typeof require === 'function') {
      try {
        return require('crypto').createHash('sha256').update(input, 'utf8').digest('hex');
      } catch (_) {
        /* ignore */
      }
    }
    throw new Error('WebCrypto SHA-256 is unavailable in this context.');
  }

  /* =========================
   * Engine 1: 3-Way Merge Resolver
   * ========================= */

  function splitLines(text) {
    const s = String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    return s === '' ? [] : s.split('\n');
  }

  function lcsPairs(a, b) {
    const n = a.length;
    const m = b.length;
    let start = 0;
    while (start < n && start < m && a[start] === b[start]) start++;
    let endA = n;
    let endB = m;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
      endA--;
      endB--;
    }
    const pairs = [];
    for (let i = 0; i < start; i++) pairs.push([i, i]);

    const midN = endA - start;
    const midM = endB - start;
    if (midN > 0 && midM > 0) {
      if (midN * midM <= 250000) {
        const dp = new Array(midN + 1);
        for (let i = 0; i <= midN; i++) dp[i] = new Int32Array(midM + 1);
        for (let i = midN - 1; i >= 0; i--) {
          for (let j = midM - 1; j >= 0; j--) {
            if (a[start + i] === b[start + j]) {
              dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
              dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
            }
          }
        }
        let i = 0;
        let j = 0;
        while (i < midN && j < midM) {
          if (a[start + i] === b[start + j]) {
            pairs.push([start + i, start + j]);
            i++;
            j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            i++;
          } else {
            j++;
          }
        }
      } else {
        // Safe linear anchor fallback for very large files
        const mapB = new Map();
        for (let j = start; j < endB; j++) {
          const arr = mapB.get(b[j]);
          if (arr) arr.push(j);
          else mapB.set(b[j], [j]);
        }
        let lastB = start - 1;
        for (let i = start; i < endA; i++) {
          const positions = mapB.get(a[i]);
          if (!positions) continue;
          let lo = 0;
          let hi = positions.length;
          while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (positions[mid] <= lastB) lo = mid + 1;
            else hi = mid;
          }
          if (lo < positions.length) {
            pairs.push([i, positions[lo]]);
            lastB = positions[lo];
          }
        }
      }
    }

    for (let k = 0; k < n - endA; k++) {
      pairs.push([endA + k, endB + k]);
    }
    return pairs;
  }

  function buildBaseEditMap(baseLines, otherLines) {
    const pairs = lcsPairs(baseLines, otherLines);
    const edits = [];
    let bi = 0;
    let oi = 0;
    for (let p = 0; p < pairs.length; p++) {
      const [pb, po] = pairs[p];
      if (pb > bi || po > oi) {
        edits.push({
          baseStart: bi,
          baseEnd: pb,
          lines: otherLines.slice(oi, po)
        });
      }
      bi = pb + 1;
      oi = po + 1;
    }
    if (bi < baseLines.length || oi < otherLines.length) {
      edits.push({
        baseStart: bi,
        baseEnd: baseLines.length,
        lines: otherLines.slice(oi)
      });
    }
    return edits;
  }

  function linesEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function applyEditsToRange(baseLines, rangeStart, rangeEnd, edits) {
    const out = [];
    let cursor = rangeStart;
    for (let i = 0; i < edits.length; i++) {
      const e = edits[i];
      if (e.baseStart > cursor) {
        for (let k = cursor; k < e.baseStart; k++) out.push(baseLines[k]);
      }
      for (let k = 0; k < e.lines.length; k++) out.push(e.lines[k]);
      cursor = e.baseEnd;
    }
    if (cursor < rangeEnd) {
      for (let k = cursor; k < rangeEnd; k++) out.push(baseLines[k]);
    }
    return out;
  }

  function mergeThreeWay(baseText, oursText, theirsText) {
    const baseLines = splitLines(baseText);
    const oursLines = splitLines(oursText);
    const theirsLines = splitLines(theirsText);

    const editsO = buildBaseEditMap(baseLines, oursLines);
    const editsT = buildBaseEditMap(baseLines, theirsLines);

    const hunks = [];
    let autoMergedCount = 0;
    let conflictCount = 0;
    let hunkCounter = 1;

    let cursor = 0;
    let io = 0;
    let it = 0;

    while (io < editsO.length || it < editsT.length) {
      const nextO = io < editsO.length ? editsO[io] : null;
      const nextT = it < editsT.length ? editsT[it] : null;

      let start;
      if (nextO && nextT) {
        start = Math.min(nextO.baseStart, nextT.baseStart);
      } else {
        start = nextO ? nextO.baseStart : nextT.baseStart;
      }

      if (start > cursor) {
        hunks.push({
          id: 'ctx_' + hunkCounter++,
          type: 'context',
          base: baseLines.slice(cursor, start),
          ours: baseLines.slice(cursor, start),
          theirs: baseLines.slice(cursor, start),
          resolved: baseLines.slice(cursor, start),
          resolution: 'base'
        });
        cursor = start;
      }

      // Collect overlapping/touching edits from both sides into a single region
      let end = start;
      const grpO = [];
      const grpT = [];
      if (nextO && nextO.baseStart === start) {
        end = Math.max(end, nextO.baseEnd);
        grpO.push(nextO);
        io++;
      } else if (nextT && nextT.baseStart === start) {
        end = Math.max(end, nextT.baseEnd);
        grpT.push(nextT);
        it++;
      }

      let expanded = true;
      while (expanded) {
        expanded = false;
        while (io < editsO.length && (editsO[io].baseStart < end || (editsO[io].baseStart === start && start === end))) {
          end = Math.max(end, editsO[io].baseEnd);
          grpO.push(editsO[io]);
          io++;
          expanded = true;
        }
        while (it < editsT.length && (editsT[it].baseStart < end || (editsT[it].baseStart === start && start === end))) {
          end = Math.max(end, editsT[it].baseEnd);
          grpT.push(editsT[it]);
          it++;
          expanded = true;
        }
      }

      const baseSlice = baseLines.slice(start, end);
      const oursSlice = applyEditsToRange(baseLines, start, end, grpO);
      const theirsSlice = applyEditsToRange(baseLines, start, end, grpT);

      if (grpO.length > 0 && grpT.length === 0) {
        autoMergedCount++;
        hunks.push({
          id: 'auto_' + hunkCounter++,
          type: 'auto-ours',
          base: baseSlice,
          ours: oursSlice,
          theirs: theirsSlice,
          resolved: oursSlice,
          resolution: 'ours'
        });
      } else if (grpT.length > 0 && grpO.length === 0) {
        autoMergedCount++;
        hunks.push({
          id: 'auto_' + hunkCounter++,
          type: 'auto-theirs',
          base: baseSlice,
          ours: oursSlice,
          theirs: theirsSlice,
          resolved: theirsSlice,
          resolution: 'theirs'
        });
      } else if (linesEqual(oursSlice, theirsSlice)) {
        autoMergedCount++;
        hunks.push({
          id: 'auto_' + hunkCounter++,
          type: 'auto-same',
          base: baseSlice,
          ours: oursSlice,
          theirs: theirsSlice,
          resolved: oursSlice,
          resolution: 'ours'
        });
      } else {
        conflictCount++;
        hunks.push({
          id: 'conflict_' + hunkCounter++,
          type: 'conflict',
          base: baseSlice,
          ours: oursSlice,
          theirs: theirsSlice,
          resolved: null,
          resolution: null
        });
      }

      cursor = end;
    }

    if (cursor < baseLines.length) {
      const tail = baseLines.slice(cursor);
      hunks.push({
        id: 'ctx_' + hunkCounter++,
        type: 'context',
        base: tail,
        ours: tail,
        theirs: tail,
        resolved: tail,
        resolution: 'base'
      });
    }

    const built = buildMergedOutput(hunks);
    return {
      hunks,
      autoMergedCount,
      conflictCount,
      unresolvedCount: built.unresolvedCount,
      mergedText: built.text
    };
  }

  function buildMergedOutput(hunks) {
    const out = [];
    let unresolvedCount = 0;
    for (let i = 0; i < hunks.length; i++) {
      const h = hunks[i];
      if (h.type === 'conflict' && !h.resolution) {
        unresolvedCount++;
        out.push('<<<<<<< OURS');
        for (let k = 0; k < h.ours.length; k++) out.push(h.ours[k]);
        out.push('||||||| BASE');
        for (let k = 0; k < h.base.length; k++) out.push(h.base[k]);
        out.push('=======');
        for (let k = 0; k < h.theirs.length; k++) out.push(h.theirs[k]);
        out.push('>>>>>>> THEIRS');
      } else {
        let chosen = h.resolved || h.ours || [];
        if (h.resolution === 'ours') chosen = h.ours;
        else if (h.resolution === 'theirs') chosen = h.theirs;
        else if (h.resolution === 'base') chosen = h.base;
        else if (h.resolution === 'both') chosen = h.ours.concat(h.theirs);
        for (let k = 0; k < chosen.length; k++) out.push(chosen[k]);
      }
    }
    return { text: out.join('\n'), unresolvedCount };
  }

  /* =========================
   * Engine 2: Change-Log & Release Notes Generator
   * ========================= */

  function isHeadingLine(line) {
    const t = String(line || '').trim();
    if (!t) return false;
    if (/^#{1,6}\s+\S/.test(t)) return true;
    if (/^\d+(\.\d+){0,3}\s+[A-Z][A-Za-z0-9 _:-]{2,80}$/.test(t)) return true;
    if (t.length >= 4 && t.length <= 60 && /^[A-Z0-9 &/:_-]+$/.test(t) && /[A-Z]{2,}/.test(t)) return true;
    return false;
  }

  function extractNumbers(line) {
    const re = /(?:[$€£₹]\s*)?-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?/g;
    const matches = [];
    let m;
    while ((m = re.exec(line)) !== null) {
      const raw = m[0].trim();
      const num = parseFloat(raw.replace(/[$€£₹,\s%]/g, ''));
      if (!Number.isNaN(num)) matches.push({ raw, num, index: m.index });
    }
    return matches;
  }

  function generateChangelog(oldText, newText, options) {
    const opts = options || {};
    const title = opts.title || 'Release Notes & Audit Changelog';
    const version = opts.version || new Date().toISOString().slice(0, 10);
    const oldLines = splitLines(oldText);
    const newLines = splitLines(newText);

    const pairs = lcsPairs(oldLines, newLines);
    const added = [];
    const removed = [];
    const changed = [];
    const headingChanges = [];
    const metrics = [];

    let oi = 0;
    let ni = 0;

    function processGap(oStart, oEnd, nStart, nEnd) {
      const rem = oldLines.slice(oStart, oEnd).filter((l) => l.trim() !== '');
      const add = newLines.slice(nStart, nEnd).filter((l) => l.trim() !== '');
      const pairCount = Math.min(rem.length, add.length);

      for (let i = 0; i < pairCount; i++) {
        const before = rem[i];
        const after = add[i];
        if (isHeadingLine(before) || isHeadingLine(after)) {
          headingChanges.push({ from: before, to: after });
          changed.push({ type: 'heading', from: before, to: after });
        } else {
          changed.push({ type: 'text', from: before, to: after });
        }
        const numsB = extractNumbers(before);
        const numsA = extractNumbers(after);
        const minNums = Math.min(numsB.length, numsA.length);
        for (let k = 0; k < minNums; k++) {
          if (numsB[k].num !== numsA[k].num) {
            const delta = numsA[k].num - numsB[k].num;
            const pct = numsB[k].num !== 0 ? (delta / Math.abs(numsB[k].num)) * 100 : null;
            metrics.push({
              from: numsB[k].raw,
              to: numsA[k].raw,
              delta: Number(delta.toFixed(4)),
              pct: pct === null ? null : Number(pct.toFixed(1)),
              context: after.slice(0, 100)
            });
          }
        }
      }

      for (let i = pairCount; i < rem.length; i++) {
        removed.push(rem[i]);
        if (isHeadingLine(rem[i])) {
          headingChanges.push({ from: rem[i], to: null });
        }
      }
      for (let i = pairCount; i < add.length; i++) {
        added.push(add[i]);
        if (isHeadingLine(add[i])) {
          headingChanges.push({ from: null, to: add[i] });
        }
      }
    }

    for (let p = 0; p < pairs.length; p++) {
      const [po, pn] = pairs[p];
      if (po > oi || pn > ni) processGap(oi, po, ni, pn);
      oi = po + 1;
      ni = pn + 1;
    }
    if (oi < oldLines.length || ni < newLines.length) {
      processGap(oi, oldLines.length, ni, newLines.length);
    }

    const mdLines = [
      '# ' + title + ' (' + version + ')',
      '',
      'Summary: ' + added.length + ' added, ' + changed.length + ' changed, ' + removed.length + ' removed, ' + metrics.length + ' numeric changes.',
      ''
    ];
    mdLines.push('## Added');
    if (added.length) added.forEach((l) => mdLines.push('- ' + l));
    else mdLines.push('- _None_');

    mdLines.push('', '## Changed');
    if (changed.length) {
      changed.forEach((c) => {
        const tag = c.type === 'heading' ? '[Heading] ' : '';
        mdLines.push('- ' + tag + '~~' + c.from + '~~ -> **' + c.to + '**');
      });
    } else mdLines.push('- _None_');

    mdLines.push('', '## Removed');
    if (removed.length) removed.forEach((l) => mdLines.push('- ' + l));
    else mdLines.push('- _None_');

    mdLines.push('', '## Metrics');
    if (metrics.length) {
      metrics.forEach((m) => {
        const sign = m.delta >= 0 ? '+' : '';
        const pctStr = m.pct !== null ? ' (' + sign + m.pct + '%)' : '';
        mdLines.push('- `' + m.from + '` -> `' + m.to + '` (' + sign + m.delta + pctStr + ') — ' + m.context);
      });
    } else mdLines.push('- _None_');

    const markdown = mdLines.join('\n');

    const htmlParts = [
      '<section class="r5-changelog">',
      '<h1>' + escapeHtml(title) + ' <small>(' + escapeHtml(version) + ')</small></h1>',
      '<p><strong>Summary:</strong> ' + added.length + ' added, ' + changed.length + ' changed, ' + removed.length + ' removed, ' + metrics.length + ' numeric changes.</p>',
      '<h2>Added</h2>',
      added.length ? '<ul>' + added.map((l) => '<li>' + escapeHtml(l) + '</li>').join('') + '</ul>' : '<p><em>None</em></p>',
      '<h2>Changed</h2>',
      changed.length
        ? '<ul>' + changed.map((c) => '<li>' + (c.type === 'heading' ? '<strong>[Heading]</strong> ' : '') + '<del>' + escapeHtml(c.from) + '</del> &rarr; <strong>' + escapeHtml(c.to) + '</strong></li>').join('') + '</ul>'
        : '<p><em>None</em></p>',
      '<h2>Removed</h2>',
      removed.length ? '<ul>' + removed.map((l) => '<li>' + escapeHtml(l) + '</li>').join('') + '</ul>' : '<p><em>None</em></p>',
      '<h2>Metrics</h2>',
      metrics.length
        ? '<ul>' + metrics.map((m) => {
            const sign = m.delta >= 0 ? '+' : '';
            const pctStr = m.pct !== null ? ' (' + sign + m.pct + '%)' : '';
            return '<li><code>' + escapeHtml(m.from) + '</code> &rarr; <code>' + escapeHtml(m.to) + '</code> (' + escapeHtml(sign + m.delta + pctStr) + ') &mdash; ' + escapeHtml(m.context) + '</li>';
          }).join('') + '</ul>'
        : '<p><em>None</em></p>',
      '</section>'
    ];

    return {
      title,
      version,
      added,
      changed,
      removed,
      headingChanges,
      metrics,
      markdown,
      html: htmlParts.join('\n')
    };
  }

  /* =========================
   * Engine 3: SHA-256 Approval Sign-Off Ledger
   * ========================= */

  function canonicalEntryPayload(entry) {
    return JSON.stringify({
      index: entry.index,
      timestamp: entry.timestamp,
      docTitle: entry.docTitle,
      docHash: entry.docHash,
      reviewerName: entry.reviewerName,
      role: entry.role,
      decision: entry.decision,
      notes: entry.notes,
      prevHash: entry.prevHash
    });
  }

  async function loadLedger() {
    const data = await storeGet(STORE_LEDGER_KEY, []);
    return Array.isArray(data) ? data : [];
  }

  async function signOffDocument(payload) {
    const p = payload || {};
    const docText = p.docText !== undefined ? String(p.docText) : readEditorText();
    const reviewerName = String(p.reviewerName || '').trim();
    if (!reviewerName) throw new Error('Reviewer name is required.');
    const allowed = ['Approved', 'Changes Requested', 'Rejected'];
    const decision = allowed.includes(p.decision) ? p.decision : 'Approved';
    const role = String(p.role || 'Reviewer').trim();
    const docTitle = String(p.docTitle || 'Untitled Document').trim();
    const notes = String(p.notes || '').trim();
    const timestamp = p.timestamp || new Date().toISOString();

    const entries = await loadLedger();
    const prevHash = entries.length > 0 ? entries[entries.length - 1].entryHash : 'GENESIS';
    const docHash = await sha256Hex(normalizeText(docText));

    const entry = {
      index: entries.length,
      id: 'sig_' + Date.now() + '_' + entries.length,
      timestamp,
      docTitle,
      docHash,
      reviewerName,
      role,
      decision,
      notes,
      prevHash,
      entryHash: ''
    };
    entry.entryHash = await sha256Hex(canonicalEntryPayload(entry));

    const next = entries.concat([entry]);
    await storePut(STORE_LEDGER_KEY, next);
    return { entry, ledgerSize: next.length, ledger: next };
  }

  async function verifyLedgerChain(providedEntries) {
    const entries = Array.isArray(providedEntries) ? providedEntries : await loadLedger();
    const details = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e || typeof e !== 'object') {
        return { valid: false, totalEntries: entries.length, brokenIndex: i, reason: 'Malformed entry object', details };
      }
      if (e.index !== i) {
        return { valid: false, totalEntries: entries.length, brokenIndex: i, reason: 'Index mismatch at ' + i, details };
      }
      const expectedPrev = i === 0 ? 'GENESIS' : entries[i - 1].entryHash;
      if (e.prevHash !== expectedPrev) {
        return { valid: false, totalEntries: entries.length, brokenIndex: i, reason: 'Broken prevHash link at entry #' + i, details };
      }
      const recomputed = await sha256Hex(canonicalEntryPayload(e));
      if (e.entryHash !== recomputed) {
        return { valid: false, totalEntries: entries.length, brokenIndex: i, reason: 'Hash mismatch (tampered payload) at entry #' + i, details };
      }
      details.push({ index: i, ok: true, entryHash: e.entryHash });
    }
    return { valid: true, totalEntries: entries.length, brokenIndex: -1, reason: entries.length ? 'All entries cryptographically verified.' : 'Ledger is empty (valid genesis state).', details };
  }

  /* =========================
   * Engine 4: PII & Secret Auto-Masker Engine
   * ========================= */

  function luhnCheck(numStr) {
    const digits = String(numStr || '').replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = parseInt(digits.charAt(i), 10);
      if (Number.isNaN(n)) return false;
      if (alt) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function partialMask(value, category) {
    const s = String(value);
    if (category === 'email') {
      const at = s.indexOf('@');
      if (at > 1) return s[0] + '***' + s.slice(at);
      return '***@***';
    }
    if (category === 'phone') {
      const digits = s.replace(/\D/g, '');
      const tail = digits.slice(-4);
      return '***-***-' + tail;
    }
    if (category === 'card') {
      const digits = s.replace(/\D/g, '');
      return '****-****-****-' + digits.slice(-4);
    }
    if (category === 'ssn') {
      return '***-**-' + s.slice(-4);
    }
    if (category === 'pan') {
      return s.slice(0, 3) + '****' + s.slice(-2);
    }
    if (category === 'aadhaar') {
      const digits = s.replace(/\D/g, '');
      return 'XXXX-XXXX-' + digits.slice(-4);
    }
    if (category === 'ipv4') {
      const parts = s.split('.');
      return parts.length === 4 ? parts[0] + '.' + parts[1] + '.*.*' : '*.*.*.*';
    }
    if (category === 'secret') {
      if (s.length <= 8) return '****';
      return s.slice(0, 4) + '****' + s.slice(-4);
    }
    return '[REDACTED]';
  }

  function isValidIpv4(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4) return false;
    for (let i = 0; i < 4; i++) {
      if (!/^\d{1,3}$/.test(parts[i])) return false;
      const n = Number(parts[i]);
      if (n < 0 || n > 255) return false;
    }
    return true;
  }

  function scanAndMaskPii(text, options) {
    const src = String(text == null ? '' : text);
    const opts = options || {};
    const mode = opts.mode === 'partial' ? 'partial' : 'tag';
    const enabled = Object.assign(
      {
        email: true,
        phone: true,
        card: true,
        ssn: true,
        inId: true,
        ipv4: true,
        secret: true
      },
      opts.categories || {}
    );

    const rules = [
      {
        key: 'secret',
        label: 'SECRET',
        enabled: !!enabled.secret,
        regex: /\b(?:sk-[A-Za-z0-9_-]{16,120}|AIza[0-9A-Za-z_-]{20,60}|ghp_[A-Za-z0-9]{20,80}|eyJ[A-Za-z0-9_-]{8,120}\.[A-Za-z0-9_-]{8,160}\.[A-Za-z0-9_-]{8,160}|Bearer\s+[A-Za-z0-9._-]{16,200})\b/g,
        validate: () => true
      },
      {
        key: 'email',
        label: 'EMAIL',
        enabled: !!enabled.email,
        regex: /\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,120}\.[A-Za-z]{2,24}\b/g,
        validate: () => true
      },
      {
        key: 'card',
        label: 'CARD',
        enabled: !!enabled.card,
        regex: /\b(?:\d[ -]?){13,18}\d\b/g,
        validate: (m) => luhnCheck(m)
      },
      {
        key: 'ssn',
        label: 'SSN',
        enabled: !!enabled.ssn,
        regex: /\b\d{3}-\d{2}-\d{4}\b/g,
        validate: () => true
      },
      {
        key: 'pan',
        group: 'inId',
        label: 'PAN',
        enabled: !!enabled.inId,
        regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
        validate: () => true
      },
      {
        key: 'aadhaar',
        group: 'inId',
        label: 'AADHAAR',
        enabled: !!enabled.inId,
        regex: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g,
        validate: (m, src, idx) => {
          const before = src ? src.slice(Math.max(0, idx - 6), idx) : '';
          const after = src ? src.slice(idx + m.length, idx + m.length + 6) : '';
          if (/\+$/.test(before) || /\d{3,4}[\s-]$/.test(before) || /^[\s-]\d{3,4}/.test(after)) return false;
          return true;
        }
      },
      {
        key: 'ipv4',
        label: 'IPV4',
        enabled: !!enabled.ipv4,
        regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
        validate: (m) => isValidIpv4(m)
      },
      {
        key: 'phone',
        label: 'PHONE',
        enabled: !!enabled.phone,
        regex: /(?:\+\d{10,15}\b|(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,5}[\s.-])\d{3,5}(?:[\s.-]?\d{4})?\b|\b[2-9]\d{9}\b)/g,
        validate: (m, src, idx) => {
          const digits = m.replace(/\D/g, '');
          if (digits.length < 10 || digits.length > 15) return false;
          if (luhnCheck(m)) return false;
          const before = src ? src.slice(Math.max(0, idx - 6), idx) : '';
          const after = src ? src.slice(idx + m.length, idx + m.length + 6) : '';
          if (/\d{3,4}[\s-]$/.test(before) || /^[\s-]\d{3,4}/.test(after)) return false;
          return true;
        }
      }
    ];

    const countsByCategory = {
      email: 0,
      phone: 0,
      card: 0,
      ssn: 0,
      inId: 0,
      ipv4: 0,
      secret: 0
    };
    const findings = [];
    const spans = [];

    for (let r = 0; r < rules.length; r++) {
      const rule = rules[r];
      if (!rule.enabled) continue;
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(src)) !== null) {
        const val = match[0];
        if (!rule.validate(val, src, match.index)) continue;
        const start = match.index;
        const end = start + val.length;
        // Skip overlaps with higher-priority rules (e.g. secret/card matched earlier)
        let overlaps = false;
        for (let s = 0; s < spans.length; s++) {
          if (start < spans[s].end && end > spans[s].start) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;
        const replacement = mode === 'partial' ? partialMask(val, rule.key) : '[REDACTED_' + rule.label + ']';
        spans.push({ start, end, value: val, replacement, category: rule.key, group: rule.group || rule.key, label: rule.label });
      }
    }

    spans.sort((a, b) => a.start - b.start);

    let out = '';
    let pos = 0;
    for (let i = 0; i < spans.length; i++) {
      const sp = spans[i];
      out += src.slice(pos, sp.start) + sp.replacement;
      pos = sp.end;
      countsByCategory[sp.group] = (countsByCategory[sp.group] || 0) + 1;
      findings.push({
        category: sp.key,
        group: sp.group,
        label: sp.label,
        preview: partialMask(sp.value, sp.key),
        replacement: sp.replacement,
        index: sp.start
      });
    }
    out += src.slice(pos);

    return {
      maskedText: out,
      totalMatches: spans.length,
      countsByCategory,
      findings
    };
  }

  /* =========================
   * Engine 5: Pre-Publish Review Checklist Gate
   * ========================= */

  const CHECKLIST_PRESETS = {
    Legal: [
      { id: 'leg_1', label: 'Counterparty legal entity names & dates verified', required: true, status: 'pending' },
      { id: 'leg_2', label: 'Indemnity & liability caps reviewed by counsel', required: true, status: 'pending' },
      { id: 'leg_3', label: 'PII / confidential clauses redacted where needed', required: true, status: 'pending' },
      { id: 'leg_4', label: 'Governing law & signature blocks present', required: true, status: 'pending' },
      { id: 'leg_5', label: 'Exhibits & cross-references checked', required: false, status: 'pending' }
    ],
    Academic: [
      { id: 'aca_1', label: 'All citations & DOIs verified against primary sources', required: true, status: 'pending' },
      { id: 'aca_2', label: 'Figures, equations & units checked for consistency', required: true, status: 'pending' },
      { id: 'aca_3', label: 'Ethics/COI disclosures included', required: true, status: 'pending' },
      { id: 'aca_4', label: 'No unresolved [TODO]/[TBD] markers remain', required: true, status: 'pending' },
      { id: 'aca_5', label: 'Abstract matches final results & conclusion', required: false, status: 'pending' }
    ],
    Technical: [
      { id: 'tec_1', label: 'Secrets, API keys & internal IPs masked', required: true, status: 'pending' },
      { id: 'tec_2', label: 'Version numbers & changelog match release', required: true, status: 'pending' },
      { id: 'tec_3', label: 'Architecture diagrams & commands tested', required: true, status: 'pending' },
      { id: 'tec_4', label: 'Breaking changes & rollback steps documented', required: true, status: 'pending' },
      { id: 'tec_5', label: 'Accessibility & mobile layout verified', required: false, status: 'pending' }
    ],
    'Client Delivery': [
      { id: 'cli_1', label: 'Client branding, names & deliverables confirmed', required: true, status: 'pending' },
      { id: 'cli_2', label: 'Financial figures & totals double-checked', required: true, status: 'pending' },
      { id: 'cli_3', label: 'Internal draft comments & [TODO]s stripped', required: true, status: 'pending' },
      { id: 'cli_4', label: 'SHA-256 sign-off recorded in Approval Ledger', required: true, status: 'pending' },
      { id: 'cli_5', label: 'Executive summary proofread', required: false, status: 'pending' }
    ]
  };

  function evaluateChecklist(items) {
    const list = Array.isArray(items) ? items : [];
    let pass = 0;
    let fail = 0;
    let na = 0;
    let pending = 0;
    let blockers = 0;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.status === 'pass') pass++;
      else if (it.status === 'fail') fail++;
      else if (it.status === 'na') na++;
      else pending++;
      if (it.required && (it.status === 'fail' || it.status === 'pending')) blockers++;
    }
    const denominator = list.length - na;
    const score = denominator > 0 ? Math.round((pass / denominator) * 100) : 100;
    const ready = blockers === 0 && fail === 0;
    return { total: list.length, pass, fail, na, pending, blockers, score, ready };
  }

  /* =========================
   * 15 Atomic Governance Micro-Tools
   * ========================= */

  function scanMarkers(text) {
    const lines = splitLines(text);
    const re = /\[(?:TODO|FIXME|TBD|DRAFT)\]/i;
    const hits = [];
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) {
        hits.push({ line: i + 1, text: lines[i].trim() });
      }
    }
    return hits;
  }

  function stripMarkers(text) {
    return String(text == null ? '' : text)
      .replace(/([ \t]*)\[(?:TODO|FIXME|TBD|DRAFT)\]([ \t]*)/gi, (m, pre, post) => (pre && post ? ' ' : ''));
  }

  async function buildLedgerCsv() {
    const ledger = await loadLedger();
    const header = ['index', 'timestamp', 'docTitle', 'docHash', 'reviewerName', 'role', 'decision', 'notes', 'prevHash', 'entryHash'];
    const rows = [header.map(sanitizeCsvCell).join(',')];
    for (let i = 0; i < ledger.length; i++) {
      const e = ledger[i];
      rows.push([
        e.index,
        e.timestamp,
        e.docTitle,
        e.docHash,
        e.reviewerName,
        e.role,
        e.decision,
        e.notes,
        e.prevHash,
        e.entryHash
      ].map(sanitizeCsvCell).join(','));
    }
    return rows.join('\n');
  }

  async function buildAuditReportHtml() {
    const ledger = await loadLedger();
    const verify = await verifyLedgerChain(ledger);
    const checklistState = await storeGet(STORE_CHECKLIST_KEY, { preset: 'Technical', items: CHECKLIST_PRESETS.Technical });
    const evalRes = evaluateChecklist(checklistState.items || []);
    const activeText = readEditorText();
    const pii = scanAndMaskPii(activeText, { mode: 'tag' });
    const markers = scanMarkers(activeText);
    const docHash = await sha256Hex(normalizeText(activeText));

    return [
      '<!doctype html>',
      '<html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>SDS Governance Audit Report</title>',
      '<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:960px;margin:24px auto;padding:0 16px;color:#111827;line-height:1.5}h1,h2{color:#0f172a}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;word-break:break-all}th{background:#f1f5f9}.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-weight:600;font-size:12px}.ok{background:#dcfce7;color:#166534}.bad{background:#fee2e2;color:#991b1b}</style>',
      '</head><body>',
      '<h1>SDS PDF Studio — Governance Audit Report</h1>',
      '<p>Generated: <strong>' + escapeHtml(new Date().toISOString()) + '</strong></p>',
      '<p>Active Document SHA-256: <code>' + escapeHtml(docHash) + '</code></p>',
      '<h2>Approval Sign-Off Ledger</h2>',
      '<p>Chain Integrity: <span class="badge ' + (verify.valid ? 'ok' : 'bad') + '">' + (verify.valid ? 'VERIFIED' : 'TAMPERED') + '</span> &mdash; ' + escapeHtml(verify.reason) + '</p>',
      ledger.length
        ? '<table><thead><tr><th>#</th><th>Time</th><th>Title</th><th>Reviewer</th><th>Role</th><th>Decision</th><th>Entry Hash</th></tr></thead><tbody>' +
          ledger.map((e) => '<tr><td>' + escapeHtml(e.index) + '</td><td>' + escapeHtml(e.timestamp) + '</td><td>' + escapeHtml(e.docTitle) + '</td><td>' + escapeHtml(e.reviewerName) + '</td><td>' + escapeHtml(e.role) + '</td><td>' + escapeHtml(e.decision) + '</td><td><code>' + escapeHtml(String(e.entryHash).slice(0, 20)) + '...</code></td></tr>').join('') +
          '</tbody></table>'
        : '<p><em>No sign-off entries recorded.</em></p>',
      '<h2>Pre-Publish Checklist (' + escapeHtml(checklistState.preset || 'Custom') + ')</h2>',
      '<p>Readiness: <strong>' + evalRes.score + '%</strong> | Blockers: <strong>' + evalRes.blockers + '</strong> | Status: <span class="badge ' + (evalRes.ready ? 'ok' : 'bad') + '">' + (evalRes.ready ? 'READY' : 'BLOCKED') + '</span></p>',
      '<h2>Automated Hygiene Scan</h2>',
      '<ul>',
      '<li>PII / Secret findings: <strong>' + pii.totalMatches + '</strong></li>',
      '<li>Unresolved markers ([TODO]/[FIXME]/[TBD]/[DRAFT]): <strong>' + markers.length + '</strong></li>',
      '</ul>',
      '</body></html>'
    ].join('\n');
  }

  async function runQuickGovTool(toolId, inputText, params) {
    const p = params || {};
    const text = inputText !== undefined ? String(inputText) : readEditorText();
    const only = (key) => {
      const cats = { email: false, phone: false, card: false, ssn: false, inId: false, ipv4: false, secret: false };
      cats[key] = true;
      return cats;
    };

    switch (toolId) {
      case 'mask-emails': {
        const res = scanAndMaskPii(text, { categories: only('email'), mode: p.mode || 'tag' });
        return { toolId, output: res.maskedText, summary: 'Masked ' + res.totalMatches + ' email(s).', count: res.totalMatches };
      }
      case 'mask-phones': {
        const res = scanAndMaskPii(text, { categories: only('phone'), mode: p.mode || 'tag' });
        return { toolId, output: res.maskedText, summary: 'Masked ' + res.totalMatches + ' phone number(s).', count: res.totalMatches };
      }
      case 'mask-cards': {
        const res = scanAndMaskPii(text, { categories: only('card'), mode: p.mode || 'tag' });
        return { toolId, output: res.maskedText, summary: 'Masked ' + res.totalMatches + ' Luhn-verified card number(s).', count: res.totalMatches };
      }
      case 'mask-in-ids': {
        const res = scanAndMaskPii(text, { categories: only('inId'), mode: p.mode || 'tag' });
        return { toolId, output: res.maskedText, summary: 'Masked ' + res.totalMatches + ' PAN/Aadhaar pattern(s).', count: res.totalMatches };
      }
      case 'mask-secrets': {
        const res = scanAndMaskPii(text, { categories: only('secret'), mode: p.mode || 'tag' });
        return { toolId, output: res.maskedText, summary: 'Masked ' + res.totalMatches + ' API key/token/JWT(s).', count: res.totalMatches };
      }
      case 'mask-ipv4': {
        const res = scanAndMaskPii(text, { categories: only('ipv4'), mode: p.mode || 'tag' });
        return { toolId, output: res.maskedText, summary: 'Masked ' + res.totalMatches + ' IPv4 address(es).', count: res.totalMatches };
      }
      case 'sha256-active': {
        const norm = normalizeText(text);
        const hash = await sha256Hex(norm);
        return { toolId, output: hash, summary: 'SHA-256 computed on normalized text (' + norm.length + ' chars).', hash };
      }
      case 'verify-sha256': {
        const expected = String(p.expectedHash || '').trim().toLowerCase();
        const actual = await sha256Hex(normalizeText(text));
        const match = expected !== '' && expected === actual;
        return {
          toolId,
          output: match ? 'MATCH: ' + actual : 'MISMATCH\nExpected: ' + (expected || '(empty)') + '\nActual:   ' + actual,
          summary: match ? 'SHA-256 hash matches active text.' : 'Hash mismatch!',
          match,
          actual
        };
      }
      case 'insert-stamp': {
        const reviewer = String(p.reviewerName || 'Reviewer').trim() || 'Reviewer';
        const stamp = 'Reviewed by ' + reviewer + ' on ' + new Date().toISOString();
        const updated = text ? text + '\n\n' + stamp : stamp;
        const pushed = writeEditorText(updated);
        return { toolId, output: updated, summary: pushed ? 'Reviewer stamp inserted into #s3WordEditor.' : 'Stamp generated (editor not found).', stamp };
      }
      case 'strip-markers': {
        const cleaned = stripMarkers(text);
        const before = scanMarkers(text).length;
        return { toolId, output: cleaned, summary: 'Stripped markers across ' + before + ' flagged line(s).', count: before };
      }
      case 'scan-markers': {
        const hits = scanMarkers(text);
        const out = hits.length ? hits.map((h) => 'L' + h.line + ': ' + h.text).join('\n') : 'No unresolved markers found.';
        return { toolId, output: out, summary: 'Found ' + hits.length + ' unresolved marker line(s).', hits };
      }
      case 'normalize-text': {
        const norm = normalizeText(text);
        return { toolId, output: norm, summary: 'Normalized line endings & trimmed trailing whitespace (' + norm.length + ' chars).' };
      }
      case 'export-ledger-csv': {
        const csv = await buildLedgerCsv();
        const dl = downloadBlob(csv, 'sds-signoff-ledger.csv', 'text/csv;charset=utf-8');
        return { toolId, output: csv, summary: dl.ok ? 'Exported formula-safe CSV.' : 'CSV generated (download unavailable).' };
      }
      case 'export-ledger-json': {
        const ledger = await loadLedger();
        const json = JSON.stringify(ledger, null, 2);
        const dl = downloadBlob(json, 'sds-signoff-ledger.json', 'application/json;charset=utf-8');
        return { toolId, output: json, summary: dl.ok ? 'Exported ledger JSON.' : 'JSON generated (download unavailable).' };
      }
      case 'export-audit-html': {
        const html = await buildAuditReportHtml();
        const dl = downloadBlob(html, 'sds-governance-audit-report.html', 'text/html;charset=utf-8');
        return { toolId, output: html, summary: dl.ok ? 'Exported standalone Governance Audit Report HTML.' : 'Audit HTML generated (download unavailable).' };
      }
      default:
        throw new Error('Unknown quick governance tool: ' + toolId);
    }
  }

  /* =========================
   * Modal UI & Styles
   * ========================= */

  const state = {
    overlay: null,
    activeTab: 'merge',
    escBound: false,
    mergeResult: null,
    changelogResult: null,
    changelogFormat: 'md',
    checklistPreset: 'Technical',
    checklistItems: CHECKLIST_PRESETS.Technical.map((x) => Object.assign({}, x)),
    lastMaskedText: '',
    lastToastTimer: null
  };

  function injectStyles() {
    if (typeof document === 'undefined') return;
    const styleId = CSS_PREFIX + 'styles';
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
.${CSS_PREFIX}overlay{position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.72);display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.${CSS_PREFIX}modal{width:min(1180px,100%);max-height:100dvh;height:min(860px,100dvh);background:#ffffff;color:#0f172a;border-radius:12px;border:1px solid #cbd5e1;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.3)}
.${CSS_PREFIX}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#0f172a;color:#f8fafc;flex-shrink:0}
.${CSS_PREFIX}title{margin:0;font-size:16px;font-weight:700;letter-spacing:.01em}
.${CSS_PREFIX}close{min-width:40px;min-height:40px;border:1px solid #475569;border-radius:8px;background:#1e293b;color:#f8fafc;font-size:18px;cursor:pointer;touch-action:manipulation}
.${CSS_PREFIX}tabs{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;flex-shrink:0}
.${CSS_PREFIX}tab{min-height:40px;padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-weight:600;font-size:13px;cursor:pointer;touch-action:manipulation}
.${CSS_PREFIX}tabActive{background:#2563eb;border-color:#1d4ed8;color:#ffffff}
.${CSS_PREFIX}body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.${CSS_PREFIX}panel{display:none;flex-direction:column;gap:12px}
.${CSS_PREFIX}panelActive{display:flex}
.${CSS_PREFIX}grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.${CSS_PREFIX}grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.${CSS_PREFIX}row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.${CSS_PREFIX}field{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:#334155}
.${CSS_PREFIX}input,.${CSS_PREFIX}select,.${CSS_PREFIX}textarea{width:100%;box-sizing:border-box;border:1px solid #94a3b8;border-radius:8px;padding:8px 10px;font-family:inherit;font-size:13px;color:#0f172a;background:#fff}
.${CSS_PREFIX}textarea{min-height:110px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;resize:vertical}
.${CSS_PREFIX}btn{min-height:40px;padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:600;font-size:13px;cursor:pointer;touch-action:manipulation}
.${CSS_PREFIX}btnPrimary{background:#2563eb;border-color:#1d4ed8;color:#fff}
.${CSS_PREFIX}btnGood{background:#15803d;border-color:#166534;color:#fff}
.${CSS_PREFIX}btnWarn{background:#b45309;border-color:#92400e;color:#fff}
.${CSS_PREFIX}btnBad{background:#b91c1c;border-color:#991b1b;color:#fff}
.${CSS_PREFIX}badge{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#e2e8f0;color:#0f172a}
.${CSS_PREFIX}badgeOk{background:#dcfce7;color:#166534}
.${CSS_PREFIX}badgeBad{background:#fee2e2;color:#991b1b}
.${CSS_PREFIX}badgeWarn{background:#fef3c7;color:#92400e}
.${CSS_PREFIX}card{border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#f8fafc;display:flex;flex-direction:column;gap:8px}
.${CSS_PREFIX}pre{margin:0;padding:8px;background:#0f172a;color:#e2e8f0;border-radius:6px;font-size:12px;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;max-height:220px;overflow:auto}
.${CSS_PREFIX}tableWrap{overflow:auto;-webkit-overflow-scrolling:touch;border:1px solid #cbd5e1;border-radius:8px}
.${CSS_PREFIX}table{width:100%;border-collapse:collapse;font-size:12px}
.${CSS_PREFIX}table th,.${CSS_PREFIX}table td{border-bottom:1px solid #e2e8f0;padding:7px 8px;text-align:left;vertical-align:top}
.${CSS_PREFIX}table th{background:#f1f5f9;font-weight:700}
.${CSS_PREFIX}toast{min-height:24px;padding:8px 16px;background:#f1f5f9;border-top:1px solid #cbd5e1;font-size:13px;font-weight:600;color:#0f172a;flex-shrink:0}
.${CSS_PREFIX}quickGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
@media (max-width:768px){
  .${CSS_PREFIX}overlay{padding:0}
  .${CSS_PREFIX}modal{height:100dvh;border-radius:0}
  .${CSS_PREFIX}grid3,.${CSS_PREFIX}grid2{grid-template-columns:1fr}
}
@media (pointer:coarse),(max-width:768px){
  .${CSS_PREFIX}input,.${CSS_PREFIX}select,.${CSS_PREFIX}textarea{font-size:16px}
}
`;
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function toast(msg, kind) {
    if (!state.overlay) return;
    const bar = state.overlay.querySelector('.' + CSS_PREFIX + 'toast');
    if (!bar) return;
    bar.textContent = msg;
    bar.style.color = kind === 'error' ? '#991b1b' : kind === 'ok' ? '#166534' : '#0f172a';
    clearTimeout(state.lastToastTimer);
    state.lastToastTimer = setTimeout(() => {
      if (state.overlay && bar && bar.isConnected) bar.textContent = 'Ready — all processing runs 100% locally offline.';
    }, 5000);
  }

  function handleEscape(e) {
    if (e.key === 'Escape' && state.overlay) {
      e.preventDefault();
      close();
    }
  }

  function setTab(tabId) {
    state.activeTab = tabId;
    if (!state.overlay) return;
    state.overlay.querySelectorAll('.' + CSS_PREFIX + 'tab').forEach((btn) => {
      btn.classList.toggle(CSS_PREFIX + 'tabActive', btn.dataset.tab === tabId);
    });
    state.overlay.querySelectorAll('.' + CSS_PREFIX + 'panel').forEach((p) => {
      p.classList.toggle(CSS_PREFIX + 'panelActive', p.dataset.panel === tabId);
    });
  }

  function buildMergePanel() {
    const panel = el('div', CSS_PREFIX + 'panel');
    panel.dataset.panel = 'merge';

    const grid = el('div', CSS_PREFIX + 'grid3');
    const taBase = el('textarea', CSS_PREFIX + 'textarea');
    taBase.placeholder = 'Paste Base version...';
    const taOurs = el('textarea', CSS_PREFIX + 'textarea');
    taOurs.placeholder = 'Paste Version A (Ours)...';
    const taTheirs = el('textarea', CSS_PREFIX + 'textarea');
    taTheirs.placeholder = 'Paste Version B (Theirs)...';

    [
      ['Base Version', taBase],
      ['Version A (Ours)', taOurs],
      ['Version B (Theirs)', taTheirs]
    ].forEach(([lbl, ta]) => {
      const f = el('label', CSS_PREFIX + 'field', lbl);
      f.appendChild(ta);
      grid.appendChild(f);
    });

    const controls = el('div', CSS_PREFIX + 'row');
    const btnRun = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnPrimary', 'Run 3-Way Merge');
    const btnLoadBase = el('button', CSS_PREFIX + 'btn', 'Load Editor -> Ours');
    const summaryBadge = el('span', CSS_PREFIX + 'badge', 'No merge run yet');
    controls.append(btnRun, btnLoadBase, summaryBadge);

    const hunksWrap = el('div', '');
    hunksWrap.style.display = 'flex';
    hunksWrap.style.flexDirection = 'column';
    hunksWrap.style.gap = '8px';

    const outLabel = el('label', CSS_PREFIX + 'field', 'Final Merged Output');
    const taOut = el('textarea', CSS_PREFIX + 'textarea');
    taOut.style.minHeight = '130px';
    outLabel.appendChild(taOut);

    const outActions = el('div', CSS_PREFIX + 'row');
    const btnPush = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnGood', 'Push to #s3WordEditor');
    const btnExport = el('button', CSS_PREFIX + 'btn', 'Export Merged .txt');
    outActions.append(btnPush, btnExport);

    function renderHunks() {
      hunksWrap.textContent = '';
      if (!state.mergeResult) return;
      const built = buildMergedOutput(state.mergeResult.hunks);
      taOut.value = built.text;
      summaryBadge.textContent =
        'Auto-merged: ' + state.mergeResult.autoMergedCount +
        ' | Conflicts: ' + state.mergeResult.conflictCount +
        ' | Unresolved: ' + built.unresolvedCount;
      summaryBadge.className = CSS_PREFIX + 'badge ' + (built.unresolvedCount > 0 ? CSS_PREFIX + 'badgeBad' : CSS_PREFIX + 'badgeOk');

      const conflicts = state.mergeResult.hunks.filter((h) => h.type === 'conflict');
      if (conflicts.length === 0) {
        hunksWrap.appendChild(el('div', CSS_PREFIX + 'card', 'Clean merge! Zero conflicts detected.'));
        return;
      }
      conflicts.forEach((h, idx) => {
        const card = el('div', CSS_PREFIX + 'card');
        const head = el('div', CSS_PREFIX + 'row');
        head.appendChild(el('strong', '', 'Conflict #' + (idx + 1)));
        const st = el('span', CSS_PREFIX + 'badge ' + (h.resolution ? CSS_PREFIX + 'badgeOk' : CSS_PREFIX + 'badgeWarn'), h.resolution ? 'Resolved: ' + h.resolution : 'Unresolved');
        head.appendChild(st);
        card.appendChild(head);

        const diffGrid = el('div', CSS_PREFIX + 'grid3');
        [['BASE', h.base], ['OURS', h.ours], ['THEIRS', h.theirs]].forEach(([label, lines]) => {
          const box = el('div', '');
          box.appendChild(el('div', '', label));
          box.appendChild(el('pre', CSS_PREFIX + 'pre', lines.join('\n') || '(empty)'));
          diffGrid.appendChild(box);
        });
        card.appendChild(diffGrid);

        const btnRow = el('div', CSS_PREFIX + 'row');
        [
          ['Keep Ours', 'ours'],
          ['Keep Theirs', 'theirs'],
          ['Keep Both', 'both'],
          ['Keep Base', 'base']
        ].forEach(([lbl, key]) => {
          const b = el('button', CSS_PREFIX + 'btn ' + (h.resolution === key ? CSS_PREFIX + 'btnPrimary' : ''), lbl);
          b.type = 'button';
          b.addEventListener('click', () => {
            h.resolution = key;
            renderHunks();
          });
          btnRow.appendChild(b);
        });
        card.appendChild(btnRow);
        hunksWrap.appendChild(card);
      });
    }

    btnLoadBase.addEventListener('click', () => {
      taOurs.value = readEditorText();
      toast('Loaded active editor text into Version A (Ours).', 'ok');
    });
    btnRun.addEventListener('click', () => {
      state.mergeResult = mergeThreeWay(taBase.value, taOurs.value, taTheirs.value);
      renderHunks();
      toast('3-way merge completed.', 'ok');
    });
    btnPush.addEventListener('click', () => {
      const ok = writeEditorText(taOut.value);
      toast(ok ? 'Pushed merged output to #s3WordEditor.' : '#s3WordEditor not found in host.', ok ? 'ok' : 'error');
    });
    btnExport.addEventListener('click', () => {
      downloadBlob(taOut.value, 'merged-output.txt', 'text/plain;charset=utf-8');
      toast('Exported merged-output.txt (Blob auto-revokes in 45s).', 'ok');
    });

    panel.append(grid, controls, hunksWrap, outLabel, outActions);
    return panel;
  }

  function buildChangelogPanel() {
    const panel = el('div', CSS_PREFIX + 'panel');
    panel.dataset.panel = 'changelog';

    const metaRow = el('div', CSS_PREFIX + 'grid2');
    const inTitle = el('input', CSS_PREFIX + 'input');
    inTitle.value = 'Release Notes & Audit Changelog';
    const inVer = el('input', CSS_PREFIX + 'input');
    inVer.value = new Date().toISOString().slice(0, 10);
    const ft = el('label', CSS_PREFIX + 'field', 'Report Title');
    ft.appendChild(inTitle);
    const fv = el('label', CSS_PREFIX + 'field', 'Version / Date');
    fv.appendChild(inVer);
    metaRow.append(ft, fv);

    const grid = el('div', CSS_PREFIX + 'grid2');
    const taOld = el('textarea', CSS_PREFIX + 'textarea');
    taOld.placeholder = 'Paste Old text / notes...';
    const taNew = el('textarea', CSS_PREFIX + 'textarea');
    taNew.placeholder = 'Paste New text / notes...';
    const fOld = el('label', CSS_PREFIX + 'field', 'Old Version');
    fOld.appendChild(taOld);
    const fNew = el('label', CSS_PREFIX + 'field', 'New Version');
    fNew.appendChild(taNew);
    grid.append(fOld, fNew);

    const controls = el('div', CSS_PREFIX + 'row');
    const btnGen = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnPrimary', 'Generate Changelog');
    const btnLoadNew = el('button', CSS_PREFIX + 'btn', 'Load Editor -> New');
    const btnMd = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnPrimary', 'Markdown');
    const btnHtml = el('button', CSS_PREFIX + 'btn', 'HTML');
    const btnDl = el('button', CSS_PREFIX + 'btn', 'Export Current Format');
    const badge = el('span', CSS_PREFIX + 'badge', 'No diff generated yet');
    controls.append(btnGen, btnLoadNew, btnMd, btnHtml, btnDl, badge);

    const taOut = el('textarea', CSS_PREFIX + 'textarea');
    taOut.style.minHeight = '190px';

    function refreshOut() {
      if (!state.changelogResult) return;
      taOut.value = state.changelogFormat === 'html' ? state.changelogResult.html : state.changelogResult.markdown;
      btnMd.classList.toggle(CSS_PREFIX + 'btnPrimary', state.changelogFormat === 'md');
      btnHtml.classList.toggle(CSS_PREFIX + 'btnPrimary', state.changelogFormat === 'html');
      badge.textContent =
        'Added: ' + state.changelogResult.added.length +
        ' | Changed: ' + state.changelogResult.changed.length +
        ' | Removed: ' + state.changelogResult.removed.length +
        ' | Metrics: ' + state.changelogResult.metrics.length;
    }

    btnLoadNew.addEventListener('click', () => {
      taNew.value = readEditorText();
      toast('Loaded active editor text into New Version.', 'ok');
    });
    btnGen.addEventListener('click', () => {
      state.changelogResult = generateChangelog(taOld.value, taNew.value, { title: inTitle.value, version: inVer.value });
      refreshOut();
      toast('Changelog generated.', 'ok');
    });
    btnMd.addEventListener('click', () => {
      state.changelogFormat = 'md';
      refreshOut();
    });
    btnHtml.addEventListener('click', () => {
      state.changelogFormat = 'html';
      refreshOut();
    });
    btnDl.addEventListener('click', () => {
      if (!state.changelogResult) {
        toast('Generate a changelog first.', 'error');
        return;
      }
      const isHtml = state.changelogFormat === 'html';
      downloadBlob(
        isHtml ? state.changelogResult.html : state.changelogResult.markdown,
        isHtml ? 'release-notes.html' : 'release-notes.md',
        isHtml ? 'text/html;charset=utf-8' : 'text/markdown;charset=utf-8'
      );
      toast('Exported release notes (45s Blob revoke).', 'ok');
    });

    panel.append(metaRow, grid, controls, taOut);
    return panel;
  }

  function buildLedgerPanel() {
    const panel = el('div', CSS_PREFIX + 'panel');
    panel.dataset.panel = 'ledger';

    const fDoc = el('label', CSS_PREFIX + 'field', 'Document Text to Hash & Sign');
    const taDoc = el('textarea', CSS_PREFIX + 'textarea');
    taDoc.placeholder = 'Paste document text or click Load Editor...';
    fDoc.appendChild(taDoc);

    const row1 = el('div', CSS_PREFIX + 'grid2');
    const inTitle = el('input', CSS_PREFIX + 'input');
    inTitle.value = 'Untitled Document';
    const inReviewer = el('input', CSS_PREFIX + 'input');
    inReviewer.placeholder = 'Full name';
    const fTitle = el('label', CSS_PREFIX + 'field', 'Document Title');
    fTitle.appendChild(inTitle);
    const fRev = el('label', CSS_PREFIX + 'field', 'Reviewer Name');
    fRev.appendChild(inReviewer);
    row1.append(fTitle, fRev);

    const row2 = el('div', CSS_PREFIX + 'grid3');
    const inRole = el('input', CSS_PREFIX + 'input');
    inRole.value = 'Reviewer';
    const selDecision = el('select', CSS_PREFIX + 'select');
    ['Approved', 'Changes Requested', 'Rejected'].forEach((d) => {
      const o = el('option', '', d);
      o.value = d;
      selDecision.appendChild(o);
    });
    const inNotes = el('input', CSS_PREFIX + 'input');
    inNotes.placeholder = 'Optional sign-off note';
    const fRole = el('label', CSS_PREFIX + 'field', 'Role');
    fRole.appendChild(inRole);
    const fDec = el('label', CSS_PREFIX + 'field', 'Decision');
    fDec.appendChild(selDecision);
    const fNotes = el('label', CSS_PREFIX + 'field', 'Notes');
    fNotes.appendChild(inNotes);
    row2.append(fRole, fDec, fNotes);

    const actions = el('div', CSS_PREFIX + 'row');
    const btnLoad = el('button', CSS_PREFIX + 'btn', 'Load Editor');
    const btnSign = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnPrimary', 'Sign & Append SHA-256 Entry');
    const btnVerify = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnGood', 'Verify Chain Integrity');
    const btnCsv = el('button', CSS_PREFIX + 'btn', 'Export CSV');
    const btnJson = el('button', CSS_PREFIX + 'btn', 'Export JSON');
    const verifyBadge = el('span', CSS_PREFIX + 'badge', 'Chain unchecked');
    actions.append(btnLoad, btnSign, btnVerify, btnCsv, btnJson, verifyBadge);

    const tableWrap = el('div', CSS_PREFIX + 'tableWrap');
    const table = el('table', CSS_PREFIX + 'table');
    const thead = el('thead', '');
    const htr = el('tr', '');
    ['#', 'Timestamp', 'Title', 'Reviewer / Role', 'Decision', 'Doc Hash', 'Prev -> Entry Hash'].forEach((h) => htr.appendChild(el('th', '', h)));
    thead.appendChild(htr);
    const tbody = el('tbody', '');
    table.append(thead, tbody);
    tableWrap.appendChild(table);

    async function renderLedger() {
      const entries = await loadLedger();
      if (!state.overlay || !tbody.isConnected) return;
      tbody.textContent = '';
      if (!entries.length) {
        const tr = el('tr', '');
        const td = el('td', '', 'No approval sign-off records yet.');
        td.colSpan = 7;
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
      }
      entries.slice().reverse().forEach((e) => {
        const tr = el('tr', '');
        tr.appendChild(el('td', '', e.index));
        tr.appendChild(el('td', '', e.timestamp));
        tr.appendChild(el('td', '', e.docTitle));
        tr.appendChild(el('td', '', e.reviewerName + ' (' + e.role + ')'));
        tr.appendChild(el('td', '', e.decision));
        tr.appendChild(el('td', '', String(e.docHash || '').slice(0, 14) + '...'));
        tr.appendChild(el('td', '', String(e.prevHash || '').slice(0, 10) + ' -> ' + String(e.entryHash || '').slice(0, 12) + '...'));
        tbody.appendChild(tr);
      });
    }

    btnLoad.addEventListener('click', () => {
      taDoc.value = readEditorText();
      toast('Loaded active editor text for hashing.', 'ok');
    });
    btnSign.addEventListener('click', async () => {
      try {
        await signOffDocument({
          docText: taDoc.value,
          docTitle: inTitle.value,
          reviewerName: inReviewer.value,
          role: inRole.value,
          decision: selDecision.value,
          notes: inNotes.value
        });
        await renderLedger();
        verifyBadge.textContent = 'Signed & appended';
        verifyBadge.className = CSS_PREFIX + 'badge ' + CSS_PREFIX + 'badgeOk';
        toast('SHA-256 sign-off appended to ledger.', 'ok');
      } catch (err) {
        toast(err.message || 'Sign-off failed.', 'error');
      }
    });
    btnVerify.addEventListener('click', async () => {
      try {
        const res = await verifyLedgerChain();
        if (!state.overlay || !verifyBadge.isConnected) return;
        verifyBadge.textContent = res.valid ? 'VERIFIED (' + res.totalEntries + ')' : 'TAMPERED @ #' + res.brokenIndex;
        verifyBadge.className = CSS_PREFIX + 'badge ' + (res.valid ? CSS_PREFIX + 'badgeOk' : CSS_PREFIX + 'badgeBad');
        toast(res.reason, res.valid ? 'ok' : 'error');
      } catch (err) {
        toast(err.message || 'Verification failed.', 'error');
      }
    });
    btnCsv.addEventListener('click', async () => {
      try {
        await runQuickGovTool('export-ledger-csv');
        toast('Exported ledger CSV (formula-safe).', 'ok');
      } catch (err) {
        toast(err.message || 'CSV export failed.', 'error');
      }
    });
    btnJson.addEventListener('click', async () => {
      try {
        await runQuickGovTool('export-ledger-json');
        toast('Exported ledger JSON.', 'ok');
      } catch (err) {
        toast(err.message || 'JSON export failed.', 'error');
      }
    });

    panel.append(fDoc, row1, row2, actions, tableWrap);
    renderLedger();
    return panel;
  }

  function buildPiiPanel() {
    const panel = el('div', CSS_PREFIX + 'panel');
    panel.dataset.panel = 'pii';

    const fSrc = el('label', CSS_PREFIX + 'field', 'Source Text to Scan for PII & Secrets');
    const taSrc = el('textarea', CSS_PREFIX + 'textarea');
    taSrc.placeholder = 'Paste text to scan offline for emails, phones, Luhn cards, SSNs, PAN/Aadhaar, IPv4, API keys/JWTs...';
    fSrc.appendChild(taSrc);

    const catRow = el('div', CSS_PREFIX + 'row');
    const catDefs = [
      ['email', 'Emails'],
      ['phone', 'Phones'],
      ['card', 'Credit Cards (Luhn)'],
      ['ssn', 'US SSN'],
      ['inId', 'PAN / Aadhaar'],
      ['ipv4', 'IPv4'],
      ['secret', 'API Keys / JWTs']
    ];
    const catChecks = {};
    const catCounts = {};
    catDefs.forEach(([key, label]) => {
      const lbl = el('label', CSS_PREFIX + 'badge');
      lbl.style.gap = '6px';
      lbl.style.cursor = 'pointer';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      const span = el('span', '', label + ' (0)');
      catChecks[key] = cb;
      catCounts[key] = span;
      lbl.append(cb, span);
      catRow.appendChild(lbl);
    });

    const modeRow = el('div', CSS_PREFIX + 'row');
    const selMode = el('select', CSS_PREFIX + 'select');
    selMode.style.width = 'auto';
    [
      ['tag', 'Full tag: [REDACTED_TYPE]'],
      ['partial', 'Partial mask (e.g. a***@domain.com)']
    ].forEach(([val, txt]) => {
      const o = el('option', '', txt);
      o.value = val;
      selMode.appendChild(o);
    });
    const btnLoad = el('button', CSS_PREFIX + 'btn', 'Load Editor');
    const btnScan = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnPrimary', 'Scan & Preview Mask');
    const btnApply = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnWarn', 'Apply to #s3WordEditor');
    const btnDl = el('button', CSS_PREFIX + 'btn', 'Export Masked .txt');
    const totalBadge = el('span', CSS_PREFIX + 'badge', '0 matches');
    modeRow.append(selMode, btnLoad, btnScan, btnApply, btnDl, totalBadge);

    const fOut = el('label', CSS_PREFIX + 'field', 'Masked Preview Output');
    const taOut = el('textarea', CSS_PREFIX + 'textarea');
    taOut.style.minHeight = '140px';
    fOut.appendChild(taOut);

    function runScan() {
      const categories = {};
      catDefs.forEach(([key]) => {
        categories[key] = catChecks[key].checked;
      });
      const res = scanAndMaskPii(taSrc.value, { categories, mode: selMode.value });
      taOut.value = res.maskedText;
      state.lastMaskedText = res.maskedText;
      totalBadge.textContent = res.totalMatches + ' match(es)';
      totalBadge.className = CSS_PREFIX + 'badge ' + (res.totalMatches > 0 ? CSS_PREFIX + 'badgeWarn' : CSS_PREFIX + 'badgeOk');
      catDefs.forEach(([key, label]) => {
        catCounts[key].textContent = label + ' (' + (res.countsByCategory[key] || 0) + ')';
      });
      return res;
    }

    btnLoad.addEventListener('click', () => {
      taSrc.value = readEditorText();
      runScan();
      toast('Loaded editor text and scanned.', 'ok');
    });
    btnScan.addEventListener('click', () => {
      const r = runScan();
      toast('Detected & masked ' + r.totalMatches + ' sensitive item(s).', 'ok');
    });
    btnApply.addEventListener('click', () => {
      const ok = writeEditorText(taOut.value || runScan().maskedText);
      toast(ok ? 'Applied masked text to #s3WordEditor.' : '#s3WordEditor not found.', ok ? 'ok' : 'error');
    });
    btnDl.addEventListener('click', () => {
      downloadBlob(taOut.value, 'masked-document.txt', 'text/plain;charset=utf-8');
      toast('Exported masked-document.txt.', 'ok');
    });
    selMode.addEventListener('change', runScan);
    catDefs.forEach(([key]) => catChecks[key].addEventListener('change', runScan));

    panel.append(fSrc, catRow, modeRow, fOut);
    return panel;
  }

  function buildChecklistPanel() {
    const panel = el('div', CSS_PREFIX + 'panel');
    panel.dataset.panel = 'checklist';

    const topRow = el('div', CSS_PREFIX + 'row');
    const selPreset = el('select', CSS_PREFIX + 'select');
    selPreset.style.width = 'auto';
    Object.keys(CHECKLIST_PRESETS).forEach((name) => {
      const o = el('option', '', name);
      o.value = name;
      selPreset.appendChild(o);
    });
    selPreset.value = state.checklistPreset;
    const btnLoadPreset = el('button', CSS_PREFIX + 'btn', 'Load Preset');
    const scoreBadge = el('span', CSS_PREFIX + 'badge', 'Readiness: 0%');
    const blockerBadge = el('span', CSS_PREFIX + 'badge', 'Blockers: 0');
    const statusBadge = el('span', CSS_PREFIX + 'badge', 'BLOCKED');
    const btnExportBadge = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnGood', 'Export Signed Readiness Badge');
    topRow.append(selPreset, btnLoadPreset, scoreBadge, blockerBadge, statusBadge, btnExportBadge);

    const addRow = el('div', CSS_PREFIX + 'row');
    const inCustom = el('input', CSS_PREFIX + 'input');
    inCustom.style.flex = '1';
    inCustom.placeholder = 'Add custom checklist item...';
    const cbReq = document.createElement('input');
    cbReq.type = 'checkbox';
    cbReq.checked = true;
    const lblReq = el('label', CSS_PREFIX + 'badge', '');
    lblReq.style.gap = '6px';
    lblReq.append(cbReq, el('span', '', 'Required Blocker'));
    const btnAdd = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnPrimary', 'Add Item');
    addRow.append(inCustom, lblReq, btnAdd);

    const listWrap = el('div', '');
    listWrap.style.display = 'flex';
    listWrap.style.flexDirection = 'column';
    listWrap.style.gap = '8px';

    function persistChecklist() {
      storePut(STORE_CHECKLIST_KEY, { preset: state.checklistPreset, items: state.checklistItems });
    }

    function renderChecklist() {
      const res = evaluateChecklist(state.checklistItems);
      scoreBadge.textContent = 'Readiness: ' + res.score + '%';
      blockerBadge.textContent = 'Blockers: ' + res.blockers;
      statusBadge.textContent = res.ready ? 'READY TO PUBLISH' : 'BLOCKED';
      statusBadge.className = CSS_PREFIX + 'badge ' + (res.ready ? CSS_PREFIX + 'badgeOk' : CSS_PREFIX + 'badgeBad');

      listWrap.textContent = '';
      state.checklistItems.forEach((item, idx) => {
        const card = el('div', CSS_PREFIX + 'card');
        card.style.flexDirection = 'row';
        card.style.alignItems = 'center';
        card.style.justifyContent = 'space-between';
        card.style.flexWrap = 'wrap';

        const left = el('div', CSS_PREFIX + 'row');
        left.appendChild(el('span', CSS_PREFIX + 'badge ' + (item.required ? CSS_PREFIX + 'badgeWarn' : ''), item.required ? 'REQ' : 'OPT'));
        left.appendChild(el('span', '', item.label));
        card.appendChild(left);

        const right = el('div', CSS_PREFIX + 'row');
        [
          ['Pass', 'pass', CSS_PREFIX + 'btnGood'],
          ['Fail', 'fail', CSS_PREFIX + 'btnBad'],
          ['N/A', 'na', CSS_PREFIX + 'btnPrimary']
        ].forEach(([lbl, val, activeCls]) => {
          const b = el('button', CSS_PREFIX + 'btn ' + (item.status === val ? activeCls : ''), lbl);
          b.type = 'button';
          b.addEventListener('click', () => {
            item.status = val;
            persistChecklist();
            renderChecklist();
          });
          right.appendChild(b);
        });
        const btnDel = el('button', CSS_PREFIX + 'btn', 'Remove');
        btnDel.type = 'button';
        btnDel.addEventListener('click', () => {
          state.checklistItems.splice(idx, 1);
          persistChecklist();
          renderChecklist();
        });
        right.appendChild(btnDel);

        card.appendChild(right);
        listWrap.appendChild(card);
      });
    }

    btnLoadPreset.addEventListener('click', () => {
      state.checklistPreset = selPreset.value;
      state.checklistItems = CHECKLIST_PRESETS[selPreset.value].map((x) => Object.assign({}, x));
      persistChecklist();
      renderChecklist();
      toast('Loaded ' + state.checklistPreset + ' preset.', 'ok');
    });
    btnAdd.addEventListener('click', () => {
      const txt = inCustom.value.trim();
      if (!txt) return;
      state.checklistItems.push({ id: 'cust_' + Date.now(), label: txt, required: cbReq.checked, status: 'pending' });
      inCustom.value = '';
      persistChecklist();
      renderChecklist();
    });
    btnExportBadge.addEventListener('click', async () => {
      try {
        const res = evaluateChecklist(state.checklistItems);
        const docHash = await sha256Hex(normalizeText(readEditorText()));
        const ts = new Date().toISOString();
        const badgeSig = await sha256Hex(state.checklistPreset + '|' + res.score + '|' + res.blockers + '|' + docHash + '|' + ts);
        const html =
          '<!doctype html><html><head><meta charset="utf-8"><title>Readiness Badge</title></head><body style="font-family:system-ui,sans-serif;padding:24px">' +
          '<div style="border:2px solid ' + (res.ready ? '#15803d' : '#b91c1c') + ';border-radius:12px;padding:20px;max-width:520px">' +
          '<h2>Pre-Publish Readiness Badge — ' + escapeHtml(state.checklistPreset) + '</h2>' +
          '<p>Status: <strong>' + (res.ready ? 'READY TO PUBLISH' : 'BLOCKED') + '</strong></p>' +
          '<p>Score: <strong>' + res.score + '%</strong> | Blockers: <strong>' + res.blockers + '</strong></p>' +
          '<p>Timestamp: <code>' + escapeHtml(ts) + '</code></p>' +
          '<p>Document SHA-256: <code>' + escapeHtml(docHash) + '</code></p>' +
          '<p>Badge Signature: <code>' + escapeHtml(badgeSig) + '</code></p>' +
          '</div></body></html>';
        downloadBlob(html, 'readiness-badge.html', 'text/html;charset=utf-8');
        toast('Exported signed readiness badge.', 'ok');
      } catch (err) {
        toast(err.message || 'Badge export failed.', 'error');
      }
    });

    storeGet(STORE_CHECKLIST_KEY, null).then((saved) => {
      if (!state.overlay || !selPreset.isConnected) return;
      if (saved && Array.isArray(saved.items) && saved.items.length) {
        state.checklistPreset = saved.preset || state.checklistPreset;
        state.checklistItems = saved.items;
        selPreset.value = state.checklistPreset;
      }
      renderChecklist();
    }).catch(() => {});

    panel.append(topRow, addRow, listWrap);
    return panel;
  }

  function buildQuickPanel() {
    const panel = el('div', CSS_PREFIX + 'panel');
    panel.dataset.panel = 'quick';

    const paramsRow = el('div', CSS_PREFIX + 'grid2');
    const inReviewer = el('input', CSS_PREFIX + 'input');
    inReviewer.value = 'Reviewer';
    const inExpectedHash = el('input', CSS_PREFIX + 'input');
    inExpectedHash.placeholder = 'Paste SHA-256 hash to verify (for tool #8)';
    const fRev = el('label', CSS_PREFIX + 'field', 'Reviewer Name (for Stamp #9)');
    fRev.appendChild(inReviewer);
    const fHash = el('label', CSS_PREFIX + 'field', 'Expected SHA-256 (for Verify #8)');
    fHash.appendChild(inExpectedHash);
    paramsRow.append(fRev, fHash);

    const fText = el('label', CSS_PREFIX + 'field', 'Working Text (loads from #s3WordEditor or paste below)');
    const taText = el('textarea', CSS_PREFIX + 'textarea');
    fText.appendChild(taText);

    const btnRowTop = el('div', CSS_PREFIX + 'row');
    const btnLoad = el('button', CSS_PREFIX + 'btn', 'Load from #s3WordEditor');
    const btnPush = el('button', CSS_PREFIX + 'btn ' + CSS_PREFIX + 'btnGood', 'Push Output to #s3WordEditor');
    btnRowTop.append(btnLoad, btnPush);

    const tools = [
      ['mask-emails', '1. Mask all Email addresses'],
      ['mask-phones', '2. Mask all Phone numbers'],
      ['mask-cards', '3. Mask Credit Cards (Luhn)'],
      ['mask-in-ids', '4. Mask Indian PAN & Aadhaar'],
      ['mask-secrets', '5. Mask API Keys / Bearer / JWT'],
      ['mask-ipv4', '6. Mask all IPv4 addresses'],
      ['sha256-active', '7. Instant SHA-256 of active text'],
      ['verify-sha256', '8. Verify pasted SHA-256 hash'],
      ['insert-stamp', '9. Insert Reviewer Stamp'],
      ['strip-markers', '10. Strip [TODO]/[TBD]/[DRAFT]'],
      ['scan-markers', '11. Scan & list TODO/FIXME/TBD'],
      ['normalize-text', '12. Normalize EOL & trim whitespace'],
      ['export-ledger-csv', '13. Export Ledger (formula-safe CSV)'],
      ['export-ledger-json', '14. Export Ledger (JSON, 45s revoke)'],
      ['export-audit-html', '15. Export Audit Report (HTML)']
    ];

    const grid = el('div', CSS_PREFIX + 'quickGrid');
    const fOut = el('label', CSS_PREFIX + 'field', 'Quick Tool Output');
    const taOut = el('textarea', CSS_PREFIX + 'textarea');
    taOut.style.minHeight = '120px';
    fOut.appendChild(taOut);

    tools.forEach(([id, label]) => {
      const btn = el('button', CSS_PREFIX + 'btn', label);
      btn.type = 'button';
      btn.style.textAlign = 'left';
      btn.addEventListener('click', async () => {
        try {
          const src = taText.value !== '' ? taText.value : readEditorText();
          const res = await runQuickGovTool(id, src, {
            reviewerName: inReviewer.value,
            expectedHash: inExpectedHash.value
          });
          taOut.value = res.output;
          toast(res.summary, 'ok');
        } catch (err) {
          toast(err.message || 'Tool execution failed.', 'error');
        }
      });
      grid.appendChild(btn);
    });

    btnLoad.addEventListener('click', () => {
      taText.value = readEditorText();
      toast('Loaded active editor text.', 'ok');
    });
    btnPush.addEventListener('click', () => {
      const ok = writeEditorText(taOut.value);
      toast(ok ? 'Pushed output to #s3WordEditor.' : '#s3WordEditor not found.', ok ? 'ok' : 'error');
    });

    panel.append(paramsRow, fText, btnRowTop, grid, fOut);
    return panel;
  }

  function open(initialTab) {
    if (typeof document === 'undefined') return null;
    injectStyles();
    if (!state.overlay) {
      const overlay = el('div', CSS_PREFIX + 'overlay');
      const modal = el('div', CSS_PREFIX + 'modal');
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Team Review & Governance Hub');

      const header = el('div', CSS_PREFIX + 'header');
      header.appendChild(el('h2', CSS_PREFIX + 'title', 'Team Review & Governance Hub'));
      const closeBtn = el('button', CSS_PREFIX + 'close', '\u00d7');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', 'Close');
      closeBtn.addEventListener('click', close);
      header.appendChild(closeBtn);

      const tabs = el('div', CSS_PREFIX + 'tabs');
      [
        ['merge', '1. 3-Way Merge'],
        ['changelog', '2. Changelog'],
        ['ledger', '3. SHA-256 Ledger'],
        ['pii', '4. PII Masker'],
        ['checklist', '5. Publish Gate'],
        ['quick', 'Quick Gov (15)']
      ].forEach(([id, label]) => {
        const b = el('button', CSS_PREFIX + 'tab', label);
        b.type = 'button';
        b.dataset.tab = id;
        b.addEventListener('click', () => setTab(id));
        tabs.appendChild(b);
      });

      const body = el('div', CSS_PREFIX + 'body');
      body.append(
        buildMergePanel(),
        buildChangelogPanel(),
        buildLedgerPanel(),
        buildPiiPanel(),
        buildChecklistPanel(),
        buildQuickPanel()
      );

      const toastBar = el('div', CSS_PREFIX + 'toast', 'Ready — all processing runs 100% locally offline.');

      modal.append(header, tabs, body, toastBar);
      overlay.appendChild(modal);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
      });

      document.body.appendChild(overlay);
      state.overlay = overlay;
    }

    if (!state.escBound) {
      document.addEventListener('keydown', handleEscape);
      state.escBound = true;
    }

    setTab(initialTab || state.activeTab || 'merge');
    return state.overlay;
  }

  function close() {
    if (state.overlay && state.overlay.parentNode) {
      state.overlay.parentNode.removeChild(state.overlay);
    }
    state.overlay = null;
    if (state.escBound && typeof document !== 'undefined') {
      document.removeEventListener('keydown', handleEscape);
      state.escBound = false;
    }
  }

  /* =========================
   * Command Registration & Global API
   * ========================= */

  function registerCommand() {
    if (typeof window !== 'undefined' && window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      window.SDSCmd.register({
        id: MODULE_ID,
        label: 'Collab: Team Review & Governance Hub',
        category: 'Wave 5',
        module: 'collab',
        keywords: '3way merge conflict changelog release notes sha256 signoff ledger pii masker redaction checklist',
        run: () => open()
      });
      return true;
    }
    return false;
  }

  if (!registerCommand() && typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', registerCommand, { once: true });
  }

  const api = {
    __loaded: true,
    open,
    close,
    mergeThreeWay,
    generateChangelog,
    signOffDocument,
    verifyLedgerChain,
    scanAndMaskPii,
    runQuickGovTool,
    _helpers: {
      htmlToTextInert,
      sanitizeCsvCell,
      luhnCheck,
      normalizeText,
      evaluateChecklist,
      CHECKLIST_PRESETS
    }
  };

  if (typeof window !== 'undefined') {
    window.__sdsR5CollabGov = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
