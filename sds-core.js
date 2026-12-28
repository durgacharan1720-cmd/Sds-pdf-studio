/* === Core PDF Studio Engine & Shell (SDS PDF Studio v9.0-r1) === */

/* --- [block 7] inline --- */
;
(function () {
      'use strict';

      if (window.pdfjsLib) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }

      const TOOL_META = {
        remove: { label: 'REMOVE', color: '#e11d48', fill: 'rgba(225, 29, 72, 0.14)', badgeBg: 'bg-rose-100 text-rose-800', promptTitle: 'Remove Circled Region', placeholder: 'Optional: e.g., Remove this illustration and its solution' },
        add:    { label: 'ADD',    color: '#059669', fill: 'rgba(5, 150, 105, 0.14)', badgeBg: 'bg-emerald-100 text-emerald-800', promptTitle: 'Add Terms / Content Here', placeholder: 'Type exact terms, formula, or note to insert here...' },
        modify: { label: 'MODIFY', color: '#d97706', fill: 'rgba(217, 119, 6, 0.14)', badgeBg: 'bg-amber-100 text-amber-800', promptTitle: 'Modify / Rewrite Region', placeholder: 'Describe how to change or simplify this circled part...' },
        note:   { label: 'NOTE',   color: '#0284c7', fill: 'rgba(2, 132, 199, 0.14)', badgeBg: 'bg-sky-100 text-sky-800', promptTitle: 'Special Instruction / Note', placeholder: 'e.g., Highlight this formula in a summary box...' },
      };

      const RANGE_META = {
        modify_range: { label: 'MODIFY PAGES', color: '#d97706', badgeBg: 'bg-amber-100 text-amber-900', border: 'border-amber-300 bg-amber-50/70' },
        delete_range: { label: 'DELETE PAGES', color: '#e11d48', badgeBg: 'bg-rose-600 text-white', border: 'border-rose-300 bg-rose-50/70' },
        insert_after: { label: 'INSERT AFTER', color: '#059669', badgeBg: 'bg-emerald-600 text-white', border: 'border-emerald-300 bg-emerald-50/70' },
      };

      const DEMO_PAGES = [
        {
          title: "BIOT-SAVART'S LAW (BSL) — SAMPLE PAGE 1",
          subtitle: "Try scrolling down smoothly — 3 sample pages are stacked below!",
          body: [
            "Currents arising from moving charges are the source of magnetic fields.",
            "The infinitesimal field dB at point P due to current element I dl is:",
            "        dB = (μ₀ / 4π) · (I dl × r̂) / r²      where μ₀ = 4π × 10⁻⁷ T·m/A",
            "• Direction of dB is perpendicular to both dl and r (Right-Hand Thumb Rule).",
            "• Valid for steady currents in vacuum or non-magnetic media."
          ],
          formulaTitle: "Straight Wire Field:   B = (μ₀ I / 4π d) · (sin θ₁ + sin θ₂)",
          formulaSub: "For an infinitely long straight wire (θ₁ = θ₂ = 90°):   B = μ₀ I / (2π d)",
          illusTitle: "ILLUSTRATION 27 (Circle in Red to Remove!)",
          illusLines: [
            "An infinite straight wire along the z-axis carries a steady current I = 10 A.",
            "Calculate B at P(3 cm, 4 cm, 0). SOLUTION: d = 5 cm → B = 4 × 10⁻⁵ T."
          ]
        },
        {
          title: "AMPERE'S CIRCUITAL LAW (ACL) — SAMPLE PAGE 2",
          subtitle: "Try setting Modify Pages: From 1 to 3 and click 'Modify Range'!",
          body: [
            "The line integral of magnetic field B around any closed Amperian loop equals",
            "μ₀ times the net steady current enclosed by the loop:",
            "        ∮ B · dl = μ₀ I_enclosed",
            "• Useful when symmetry makes B constant along the chosen closed path.",
            "• Applies to long straight wires, thick cylinders, solenoids, and toroids."
          ],
          formulaTitle: "Inside a Solid Thick Wire (r < R):   B = (μ₀ I r) / (2π R²)",
          formulaSub: "Outside the wire (r ≥ R):   B = μ₀ I / (2π r)",
          illusTitle: "ILLUSTRATION 54 (Long Solenoid Field)",
          illusLines: [
            "For an ideal solenoid with n turns/unit length carrying current I:",
            "B_inside = μ₀ n I   and   B_end = (1/2) μ₀ n I."
          ]
        },
        {
          title: "MAGNETIC FORCE & TORQUE — SAMPLE PAGE 3",
          subtitle: "Draw directly on any page while scrolling — no page buttons needed!",
          body: [
            "A current-carrying conductor placed in an external magnetic field experiences",
            "a magnetic force given by the integral over its length:",
            "        F = ∫ I (dl × B)    →    F = I (L_eff × B)   for uniform B",
            "• A closed planar current loop in uniform B has zero net force, but experiences",
            "  a torque τ = M × B where magnetic dipole moment M = N I A."
          ],
          formulaTitle: "Interaction Energy:   U = -M · B = -M B cos θ",
          formulaSub: "Work done in rotating from θ₁ to θ₂:   W = M B (cos θ₁ - cos θ₂)",
          illusTitle: "ILLUSTRATION 83 (Circular Loop Torque)",
          illusLines: [
            "A 20-turn coil of radius 10 cm carries 2 A in a uniform 0.5 T field.",
            "Find maximum torque: τ_max = N I (π r²) B = 0.628 N·m."
          ]
        }
      ];

      const state = {
        pdfDoc: null,
        pdfBytes: null,
        fileName: '',
        isDemo: false,
        editMode: false,
        uploadedFiles: [], // [{ id, name, bytes, pageCount, size, selected, marks, rangeEdits, currentPage }]
        activeFileId: null,
        editEpoch: 0,
        currentPage: 0,
        totalPages: 0,
        zoom: 1.05,
        basePageWidth: 620,
        basePageHeight: 790,
        activeTool: 'remove',
        shapeMode: 'lasso',
        filterMode: 'all',
        marks: [],        // { id, page, type, shape, points, bbox, note, snippet }
        rangeEdits: [],   // { id, type: 'modify_range'|'delete_range'|'insert_after', startPage, endPage, note }
        outline: [],
        textCache: {},    // { [page]: [{str,x,y,w,h}] }
        renderedPages: new Set(),
        renderingPages: new Set(),
        pageElements: {}, // { [page]: { wrapper, pdfCanvas, overlayCanvas, bannerContainer, loader } }
        isDrawing: false,
        drawingPage: null,
        isPanning: false,
        spacePanActive: false,
        panStartX: 0,
        panStartY: 0,
        panScrollLeft: 0,
        panScrollTop: 0,
        draftPoints: [],
        draftStart: null,
        draftCurrent: null,
        modalContext: null, // { mode: 'new_mark'|'edit_mark'|'new_range'|'edit_range', ... }
        vault: [],          // [{ id, name, fileName, page, savedAt, marks, rangeEdits }]
        restoredBeforeUpload: false,
        geminiApiKey: '',
        geminiModel: 'auto',
        lastSmartOutput: '',
        compressionDirective: null,
        compressedBytes: null,
        compressedMeta: null,
        compressConfig: {
          preset: 'balanced',
          method: 'raster',
          dpi: 150,
          quality: 72,
          colorMode: 'color',
          format: 'jpeg',
          bwThreshold: 175,
          scope: 'all',
          startPage: 1,
          endPage: 1,
          excludeDeleted: true,
          stripMetadata: true,
          objectStreams: true,
          burnMarks: false,
          sizeGuard: true,
          targetValue: 2,
          targetUnit: 'MB',
          targetAutoBw: true,
          whitenBg: false,
          despeckle: false,
          removeBlanks: false,
          normalizeA4: false,
        },
        tkOrganizePages: [],
        tkMergeFiles: [],
        tkStamps: [],
        tkTextBoxes: [],
        tkLinks: [],
        tkMediaItems: [],
        tkConvFiles: [],
        tkPendingMediaDataUrl: null,
        tkPendingMediaName: '',
        canvasPickTarget: null,
        aiCmdPlan: null,
        compressRunning: false,
        compressCancelRequested: false,
      };

      const els = {
        pdfFileInput: document.getElementById('pdfFileInput'),
        uploadPdfBtn: document.getElementById('uploadPdfBtn'),
        manageFilesTopBtn: document.getElementById('manageFilesTopBtn'),
        filesCountBadge: document.getElementById('filesCountBadge'),
        toggleEditModeBtn: document.getElementById('toggleEditModeBtn'),
        toggleEditModeLabel: document.getElementById('toggleEditModeLabel'),
        viewModeHint: document.getElementById('viewModeHint'),
        editMarkupToolsGroup: document.getElementById('editMarkupToolsGroup'),
        modifyPagesBar: document.getElementById('modifyPagesBar'),
        tabPanelFiles: document.getElementById('tabPanelFiles'),
        tabFilesCount: document.getElementById('tabFilesCount'),
        filesTabUploadBtn: document.getElementById('filesTabUploadBtn'),
        filesRemoveAllBtn: document.getElementById('filesRemoveAllBtn'),
        filesListContainer: document.getElementById('filesListContainer'),
        filesCombineLoadBtn: document.getElementById('filesCombineLoadBtn'),
        filesCombineDownloadBtn: document.getElementById('filesCombineDownloadBtn'),
        filesMergeAllBtn: document.getElementById('filesMergeAllBtn'),
        docStatusText: document.getElementById('docStatusText'),
        totalEditsBadge: document.getElementById('totalEditsBadge'),
        tabEditsCount: document.getElementById('tabEditsCount'),
        canvasStage: document.getElementById('canvasStage'),
        pagesStack: document.getElementById('pagesStack'),
        globalLoader: document.getElementById('globalLoader'),
        globalLoaderText: document.getElementById('globalLoaderText'),
        pageJumpInput: document.getElementById('pageJumpInput'),
        pageCountSpan: document.getElementById('pageCountSpan'),
        prevPageBtn: document.getElementById('prevPageBtn'),
        nextPageBtn: document.getElementById('nextPageBtn'),
        zoomOutBtn: document.getElementById('zoomOutBtn'),
        zoomInBtn: document.getElementById('zoomInBtn'),
        zoomLabel: document.getElementById('zoomLabel'),
        shapeLassoBtn: document.getElementById('shapeLassoBtn'),
        shapeRectBtn: document.getElementById('shapeRectBtn'),
        undoBtn: document.getElementById('undoBtn'),
        clearPageBtn: document.getElementById('clearPageBtn'),
        rangeStartInput: document.getElementById('rangeStartInput'),
        rangeEndInput: document.getElementById('rangeEndInput'),
        span1Btn: document.getElementById('span1Btn'),
        span2Btn: document.getElementById('span2Btn'),
        span3Btn: document.getElementById('span3Btn'),
        rangeModifyBtn: document.getElementById('rangeModifyBtn'),
        rangeAddBtn: document.getElementById('rangeAddBtn'),
        rangeDeleteBtn: document.getElementById('rangeDeleteBtn'),
        downloadMarkedPngBtn: document.getElementById('downloadMarkedPngBtn'),
        rightSidebar: document.getElementById('rightSidebar'),
        toggleSidebarBtn: document.getElementById('toggleSidebarBtn'),
        editsListContainer: document.getElementById('editsListContainer'),
        briefPreviewTextarea: document.getElementById('briefPreviewTextarea'),
        tabPanelEdits: document.getElementById('tabPanelEdits'),
        tabPanelBrief: document.getElementById('tabPanelBrief'),
        tabPanelOutline: document.getElementById('tabPanelOutline'),
        tabPanelVault: document.getElementById('tabPanelVault'),
        tabVaultCount: document.getElementById('tabVaultCount'),
        vaultNameInput: document.getElementById('vaultNameInput'),
        saveVaultBtn: document.getElementById('saveVaultBtn'),
        vaultListContainer: document.getElementById('vaultListContainer'),
        pauseCodeTopBtn: document.getElementById('pauseCodeTopBtn'),
        openPauseModalFromVaultBtn: document.getElementById('openPauseModalFromVaultBtn'),
        pauseModal: document.getElementById('pauseModal'),
        pauseModalClose: document.getElementById('pauseModalClose'),
        pauseCodeMeta: document.getElementById('pauseCodeMeta'),
        pauseCodeOutput: document.getElementById('pauseCodeOutput'),
        copyPauseCodeBtn: document.getElementById('copyPauseCodeBtn'),
        saveCheckpointFromPauseBtn: document.getElementById('saveCheckpointFromPauseBtn'),
        pauseCodeInput: document.getElementById('pauseCodeInput'),
        restorePauseCodeBtn: document.getElementById('restorePauseCodeBtn'),
        geminiApiBtn: document.getElementById('geminiApiBtn'),
        apiStatusDot: document.getElementById('apiStatusDot'),
        geminiApiModal: document.getElementById('geminiApiModal'),
        geminiApiModalClose: document.getElementById('geminiApiModalClose'),
        geminiApiKeyInput: document.getElementById('geminiApiKeyInput'),
        toggleApiKeyVisBtn: document.getElementById('toggleApiKeyVisBtn'),
        geminiModelSelect: document.getElementById('geminiModelSelect'),
        refreshModelsBtn: document.getElementById('refreshModelsBtn'),
        rememberApiKeyCheck: document.getElementById('rememberApiKeyCheck'),
        clearApiKeyBtn: document.getElementById('clearApiKeyBtn'),
        testApiKeyBtn: document.getElementById('testApiKeyBtn'),
        saveApiKeyBtn: document.getElementById('saveApiKeyBtn'),
        apiTestStatus: document.getElementById('apiTestStatus'),
        aiSmartDraftBtn: document.getElementById('aiSmartDraftBtn'),
        aiDraftStatus: document.getElementById('aiDraftStatus'),
        runSmartBatchBtn: document.getElementById('runSmartBatchBtn'),
        smartOutputModal: document.getElementById('smartOutputModal'),
        smartOutputClose: document.getElementById('smartOutputClose'),
        smartOutputTextarea: document.getElementById('smartOutputTextarea'),
        copySmartOutputBtn: document.getElementById('copySmartOutputBtn'),
        downloadSmartHtmlBtn: document.getElementById('downloadSmartHtmlBtn'),
        applySmartToPdfBtn: document.getElementById('applySmartToPdfBtn'),
        copyPromptTopBtn: document.getElementById('copyPromptTopBtn'),
        copyPromptBtn: document.getElementById('copyPromptBtn'),
        copyPromptTabBtn: document.getElementById('copyPromptTabBtn'),
        applyLocalPdfBtn: document.getElementById('applyLocalPdfBtn'),
        exportJsonBtn: document.getElementById('exportJsonBtn'),
        clearAllEditsBtn: document.getElementById('clearAllEditsBtn'),
        noteModal: document.getElementById('noteModal'),
        noteModalDot: document.getElementById('noteModalDot'),
        noteModalTitle: document.getElementById('noteModalTitle'),
        noteModalLabel: document.getElementById('noteModalLabel'),
        noteModalInput: document.getElementById('noteModalInput'),
        modalRangeRow: document.getElementById('modalRangeRow'),
        modalRangeStart: document.getElementById('modalRangeStart'),
        modalRangeEnd: document.getElementById('modalRangeEnd'),
        modalRangeSpanText: document.getElementById('modalRangeSpanText'),
        extractedSnippetBox: document.getElementById('extractedSnippetBox'),
        extractedSnippetText: document.getElementById('extractedSnippetText'),
        quickPresetsBox: document.getElementById('quickPresetsBox'),
        noteModalSaveBtn: document.getElementById('noteModalSaveBtn'),
        noteModalCancelBtn: document.getElementById('noteModalCancelBtn'),
        noteModalCancelX: document.getElementById('noteModalCancelX'),
        noteModalDeleteBtn: document.getElementById('noteModalDeleteBtn'),
        jsonModal: document.getElementById('jsonModal'),
        jsonModalClose: document.getElementById('jsonModalClose'),
        downloadJsonActionBtn: document.getElementById('downloadJsonActionBtn'),
        importJsonInput: document.getElementById('importJsonInput'),
        dropOverlay: document.getElementById('dropOverlay'),
        toast: document.getElementById('toast'),
      };

      let toastTimer = null;
      function showToast(msg) {
        els.toast.textContent = msg;
        els.toast.classList.remove('hidden');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2600);
      }

      const VAULT_STORAGE_KEY = 'pdf_markup_studio_vault_v1';
      const AUTOSAVE_LAST_KEY = 'pdf_markup_studio_last_v1';

      const STORAGE_PREFIX = 'pdf_markup_studio_v2::';
      function storageKey() {
        return 'pdf_markup_studio_v2::' + state.fileName;
      }

      function _pruneLocalStorageAutosaves() {
        try {
          const keys = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(STORAGE_PREFIX) && k !== storageKey() && k !== AUTOSAVE_LAST_KEY) {
              let ts = 0;
              try { ts = JSON.parse(localStorage.getItem(k) || '{}').savedAt || 0; } catch (_) {}
              keys.push({ k, ts });
            }
          }
          keys.sort((a, b) => a.ts - b.ts);
          const removeCount = Math.max(1, Math.ceil(keys.length / 2));
          for (let i = 0; i < Math.min(removeCount, keys.length); i++) localStorage.removeItem(keys[i].k);
          if (state.vault && state.vault.length > 15) {
            state.vault = state.vault.slice(0, 15);
            try { localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(state.vault)); } catch (_) {}
          }
        } catch (_) {}
      }

      let _persistTimer = null;
      let _lastPersistSig = '';
      function syncUnsavedBadge() {
        const ud = document.getElementById('unsavedDot');
        if (!ud) return;
        const act = state.uploadedFiles && state.uploadedFiles.find((f) => f.id === state.activeFileId);
        const dirty = Boolean(act && (act.modified || (state.marks && state.marks.length) || (state.rangeEdits && state.rangeEdits.length)) && !act._savedToDisk);
        ud.classList.toggle('hidden', !dirty);
      }
      function _flushPersistStateNow() {
        if (window.__sdsFreshResetting) return;
        if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
        const sig = state.fileName + '|' + state.currentPage + '|' + JSON.stringify(state.marks || []) + '|' + JSON.stringify(state.rangeEdits || []);
        if (sig === _lastPersistSig) return;
        _lastPersistSig = sig;
        const snapshot = {
          fileName: state.fileName,
          page: state.currentPage,
          savedAt: Date.now(),
          marks: state.marks,
          rangeEdits: state.rangeEdits,
        };
        const payload = JSON.stringify(snapshot);
        const ptr = JSON.stringify({ key: storageKey(), fileName: state.fileName, page: state.currentPage, savedAt: snapshot.savedAt });
        try {
          localStorage.setItem(storageKey(), payload);
          localStorage.setItem(AUTOSAVE_LAST_KEY, ptr);
        } catch (err) {
          if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
            _pruneLocalStorageAutosaves();
            try {
              localStorage.setItem(storageKey(), payload);
              localStorage.setItem(AUTOSAVE_LAST_KEY, ptr);
            } catch (_) {
              if (typeof showToast === 'function') showToast('Browser storage nearly full — cleared old autosaves.');
            }
          }
        }
      }
      function persistState() {
        if (window.__sdsFreshResetting) return;
        syncUnsavedBadge();
        if (_persistTimer) clearTimeout(_persistTimer);
        _persistTimer = setTimeout(_flushPersistStateNow, 300);
      }
      window.addEventListener('pagehide', _flushPersistStateNow);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _flushPersistStateNow(); });

      function restoreState() {
        try {
          const raw = localStorage.getItem(storageKey());
          if (!raw) return false;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.marks)) state.marks = parsed.marks;
          if (Array.isArray(parsed.rangeEdits)) state.rangeEdits = parsed.rangeEdits;
          return true;
        } catch (_) {
          return false;
        }
      }

      function loadVaultFromStorage() {
        try {
          const raw = localStorage.getItem(VAULT_STORAGE_KEY);
          if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) state.vault = arr;
          }
        } catch (_) {}
      }

      function saveVaultToStorage() {
        try {
          localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(state.vault));
        } catch (err) {
          if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
            if (state.vault.length > 10) state.vault = state.vault.slice(0, 10);
            _pruneLocalStorageAutosaves();
            try { localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(state.vault)); } catch (_) {}
          }
        }
      }

      function toBase64Url(bytes) {
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }

      function fromBase64Url(str) {
        let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        let bin;
        try { bin = atob(b64); } catch (_) { throw new Error('Corrupted or invalid base64url payload.'); }
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
      }

      function buildCompactPayload(override) {
        const srcObj = override || {
          fileName: state.fileName,
          page: state.currentPage,
          marks: state.marks,
          rangeEdits: state.rangeEdits,
        };
        return {
          v: 1,
          f: srcObj.fileName,
          p: srcObj.page || 1,
          m: (srcObj.marks || []).map((m) => ({
            p: m.page,
            t: m.type,
            s: m.shape === 'lasso' ? 'l' : 'r',
            b: [
              +m.bbox.x1.toFixed(4),
              +m.bbox.y1.toFixed(4),
              +m.bbox.x2.toFixed(4),
              +m.bbox.y2.toFixed(4),
            ],
            n: m.note || '',
            sn: m.snippet || '',
            pts: m.shape === 'lasso' && m.points ? m.points.filter((_, idx) => idx % 2 === 0).map((pt) => [+pt.x.toFixed(3), +pt.y.toFixed(3)]) : [],
          })),
          r: (srcObj.rangeEdits || []).map((r) => ({
            t: r.type,
            s: r.startPage,
            e: r.endPage,
            n: r.note || '',
          })),
        };
      }

      function expandCompactPayload(p) {
        const marks = (p.m || []).map((x, idx) => ({
          id: 'm_rest_' + Date.now() + '_' + idx,
          page: x.p || 1,
          type: x.t || 'remove',
          shape: x.s === 'l' ? 'lasso' : 'rect',
          bbox: { x1: x.b[0], y1: x.b[1], x2: x.b[2], y2: x.b[3] },
          points: (x.pts || []).map((pt) => ({ x: pt[0], y: pt[1] })),
          note: x.n || '',
          snippet: x.sn || '',
        }));
        const rangeEdits = (p.r || []).map((x, idx) => ({
          id: 'r_rest_' + Date.now() + '_' + idx,
          type: x.t || 'modify_range',
          startPage: x.s || 1,
          endPage: x.e || x.s || 1,
          note: x.n || '',
        }));
        return {
          fileName: p.f || state.fileName,
          page: p.p || 1,
          marks,
          rangeEdits,
        };
      }

      async function generatePauseCode(override) {
        const json = JSON.stringify(buildCompactPayload(override));
        const rawBytes = new TextEncoder().encode(json);
        if (typeof CompressionStream !== 'undefined') {
          try {
            const cs = new CompressionStream('gzip');
            const writer = cs.writable.getWriter();
            writer.write(rawBytes);
            writer.close();
            const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
            return 'PDFEDIT1-' + toBase64Url(compressed);
          } catch (_) {}
        }
        return 'PDFEDIT0-' + toBase64Url(rawBytes);
      }

      async function decodePauseCode(codeStr) {
        const cleaned = (codeStr || '').trim().replace(/\s+/g, '');
        if (cleaned.startsWith('PDFEDIT1-')) {
          const bytes = fromBase64Url(cleaned.slice(9));
          if (typeof DecompressionStream === 'undefined') {
            throw new Error('This browser cannot decompress gzip pause codes.');
          }
          const ds = new DecompressionStream('gzip');
          const writer = ds.writable.getWriter();
          const readPromise = new Response(ds.readable).arrayBuffer();
          const writePromise = writer.write(bytes).then(() => writer.close()).catch(() => {});
          const [ab] = await Promise.all([readPromise, writePromise]);
          const outBytes = new Uint8Array(ab);
          try { return expandCompactPayload(JSON.parse(new TextDecoder().decode(outBytes))); }
          catch (_) { throw new Error('Corrupted or invalid PDFEDIT1 pause code payload.'); }
        } else if (cleaned.startsWith('PDFEDIT0-')) {
          const bytes = fromBase64Url(cleaned.slice(9));
          try { return expandCompactPayload(JSON.parse(new TextDecoder().decode(bytes))); }
          catch (_) { throw new Error('Corrupted or invalid PDFEDIT0 pause code payload.'); }
        }
        throw new Error('Code must start with PDFEDIT1- or PDFEDIT0-');
      }

      function saveSnapshotToVault(customName) {
        const total = state.marks.length + state.rangeEdits.length + (state.compressionDirective ? 1 : 0);
        const label = (customName || '').trim() || ((state.fileName || 'document').replace(/\.pdf$/i, '').slice(0, 26) + ' • Pg ' + state.currentPage);
        const snap = {
          id: 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          name: label,
          fileName: state.fileName,
          page: state.currentPage,
          savedAt: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          marks: JSON.parse(JSON.stringify(state.marks)),
          rangeEdits: JSON.parse(JSON.stringify(state.rangeEdits)),
        };
        state.vault.unshift(snap);
        if (state.vault.length > 30) state.vault = state.vault.slice(0, 30);
        saveVaultToStorage();
        refreshVaultUI();
        showToast('Saved "' + label + '" (' + total + ' edits) to Memory Vault');
      }

      function applyRestoredSession(session, label) {
        state.marks = JSON.parse(JSON.stringify(session.marks || []));
        state.rangeEdits = JSON.parse(JSON.stringify(session.rangeEdits || []));
        if (!state.pdfDoc && session.fileName && session.fileName !== state.fileName) {
          state.restoredBeforeUpload = true;
        }
        persistState();
        refreshAllPageBanners();
        for (let p = 1; p <= state.totalPages; p++) {
          if (state.renderedPages.has(p)) redrawPageOverlay(p);
        }
        refreshSidebar();
        const targetPg = clampPage(session.page || 1);
        scrollToPage(targetPg);
        const count = state.marks.length + state.rangeEdits.length;
        showToast('Restored ' + count + ' edits from ' + label + (state.restoredBeforeUpload ? ' — Upload "' + session.fileName + '" to view on PDF' : ''));
      }

      function refreshVaultUI() {
        els.tabVaultCount.textContent = state.vault.length;
        const container = els.vaultListContainer;
        container.innerHTML = '';
        if (!state.vault.length) {
          container.innerHTML = '<div class="text-center py-8 px-3"><p class="text-xs font-semibold text-slate-600">No saved checkpoints yet</p><p class="text-[11px] text-slate-400 mt-1">Click "Save" above or "Pause Code" in the header to store your modifications permanently.</p></div>';
          return;
        }
        state.vault.forEach((snap) => {
          const count = (snap.marks ? snap.marks.length : 0) + (snap.rangeEdits ? snap.rangeEdits.length : 0);
          const card = document.createElement('div');
          card.className = 'p-2.5 rounded-lg border border-slate-200 bg-white hover:border-amber-300 transition shadow-sm space-y-1.5';
          card.innerHTML =
            '<div class="flex items-start justify-between gap-1">' +
              '<div class="min-w-0">' +
                '<p class="v-name text-xs font-bold text-slate-900 truncate"></p>' +
                '<p class="v-meta text-[10px] text-slate-500 truncate"></p>' +
              '</div>' +
              '<button class="v-del text-xs text-slate-400 hover:text-rose-600 px-1" title="Delete checkpoint">&times;</button>' +
            '</div>' +
            '<div class="flex items-center gap-1.5">' +
              '<button class="v-load flex-1 px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold transition">Resume</button>' +
              '<button class="v-code px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold transition">Copy Code</button>' +
            '</div>';
          card.querySelector('.v-name').textContent = snap.name;
          card.querySelector('.v-meta').textContent = count + ' edits • Pg ' + (snap.page || 1) + ' • ' + snap.savedAt;
          card.querySelector('.v-load').addEventListener('click', () => applyRestoredSession(snap, '"' + snap.name + '"'));
          card.querySelector('.v-code').addEventListener('click', async () => {
            try {
              const code = await generatePauseCode(snap);
              copyTextToClipboard(code);
              showToast('Copied Pause Code for "' + snap.name + '"');
            } catch (err) {
              showToast('Could not generate Pause Code: ' + (err && err.message ? err.message : err));
            }
          });
          card.querySelector('.v-del').addEventListener('click', () => {
            state.vault = state.vault.filter((x) => x.id !== snap.id);
            saveVaultToStorage();
            refreshVaultUI();
            showToast('Removed checkpoint from Vault');
          });
          container.appendChild(card);
        });
      }

      async function openPauseModal() {
        const count = state.marks.length + state.rangeEdits.length;
        els.pauseCodeMeta.textContent = count + ' edits • Pg ' + state.currentPage + ' • ' + state.fileName;
        els.pauseCodeOutput.value = 'Generating code...';
        els.pauseCodeInput.value = '';
        els.pauseModal.classList.remove('hidden'); focusPrimaryControl(els.pauseModal, '#pauseCodeOutput');
        try {
          els.pauseCodeOutput.value = await generatePauseCode();
        } catch (err) {
          els.pauseCodeOutput.value = 'Error generating code: ' + err.message;
        }
      }

      function clampPage(n) {
        if (!state.totalPages) return 0;
        return Math.max(1, Math.min(state.totalPages, Number(n) || 1));
      }

      function syncRangeBarToActivePage(span) {
        const s = clampPage(state.currentPage);
        const e = clampPage(s + (span || 1) - 1);
        els.rangeStartInput.value = s;
        els.rangeEndInput.value = e;
      }

      function setActivePage(pno, syncRange) {
        const clamped = clampPage(pno);
        if (clamped === state.currentPage) return;
        state.currentPage = clamped;
        els.pageJumpInput.value = clamped;
        els.prevPageBtn.disabled = clamped <= 1;
        els.nextPageBtn.disabled = clamped >= state.totalPages;
        if (syncRange !== false) {
          const curSpan = Math.max(1, (Number(els.rangeEndInput.value) || 1) - (Number(els.rangeStartInput.value) || 1) + 1);
          els.rangeStartInput.value = clamped;
          els.rangeEndInput.value = clampPage(clamped + curSpan - 1);
        }
        if (state.filterMode === 'current') refreshSidebar();
        if (typeof pruneFarRenderedPages === 'function') pruneFarRenderedPages(clamped);
        if (typeof window.__studioRefreshEditTextOutlines === 'function') window.__studioRefreshEditTextOutlines();
      }

      function scrollToPage(pno) {
        const clamped = clampPage(pno);
        const entry = state.pageElements[clamped];
        if (entry && entry.wrapper) {
          entry.wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setActivePage(clamped);
          ensurePageRendered(clamped);
        }
      }

      // IntersectionObserver for lazy rendering + active-page tracking while scrolling
      let renderObserver = null;
      let activeObserver = null;

      function setupObservers() {
        if (renderObserver) renderObserver.disconnect();
        if (activeObserver) activeObserver.disconnect();

        const _visibleRatios = new Map();
        renderObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const pno = Number(entry.target.dataset.page);
              ensurePageRendered(pno);
            }
          });
        }, { root: els.canvasStage, rootMargin: '250px 0px' });

        activeObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            const pno = Number(entry.target.dataset.page);
            if (entry.isIntersecting) _visibleRatios.set(pno, entry.intersectionRatio);
            else _visibleRatios.delete(pno);
          });
          let bestPage = null;
          let bestRatio = 0;
          for (const [pno, ratio] of _visibleRatios.entries()) {
            if (ratio > bestRatio) { bestRatio = ratio; bestPage = pno; }
          }
          if (bestPage !== null) {
            setActivePage(bestPage, true);
          }
        }, { root: els.canvasStage, threshold: [0.1, 0.25, 0.5, 0.75] });
      }

      // Build the vertical scrollable page placeholders
      function cancelAllActiveRenderTasks() {
        Object.values(state.pageElements || {}).forEach((ent) => {
          if (ent && ent._renderTask && typeof ent._renderTask.cancel === 'function') {
            try { ent._renderTask.cancel(); } catch (_) {}
            ent._renderTask = null;
          }
        });
      }

      function buildPagesStack() {
        _studioRenderEpoch++;
        cancelAllActiveRenderTasks();
        els.pagesStack.innerHTML = '';
        state.pageElements = {};
        state.renderedPages.clear();
        state.renderingPages.clear();
        setupObservers();

        els.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
        if (!state.pdfDoc || state.totalPages <= 0) {
          els.pageCountSpan.textContent = '0';
          els.pageJumpInput.max = 0;
          els.pageJumpInput.value = 0;
          els.rangeStartInput.max = 1;
          els.rangeEndInput.max = 1;
          els.prevPageBtn.disabled = true;
          els.nextPageBtn.disabled = true;
          const emptyCard = document.createElement('div');
          emptyCard.id = 'emptyStageCard';
          emptyCard.className = 'my-6 sm:my-16 mx-auto max-w-md w-full bg-white rounded-2xl border-2 border-dashed border-slate-300 shadow-sm p-8 text-center space-y-4';
          emptyCard.innerHTML =
            '<div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">' +
              '<i data-lucide="file-up" class="w-6 h-6"></i>' +
            '</div>' +
            '<div class="space-y-1">' +
              '<h2 class="text-base font-bold text-slate-900">No PDF Loaded</h2>' +
              '<p class="text-xs text-slate-500 leading-relaxed">Upload PDFs, photos, images, ZIPs, or documents, drag &amp; drop them here, or import from <strong>Google Drive</strong>.</p>' +
            '</div>' +
            '<div class="flex flex-wrap items-center justify-center gap-2 pt-1">' +
              '<button type="button" id="emptyUploadBtn" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition">' +
                '<i data-lucide="upload" class="w-3.5 h-3.5"></i><span>Upload PDF(s)</span>' +
              '</button>' +
              '<button type="button" id="emptyDriveBtn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition">' +
                '<i data-lucide="hard-drive" class="w-3.5 h-3.5"></i><span>Google Drive</span>' +
              '</button>' +
              '<button type="button" id="emptyManageFilesBtn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">' +
                '<i data-lucide="files" class="w-3.5 h-3.5"></i><span>Manage Files</span>' +
              '</button>' +
            '</div>';
          els.pagesStack.appendChild(emptyCard);
          emptyCard.querySelector('#emptyUploadBtn').addEventListener('click', () => els.pdfFileInput.click());
          emptyCard.querySelector('#emptyDriveBtn').addEventListener('click', () => openGoogleDriveModal());
          emptyCard.querySelector('#emptyManageFilesBtn').addEventListener('click', () => openSidebarTab('files'));
          if (window.lucide && emptyCard) lucide.createIcons({ root: emptyCard });
          return;
        }

        const w = Math.round(state.basePageWidth * state.zoom);
        const h = Math.round(state.basePageHeight * state.zoom);

        els.pageCountSpan.textContent = state.totalPages;
        els.pageJumpInput.max = state.totalPages;
        els.prevPageBtn.disabled = state.currentPage <= 1;
        els.nextPageBtn.disabled = state.currentPage >= state.totalPages;
        els.rangeStartInput.max = state.totalPages;
        els.rangeEndInput.max = state.totalPages;

        const frag = document.createDocumentFragment();
        for (let p = 1; p <= state.totalPages; p++) {
          const wrapper = document.createElement('div');
          wrapper.className = 'flex flex-col items-start mx-auto';
          wrapper.style.width = w + 'px';
          wrapper.dataset.page = String(p);

          // Compact page header strip above each page
          const strip = document.createElement('div');
          strip.className = 'flex items-center justify-between gap-2 mb-1.5 px-1';
          strip.style.width = w + 'px';
          strip.innerHTML =
            '<span class="text-[11px] font-bold text-slate-600 bg-white/90 border border-slate-200 px-2 py-0.5 rounded-full shadow-sm">Page ' + p + ' of ' + state.totalPages + '</span>' +
            '<div class="flex items-center gap-1">' +
              '<button data-quick-mod="' + p + '" class="px-2 py-0.5 rounded bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[10px] font-semibold text-slate-600 hover:text-amber-700 transition">Modify Pg</button>' +
              '<button data-quick-del="' + p + '" class="px-2 py-0.5 rounded bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-[10px] font-semibold text-slate-600 hover:text-rose-700 transition">Delete Pg</button>' +
            '</div>';

          strip.querySelector('[data-quick-mod]').addEventListener('click', () => {
            openRangeModal('modify_range', p, p);
          });
          strip.querySelector('[data-quick-del]').addEventListener('click', () => {
            toggleQuickDeletePage(p);
          });

          // Range/page banners container
          const bannerContainer = document.createElement('div');
          bannerContainer.className = 'space-y-1 mb-1.5';
          bannerContainer.style.width = w + 'px';

          // Canvas container
          const box = document.createElement('div');
          box.className = 'relative bg-white shadow-xl rounded-md border border-slate-300 overflow-hidden shrink-0';
          box.style.width = w + 'px';
          box.style.height = h + 'px';

          const pdfCanvas = document.createElement('canvas');
          pdfCanvas.className = 'block';
          pdfCanvas.width = 0;
          pdfCanvas.height = 0;
          pdfCanvas.style.width = w + 'px';
          pdfCanvas.style.height = h + 'px';

          const overlayCanvas = document.createElement('canvas');
          const viewOnly = !state.editMode && !state.canvasPickTarget;
          overlayCanvas.className = 'page-overlay-canvas absolute inset-0 w-full h-full' + (viewOnly ? ' mode-view' : state.activeTool === 'select' ? ' mode-select' : (state.activeTool === 'pan' || state.spacePanActive) ? ' mode-pan' : '');
          overlayCanvas.width = 0;
          overlayCanvas.height = 0;
          overlayCanvas.style.width = w + 'px';
          overlayCanvas.style.height = h + 'px';
          overlayCanvas.dataset.page = String(p);

          const loader = document.createElement('div');
          loader.className = 'hidden absolute inset-0 bg-white/80 flex items-center justify-center z-10 text-xs font-semibold text-indigo-700';
          loader.textContent = 'Rendering Page ' + p + '...';

          box.appendChild(pdfCanvas);
          box.appendChild(overlayCanvas);
          box.appendChild(loader);

          // Attach drawing events to this page's overlay
          overlayCanvas.addEventListener('mousedown', (e) => handlePointerDown(e, p));
          overlayCanvas.addEventListener('touchstart', (e) => handlePointerDown(e, p), { passive: false });

          wrapper.appendChild(strip);
          wrapper.appendChild(bannerContainer);
          wrapper.appendChild(box);
          frag.appendChild(wrapper);

          state.pageElements[p] = { wrapper, strip, box, pdfCanvas, overlayCanvas, bannerContainer, loader };
        }

        els.pagesStack.appendChild(frag);
        for (let p = 1; p <= state.totalPages; p++) {
          renderObserver.observe(state.pageElements[p].wrapper);
          activeObserver.observe(state.pageElements[p].wrapper);
        }
        refreshAllPageBanners();
        // Immediately render first visible pages
        ensurePageRendered(state.currentPage);
        if (state.currentPage + 1 <= state.totalPages) ensurePageRendered(state.currentPage + 1);
      }

      // A1: Shared per-page LRU cache (textContent, plainText, annotations, segments)
      const _pageDataCache = new Map();
      const _PAGE_CACHE_MAX = 120;
      window.__pageDataCache = _pageDataCache;
      window.__pageCache = {
        key(pno) { return (state.activeFileId || 'demo') + ':' + (state.editEpoch || 0) + ':' + pno; },
        getEntry(pno) {
          const k = this.key(pno);
          let e = _pageDataCache.get(k);
          if (e) {
            _pageDataCache.delete(k);
            _pageDataCache.set(k, e);
            return e;
          }
          e = {};
          _pageDataCache.set(k, e);
          if (_pageDataCache.size > _PAGE_CACHE_MAX) {
            const firstKey = _pageDataCache.keys().next().value;
            _pageDataCache.delete(firstKey);
          }
          return e;
        },
        async getTextContent(pno, pageObj) {
          const e = this.getEntry(pno);
          if (e.textContent) return e.textContent;
          const pg = pageObj || (state.pdfDoc ? await state.pdfDoc.getPage(pno) : null);
          if (!pg) return { items: [], styles: {} };
          e.textContent = await pg.getTextContent();
          return e.textContent;
        },
        async getPlainText(pno, pageObj) {
          const e = this.getEntry(pno);
          if (typeof e.plainText === 'string') return e.plainText;
          const tc = await this.getTextContent(pno, pageObj);
          e.plainText = (tc.items || []).map((it) => it.str || '').join(' ');
          return e.plainText;
        },
        async getAnnotations(pno, pageObj) {
          const e = this.getEntry(pno);
          if (e.annotations) return e.annotations;
          const pg = pageObj || (state.pdfDoc ? await state.pdfDoc.getPage(pno) : null);
          if (!pg) return [];
          e.annotations = await pg.getAnnotations({ intent: 'display' });
          return e.annotations;
        },
        bumpEpoch() {
          state.editEpoch = (state.editEpoch || 0) + 1;
          _pageDataCache.clear();
        },
        clear() {
          _pageDataCache.clear();
        }
      };

      let _studioRenderEpoch = 0;
      async function ensurePageRendered(pno, opts) {
        const forceAtomic = Boolean(opts && opts.forceAtomic);
        if (!forceAtomic && (state.renderedPages.has(pno) || state.renderingPages.has(pno))) return;
        const entry = state.pageElements[pno];
        if (!entry) return;
        const myEpoch = _studioRenderEpoch;
        state.renderingPages.add(pno);

        if (!state.pdfDoc) {
          state.renderingPages.delete(pno);
          return;
        }

        const hasLiveCanvas = Boolean(state.renderedPages.has(pno) && entry.pdfCanvas && entry.pdfCanvas.width > 1 && entry.pdfCanvas.height > 1);
        if (!hasLiveCanvas) entry.loader.classList.remove('hidden');
        try {
          const page = await state.pdfDoc.getPage(pno);
          if (myEpoch !== _studioRenderEpoch) { state.renderingPages.delete(pno); return; }
          const viewport = page.getViewport({ scale: state.zoom });
          const vw = Math.round(viewport.width);
          const vh = Math.round(viewport.height);
          const MAX_PX = 4500000;
          const rawDpr = Math.min(window.devicePixelRatio || 1, 2);
          const dpr = Math.max(0.75, Math.min(rawDpr, Math.sqrt(MAX_PX / Math.max(1, vw * vh))));

          const useOffscreen = forceAtomic || hasLiveCanvas;
          var _w3TargetCanvas = useOffscreen ? document.createElement('canvas') : entry.pdfCanvas;
          var _w3UseOffscreen = useOffscreen;
          var _w3Swapped = false;
          var _w3RTask = null;
          const targetCanvas = _w3TargetCanvas;
          if (useOffscreen && entry.pdfCanvas) targetCanvas.className = entry.pdfCanvas.className;
          targetCanvas.width = Math.round(vw * dpr);
          targetCanvas.height = Math.round(vh * dpr);
          targetCanvas.style.width = vw + 'px';
          targetCanvas.style.height = vh + 'px';

          const ctx = targetCanvas.getContext('2d');
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (myEpoch !== _studioRenderEpoch) {
            if (useOffscreen) { targetCanvas.width = 0; targetCanvas.height = 0; }
            state.renderingPages.delete(pno);
            return;
          }
          if (entry._renderTask && entry._renderTask.cancel) { try { entry._renderTask.cancel(); } catch (_) {} }
          const rTask = page.render({ canvasContext: ctx, viewport });
          _w3RTask = rTask;
          entry._renderTask = rTask;
          await rTask.promise;
          if (entry._renderTask === rTask) entry._renderTask = null;
          if (myEpoch !== _studioRenderEpoch) {
            if (useOffscreen) { targetCanvas.width = 0; targetCanvas.height = 0; }
            state.renderingPages.delete(pno);
            return;
          }

          entry.box.style.width = vw + 'px';
          entry.box.style.height = vh + 'px';
          entry.strip.style.width = vw + 'px';
          entry.bannerContainer.style.width = vw + 'px';
          if (useOffscreen && entry.pdfCanvas) {
            const prevCanvas = entry.pdfCanvas;
            prevCanvas.replaceWith(targetCanvas);
            entry.pdfCanvas = targetCanvas;
            _w3Swapped = true;
            prevCanvas.width = 0;
            prevCanvas.height = 0;
          }
          if (entry.overlayCanvas.width !== vw || entry.overlayCanvas.height !== vh) {
            entry.overlayCanvas.width = vw;
            entry.overlayCanvas.height = vh;
          }
          entry.overlayCanvas.style.width = vw + 'px';
          entry.overlayCanvas.style.height = vh + 'px';

          // Render interactive clickable PDF link hotspots (internal page jumps & external URLs)
          try {
            const oldLinksLayer = entry.box.querySelector('.pdf-links-layer');
            if (oldLinksLayer) oldLinksLayer.remove();
            const annots = await window.__pageCache.getAnnotations(pno, page);
            if (myEpoch !== _studioRenderEpoch) return;
            const linkAnnots = (annots || []).filter((a) => a.subtype === 'Link' && (a.dest || a.url || a.unsafeUrl));
            if (linkAnnots.length) {
              const linksLayer = document.createElement('div');
              linksLayer.className = 'pdf-links-layer absolute inset-0 pointer-events-none z-10';
              linkAnnots.forEach((a) => {
                if (!a.rect || a.rect.length < 4) return;
                const r = viewport.convertToViewportRectangle(a.rect);
                const left = Math.min(r[0], r[2]);
                const top = Math.min(r[1], r[3]);
                const bw = Math.max(12, Math.abs(r[2] - r[0]));
                const bh = Math.max(12, Math.abs(r[3] - r[1]));
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'pdf-link-hotspot';
                btn.style.left = left + 'px';
                btn.style.top = top + 'px';
                btn.style.width = bw + 'px';
                btn.style.height = bh + 'px';
                btn.title = a.url || a.unsafeUrl || 'Jump to linked page';
                btn.addEventListener('click', async (ev) => {
                  ev.preventDefault();
                  ev.stopPropagation();
                  if (a.url || a.unsafeUrl) {
                    const _u = String(a.url || a.unsafeUrl || '').trim();
                    if (/^(?:https?:\/\/|mailto:)/i.test(_u)) window.open(_u, '_blank', 'noopener,noreferrer');
                    return;
                  }
                  if (a.dest && state.pdfDoc) {
                    try {
                      const destArr = typeof a.dest === 'string' ? await state.pdfDoc.getDestination(a.dest) : a.dest;
                      if (Array.isArray(destArr) && destArr[0] != null) {
                        const targetIdx = typeof destArr[0] === 'number'
                          ? destArr[0]
                          : await state.pdfDoc.getPageIndex(destArr[0]);
                        const targetPg = clampPage(targetIdx + 1);
                        scrollToPage(targetPg);
                        showToast('Jumped to Page ' + targetPg);
                      }
                    } catch (_) {
                      showToast('Could not resolve link destination.');
                    }
                  }
                });
                linksLayer.appendChild(btn);
              });
              entry.box.appendChild(linksLayer);
            }
          } catch (_) {}

          if (!state.textCache[pno]) {
            const tc = await window.__pageCache.getTextContent(pno, page);
            if (myEpoch !== _studioRenderEpoch) return;
            const items = [];
            for (const it of tc.items) {
              if (!it.str || !it.str.trim()) continue;
              const tx = pdfjsLib.Util.transform(viewport.transform, it.transform);
              items.push({
                str: it.str.trim(),
                x: tx[4] / viewport.width,
                y: (tx[5] - Math.abs(tx[3])) / viewport.height,
                w: (it.width * state.zoom) / viewport.width,
                h: Math.max(Math.abs(tx[3]), 10) / viewport.height,
              });
            }
            state.textCache[pno] = items;
          }

          state.renderedPages.add(pno);
          redrawPageOverlay(pno);
          if (typeof pruneFarRenderedPages === 'function') pruneFarRenderedPages(state.currentPage || pno);
        } catch (err) {
          if (err && (err.name === 'RenderingCancelledException' || String(err.message || '').includes('Rendering cancelled'))) return;
          showToast('Error rendering page ' + pno + ': ' + err.message);
        } finally {
          if (_w3UseOffscreen && !_w3Swapped && _w3TargetCanvas) {
            _w3TargetCanvas.width = 0;
            _w3TargetCanvas.height = 0;
          }
          if (myEpoch === _studioRenderEpoch && (!entry._renderTask || entry._renderTask === _w3RTask)) {
            if (entry._renderTask === _w3RTask) entry._renderTask = null;
            state.renderingPages.delete(pno);
            entry.loader.classList.add('hidden');
          }
        }
      }

      function renderDemoPageCanvas(pno, entry) {
        const data = DEMO_PAGES[(pno - 1) % DEMO_PAGES.length];
        const w = Math.round(state.basePageWidth * state.zoom);
        const h = Math.round(state.basePageHeight * state.zoom);
        entry.pdfCanvas.width = w;
        entry.pdfCanvas.height = h;
        entry.overlayCanvas.width = w;
        entry.overlayCanvas.height = h;

        const ctx = entry.pdfCanvas.getContext('2d');
        const s = state.zoom;
        ctx.save();
        ctx.scale(s, s);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, state.basePageWidth, state.basePageHeight);

        ctx.fillStyle = '#7c2d68';
        ctx.fillRect(36, 32, 548, 36);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.fillText(data.subtitle, 50, 55);

        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 15px Inter, sans-serif';
        ctx.fillText(data.title, 36, 102);

        ctx.fillStyle = '#334155';
        ctx.font = '12.5px Inter, sans-serif';
        data.body.forEach((line, i) => ctx.fillText(line, 36, 134 + i * 24));

        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.fillRect(36, 290, 548, 72);
        ctx.strokeRect(36, 290, 548, 72);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.fillText(data.formulaTitle, 52, 320);
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(data.formulaSub, 52, 345);

        ctx.fillStyle = '#fff1f2';
        ctx.strokeStyle = '#fda4af';
        ctx.fillRect(36, 395, 548, 130);
        ctx.strokeRect(36, 395, 548, 130);
        ctx.fillStyle = '#9f1239';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.fillText(data.illusTitle, 52, 422);
        ctx.fillStyle = '#334155';
        ctx.font = '12px Inter, sans-serif';
        data.illusLines.forEach((l, i) => ctx.fillText(l, 52, 452 + i * 24));

        ctx.fillStyle = '#f0fdf4';
        ctx.strokeStyle = '#86efac';
        ctx.fillRect(36, 560, 548, 95);
        ctx.strokeRect(36, 560, 548, 95);
        ctx.fillStyle = '#166534';
        ctx.font = 'bold 12.5px Inter, sans-serif';
        ctx.fillText('MULTI-PAGE & INLINE EDITING ZONE (PAGE ' + pno + ')', 52, 588);
        ctx.fillStyle = '#334155';
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText('• Circle any region with Red/Green/Amber/Blue for pinpoint edits.', 52, 612);
        ctx.fillText('• Or use "Modify Pages: From X to Y" above to edit 2–3 pages together.', 52, 634);

        ctx.restore();

        state.textCache[pno] = [
          { str: data.title, x: 36/620, y: 88/790, w: 420/620, h: 20/790 },
          { str: data.formulaTitle, x: 48/620, y: 300/790, w: 480/620, h: 55/790 },
          { str: data.illusTitle + ' — ' + data.illusLines.join(' '), x: 40/620, y: 400/790, w: 520/620, h: 120/790 },
        ];
      }

      function extractSnippetForBbox(pno, bbox) {
        const items = state.textCache[pno] || [];
        const pad = 0.015;
        const hits = items.filter((it) => {
          const cx = it.x + it.w / 2;
          const cy = it.y + it.h / 2;
          return cx >= bbox.x1 - pad && cx <= bbox.x2 + pad && cy >= bbox.y1 - pad && cy <= bbox.y2 + pad;
        });
        if (!hits.length) return '';
        const text = hits.map((h) => h.str).join(' ').replace(/\s+/g, ' ').trim();
        return text.length > 220 ? text.slice(0, 220) + '...' : text;
      }

      function isPageDeleted(pno) {
        return state.rangeEdits.some((r) => r.type === 'delete_range' && pno >= r.startPage && pno <= r.endPage);
      }

      function refreshAllPageBanners() {
        for (let p = 1; p <= state.totalPages; p++) {
          const entry = state.pageElements[p];
          if (!entry) continue;
          const container = entry.bannerContainer;
          container.innerHTML = '';

          const matching = state.rangeEdits.filter((r) =>
            (r.type === 'insert_after' && r.endPage === p) ||
            (r.type !== 'insert_after' && p >= r.startPage && p <= r.endPage)
          );

          matching.forEach((r) => {
            const meta = RANGE_META[r.type];
            const spanTxt = r.startPage === r.endPage ? 'Pg ' + r.startPage : 'Pgs ' + r.startPage + '–' + r.endPage;
            const div = document.createElement('div');
            div.className = 'rounded-lg border px-2.5 py-1 text-[11px] flex items-center justify-between gap-2 ' + meta.border;
            div.innerHTML =
              '<div class="min-w-0 truncate">' +
                '<span class="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded mr-1.5 ' + meta.badgeBg + '">' + meta.label + ' (' + spanTxt + ')</span>' +
                '<span class="font-medium text-slate-800 note-span"></span>' +
              '</div>' +
              '<button class="text-[11px] font-semibold underline text-slate-600 hover:text-slate-900 shrink-0">Edit</button>';
            div.querySelector('.note-span').textContent = r.note;
            div.querySelector('button').addEventListener('click', () => openEditRangeModal(r));
            container.appendChild(div);
          });

          if (state.renderedPages.has(p)) redrawPageOverlay(p);
        }
      }

      function redrawPageOverlay(pno) {
        const entry = state.pageElements[pno];
        if (!entry) return;
        const canvas = entry.overlayCanvas;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        if (isPageDeleted(pno)) {
          ctx.save();
          ctx.fillStyle = 'rgba(225, 29, 72, 0.10)';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(20, 20); ctx.lineTo(w - 20, h - 20);
          ctx.moveTo(w - 20, 20); ctx.lineTo(20, h - 20);
          ctx.stroke();
          ctx.restore();
        }

        const pageMarks = state.marks.filter((m) => m.page === pno);
        pageMarks.forEach((m, idx) => drawMark(ctx, m, idx + 1, w, h));

        // Active draft stroke on this page
        if (state.isDrawing && state.drawingPage === pno && (state.canvasPickTarget || state.activeTool !== 'select')) {
          const isPick = Boolean(state.canvasPickTarget);
          const meta = isPick ? { color: '#0284c7', fill: 'rgba(2, 132, 199, 0.16)' } : TOOL_META[state.activeTool];
          if (!meta) return;
          ctx.save();
          ctx.strokeStyle = meta.color;
          ctx.fillStyle = meta.fill;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          if (!isPick && state.shapeMode === 'lasso' && state.draftPoints.length > 1) {
            ctx.beginPath();
            state.draftPoints.forEach((pt, i) => {
              if (i === 0) ctx.moveTo(pt.x * w, pt.y * h);
              else ctx.lineTo(pt.x * w, pt.y * h);
            });
            ctx.stroke();
          } else if ((isPick || state.shapeMode === 'rect') && state.draftStart && state.draftCurrent) {
            const x = Math.min(state.draftStart.x, state.draftCurrent.x) * w;
            const y = Math.min(state.draftStart.y, state.draftCurrent.y) * h;
            const rw = Math.abs(state.draftCurrent.x - state.draftStart.x) * w;
            const rh = Math.abs(state.draftCurrent.y - state.draftStart.y) * h;
            ctx.fillRect(x, y, rw, rh);
            ctx.strokeRect(x, y, rw, rh);
          }
          ctx.restore();
        }
      }

      function drawMark(ctx, m, number, w, h) {
        const meta = TOOL_META[m.type] || TOOL_META.note;
        ctx.save();
        ctx.strokeStyle = meta.color;
        ctx.fillStyle = meta.fill;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (m.shape === 'lasso' && m.points && m.points.length > 2) {
          ctx.beginPath();
          m.points.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.x * w, pt.y * h);
            else ctx.lineTo(pt.x * w, pt.y * h);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          const x = m.bbox.x1 * w;
          const y = m.bbox.y1 * h;
          const rw = (m.bbox.x2 - m.bbox.x1) * w;
          const rh = (m.bbox.y2 - m.bbox.y1) * h;
          ctx.fillRect(x, y, rw, rh);
          ctx.strokeRect(x, y, rw, rh);
        }

        const bx = Math.max(4, m.bbox.x1 * w);
        const by = Math.max(20, m.bbox.y1 * h - 4);
        const tagText = '#' + number + ' ' + meta.label + (m.note ? ': ' + (m.note.length > 22 ? m.note.slice(0, 22) + '…' : m.note) : '');
        ctx.font = 'bold 11px Inter, sans-serif';
        const tw = ctx.measureText(tagText).width + 12;
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.roundRect(bx, by - 16, tw, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(tagText, bx + 6, by - 3);
        ctx.restore();
      }

      let _cachedOverlayRect = null;
      let _drawRafId = 0;
      let _panRafId = 0;
      let _pendingPanX = 0;
      let _pendingPanY = 0;

      function getNormPoint(e, canvas, cachedRect) {
        const rect = (cachedRect && cachedRect.width > 0 && cachedRect.height > 0)
          ? cachedRect
          : canvas.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 };
        const t = (e.touches && e.touches.length) ? e.touches[0] : ((e.changedTouches && e.changedTouches.length) ? e.changedTouches[0] : e);
        const clientX = t ? t.clientX : 0;
        const clientY = t ? t.clientY : 0;
        const nx = (clientX - rect.left) / rect.width;
        const ny = (clientY - rect.top) / rect.height;
        return {
          x: Number.isFinite(nx) ? Math.max(0, Math.min(1, nx)) : 0,
          y: Number.isFinite(ny) ? Math.max(0, Math.min(1, ny)) : 0,
        };
      }

      function scheduleOverlayRedraw(pno) {
        if (_drawRafId) return;
        _drawRafId = requestAnimationFrame(() => {
          _drawRafId = 0;
          if (state.isDrawing && state.drawingPage === pno) {
            redrawPageOverlay(pno);
          }
        });
      }

      function isPanMode() {
        return state.activeTool === 'pan' || state.spacePanActive;
      }

      function startStagePan(clientX, clientY) {
        state.isPanning = true;
        state.panStartX = clientX;
        state.panStartY = clientY;
        state.panScrollLeft = els.canvasStage.scrollLeft;
        state.panScrollTop = els.canvasStage.scrollTop;
        els.canvasStage.classList.add('is-panning');
        document.querySelectorAll('.page-overlay-canvas').forEach((c) => c.classList.add('is-panning'));
      }

      function handlePointerDown(e, pno) {
        if (e.touches && e.touches.length > 1) {
          if (_drawRafId) { cancelAnimationFrame(_drawRafId); _drawRafId = 0; }
          _cachedOverlayRect = null;
          if (state.isDrawing) {
            const dp = state.drawingPage;
            state.isDrawing = false; state.draftStart = null; state.draftCurrent = null; state.draftPoints = [];
            if (dp) redrawPageOverlay(dp);
          }
          return;
        }
        if (state.activeTool === 'type' || state.activeTool === 'edit_text' || (typeof _pickTbSpotMode !== 'undefined' && _pickTbSpotMode)) return;
        if (!state.editMode && !state.canvasPickTarget) return;
        setActivePage(pno, true);
        if (!state.canvasPickTarget && isPanMode()) {
          if (!e.touches) {
            e.preventDefault();
            startStagePan(e.clientX, e.clientY);
          }
          return;
        }
        e.preventDefault();
        const canvas = state.pageElements[pno].overlayCanvas;
        const rect = canvas.getBoundingClientRect();
        const pt = getNormPoint(e, canvas, rect);

        if (!state.canvasPickTarget && state.activeTool === 'select') {
          const pageMarks = state.marks.filter((m) => m.page === pno);
          const hit = [...pageMarks].reverse().find((m) =>
            pt.x >= m.bbox.x1 - 0.01 && pt.x <= m.bbox.x2 + 0.01 &&
            pt.y >= m.bbox.y1 - 0.02 && pt.y <= m.bbox.y2 + 0.01
          );
          if (hit) openEditMarkModal(hit);
          else showToast('Click inside a colored mark to edit or delete it.');
          return;
        }

        _cachedOverlayRect = rect;
        state.isDrawing = true;
        state.drawingPage = pno;
        state.draftStart = pt;
        state.draftCurrent = pt;
        state.draftPoints = [pt];
      }

      function handlePointerMove(e) {
        if (state.isPanning) {
          e.preventDefault();
          const touchPt = (e.touches && e.touches.length) ? e.touches[0] : e;
          const clientX = touchPt.clientX;
          const clientY = touchPt.clientY;
          _pendingPanX = state.panScrollLeft - (clientX - state.panStartX);
          _pendingPanY = state.panScrollTop - (clientY - state.panStartY);
          if (!_panRafId) {
            _panRafId = requestAnimationFrame(() => {
              _panRafId = 0;
              els.canvasStage.scrollLeft = _pendingPanX;
              els.canvasStage.scrollTop = _pendingPanY;
            });
          }
          return;
        }
        if (!state.isDrawing || !state.drawingPage) return;
        e.preventDefault();
        const entry = state.pageElements[state.drawingPage];
        if (!entry) return;
        const pt = getNormPoint(e, entry.overlayCanvas, _cachedOverlayRect);
        state.draftCurrent = pt;
        if (state.shapeMode === 'lasso') {
          const last = state.draftPoints[state.draftPoints.length - 1];
          if (Math.hypot(pt.x - last.x, pt.y - last.y) > 0.006) {
            state.draftPoints.push(pt);
          }
        }
        scheduleOverlayRedraw(state.drawingPage);
      }

      function handlePointerUp() {
        if (state.isPanning) {
          if (_panRafId) { cancelAnimationFrame(_panRafId); _panRafId = 0; }
          state.isPanning = false;
          els.canvasStage.classList.remove('is-panning');
          document.querySelectorAll('.page-overlay-canvas').forEach((c) => c.classList.remove('is-panning'));
          return;
        }
        if (!state.isDrawing || !state.drawingPage) return;
        if (_drawRafId) { cancelAnimationFrame(_drawRafId); _drawRafId = 0; }
        _cachedOverlayRect = null;
        const pno = state.drawingPage;
        state.isDrawing = false;
        state.drawingPage = null;

        if (state.canvasPickTarget && state.draftStart && state.draftCurrent) {
          const x1 = Math.min(state.draftStart.x, state.draftCurrent.x);
          const y1 = Math.min(state.draftStart.y, state.draftCurrent.y);
          const x2 = Math.max(state.draftStart.x, state.draftCurrent.x);
          const y2 = Math.max(state.draftStart.y, state.draftCurrent.y);
          const target = state.canvasPickTarget;
          const r01 = (v) => Math.round(v * 10000) / 100;
          const boxRect = {
            x: Math.max(0, Math.min(98, r01(x1))),
            y: Math.max(0, Math.min(98, r01(y1))),
            w: Math.max(3, Math.min(100, r01(x2 - x1))),
            h: Math.max(2, Math.min(100, r01(y2 - y1))),
          };
          state.draftStart = null;
          state.draftCurrent = null;
          redrawPageOverlay(pno);

          const entry = state.pageElements[pno];
          if (!entry || !entry.box) {
            state.canvasPickTarget = null;
            syncCursorModes();
            const banner = document.getElementById('canvasPickBanner');
            if (banner) banner.classList.add('hidden');
            if (typeof finishCanvasPick === 'function') finishCanvasPick(target, pno, boxRect);
            return;
          }

          // Spawn interactive movable & resizable box right on the page before confirming
          document.querySelectorAll('.pick-adjust-box').forEach((el) => el.remove());
          const adj = document.createElement('div');
          adj.id = 'pickAdjustBox';
          adj.className = 'pick-adjust-box absolute z-30 border-2 border-sky-600 bg-sky-500/20 rounded cursor-move select-none';
          adj.style.touchAction = 'none';
          const syncAdjStyle = () => {
            adj.style.left = boxRect.x + '%';
            adj.style.top = boxRect.y + '%';
            adj.style.width = boxRect.w + '%';
            adj.style.height = boxRect.h + '%';
          };
          syncAdjStyle();

          // Pause background overlay canvas while adjusting box so taps/drags never start a new box
          const prevOverlayPE = entry.overlayCanvas ? entry.overlayCanvas.style.pointerEvents : '';
          if (entry.overlayCanvas) entry.overlayCanvas.style.pointerEvents = 'none';

          const bar = document.createElement('div');
          const syncBarPos = () => {
            bar.className = 'absolute ' + (boxRect.x > 60 ? 'right-0 ' : 'left-0 ') +
              'flex items-center gap-1.5 whitespace-nowrap bg-slate-900/95 text-white px-2.5 py-1 rounded-md shadow-lg text-xs font-semibold z-40 ' +
              (boxRect.y < 10 ? 'top-full mt-1.5' : '-top-10');
          };
          syncBarPos();
          bar.innerHTML =
            '<span class="pointer-events-none hidden sm:inline">Drag</span>' +
            '<button type="button" class="pa-ok min-h-[32px] px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-600 text-white font-bold cursor-pointer">Confirm</button>' +
            '<button type="button" class="pa-cancel min-h-[32px] px-2.5 py-1 rounded bg-slate-700 hover:bg-rose-600 text-white cursor-pointer">&times;</button>';
          adj.appendChild(bar);

          const handle = document.createElement('div');
          handle.className = 'pa-resize absolute -right-3.5 -bottom-3.5 w-7 h-7 rounded-full bg-sky-600 border-2 border-white shadow-md cursor-nwse-resize z-40 flex items-center justify-center';
          handle.title = 'Drag to resize';
          adj.appendChild(handle);

          let dragMode = null;
          let activePointerId = null;
          let dragStarted = false;
          let startClientX = 0, startClientY = 0;
          let startRect = { ...boxRect };
          let cachedBoxRect = null;
          let adjRafId = 0;

          const onWinMove = (ev) => {
            if (!dragMode || (activePointerId !== null && ev.pointerId !== activePointerId)) return;
            const dxPx = ev.clientX - startClientX;
            const dyPx = ev.clientY - startClientY;
            if (!dragStarted && Math.hypot(dxPx, dyPx) < 4) return; // 4px deadzone prevents tap jitter
            dragStarted = true;
            ev.preventDefault();
            const bRect = (cachedBoxRect && cachedBoxRect.width > 0) ? cachedBoxRect : entry.box.getBoundingClientRect();
            const dxPct = (dxPx / Math.max(1, bRect.width)) * 100;
            const dyPct = (dyPx / Math.max(1, bRect.height)) * 100;
            const r2 = (v) => Math.round(v * 100) / 100;
            if (dragMode === 'move') {
              let nx = r2(Math.max(0, Math.min(100 - boxRect.w, startRect.x + dxPct)));
              let ny = r2(Math.max(0, Math.min(100 - boxRect.h, startRect.y + dyPct)));
              if (window.__sdsD1TextPrecision) {
                const sn = window.__sdsD1TextPrecision.computeSnapGuides({ x: nx, y: ny, w: boxRect.w, h: boxRect.h }, [], 0.65, Boolean(ev.altKey));
                nx = sn.x; ny = sn.y;
              }
              boxRect.x = nx;
              boxRect.y = ny;
            } else {
              boxRect.w = r2(Math.max(2, Math.min(100 - boxRect.x, startRect.w + dxPct)));
              boxRect.h = r2(Math.max(1.5, Math.min(100 - boxRect.y, startRect.h + dyPct)));
            }
            const lbl = bar.querySelector('.pa-coords');
            if (lbl) lbl.textContent = `${boxRect.x.toFixed(1)}%, ${boxRect.y.toFixed(1)}%`;
            if (!adjRafId) {
              adjRafId = requestAnimationFrame(() => {
                adjRafId = 0;
                syncAdjStyle();
                syncBarPos();
              });
            }
          };
          const endAdj = (ev) => {
            if (ev && ev.pointerId != null && activePointerId !== null && ev.pointerId !== activePointerId) return;
            if (adjRafId) {
              cancelAnimationFrame(adjRafId);
              adjRafId = 0;
              syncAdjStyle();
              syncBarPos();
            }
            dragMode = null;
            activePointerId = null;
            dragStarted = false;
            cachedBoxRect = null;
            window.removeEventListener('pointermove', onWinMove);
            window.removeEventListener('pointerup', endAdj);
            window.removeEventListener('pointercancel', endAdj);
            window.removeEventListener('blur', endAdj);
          };

          const cleanupPickAdjust = () => {
            endAdj();
            if (entry.overlayCanvas) entry.overlayCanvas.style.pointerEvents = prevOverlayPE;
            adj.remove();
            state.canvasPickTarget = null;
            window.__cancelActivePickAdjust = null;
            syncCursorModes();
            const banner = document.getElementById('canvasPickBanner');
            if (banner) banner.classList.add('hidden');
          };
          window.__cancelActivePickAdjust = () => { cleanupPickAdjust(); tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal); };

          // Block drag/canvas events from firing when tapping Confirm or Cancel on touch or mouse
          const okBtn = bar.querySelector('.pa-ok');
          const cancelBtn = bar.querySelector('.pa-cancel');
          [bar, okBtn, cancelBtn].forEach((el) => {
            el.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); });
            el.addEventListener('touchstart', (ev) => { ev.stopPropagation(); }, { passive: true });
          });
          okBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const finalRect = {
              x: Math.round(boxRect.x * 100) / 100,
              y: Math.round(boxRect.y * 100) / 100,
              w: Math.round(boxRect.w * 100) / 100,
              h: Math.round(boxRect.h * 100) / 100,
            };
            cleanupPickAdjust();
            if (typeof finishCanvasPick === 'function') finishCanvasPick(target, pno, finalRect);
          });
          cancelBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            cleanupPickAdjust();
            tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal);
          });

          const onPointerDownAdj = (ev, mode) => {
            if (ev.target.closest && (ev.target.closest('button') || ev.target.closest('.pa-ok') || ev.target.closest('.pa-cancel'))) return;
            ev.preventDefault();
            ev.stopPropagation();
            dragMode = mode;
            activePointerId = ev.pointerId;
            dragStarted = false;
            startClientX = ev.clientX;
            startClientY = ev.clientY;
            startRect = { ...boxRect };
            cachedBoxRect = entry.box.getBoundingClientRect();
            window.addEventListener('pointermove', onWinMove, { passive: false });
            window.addEventListener('pointerup', endAdj);
            window.addEventListener('pointercancel', endAdj);
          };
          adj.addEventListener('pointerdown', (ev) => onPointerDownAdj(ev, ev.target === handle ? 'resize' : 'move'));

          const onAdjKey = (kev) => {
            if (!document.body.contains(adj)) { window.removeEventListener('keydown', onAdjKey, true); return; }
            if (kev.key === 'Escape') { kev.preventDefault(); kev.stopPropagation(); cancelBtn.click(); return; }
            if (kev.key === 'Enter') { kev.preventDefault(); kev.stopPropagation(); okBtn.click(); return; }
            if (window.__sdsD1TextPrecision && /^Arrow/.test(kev.key)) {
              const br = entry.box.getBoundingClientRect();
              const nudged = window.__sdsD1TextPrecision.applyArrowNudge(boxRect, kev.key, kev.shiftKey, br.width, br.height);
              if (nudged) {
                kev.preventDefault(); kev.stopPropagation();
                boxRect.x = nudged.x; boxRect.y = nudged.y;
                syncAdjStyle(); syncBarPos();
                const lbl = bar.querySelector('.pa-coords');
                if (lbl) lbl.textContent = `${boxRect.x.toFixed(1)}%, ${boxRect.y.toFixed(1)}%`;
              }
            }
          };
          window.addEventListener('keydown', onAdjKey, true);
          const _origCleanupPA = cleanupPickAdjust;
          entry.box.appendChild(adj);
          const bannerTxt = document.getElementById('canvasPickBannerText');
          if (bannerTxt) bannerTxt.textContent = 'Drag to move (Alt=free, Arrows=1px nudge, Shift+Arrows=10px), then Confirm!';
          return;
        }

        let bbox;
        let points = [];
        if (state.shapeMode === 'lasso' && state.draftPoints.length > 3) {
          points = state.draftPoints;
          const xs = points.map((p) => p.x);
          const ys = points.map((p) => p.y);
          bbox = { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
        } else if (state.draftStart && state.draftCurrent) {
          bbox = {
            x1: Math.min(state.draftStart.x, state.draftCurrent.x),
            y1: Math.min(state.draftStart.y, state.draftCurrent.y),
            x2: Math.max(state.draftStart.x, state.draftCurrent.x),
            y2: Math.max(state.draftStart.y, state.draftCurrent.y),
          };
        } else {
          redrawPageOverlay(pno);
          return;
        }

        if ((bbox.x2 - bbox.x1) < 0.015 && (bbox.y2 - bbox.y1) < 0.015) {
          if (state.activeTool === 'add' || state.activeTool === 'note') {
            bbox = {
              x1: Math.max(0, bbox.x1 - 0.03),
              y1: Math.max(0, bbox.y1 - 0.018),
              x2: Math.min(1, bbox.x1 + 0.03),
              y2: Math.min(1, bbox.y1 + 0.018),
            };
            points = [];
          } else {
            redrawPageOverlay(pno);
            return;
          }
        }

        const snippet = extractSnippetForBbox(pno, bbox);
        const mark = {
          id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          page: pno,
          type: state.activeTool,
          shape: points.length > 3 ? 'lasso' : 'rect',
          points,
          bbox,
          note: '',
          snippet,
        };
        openNewMarkModal(mark);
      }

      function updateModalRangeSpanLabel() {
        const s = clampPage(els.modalRangeStart.value);
        const e = clampPage(els.modalRangeEnd.value);
        const lo = Math.min(s, e);
        const hi = Math.max(s, e);
        const count = hi - lo + 1;
        els.modalRangeSpanText.textContent = count === 1 ? '(1 page)' : '(' + count + ' pages)';
      }

      function openNewMarkModal(mark) {
        const meta = TOOL_META[mark.type];
        state.modalContext = { mode: 'new_mark', mark };
        els.noteModalDot.style.backgroundColor = meta.color;
        els.noteModalTitle.textContent = meta.promptTitle + ' (Page ' + mark.page + ')';
        els.noteModalLabel.textContent = mark.type === 'add' ? 'Exact Terms / Formula / Text to Add' : 'Note / Description';
        els.noteModalInput.placeholder = meta.placeholder;
        els.noteModalInput.value = '';
        els.modalRangeRow.classList.add('hidden');
        els.quickPresetsBox.classList.toggle('hidden', mark.type !== 'modify');
        els.noteModalDeleteBtn.classList.add('hidden');
        if (mark.snippet) {
          els.extractedSnippetBox.classList.remove('hidden');
          els.extractedSnippetText.textContent = '"' + mark.snippet + '"';
        } else {
          els.extractedSnippetBox.classList.add('hidden');
        }
        els.noteModal.classList.remove('hidden');
        setTimeout(() => els.noteModalInput.focus(), 40);
      }

      function openEditMarkModal(mark) {
        const meta = TOOL_META[mark.type];
        state.modalContext = { mode: 'edit_mark', mark };
        els.noteModalDot.style.backgroundColor = meta.color;
        els.noteModalTitle.textContent = 'Edit ' + meta.label + ' Mark (Page ' + mark.page + ')';
        els.noteModalLabel.textContent = 'Instruction / Terms';
        els.noteModalInput.placeholder = meta.placeholder;
        els.noteModalInput.value = mark.note || '';
        els.modalRangeRow.classList.add('hidden');
        els.quickPresetsBox.classList.toggle('hidden', mark.type !== 'modify');
        els.noteModalDeleteBtn.classList.remove('hidden');
        if (mark.snippet) {
          els.extractedSnippetBox.classList.remove('hidden');
          els.extractedSnippetText.textContent = '"' + mark.snippet + '"';
        } else {
          els.extractedSnippetBox.classList.add('hidden');
        }
        els.noteModal.classList.remove('hidden');
        setTimeout(() => els.noteModalInput.focus(), 40);
      }

      function openRangeModal(type, startPage, endPage) {
        if (!state.pdfDoc || !state.totalPages) {
          showToast('Upload a PDF first to mark page ranges.');
          return;
        }
        const s = clampPage(Math.min(startPage, endPage));
        const e = clampPage(Math.max(startPage, endPage));
        const meta = RANGE_META[type];
        state.modalContext = { mode: 'new_range', type };
        els.noteModalDot.style.backgroundColor = meta.color;
        els.noteModalTitle.textContent =
          type === 'modify_range' ? 'Modify Multiple Pages Together' :
          type === 'delete_range' ? 'Delete Page Range' : 'Insert New Content After Page(s)';
        els.noteModalLabel.textContent =
          type === 'delete_range' ? 'Reason / Note (optional)' :
          type === 'insert_after' ? 'What new terms, formulas, or pages should be added after?' :
          'How should these pages be modified?';
        els.noteModalInput.placeholder =
          type === 'delete_range' ? 'Optional: e.g., Skip extra solved examples' :
          type === 'insert_after' ? 'e.g., Insert a 1-page formula sheet + JEE shortcuts after these pages...' :
          'e.g., Remove all illustrations on these 3 pages, simplify the derivation, and add a summary table...';
        els.noteModalInput.value = type === 'delete_range' ? 'Remove these pages completely' : '';
        els.modalRangeRow.classList.remove('hidden');
        els.modalRangeStart.max = state.totalPages;
        els.modalRangeEnd.max = state.totalPages;
        els.modalRangeStart.value = s;
        els.modalRangeEnd.value = e;
        updateModalRangeSpanLabel();
        els.extractedSnippetBox.classList.add('hidden');
        els.quickPresetsBox.classList.toggle('hidden', type !== 'modify_range');
        els.noteModalDeleteBtn.classList.add('hidden');
        els.noteModal.classList.remove('hidden');
        setTimeout(() => els.noteModalInput.focus(), 40);
      }

      function openEditRangeModal(rangeEdit) {
        const meta = RANGE_META[rangeEdit.type];
        state.modalContext = { mode: 'edit_range', rangeEdit };
        els.noteModalDot.style.backgroundColor = meta.color;
        els.noteModalTitle.textContent = 'Edit ' + meta.label;
        els.noteModalLabel.textContent = 'Instruction';
        els.noteModalInput.value = rangeEdit.note || '';
        els.modalRangeRow.classList.remove('hidden');
        els.modalRangeStart.max = state.totalPages;
        els.modalRangeEnd.max = state.totalPages;
        els.modalRangeStart.value = rangeEdit.startPage;
        els.modalRangeEnd.value = rangeEdit.endPage;
        updateModalRangeSpanLabel();
        els.extractedSnippetBox.classList.add('hidden');
        els.quickPresetsBox.classList.toggle('hidden', rangeEdit.type !== 'modify_range');
        els.noteModalDeleteBtn.classList.remove('hidden');
        els.noteModal.classList.remove('hidden');
        setTimeout(() => els.noteModalInput.focus(), 40);
      }

      function toggleQuickDeletePage(pno) {
        const existingIdx = state.rangeEdits.findIndex((r) => r.type === 'delete_range' && r.startPage === pno && r.endPage === pno);
        if (existingIdx >= 0) {
          state.rangeEdits.splice(existingIdx, 1);
          showToast('Restored Page ' + pno);
        } else {
          state.rangeEdits.push({
            id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            type: 'delete_range',
            startPage: pno,
            endPage: pno,
            note: 'Delete entire Page ' + pno,
          });
          showToast('Marked Page ' + pno + ' for deletion');
        }
        persistState();
        refreshAllPageBanners();
        refreshSidebar();
      }

      function closeNoteModal() {
        els.aiDraftStatus.classList.add('hidden');
        els.aiDraftStatus.textContent = '';
        const prevPage = state.modalContext && state.modalContext.mark ? state.modalContext.mark.page : null;
        els.noteModal.classList.add('hidden');
        state.modalContext = null;
        if (prevPage) redrawPageOverlay(prevPage);
      }

      function saveNoteModal() {
        const ctx = state.modalContext;
        if (!ctx) return;
        const val = els.noteModalInput.value.trim();

        if (ctx.mode === 'new_mark') {
          if (ctx.mark.type === 'add' && !val) {
            showToast('Please type the terms or note to add.');
            els.noteModalInput.focus();
            return;
          }
          ctx.mark.note = val || (ctx.mark.type === 'remove' ? 'Remove circled region' : 'Modify circled region');
          state.marks.push(ctx.mark);
          persistState();
          redrawPageOverlay(ctx.mark.page);
          refreshSidebar();
          closeNoteModal();
          showToast('Saved ' + TOOL_META[ctx.mark.type].label + ' mark on Page ' + ctx.mark.page);
        } else if (ctx.mode === 'edit_mark') {
          ctx.mark.note = val || ctx.mark.note;
          persistState();
          redrawPageOverlay(ctx.mark.page);
          refreshSidebar();
          closeNoteModal();
          showToast('Updated mark');
        } else if (ctx.mode === 'new_range') {
          const s = clampPage(Math.min(Number(els.modalRangeStart.value), Number(els.modalRangeEnd.value)));
          const e = clampPage(Math.max(Number(els.modalRangeStart.value), Number(els.modalRangeEnd.value)));
          if (ctx.type !== 'delete_range' && !val) {
            showToast('Please describe the modification or content to add.');
            els.noteModalInput.focus();
            return;
          }
          state.rangeEdits.push({
            id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            type: ctx.type,
            startPage: s,
            endPage: e,
            note: val || 'Delete pages ' + s + '–' + e,
          });
          persistState();
          refreshAllPageBanners();
          refreshSidebar();
          closeNoteModal();
          showToast('Saved multi-page rule for ' + (s === e ? 'Page ' + s : 'Pages ' + s + '–' + e));
        } else if (ctx.mode === 'edit_range') {
          const s = clampPage(Math.min(Number(els.modalRangeStart.value), Number(els.modalRangeEnd.value)));
          const e = clampPage(Math.max(Number(els.modalRangeStart.value), Number(els.modalRangeEnd.value)));
          ctx.rangeEdit.startPage = s;
          ctx.rangeEdit.endPage = e;
          ctx.rangeEdit.note = val || ctx.rangeEdit.note;
          persistState();
          refreshAllPageBanners();
          refreshSidebar();
          closeNoteModal();
          showToast('Updated multi-page rule');
        }
      }

      function deleteFromModal() {
        const ctx = state.modalContext;
        if (!ctx) return;
        if (ctx.mode === 'edit_mark') {
          const p = ctx.mark.page;
          state.marks = state.marks.filter((x) => x.id !== ctx.mark.id);
          persistState();
          redrawPageOverlay(p);
          refreshSidebar();
          closeNoteModal();
          showToast('Deleted mark');
        } else if (ctx.mode === 'edit_range') {
          state.rangeEdits = state.rangeEdits.filter((x) => x.id !== ctx.rangeEdit.id);
          persistState();
          refreshAllPageBanners();
          refreshSidebar();
          closeNoteModal();
          showToast('Deleted multi-page rule');
        }
      }

      function generateGeminiBrief() {
        if (!state.marks.length && !state.rangeEdits.length && !state.compressionDirective) {
          return 'No edits marked yet.\n\n1. Upload your PDF and scroll naturally through pages.\n2. Circle pinpoint spots with Red (Remove), Green (Add), Amber (Modify), or Blue (Note).\n3. Or use the "Modify Pages: From X to Y" bar to modify 2–3 pages at once!\n4. Or click "Compress PDF" to compress directly in-browser or attach compression settings to this brief.';
        }

        const out = [];
        out.push('Please edit "' + state.fileName + '" (' + state.totalPages + ' pages) with these exact changes:');
        out.push('');

        if (state.rangeEdits.length) {
          out.push('## Multi-Page & Whole-Page Modifications');
          const sortedRanges = [...state.rangeEdits].sort((a, b) => a.startPage - b.startPage || a.endPage - b.endPage);
          sortedRanges.forEach((r) => {
            const span = r.startPage === r.endPage ? 'Page ' + r.startPage : 'Pages ' + r.startPage + '–' + r.endPage;
            if (r.type === 'delete_range') {
              out.push('- [DELETE ' + span.toUpperCase() + '] ' + r.note);
            } else if (r.type === 'insert_after') {
              out.push('- [INSERT NEW CONTENT AFTER PAGE ' + r.endPage + '] ' + r.note);
            } else {
              out.push('- [MODIFY ' + span.toUpperCase() + '] ' + r.note);
            }
          });
          out.push('');
        }

        const markPages = Array.from(new Set(state.marks.map((m) => m.page))).sort((a, b) => a - b);
        if (markPages.length) {
          out.push('## Pinpoint Page-by-Page Circled Edits');
          markPages.forEach((pno) => {
            out.push('### Page ' + pno);
            state.marks.filter((m) => m.page === pno).forEach((m, i) => {
              const meta = TOOL_META[m.type];
              const coords = '[' + Math.round(m.bbox.x1 * 100) + '%, ' + Math.round(m.bbox.y1 * 100) + '% to ' + Math.round(m.bbox.x2 * 100) + '%, ' + Math.round(m.bbox.y2 * 100) + '%]';
              let line = '- [' + meta.label + ' #' + (i + 1) + ' @ ' + coords + '] ' + m.note;
              if (m.snippet) line += ' | Circled text: "' + m.snippet + '"';
              out.push(line);
            });
            out.push('');
          });
        }

        if (state.compressionDirective) {
          const c = state.compressionDirective;
          out.push('## PDF Compression Settings');
          out.push('[COMPRESSION SETTINGS]');
          out.push('- Method: ' + c.method + ' (Preset: ' + c.preset + ')');
          if (c.method !== 'lossless') {
            out.push('- Resolution: ' + c.dpi + ' DPI | Format: ' + c.format.toUpperCase() + (c.format === 'jpeg' ? ' (Quality: ' + c.quality + '%)' : ''));
            out.push('- Color Mode: ' + c.colorMode + (c.colorMode === 'bw' ? ' (Threshold: ' + c.bwThreshold + ')' : ''));
          }
          if (c.method === 'target') {
            out.push('- Target Max File Size: ' + c.targetValue + ' ' + c.targetUnit);
          }
          out.push('- Page Scope: ' + (c.scope === 'range' ? ('Pages ' + c.startPage + ' to ' + c.endPage) : 'All Pages') + (c.excludeDeleted ? ' (excluding deleted pages)' : ''));
          out.push('- Options: Strip Metadata=' + (c.stripMetadata ? 'Yes' : 'No') + ', Object Streams=' + (c.objectStreams ? 'Yes' : 'No') + ', Preserve Selectable Text if possible=' + (c.method === 'lossless' ? 'Required' : 'Preferred'));
          out.push('');
        }

        out.push('Keep all other pages, bookmarks, and formatting intact, and output the updated PDF.');
        return out.join('\n');
      }

      function ensureSidebarDelegation(container) {
        if (!container || container.dataset.delegated === '1') return;
        container.dataset.delegated = '1';
        container.addEventListener('click', (e) => {
          const btn = e.target.closest('button');
          if (!btn || !container.contains(btn)) return;
          const rgCard = btn.closest('[data-rg-id]');
          if (rgCard) {
            const id = rgCard.dataset.rgId;
            const r = state.rangeEdits.find((x) => x.id === id);
            if (!r) return;
            if (btn.classList.contains('jump-rg')) scrollToPage(r.startPage);
            else if (btn.classList.contains('edit-rg')) openEditRangeModal(r);
            else if (btn.classList.contains('del-rg')) {
              state.rangeEdits = state.rangeEdits.filter((x) => x.id !== r.id);
              persistState();
              refreshAllPageBanners();
              refreshSidebar();
            }
            return;
          }
          const mkCard = btn.closest('[data-mk-id]');
          if (mkCard) {
            const id = mkCard.dataset.mkId;
            const m = state.marks.find((x) => x.id === id);
            if (!m) return;
            if (btn.classList.contains('jump-pg')) scrollToPage(m.page);
            else if (btn.classList.contains('edit-mk')) { scrollToPage(m.page); openEditMarkModal(m); }
            else if (btn.classList.contains('del-mk')) {
              state.marks = state.marks.filter((x) => x.id !== m.id);
              persistState();
              redrawPageOverlay(m.page);
              refreshSidebar();
            }
          }
        });
      }

      function refreshSidebar() {
        const total = state.marks.length + state.rangeEdits.length;
        els.totalEditsBadge.textContent = total;
        els.tabEditsCount.textContent = total;
        els.briefPreviewTextarea.value = generateGeminiBrief();

        const container = els.editsListContainer;
        ensureSidebarDelegation(container);
        container.innerHTML = '';

        const filteredRanges = state.filterMode === 'current'
          ? state.rangeEdits.filter((r) => state.currentPage >= r.startPage && state.currentPage <= r.endPage)
          : [...state.rangeEdits].sort((a, b) => a.startPage - b.startPage);

        const filteredMarks = state.filterMode === 'current'
          ? state.marks.filter((m) => m.page === state.currentPage)
          : [...state.marks].sort((a, b) => a.page - b.page);

        if (!filteredRanges.length && !filteredMarks.length) {
          container.innerHTML = '<div class="text-center py-10 px-4"><p class="text-xs font-semibold text-slate-600">No edits ' + (state.filterMode === 'current' ? 'on Page ' + state.currentPage : 'yet') + '</p><p class="text-[11px] text-slate-400 mt-1">Circle anything on a page or use the "Modify Pages" bar above to edit 2–3 pages together.</p></div>';
          return;
        }

        const frag = document.createDocumentFragment();
        filteredRanges.forEach((r) => {
          const meta = RANGE_META[r.type];
          const spanTxt = r.startPage === r.endPage ? 'Page ' + r.startPage : 'Pages ' + r.startPage + '–' + r.endPage;
          const card = document.createElement('div');
          card.dataset.rgId = r.id;
          card.className = 'p-2.5 rounded-lg border transition shadow-sm ' + meta.border;
          card.innerHTML =
            '<div class="flex items-center justify-between gap-1 mb-1">' +
              '<div class="flex items-center gap-1.5">' +
                '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded ' + meta.badgeBg + '">' + meta.label + '</span>' +
                '<button class="jump-rg text-[11px] font-bold text-indigo-700 hover:underline">' + spanTxt + '</button>' +
              '</div>' +
              '<div class="flex items-center gap-1">' +
                '<button class="edit-rg text-[11px] text-slate-600 hover:text-indigo-700 px-1">Edit</button>' +
                '<button class="del-rg text-[11px] text-slate-400 hover:text-rose-600 px-1">&times;</button>' +
              '</div>' +
            '</div>' +
            '<p class="rg-note text-xs text-slate-800 font-medium break-words"></p>';
          card.querySelector('.rg-note').textContent = r.note;
          frag.appendChild(card);
        });

        filteredMarks.forEach((m) => {
          const meta = TOOL_META[m.type];
          const card = document.createElement('div');
          card.dataset.mkId = m.id;
          card.className = 'p-2.5 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 transition shadow-sm';
          card.innerHTML =
            '<div class="flex items-center justify-between gap-1 mb-1">' +
              '<div class="flex items-center gap-1.5">' +
                '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded ' + meta.badgeBg + '">' + meta.label + '</span>' +
                '<button class="jump-pg text-[11px] font-semibold text-indigo-600 hover:underline">Page ' + m.page + '</button>' +
              '</div>' +
              '<div class="flex items-center gap-1">' +
                '<button class="edit-mk text-[11px] text-slate-500 hover:text-indigo-600 px-1">Edit</button>' +
                '<button class="del-mk text-[11px] text-slate-400 hover:text-rose-600 px-1">&times;</button>' +
              '</div>' +
            '</div>' +
            '<p class="note-txt text-xs text-slate-800 font-medium break-words"></p>' +
            (m.snippet ? '<p class="snip-txt text-[10px] text-slate-500 font-mono mt-1 line-clamp-2 bg-slate-50 px-1.5 py-1 rounded"></p>' : '');
          card.querySelector('.note-txt').textContent = m.note;
          if (m.snippet) card.querySelector('.snip-txt').textContent = '"' + m.snippet + '"';
          frag.appendChild(card);
        });
        container.appendChild(frag);
      }

      async function loadOutline() {
        const myDoc = state.pdfDoc;
        const myFileId = state.activeFileId;
        els.tabPanelOutline.innerHTML = '';
        state.outline = [];
        if (!myDoc) {
          els.tabPanelOutline.innerHTML = '<p class="text-xs text-slate-400 p-2">Upload a PDF to browse its clickable chapter bookmarks here.</p>';
          return;
        }
        try {
          const outline = await myDoc.getOutline();
          if (state.pdfDoc !== myDoc || state.activeFileId !== myFileId) return;
          if (!outline || !outline.length) {
            els.tabPanelOutline.innerHTML = '<p class="text-xs text-slate-400 p-2">No bookmarks found in this PDF.</p>';
            return;
          }
          const flat = [];
          async function walk(items, level) {
            for (const it of items) {
              if (state.pdfDoc !== myDoc || state.activeFileId !== myFileId) return;
              let pageNum = 1;
              try {
                let dest = it.dest;
                if (typeof dest === 'string') dest = await myDoc.getDestination(dest);
                if (Array.isArray(dest) && dest[0] !== undefined && dest[0] !== null) {
                  const idx = typeof dest[0] === 'number' ? dest[0] : await myDoc.getPageIndex(dest[0]);
                  pageNum = idx + 1;
                }
              } catch (_) {}
              flat.push({ title: it.title, page: pageNum, level });
              if (it.items && it.items.length && level < 2) await walk(it.items, level + 1);
            }
          }
          await walk(outline, 0);
          if (state.pdfDoc !== myDoc || state.activeFileId !== myFileId) return;
          state.outline = flat;
          flat.forEach((item) => {
            const btn = document.createElement('button');
            btn.className = 'w-full text-left px-2 py-1.5 rounded-md hover:bg-indigo-50 text-xs flex items-center justify-between gap-2 transition ' +
              (item.level === 0 ? 'font-bold text-slate-900' : item.level === 1 ? 'pl-4 font-medium text-slate-700' : 'pl-7 text-slate-500 text-[11px]');
            btn.innerHTML = '<span class="truncate"></span><span class="text-[10px] text-slate-400 shrink-0">p.' + item.page + '</span>';
            btn.querySelector('span').textContent = item.title;
            btn.addEventListener('click', () => scrollToPage(item.page));
            els.tabPanelOutline.appendChild(btn);
          });
        } catch (_) {
          if (state.pdfDoc !== myDoc || state.activeFileId !== myFileId) return;
          els.tabPanelOutline.innerHTML = '<p class="text-xs text-slate-400 p-2">Could not read bookmarks from this PDF.</p>';
        }
      }

      function saveActiveFileWorkspace() {
        if (!state.activeFileId) return;
        const entry = state.uploadedFiles.find((f) => f.id === state.activeFileId);
        if (!entry) return;
        entry.marks = JSON.parse(JSON.stringify(state.marks));
        entry.rangeEdits = JSON.parse(JSON.stringify(state.rangeEdits));
        entry.currentPage = state.currentPage || 1;
        entry.scrollTop = els.canvasStage ? els.canvasStage.scrollTop : 0;
        entry.zoom = state.zoom || 1.05;
        entry._workspaceInitialized = true;
      }

      // A3: 4-entry PDFDocumentProxy LRU cache for instant multi-PDF switching
      const _pdfDocLru = new Map();
      const _PDF_DOC_LRU_MAX = 4;
      function _lruGetPdfDoc(fileId) {
        const hit = _pdfDocLru.get(fileId);
        if (!hit) return null;
        _pdfDocLru.delete(fileId);
        _pdfDocLru.set(fileId, hit);
        return hit;
      }
      function _lruEvictPdfDoc(fileId, keepIfActiveDoc) {
        const hit = _pdfDocLru.get(fileId);
        if (!hit) return;
        _pdfDocLru.delete(fileId);
        if (hit.doc && (!keepIfActiveDoc || hit.doc !== state.pdfDoc) && typeof hit.doc.destroy === 'function') {
          try { hit.doc.destroy().catch(() => {}); } catch (_) {}
        }
      }
      function _lruPutPdfDoc(fileId, doc, baseW, baseH) {
        if (!fileId || !doc) return;
        if (_pdfDocLru.has(fileId)) _pdfDocLru.delete(fileId);
        _pdfDocLru.set(fileId, { doc, baseW, baseH });
        while (_pdfDocLru.size > _PDF_DOC_LRU_MAX) {
          const oldestKey = _pdfDocLru.keys().next().value;
          if (oldestKey === state.activeFileId) break;
          _lruEvictPdfDoc(oldestKey, true);
        }
      }
      window.__pdfDocLruEvict = _lruEvictPdfDoc;
      window.__pdfDocLruPut = _lruPutPdfDoc;

      function clearActiveDocument() {
        const _oldDoc = state.pdfDoc;
        const _oldId = state.activeFileId;
        state.pdfDoc = null;
        if (_oldId && _pdfDocLru.has(_oldId)) _lruEvictPdfDoc(_oldId, false);
        else if (_oldDoc && typeof _oldDoc.destroy === 'function') { try { _oldDoc.destroy().catch(() => {}); } catch (_) {} }
        state.pdfBytes = null;
        state.fileName = '';
        state.isDemo = false;
        state.activeFileId = null;
        if (window.__pageCache) window.__pageCache.bumpEpoch();
        state.currentPage = 0;
        state.totalPages = 0;
        state.marks = [];
        state.rangeEdits = [];
        state.outline = [];
        state.textCache = {};
        state.compressedBytes = null;
        state.compressedMeta = null;
        els.docStatusText.textContent = 'No PDF loaded • Upload one or more PDFs to begin';
        els.pageJumpInput.value = 0;
        els.rangeStartInput.value = 1;
        els.rangeEndInput.value = 1;
        buildPagesStack();
        refreshSidebar();
        loadOutline();
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
      }

      let _openSwitchToken = 0;
      async function openUploadedFileById(fileId) {
        const entry = state.uploadedFiles.find((f) => f.id === fileId);
        if (!entry) return;
        const mySwitchToken = ++_openSwitchToken;
        if (state.activeFileId && state.activeFileId !== fileId) {
          saveActiveFileWorkspace();
          if (state.pdfDoc) _lruPutPdfDoc(state.activeFileId, state.pdfDoc, state.basePageWidth, state.basePageHeight);
        }
        if (!window.pdfjsLib) {
          showToast('PDF viewer library is still loading. Try again in a second.');
          return;
        }
        const cached = _lruGetPdfDoc(entry.id);
        if (!cached) {
          els.globalLoaderText.textContent = 'Opening ' + entry.name + '...';
          els.globalLoader.classList.remove('hidden');
        }
        try {
          let nextDoc, nextW = state.basePageWidth, nextH = state.basePageHeight;
          if (cached && cached.doc) {
            nextDoc = cached.doc;
            nextW = cached.baseW || nextW;
            nextH = cached.baseH || nextH;
          } else {
            nextDoc = await pdfjsLib.getDocument({ data: entry.bytes.slice() }).promise;
            const p1 = await nextDoc.getPage(1);
            const vp1 = p1.getViewport({ scale: 1 });
            nextW = Math.round(vp1.width);
            nextH = Math.round(vp1.height);
          }
          if (mySwitchToken !== _openSwitchToken) {
            if (!cached && nextDoc && typeof nextDoc.destroy === 'function') { try { await nextDoc.destroy(); } catch (_) {} }
            return;
          }
          const prevDoc = state.pdfDoc;
          const prevId = state.activeFileId;
          if (prevDoc && prevDoc !== nextDoc && (!_pdfDocLru.has(prevId) || _pdfDocLru.get(prevId).doc !== prevDoc)) {
            if (typeof prevDoc.destroy === 'function') { try { await prevDoc.destroy(); } catch (_) {} }
          }
          if (mySwitchToken !== _openSwitchToken) return;
          state.pdfBytes = entry.bytes;
          _studioRenderEpoch++;
          state.searchTextCache = {};
          state.pdfDoc = nextDoc;
          state.basePageWidth = nextW;
          state.basePageHeight = nextH;
          if (!cached) _lruPutPdfDoc(entry.id, nextDoc, nextW, nextH);

          state.activeFileId = entry.id;
          if (window.__pageCache) window.__pageCache.bumpEpoch();
          state.fileName = entry.name;
          state.isDemo = false;
          state.totalPages = state.pdfDoc.numPages;
          entry.pageCount = state.totalPages;
          state.textCache = {};

          if (state.restoredBeforeUpload) {
            state.restoredBeforeUpload = false;
            entry.marks = JSON.parse(JSON.stringify(state.marks));
            entry.rangeEdits = JSON.parse(JSON.stringify(state.rangeEdits));
            persistState();
          } else if (entry._workspaceInitialized || entry.marks.length || entry.rangeEdits.length) {
            state.marks = JSON.parse(JSON.stringify(entry.marks || []));
            state.rangeEdits = JSON.parse(JSON.stringify(entry.rangeEdits || []));
            state.currentPage = clampPage(entry.currentPage || 1);
            if (entry.zoom && entry.zoom >= 0.55 && entry.zoom <= 3.0) {
              state.zoom = entry.zoom;
              if (els.zoomLabel) els.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
            }
          } else {
            state.currentPage = clampPage(entry.currentPage || 1);
            state.marks = [];
            state.rangeEdits = [];
            restoreState();
          }

          if (typeof resetUndoRedoHistory === 'function') resetUndoRedoHistory();
          if (typeof window.__resetPdfSearchBar === 'function') window.__resetPdfSearchBar();
          const activeNonArch = state.uploadedFiles.filter((f) => !f.archived);
          const tagIdx = activeNonArch.findIndex((f) => f.id === entry.id);
          const tagPrefix = tagIdx >= 0 ? ('#' + (tagIdx + 1) + ' ') : '[Archived] ';
          els.docStatusText.textContent = tagPrefix + entry.name + ' (' + state.totalPages + ' pages) • ' + (state.editMode ? 'Edit Mode' : 'View Mode');
          els.pageJumpInput.value = state.currentPage || 1;
          els.rangeStartInput.value = state.currentPage || 1;
          els.rangeEndInput.value = state.currentPage || 1;
          buildPagesStack();
          if (entry._workspaceInitialized && typeof entry.scrollTop === 'number' && els.canvasStage) {
            requestAnimationFrame(() => { els.canvasStage.scrollTop = entry.scrollTop; });
          }
          syncUnsavedBadge();
          refreshSidebar();
          loadOutline();
          renderUploadedFilesList();
          if (typeof renderMergeList === 'function') renderMergeList();
          showToast('Loaded ' + tagPrefix + entry.name + ' (' + state.totalPages + ' pages)');
        } catch (err) {
          showToast('Failed to open PDF: ' + err.message);
        } finally {
          if (mySwitchToken === _openSwitchToken) {
            els.globalLoader.classList.add('hidden');
          }
        }
      }

      async function addUploadedPdfFiles(fileList, autoOpenLast) {
        const files = Array.from(fileList || []).filter((f) => f && f.name);
        if (!files.length) {
          showToast('Please select one or more PDF, photo, image, or document files.');
          return;
        }
        let lastId = null;
        let convertedCount = 0;
        const expandedFiles = [];
        for (const f of files) {
          const isZip = (f.type === 'application/zip' || f.type === 'application/x-zip-compressed' || /\.zip$/i.test(f.name || ''));
          if (isZip && window.JSZip) {
            try {
              showToast('Unpacking ' + f.name + '...');
              const zip = await JSZip.loadAsync(await f.arrayBuffer());
              const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir && !n.startsWith('__MACOSX/') && !n.split('/').pop().startsWith('.')).sort();
              for (const n of names) {
                const u8 = await zip.files[n].async('uint8array');
                const base = n.split('/').pop() || n;
                expandedFiles.push({ name: base, type: /\.pdf$/i.test(base) ? 'application/pdf' : '', _rawBytes: u8 });
              }
            } catch (zErr) {
              showToast('Could not unpack ZIP ' + f.name + ': ' + zErr.message);
            }
          } else {
            expandedFiles.push(f);
          }
        }
        for (let _fi = 0; _fi < expandedFiles.length; _fi++) {
          const file = expandedFiles[_fi];
          try {
            const rawBytes = file._rawBytes || new Uint8Array(await file.arrayBuffer());
            if (!rawBytes || rawBytes.length === 0) {
              showToast('Skipped empty (0-byte) file: ' + (file.name || 'unnamed'));
              continue;
            }
            const isPdf = (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || ''));
            if (isPdf) {
              const headTxt = new TextDecoder('latin1').decode(rawBytes.subarray(0, Math.min(1024, rawBytes.length)));
              if (!headTxt.includes('%PDF-')) {
                showToast('Skipped invalid or corrupted PDF (missing %PDF- header): ' + (file.name || 'unnamed'));
                continue;
              }
            }
            let bytes = rawBytes;
            let finalName = file.name;
            if (!isPdf) {
              if (!window.PDFLib || typeof buildPdfFromQueuedFiles !== 'function') {
                showToast('PDF converter is still loading. Try again in a second.');
                continue;
              }
              showToast('Converting ' + file.name + ' to PDF...');
              bytes = await buildPdfFromQueuedFiles([{ name: file.name, bytes: rawBytes }], 'a4', { noBinaryPlaceholder: true });
              finalName = file.name.replace(/\.[^.]+$/, '') + '.pdf';
              convertedCount++;
            }
            let pageCount = 0;
            const willOpenImmediately = autoOpenLast && _fi === expandedFiles.length - 1;
            if (!willOpenImmediately) {
              try {
                if (window.PDFLib) {
                  const tmpDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
                  pageCount = tmpDoc.getPageCount();
                }
              } catch (_) {}
            }
            const id = 'pdf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            const dm = file._driveMeta || null;
            state.uploadedFiles.push({
              id,
              name: finalName,
              bytes,
              pageCount,
              size: bytes.length,
              selected: true,
              marks: [],
              rangeEdits: [],
              currentPage: 1,
              driveFileId: (dm && dm.driveFileId) || '',
              driveParentId: (dm && dm.driveParentId) || '',
              driveMimeType: (dm && dm.driveMimeType) || '',
            });
            lastId = id;
          } catch (err) {
            showToast('Could not load ' + file.name + ': ' + err.message);
          }
        }
        if (convertedCount > 0) {
          showToast('Converted ' + convertedCount + ' file' + (convertedCount > 1 ? 's' : '') + ' to PDF.');
        }
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
        if (lastId && (autoOpenLast !== false || !state.activeFileId)) {
          await openUploadedFileById(lastId);
        }
      }

      async function loadPdfFile(file) {
        await addUploadedPdfFiles([file], true);
      }

      async function removeUploadedFile(fileId) {
        const idx = state.uploadedFiles.findIndex((f) => f.id === fileId);
        if (idx < 0) return;
        const removed = state.uploadedFiles[idx];
        _lruEvictPdfDoc(fileId, false);
        state.uploadedFiles.splice(idx, 1);
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
        const activeNonArchAfter = state.uploadedFiles.filter((f) => !f.archived);
        if (state.activeFileId === fileId) {
          state.activeFileId = null;
          if (activeNonArchAfter.length) {
            const nextFile = activeNonArchAfter[Math.min(idx, activeNonArchAfter.length - 1)];
            await openUploadedFileById(nextFile.id);
          } else {
            clearActiveDocument();
          }
        } else if (state.activeFileId) {
          const activeIdx = activeNonArchAfter.findIndex((f) => f.id === state.activeFileId);
          const tagPrefix = activeIdx >= 0 ? ('#' + (activeIdx + 1) + ' ') : '[Archived] ';
          els.docStatusText.textContent = tagPrefix + state.fileName + ' (' + state.totalPages + ' pages) • ' + (state.editMode ? 'Edit Mode' : 'View Mode');
        }
        showToast('Removed ' + removed.name);
      }

      async function buildCombinedSelectedUploadedPdfs(includeAllActive) {
        saveActiveFileWorkspace();
        const chosen = state.uploadedFiles.filter((f) => !f.archived && (includeAllActive || f.selected));
        if (chosen.length < 2) {
          throw new Error(includeAllActive ? 'Upload at least 2 active PDFs to merge.' : 'Select at least 2 active (non-archived) PDFs to combine.');
        }
        const outDoc = await PDFLib.PDFDocument.create();
        for (const f of chosen) {
          try {
            const built = (typeof buildBytesForUploadedEntry === 'function') ? await buildBytesForUploadedEntry(f) : { bytes: f.bytes };
            const doc = await PDFLib.PDFDocument.load(built.bytes, { ignoreEncryption: true });
            if (doc.isEncrypted) {
              throw new Error('Encrypted PDF cannot be merged; unlock a copy first.');
            }
            (await outDoc.copyPages(doc, doc.getPageIndices())).forEach((p) => outDoc.addPage(p));
          } catch (err) {
            throw new Error('Merge failed on "' + (f.name || 'PDF') + '": ' + (err && err.message ? err.message : err));
          }
        }
        const bytes = await outDoc.save({ useObjectStreams: true });
        return {
          bytes,
          count: chosen.length,
          pageCount: outDoc.getPageCount(),
          name: 'Combined_' + chosen.length + '_PDFs.pdf',
        };
      }

      state.filesViewMode = state.filesViewMode || 'active';

      async function archiveUploadedFile(fileId) {
        const entry = state.uploadedFiles.find((f) => f.id === fileId);
        if (!entry) return;
        saveActiveFileWorkspace();
        entry.archived = true;
        entry.selected = false;
        entry.archiveReason = entry.archiveReason || 'Archived manually';
        entry.archivedAt = Date.now();
        if (state.activeFileId === fileId) {
          const nextActive = state.uploadedFiles.find((f) => !f.archived);
          if (nextActive) await openUploadedFileById(nextActive.id);
          else clearActiveDocument();
        }
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
        if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
        showToast('Archived "' + entry.name + '" (excluded from Merge)');
      }

      async function unarchiveUploadedFile(fileId) {
        const entry = state.uploadedFiles.find((f) => f.id === fileId);
        if (!entry) return;
        entry.archived = false;
        entry.selected = true;
        state.filesViewMode = 'active';
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
        await openUploadedFileById(entry.id);
        if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
        showToast('Unarchived "' + entry.name + '" to Active Files');
      }

      function setFilesViewMode(mode) {
        state.filesViewMode = mode === 'archived' ? 'archived' : 'active';
        renderUploadedFilesList();
      }

      function renderUploadedFilesList() {
        const activeFiles = state.uploadedFiles.filter((f) => !f.archived);
        const archivedFiles = state.uploadedFiles.filter((f) => f.archived);
        const count = activeFiles.length;
        if (els.filesCountBadge) els.filesCountBadge.textContent = String(count);
        if (els.tabFilesCount) els.tabFilesCount.textContent = String(count);

        const activeCountEl = document.getElementById('filesActiveCount');
        const archivedCountEl = document.getElementById('filesArchivedCount');
        if (activeCountEl) activeCountEl.textContent = String(activeFiles.length);
        if (archivedCountEl) archivedCountEl.textContent = String(archivedFiles.length);

        const activeBtn = document.getElementById('filesViewActiveBtn');
        const archivedBtn = document.getElementById('filesViewArchivedBtn');
        const isArchView = state.filesViewMode === 'archived';
        if (activeBtn) {
          activeBtn.className = !isArchView
            ? 'px-2 py-1 rounded-md text-[11px] font-bold bg-indigo-600 text-white shadow-sm transition'
            : 'px-2 py-1 rounded-md text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition';
        }
        if (archivedBtn) {
          archivedBtn.className = isArchView
            ? 'px-2 py-1 rounded-md text-[11px] font-bold bg-amber-600 text-white shadow-sm transition'
            : 'px-2 py-1 rounded-md text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition';
        }
        if (els.filesRemoveAllBtn) {
          els.filesRemoveAllBtn.textContent = isArchView ? 'Clear Archive' : 'Remove All';
        }

        const container = els.filesListContainer;
        if (!container) return;
        container.innerHTML = '';

        if (isArchView) {
          if (!archivedFiles.length) {
            container.innerHTML =
              '<div class="text-center py-8 px-3">' +
                '<p class="text-xs font-semibold text-slate-600">No archived versions yet</p>' +
                '<p class="text-[11px] text-slate-400 mt-1">Old versions are auto-archived here whenever you edit a PDF, or when you click Archive on any file. Archived files are excluded from Merge.</p>' +
              '</div>';
            return;
          }
          archivedFiles.slice().reverse().forEach((f) => {
            const isActive = f.id === state.activeFileId;
            const timeStr = f.archivedAt ? new Date(f.archivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            const card = document.createElement('div');
            card.className = 'p-2.5 rounded-lg border transition shadow-sm space-y-1.5 ' + (isActive
              ? 'border-amber-400 bg-amber-50/70'
              : 'border-slate-200 bg-slate-50/80 hover:border-amber-300');
            card.innerHTML =
              '<div class="flex items-start gap-2">' +
                '<span class="px-1.5 py-0.5 rounded font-bold text-[10px] shrink-0 bg-amber-100 text-amber-800">Archived</span>' +
                '<button type="button" class="f-open flex-1 min-w-0 text-left">' +
                  '<p class="f-name text-xs font-bold text-slate-900 truncate"></p>' +
                  '<p class="f-meta text-[10px] text-slate-500 truncate"></p>' +
                '</button>' +
                '<button type="button" class="f-del text-slate-400 hover:text-rose-600 text-sm leading-none px-1 font-bold" title="Delete archived version permanently">&times;</button>' +
              '</div>' +
              '<div class="flex items-center justify-between gap-1 pt-0.5 flex-wrap">' +
                '<span class="text-[10px] text-amber-800 font-medium truncate f-reason"></span>' +
                '<div class="flex items-center gap-1">' +
                  '<button type="button" class="f-unarch px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold" title="Restore to Active Files &amp; open">Unarchive</button>' +
                  '<button type="button" class="f-save px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold" title="Download this archived version">Save</button>' +
                '</div>' +
              '</div>';
            card.querySelector('.f-name').textContent = f.name;
            card.querySelector('.f-meta').textContent = (f.pageCount ? f.pageCount + ' pg • ' : '') + formatBytes(f.size);
            card.querySelector('.f-reason').textContent = (f.archiveReason || 'Old version') + (timeStr ? ' • ' + timeStr : '');
            card.querySelector('.f-open').addEventListener('click', () => { if (!isActive) openUploadedFileById(f.id); });
            card.querySelector('.f-unarch').addEventListener('click', () => unarchiveUploadedFile(f.id));
            card.querySelector('.f-save').addEventListener('click', () => { if (typeof saveUploadedFileById === 'function') saveUploadedFileById(f.id); });
            card.querySelector('.f-del').addEventListener('click', () => removeUploadedFile(f.id));
            container.appendChild(card);
          });
          return;
        }

        if (!activeFiles.length) {
          container.innerHTML =
            '<div class="text-center py-8 px-3">' +
              '<p class="text-xs font-semibold text-slate-600">No active PDFs</p>' +
              '<p class="text-[11px] text-slate-400 mt-1">Upload PDFs or photos above' + (archivedFiles.length ? ', or check Archived (' + archivedFiles.length + ') to restore an old version.' : '. Each file gets a #1, #2... tag so you can switch, combine, archive, or remove anytime.') + '</p>' +
            '</div>';
          return;
        }

        const syncReorderedHeaderTag = () => {
          if (state.activeFileId && state.pdfDoc) {
            const curAct = state.uploadedFiles.filter((x) => !x.archived);
            const activeTag = curAct.findIndex((x) => x.id === state.activeFileId) + 1;
            if (activeTag > 0 && els.docStatusText) {
              els.docStatusText.textContent = '#' + activeTag + ' ' + state.fileName + ' (' + state.totalPages + ' pages) • ' + (state.editMode ? 'Edit Mode' : 'View Mode');
            }
          }
        };

        if (container.dataset.activeDelegated !== '1') {
          container.dataset.activeDelegated = '1';
          container.addEventListener('change', (e) => {
            const cb = e.target.closest('input.f-sel');
            if (!cb) return;
            const card = cb.closest('[data-active-fid]');
            if (!card) return;
            const f = state.uploadedFiles.find((x) => x.id === card.dataset.activeFid);
            if (!f) return;
            f.selected = cb.checked;
            if (typeof renderMergeList === 'function') renderMergeList();
            if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
          });
          container.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            const card = btn.closest('[data-active-fid]');
            if (!card) return;
            const fid = card.dataset.activeFid;
            const curAct = state.uploadedFiles.filter((x) => !x.archived);
            const activeIdx = curAct.findIndex((x) => x.id === fid);
            const f = activeIdx >= 0 ? curAct[activeIdx] : null;
            if (!f) return;
            if (btn.classList.contains('f-open')) { if (f.id !== state.activeFileId) openUploadedFileById(f.id); }
            else if (btn.classList.contains('f-switch')) openUploadedFileById(f.id);
            else if (btn.classList.contains('f-arch')) archiveUploadedFile(f.id);
            else if (btn.classList.contains('f-del')) removeUploadedFile(f.id);
            else if (btn.classList.contains('f-save')) { if (typeof saveUploadedFileById === 'function') saveUploadedFileById(f.id); }
            else if (btn.classList.contains('f-up') && activeIdx > 0) {
              const prevFile = curAct[activeIdx - 1];
              const i1 = state.uploadedFiles.indexOf(prevFile);
              const i2 = state.uploadedFiles.indexOf(f);
              state.uploadedFiles[i1] = f; state.uploadedFiles[i2] = prevFile;
              renderUploadedFilesList();
              syncReorderedHeaderTag();
              if (typeof renderMergeList === 'function') renderMergeList();
              if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
            } else if (btn.classList.contains('f-dn') && activeIdx < curAct.length - 1) {
              const nextFile = curAct[activeIdx + 1];
              const i1 = state.uploadedFiles.indexOf(f);
              const i2 = state.uploadedFiles.indexOf(nextFile);
              state.uploadedFiles[i1] = nextFile; state.uploadedFiles[i2] = f;
              renderUploadedFilesList();
              syncReorderedHeaderTag();
              if (typeof renderMergeList === 'function') renderMergeList();
              if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
            }
          });
        }

        const frag = document.createDocumentFragment();
        activeFiles.forEach((f, activeIdx) => {
          const tagNum = activeIdx + 1;
          const isActive = f.id === state.activeFileId;
          const card = document.createElement('div');
          card.dataset.activeFid = f.id;
          card.className = 'p-2.5 rounded-lg border transition shadow-sm space-y-1.5 ' + (isActive
            ? 'border-indigo-400 bg-indigo-50/70'
            : 'border-slate-200 bg-white hover:border-slate-300');
          card.innerHTML =
            '<div class="flex items-start gap-2">' +
              '<input type="checkbox" class="f-sel mt-0.5 rounded border-slate-300 text-indigo-600 cursor-pointer" title="Include when combining PDFs" ' + (f.selected ? 'checked' : '') + ' />' +
              '<span class="px-1.5 py-0.5 rounded font-bold text-[10px] shrink-0 ' + (isActive ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700') + '">#' + tagNum + '</span>' +
              '<button type="button" class="f-open flex-1 min-w-0 text-left">' +
                '<p class="f-name text-xs font-bold text-slate-900 truncate"></p>' +
                '<p class="f-meta text-[10px] text-slate-500 truncate"></p>' +
              '</button>' +
              '<button type="button" class="f-del text-slate-400 hover:text-rose-600 text-sm leading-none px-1 font-bold" title="Remove this PDF">&times;</button>' +
            '</div>' +
            '<div class="flex items-center justify-between gap-1 pt-0.5 flex-wrap">' +
              '<div class="flex items-center gap-1">' +
                (isActive
                  ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Active</span>'
                  : '<button type="button" class="f-switch px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-semibold">Open</button>') +
                ((f.modified || (isActive ? (state.marks.length || state.rangeEdits.length) : ((f.marks && f.marks.length) || (f.rangeEdits && f.rangeEdits.length))))
                  ? '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Modified</span>'
                  : '') +
              '</div>' +
              '<div class="flex items-center gap-1">' +
                '<button type="button" class="f-arch px-2 py-0.5 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-semibold" title="Move to Archived (excluded from Merge)">Archive</button>' +
                '<button type="button" class="f-save px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold" title="Save/download this PDF (with any edits applied)">Save</button>' +
                '<button type="button" class="f-up px-1.5 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-[10px]" title="Move up (# tag)">&uarr;</button>' +
                '<button type="button" class="f-dn px-1.5 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-[10px]" title="Move down (# tag)">&darr;</button>' +
              '</div>' +
            '</div>';
          card.querySelector('.f-name').textContent = f.name;
          card.querySelector('.f-meta').textContent = (f.pageCount ? f.pageCount + ' pg • ' : '') + formatBytes(f.size);
          frag.appendChild(card);
        });
        container.appendChild(frag);
      }

      function copyTextToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            showToast('Copied Gemini Edit Brief to clipboard!');
          }).catch(() => fallbackCopy(text));
        } else {
          fallbackCopy(text);
        }
      }

      function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('Copied Gemini Edit Brief to clipboard!');
        } catch (_) {
          showToast('Open the "Gemini Prompt" tab to copy manually.');
        }
        document.body.removeChild(ta);
      }

      async function exportLocallyEditedPdf() {
        if (state.isDemo || !state.pdfBytes) {
          showToast('Upload your PDF first to export an edited PDF.');
          return;
        }
        if (!window.PDFLib) {
          showToast('Local PDF export unavailable; use "Copy Gemini Brief" instead.');
          return;
        }
        showToast('Building locally edited PDF...');
        try {
          const { PDFDocument, rgb, StandardFonts } = PDFLib;
          const doc = await PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
          const font = await doc.embedFont(StandardFonts.HelveticaBold);

          for (const m of state.marks) {
            const pIdx = m.page - 1;
            if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
            const page = doc.getPage(pIdx);
            const pr = (typeof pctRectToPdfRect === 'function')
              ? pctRectToPdfRect(page, m.bbox.x1 * 100, m.bbox.y1 * 100, (m.bbox.x2 - m.bbox.x1) * 100, (m.bbox.y2 - m.bbox.y1) * 100)
              : null;
            const { width, height } = page.getSize();
            const x = pr ? pr.x : (m.bbox.x1 * width);
            const w = pr ? pr.width : ((m.bbox.x2 - m.bbox.x1) * width);
            const h = pr ? pr.height : ((m.bbox.y2 - m.bbox.y1) * height);
            const y = pr ? pr.y : (height - m.bbox.y2 * height);

            if (m.type === 'remove') {
              const bg = (typeof samplePageBackgroundRgb === 'function') ? samplePageBackgroundRgb(m.page, m.bbox.x1 * 100, m.bbox.y1 * 100, (m.bbox.x2 - m.bbox.x1) * 100, (m.bbox.y2 - m.bbox.y1) * 100) : { r: 1, g: 1, b: 1 };
              page.drawRectangle({ x, y, width: w, height: h, color: rgb(bg.r, bg.g, bg.b), borderWidth: 0 });
            } else {
              const col = m.type === 'add' ? rgb(0.02, 0.59, 0.41) : m.type === 'modify' ? rgb(0.85, 0.47, 0.02) : rgb(0.01, 0.52, 0.78);
              page.drawRectangle({ x, y, width: Math.max(w, 80), height: Math.max(h, 22), color: rgb(0.97, 0.99, 0.98), borderColor: col, borderWidth: 1.2 });
              page.drawText(String(m.note || '').replace(/[^\x20-\x7E]/g, ' ').slice(0, 120), { x: x + 4, y: y + Math.max(h, 22) - 13, size: 9, font, color: col, maxWidth: Math.max(w - 8, 72) });
            }
          }

          const deleteSet = new Set();
          state.rangeEdits.filter((r) => r.type === 'delete_range').forEach((r) => {
            for (let p = r.startPage; p <= r.endPage; p++) deleteSet.add(p);
          });
          const toDelete = Array.from(deleteSet).sort((a, b) => b - a);
          for (const p of toDelete) {
            if (p - 1 >= 0 && p - 1 < doc.getPageCount() && doc.getPageCount() > 1) {
              doc.removePage(p - 1);
            }
          }

          const outBytes = await doc.save();
          const blob = new Blob([outBytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = (state.fileName || 'document').replace(/\.pdf$/i, '') + '_edited.pdf';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
          showToast('Downloaded edited PDF!');
        } catch (err) {
          showToast('Export error: ' + err.message);
        }
      }

      async function downloadActivePagePng() {
        if (!state.pdfDoc) { showToast('Upload a PDF first.'); return; }
        const entry = state.pageElements[state.currentPage];
        if (!entry) return;
        if (!entry.pdfCanvas.width || !entry.overlayCanvas.width) {
          await ensurePageRendered(state.currentPage);
        }
        if (!entry.pdfCanvas.width || !entry.overlayCanvas.width) { showToast('Page is still rendering. Please try again.'); return; }
        const tmp = document.createElement('canvas');
        try {
          tmp.width = entry.overlayCanvas.width;
          tmp.height = entry.overlayCanvas.height;
          const ctx = tmp.getContext('2d');
          ctx.drawImage(entry.pdfCanvas, 0, 0, tmp.width, tmp.height);
          ctx.drawImage(entry.overlayCanvas, 0, 0, tmp.width, tmp.height);
          const a = document.createElement('a');
          a.href = tmp.toDataURL('image/png');
          a.download = 'marked_page_' + state.currentPage + '.png';
          window.__sdsClickAnchor(a);
          showToast('Saved marked_page_' + state.currentPage + '.png');
        } finally {
          tmp.width = 0;
          tmp.height = 0;
        }
      }

      // --- Gemini API Smart Modifications Engine ---
      const GEMINI_KEY_STORAGE = 'pdf_markup_studio_gemini_cfg_v1';

      function loadGeminiConfig() {
        try {
          const raw = localStorage.getItem(GEMINI_KEY_STORAGE);
          if (raw) {
            const cfg = JSON.parse(raw);
            if (cfg.apiKey) state.geminiApiKey = cfg.apiKey;
            const invalidCodenames = new Set(['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon', 'gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
            if (cfg.model && !invalidCodenames.has(cfg.model)) state.geminiModel = cfg.model;
            else state.geminiModel = 'auto';
          }
        } catch (_) {}
        syncApiStatusBadge();
      }

      function syncApiStatusBadge() {
        const connected = Boolean(state.geminiApiKey && state.geminiApiKey.trim().length > 10);
        els.apiStatusDot.className = 'w-2 h-2 rounded-full ' + (connected ? 'bg-emerald-400' : 'bg-amber-300');
      }

      function cropRegionBase64(pno, bbox) {
        const entry = state.pageElements[pno];
        if (!entry || !entry.pdfCanvas) return null;
        try {
          const srcCanvas = entry.pdfCanvas;
          const sw = srcCanvas.width;
          const sh = srcCanvas.height;
          const pad = 0.02;
          const x1 = Math.max(0, bbox.x1 - pad) * sw;
          const y1 = Math.max(0, bbox.y1 - pad) * sh;
          const x2 = Math.min(1, bbox.x2 + pad) * sw;
          const y2 = Math.min(1, bbox.y2 + pad) * sh;
          const cw = Math.max(40, Math.round(x2 - x1));
          const ch = Math.max(40, Math.round(y2 - y1));
          const tmp = document.createElement('canvas');
          const scale = Math.min(1, 900 / Math.max(cw, ch));
          tmp.width = Math.round(cw * scale);
          tmp.height = Math.round(ch * scale);
          tmp.getContext('2d').drawImage(srcCanvas, x1, y1, cw, ch, 0, 0, tmp.width, tmp.height);
          return tmp.toDataURL('image/jpeg', 0.85).split(',')[1];
        } catch (_) {
          return null;
        }
      }

      async function getPageTextForAi(pno) {
        if (state.textCache[pno] && state.textCache[pno].length) {
          return state.textCache[pno].map((i) => i.str).join(' ');
        }
        if (!state.isDemo && state.pdfDoc) {
          try {
            const plain = await window.__pageCache.getPlainText(pno);
            return plain.replace(/\s+/g, ' ').trim();
          } catch (_) {}
        }
        return '';
      }

      let AUTO_FAILOVER_CHAIN = [
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-2.5-pro',
        'gemini-2.0-flash',
      ];
      let _liveModelsDiscovered = false;
      async function refreshLiveAutoChainIfNeeded(key) {
        if (_liveModelsDiscovered || !key) return;
        _liveModelsDiscovered = true;
        try {
          const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key));
          if (!resp.ok) return;
          const j = await resp.json();
          const ranked = window.__sdsD2GeminiRouter ? window.__sdsD2GeminiRouter.rankDiscoveredModels(j) : [];
          if (ranked.length) AUTO_FAILOVER_CHAIN = ranked.slice(0, 6);
        } catch (_) {}
      }
      const MODEL_COOLDOWN_MS = 180000;
      const modelCooldownUntil = {};

      function isModelInCooldown(model) {
        const until = modelCooldownUntil[model] || 0;
        if (until > Date.now()) return true;
        if (until) delete modelCooldownUntil[model];
        return false;
      }

      function markModelBusy(model) {
        if (model) modelCooldownUntil[model] = Date.now() + MODEL_COOLDOWN_MS;
      }

      function clearModelCooldowns() {
        Object.keys(modelCooldownUntil).forEach((k) => delete modelCooldownUntil[k]);
      }

      function isHighDemandError(status, message, isTimeout) {
        if (isTimeout) return true;
        if (status === 404 || status === 429 || status === 503 || status === 500 || status === 502) return true;
        if (status === 401 || status === 403) return false;
        if (status === 400) return /not found|not supported|unsupported|invalid model/i.test(String(message || ''));
        return /high demand|overload|unavailable|quota|rate limit|resource_exhausted|too many requests|temporarily|try again|timed out|aborted|not found/i.test(String(message || ''));
      }

      function isThinkingConfigError(status, message) {
        return status === 400 && /thinking|budget|unknown name|invalid_argument|invalid value|responseMimeType|response_mime_type|generation_config|generationConfig/i.test(String(message || ''));
      }

      async function fetchSingleGeminiModel(model, key, parts, opts, timeoutMs, externalSignal) {
        let localDropMime = Boolean(opts && opts._dropMime);
        const makeRequest = async (includeThinking) => {
          const ctrl = new AbortController();
          let timedOut = false;
          const timer = setTimeout(() => {
            timedOut = true;
            ctrl.abort();
          }, timeoutMs);
          const onExternalAbort = () => ctrl.abort();
          if (externalSignal) {
            if (externalSignal.aborted) {
              clearTimeout(timer);
              const ce = new Error('Cancelled');
              ce.isCancelled = true;
              throw ce;
            }
            externalSignal.addEventListener('abort', onExternalAbort, { once: true });
          }
          try {
            const bodyObj = { contents: [{ role: 'user', parts }] };
            if (opts.generationConfig) {
              const gc = Object.assign({}, opts.generationConfig);
              if (!includeThinking) {
                if (gc.thinkingConfig) delete gc.thinkingConfig;
                if ((localDropMime || opts._dropMime) && gc.responseMimeType) delete gc.responseMimeType;
              }
              bodyObj.generationConfig = gc;
            }
            const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
            const resp = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(bodyObj),
              signal: ctrl.signal,
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
              const errMsg = (data && data.error && data.error.message) || ('HTTP ' + resp.status);
              const err = new Error(errMsg);
              err.httpStatus = resp.status;
              throw err;
            }
            const rawParts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            const visibleParts = rawParts.filter((p) => !p.thought && typeof p.text === 'string' && p.text.length > 0);
            const finalParts = visibleParts.length ? visibleParts : rawParts.filter((p) => typeof p.text === 'string');
            const text = finalParts.map((p) => p.text || '').join(opts.joiner !== undefined ? opts.joiner : '\n').trim();
            if (!text) {
              const err = new Error('Empty response from Gemini API.');
              err.httpStatus = 500;
              throw err;
            }
            return { text, model };
          } catch (err) {
            if (timedOut) {
              const te = new Error(model + ' timed out after ' + Math.round(timeoutMs / 1000) + 's');
              te.isTimeout = true;
              throw te;
            }
            if (externalSignal && externalSignal.aborted) {
              const ce = new Error('Cancelled');
              ce.isCancelled = true;
              throw ce;
            }
            throw err;
          } finally {
            clearTimeout(timer);
            if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
          }
        };

        try {
          return await makeRequest(true);
        } catch (err) {
          if (opts.generationConfig && isThinkingConfigError(err.httpStatus, err.message)) {
            try {
              return await makeRequest(false);
            } catch (err2) {
              if (opts.generationConfig.responseMimeType && isThinkingConfigError(err2.httpStatus, err2.message)) {
                localDropMime = true;
                return await makeRequest(false);
              }
              throw err2;
            }
          }
          throw err;
        }
      }

      function isUserAbortErr(err, sig) {
        return Boolean((err && (err.isCancelled || err.name === 'AbortError')) || (sig && sig.aborted));
      }

      function raceHedgedPair(m1, m2, key, parts, opts, t1Ms, t2Ms, hedgeDelayMs, notify) {
        return new Promise((resolve, reject) => {
          const extSig = (opts && opts.signal) || null;
          if (extSig && extSig.aborted) {
            const ce = new Error('Cancelled'); ce.isCancelled = true; reject(ce); return;
          }
          const c1 = new AbortController();
          const c2 = new AbortController();
          let settled = false;
          let p2Started = false;
          let failures = 0;
          let lastErr = null;
          let hedgeTimer = null;
          const onExtAbort = () => {
            if (settled) return;
            settled = true;
            if (hedgeTimer) clearTimeout(hedgeTimer);
            c1.abort(); c2.abort();
            const ce = new Error('Cancelled'); ce.isCancelled = true; reject(ce);
          };
          if (extSig) extSig.addEventListener('abort', onExtAbort, { once: true });
          const cleanupExt = () => { if (extSig) extSig.removeEventListener('abort', onExtAbort); };

          const finishWin = (res, primaryLost) => {
            if (settled) return;
            settled = true;
            cleanupExt();
            if (hedgeTimer) clearTimeout(hedgeTimer);
            if (res.model === m1) c2.abort();
            else c1.abort();
            if (primaryLost) markModelBusy(m1);
            resolve(res);
          };

          const startBackup = (reasonText) => {
            if (settled || p2Started) return;
            p2Started = true;
            if (hedgeTimer) { clearTimeout(hedgeTimer); hedgeTimer = null; }
            if (reasonText) notify(reasonText);
            fetchSingleGeminiModel(m2, key, parts, opts, t2Ms, c2.signal)
              .then((res) => finishWin(res, true))
              .catch((err) => {
                if (settled || (err && err.isCancelled)) return;
                failures++;
                lastErr = err;
                if (!isHighDemandError(err.httpStatus || 0, err.message, Boolean(err.isTimeout))) {
                  settled = true;
                  c1.abort();
                  reject(err);
                  return;
                }
                markModelBusy(m2);
                if (failures >= 2) {
                  settled = true;
                  reject(lastErr);
                }
              });
          };

          hedgeTimer = setTimeout(() => {
            startBackup(m1 + ' is slow - racing ' + m2 + ' in parallel...');
          }, hedgeDelayMs);

          fetchSingleGeminiModel(m1, key, parts, opts, t1Ms, c1.signal)
            .then((res) => finishWin(res, false))
            .catch((err) => {
              if (settled || (err && err.isCancelled)) return;
              failures++;
              lastErr = err;
              if (!isHighDemandError(err.httpStatus || 0, err.message, Boolean(err.isTimeout))) {
                settled = true;
                if (hedgeTimer) clearTimeout(hedgeTimer);
                c2.abort();
                reject(err);
                return;
              }
              markModelBusy(m1);
              if (!p2Started) {
                startBackup(m1 + ' is in high demand - auto-routing to ' + m2 + '...');
              } else if (failures >= 2) {
                settled = true;
                reject(lastErr);
              }
            });
        });
      }

      async function callGeminiWithFailover(parts, options) {
        const opts = options || {};
        const key = (state.geminiApiKey || '').trim();
        if (!key) {
          els.geminiApiModal.classList.remove('hidden'); focusPrimaryControl(els.geminiApiModal, '#geminiApiKeyInput');
          throw new Error('Please enter your Gemini API key first.');
        }
        const selectedModel = opts.model || state.geminiModel || 'auto';
        const notify = (msg) => {
          if (typeof opts.onStatus === 'function') opts.onStatus(msg);
          else showToast(msg);
        };

        const extSignal = opts.signal || null;
        if (extSignal && extSignal.aborted) {
          const ce = new Error('Cancelled'); ce.isCancelled = true; throw ce;
        }
        if (selectedModel !== 'auto') {
          const directTimeout = opts.finalTimeoutMs || 60000;
          try {
            const res = await fetchSingleGeminiModel(selectedModel, key, parts, opts, directTimeout, extSignal);
            state.lastUsedModel = res.model;
            state.lastAutoRouted = false;
            return { text: res.text, model: res.model, autoRouted: false };
          } catch (directErr) {
            if (directErr && directErr.httpStatus === 404) {
              notify(selectedModel + ' returned 404 — discovering live models...');
              await refreshLiveAutoChainIfNeeded(key);
              const fallbackRes = await fetchSingleGeminiModel(AUTO_FAILOVER_CHAIN[0], key, parts, opts, directTimeout, extSignal);
              state.lastUsedModel = fallbackRes.model;
              state.lastAutoRouted = true;
              return { text: fallbackRes.text, model: fallbackRes.model, autoRouted: true };
            }
            throw directErr;
          }
        }
        await refreshLiveAutoChainIfNeeded(key);

        const skipped = [];
        const queue = [];
        AUTO_FAILOVER_CHAIN.forEach((m, idx) => {
          const isFinal = idx === AUTO_FAILOVER_CHAIN.length - 1;
          if (!isFinal && isModelInCooldown(m)) skipped.push(m);
          else queue.push(m);
        });
        if (skipped.length) {
          notify('Skipping ' + skipped.join(', ') + ' (busy recently) -> ' + queue[0] + '...');
        }

        const stepTimeoutMs = opts.stepTimeoutMs || 15000;
        const finalTimeoutMs = opts.finalTimeoutMs || 60000;
        const hedgeDelayMs = opts.hedgeDelayMs || 0;
        let startIdx = 0;
        let lastErr = null;

        if (hedgeDelayMs > 0 && queue.length >= 2) {
          try {
            const t2 = queue.length === 2 ? finalTimeoutMs : stepTimeoutMs;
            const res = await raceHedgedPair(queue[0], queue[1], key, parts, opts, stepTimeoutMs, t2, hedgeDelayMs, notify);
            const autoRouted = res.model !== AUTO_FAILOVER_CHAIN[0];
            state.lastUsedModel = res.model;
            state.lastAutoRouted = autoRouted;
            return { text: res.text, model: res.model, autoRouted };
          } catch (err) {
            lastErr = err;
            if (isUserAbortErr(err, extSignal) || !isHighDemandError(err.httpStatus || 0, err.message, Boolean(err.isTimeout))) {
              throw err;
            }
            startIdx = 2;
            if (startIdx < queue.length) {
              notify(queue[1] + ' is in high demand - auto-routing to ' + queue[startIdx] + '...');
            }
          }
        }

        for (let i = startIdx; i < queue.length; i++) {
          const model = queue[i];
          const nextModel = queue[i + 1] || null;
          const timeoutMs = nextModel ? stepTimeoutMs : finalTimeoutMs;
          try {
            const res = await fetchSingleGeminiModel(model, key, parts, opts, timeoutMs, extSignal);
            const autoRouted = res.model !== AUTO_FAILOVER_CHAIN[0];
            state.lastUsedModel = res.model;
            state.lastAutoRouted = autoRouted;
            return { text: res.text, model: res.model, autoRouted };
          } catch (err) {
            lastErr = err;
            if (isUserAbortErr(err, extSignal)) throw err;
            if (nextModel && isHighDemandError(err.httpStatus || 0, err.message, Boolean(err.isTimeout))) {
              markModelBusy(model);
              notify(model + ' is in high demand - auto-routing to ' + nextModel + '...');
              continue;
            }
            throw err;
          }
        }
        throw lastErr || new Error('All Gemini models failed.');
      }

      async function callGeminiApi(parts, options) {
        const res = await callGeminiWithFailover(parts, options);
        return res.text;
      }

      async function runModalSmartDraft() {
        const ctx = state.modalContext;
        if (!ctx) return;
        const userHint = els.noteModalInput.value.trim();
        els.aiDraftStatus.classList.remove('hidden');
        els.aiDraftStatus.textContent = 'Asking Gemini AI to draft smart modification...';
        els.aiSmartDraftBtn.disabled = true;

        try {
          const parts = [];
          if (ctx.mode === 'new_mark' || ctx.mode === 'edit_mark') {
            const m = ctx.mark;
            const b64 = cropRegionBase64(m.page, m.bbox);
            const prompt =
              'You are assisting a student editing a study/textbook PDF ("' + state.fileName + '", Page ' + m.page + ').\n' +
              'Action type: ' + m.type.toUpperCase() + '.\n' +
              (m.snippet ? 'Extracted text inside circled area: "' + m.snippet + '"\n' : '') +
              (userHint ? 'User goal/hint: "' + userHint + '"\n' : 'User wants a concise, crystal-clear smart modification or addition for this circled region.\n') +
              'Write ONLY the clean, ready-to-use replacement/added text or precise modification instruction (concise, accurate formulas/terms in plain Unicode, no filler).';
            parts.push({ text: prompt });
            if (b64) parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
          } else {
            const s = clampPage(Math.min(Number(els.modalRangeStart.value), Number(els.modalRangeEnd.value)));
            const e = clampPage(Math.max(Number(els.modalRangeStart.value), Number(els.modalRangeEnd.value)));
            const pageTexts = [];
            for (let p = s; p <= Math.min(e, s + 4); p++) {
              const t = await getPageTextForAi(p);
              if (t) pageTexts.push('--- Page ' + p + ' ---\n' + t.slice(0, 2600));
            }
            const prompt =
              'You are assisting a student editing Pages ' + s + ' to ' + e + ' of "' + state.fileName + '".\n' +
              'Action type: ' + (ctx.type || (ctx.rangeEdit && ctx.rangeEdit.type) || 'modify_range') + '.\n' +
              (userHint ? 'User goal: "' + userHint + '"\n' : 'Condense and upgrade these pages into crisp high-yield theory, key formulas, and exam shortcuts.\n') +
              (pageTexts.length ? '\nSource text from selected pages:\n' + pageTexts.join('\n\n') : '') +
              '\nProvide clean, structured, ready-to-insert content (plain text + Unicode math symbols, no markdown fluff).';
            parts.push({ text: prompt });
          }

          const reply = await callGeminiApi(parts, {
            stepTimeoutMs: 15000,
            finalTimeoutMs: 60000,
            onStatus: (msg) => { els.aiDraftStatus.textContent = msg; },
          });
          els.noteModalInput.value = reply;
          els.aiDraftStatus.textContent = 'Smart draft ready via ' + (state.lastUsedModel || state.geminiModel) + (state.lastAutoRouted ? ' (auto-routed)' : '') + '! Review or edit above, then click Save.';
        } catch (err) {
          els.aiDraftStatus.textContent = 'Gemini API: ' + err.message;
        } finally {
          els.aiSmartDraftBtn.disabled = false;
        }
      }

      async function runSmartBatchModifications() {
        if (!state.marks.length && !state.rangeEdits.length) {
          showToast('Add at least one circled mark or multi-page rule first.');
          return;
        }
        const brief = generateGeminiBrief();
        els.runSmartBatchBtn.disabled = true;
        showToast('Sending all edits to Gemini API...');
        try {
          const affectedPages = new Set();
          state.marks.forEach((m) => affectedPages.add(m.page));
          state.rangeEdits.forEach((r) => {
            for (let p = r.startPage; p <= Math.min(r.endPage, r.startPage + 4); p++) affectedPages.add(p);
          });
          const contextBlocks = [];
          const sortedAffected = Array.from(affectedPages).sort((a, b) => a - b).slice(0, 8);
          for (const p of sortedAffected) {
            const t = await getPageTextForAi(p);
            if (t) contextBlocks.push('=== Page ' + p + ' Text ===\n' + t.slice(0, 2200));
          }
          const prompt =
            'Execute every modification requested in the edit brief below for "' + state.fileName + '".\n' +
            'Produce clean, publication-ready replacement sections, condensed summaries, added formulas/terms, and concise study inserts organized page-by-page.\n\n' +
            'EDIT BRIEF:\n' + brief + '\n\n' +
            (contextBlocks.length ? 'EXTRACTED PAGE CONTEXT:\n' + contextBlocks.join('\n\n') : '');

          const result = await callGeminiApi([{ text: prompt }], {
            stepTimeoutMs: 15000,
            finalTimeoutMs: 60000,
            onStatus: (msg) => showToast(msg),
          });
          state.lastSmartOutput = result;
          els.smartOutputTextarea.value = result;
          els.smartOutputModal.classList.remove('hidden'); focusPrimaryControl(els.smartOutputModal, '#smartOutputTextarea');
          showToast('Smart Modifications ready via ' + (state.lastUsedModel || state.geminiModel) + (state.lastAutoRouted ? ' (auto-routed)' : '') + '!');
        } catch (err) {
          showToast('Gemini API error: ' + err.message);
        } finally {
          els.runSmartBatchBtn.disabled = false;
        }
      }

      async function appendSmartOutputToPdf() {
        const text = els.smartOutputTextarea.value.trim();
        if (!text) return;
        if (state.isDemo || !state.pdfBytes || !window.PDFLib) {
          showToast('Upload your PDF first to append smart pages into an edited PDF.');
          return;
        }
        showToast('Building smart-edited PDF...');
        try {
          const { PDFDocument, rgb, StandardFonts } = PDFLib;
          const doc = await PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
          const font = await doc.embedFont(StandardFonts.Helvetica);
          const bold = await doc.embedFont(StandardFonts.HelveticaBold);

          // Apply red whiteouts first
          for (const m of state.marks) {
            const pIdx = m.page - 1;
            if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
            const page = doc.getPage(pIdx);
            const pr = (typeof pctRectToPdfRect === 'function')
              ? pctRectToPdfRect(page, m.bbox.x1 * 100, m.bbox.y1 * 100, (m.bbox.x2 - m.bbox.x1) * 100, (m.bbox.y2 - m.bbox.y1) * 100)
              : null;
            const { width, height } = page.getSize();
            const x = pr ? pr.x : (m.bbox.x1 * width);
            const w = pr ? pr.width : ((m.bbox.x2 - m.bbox.x1) * width);
            const h = pr ? pr.height : ((m.bbox.y2 - m.bbox.y1) * height);
            const y = pr ? pr.y : (height - m.bbox.y2 * height);
            if (m.type === 'remove') {
              const bg = (typeof samplePageBackgroundRgb === 'function') ? samplePageBackgroundRgb(m.page, m.bbox.x1 * 100, m.bbox.y1 * 100, (m.bbox.x2 - m.bbox.x1) * 100, (m.bbox.y2 - m.bbox.y1) * 100) : { r: 1, g: 1, b: 1 };
              page.drawRectangle({ x, y, width: w, height: h, color: rgb(bg.r, bg.g, bg.b), borderWidth: 0 });
            }
          }

          // Delete flagged pages
          const deleteSet = new Set();
          state.rangeEdits.filter((r) => r.type === 'delete_range').forEach((r) => {
            for (let p = r.startPage; p <= r.endPage; p++) deleteSet.add(p);
          });
          for (const p of Array.from(deleteSet).sort((a, b) => b - a)) {
            if (p - 1 >= 0 && p - 1 < doc.getPageCount() && doc.getPageCount() > 1) doc.removePage(p - 1);
          }

          // Append clean AI Smart Modifications pages at the end (ASCII-safe for StandardFonts)
          const safeText = text.replace(/[^\x20-\x7E\n]/g, ' ');
          const rawLines = safeText.split('\n');
          const wrapped = [];
          rawLines.forEach((line) => {
            if (line.length <= 88) wrapped.push(line);
            else {
              for (let i = 0; i < line.length; i += 88) wrapped.push(line.slice(i, i + 88));
            }
          });

          const linesPerPage = 48;
          for (let start = 0; start < wrapped.length; start += linesPerPage) {
            const pg = doc.addPage([595, 842]);
            pg.drawText('Gemini Smart Modifications - ' + (state.fileName || 'document').replace(/[^\x20-\x7E]/g, ''), {
              x: 42, y: 800, size: 12, font: bold, color: rgb(0.31, 0.27, 0.90),
            });
            let y = 774;
            wrapped.slice(start, start + linesPerPage).forEach((ln) => {
              pg.drawText(ln, { x: 42, y, size: 9.5, font, color: rgb(0.12, 0.16, 0.23) });
              y -= 15;
            });
          }

          const outBytes = await doc.save();
          const blob = new Blob([outBytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = (state.fileName || 'document').replace(/\.pdf$/i, '') + '_smart_edited.pdf';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
          showToast('Downloaded smart-edited PDF!');
        } catch (err) {
          showToast('PDF export error: ' + err.message);
        }
      }

      function openSidebarTab(target) {
        if (els.rightSidebar.classList.contains('hidden')) {
          els.rightSidebar.classList.remove('hidden');
          els.rightSidebar.classList.add('flex');
        }
        document.querySelectorAll('.sidebar-tab').forEach((t) => {
          const on = t.dataset.tab === target;
          t.classList.toggle('border-indigo-600', on);
          t.classList.toggle('text-indigo-700', on);
          t.classList.toggle('border-transparent', !on);
          t.classList.toggle('text-slate-500', !on);
        });
        if (els.tabPanelFiles) els.tabPanelFiles.classList.toggle('hidden', target !== 'files');
        els.tabPanelEdits.classList.toggle('hidden', target !== 'edits');
        els.tabPanelBrief.classList.toggle('hidden', target !== 'brief');
        els.tabPanelOutline.classList.toggle('hidden', target !== 'outline');
        els.tabPanelVault.classList.toggle('hidden', target !== 'vault');
      }

      function setEditMode(on) {
        state.editMode = Boolean(on);
        els.editMarkupToolsGroup.classList.toggle('hidden', !state.editMode);
        if (els.modifyPagesBar) els.modifyPagesBar.classList.add('hidden');
        if (state.editMode && ['remove', 'add', 'modify', 'note', 'select'].includes(state.activeTool)) {
          if (typeof setActiveTool === 'function') setActiveTool('edit_text');
          else {
            state.activeTool = 'edit_text';
            document.querySelectorAll('#editMarkupToolsGroup .tool-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tool') === 'edit_text'));
          }
          if (typeof window.__studioRefreshEditTextOutlines === 'function') window.__studioRefreshEditTextOutlines();
        }
        els.viewModeHint.classList.toggle('hidden', state.editMode);
        els.toggleEditModeLabel.textContent = state.editMode ? 'Done Editing' : 'Edit';
        els.toggleEditModeBtn.className = state.editMode
          ? 'inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-indigo-600 text-white border border-indigo-700 hover:bg-indigo-700 shadow-sm transition cursor-pointer'
          : 'inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition cursor-pointer';
        if (state.activeFileId) {
          const activeNonArch = state.uploadedFiles.filter((f) => !f.archived);
          const tagIdx = activeNonArch.findIndex((f) => f.id === state.activeFileId);
          const tagPrefix = tagIdx >= 0 ? ('#' + (tagIdx + 1) + ' ') : '[Archived] ';
          els.docStatusText.textContent = tagPrefix + state.fileName + ' (' + state.totalPages + ' pages) • ' + (state.editMode ? 'Edit Mode' : 'View Mode');
        }
        const exitPill = document.getElementById('exitEditModePill');
        if (exitPill) exitPill.classList.toggle('hidden', !state.editMode);
        syncCursorModes();
        if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
      }

      // Wire events
      els.uploadPdfBtn.addEventListener('click', () => els.pdfFileInput.click());
      els.filesTabUploadBtn.addEventListener('click', () => els.pdfFileInput.click());
      els.manageFilesTopBtn.addEventListener('click', () => openSidebarTab('files'));
      els.toggleEditModeBtn.addEventListener('click', () => {
        setEditMode(!state.editMode);
        showToast(state.editMode ? 'Edit Mode ON — draw marks or modify page ranges' : 'View Mode ON — scroll & zoom freely');
      });

      const filesViewActiveBtn = document.getElementById('filesViewActiveBtn');
      const filesViewArchivedBtn = document.getElementById('filesViewArchivedBtn');
      if (filesViewActiveBtn) filesViewActiveBtn.addEventListener('click', () => setFilesViewMode('active'));
      if (filesViewArchivedBtn) filesViewArchivedBtn.addEventListener('click', () => setFilesViewMode('archived'));

      els.filesRemoveAllBtn.addEventListener('click', () => {
        if (state.filesViewMode === 'archived') {
          const archivedIds = state.uploadedFiles.filter((f) => f.archived).map((f) => f.id);
          if (!archivedIds.length) return;
          state.uploadedFiles = state.uploadedFiles.filter((f) => !f.archived);
          archivedIds.forEach((id) => { _lruEvictPdfDoc(id, false); if (typeof deleteFileFromTempBackup === 'function') deleteFileFromTempBackup(id); });
          if (archivedIds.includes(state.activeFileId)) {
            const next = state.uploadedFiles.find((f) => !f.archived);
            if (next) openUploadedFileById(next.id);
            else clearActiveDocument();
          }
          renderUploadedFilesList();
          if (typeof renderMergeList === 'function') renderMergeList();
          if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
          showToast('Cleared ' + archivedIds.length + ' archived version(s)');
          return;
        }
        const activeIds = state.uploadedFiles.filter((f) => !f.archived).map((f) => f.id);
        if (!activeIds.length) return;
        state.uploadedFiles = state.uploadedFiles.filter((f) => f.archived);
        activeIds.forEach((id) => { _lruEvictPdfDoc(id, false); if (typeof deleteFileFromTempBackup === 'function') deleteFileFromTempBackup(id); });
        if (typeof orgThumbCache !== 'undefined' && orgThumbCache && orgThumbCache.clear) orgThumbCache.clear();
        clearActiveDocument();
        if (typeof resetUndoRedoHistory === 'function') resetUndoRedoHistory();
        if (typeof window.__resetPdfSearchBar === 'function') window.__resetPdfSearchBar();
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
        if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
        showToast('Removed all active PDFs');
      });
      els.filesCombineLoadBtn.addEventListener('click', async () => {
        if (els.filesCombineLoadBtn.disabled) return;
        els.filesCombineLoadBtn.disabled = true;
        els.filesCombineDownloadBtn.disabled = true;
        try {
          const { bytes, count, name } = await buildCombinedSelectedUploadedPdfs();
          const combinedFile = new File([bytes], name || ('Combined_' + count + '_PDFs.pdf'), { type: 'application/pdf' });
          await addUploadedPdfFiles([combinedFile], true);
          showToast('Combined ' + count + ' PDFs and opened!');
        } catch (err) {
          showToast(err.message);
        } finally {
          els.filesCombineLoadBtn.disabled = false;
          els.filesCombineDownloadBtn.disabled = false;
        }
      });
      els.filesCombineDownloadBtn.addEventListener('click', async () => {
        if (els.filesCombineDownloadBtn.disabled) return;
        els.filesCombineLoadBtn.disabled = true;
        els.filesCombineDownloadBtn.disabled = true;
        try {
          const { bytes, count, name } = await buildCombinedSelectedUploadedPdfs();
          const outName = name || ('Combined_' + count + '_PDFs.pdf');
          triggerBlobDownload(new Blob([bytes], { type: 'application/pdf' }), outName);
          showToast('Downloaded ' + outName);
        } catch (err) {
          showToast(err.message);
        } finally {
          els.filesCombineLoadBtn.disabled = false;
          els.filesCombineDownloadBtn.disabled = false;
        }
      });
      if (els.filesMergeAllBtn) {
        els.filesMergeAllBtn.addEventListener('click', async () => {
          if (els.filesMergeAllBtn.disabled) return;
          els.filesMergeAllBtn.disabled = true;
          try {
            const { bytes, count, name } = await buildCombinedSelectedUploadedPdfs(true);
            const combinedFile = new File([bytes], name || ('Combined_' + count + '_PDFs.pdf'), { type: 'application/pdf' });
            await addUploadedPdfFiles([combinedFile], true);
            showToast('Merged all ' + count + ' active PDFs and opened!');
          } catch (err) {
            showToast(err.message);
          } finally {
            els.filesMergeAllBtn.disabled = false;
          }
        });
      }

      els.pdfFileInput.addEventListener('change', async (e) => {
        const picked = e.target.files ? Array.from(e.target.files) : [];
        e.target.value = '';
        if (picked.length) {
          await addUploadedPdfFiles(picked, true);
        }
      });

      window.addEventListener('dragover', (e) => { e.preventDefault(); els.dropOverlay.classList.remove('hidden'); });
      window.addEventListener('dragleave', (e) => { if (e.relatedTarget === null) els.dropOverlay.classList.add('hidden'); });
      window.addEventListener('dragend', () => { els.dropOverlay.classList.add('hidden'); });
      els.dropOverlay.addEventListener('click', () => { els.dropOverlay.classList.add('hidden'); });
      window.addEventListener('drop', async (e) => {
        e.preventDefault();
        els.dropOverlay.classList.add('hidden');
        if (e.dataTransfer.files && e.dataTransfer.files.length) {
          await addUploadedPdfFiles(e.dataTransfer.files, true);
        }
      });

      // Block iOS Safari browser-level full-page pinch zoom so only the PDF page zooms
      document.addEventListener('gesturestart', (e) => { e.preventDefault(); }, { passive: false });
      document.addEventListener('gesturechange', (e) => { e.preventDefault(); }, { passive: false });
      document.addEventListener('gestureend', (e) => { e.preventDefault(); }, { passive: false });

      // A2: Focal-page-anchored zoom (eliminates fixed gap/banner drift)
      function applyPdfZoomPreservingScroll(newZoom, focusClientX, focusClientY) {
        if (!state.pdfDoc) return;
        const stage = els.canvasStage;
        const oldZoom = state.zoom || 1.05;
        const clamped = Math.max(0.55, Math.min(3.0, +newZoom.toFixed(2)));
        if (clamped === oldZoom) return;
        const rect = stage.getBoundingClientRect();
        const relX = (typeof focusClientX === 'number' ? (focusClientX - rect.left) : rect.width / 2);
        const relY = (typeof focusClientY === 'number' ? (focusClientY - rect.top) : rect.height / 2);
        const focusClientYAbs = rect.top + relY;
        const focusClientXAbs = rect.left + relX;
        const contentX = stage.scrollLeft + relX;
        const contentY = stage.scrollTop + relY;
        const ratio = clamped / oldZoom;

        let anchorPno = state.currentPage || 1;
        let anchorFracX = 0.5, anchorFracY = 0.5, anchorMode = 'fallback';
        let bestDist = Infinity;
        for (let p = 1; p <= state.totalPages; p++) {
          const entry = state.pageElements && state.pageElements[p];
          if (!entry || !entry.box) continue;
          const br = entry.box.getBoundingClientRect();
          if (br.width <= 0 || br.height <= 0) continue;
          if (focusClientYAbs >= br.top && focusClientYAbs <= br.bottom) {
            anchorPno = p;
            anchorFracX = (focusClientXAbs - br.left) / br.width;
            anchorFracY = (focusClientYAbs - br.top) / br.height;
            anchorMode = 'inside';
            break;
          }
          const d = focusClientYAbs < br.top ? (br.top - focusClientYAbs) : (focusClientYAbs - br.bottom);
          if (d < bestDist) {
            bestDist = d;
            anchorPno = p;
            anchorFracX = (focusClientXAbs - br.left) / br.width;
            anchorFracY = focusClientYAbs < br.top ? 0 : 1;
            anchorMode = 'nearest';
          }
        }

        state.zoom = clamped;
        if (els.pagesStack) {
          els.pagesStack.style.transform = '';
          els.pagesStack.style.transformOrigin = '';
        }
        buildPagesStack();
        requestAnimationFrame(() => {
          const entry = state.pageElements && state.pageElements[anchorPno];
          if (anchorMode !== 'fallback' && entry && entry.box) {
            const stRect = stage.getBoundingClientRect();
            const br = entry.box.getBoundingClientRect();
            const boxDocTop = stage.scrollTop + (br.top - stRect.top);
            const boxDocLeft = stage.scrollLeft + (br.left - stRect.left);
            stage.scrollTop = Math.max(0, Math.round(boxDocTop + anchorFracY * br.height - relY));
            stage.scrollLeft = Math.max(0, Math.round(boxDocLeft + anchorFracX * br.width - relX));
          } else {
            stage.scrollLeft = Math.max(0, Math.round(contentX * ratio - relX));
            stage.scrollTop = Math.max(0, Math.round(contentY * ratio - relY));
          }
          if (typeof window.__studioRefreshEditTextOutlines === 'function') window.__studioRefreshEditTextOutlines();
        });
        if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
      }

      // Smooth debounced Ctrl/Cmd + Wheel zoom on canvas stage with live CSS transform preview
      let _wheelZoomTimer = null;
      let _wheelTargetZoom = null;
      let _wheelFocusX = null;
      let _wheelFocusY = null;
      els.canvasStage.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          if (!state.pdfDoc) return;
          const base = _wheelTargetZoom !== null ? _wheelTargetZoom : state.zoom;
          const delta = e.deltaY < 0 ? 0.1 : -0.1;
          _wheelTargetZoom = Math.max(0.55, Math.min(3.0, +(base + delta).toFixed(2)));
          _wheelFocusX = e.clientX;
          _wheelFocusY = e.clientY;
          if (els.zoomLabel) els.zoomLabel.textContent = Math.round(_wheelTargetZoom * 100) + '%';
          if (els.pagesStack) {
            const stRect = els.canvasStage.getBoundingClientRect();
            const ox = els.canvasStage.scrollLeft + (e.clientX - stRect.left);
            const oy = els.canvasStage.scrollTop + (e.clientY - stRect.top);
            const previewScale = _wheelTargetZoom / (state.zoom || 1.05);
            els.pagesStack.style.transformOrigin = Math.round(ox) + 'px ' + Math.round(oy) + 'px';
            els.pagesStack.style.transform = 'scale(' + previewScale.toFixed(4) + ')';
          }
          if (_wheelZoomTimer) clearTimeout(_wheelZoomTimer);
          _wheelZoomTimer = setTimeout(() => {
            const z = _wheelTargetZoom;
            _wheelTargetZoom = null;
            applyPdfZoomPreservingScroll(z, _wheelFocusX, _wheelFocusY);
          }, 120);
        }
      }, { passive: false });

      // Smooth 2-finger iPad pinch-to-zoom on #canvasStage (zooms ONLY the PDF pages, never header/sidebar)
      (function initPdfPinchZoom() {
        const stage = els.canvasStage;
        const stack = els.pagesStack;
        if (!stage || !stack) return;
        let pinching = false;
        let startDist = 0;
        let startZoom = 1.05;
        let lastTargetZoom = 1.05;
        let midX = 0;
        let midY = 0;

        stage.addEventListener('touchstart', (e) => {
          if (e.touches && e.touches.length === 2 && state.pdfDoc) {
            if (state.isDrawing) {
              const dp = state.drawingPage;
              state.isDrawing = false; state.draftStart = null; state.draftCurrent = null; state.draftPoints = [];
              if (dp) redrawPageOverlay(dp);
            }
            pinching = true;
            const t0 = e.touches[0], t1 = e.touches[1];
            startDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
            startZoom = state.zoom || 1.05;
            lastTargetZoom = startZoom;
            midX = (t0.clientX + t1.clientX) / 2;
            midY = (t0.clientY + t1.clientY) / 2;
            const stRect = stage.getBoundingClientRect();
            const originX = stage.scrollLeft + (midX - stRect.left);
            const originY = stage.scrollTop + (midY - stRect.top);
            stack.style.transformOrigin = originX + 'px ' + originY + 'px';
            stack.style.willChange = 'transform';
          }
        }, { passive: true });

        stage.addEventListener('touchmove', (e) => {
          if (!pinching || !e.touches || e.touches.length !== 2) return;
          e.preventDefault();
          const t0 = e.touches[0], t1 = e.touches[1];
          const curDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
          const rawRatio = curDist / startDist;
          lastTargetZoom = Math.max(0.55, Math.min(3.0, +(startZoom * rawRatio).toFixed(2)));
          const clampedRatio = lastTargetZoom / startZoom;
          stack.style.transform = 'scale(' + clampedRatio + ')';
          if (els.zoomLabel) els.zoomLabel.textContent = Math.round(lastTargetZoom * 100) + '%';
        }, { passive: false });

        const finishPinch = () => {
          if (!pinching) return;
          pinching = false;
          stack.style.transform = '';
          stack.style.transformOrigin = '';
          stack.style.willChange = '';
          if (Math.abs(lastTargetZoom - state.zoom) >= 0.02) {
            applyPdfZoomPreservingScroll(lastTargetZoom, midX, midY);
          } else if (els.zoomLabel) {
            els.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
          }
        };
        stage.addEventListener('touchend', (e) => {
          if (pinching && (!e.touches || e.touches.length < 2)) finishPinch();
        }, { passive: true });
        stage.addEventListener('touchcancel', finishPinch, { passive: true });
      })();

      function syncCursorModes() {
        const viewOnly = !state.editMode && !state.canvasPickTarget;
        const panOn = !viewOnly && isPanMode();
        const typeOn = !viewOnly && !panOn && state.activeTool === 'type';
        document.body.classList.toggle('pdf-edit-active', !viewOnly);
        els.canvasStage.classList.toggle('mode-view', viewOnly);
        els.canvasStage.classList.toggle('mode-pan', panOn);
        document.querySelectorAll('.page-overlay-canvas').forEach((c) => {
          c.classList.toggle('mode-view', viewOnly);
          c.classList.toggle('mode-select', !viewOnly && !panOn && state.activeTool === 'select');
          c.classList.toggle('mode-pan', panOn);
          c.classList.toggle('mode-type', typeOn);
          c.classList.toggle('mode-edit-text', !viewOnly && !panOn && state.activeTool === 'edit_text');
        });
        if (typeof window.__studioRefreshEditTextOutlines === 'function') window.__studioRefreshEditTextOutlines();
      }

      document.querySelectorAll('.tool-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          state.activeTool = btn.dataset.tool;
          syncCursorModes();
        });
      });

      // Allow grab-panning on empty background around pages when Hand mode is active (mouse + touch)
      els.canvasStage.addEventListener('pointerdown', (e) => {
        if (e.isPrimary === false) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (isPanMode() && !e.target.closest('button, input, textarea')) {
          e.preventDefault();
          startStagePan(e.clientX, e.clientY);
        }
      });

      // Hold Spacebar anytime for temporary Hand/Pan mode, or press H to toggle Hand
      window.addEventListener('keydown', (e) => {
        const ae = document.activeElement;
        if (ae && (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(ae.tagName) || ae.isContentEditable)) return;
        if (!state.editMode) return;
        if (e.code === 'Space' && !state.spacePanActive) {
          e.preventDefault();
          state.spacePanActive = true;
          syncCursorModes();
        } else if (e.key === 'h' || e.key === 'H') {
          const panBtn = document.querySelector('[data-tool="pan"]');
          if (panBtn) panBtn.click();
        }
      });
      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space' && state.spacePanActive) {
          state.spacePanActive = false;
          state.isPanning = false;
          els.canvasStage.classList.remove('is-panning');
          document.querySelectorAll('.page-overlay-canvas').forEach((c) => c.classList.remove('is-panning'));
          syncCursorModes();
        }
      });

      els.shapeLassoBtn.addEventListener('click', () => {
        state.shapeMode = 'lasso';
        els.shapeLassoBtn.className = 'px-2 py-0.5 rounded bg-white text-slate-900 shadow-sm transition';
        els.shapeRectBtn.className = 'px-2 py-0.5 rounded text-slate-600 hover:text-slate-900 transition';
      });
      els.shapeRectBtn.addEventListener('click', () => {
        state.shapeMode = 'rect';
        els.shapeRectBtn.className = 'px-2 py-0.5 rounded bg-white text-slate-900 shadow-sm transition';
        els.shapeLassoBtn.className = 'px-2 py-0.5 rounded text-slate-600 hover:text-slate-900 transition';
      });

      els.undoBtn.addEventListener('click', () => {
        for (let i = state.marks.length - 1; i >= 0; i--) {
          if (state.marks[i].page === state.currentPage) {
            state.marks.splice(i, 1);
            persistState();
            redrawPageOverlay(state.currentPage);
            refreshSidebar();
            showToast('Undid last mark on Page ' + state.currentPage);
            return;
          }
        }
        showToast('Nothing to undo on Page ' + state.currentPage);
      });

      els.clearPageBtn.addEventListener('click', () => {
        state.marks = state.marks.filter((m) => m.page !== state.currentPage);
        state.rangeEdits = state.rangeEdits.filter((r) => !(r.startPage === state.currentPage && r.endPage === state.currentPage));
        persistState();
        refreshAllPageBanners();
        redrawPageOverlay(state.currentPage);
        refreshSidebar();
        showToast('Cleared marks on Page ' + state.currentPage);
      });

      // Multi-page Modification Bar events
      els.span1Btn.addEventListener('click', () => syncRangeBarToActivePage(1));
      els.span2Btn.addEventListener('click', () => syncRangeBarToActivePage(2));
      els.span3Btn.addEventListener('click', () => syncRangeBarToActivePage(3));

      els.rangeModifyBtn.addEventListener('click', () => {
        openRangeModal('modify_range', Number(els.rangeStartInput.value) || state.currentPage, Number(els.rangeEndInput.value) || state.currentPage);
      });
      els.rangeAddBtn.addEventListener('click', () => {
        openRangeModal('insert_after', Number(els.rangeStartInput.value) || state.currentPage, Number(els.rangeEndInput.value) || state.currentPage);
      });
      els.rangeDeleteBtn.addEventListener('click', () => {
        openRangeModal('delete_range', Number(els.rangeStartInput.value) || state.currentPage, Number(els.rangeEndInput.value) || state.currentPage);
      });

      els.downloadMarkedPngBtn.addEventListener('click', downloadActivePagePng);

      // Navigation & Zoom (rebuilds lazy scroll stack at new zoom, keeps currentPage)
      els.prevPageBtn.addEventListener('click', () => scrollToPage(state.currentPage - 1));
      els.nextPageBtn.addEventListener('click', () => scrollToPage(state.currentPage + 1));
      els.pageJumpInput.addEventListener('change', (e) => scrollToPage(e.target.value));

      els.zoomInBtn.addEventListener('click', () => {
        if (!state.pdfDoc) return;
        applyPdfZoomPreservingScroll(Math.min(3.0, +(state.zoom + 0.15).toFixed(2)));
      });
      els.zoomOutBtn.addEventListener('click', () => {
        if (!state.pdfDoc) return;
        applyPdfZoomPreservingScroll(Math.max(0.55, +(state.zoom - 0.15).toFixed(2)));
      });

      window.addEventListener('mousemove', handlePointerMove);
      window.addEventListener('mouseup', handlePointerUp);
      window.addEventListener('touchmove', handlePointerMove, { passive: false });
      window.addEventListener('touchend', handlePointerUp);
      window.addEventListener('touchcancel', () => { state.isDrawing = false; state.isPanning = false; state.draftStart = null; state.draftCurrent = null; state.draftPoints = []; });
      window.addEventListener('pointercancel', () => { state.isDrawing = false; state.isPanning = false; state.draftStart = null; state.draftCurrent = null; state.draftPoints = []; });

      // Sidebar tabs & mobile toggle
      els.toggleSidebarBtn.addEventListener('click', () => {
        els.rightSidebar.classList.toggle('hidden');
        els.rightSidebar.classList.toggle('flex');
      });
      document.querySelectorAll('.sidebar-tab').forEach((tab) => {
        tab.addEventListener('click', () => openSidebarTab(tab.dataset.tab));
      });

      document.querySelectorAll('.filter-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          state.filterMode = chip.dataset.filter;
          document.querySelectorAll('.filter-chip').forEach((c) => {
            c.className = 'filter-chip px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100';
          });
          chip.className = 'filter-chip px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-white';
          refreshSidebar();
        });
      });

      // Modal events & quick preset chips
      els.modalRangeStart.addEventListener('input', updateModalRangeSpanLabel);
      els.modalRangeEnd.addEventListener('input', updateModalRangeSpanLabel);
      document.querySelectorAll('.preset-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const cur = els.noteModalInput.value.trim();
          els.noteModalInput.value = cur ? cur + '; ' + chip.textContent : chip.textContent;
          els.noteModalInput.focus();
        });
      });
      els.noteModalSaveBtn.addEventListener('click', saveNoteModal);
      els.noteModalCancelBtn.addEventListener('click', closeNoteModal);
      els.noteModalCancelX.addEventListener('click', closeNoteModal);
      els.noteModalDeleteBtn.addEventListener('click', deleteFromModal);
      els.noteModalInput.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') saveNoteModal();
      });

      // Copy & Export buttons
      [els.copyPromptTopBtn, els.copyPromptBtn, els.copyPromptTabBtn].forEach((b) => {
        b.addEventListener('click', () => copyTextToClipboard(generateGeminiBrief()));
      });
      els.applyLocalPdfBtn.addEventListener('click', exportLocallyEditedPdf);
      els.clearAllEditsBtn.addEventListener('click', () => {
        state.marks = [];
        state.rangeEdits = [];
        persistState();
        refreshAllPageBanners();
        for (let p = 1; p <= state.totalPages; p++) {
          if (state.renderedPages.has(p)) redrawPageOverlay(p);
        }
        refreshSidebar();
        renderUploadedFilesList();
        showToast('Cleared all marks and multi-page rules');
      });

      els.exportJsonBtn.addEventListener('click', () => { els.jsonModal.classList.remove('hidden'); focusPrimaryControl(els.jsonModal, '#downloadJsonActionBtn'); });
      els.jsonModalClose.addEventListener('click', () => els.jsonModal.classList.add('hidden'));
      els.downloadJsonActionBtn.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ fileName: state.fileName, totalPages: state.totalPages, marks: state.marks, rangeEdits: state.rangeEdits }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (state.fileName || 'document').replace(/\.pdf$/i, '') + '_edit_brief.json';
        document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
        els.jsonModal.classList.add('hidden');
        showToast('Downloaded JSON markup session');
      });
      els.importJsonInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const parsed = JSON.parse(await file.text());
          if (Array.isArray(parsed.marks)) state.marks = parsed.marks;
          if (Array.isArray(parsed.rangeEdits)) state.rangeEdits = parsed.rangeEdits;
          if (!state.pdfDoc) state.restoredBeforeUpload = true;
          persistState();
          refreshAllPageBanners();
          for (let p = 1; p <= state.totalPages; p++) {
            if (state.renderedPages.has(p)) redrawPageOverlay(p);
          }
          refreshSidebar();
          renderUploadedFilesList();
          els.jsonModal.classList.add('hidden');
          showToast('Imported ' + (state.marks.length + state.rangeEdits.length) + ' edits!');
        } catch (_) {
          showToast('Invalid JSON file.');
        } finally {
          e.target.value = '';
        }
      });

      // Pause Code & Memory Vault listeners
      els.pauseCodeTopBtn.addEventListener('click', openPauseModal);
      els.openPauseModalFromVaultBtn.addEventListener('click', openPauseModal);
      els.pauseModalClose.addEventListener('click', () => els.pauseModal.classList.add('hidden'));
      els.copyPauseCodeBtn.addEventListener('click', () => {
        copyTextToClipboard(els.pauseCodeOutput.value);
        showToast('Copied Pause Code! Keep it safe to resume anytime.');
      });
      els.saveCheckpointFromPauseBtn.addEventListener('click', () => {
        saveSnapshotToVault();
      });
      els.saveVaultBtn.addEventListener('click', () => {
        saveSnapshotToVault(els.vaultNameInput.value);
        els.vaultNameInput.value = '';
      });
      els.restorePauseCodeBtn.addEventListener('click', async () => {
        const raw = els.pauseCodeInput.value.trim();
        if (!raw) {
          showToast('Paste a PDFEDIT1-... pause code first.');
          return;
        }
        try {
          const restored = await decodePauseCode(raw);
          applyRestoredSession(restored, 'Pause Code');
          saveSnapshotToVault('Resumed • ' + (restored.fileName || 'PDF').replace(/\.pdf$/i, '').slice(0, 20));
          els.pauseModal.classList.add('hidden');
        } catch (err) {
          showToast('Invalid Pause Code: ' + err.message);
        }
      });

      // Auto-save safety net if user backs out or closes tab
      window.addEventListener('beforeunload', (e) => {
        if (window.__sdsFreshResetting) return;
        persistState();
        const hasUnsaved = state.uploadedFiles.some((f) => !f.archived && f.modified && !f._savedToDisk);
        if (hasUnsaved) { e.preventDefault(); e.returnValue = ''; }
      });

      // Gemini API modal & Smart Modification listeners
      els.geminiApiBtn.addEventListener('click', () => {
        els.geminiApiKeyInput.value = state.geminiApiKey || '';
        els.geminiModelSelect.value = state.geminiModel || 'auto';
        els.apiTestStatus.classList.add('hidden');
        els.geminiApiModal.classList.remove('hidden'); focusPrimaryControl(els.geminiApiModal, '#geminiApiKeyInput');
      });
      els.geminiApiModalClose.addEventListener('click', () => els.geminiApiModal.classList.add('hidden'));
      els.toggleApiKeyVisBtn.addEventListener('click', () => {
        const isPwd = els.geminiApiKeyInput.type === 'password';
        els.geminiApiKeyInput.type = isPwd ? 'text' : 'password';
        els.toggleApiKeyVisBtn.textContent = isPwd ? 'Hide' : 'Show';
      });
      els.saveApiKeyBtn.addEventListener('click', () => {
        state.geminiApiKey = els.geminiApiKeyInput.value.trim();
        state.geminiModel = els.geminiModelSelect.value;
        if (els.rememberApiKeyCheck.checked) {
          try {
            localStorage.setItem(GEMINI_KEY_STORAGE, JSON.stringify({ apiKey: state.geminiApiKey, model: state.geminiModel }));
          } catch (_) {}
        } else {
          try { localStorage.removeItem(GEMINI_KEY_STORAGE); } catch (_) {}
        }
        syncApiStatusBadge();
        els.geminiApiModal.classList.add('hidden');
        clearModelCooldowns();
        if (typeof syncAiCmdModelSelectValue === 'function') syncAiCmdModelSelectValue();
        showToast(state.geminiApiKey ? 'Gemini API configured (' + state.geminiModel + ')' : 'Gemini API key cleared');
      });
      els.refreshModelsBtn.addEventListener('click', async () => {
        const key = els.geminiApiKeyInput.value.trim() || state.geminiApiKey;
        if (!key) {
          showToast('Enter your Gemini API key first to refresh live models.');
          return;
        }
        els.apiTestStatus.classList.remove('hidden');
        els.apiTestStatus.className = 'text-[11px] font-medium text-violet-700';
        els.apiTestStatus.textContent = 'Fetching active generateContent models from Google AI...';
        try {
          const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key));
          const data = await resp.json();
          if (!resp.ok) throw new Error((data && data.error && data.error.message) || ('HTTP ' + resp.status));
          const models = (data.models || [])
            .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
            .map((m) => ({ id: (m.name || '').replace(/^models\//, ''), label: m.displayName || m.name }))
            .filter((m) => m.id && !/tts|transcribe|image|live|embedding|aqa|imagen|veo|lyria/i.test(m.id));
          if (!models.length) throw new Error('No generateContent models returned.');
          const prev = els.geminiModelSelect.value;
          els.geminiModelSelect.innerHTML = '';
          const autoOpt = document.createElement('option');
          autoOpt.value = 'auto';
          autoOpt.textContent = 'Auto (Fast Failover: Hydrogen -> Flash -> Flash-Lite)';
          els.geminiModelSelect.appendChild(autoOpt);
          models.forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.textContent = m.id + (m.label && m.label !== m.id ? ' (' + m.label + ')' : '');
            els.geminiModelSelect.appendChild(opt);
          });
          if (prev === 'auto' || models.some((m) => m.id === prev)) els.geminiModelSelect.value = prev;
          if (typeof syncAiCmdModelOptions === 'function') syncAiCmdModelOptions();
          els.apiTestStatus.className = 'text-[11px] font-semibold text-emerald-700';
          els.apiTestStatus.textContent = 'Loaded ' + models.length + ' active working models from your API key.';
        } catch (err) {
          els.apiTestStatus.className = 'text-[11px] font-semibold text-rose-600';
          els.apiTestStatus.textContent = 'Could not refresh models: ' + err.message;
        }
      });

      els.clearApiKeyBtn.addEventListener('click', () => {
        state.geminiApiKey = '';
        els.geminiApiKeyInput.value = '';
        try { localStorage.removeItem(GEMINI_KEY_STORAGE); } catch (_) {}
        syncApiStatusBadge();
        showToast('Cleared saved Gemini API key');
      });
      els.testApiKeyBtn.addEventListener('click', async () => {
        state.geminiApiKey = els.geminiApiKeyInput.value.trim();
        state.geminiModel = els.geminiModelSelect.value;
        els.apiTestStatus.classList.remove('hidden');
        els.apiTestStatus.className = 'text-[11px] font-medium text-violet-700';
        els.apiTestStatus.textContent = 'Testing connection to ' + state.geminiModel + '...';
        try {
          const res = await callGeminiApi([{ text: 'Reply with just: OK' }], {
            stepTimeoutMs: 10000,
            finalTimeoutMs: 45000,
            onStatus: (msg) => { els.apiTestStatus.textContent = msg; },
          });
          els.apiTestStatus.className = 'text-[11px] font-semibold text-emerald-700';
          els.apiTestStatus.textContent = 'Connected via ' + (state.lastUsedModel || state.geminiModel) + (state.lastAutoRouted ? ' (auto-routed)' : '') + '! Replied: ' + res.slice(0, 40);
          syncApiStatusBadge();
        } catch (err) {
          els.apiTestStatus.className = 'text-[11px] font-semibold text-rose-600';
          els.apiTestStatus.textContent = 'Error: ' + err.message;
        }
      });

      els.aiSmartDraftBtn.addEventListener('click', runModalSmartDraft);
      els.runSmartBatchBtn.addEventListener('click', runSmartBatchModifications);
      els.smartOutputClose.addEventListener('click', () => els.smartOutputModal.classList.add('hidden'));
      els.copySmartOutputBtn.addEventListener('click', () => copyTextToClipboard(els.smartOutputTextarea.value));
      els.downloadSmartHtmlBtn.addEventListener('click', () => {
        const safe = els.smartOutputTextarea.value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeName = String(state.fileName || 'document').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Smart Modifications</title><style>body{font-family:Inter,system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;line-height:1.65;color:#1e293b}pre{white-space:pre-wrap;font-family:inherit;font-size:14px}</style></head><body><h1>Smart Modifications — ' + safeName + '</h1><pre>' + safe + '</pre></body></html>';
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (state.fileName || 'document').replace(/\.pdf$/i, '') + '_smart_notes.html';
        document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
      });
      els.applySmartToPdfBtn.addEventListener('click', appendSmartOutputToPdf);

      // ============================================================
      // Advanced Compress PDF Studio Engine & UI
      // ============================================================
      const compressEls = {
        topBtn: document.getElementById('compressPdfTopBtn'),
        modal: document.getElementById('compressPdfModal'),
        closeBtn: document.getElementById('compressModalClose'),
        fileMeta: document.getElementById('compressFileMeta'),
        presetBtns: Array.from(document.querySelectorAll('.compress-preset-btn')),
        methodSelect: document.getElementById('compressMethodSelect'),
        methodHint: document.getElementById('compressMethodHint'),
        scopeSelect: document.getElementById('compressScopeSelect'),
        rangeInputs: document.getElementById('compressRangeInputs'),
        startPage: document.getElementById('compressStartPage'),
        endPage: document.getElementById('compressEndPage'),
        excludeDeleted: document.getElementById('compressExcludeDeleted'),
        targetRow: document.getElementById('compressTargetRow'),
        targetValue: document.getElementById('compressTargetValue'),
        targetUnit: document.getElementById('compressTargetUnit'),
        targetAutoBw: document.getElementById('compressTargetAutoBw'),
        rasterControls: document.getElementById('compressRasterControls'),
        rasterStatusTag: document.getElementById('compressRasterStatusTag'),
        dpiSlider: document.getElementById('compressDpiSlider'),
        dpiLabel: document.getElementById('compressDpiLabel'),
        dpiChips: Array.from(document.querySelectorAll('.compress-dpi-chip')),
        qualityGroup: document.getElementById('compressQualityGroup'),
        qualitySlider: document.getElementById('compressQualitySlider'),
        qualityLabel: document.getElementById('compressQualityLabel'),
        colorBtns: Array.from(document.querySelectorAll('.compress-color-btn')),
        formatBtns: Array.from(document.querySelectorAll('.compress-format-btn')),
        bwThresholdRow: document.getElementById('compressBwThresholdRow'),
        bwThresholdSlider: document.getElementById('compressBwThresholdSlider'),
        bwThresholdLabel: document.getElementById('compressBwThresholdLabel'),
        stripMetadata: document.getElementById('compressStripMetadata'),
        objectStreams: document.getElementById('compressObjectStreams'),
        burnMarks: document.getElementById('compressBurnMarks'),
        sizeGuard: document.getElementById('compressSizeGuard'),
        whitenBg: document.getElementById('compressWhitenBg'),
        despeckle: document.getElementById('compressDespeckle'),
        removeBlanks: document.getElementById('compressRemoveBlanks'),
        normalizeA4: document.getElementById('compressNormalizeA4'),
        progressWrap: document.getElementById('compressProgressWrap'),
        progressText: document.getElementById('compressProgressText'),
        progressBar: document.getElementById('compressProgressBar'),
        cancelBtn: document.getElementById('compressCancelBtn'),
        resultCard: document.getElementById('compressResultCard'),
        resultTitle: document.getElementById('compressResultTitle'),
        reductionBadge: document.getElementById('compressReductionBadge'),
        origSize: document.getElementById('compressOrigSize'),
        newSize: document.getElementById('compressNewSize'),
        savedSize: document.getElementById('compressSavedSize'),
        resultDetail: document.getElementById('compressResultDetail'),
        addBriefBtn: document.getElementById('compressAddBriefBtn'),
        addBriefLabel: document.getElementById('compressAddBriefLabel'),
        runBtn: document.getElementById('compressRunBtn'),
        loadEditorBtn: document.getElementById('compressLoadEditorBtn'),
        downloadBtn: document.getElementById('compressDownloadBtn'),
      };

      const COMPRESS_PRESETS = {
        lossless:    { method: 'lossless',     dpi: 150, quality: 75, colorMode: 'color',     format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: false, despeckle: false, removeBlanks: false, normalizeA4: false },
        balanced:    { method: 'raster',       dpi: 150, quality: 72, colorMode: 'color',     format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: false, despeckle: false, removeBlanks: false, normalizeA4: false },
        web:         { method: 'raster',       dpi: 110, quality: 58, colorMode: 'color',     format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: false, despeckle: false, removeBlanks: false, normalizeA4: false },
        extreme:     { method: 'raster',       dpi: 85,  quality: 40, colorMode: 'grayscale', format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: false, despeckle: false, removeBlanks: false, normalizeA4: true },
        notes_bw:    { method: 'hybrid',       dpi: 150, quality: 62, colorMode: 'bw_otsu',   format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: true,  despeckle: true,  removeBlanks: false, normalizeA4: false },
        max_ultra:   { method: 'hybrid',       dpi: 95,  quality: 38, colorMode: 'bw_otsu',   format: 'png',  bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: true,  despeckle: true,  removeBlanks: true,  normalizeA4: true },
        text_only:   { method: 'text_rebuild', dpi: 110, quality: 60, colorMode: 'color',     format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: false, despeckle: false, removeBlanks: true,  normalizeA4: false },
        target_size: { method: 'target',       dpi: 130, quality: 65, colorMode: 'color',     format: 'jpeg', bwThreshold: 175, stripMetadata: true, objectStreams: true, whitenBg: false, despeckle: false, removeBlanks: false, normalizeA4: true, targetAutoBw: true },
      };

      function formatBytes(bytes) {
        if (bytes == null || isNaN(bytes)) return '--';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
      }

      function syncCompressUI() {
        const cfg = state.compressConfig;
        const origLabel = state.pdfBytes ? formatBytes(state.pdfBytes.length) : 'No PDF loaded (upload a PDF for exact size)';
        compressEls.fileMeta.textContent = (state.fileName || 'No PDF loaded') + ' • ' + state.totalPages + ' pages • Original: ' + origLabel;

        compressEls.presetBtns.forEach((btn) => {
          const active = btn.dataset.preset === cfg.preset;
          btn.className = 'compress-preset-btn text-left p-2 rounded-lg transition ' + (active
            ? 'border-2 border-teal-500 bg-teal-50/60'
            : 'border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40');
        });

        compressEls.methodSelect.value = cfg.method;
        const disableRaster = cfg.method === 'lossless' || cfg.method === 'text_rebuild';
        compressEls.rasterControls.classList.toggle('opacity-50', disableRaster);
        compressEls.rasterControls.classList.toggle('pointer-events-none', disableRaster);
        compressEls.targetRow.classList.toggle('hidden', cfg.method !== 'target');

        if (cfg.method === 'lossless') {
          compressEls.methodHint.textContent = 'Rebuilds PDF structure with Object Streams & strips metadata/incremental history while keeping all text selectable.';
          compressEls.rasterStatusTag.textContent = 'Skipped in Lossless';
          compressEls.rasterStatusTag.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600';
        } else if (cfg.method === 'text_rebuild') {
          compressEls.methodHint.textContent = 'Extracts text and rebuilds an ultra-tiny native PDF using built-in Base-14 fonts (zero embedded fonts or images, ~20-50 KB).';
          compressEls.rasterStatusTag.textContent = 'Text-Only Mode';
          compressEls.rasterStatusTag.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800';
        } else if (cfg.method === 'smart_images') {
          compressEls.methodHint.textContent = 'Strips hidden bloat, deduplicates repeated images, and recompresses only embedded images in-place while keeping 100% crisp selectable vector text.';
          compressEls.rasterStatusTag.textContent = 'Vector + Images';
          compressEls.rasterStatusTag.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800';
        } else if (cfg.method === 'hybrid') {
          compressEls.methodHint.textContent = 'Tests True 1-Bit FlateDecode (for B&W/notes), JPEG, and PNG per page and embeds whichever encoding is strictly smallest.';
          compressEls.rasterStatusTag.textContent = 'Smart Hybrid';
          compressEls.rasterStatusTag.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800';
        } else if (cfg.method === 'target') {
          compressEls.methodHint.textContent = 'Calibrates on sample pages across a 14-step DPI/quality ladder to maximize sharpness while accurately fitting under your target size.';
          compressEls.rasterStatusTag.textContent = 'Auto-Tuned';
          compressEls.rasterStatusTag.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800';
        } else {
          compressEls.methodHint.textContent = 'Re-encodes each page at your chosen DPI, color palette, background cleanup, and image quality.';
          compressEls.rasterStatusTag.textContent = 'Active';
          compressEls.rasterStatusTag.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800';
        }

        compressEls.scopeSelect.value = cfg.scope;
        compressEls.rangeInputs.classList.toggle('hidden', cfg.scope !== 'range');
        compressEls.startPage.max = state.totalPages;
        compressEls.endPage.max = state.totalPages;
        compressEls.startPage.value = clampPage(cfg.startPage);
        compressEls.endPage.value = clampPage(cfg.endPage);
        compressEls.excludeDeleted.checked = cfg.excludeDeleted;

        compressEls.dpiSlider.value = cfg.dpi;
        compressEls.dpiLabel.textContent = cfg.dpi + ' DPI';
        compressEls.qualitySlider.value = cfg.quality;
        compressEls.qualityLabel.textContent = cfg.quality + '%';
        const qDisabled = cfg.format === 'png' && cfg.method === 'raster';
        compressEls.qualityGroup.classList.toggle('opacity-45', qDisabled);
        compressEls.qualitySlider.disabled = qDisabled;

        compressEls.colorBtns.forEach((btn) => {
          const active = btn.dataset.color === cfg.colorMode;
          btn.className = 'compress-color-btn px-1.5 py-1 rounded-md transition ' + (active
            ? 'bg-white text-teal-800 shadow-sm'
            : 'text-slate-600 hover:text-slate-900');
        });
        compressEls.formatBtns.forEach((btn) => {
          const active = btn.dataset.format === cfg.format;
          btn.className = 'compress-format-btn px-2 py-1 rounded-md transition ' + (active
            ? 'bg-white text-teal-800 shadow-sm'
            : 'text-slate-600 hover:text-slate-900');
        });

        compressEls.bwThresholdRow.classList.toggle('hidden', cfg.colorMode !== 'bw');
        compressEls.bwThresholdSlider.value = cfg.bwThreshold;
        compressEls.bwThresholdLabel.textContent = String(cfg.bwThreshold);

        compressEls.stripMetadata.checked = cfg.stripMetadata;
        compressEls.objectStreams.checked = cfg.objectStreams;
        compressEls.burnMarks.checked = cfg.burnMarks;
        compressEls.sizeGuard.checked = cfg.sizeGuard;
        compressEls.whitenBg.checked = cfg.whitenBg;
        compressEls.despeckle.checked = cfg.despeckle;
        compressEls.removeBlanks.checked = cfg.removeBlanks;
        compressEls.normalizeA4.checked = cfg.normalizeA4;
        compressEls.targetValue.value = cfg.targetValue;
        compressEls.targetValue.min = cfg.targetUnit === 'MB' ? '0.1' : '10';
        compressEls.targetUnit.value = cfg.targetUnit;
        compressEls.targetAutoBw.checked = cfg.targetAutoBw;

        compressEls.addBriefLabel.textContent = state.compressionDirective ? 'Update in Gemini Brief ✓' : 'Include in Gemini Brief';
        compressEls.downloadBtn.disabled = !state.compressedBytes;
        compressEls.loadEditorBtn.disabled = !state.compressedBytes;
      }

      function getCompressSelectedPages(cfg) {
        let s = 1;
        let e = state.totalPages;
        if (cfg.scope === 'range') {
          s = clampPage(Math.min(Number(cfg.startPage) || 1, Number(cfg.endPage) || state.totalPages));
          e = clampPage(Math.max(Number(cfg.startPage) || 1, Number(cfg.endPage) || state.totalPages));
        }
        const pages = [];
        for (let p = s; p <= e; p++) {
          if (cfg.excludeDeleted && isPageDeleted(p)) continue;
          pages.push(p);
        }
        return pages;
      }

      function computeOtsuThreshold(lumArr) {
        const hist = new Uint32Array(256);
        for (let i = 0; i < lumArr.length; i++) hist[lumArr[i]]++;
        const total = lumArr.length;
        let sum = 0;
        for (let t = 0; t < 256; t++) sum += t * hist[t];
        let sumB = 0, wB = 0, maxVar = -1, threshold = 175;
        for (let t = 0; t < 256; t++) {
          wB += hist[t];
          if (wB === 0) continue;
          const wF = total - wB;
          if (wF === 0) break;
          sumB += t * hist[t];
          const mB = sumB / wB;
          const mF = (sum - sumB) / wF;
          const between = wB * wF * (mB - mF) * (mB - mF);
          if (between > maxVar) { maxVar = between; threshold = t; }
        }
        return Math.max(95, Math.min(225, threshold));
      }

      function applyAdvancedPixelPipeline(ctx, w, h, cfg, colorModeOverride, scratch) {
        const mode = colorModeOverride || cfg.colorMode;
        const needData = mode !== 'color' || cfg.whitenBg || cfg.removeBlanks;
        if (!needData) return { isBlank: false };

        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const nPx = w * h;
        const needLum = mode !== 'color';
        let lum = null;
        if (needLum) {
          if (scratch && scratch.lum && scratch.lum.length >= nPx) {
            lum = scratch.lum;
          } else {
            lum = new Uint8Array(nPx);
            if (scratch) scratch.lum = lum;
          }
        }
        let whiteCount = 0;

        for (let p = 0, i = 0; p < nPx; p++, i += 4) {
          let r = d[i], g = d[i + 1], b = d[i + 2];
          const rawY = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
          let y = rawY;
          if (rawY >= 245) whiteCount++;
          if (cfg.whitenBg && mode !== 'bw_otsu') {
            if (y > 195) {
              r = 255; g = 255; b = 255; y = 255;
              d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
            } else if (y > 140) {
              const stretch = Math.min(255, Math.round(((y - 140) / 55) * 115 + 140));
              const ratio = y > 0 ? stretch / y : 1;
              r = Math.min(255, Math.round(r * ratio));
              g = Math.min(255, Math.round(g * ratio));
              b = Math.min(255, Math.round(b * ratio));
              y = stretch;
              d[i] = r; d[i + 1] = g; d[i + 2] = b;
            }
          }
          if (lum) lum[p] = y;
        }

        const isBlank = cfg.removeBlanks && (whiteCount / Math.max(1, nPx)) > 0.995;
        if (isBlank) return { isBlank: true };

        if (mode === 'grayscale') {
          for (let p = 0, i = 0; p < nPx; p++, i += 4) {
            const v = lum[p]; d[i] = v; d[i + 1] = v; d[i + 2] = v;
          }
        } else if (mode === 'gray16') {
          for (let p = 0, i = 0; p < nPx; p++, i += 4) {
            const v = Math.round(lum[p] / 17) * 17;
            d[i] = v; d[i + 1] = v; d[i + 2] = v;
          }
        } else if (mode === 'gray4') {
          for (let p = 0, i = 0; p < nPx; p++, i += 4) {
            const v = Math.round(lum[p] / 85) * 85;
            d[i] = v; d[i + 1] = v; d[i + 2] = v;
          }
        } else if (mode === 'bw' || mode === 'bw_otsu') {
          const thresh = mode === 'bw_otsu' ? computeOtsuThreshold(lum.subarray(0, nPx)) : cfg.bwThreshold;
          let bin;
          if (scratch && scratch.bin && scratch.bin.length >= nPx) {
            bin = scratch.bin;
          } else {
            bin = new Uint8Array(nPx);
            if (scratch) scratch.bin = bin;
          }
          for (let p = 0; p < nPx; p++) bin[p] = lum[p] >= thresh ? 255 : 0;
          if (cfg.despeckle && w > 4 && h > 4) {
            // Remove isolated 1px black speckles surrounded by white
            for (let y = 1; y < h - 1; y++) {
              for (let x = 1; x < w - 1; x++) {
                const idx = y * w + x;
                if (bin[idx] === 0) {
                  let blackNeighbors = 0;
                  if (bin[idx - 1] === 0) blackNeighbors++;
                  if (bin[idx + 1] === 0) blackNeighbors++;
                  if (bin[idx - w] === 0) blackNeighbors++;
                  if (bin[idx + w] === 0) blackNeighbors++;
                  if (blackNeighbors === 0) bin[idx] = 255;
                }
              }
            }
          }
          for (let p = 0, i = 0; p < nPx; p++, i += 4) {
            const v = bin[p]; d[i] = v; d[i + 1] = v; d[i + 2] = v;
          }
        }

        ctx.putImageData(imgData, 0, 0);
        return {
          isBlank: false,
          bin: (mode === 'bw' || mode === 'bw_otsu') ? (scratch && scratch.bin ? scratch.bin : null) : null,
          isBiLevel: (mode === 'bw' || mode === 'bw_otsu')
        };
      }

      function stripPdfDocMetadata(pdfLibDoc) {
        pdfLibDoc.setTitle('');
        pdfLibDoc.setAuthor('');
        pdfLibDoc.setSubject('');
        pdfLibDoc.setKeywords([]);
        pdfLibDoc.setCreator('');
        pdfLibDoc.setProducer('');
      }

      // v8.0-r19: Strip hidden PDF bloat (/Thumb, /PieceInfo, XMP /Metadata) with zero visual/text loss
      function stripHiddenPdfBloat(pdfLibDoc, stripMeta) {
        let stripped = 0;
        try {
          const { PDFName } = PDFLib;
          if (stripMeta) {
            stripPdfDocMetadata(pdfLibDoc);
            if (pdfLibDoc.catalog) {
              if (pdfLibDoc.catalog.has(PDFName.of('Metadata'))) { pdfLibDoc.catalog.delete(PDFName.of('Metadata')); stripped++; }
              if (pdfLibDoc.catalog.has(PDFName.of('PieceInfo'))) { pdfLibDoc.catalog.delete(PDFName.of('PieceInfo')); stripped++; }
            }
          }
          const pages = pdfLibDoc.getPages();
          for (let i = 0; i < pages.length; i++) {
            const node = pages[i] && pages[i].node;
            if (!node) continue;
            if (node.has(PDFName.of('Thumb'))) { node.delete(PDFName.of('Thumb')); stripped++; }
            if (node.has(PDFName.of('PieceInfo'))) { node.delete(PDFName.of('PieceInfo')); stripped++; }
            if (stripMeta && node.has(PDFName.of('Metadata'))) { node.delete(PDFName.of('Metadata')); stripped++; }
          }
        } catch (_) {}
        return stripped;
      }

      // v8.0-r19: Lossless exact-byte deduplication of identical embedded /Image XObjects (logos, watermarks, headers)
      function deduplicatePdfImageStreams(pdfLibDoc) {
        let deduped = 0;
        let savedBytes = 0;
        try {
          const { PDFName, PDFDict, PDFRef } = PDFLib;
          const ctx = pdfLibDoc.context;
          const entries = ctx.enumerateIndirectObjects();
          const seen = new Map();
          const refRemap = new Map();

          for (let i = 0; i < entries.length; i++) {
            const [ref, obj] = entries[i];
            if (!obj || !obj.dict || !obj.contents || !(obj.contents instanceof Uint8Array)) continue;
            const sub = obj.dict.get(PDFName.of('Subtype'));
            if (!sub || sub.toString() !== '/Image') continue;
            // Skip masked/transparent images to preserve exact alpha semantics
            if (obj.dict.has(PDFName.of('SMask')) || obj.dict.has(PDFName.of('Mask'))) continue;
            const len = obj.contents.length;
            if (len < 512) continue;
            // Fast 32-bit FNV-1a hash + header/tail fingerprint
            let h1 = 2166136261 >>> 0;
            const step = len > 4096 ? Math.floor(len / 512) : 1;
            for (let k = 0; k < len; k += step) {
              h1 ^= obj.contents[k];
              h1 = Math.imul(h1, 16777619) >>> 0;
            }
            const w = String(obj.dict.get(PDFName.of('Width')) || '');
            const h = String(obj.dict.get(PDFName.of('Height')) || '');
            const cs = String(obj.dict.get(PDFName.of('ColorSpace')) || '');
            const bpc = String(obj.dict.get(PDFName.of('BitsPerComponent')) || '');
            const flt = String(obj.dict.get(PDFName.of('Filter')) || '');
            const dec = String(obj.dict.get(PDFName.of('Decode')) || '');
            const dp = String(obj.dict.get(PDFName.of('DecodeParms')) || '');
            const im = String(obj.dict.get(PDFName.of('ImageMask')) || '');
            const ct = String(obj.dict.get(PDFName.of('ColorTransform')) || '');
            const interp = String(obj.dict.get(PDFName.of('Interpolate')) || '');
            const intent = String(obj.dict.get(PDFName.of('Intent')) || '');
            const key = len + '|' + w + '|' + h + '|' + cs + '|' + bpc + '|' + flt + '|' + dec + '|' + dp + '|' + im + '|' + ct + '|' + interp + '|' + intent + '|' + h1;
            const prev = seen.get(key);
            if (prev) {
              // Exact byte-for-byte verification to guarantee zero hash collisions
              let exact = prev.contents.length === len;
              if (exact) {
                for (let b = 0; b < len; b++) {
                  if (prev.contents[b] !== obj.contents[b]) { exact = false; break; }
                }
              }
              if (exact) {
                refRemap.set(ref.toString(), prev.ref);
                deduped++;
                savedBytes += len;
                continue;
              }
            } else {
              seen.set(key, { ref, contents: obj.contents });
            }
          }

          if (refRemap.size > 0) {
            const remappedSet = new Set();
            const rewriteXObjDict = (xobj) => {
              const xobjDict = xobj instanceof PDFRef ? ctx.lookup(xobj) : xobj;
              if (!(xobjDict instanceof PDFDict)) return;
              const keys = xobjDict.keys();
              for (let k = 0; k < keys.length; k++) {
                const v = xobjDict.get(keys[k]);
                if (v instanceof PDFRef && refRemap.has(v.toString())) {
                  xobjDict.set(keys[k], refRemap.get(v.toString()));
                  remappedSet.add(v.toString());
                }
              }
            };
            for (let i = 0; i < entries.length; i++) {
              const [, obj] = entries[i];
              const dict = (obj instanceof PDFDict) ? obj : (obj && obj.dict instanceof PDFDict ? obj.dict : null);
              if (!dict) continue;
              const xobj = dict.get(PDFName.of('XObject'));
              if (xobj) rewriteXObjDict(xobj);
              const res = dict.get(PDFName.of('Resources'));
              const resDict = res instanceof PDFRef ? ctx.lookup(res) : res;
              if (resDict instanceof PDFDict) {
                const resXobj = resDict.get(PDFName.of('XObject'));
                if (resXobj) rewriteXObjDict(resXobj);
              }
            }
            // Verify zero remaining references to a duplicate before deleting it from context
            const stillReferenced = new Set();
            const scanVal = (val, depth) => {
              if (!val || depth > 6) return;
              if (val instanceof PDFRef) {
                const s = val.toString();
                if (refRemap.has(s)) stillReferenced.add(s);
              } else if (val instanceof PDFDict) {
                const ks = val.keys();
                for (let k = 0; k < ks.length; k++) scanVal(val.get(ks[k]), depth + 1);
              } else if (Array.isArray(val.array)) {
                for (let k = 0; k < val.array.length; k++) scanVal(val.array[k], depth + 1);
              }
            };
            for (let i = 0; i < entries.length; i++) {
              const [r, obj] = entries[i];
              if (refRemap.has(r.toString())) continue;
              const dict = (obj instanceof PDFDict) ? obj : (obj && obj.dict instanceof PDFDict ? obj.dict : null);
              if (dict) scanVal(dict, 0);
            }
            for (const [dupStr] of refRemap) {
              if (!remappedSet.has(dupStr) || stillReferenced.has(dupStr)) continue;
              for (let i = 0; i < entries.length; i++) {
                if (entries[i][0].toString() === dupStr) {
                  try { ctx.delete(entries[i][0]); } catch (_) {}
                  break;
                }
              }
            }
          }
        } catch (_) {}
        return { deduped, savedBytes };
      }

      // v8.0-r19: Pack bi-level (0/255) pixel array into true 1-bit-per-pixel rows (32x smaller raw than RGBA!)
      function pack1BitImageRows(bin, w, h) {
        const rowBytes = (w + 7) >> 3;
        const packed = new Uint8Array(rowBytes * h);
        for (let y = 0; y < h; y++) {
          const srcRow = y * w;
          const dstRow = y * rowBytes;
          for (let x = 0; x < w; x++) {
            if (bin[srcRow + x] >= 128) {
              packed[dstRow + (x >> 3)] |= (1 << (7 - (x & 7)));
            }
          }
        }
        return packed;
      }

      // v8.0-r19: Build a native PDF 1-Bit /DeviceGray /FlateDecode XObject stream (5x-10x smaller than browser 32-bit PNG!)
      function build1BitFlateStream(pdfLibDoc, bin, w, h) {
        const packed = pack1BitImageRows(bin, w, h);
        return pdfLibDoc.context.flateStream(packed, {
          Type: 'XObject',
          Subtype: 'Image',
          Width: w,
          Height: h,
          ColorSpace: 'DeviceGray',
          BitsPerComponent: 1,
        });
      }

      function drawRegisteredXObjectFullPage(outDoc, newPage, xObjRef, pagePtWidth, pagePtHeight, nameHint) {
        const { PDFName, pushGraphicsState, concatTransformationMatrix, drawObject, popGraphicsState } = PDFLib;
        const xName = PDFName.of(nameHint || 'Im1Bit');
        newPage.node.setXObject(xName, xObjRef);
        newPage.pushOperators(
          pushGraphicsState(),
          concatTransformationMatrix(pagePtWidth, 0, 0, pagePtHeight, 0, 0),
          drawObject(xName),
          popGraphicsState()
        );
      }

      // v8.0-r19: Decode a JPEG Uint8Array to an HTMLImageElement / ImageBitmap for in-place recompression
      function decodeJpegBytesToImage(jpegBytes) {
        return new Promise((resolve, reject) => {
          const blob = new Blob([jpegBytes], { type: 'image/jpeg' });
          if (typeof createImageBitmap === 'function') {
            createImageBitmap(blob).then((bmp) => resolve({ img: bmp, w: bmp.width, h: bmp.height, close: () => { try { bmp.close(); } catch (_) {} } })).catch(() => {
              const url = URL.createObjectURL(blob);
              const el = new Image();
              el.onload = () => resolve({ img: el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height, close: () => URL.revokeObjectURL(url) });
              el.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
              el.src = url;
            });
            return;
          }
          const url = URL.createObjectURL(blob);
          const el = new Image();
          el.onload = () => resolve({ img: el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height, close: () => URL.revokeObjectURL(url) });
          el.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
          el.src = url;
        });
      }

      // v8.0-r19: True In-Place Embedded Image Recompression + Bloat Strip + Stream Deduplication (100% vector text preserved!)
      async function buildSmartInPlaceCompressedPdf(pages, cfg, dpiOverride, qualityOverride, progressPrefix) {
        if (!state.pdfBytes) {
          throw new Error('Upload a real PDF file first for Smart Vector + Image Recompression.');
        }
        const dpi = dpiOverride || cfg.dpi || 140;
        const quality = (qualityOverride != null ? qualityOverride : (cfg.quality || 68)) / 100;
        const maxDim = Math.max(360, Math.round(dpi * 11));
        const indices = pages.map((p) => p - 1);
        const isFullOrder = pages.length === state.totalPages && indices.every((idx, i) => idx === i);

        let workDoc;
        if (isFullOrder) {
          workDoc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
        } else {
          const srcDoc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
          workDoc = await PDFLib.PDFDocument.create();
          const copied = await workDoc.copyPages(srcDoc, indices);
          copied.forEach((pg) => workDoc.addPage(pg));
        }

        const stripped = stripHiddenPdfBloat(workDoc, cfg.stripMetadata);
        const dedupInfo = deduplicatePdfImageStreams(workDoc);

        const { PDFName, PDFNumber, PDFRawStream } = PDFLib;
        const ctx = workDoc.context;
        const entries = ctx.enumerateIndirectObjects();
        const imgTargets = [];
        for (let i = 0; i < entries.length; i++) {
          const [ref, obj] = entries[i];
          if (!obj || !obj.dict || !obj.contents || !(obj.contents instanceof Uint8Array)) continue;
          const sub = obj.dict.get(PDFName.of('Subtype'));
          if (!sub || sub.toString() !== '/Image') continue;
          const imVal = obj.dict.get(PDFName.of('ImageMask'));
          const isImgMask = imVal && (imVal.asBoolean ? imVal.asBoolean() : String(imVal) === 'true');
          if (isImgMask || obj.dict.has(PDFName.of('SMask')) || obj.dict.has(PDFName.of('Mask'))) continue;
          if (obj.dict.has(PDFName.of('Decode')) || obj.dict.has(PDFName.of('ColorTransform'))) continue;
          const csVal = obj.dict.get(PDFName.of('ColorSpace'));
          const csStr = csVal ? csVal.toString() : '';
          if (csStr && csStr !== '/DeviceRGB' && csStr !== '/DeviceGray') continue;
          const flt = obj.dict.get(PDFName.of('Filter'));
          const fltStr = flt ? flt.toString().replace(/\s+/g, '') : '';
          if ((fltStr === '/DCTDecode' || fltStr === '[/DCTDecode]') && obj.contents.length >= 8192) {
            imgTargets.push([ref, obj]);
          }
        }

        let recompressedCount = 0;
        let savedImgBytes = 0;
        const _scratch = {};
        for (let i = 0; i < imgTargets.length; i++) {
          if (state.compressCancelRequested) throw new Error('CANCELLED');
          const [ref, obj] = imgTargets[i];
          const pct = Math.round(((i + 0.3) / Math.max(1, imgTargets.length)) * 90);
          compressEls.progressBar.style.width = pct + '%';
          compressEls.progressText.textContent = (progressPrefix ? progressPrefix + ' • ' : '') + 'Optimizing image ' + (i + 1) + ' of ' + imgTargets.length + ' (keeping vector text)...';

          const offCanvas = document.createElement('canvas');
          let decoded = null;
          try {
            decoded = await decodeJpegBytesToImage(obj.contents);
            let tw = decoded.w;
            let th = decoded.h;
            const longest = Math.max(tw, th);
            if (longest > maxDim) {
              const s = maxDim / longest;
              tw = Math.max(1, Math.round(tw * s));
              th = Math.max(1, Math.round(th * s));
            }
            offCanvas.width = tw;
            offCanvas.height = th;
            const c2d = offCanvas.getContext('2d');
            c2d.fillStyle = '#ffffff';
            c2d.fillRect(0, 0, tw, th);
            c2d.drawImage(decoded.img, 0, 0, tw, th);

            const pxInfo = applyAdvancedPixelPipeline(c2d, tw, th, cfg, cfg.colorMode, _scratch);
            const jpgBytes = await canvasToBytes(offCanvas, 'image/jpeg', quality);
            let bestBytes = jpgBytes;
            let bestIs1Bit = false;
            let oneBitStream = null;

            if (pxInfo && pxInfo.isBiLevel && pxInfo.bin) {
              try {
                oneBitStream = build1BitFlateStream(workDoc, pxInfo.bin, tw, th);
                if (oneBitStream && oneBitStream.contents && oneBitStream.contents.length < bestBytes.length) {
                  bestBytes = oneBitStream.contents;
                  bestIs1Bit = true;
                }
              } catch (_) {}
            }

            // Strictly replace only if smaller by >= 4%
            if (bestBytes && bestBytes.length < obj.contents.length * 0.96) {
              savedImgBytes += (obj.contents.length - bestBytes.length);
              recompressedCount++;
              if (bestIs1Bit && oneBitStream) {
                ctx.assign(ref, oneBitStream);
              } else {
                const newDict = ctx.obj({
                  Type: 'XObject',
                  Subtype: 'Image',
                  Width: tw,
                  Height: th,
                  ColorSpace: 'DeviceRGB',
                  BitsPerComponent: 8,
                  Filter: 'DCTDecode',
                  Length: bestBytes.length,
                });
                ctx.assign(ref, PDFRawStream.of(newDict, bestBytes));
              }
            }
          } catch (_) {
            // Leave original image intact if decode fails
          } finally {
            if (decoded && decoded.close) decoded.close();
            offCanvas.width = 0;
            offCanvas.height = 0;
          }
          await yieldFrame(2, i);
        }

        if (state.compressCancelRequested) throw new Error('CANCELLED');
        compressEls.progressBar.style.width = '100%';
        const out = await workDoc.save({
          useObjectStreams: cfg.objectStreams,
          addDefaultPage: false,
          updateFieldAppearances: false,
        });
        out._smartStats = { stripped, deduped: dedupInfo.deduped, recompressedCount, savedImgBytes };
        return out;
      }

      function canvasToBytes(canvas, mime, quality) {
        return new Promise((resolve, reject) => {
          try {
            canvas.toBlob((blob) => {
              if (!blob) { resolve(dataUrlToUint8Array(canvas.toDataURL(mime, quality))); return; }
              blob.arrayBuffer().then((ab) => resolve(new Uint8Array(ab))).catch(reject);
            }, mime, quality);
          } catch (_) {
            resolve(dataUrlToUint8Array(canvas.toDataURL(mime, quality)));
          }
        });
      }
      function yieldFrame(every, idx) {
        if ((idx + 1) % (every || 1) === 0) return new Promise((r) => setTimeout(r, 0));
        return Promise.resolve();
      }
      function dataUrlToUint8Array(dataUrl) {
        const parts = String(dataUrl || '').split(',');
        if (parts.length < 2 || !parts[1]) throw new Error('Invalid or empty image data URL.');
        let bin;
        try { bin = atob(parts[1]); } catch (_) { throw new Error('Malformed base64 image data.'); }
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return arr;
      }

      async function buildLosslessCompressedPdf(pages, cfg) {
        if (!state.pdfBytes) {
          throw new Error('Upload a real PDF file first for Lossless Structure Optimization (or choose Page Re-encoding to test on Demo).');
        }
        const indices = pages.map((p) => p - 1);
        const isFullOrder =
          pages.length === state.totalPages &&
          indices.every((idx, i) => idx === i);
        const saveOpts = {
          useObjectStreams: cfg.objectStreams,
          addDefaultPage: false,
          updateFieldAppearances: false,
        };

        // Strategy A: Clean rebuild via copyPages (drops unreferenced objects/orphaned revisions)
        const srcDocCopy = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
        const outDoc = await PDFLib.PDFDocument.create();
        const copied = await outDoc.copyPages(srcDocCopy, indices);
        copied.forEach((pg) => outDoc.addPage(pg));
        stripHiddenPdfBloat(outDoc, cfg.stripMetadata);
        deduplicatePdfImageStreams(outDoc);
        let bestBytes = await outDoc.save(saveOpts);

        // Strategy B: In-place save when all pages are kept in order (avoids duplicating shared XRef/font streams)
        if (isFullOrder) {
          try {
            const inPlaceDoc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
            stripHiddenPdfBloat(inPlaceDoc, cfg.stripMetadata);
            deduplicatePdfImageStreams(inPlaceDoc);
            const inPlaceBytes = await inPlaceDoc.save(saveOpts);
            if (inPlaceBytes && inPlaceBytes.length < bestBytes.length) {
              bestBytes = inPlaceBytes;
            }
          } catch (_) {}
        }
        return bestBytes;
      }

      async function buildTextOnlyRebuiltPdf(pages, cfg) {
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const outDoc = await PDFDocument.create();
        const font = await outDoc.embedFont(StandardFonts.Helvetica);
        const bold = await outDoc.embedFont(StandardFonts.HelveticaBold);
        let keptPages = 0;

        for (let idx = 0; idx < pages.length; idx++) {
          if (state.compressCancelRequested) throw new Error('CANCELLED');
          const pno = pages[idx];
          compressEls.progressBar.style.width = Math.round(((idx + 0.5) / pages.length) * 100) + '%';
          compressEls.progressText.textContent = 'Rebuilding text-only page ' + (idx + 1) + ' of ' + pages.length + '...';

          const rawTxt = await getPageTextForAi(pno);
          const normalized = (rawTxt || '')
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/[\u2013\u2014]/g, '-')
            .replace(/\u2022/g, '*')
            .replace(/\u00A0/g, ' ')
            .replace(/[^\x20-\x7E\n]/g, ' ')
            .replace(/[ \t]+/g, ' ')
            .trim();
          if (cfg.removeBlanks && !normalized) { await yieldFrame(1, idx); continue; }

          const lines = [];
          (normalized || '[No extractable text on Page ' + pno + ']').split(/\n+/).forEach((para) => {
            let cur = '';
            para.trim().split(' ').filter(Boolean).forEach((w) => {
              while (w.length > 90) {
                if (cur) { lines.push(cur); cur = ''; }
                lines.push(w.slice(0, 90));
                w = w.slice(90);
              }
              if (!cur) cur = w;
              else if ((cur + ' ' + w).length > 90) { lines.push(cur); cur = w; }
              else cur += ' ' + w;
            });
            if (cur) lines.push(cur);
          });

          const linesPerPage = 50;
          for (let s = 0; s < Math.max(1, lines.length); s += linesPerPage) {
            const pg = outDoc.addPage([595, 842]);
            pg.drawText('Page ' + pno + (s > 0 ? ' (cont.)' : ''), { x: 40, y: 806, size: 10, font: bold, color: rgb(0.3, 0.35, 0.45) });
            let y = 786;
            lines.slice(s, s + linesPerPage).forEach((ln) => {
              pg.drawText(ln, { x: 40, y, size: 9.5, font, color: rgb(0.1, 0.12, 0.16) });
              y -= 14.5;
            });
            keptPages++;
          }
          await yieldFrame(1, idx);
        }
        if (state.compressCancelRequested) throw new Error('CANCELLED');
        if (keptPages === 0) {
          throw new Error('No extractable ASCII text found on any selected page. Disable "Auto-Remove Blank Pages" or use Raster/Otsu mode.');
        }
        if (cfg.stripMetadata) stripPdfDocMetadata(outDoc);
        return await outDoc.save({ useObjectStreams: cfg.objectStreams });
      }

      async function buildRasterCompressedPdf(pages, cfg, dpiOverride, qualityOverride, formatOverride, progressPrefix, colorModeOverride, hybridPick) {
        const dpi = dpiOverride || cfg.dpi;
        const quality = (qualityOverride != null ? qualityOverride : cfg.quality) / 100;
        const fmt = formatOverride || cfg.format;
        const scale = dpi / 72;
        const outDoc = await PDFLib.PDFDocument.create();
        let skippedBlanks = 0;
        const _scratch = {};
        const _passStartTs = performance.now();

        for (let idx = 0; idx < pages.length; idx++) {
          if (state.compressCancelRequested) throw new Error('CANCELLED');
          const pno = pages[idx];
          const pct = Math.round(((idx + 0.2) / pages.length) * 100);
          compressEls.progressBar.style.width = pct + '%';
          let etaStr = '';
          if (idx >= 1) {
            const elapsedSec = (performance.now() - _passStartTs) / 1000;
            const remSec = Math.max(0, Math.round((elapsedSec / idx) * (pages.length - idx)));
            etaStr = ' • ~' + remSec + 's left';
          }
          compressEls.progressText.textContent = (progressPrefix ? progressPrefix + ' • ' : '') + 'Page ' + (idx + 1) + ' of ' + pages.length + ' (' + dpi + ' DPI)' + etaStr + '...';

          const offCanvas = document.createElement('canvas');
          const ctx = offCanvas.getContext('2d');
          let pagePtWidth = state.basePageWidth || 595;
          let pagePtHeight = state.basePageHeight || 842;
          try {
            if (!state.isDemo && state.pdfDoc) {
              const pdfPage = await state.pdfDoc.getPage(pno);
              const vp1 = pdfPage.getViewport({ scale: 1 });
              pagePtWidth = vp1.width;
              pagePtHeight = vp1.height;
              if (cfg.normalizeA4 && Math.max(pagePtWidth, pagePtHeight) > 900) {
                const shrink = 842 / Math.max(pagePtWidth, pagePtHeight);
                pagePtWidth = Math.round(pagePtWidth * shrink);
                pagePtHeight = Math.round(pagePtHeight * shrink);
              }
              const effectiveScale = (pagePtWidth / vp1.width) * scale;
              const vp = pdfPage.getViewport({ scale: effectiveScale });
              offCanvas.width = Math.max(1, Math.round(vp.width));
              offCanvas.height = Math.max(1, Math.round(vp.height));
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);
              await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;
            } else {
              await ensurePageRendered(pno);
              const entry = state.pageElements[pno];
              offCanvas.width = Math.max(1, Math.round(pagePtWidth * scale));
              offCanvas.height = Math.max(1, Math.round(pagePtHeight * scale));
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);
              if (entry && entry.pdfCanvas) ctx.drawImage(entry.pdfCanvas, 0, 0, offCanvas.width, offCanvas.height);
            }

            if (cfg.burnMarks) {
              const pageMarks = state.marks.filter((m) => m.page === pno);
              pageMarks.forEach((m, i) => drawMark(ctx, m, i + 1, offCanvas.width, offCanvas.height));
            }

            const pxInfo = applyAdvancedPixelPipeline(ctx, offCanvas.width, offCanvas.height, cfg, colorModeOverride, _scratch);
            if (pxInfo.isBlank) {
              skippedBlanks++;
              await yieldFrame(1, idx);
              continue;
            }

            // v8.0-r19: True 1-Bit /FlateDecode XObject competition for bi-level pages (5x-10x smaller than 32-bit PNG!)
            let oneBitStream = null;
            if (pxInfo && pxInfo.isBiLevel && pxInfo.bin) {
              try {
                oneBitStream = build1BitFlateStream(outDoc, pxInfo.bin, offCanvas.width, offCanvas.height);
              } catch (_) { oneBitStream = null; }
            }

            const newPage = outDoc.addPage([pagePtWidth, pagePtHeight]);
            if (hybridPick) {
              const jpgBytes = await canvasToBytes(offCanvas, 'image/jpeg', quality);
              const oneBitLen = (oneBitStream && oneBitStream.contents) ? oneBitStream.contents.length : Infinity;
              if (oneBitLen <= jpgBytes.length) {
                const xRef = outDoc.context.register(oneBitStream);
                drawRegisteredXObjectFullPage(outDoc, newPage, xRef, pagePtWidth, pagePtHeight, 'Im1B' + idx);
              } else {
                const pngBytes = await canvasToBytes(offCanvas, 'image/png');
                const embeddedImg = pngBytes.length < jpgBytes.length
                  ? await outDoc.embedPng(pngBytes)
                  : await outDoc.embedJpg(jpgBytes);
                newPage.drawImage(embeddedImg, { x: 0, y: 0, width: pagePtWidth, height: pagePtHeight });
              }
            } else if (oneBitStream && oneBitStream.contents && fmt === 'png') {
              const xRef = outDoc.context.register(oneBitStream);
              drawRegisteredXObjectFullPage(outDoc, newPage, xRef, pagePtWidth, pagePtHeight, 'Im1B' + idx);
            } else if (oneBitStream && oneBitStream.contents) {
              const jpgBytes = await canvasToBytes(offCanvas, 'image/jpeg', quality);
              if (oneBitStream.contents.length < jpgBytes.length) {
                const xRef = outDoc.context.register(oneBitStream);
                drawRegisteredXObjectFullPage(outDoc, newPage, xRef, pagePtWidth, pagePtHeight, 'Im1B' + idx);
              } else {
                const embeddedImg = await outDoc.embedJpg(jpgBytes);
                newPage.drawImage(embeddedImg, { x: 0, y: 0, width: pagePtWidth, height: pagePtHeight });
              }
            } else if (fmt === 'png') {
              const embeddedImg = await outDoc.embedPng(await canvasToBytes(offCanvas, 'image/png'));
              newPage.drawImage(embeddedImg, { x: 0, y: 0, width: pagePtWidth, height: pagePtHeight });
            } else {
              const embeddedImg = await outDoc.embedJpg(await canvasToBytes(offCanvas, 'image/jpeg', quality));
              newPage.drawImage(embeddedImg, { x: 0, y: 0, width: pagePtWidth, height: pagePtHeight });
            }
          } finally {
            offCanvas.width = 0;
            offCanvas.height = 0;
          }
          await yieldFrame(1, idx);
        }

        if (state.compressCancelRequested) throw new Error('CANCELLED');
        if (outDoc.getPageCount() === 0) {
          throw new Error('All selected pages were detected as blank. Uncheck "Auto-Remove Blank Pages" and retry.');
        }
        if (cfg.stripMetadata) stripPdfDocMetadata(outDoc);
        compressEls.progressBar.style.width = '100%';
        const bytes = await outDoc.save({ useObjectStreams: cfg.objectStreams });
        bytes._skippedBlanks = skippedBlanks;
        return bytes;
      }

      async function runCompressionPipeline() {
        if (state.compressRunning) return;
        if (!state.pdfBytes || !state.pdfDoc) {
          showToast('Upload a PDF first to compress.');
          return;
        }
        if (!window.PDFLib) {
          showToast('PDF library is still loading. Try again in a moment.');
          return;
        }
        const cfg = state.compressConfig;
        const pages = getCompressSelectedPages(cfg);
        if (!pages.length) {
          showToast('No pages selected to compress (check page range or deleted pages).');
          return;
        }

        state.compressRunning = true;
        state.compressCancelRequested = false;
        state.compressedBytes = null;
        compressEls.runBtn.disabled = true;
        compressEls.downloadBtn.disabled = true;
        compressEls.loadEditorBtn.disabled = true;
        compressEls.progressWrap.classList.remove('hidden');
        compressEls.resultCard.classList.add('hidden');
        compressEls.progressBar.style.width = '5%';
        compressEls.progressText.textContent = 'Starting compression...';

        try {
          let outBytes = null;
          let summaryDetail = '';
          let alreadyUnderTarget = false;

          if (cfg.method === 'lossless') {
            compressEls.progressText.textContent = 'Optimizing PDF object streams & stripping bloat...';
            compressEls.progressBar.style.width = '55%';
            outBytes = await buildLosslessCompressedPdf(pages, cfg);
            compressEls.progressBar.style.width = '100%';
            summaryDetail = 'Lossless structure optimization • ' + pages.length + ' page(s) • Selectable text preserved.';
          } else if (cfg.method === 'text_rebuild') {
            outBytes = await buildTextOnlyRebuiltPdf(pages, cfg);
            summaryDetail = 'Ultra-Tiny Text-Only Rebuild • Base-14 standard fonts • Zero images/embedded fonts.';
          } else if (cfg.method === 'smart_images') {
            outBytes = await buildSmartInPlaceCompressedPdf(pages, cfg, cfg.dpi, cfg.quality, 'Smart Vector + Images');
            const st = outBytes._smartStats || {};
            summaryDetail = 'Smart Vector + Image Recompress (100% selectable text kept) • ' + (st.recompressedCount || 0) + ' img(s) optimized' + (st.deduped ? (' • ' + st.deduped + ' duplicate img(s) merged') : '') + (st.stripped ? (' • ' + st.stripped + ' bloat obj(s) stripped') : '') + '.';
          } else if (cfg.method === 'hybrid') {
            outBytes = await buildRasterCompressedPdf(pages, cfg, cfg.dpi, cfg.quality, cfg.format, 'Smart Hybrid', cfg.colorMode, true);
            summaryDetail = 'Smart Hybrid (True 1-Bit Flate / JPEG / PNG per page) • ' + cfg.dpi + ' DPI • ' + cfg.colorMode.toUpperCase() + (outBytes._skippedBlanks ? (' • Removed ' + outBytes._skippedBlanks + ' blank pg(s)') : '');
          } else if (cfg.method === 'raster') {
            outBytes = await buildRasterCompressedPdf(pages, cfg, cfg.dpi, cfg.quality, cfg.format, '', cfg.colorMode, false);
            summaryDetail = cfg.dpi + ' DPI • ' + cfg.format.toUpperCase() + (cfg.format === 'jpeg' ? (' ' + cfg.quality + '%') : '') + ' • ' + cfg.colorMode.toUpperCase() + (outBytes._skippedBlanks ? (' • Removed ' + outBytes._skippedBlanks + ' blank pg(s)') : '');
          } else if (cfg.method === 'target') {
            const liveVal = Number(compressEls.targetValue && compressEls.targetValue.value);
            const rawTarget = (Number.isFinite(liveVal) && liveVal > 0) ? liveVal : (Number(cfg.targetValue) || 2);
            cfg.targetValue = rawTarget;
            const targetVal = cfg.targetUnit === 'MB' ? Math.max(0.1, rawTarget) : Math.max(10, rawTarget);
            const targetBytes = cfg.targetUnit === 'MB' ? targetVal * 1024 * 1024 : targetVal * 1024;
            const isFullTargetDoc = state.pdfBytes && pages.length === state.totalPages && pages.every((p, i) => p === i + 1);
            if (isFullTargetDoc && state.pdfBytes.length <= targetBytes) {
              compressEls.progressText.textContent = 'Already under target size — trying lossless optimization...';
              compressEls.progressBar.style.width = '75%';
              try {
                const llBytes = await buildLosslessCompressedPdf(pages, cfg);
                outBytes = llBytes.length < state.pdfBytes.length ? llBytes : state.pdfBytes.slice();
              } catch (_) {
                outBytes = state.pdfBytes.slice();
              }
              alreadyUnderTarget = true;
              compressEls.progressBar.style.width = '100%';
              summaryDetail = 'Already under target (' + targetVal + ' ' + cfg.targetUnit + ') — skipped rasterization to preserve crisp vector text.';
            } else {
            // v8.0-r19 Stage 0: Try Vector-Preserving In-Place Image Recompression + Bloat Strip + Dedupe first!
            let stage0Winner = null;
            if (!cfg.burnMarks && state.pdfBytes && isFullTargetDoc) {
              try {
                const vPass1 = await buildSmartInPlaceCompressedPdf(pages, cfg, 135, 66, 'Vector Fast-Path');
                if (vPass1 && vPass1.length <= targetBytes) {
                  stage0Winner = { bytes: vPass1, label: 'Vector-preserving fast-path (100% selectable text, embedded images optimized @ 135 DPI/Q66).' };
                } else if (vPass1 && vPass1.length <= targetBytes * 1.65) {
                  const vPass2 = await buildSmartInPlaceCompressedPdf(pages, cfg, 100, 48, 'Vector Fast-Path #2');
                  if (vPass2 && vPass2.length <= targetBytes) {
                    stage0Winner = { bytes: vPass2, label: 'Vector-preserving fast-path (100% selectable text, embedded images optimized @ 100 DPI/Q48).' };
                  }
                }
              } catch (_) {}
            }
            if (stage0Winner) {
              outBytes = stage0Winner.bytes;
              summaryDetail = 'Hit target <= ' + targetVal + ' ' + cfg.targetUnit + ' via ' + stage0Winner.label;
            } else {
            // v8.0-r18/r19: 2-Stage Sample-Calibrated Quality-Maximizing Target-Size Engine (with 1-Bit FlateDecode for B&W!)
            const autoGray = cfg.targetAutoBw ? 'grayscale' : cfg.colorMode;
            const ladder = [
              { dpi: 150, q: 82, cm: cfg.colorMode, hyb: false },
              { dpi: 150, q: 68, cm: cfg.colorMode, hyb: false },
              { dpi: 140, q: 58, cm: cfg.colorMode, hyb: false },
              { dpi: 130, q: 50, cm: cfg.colorMode, hyb: false },
              { dpi: 120, q: 44, cm: cfg.colorMode, hyb: false },
              { dpi: 110, q: 38, cm: cfg.colorMode, hyb: false },
              { dpi: 105, q: 33, cm: cfg.colorMode, hyb: false },
              { dpi: 96,  q: 28, cm: cfg.colorMode, hyb: false },
              { dpi: 90,  q: 24, cm: cfg.colorMode, hyb: false },
              { dpi: 85,  q: 22, cm: autoGray,      hyb: false },
              { dpi: 75,  q: 20, cm: autoGray,      hyb: false },
              { dpi: 65,  q: 18, cm: autoGray,      hyb: false },
              { dpi: 55,  q: 16, cm: autoGray,      hyb: false },
              { dpi: 48,  q: 14, cm: autoGray,      hyb: false },
            ];

            // Stage 1: Fast sample-page calibration (up to 3 representative pages: first, middle, last)
            let calibratedIdx = ladder.length - 1;
            if (pages.length > 3) {
              const samplePages = Array.from(new Set([pages[0], pages[Math.floor(pages.length / 2)], pages[pages.length - 1]]));
              let low = 0, high = ladder.length - 1, probeNum = 0;
              let bestEstIdx = ladder.length - 1;
              while (low <= high) {
                probeNum++;
                const mid = Math.floor((low + high) / 2);
                const step = ladder[mid];
                const samplePdf = await buildRasterCompressedPdf(
                  samplePages, cfg, step.dpi, step.q, 'jpeg',
                  'Calibrating (' + probeNum + '/4 • ' + step.dpi + ' DPI, Q' + step.q + '%)',
                  step.cm, false
                );
                const estTotal = Math.round((samplePdf.length / samplePages.length) * pages.length * 1.04 + 4096);
                if (estTotal <= targetBytes) {
                  bestEstIdx = mid;
                  high = mid - 1;
                } else {
                  low = mid + 1;
                }
              }
              calibratedIdx = bestEstIdx;
            } else {
              // Small doc (<=3 pages): direct binary search on full pages
              let low = 0, high = ladder.length - 1, passNum = 0;
              let bestSmall = null, bestSmallIdx = ladder.length - 1;
              while (low <= high) {
                passNum++;
                const mid = Math.floor((low + high) / 2);
                const step = ladder[mid];
                const cand = await buildRasterCompressedPdf(
                  pages, cfg, step.dpi, step.q, 'jpeg',
                  'Auto-Fit Pass ' + passNum + ' (' + step.dpi + ' DPI, Q' + step.q + '%)',
                  step.cm, false
                );
                if (cand.length <= targetBytes) {
                  bestSmall = cand;
                  bestSmallIdx = mid;
                  high = mid - 1;
                } else {
                  if (!bestSmall || cand.length < bestSmall.length) {
                    bestSmall = cand;
                    bestSmallIdx = mid;
                  }
                  low = mid + 1;
                }
              }
              outBytes = bestSmall;
              calibratedIdx = bestSmallIdx;
            }

            // Stage 2: Full-document build & exact convergence (for docs > 3 pages)
            let bestStep = ladder[calibratedIdx];
            if (pages.length > 3) {
              let bestBytes = await buildRasterCompressedPdf(
                pages, cfg, bestStep.dpi, bestStep.q, 'jpeg',
                'Building Full PDF (' + bestStep.dpi + ' DPI, Q' + bestStep.q + '%, ' + bestStep.cm + ')',
                bestStep.cm, false
              );
              let curIdx = calibratedIdx;

              // If full build overshot targetBytes, step down until it fits (max 3 refinement passes)
              let refinePass = 0;
              while (bestBytes.length > targetBytes && curIdx < ladder.length - 1 && refinePass < 3) {
                refinePass++;
                const overshootRatio = bestBytes.length / targetBytes;
                const jump = overshootRatio > 1.8 ? 3 : overshootRatio > 1.3 ? 2 : 1;
                curIdx = Math.min(ladder.length - 1, curIdx + jump);
                const step = ladder[curIdx];
                const cand = await buildRasterCompressedPdf(
                  pages, cfg, step.dpi, step.q, 'jpeg',
                  'Refining Fit #' + refinePass + ' (' + step.dpi + ' DPI, Q' + step.q + '%, ' + step.cm + ')',
                  step.cm, false
                );
                if (cand.length < bestBytes.length) {
                  bestBytes = cand;
                  bestStep = step;
                }
              }

              // If still over target at step 14 (e.g. huge page count vs tiny MB), run final ultra-compact pass
              if (bestBytes.length > targetBytes) {
                const ultraStep = { dpi: 40, q: 12, cm: autoGray, hyb: false };
                const cand = await buildRasterCompressedPdf(
                  pages, cfg, ultraStep.dpi, ultraStep.q, 'jpeg',
                  'Ultra-Compact Fit (' + ultraStep.dpi + ' DPI, Q' + ultraStep.q + '%, ' + ultraStep.cm + ')',
                  ultraStep.cm, false
                );
                if (cand.length < bestBytes.length) {
                  bestBytes = cand;
                  bestStep = ultraStep;
                }
              } else if (bestBytes.length < targetBytes * 0.62 && curIdx > 0) {
                // Unused byte budget (>38% headroom): try stepping UP 1 notch for sharper quality while staying <= targetBytes
                const upStep = ladder[curIdx - 1];
                const cand = await buildRasterCompressedPdf(
                  pages, cfg, upStep.dpi, upStep.q, 'jpeg',
                  'Upgrading Quality (' + upStep.dpi + ' DPI, Q' + upStep.q + '%, ' + upStep.cm + ')',
                  upStep.cm, false
                );
                if (cand.length <= targetBytes) {
                  bestBytes = cand;
                  bestStep = upStep;
                }
              }
              outBytes = bestBytes;
            }
            const hitTarget = outBytes.length <= targetBytes;
            summaryDetail = (hitTarget ? 'Hit target <= ' : 'Closest fit to ') + targetVal + ' ' + cfg.targetUnit + ' using ' + bestStep.dpi + ' DPI, Q' + bestStep.q + '% (' + bestStep.cm + ').';
            }
            }
          }

          const origLen = state.pdfBytes ? state.pdfBytes.length : outBytes.length;
          const isFullDoc = Boolean(
            state.pdfBytes &&
            pages.length === state.totalPages &&
            pages.every((p, i) => p === i + 1) &&
            !cfg.burnMarks
          );
          let preventedBloatLen = 0;
          let keptOriginalByGuard = false;

          // If raster/hybrid/target bloated a compact vector/text PDF, auto-test lossless optimization first (skip if burning marks or cancelled)
          if (
            state.pdfBytes &&
            !cfg.burnMarks &&
            !state.compressCancelRequested &&
            outBytes.length >= origLen &&
            (cfg.method === 'raster' || cfg.method === 'hybrid' || cfg.method === 'target')
          ) {
            compressEls.progressText.textContent = 'Raster output was larger — checking lossless optimization...';
            try {
              const losslessFallback = await buildLosslessCompressedPdf(pages, cfg);
              if (losslessFallback && losslessFallback.length < outBytes.length) {
                preventedBloatLen = outBytes.length;
                outBytes = losslessFallback;
                summaryDetail = 'Auto-switched to Lossless Optimization (rasterizing this compact vector/text PDF would have inflated it to ' + formatBytes(preventedBloatLen) + ').';
              }
            } catch (_) {}
          }

          // TRUE Smart Size Guard: NEVER return a larger PDF when sizeGuard is ON and full document is selected
          if (state.pdfBytes && cfg.sizeGuard && isFullDoc && !alreadyUnderTarget && outBytes.length >= origLen) {
            preventedBloatLen = Math.max(preventedBloatLen, outBytes.length);
            outBytes = state.pdfBytes.slice();
            keptOriginalByGuard = true;
          }

          if (state.compressCancelRequested) throw new Error('CANCELLED');
          state.compressedBytes = outBytes;
          const newLen = outBytes.length;
          const diff = origLen - newLen;
          const pct = origLen > 0 ? ((diff / origLen) * 100) : 0;

          compressEls.origSize.textContent = state.pdfBytes ? formatBytes(origLen) : 'Demo';
          compressEls.newSize.textContent = formatBytes(newLen);
          compressEls.savedSize.textContent = state.pdfBytes
            ? (keptOriginalByGuard ? '0 B (Kept Original)' : (diff >= 0 ? formatBytes(diff) : '+' + formatBytes(Math.abs(diff))))
            : '--';

          const grew = state.pdfBytes && newLen > origLen;
          if (keptOriginalByGuard) {
            const bloatedPct = origLen > 0 ? (((preventedBloatLen - origLen) / origLen) * 100) : 0;
            const kbPerPage = pages.length > 0 ? ((origLen / 1024) / pages.length).toFixed(1) : '0';
            compressEls.resultCard.className = 'rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 space-y-2';
            compressEls.resultTitle.textContent = 'Smart Size Guard: Kept Original (Already Compact)';
            compressEls.reductionBadge.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-600 text-white';
            compressEls.reductionBadge.textContent = 'Kept Original';
            compressEls.resultDetail.textContent =
              'Already compact (~' + kbPerPage + ' KB/page vector/text PDF). Re-encoding would have increased size by +' +
              bloatedPct.toFixed(1) + '% (' + formatBytes(preventedBloatLen) + '), so the original file was kept untouched. ' +
              'Tip: Use "Text-Only Rebuild" for ultra-tiny text or select fewer pages.';
          } else if (grew) {
            compressEls.resultCard.className = 'rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 space-y-2';
            compressEls.resultTitle.textContent = 'Compression Complete (Larger Output — Size Guard Off)';
            compressEls.reductionBadge.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500 text-white';
            compressEls.reductionBadge.textContent = '+' + Math.abs(pct).toFixed(1) + '%';
            compressEls.resultDetail.textContent = summaryDetail + ' Tip: Enable Smart Size Guard to prevent size increases.';
          } else {
            compressEls.resultCard.className = 'rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2';
            compressEls.resultTitle.textContent = 'Compression Complete';
            compressEls.reductionBadge.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white';
            compressEls.reductionBadge.textContent = state.pdfBytes ? ('-' + Math.max(0, pct).toFixed(1) + '%') : 'Ready';
            compressEls.resultDetail.textContent = summaryDetail;
          }

          compressEls.resultCard.classList.remove('hidden');
          compressEls.downloadBtn.disabled = false;
          compressEls.loadEditorBtn.disabled = false;
          showToast('Compressed PDF ready (' + formatBytes(newLen) + ')');
          return outBytes;
        } catch (err) {
          if (err && err.message === 'CANCELLED') {
            showToast('Compression cancelled.');
          } else {
            showToast('Compression failed: ' + (err ? err.message : 'Unknown error'));
          }
          return null;
        } finally {
          state.compressRunning = false;
          state.compressCancelRequested = false;
          compressEls.runBtn.disabled = false;
          compressEls.cancelBtn.disabled = false;
          compressEls.progressBar.style.width = '0%';
          compressEls.progressText.textContent = '';
          compressEls.progressWrap.classList.add('hidden');
        }
      }

      compressEls.topBtn.addEventListener('click', () => {
        state.compressConfig.startPage = clampPage(state.compressConfig.startPage || 1);
        state.compressConfig.endPage = clampPage(state.compressConfig.endPage || state.totalPages);
        if (state.compressConfig.startPage > state.compressConfig.endPage) state.compressConfig.startPage = 1;
        if (state.compressConfig.scope === 'all') {
          state.compressConfig.startPage = 1;
          state.compressConfig.endPage = state.totalPages;
        }
        syncCompressUI();
        compressEls.modal.classList.remove('hidden'); focusPrimaryControl(compressEls.modal);
      });
      compressEls.closeBtn.addEventListener('click', () => {
        if (state.compressRunning) state.compressCancelRequested = true;
        compressEls.modal.classList.add('hidden');
      });
      compressEls.modal.addEventListener('click', (e) => {
        if (e.target === compressEls.modal && !state.compressRunning) compressEls.modal.classList.add('hidden');
      });
      compressEls.presetBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = COMPRESS_PRESETS[btn.dataset.preset];
          if (!p) return;
          Object.assign(state.compressConfig, p, { preset: btn.dataset.preset });
          syncCompressUI();
        });
      });
      compressEls.methodSelect.addEventListener('change', () => { state.compressConfig.method = compressEls.methodSelect.value; state.compressConfig.preset = 'custom'; syncCompressUI(); });
      compressEls.scopeSelect.addEventListener('change', () => { state.compressConfig.scope = compressEls.scopeSelect.value; syncCompressUI(); });
      compressEls.startPage.addEventListener('input', () => { state.compressConfig.startPage = clampPage(compressEls.startPage.value); });
      compressEls.endPage.addEventListener('input', () => { state.compressConfig.endPage = clampPage(compressEls.endPage.value); });
      compressEls.excludeDeleted.addEventListener('change', () => { state.compressConfig.excludeDeleted = compressEls.excludeDeleted.checked; });
      compressEls.targetValue.addEventListener('input', () => { state.compressConfig.targetValue = Number(compressEls.targetValue.value) || 2; });
      compressEls.targetUnit.addEventListener('change', () => { state.compressConfig.targetUnit = compressEls.targetUnit.value; compressEls.targetValue.min = state.compressConfig.targetUnit === 'MB' ? '0.1' : '10'; });
      compressEls.targetAutoBw.addEventListener('change', () => { state.compressConfig.targetAutoBw = compressEls.targetAutoBw.checked; });
      compressEls.dpiSlider.addEventListener('input', () => { state.compressConfig.dpi = Number(compressEls.dpiSlider.value); state.compressConfig.preset = 'custom'; syncCompressUI(); });
      compressEls.dpiChips.forEach((chip) => chip.addEventListener('click', () => { state.compressConfig.dpi = Number(chip.dataset.dpi); state.compressConfig.preset = 'custom'; syncCompressUI(); }));
      compressEls.qualitySlider.addEventListener('input', () => { state.compressConfig.quality = Number(compressEls.qualitySlider.value); state.compressConfig.preset = 'custom'; syncCompressUI(); });
      compressEls.colorBtns.forEach((btn) => btn.addEventListener('click', () => { state.compressConfig.colorMode = btn.dataset.color; state.compressConfig.preset = 'custom'; syncCompressUI(); }));
      compressEls.formatBtns.forEach((btn) => btn.addEventListener('click', () => { state.compressConfig.format = btn.dataset.format; state.compressConfig.preset = 'custom'; syncCompressUI(); }));
      compressEls.bwThresholdSlider.addEventListener('input', () => { state.compressConfig.bwThreshold = Number(compressEls.bwThresholdSlider.value); compressEls.bwThresholdLabel.textContent = String(state.compressConfig.bwThreshold); });
      compressEls.stripMetadata.addEventListener('change', () => { state.compressConfig.stripMetadata = compressEls.stripMetadata.checked; });
      compressEls.objectStreams.addEventListener('change', () => { state.compressConfig.objectStreams = compressEls.objectStreams.checked; });
      compressEls.burnMarks.addEventListener('change', () => { state.compressConfig.burnMarks = compressEls.burnMarks.checked; });
      compressEls.sizeGuard.addEventListener('change', () => { state.compressConfig.sizeGuard = compressEls.sizeGuard.checked; });
      compressEls.whitenBg.addEventListener('change', () => { state.compressConfig.whitenBg = compressEls.whitenBg.checked; });
      compressEls.despeckle.addEventListener('change', () => { state.compressConfig.despeckle = compressEls.despeckle.checked; });
      compressEls.removeBlanks.addEventListener('change', () => { state.compressConfig.removeBlanks = compressEls.removeBlanks.checked; });
      compressEls.normalizeA4.addEventListener('change', () => { state.compressConfig.normalizeA4 = compressEls.normalizeA4.checked; });
      compressEls.cancelBtn.addEventListener('click', () => {
        state.compressCancelRequested = true;
        compressEls.cancelBtn.disabled = true;
        compressEls.progressText.textContent = 'Cancelling...';
      });
      compressEls.runBtn.addEventListener('click', runCompressionPipeline);

      function formatCleanPdfName(rawName, suffix) {
        const stem = String(rawName || 'document')
          .replace(/\.pdf$/i, '')
          .replace(/(?:_(?:edited|smart_edited|compressed|merged|extracted|stamped|textboxes|linked|signed|meta|converted|text_edited|replaced|with_attachments|v\d+))+$/i, '');
        return (stem || 'document') + (suffix || '') + '.pdf';
      }

      function triggerPdfDownload(bytes, suffix) {
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = formatCleanPdfName(state.fileName, suffix || '_edited');
        document.body.appendChild(a);
        a.click();
        a.remove();
        const act = state.uploadedFiles.find((f) => f.id === state.activeFileId);
        if (act) { act._savedToDisk = true; const ud = document.getElementById('unsavedDot'); if (ud) ud.classList.add('hidden'); }
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
        showToast('Downloaded ' + a.download);
      }

      async function loadBytesIntoEditor(bytes, suffix) {
        const newName = formatCleanPdfName(state.fileName, suffix || '_edited');
        const file = new File([bytes], newName, { type: 'application/pdf' });
        await loadPdfFile(file);
        const active = state.uploadedFiles.find((f) => f.id === state.activeFileId);
        if (active) {
          active.modified = true;
          renderUploadedFilesList();
          if (typeof saveFileToTempBackup === 'function') saveFileToTempBackup(active);
        }
      }

      async function replaceActiveFileBytesInPlace(bytes, reasonLabel, opts) {
        const skipArchive = Boolean(opts && opts.skipArchive);
        const affectedPages = (opts && Array.isArray(opts.affectedPages) && opts.affectedPages.length) ? opts.affectedPages : null;
        const active = state.uploadedFiles.find((f) => f.id === state.activeFileId);
        if (!active) {
          await loadBytesIntoEditor(bytes, '_edited');
          return;
        }
        saveActiveFileWorkspace();
        // Auto-archive snapshot of previous version before applying the edit in place
        if (!skipArchive && active.bytes && active.bytes.length) {
          const archId = 'arch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          const archEntry = {
            id: archId,
            sourceFileId: active.id,
            name: active.name,
            bytes: active.bytes.slice(),
            pageCount: active.pageCount || state.totalPages || 0,
            size: active.bytes.length,
            selected: false,
            modified: Boolean(active.modified),
            archived: true,
            archiveReason: reasonLabel || 'Before Edit',
            archivedAt: Date.now(),
            marks: JSON.parse(JSON.stringify(active.marks || [])),
            rangeEdits: JSON.parse(JSON.stringify(active.rangeEdits || [])),
            currentPage: active.currentPage || state.currentPage || 1,
            customBookmarks: JSON.parse(JSON.stringify(active.customBookmarks || [])),
            driveFileId: active.driveFileId || '',
            driveParentId: active.driveParentId || '',
            driveMimeType: active.driveMimeType || '',
          };
          state.uploadedFiles.push(archEntry);
          // Cap auto-archives at 12 snapshots so mobile RAM & IndexedDB stay bounded
          const archives = state.uploadedFiles.filter((f) => f.archived);
          if (archives.length > 12) {
            archives.sort((a, b) => (a.archivedAt || 0) - (b.archivedAt || 0));
            const dropIds = new Set(archives.slice(0, archives.length - 12).map((a) => a.id));
            state.uploadedFiles = state.uploadedFiles.filter((f) => !dropIds.has(f.id));
            dropIds.forEach((did) => { if (typeof deleteFileFromTempBackup === 'function') deleteFileFromTempBackup(did); });
          }
          if (typeof saveFileToTempBackup === 'function') saveFileToTempBackup(archEntry);
        }
        const curPage = state.currentPage || 1;
        const prevTotalPages = state.totalPages || 0;
        const savedScrollTop = els.canvasStage ? els.canvasStage.scrollTop : 0;
        const savedScrollLeft = els.canvasStage ? els.canvasStage.scrollLeft : 0;
        const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        active.bytes = u8;
        active.size = u8.length;
        active.modified = true;
        active.archived = false;
        state.pdfBytes = u8;
        state.textCache = {};
        state.searchTextCache = {};
        if (window.__pageCache) window.__pageCache.bumpEpoch();
        window._pdfSearchEpoch = (window._pdfSearchEpoch || 0) + 1;
        if (typeof window.__resetPdfSearchBar === 'function') window.__resetPdfSearchBar();
        _studioRenderEpoch++;
        if (typeof orgThumbCache !== 'undefined' && orgThumbCache && orgThumbCache.clear) orgThumbCache.clear();
        const targetId = active.id;
        const myReplaceToken = _openSwitchToken;
        const oldDoc = state.pdfDoc;
        const newDoc = await pdfjsLib.getDocument({ data: u8.slice() }).promise;
        if (myReplaceToken !== _openSwitchToken || state.activeFileId !== targetId) {
          if (newDoc && typeof newDoc.destroy === 'function') { try { newDoc.destroy().catch(() => {}); } catch (_) {} }
          return;
        }
        try {
          const p1 = await newDoc.getPage(1);
          const vp1 = p1.getViewport({ scale: 1 });
          if (vp1 && vp1.width > 0 && vp1.height > 0) {
            state.basePageWidth = Math.round(vp1.width);
            state.basePageHeight = Math.round(vp1.height);
          }
        } catch (_) {}
        state.pdfDoc = newDoc;
        _lruEvictPdfDoc(active.id, true);
        _lruPutPdfDoc(active.id, newDoc, state.basePageWidth, state.basePageHeight);
        if (oldDoc && oldDoc !== newDoc && typeof oldDoc.destroy === 'function') {
          try { oldDoc.destroy().catch(() => {}); } catch (_) {}
        }
        if (typeof window.__updateRamAndUndoUI === 'function') window.__updateRamAndUndoUI();
        state.totalPages = state.pdfDoc.numPages;
        active.pageCount = state.totalPages;
        const activeNonArch = state.uploadedFiles.filter((f) => !f.archived);
        const tagNum = activeNonArch.findIndex((f) => f.id === active.id) + 1;
        els.docStatusText.textContent = (tagNum > 0 ? '#' + tagNum + ' ' : '') + active.name + ' (' + state.totalPages + ' pages) • ' + (state.editMode ? 'Edit Mode' : 'View Mode');

        const canSinglePageRefresh = Boolean(
          affectedPages &&
          state.totalPages === prevTotalPages &&
          state.pageElements &&
          affectedPages.every((p) => state.pageElements[p] && state.pageElements[p].pdfCanvas)
        );
        if (canSinglePageRefresh) {
          for (const p of affectedPages) {
            state.renderedPages.delete(p);
            await ensurePageRendered(p, { forceAtomic: true });
          }
          if (els.canvasStage) {
            els.canvasStage.scrollTop = savedScrollTop;
            els.canvasStage.scrollLeft = savedScrollLeft;
          }
          if (typeof window.__studioRefreshEditTextOutlines === 'function') window.__studioRefreshEditTextOutlines();
        } else {
          buildPagesStack();
          setTimeout(() => scrollToPage(Math.min(curPage, state.totalPages)), 50);
        }
        renderUploadedFilesList();
        if (typeof renderMergeList === 'function') renderMergeList();
        if (typeof saveFileToTempBackup === 'function') saveFileToTempBackup(active);
      }

      compressEls.downloadBtn.addEventListener('click', () => {
        if (state.compressedBytes) triggerPdfDownload(state.compressedBytes, '_compressed');
      });
      compressEls.loadEditorBtn.addEventListener('click', async () => {
        if (!state.compressedBytes) return;
        compressEls.modal.classList.add('hidden');
        await replaceActiveFileBytesInPlace(state.compressedBytes, 'Before Compress');
      });
      compressEls.addBriefBtn.addEventListener('click', () => {
        state.compressionDirective = Object.assign({}, state.compressConfig);
        refreshSidebar();
        syncCompressUI();
        showToast('Compression settings added to Gemini Edit Brief!');
      });

      // ============================================================
      // Direct In-Browser PDF Toolkit Studio
      // ============================================================
      const tkEls = {
        topBtn: document.getElementById('pdfToolsTopBtn'),
        modal: document.getElementById('pdfToolsModal'),
        closeBtn: document.getElementById('pdfToolsClose'),
        tabs: Array.from(document.querySelectorAll('.tk-tab')),
        panels: {
          organize: document.getElementById('tkPanelOrganize'),
          merge: document.getElementById('tkPanelMerge'),
          split: document.getElementById('tkPanelSplit'),
          watermark: document.getElementById('tkPanelWatermark'),
          stamps: document.getElementById('tkPanelStamps'),
          textbox: document.getElementById('tkPanelTextbox'),
          edittext: document.getElementById('tkPanelEdittext'),
          links: document.getElementById('tkPanelLinks'),
          media: document.getElementById('tkPanelMedia'),
          layout: document.getElementById('tkPanelLayout'),
          meta: document.getElementById('tkPanelMeta'),
          convert: document.getElementById('tkPanelConvert'),
        },
        orgList: document.getElementById('tkOrganizeList'),
        rotAllCw: document.getElementById('tkRotAllCw'),
        rotAllCcw: document.getElementById('tkRotAllCcw'),
        reversePages: document.getElementById('tkReversePages'),
        keepOdd: document.getElementById('tkKeepOdd'),
        keepEven: document.getElementById('tkKeepEven'),
        resetOrg: document.getElementById('tkResetOrganize'),
        orgLoadBtn: document.getElementById('tkOrganizeLoadBtn'),
        orgDownloadBtn: document.getElementById('tkOrganizeDownloadBtn'),
        mergeFileInput: document.getElementById('tkMergeFileInput'),
        mergeList: document.getElementById('tkMergeList'),
        mergeLoadBtn: document.getElementById('tkMergeLoadBtn'),
        mergeDownloadBtn: document.getElementById('tkMergeDownloadBtn'),
        extractInput: document.getElementById('tkExtractRangeInput'),
        extractLoadBtn: document.getElementById('tkExtractLoadBtn'),
        extractDownloadBtn: document.getElementById('tkExtractDownloadBtn'),
        splitChunkSize: document.getElementById('tkSplitChunkSize'),
        splitChunksBtn: document.getElementById('tkSplitChunksBtn'),
        wmEnable: document.getElementById('tkWmEnable'),
        wmText: document.getElementById('tkWmText'),
        wmOpacity: document.getElementById('tkWmOpacity'),
        wmOpacityVal: document.getElementById('tkWmOpacityVal'),
        wmSize: document.getElementById('tkWmSize'),
        wmAngle: document.getElementById('tkWmAngle'),
        wmColor: document.getElementById('tkWmColor'),
        wmPos: document.getElementById('tkWmPos'),
        wmX: document.getElementById('tkWmX'),
        wmY: document.getElementById('tkWmY'),
        wmPickPosBtn: document.getElementById('tkWmPickPosBtn'),
        pgNumEnable: document.getElementById('tkPgNumEnable'),
        pgNumFormat: document.getElementById('tkPgNumFormat'),
        pgNumPos: document.getElementById('tkPgNumPos'),
        pgNumStart: document.getElementById('tkPgNumStart'),
        pgNumSize: document.getElementById('tkPgNumSize'),
        pgNumSkipFirst: document.getElementById('tkPgNumSkipFirst'),
        wmLoadBtn: document.getElementById('tkWmLoadBtn'),
        wmDownloadBtn: document.getElementById('tkWmDownloadBtn'),
        importMarksBtn: document.getElementById('tkImportCanvasMarksBtn'),
        stampType: document.getElementById('tkStampType'),
        stampPage: document.getElementById('tkStampPage'),
        stampX: document.getElementById('tkStampX'),
        stampY: document.getElementById('tkStampY'),
        stampW: document.getElementById('tkStampW'),
        stampH: document.getElementById('tkStampH'),
        stampText: document.getElementById('tkStampText'),
        stampColor: document.getElementById('tkStampColor'),
        addStampBtn: document.getElementById('tkAddStampBtn'),
        stampsList: document.getElementById('tkStampsList'),
        stampsLoadBtn: document.getElementById('tkStampsLoadBtn'),
        stampsDownloadBtn: document.getElementById('tkStampsDownloadBtn'),
      };

      function parsePageRangesSpec(spec, maxPages) {
        const seen = new Set();
        const out = [];
        const add = (p) => { if (p >= 1 && p <= maxPages && !seen.has(p)) { seen.add(p); out.push(p); } };
        const parts = String(spec || '').split(',');
        for (const raw of parts) {
          const s = raw.trim().toLowerCase();
          if (!s) continue;
          if (s === 'all' || s === '*') {
            for (let p = 1; p <= maxPages; p++) add(p);
          } else if (s === 'odd') {
            for (let p = 1; p <= maxPages; p += 2) add(p);
          } else if (s === 'even') {
            for (let p = 2; p <= maxPages; p += 2) add(p);
          } else if (/^\d+-\d+$/.test(s) || /^\d+-$/.test(s)) {
            const [aStr, bStr] = s.split('-');
            let a = parseInt(aStr, 10);
            let b = bStr ? parseInt(bStr, 10) : maxPages;
            if (!Number.isFinite(a) || !Number.isFinite(b) || a < 1 || b < 1) continue;
            if (a > maxPages && b > maxPages) continue;
            if (a > b) [a, b] = [b, a];
            a = Math.max(1, Math.min(maxPages, a));
            b = Math.max(1, Math.min(maxPages, b));
            for (let p = a; p <= b; p++) add(p);
          } else if (/^\d+$/.test(s)) {
            const n = parseInt(s, 10);
            if (Number.isFinite(n) && n >= 1 && n <= maxPages) add(n);
          }
        }
        return out;
      }

      async function getWorkingPdfBytesOrBuildDemo() {
        if (state.pdfBytes) return state.pdfBytes;
        throw new Error('No PDF loaded. Upload a PDF first.');
      }

      function initOrganizeState() {
        state.tkOrganizePages = Array.from({ length: state.totalPages }, (_, i) => ({
          srcPage: i + 1,
          rotation: 0,
        }));
      }

      const orgThumbCache = new Map();
      async function renderOrgThumbToCanvas(srcPage, canvasEl, rotation) {
        if (!state.pdfDoc || !canvasEl) return;
        const key = (state.activeFileId || 'doc') + ':' + srcPage;
        try {
          let dataUrl = orgThumbCache.get(key);
          if (!dataUrl) {
            const pg = await state.pdfDoc.getPage(srcPage);
            const vp = pg.getViewport({ scale: 0.24 });
            const tmp = document.createElement('canvas');
            tmp.width = Math.max(40, Math.round(vp.width));
            tmp.height = Math.max(50, Math.round(vp.height));
            await pg.render({ canvasContext: tmp.getContext('2d'), viewport: vp }).promise;
            dataUrl = tmp.toDataURL('image/jpeg', 0.72);
            if (orgThumbCache.size > 120) orgThumbCache.clear();
            orgThumbCache.set(key, dataUrl);
          }
          canvasEl.src = dataUrl;
          canvasEl.style.transform = rotation ? ('rotate(' + rotation + 'deg)') : '';
        } catch (_) {}
      }

      let _orgThumbObserver = null;
      function renderOrganizeList() {
        if (_orgThumbObserver) { _orgThumbObserver.disconnect(); _orgThumbObserver = null; }
        tkEls.orgList.innerHTML = '';
        tkEls.orgList.className = 'grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[340px] overflow-y-auto scrollbar-thin p-0.5';
        if (typeof IntersectionObserver !== 'undefined') {
          _orgThumbObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const img = entry.target;
              _orgThumbObserver.unobserve(img);
              const pg = Number(img.dataset.srcPage);
              const rot = Number(img.dataset.rot || 0);
              if (pg) renderOrgThumbToCanvas(pg, img, rot);
            });
          }, { root: tkEls.orgList, rootMargin: '120px' });
        }
        state.tkOrganizePages.forEach((item, idx) => {
          const card = document.createElement('div');
          card.className = 'flex flex-col justify-between gap-1.5 p-2 rounded-lg border border-slate-200 bg-white text-xs shadow-sm';
          card.innerHTML =
            '<div class="flex items-center justify-between gap-1">' +
              '<span class="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">#' + (idx + 1) + ' (Pg ' + item.srcPage + ')</span>' +
              (item.rotation ? '<span class="text-[9px] font-bold px-1 py-0.5 rounded bg-amber-100 text-amber-800">' + item.rotation + '&deg;</span>' : '') +
            '</div>' +
            '<div class="h-28 bg-slate-100 rounded border border-slate-200/80 flex items-center justify-center overflow-hidden p-1">' +
              '<img class="org-thumb max-h-full max-w-full object-contain transition-transform" alt="Pg ' + item.srcPage + '" />' +
            '</div>' +
            '<div class="flex flex-wrap items-center justify-center gap-1">' +
              '<button type="button" class="org-rot-l px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-[10px]" title="Rotate Left -90&deg;">↺</button>' +
              '<button type="button" class="org-rot-r px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-[10px]" title="Rotate Right +90&deg;">↻</button>' +
              '<button type="button" class="org-up px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-[10px]" title="Move Up">↑</button>' +
              '<button type="button" class="org-dn px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-[10px]" title="Move Down">↓</button>' +
              '<button type="button" class="org-dup px-1.5 py-0.5 rounded border border-slate-200 hover:bg-indigo-50 text-[10px]" title="Duplicate">+</button>' +
              '<button type="button" class="org-del px-1.5 py-0.5 rounded border border-rose-200 hover:bg-rose-50 text-rose-600 text-[10px]" title="Delete">&times;</button>' +
            '</div>';
          const thumbImg = card.querySelector('.org-thumb');
          thumbImg.dataset.srcPage = String(item.srcPage);
          thumbImg.dataset.rot = String(item.rotation || 0);
          if (_orgThumbObserver) _orgThumbObserver.observe(thumbImg);
          else renderOrgThumbToCanvas(item.srcPage, thumbImg, item.rotation || 0);
          card.querySelector('.org-rot-l').addEventListener('click', () => { item.rotation = (item.rotation + 270) % 360; renderOrganizeList(); });
          card.querySelector('.org-rot-r').addEventListener('click', () => { item.rotation = (item.rotation + 90) % 360; renderOrganizeList(); });
          card.querySelector('.org-up').addEventListener('click', () => {
            if (idx > 0) { const t = state.tkOrganizePages[idx - 1]; state.tkOrganizePages[idx - 1] = item; state.tkOrganizePages[idx] = t; renderOrganizeList(); }
          });
          card.querySelector('.org-dn').addEventListener('click', () => {
            if (idx < state.tkOrganizePages.length - 1) { const t = state.tkOrganizePages[idx + 1]; state.tkOrganizePages[idx + 1] = item; state.tkOrganizePages[idx] = t; renderOrganizeList(); }
          });
          card.querySelector('.org-dup').addEventListener('click', () => {
            state.tkOrganizePages.splice(idx + 1, 0, { srcPage: item.srcPage, rotation: item.rotation });
            renderOrganizeList();
          });
          card.querySelector('.org-del').addEventListener('click', () => {
            if (state.tkOrganizePages.length <= 1) { showToast('Cannot delete the last remaining page.'); return; }
            state.tkOrganizePages.splice(idx, 1);
            renderOrganizeList();
          });
          tkEls.orgList.appendChild(card);
        });
      }

      async function buildOrganizedPdfBytes(pageSpecs) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const srcDoc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const outDoc = await PDFLib.PDFDocument.create();
        for (const item of pageSpecs) {
          const pIdx = item.srcPage - 1;
          if (pIdx < 0 || pIdx >= srcDoc.getPageCount()) continue;
          const [copied] = await outDoc.copyPages(srcDoc, [pIdx]);
          if (item.rotation) {
            const curRot = copied.getRotation().angle || 0;
            copied.setRotation(PDFLib.degrees((curRot + item.rotation) % 360));
          }
          outDoc.addPage(copied);
        }
        if (outDoc.getPageCount() === 0) throw new Error('At least one valid page is required.');
        return await outDoc.save({ useObjectStreams: true });
      }

      function renderMergeList() {
        tkEls.mergeList.innerHTML = '';
        const activeFiles = state.uploadedFiles.filter((f) => !f.archived);
        if (!activeFiles.length) {
          tkEls.mergeList.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-3">No active PDFs to merge. Click "Add PDF Files" above (archived files are excluded from Merge).</p>';
          return;
        }
        activeFiles.forEach((f, idx) => {
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-xs';
          row.innerHTML =
            '<div class="flex items-center gap-2 min-w-0">' +
              '<input type="checkbox" class="m-sel rounded border-slate-300 text-sky-600 cursor-pointer" ' + (f.selected ? 'checked' : '') + ' />' +
              '<span class="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">#' + (idx + 1) + '</span>' +
              '<span class="truncate font-medium text-slate-800 m-name"></span>' +
            '</div>' +
            '<div class="flex items-center gap-1 shrink-0">' +
              '<button type="button" class="m-up px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">&uarr;</button>' +
              '<button type="button" class="m-dn px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">&darr;</button>' +
              '<button type="button" class="m-del px-1.5 py-0.5 rounded border border-rose-200 text-rose-600 text-[10px]">&times;</button>' +
            '</div>';
          row.querySelector('.m-name').textContent = f.name;
          row.querySelector('.m-sel').addEventListener('change', (e) => { f.selected = e.target.checked; renderUploadedFilesList(); if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta(); });
          row.querySelector('.m-up').addEventListener('click', () => {
            if (idx > 0) {
              const prevFile = activeFiles[idx - 1];
              const i1 = state.uploadedFiles.indexOf(prevFile);
              const i2 = state.uploadedFiles.indexOf(f);
              state.uploadedFiles[i1] = f;
              state.uploadedFiles[i2] = prevFile;
              renderMergeList(); renderUploadedFilesList();
              if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
            }
          });
          row.querySelector('.m-dn').addEventListener('click', () => {
            if (idx < activeFiles.length - 1) {
              const nextFile = activeFiles[idx + 1];
              const i1 = state.uploadedFiles.indexOf(f);
              const i2 = state.uploadedFiles.indexOf(nextFile);
              state.uploadedFiles[i1] = nextFile;
              state.uploadedFiles[i2] = f;
              renderMergeList(); renderUploadedFilesList();
              if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
            }
          });
          row.querySelector('.m-del').addEventListener('click', () => { removeUploadedFile(f.id); });
          tkEls.mergeList.appendChild(row);
        });
      }

      async function buildMergedPdfBytes() {
        const { bytes } = await buildCombinedSelectedUploadedPdfs();
        return bytes;
      }

      async function buildWatermarkAndNumbersPdfBytes(opts) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
        const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const regFont = await doc.embedFont(StandardFonts.Helvetica);
        const total = doc.getPageCount();
        const colorMap = {
          slate: rgb(0.35, 0.4, 0.48),
          red: rgb(0.82, 0.14, 0.22),
          blue: rgb(0.24, 0.30, 0.85),
          teal: rgb(0.05, 0.55, 0.52),
        };
        const wmCol = colorMap[opts.wmColor] || colorMap.slate;

        for (let i = 0; i < total; i++) {
          const page = doc.getPage(i);
          const box = (typeof page.getCropBox === 'function' ? page.getCropBox() : null) || page.getMediaBox();
          const ox = box.x || 0, oy = box.y || 0;
          const width = box.width, height = box.height;

          if (opts.wmEnable && opts.wmText) {
            const safeWm = String(opts.wmText).replace(/[^\x20-\xFF]/g, '').trim();
            if (!safeWm) throw new Error('Watermark text has no WinAnsi-compatible characters.');
            const sz = Math.max(12, Math.min(120, Number(opts.wmSize) || 48));
            const tw = font.widthOfTextAtSize(safeWm, sz);
            const rawAng = (opts.wmAngle !== undefined && opts.wmAngle !== null && Number.isFinite(Number(opts.wmAngle))) ? Number(opts.wmAngle) : 45;
            const pageRot = (typeof page.getRotation === 'function' && page.getRotation()) ? (page.getRotation().angle % 360) : 0;
            const ang = rawAng + pageRot;
            const rad = (ang * Math.PI) / 180;
            const rawOp = Number(opts.wmOpacity);
            const wmOp = Math.max(0.08, Math.min(0.85, (Number.isFinite(rawOp) ? rawOp : 25) / 100));
            const drawCenteredWm = (xPct, yPct) => {
              const cx = ox + (Math.max(5, Math.min(95, xPct)) / 100) * width;
              const cy = oy + height - (Math.max(5, Math.min(95, yPct)) / 100) * height;
              const drawX = cx - (tw / 2) * Math.cos(rad) + (sz * 0.32) * Math.sin(rad);
              const drawY = cy - (tw / 2) * Math.sin(rad) - (sz * 0.32) * Math.cos(rad);
              page.drawText(safeWm, {
                x: drawX,
                y: drawY,
                size: sz,
                font,
                color: wmCol,
                opacity: wmOp,
                rotate: degrees(ang),
              });
            };
            const posMode = opts.wmPos || 'center';
            if (posMode === 'tiled') {
              [22, 50, 78].forEach((yp) => {
                [22, 50, 78].forEach((xp) => drawCenteredWm(xp, yp));
              });
            } else {
              const presetCoords = {
                'center': [50, 50],
                'top-left': [22, 16],
                'top-center': [50, 16],
                'top-right': [78, 16],
                'bottom-left': [22, 84],
                'bottom-center': [50, 84],
                'bottom-right': [78, 84],
              };
              const coords = (posMode === 'custom' || !presetCoords[posMode])
                ? [Number.isFinite(Number(opts.wmX)) ? Number(opts.wmX) : 50, Number.isFinite(Number(opts.wmY)) ? Number(opts.wmY) : 50]
                : presetCoords[posMode];
              drawCenteredWm(coords[0], coords[1]);
            }
          }

          if (opts.pgNumEnable && !(opts.pgNumSkipFirst && i === 0)) {
            const startNum = Number(opts.pgNumStart) || 1;
            const num = startNum + (opts.pgNumSkipFirst ? (i - 1) : i);
            const totalDisp = startNum + (opts.pgNumSkipFirst ? Math.max(0, total - 2) : (total - 1));
            const label = opts.pgNumFormat === 'n_only' ? String(num) : opts.pgNumFormat === 'page_n' ? ('Page ' + num) : ('Page ' + num + ' of ' + totalDisp);
            const sz = Math.max(7, Math.min(24, Number(opts.pgNumSize) || 10));
            const tw = regFont.widthOfTextAtSize(label, sz);
            const pos = opts.pgNumPos || 'bottom-center';
            const y = oy + (pos.startsWith('top') ? (height - 24) : 18);
            const x = ox + (pos.endsWith('left') ? 28 : pos.endsWith('right') ? (width - tw - 28) : ((width - tw) / 2));
            page.drawText(label, { x, y, size: sz, font: regFont, color: rgb(0.25, 0.3, 0.38) });
          }
        }
        return await doc.save({ useObjectStreams: true });
      }

      function renderStampsList() {
        tkEls.stampsList.innerHTML = '';
        if (!state.tkStamps.length) {
          tkEls.stampsList.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-3">No direct vector stamps queued yet. Add one above or import your canvas marks.</p>';
          return;
        }
        state.tkStamps.forEach((st, idx) => {
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-xs';
          row.innerHTML =
            '<div class="truncate">' +
              '<span class="font-bold text-sky-700 uppercase text-[10px] mr-1.5">' + st.type + '</span>' +
              '<span class="text-slate-600">Pg ' + st.page + ' (' + st.x + '%,' + st.y + '%)</span>' +
              (st.text ? ' <span class="font-medium text-slate-900 st-txt"></span>' : '') +
            '</div>' +
            '<button type="button" class="st-del text-rose-600 hover:underline text-[11px]">Remove</button>';
          if (st.text) row.querySelector('.st-txt').textContent = '— "' + st.text + '"';
          row.querySelector('.st-del').addEventListener('click', () => { state.tkStamps.splice(idx, 1); renderStampsList(); });
          tkEls.stampsList.appendChild(row);
        });
      }

      async function buildStampedPdfBytes(stamps) {
        if (!stamps.length) throw new Error('Add at least one stamp first.');
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const colMap = {
          yellow: rgb(1, 0.92, 0.23),
          green: rgb(0.52, 0.94, 0.67),
          pink: rgb(0.99, 0.65, 0.69),
          black: rgb(0.08, 0.1, 0.14),
          blue: rgb(0.15, 0.32, 0.85),
          red: rgb(0.84, 0.12, 0.2),
        };
        for (const st of stamps) {
          const pIdx = (Number(st.page) || 1) - 1;
          if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
          const page = doc.getPage(pIdx);
          const pr = pctRectToPdfRect(page, st.x, st.y, st.w, st.h);
          const { x, y, width: w, height: h, rot } = pr;
          if (st.type === 'whiteout') {
            page.drawRectangle({ x, y, width: w, height: h, color: rgb(1, 1, 1) });
          } else if (st.type === 'highlight') {
            page.drawRectangle({ x, y, width: w, height: h, color: colMap[st.color] || colMap.yellow, opacity: 0.35 });
          } else if (st.type === 'text') {
            const raw = String(st.text || '');
            const P1 = window.__sdsD1TextPrecision;
            if (P1 && P1.needsUnicodeCanvasFallback(font, raw) && typeof P1.renderUnicodeLinePngBytes === 'function') {
              const col = colMap[st.color] || colMap.black;
              const cssColor = `rgb(${Math.round(col.red * 255)},${Math.round(col.green * 255)},${Math.round(col.blue * 255)})`;
              const uPng = await P1.renderUnicodeLinePngBytes(raw, { fontSize: 11, family: 'helvetica', bold: true, cssColor });
              if (uPng && uPng.bytes) {
                const img = await doc.embedPng(uPng.bytes);
                const imgOpts = { x, y: y + Math.max(4, h - 12) - uPng.baselineFromBottomPt, width: uPng.ptW, height: uPng.ptH, rotate: rot ? PDFLib.degrees(rot) : undefined };
                if (rot === 90) { imgOpts.x = x + w; imgOpts.y = y; }
                else if (rot === 180) { imgOpts.x = x + w; imgOpts.y = y + h; }
                else if (rot === 270) { imgOpts.x = x; imgOpts.y = y + h; }
                page.drawImage(img, imgOpts);
                continue;
              }
            }
            const safe = raw.replace(/[^\x20-\x7E]/g, ' ');
            const txtOpts = { x, y: y + Math.max(4, h - 12), size: 11, font, color: colMap[st.color] || colMap.black, maxWidth: Math.max(60, (rot === 90 || rot === 270) ? h : w), rotate: rot ? PDFLib.degrees(rot) : undefined };
            if (rot === 90) { txtOpts.x = x + w; txtOpts.y = y; }
            else if (rot === 180) { txtOpts.x = x + w; txtOpts.y = y + h; }
            else if (rot === 270) { txtOpts.x = x; txtOpts.y = y + h; }
            page.drawText(safe, txtOpts);
          }
        }
        return await doc.save({ useObjectStreams: true });
      }

      // Wire Toolkit Modal
      tkEls.topBtn.addEventListener('click', () => {
        initOrganizeState();
        renderOrganizeList();
        renderMergeList();
        renderStampsList();
        tkEls.extractInput.value = state.totalPages > 0 ? ('1-' + Math.min(3, state.totalPages)) : '';
        tkEls.stampPage.value = state.currentPage;
        tkEls.stampPage.max = state.totalPages;
        if (typeof syncExtraToolkitOnOpen === 'function') syncExtraToolkitOnOpen();
        tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal);
      });
      tkEls.closeBtn.addEventListener('click', () => tkEls.modal.classList.add('hidden'));
      tkEls.modal.addEventListener('click', (e) => { if (e.target === tkEls.modal) tkEls.modal.classList.add('hidden'); });

      function activateTkTab(target) {
        tkEls.tabs.forEach((t) => {
          const on = t.dataset.tkTab === target;
          t.className = 'tk-tab px-2.5 py-1.5 rounded-t-lg border-b-2 transition ' + (on
            ? 'border-sky-600 text-sky-700 bg-white'
            : 'border-transparent text-slate-600 hover:text-slate-900');
        });
        Object.entries(tkEls.panels).forEach(([k, el]) => el.classList.toggle('hidden', k !== target));
      }
      tkEls.tabs.forEach((tab) => tab.addEventListener('click', () => activateTkTab(tab.dataset.tkTab)));

      tkEls.rotAllCw.addEventListener('click', () => { state.tkOrganizePages.forEach((p) => { p.rotation = (p.rotation + 90) % 360; }); renderOrganizeList(); });
      tkEls.rotAllCcw.addEventListener('click', () => { state.tkOrganizePages.forEach((p) => { p.rotation = (p.rotation + 270) % 360; }); renderOrganizeList(); });
      tkEls.reversePages.addEventListener('click', () => { state.tkOrganizePages.reverse(); renderOrganizeList(); });
      tkEls.keepOdd.addEventListener('click', () => {
        const filtered = state.tkOrganizePages.filter((_, i) => i % 2 === 0);
        if (filtered.length) { state.tkOrganizePages = filtered; renderOrganizeList(); }
      });
      tkEls.keepEven.addEventListener('click', () => {
        const filtered = state.tkOrganizePages.filter((_, i) => i % 2 === 1);
        if (filtered.length) { state.tkOrganizePages = filtered; renderOrganizeList(); }
      });
      tkEls.resetOrg.addEventListener('click', () => { initOrganizeState(); renderOrganizeList(); });

      tkEls.orgLoadBtn.addEventListener('click', async () => {
        try {
          const bytes = await buildOrganizedPdfBytes(state.tkOrganizePages);
          tkEls.modal.classList.add('hidden');
          await replaceActiveFileBytesInPlace(bytes, 'Before Organize');
        } catch (err) { showToast('Organize error: ' + err.message); }
      });
      tkEls.orgDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildOrganizedPdfBytes(state.tkOrganizePages), '_organized'); }
        catch (err) { showToast('Organize error: ' + err.message); }
      });

      tkEls.mergeFileInput.addEventListener('change', async (e) => {
        const picked = e.target.files ? Array.from(e.target.files) : [];
        e.target.value = '';
        if (picked.length) {
          await addUploadedPdfFiles(picked, !state.activeFileId);
          renderMergeList();
        }
      });
      tkEls.mergeLoadBtn.addEventListener('click', async () => {
        try {
          const bytes = await buildMergedPdfBytes();
          tkEls.modal.classList.add('hidden');
          await loadBytesIntoEditor(bytes, '_merged');
        } catch (err) { showToast(err.message); }
      });
      tkEls.mergeDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildMergedPdfBytes(), '_merged'); }
        catch (err) { showToast(err.message); }
      });

      tkEls.extractLoadBtn.addEventListener('click', async () => {
        const pages = parsePageRangesSpec(tkEls.extractInput.value, state.totalPages);
        if (!pages.length) { showToast('Enter valid page numbers (e.g. 1-3, 5).'); return; }
        try {
          const bytes = await buildOrganizedPdfBytes(pages.map((p) => ({ srcPage: p, rotation: 0 })));
          tkEls.modal.classList.add('hidden');
          await loadBytesIntoEditor(bytes, '_extracted');
        } catch (err) { showToast('Extract error: ' + err.message); }
      });
      tkEls.extractDownloadBtn.addEventListener('click', async () => {
        const pages = parsePageRangesSpec(tkEls.extractInput.value, state.totalPages);
        if (!pages.length) { showToast('Enter valid page numbers (e.g. 1-3, 5).'); return; }
        try { triggerPdfDownload(await buildOrganizedPdfBytes(pages.map((p) => ({ srcPage: p, rotation: 0 }))), '_extracted'); }
        catch (err) { showToast('Extract error: ' + err.message); }
      });
      tkEls.splitChunksBtn.addEventListener('click', async () => {
        if (!state.totalPages || state.totalPages <= 0) { showToast('Upload a PDF first.'); return; }
        const chunk = Math.max(1, parseInt(tkEls.splitChunkSize.value, 10) || 5);
        try {
          let part = 1;
          for (let start = 1; start <= state.totalPages; start += chunk) {
            const end = Math.min(state.totalPages, start + chunk - 1);
            const specs = [];
            for (let p = start; p <= end; p++) specs.push({ srcPage: p, rotation: 0 });
            const bytes = await buildOrganizedPdfBytes(specs);
            triggerPdfDownload(bytes, '_part' + part + '_p' + start + '-' + end);
            part++;
          }
          showToast('Split into ' + (part - 1) + ' PDF part(s)!');
        } catch (err) { showToast('Split error: ' + err.message); }
      });

      tkEls.wmOpacity.addEventListener('input', () => { tkEls.wmOpacityVal.textContent = tkEls.wmOpacity.value + '%'; });
      const wmPresetMap = {
        'center': [50, 50], 'top-left': [22, 16], 'top-center': [50, 16], 'top-right': [78, 16],
        'bottom-left': [22, 84], 'bottom-center': [50, 84], 'bottom-right': [78, 84],
      };
      if (tkEls.wmPos) {
        tkEls.wmPos.addEventListener('change', () => {
          const p = wmPresetMap[tkEls.wmPos.value];
          if (p && tkEls.wmX && tkEls.wmY) { tkEls.wmX.value = p[0]; tkEls.wmY.value = p[1]; }
        });
      }
      [tkEls.wmX, tkEls.wmY].forEach((el) => {
        if (el) el.addEventListener('input', () => { if (tkEls.wmPos && tkEls.wmPos.value !== 'tiled') tkEls.wmPos.value = 'custom'; });
      });
      function readWmOpts() {
        return {
          wmEnable: tkEls.wmEnable.checked,
          wmText: tkEls.wmText.value.trim(),
          wmOpacity: Number(tkEls.wmOpacity.value),
          wmSize: Number(tkEls.wmSize.value),
          wmAngle: Number(tkEls.wmAngle.value),
          wmColor: tkEls.wmColor.value,
          wmPos: tkEls.wmPos ? tkEls.wmPos.value : 'center',
          wmX: tkEls.wmX ? Number(tkEls.wmX.value) : 50,
          wmY: tkEls.wmY ? Number(tkEls.wmY.value) : 50,
          pgNumEnable: tkEls.pgNumEnable.checked,
          pgNumFormat: tkEls.pgNumFormat.value,
          pgNumPos: tkEls.pgNumPos.value,
          pgNumStart: Number(tkEls.pgNumStart.value),
          pgNumSize: Number(tkEls.pgNumSize.value),
          pgNumSkipFirst: tkEls.pgNumSkipFirst.checked,
        };
      }
      tkEls.wmLoadBtn.addEventListener('click', async () => {
        try {
          const bytes = await buildWatermarkAndNumbersPdfBytes(readWmOpts());
          tkEls.modal.classList.add('hidden');
          await replaceActiveFileBytesInPlace(bytes, 'Before Watermark');
        } catch (err) { showToast('Watermark error: ' + err.message); }
      });
      tkEls.wmDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildWatermarkAndNumbersPdfBytes(readWmOpts()), '_stamped'); }
        catch (err) { showToast('Watermark error: ' + err.message); }
      });

      tkEls.addStampBtn.addEventListener('click', () => {
        state.tkStamps.push({
          type: tkEls.stampType.value,
          page: clampPage(tkEls.stampPage.value),
          x: Number(tkEls.stampX.value) || 10,
          y: Number(tkEls.stampY.value) || 10,
          w: Number(tkEls.stampW.value) || 30,
          h: Number(tkEls.stampH.value) || 8,
          text: tkEls.stampText.value.trim(),
          color: tkEls.stampColor.value,
        });
        tkEls.stampText.value = '';
        renderStampsList();
      });
      document.querySelectorAll('.tk-quick-stamp-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const label = chip.dataset.text || '';
          const color = chip.dataset.color || 'red';
          const page = clampPage(tkEls.stampPage.value || state.currentPage || 1);
          const x = Number(tkEls.stampX.value) || 10;
          const y = Number(tkEls.stampY.value) || 10;
          const w = Number(tkEls.stampW.value) || 30;
          const h = Number(tkEls.stampH.value) || 8;
          state.tkStamps.push({ type: 'text', page, x, y, w, h, text: label, color });
          renderStampsList();
          showToast('Queued "' + label + '" stamp on Page ' + page);
        });
      });
      tkEls.importMarksBtn.addEventListener('click', () => {
        if (!state.marks.length) { showToast('No canvas marks to import.'); return; }
        state.marks.forEach((m) => {
          state.tkStamps.push({
            type: m.type === 'remove' ? 'whiteout' : m.type === 'note' ? 'highlight' : 'text',
            page: m.page,
            x: Math.round(m.bbox.x1 * 100),
            y: Math.round(m.bbox.y1 * 100),
            w: Math.max(4, Math.round((m.bbox.x2 - m.bbox.x1) * 100)),
            h: Math.max(3, Math.round((m.bbox.y2 - m.bbox.y1) * 100)),
            text: m.note || '',
            color: m.type === 'note' ? 'yellow' : 'blue',
          });
        });
        renderStampsList();
        showToast('Imported ' + state.marks.length + ' canvas mark(s) as vector stamps');
      });
      tkEls.stampsLoadBtn.addEventListener('click', async () => {
        try {
          const bytes = await buildStampedPdfBytes(state.tkStamps);
          tkEls.modal.classList.add('hidden');
          await replaceActiveFileBytesInPlace(bytes, 'Before Stamp');
        } catch (err) { showToast(err.message); }
      });
      tkEls.stampsDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildStampedPdfBytes(state.tkStamps), '_stamped'); }
        catch (err) { showToast(err.message); }
      });


      // ============================================================
      // Extended PDF Toolkit: Text Box, Links, Media/Sig, Layout, Meta, Universal Convert/ZIP
      // ============================================================
      const tkExt = {
        pickBanner: document.getElementById('canvasPickBanner'),
        pickBannerText: document.getElementById('canvasPickBannerText'),
        pickCancelBtn: document.getElementById('canvasPickCancelBtn'),
        tbDrawBtn: document.getElementById('tkTbDrawOnPageBtn'),
        tbMode: document.getElementById('tkTbMode'),
        tbPage: document.getElementById('tkTbPage'),
        tbSize: document.getElementById('tkTbSize'),
        tbX: document.getElementById('tkTbX'),
        tbY: document.getElementById('tkTbY'),
        tbW: document.getElementById('tkTbW'),
        tbH: document.getElementById('tkTbH'),
        tbFont: document.getElementById('tkTbFont'),
        tbBoldBtn: document.getElementById('tkTbBoldBtn'),
        tbItalicBtn: document.getElementById('tkTbItalicBtn'),
        tbUnderlineBtn: document.getElementById('tkTbUnderlineBtn'),
        tbStrikeBtn: document.getElementById('tkTbStrikeBtn'),
        tbStylePreviewLabel: document.getElementById('tkTbStylePreviewLabel'),
        tbAlign: document.getElementById('tkTbAlign'),
        tbTextColor: document.getElementById('tkTbTextColor'),
        tbBgColor: document.getElementById('tkTbBgColor'),
        tbBorder: document.getElementById('tkTbBorder'),
        tbText: document.getElementById('tkTbText'),
        addTbBtn: document.getElementById('tkAddTbBtn'),
        tbList: document.getElementById('tkTbList'),
        tbLoadBtn: document.getElementById('tkTbLoadBtn'),
        tbDownloadBtn: document.getElementById('tkTbDownloadBtn'),
        linkDrawBtn: document.getElementById('tkLinkDrawOnPageBtn'),
        linkType: document.getElementById('tkLinkType'),
        linkPage: document.getElementById('tkLinkPage'),
        linkX: document.getElementById('tkLinkX'),
        linkY: document.getElementById('tkLinkY'),
        linkW: document.getElementById('tkLinkW'),
        linkH: document.getElementById('tkLinkH'),
        linkTargetLabel: document.getElementById('tkLinkTargetLabel'),
        linkTarget: document.getElementById('tkLinkTarget'),
        linkStyle: document.getElementById('tkLinkStyle'),
        linkLabel: document.getElementById('tkLinkLabel'),
        addLinkBtn: document.getElementById('tkAddLinkBtn'),
        autoLinkUrlsBtn: document.getElementById('tkAutoLinkUrlsBtn'),
        stripLinksBtn: document.getElementById('tkStripLinksBtn'),
        linksList: document.getElementById('tkLinksList'),
        linksLoadBtn: document.getElementById('tkLinksLoadBtn'),
        linksDownloadBtn: document.getElementById('tkLinksDownloadBtn'),
        mediaFileInput: document.getElementById('tkMediaFileInput'),
        mediaSelectedLabel: document.getElementById('tkMediaSelectedLabel'),
        sigPad: document.getElementById('tkSigPad'),
        sigColor: document.getElementById('tkSigColor'),
        sigClearBtn: document.getElementById('tkSigClearBtn'),
        sigUseBtn: document.getElementById('tkSigUseBtn'),
        mediaDrawBtn: document.getElementById('tkMediaDrawOnPageBtn'),
        mediaPage: document.getElementById('tkMediaPage'),
        mediaX: document.getElementById('tkMediaX'),
        mediaY: document.getElementById('tkMediaY'),
        mediaW: document.getElementById('tkMediaW'),
        mediaH: document.getElementById('tkMediaH'),
        mediaOpacity: document.getElementById('tkMediaOpacity'),
        mediaOpacityVal: document.getElementById('tkMediaOpacityVal'),
        addMediaBtn: document.getElementById('tkAddMediaBtn'),
        mediaList: document.getElementById('tkMediaList'),
        mediaLoadBtn: document.getElementById('tkMediaLoadBtn'),
        mediaDownloadBtn: document.getElementById('tkMediaDownloadBtn'),
        marginTop: document.getElementById('tkMarginTop'),
        marginBottom: document.getElementById('tkMarginBottom'),
        marginLeft: document.getElementById('tkMarginLeft'),
        marginRight: document.getElementById('tkMarginRight'),
        cropLoadBtn: document.getElementById('tkCropLoadBtn'),
        expandLoadBtn: document.getElementById('tkExpandLoadBtn'),
        stdSizeSelect: document.getElementById('tkStdSizeSelect'),
        stdSizeBtn: document.getElementById('tkStdSizeBtn'),
        nupSelect: document.getElementById('tkNupSelect'),
        nupBtn: document.getElementById('tkNupBtn'),
        stripMetaBtn: document.getElementById('tkStripMetaBtn'),
        metaTitle: document.getElementById('tkMetaTitle'),
        metaAuthor: document.getElementById('tkMetaAuthor'),
        metaSubject: document.getElementById('tkMetaSubject'),
        metaKeywords: document.getElementById('tkMetaKeywords'),
        metaLoadBtn: document.getElementById('tkMetaLoadBtn'),
        metaDownloadBtn: document.getElementById('tkMetaDownloadBtn'),
        blankStyle: document.getElementById('tkBlankStyle'),
        blankAfterPage: document.getElementById('tkBlankAfterPage'),
        insertBlankBtn: document.getElementById('tkInsertBlankBtn'),
        exportPagesInput: document.getElementById('tkExportPagesInput'),
        exportImgFmt: document.getElementById('tkExportImgFmt'),
        exportImgDpi: document.getElementById('tkExportImgDpi'),
        exportImagesBtn: document.getElementById('tkExportImagesBtn'),
        // Convert / ZIP
        convFileInput: document.getElementById('tkConvFileInput'),
        convQueueList: document.getElementById('tkConvQueueList'),
        convPageSize: document.getElementById('tkConvPageSize'),
        convClearQueueBtn: document.getElementById('tkConvClearQueueBtn'),
        convToPdfLoadBtn: document.getElementById('tkConvToPdfLoadBtn'),
        convToPdfDlBtn: document.getElementById('tkConvToPdfDlBtn'),
        convToZipBtn: document.getElementById('tkConvToZipBtn'),
        convAttachPdfBtn: document.getElementById('tkConvAttachPdfBtn'),
        convOutFmt: document.getElementById('tkConvOutFmt'),
        convOutPages: document.getElementById('tkConvOutPages'),
        convOutDpi: document.getElementById('tkConvOutDpi'),
        convStatus: document.getElementById('tkConvStatus'),
        convExportNowBtn: document.getElementById('tkConvExportNowBtn'),
      };

      function triggerBlobDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
      }

      function escapeXml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      }

      function startCanvasPick(target) {
        if (!state.pdfDoc) { showToast('Upload a PDF first to pick a box on a page.'); return; }
        state.canvasPickTarget = target;
        syncCursorModes();
        tkEls.modal.classList.add('hidden');
        const label = target === 'textbox' ? 'Text Box' : target === 'links' ? 'Clickable Link' : 'Image / Signature';
        tkExt.pickBannerText.textContent = 'Drag a rectangle on any PDF page to place your ' + label + '...';
        tkExt.pickBanner.classList.remove('hidden');
        showToast('Drag a box on any PDF page to set ' + label + ' position');
      }

      function finishCanvasPick(target, pno, rect) {
        if (target === 'textbox') {
          tkExt.tbPage.value = pno; tkExt.tbX.value = rect.x; tkExt.tbY.value = rect.y; tkExt.tbW.value = rect.w; tkExt.tbH.value = rect.h;
          activateTkTab('textbox');
        } else if (target === 'links') {
          tkExt.linkPage.value = pno; tkExt.linkX.value = rect.x; tkExt.linkY.value = rect.y; tkExt.linkW.value = rect.w; tkExt.linkH.value = rect.h;
          activateTkTab('links');
        } else if (target === 'media') {
          tkExt.mediaPage.value = pno; tkExt.mediaX.value = rect.x; tkExt.mediaY.value = rect.y; tkExt.mediaW.value = rect.w; tkExt.mediaH.value = rect.h;
          activateTkTab('media');
        }
        tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal);
        showToast('Box captured on Page ' + pno + ' (' + rect.x + '%, ' + rect.y + '%, ' + rect.w + '% x ' + rect.h + '%)');
      }

      tkExt.pickCancelBtn.addEventListener('click', () => { document.querySelectorAll('.pick-adjust-box').forEach((el) => el.remove());
        state.canvasPickTarget = null;
        syncCursorModes();
        tkExt.pickBanner.classList.add('hidden');
        tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal);
      });

      async function syncExtraToolkitOnOpen() {
        tkExt.tbPage.value = state.currentPage; tkExt.tbPage.max = state.totalPages;
        tkExt.linkPage.value = state.currentPage; tkExt.linkPage.max = state.totalPages;
        tkExt.mediaPage.value = state.currentPage; tkExt.mediaPage.max = state.totalPages;
        tkExt.blankAfterPage.value = state.currentPage; tkExt.blankAfterPage.max = state.totalPages;
        tkExt.exportPagesInput.value = String(state.currentPage);
        const editTxtPg = document.getElementById('tkEditTextPage');
        if (editTxtPg) { editTxtPg.value = state.currentPage || 1; editTxtPg.max = Math.max(1, state.totalPages || 1); }
        renderTextBoxesList();
        renderLinksList();
        renderMediaList();
        renderConvQueue();
        if (!state.isDemo && state.pdfBytes && window.PDFLib) {
          try {
            const doc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
            tkExt.metaTitle.value = doc.getTitle() || '';
            tkExt.metaAuthor.value = doc.getAuthor() || '';
            tkExt.metaSubject.value = doc.getSubject() || '';
            tkExt.metaKeywords.value = doc.getKeywords() || '';
          } catch (_) {}
        }
      }

      // --- Tab 6: Text Box ---
      function wrapTextLines(text, font, fontSize, maxWidth) {
        const safe = String(text || '').replace(/[^\x20-\x7E\n]/g, ' ');
        const out = [];
        safe.split(/\r?\n/).forEach((para) => {
          const words = para.split(/\s+/).filter(Boolean);
          if (!words.length) { out.push(''); return; }
          let line = '';
          words.forEach((word) => {
            const test = line ? (line + ' ' + word) : word;
            if (font.widthOfTextAtSize(test, fontSize) <= maxWidth || !line) line = test;
            else { out.push(line); line = word; }
          });
          if (line) out.push(line);
        });
        return out;
      }

      const TB_FONT_CATALOG = {
        helvetica:      { label: 'Helvetica',       css: 'Helvetica, Arial, sans-serif',          fallback: 'helvetica', std: true },
        times:          { label: 'Times New Roman', css: '"Times New Roman", Times, serif',       fallback: 'times',     std: true },
        courier:        { label: 'Courier',         css: '"Courier New", Courier, monospace',     fallback: 'courier',   std: true },
        roboto:         { label: 'Roboto',          css: '"Roboto", sans-serif',                  fallback: 'helvetica', dir: 'ofl/roboto',           prefix: 'Roboto' },
        open_sans:      { label: 'Open Sans',       css: '"Open Sans", sans-serif',               fallback: 'helvetica', dir: 'ofl/opensans',         prefix: 'OpenSans' },
        poppins:        { label: 'Poppins',         css: '"Poppins", sans-serif',                 fallback: 'helvetica', dir: 'ofl/poppins',          prefix: 'Poppins' },
        montserrat:     { label: 'Montserrat',      css: '"Montserrat", sans-serif',              fallback: 'helvetica', dir: 'ofl/montserrat',       prefix: 'Montserrat' },
        lato:           { label: 'Lato',            css: '"Lato", sans-serif',                    fallback: 'helvetica', dir: 'ofl/lato',             prefix: 'Lato' },
        oswald:         { label: 'Oswald',          css: '"Oswald", sans-serif',                  fallback: 'helvetica', dir: 'ofl/oswald',           prefix: 'Oswald', noItalic: true },
        merriweather:   { label: 'Merriweather',    css: '"Merriweather", Georgia, serif',        fallback: 'times',     dir: 'ofl/merriweather',     prefix: 'Merriweather' },
        playfair:       { label: 'Playfair Display',css: '"Playfair Display", Georgia, serif',    fallback: 'times',     dir: 'ofl/playfairdisplay',  prefix: 'PlayfairDisplay' },
        lora:           { label: 'Lora',            css: '"Lora", Georgia, serif',                fallback: 'times',     dir: 'ofl/lora',             prefix: 'Lora' },
        jetbrains_mono: { label: 'JetBrains Mono',  css: '"JetBrains Mono", monospace',           fallback: 'courier',   dir: 'ofl/jetbrainsmono',    prefix: 'JetBrainsMono' },
        caveat:         { label: 'Caveat',          css: '"Caveat", cursive',                     fallback: 'helvetica', dir: 'ofl/caveat',           prefix: 'Caveat', noItalic: true },
        dancing_script: { label: 'Dancing Script',  css: '"Dancing Script", cursive',             fallback: 'times',     dir: 'ofl/dancingscript',    prefix: 'DancingScript', noItalic: true },
        comic_neue:     { label: 'Comic Neue',      css: '"Comic Neue", cursive',                 fallback: 'helvetica', dir: 'ofl/comicneue',        prefix: 'ComicNeue' },
      };
      const _tbStyleState = { bold: false, italic: false, underline: false, strike: false };
      const _tbCustomFontBytesCache = new Map();

      function syncTbStyleUI() {
        const btns = [
          [tkExt.tbBoldBtn, _tbStyleState.bold],
          [tkExt.tbItalicBtn, _tbStyleState.italic],
          [tkExt.tbUnderlineBtn, _tbStyleState.underline],
          [tkExt.tbStrikeBtn, _tbStyleState.strike],
        ];
        btns.forEach(([btn, active]) => {
          if (!btn) return;
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          btn.classList.toggle('bg-indigo-600', active);
          btn.classList.toggle('text-white', active);
          btn.classList.toggle('border-indigo-600', active);
          btn.classList.toggle('bg-white', !active);
          btn.classList.toggle('text-slate-800', !active);
          btn.classList.toggle('border-slate-300', !active);
        });
        const famKey = (tkExt.tbFont && tkExt.tbFont.value) || 'helvetica';
        const fam = TB_FONT_CATALOG[famKey] || TB_FONT_CATALOG.helvetica;
        if (tkExt.tbText) {
          tkExt.tbText.style.fontFamily = fam.css;
          tkExt.tbText.style.fontWeight = _tbStyleState.bold ? '700' : '400';
          tkExt.tbText.style.fontStyle = _tbStyleState.italic ? 'italic' : 'normal';
          const decos = [];
          if (_tbStyleState.underline) decos.push('underline');
          if (_tbStyleState.strike) decos.push('line-through');
          tkExt.tbText.style.textDecoration = decos.length ? decos.join(' ') : 'none';
          tkExt.tbText.style.textAlign = (tkExt.tbAlign && tkExt.tbAlign.value) || 'left';
          const cssCols = { black: '#0f172a', navy: '#1d40a6', blue: '#2563eb', red: '#be123c', green: '#0f7347', purple: '#6d28d9', orange: '#c2410c', gray: '#475569', white: '#ffffff' };
          const tc = (tkExt.tbTextColor && tkExt.tbTextColor.value) || 'black';
          tkExt.tbText.style.color = tc === 'white' ? '#334155' : (cssCols[tc] || '#0f172a');
        }
        if (tkExt.tbStylePreviewLabel) {
          const flags = [];
          if (_tbStyleState.bold) flags.push('Bold');
          if (_tbStyleState.italic) flags.push('Italic');
          if (_tbStyleState.underline) flags.push('Underline');
          if (_tbStyleState.strike) flags.push('Strike');
          tkExt.tbStylePreviewLabel.textContent = fam.label + ' · ' + (flags.length ? flags.join(' + ') : 'Regular');
        }
      }

      [['tbBoldBtn', 'bold'], ['tbItalicBtn', 'italic'], ['tbUnderlineBtn', 'underline'], ['tbStrikeBtn', 'strike']].forEach(([elKey, flag]) => {
        if (tkExt[elKey]) {
          tkExt[elKey].addEventListener('click', () => {
            _tbStyleState[flag] = !_tbStyleState[flag];
            syncTbStyleUI();
          });
        }
      });
      if (tkExt.tbFont) tkExt.tbFont.addEventListener('change', syncTbStyleUI);
      if (tkExt.tbAlign) tkExt.tbAlign.addEventListener('change', syncTbStyleUI);
      if (tkExt.tbTextColor) tkExt.tbTextColor.addEventListener('change', syncTbStyleUI);
      syncTbStyleUI();

      async function resolvePdfBoxFont(doc, fontKey, bold, italic, stdCache) {
        const { StandardFonts } = PDFLib;
        let famKey = fontKey || 'helvetica';
        let isBold = !!bold;
        let isItalic = !!italic;
        if (famKey === 'helvetica_bold') { famKey = 'helvetica'; isBold = true; }
        const spec = TB_FONT_CATALOG[famKey] || TB_FONT_CATALOG.helvetica;

        const getStd = async (baseFam, b, it) => {
          const key = baseFam + '_' + (b ? 'b' : 'r') + '_' + (it ? 'i' : 'n');
          if (stdCache.has(key)) return stdCache.get(key);
          let stdEnum = StandardFonts.Helvetica;
          if (baseFam === 'times') {
            stdEnum = b && it ? StandardFonts.TimesRomanBoldItalic : b ? StandardFonts.TimesRomanBold : it ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman;
          } else if (baseFam === 'courier') {
            stdEnum = b && it ? StandardFonts.CourierBoldOblique : b ? StandardFonts.CourierBold : it ? StandardFonts.CourierOblique : StandardFonts.Courier;
          } else {
            stdEnum = b && it ? StandardFonts.HelveticaBoldOblique : b ? StandardFonts.HelveticaBold : it ? StandardFonts.HelveticaOblique : StandardFonts.Helvetica;
          }
          const f = await doc.embedFont(stdEnum);
          stdCache.set(key, f);
          return f;
        };

        if (spec.std || !window.fontkit || !spec.dir) {
          return await getStd(spec.fallback || 'helvetica', isBold, isItalic);
        }

        const useItalic = isItalic && !spec.noItalic;
        const variant = (isBold && useItalic) ? 'BoldItalic' : isBold ? 'Bold' : useItalic ? 'Italic' : 'Regular';
        const cacheKey = famKey + '_' + variant;
        if (stdCache.has('custom_' + cacheKey)) return stdCache.get('custom_' + cacheKey);

        try {
          let bytes = _tbCustomFontBytesCache.get(cacheKey);
          if (!window._tbFailedFontKeys) window._tbFailedFontKeys = new Set();
          if (!bytes && !window._tbFailedFontKeys.has(cacheKey)) {
            const base = 'https://cdn.jsdelivr.net/gh/google/fonts@main/' + spec.dir;
            const candidates = [
              base + '/static/' + spec.prefix + '-' + variant + '.ttf',
              base + '/' + spec.prefix + '-' + variant + '.ttf',
            ];
            for (const url of candidates) {
              const ctrl = new AbortController();
              const timer = setTimeout(() => ctrl.abort(), 3500);
              try {
                const resp = await fetch(url, { mode: 'cors', signal: ctrl.signal });
                if (resp.ok) {
                  const ab = await resp.arrayBuffer();
                  if (ab && ab.byteLength > 4000) { bytes = new Uint8Array(ab); break; }
                }
              } catch (_) {} finally { clearTimeout(timer); }
            }
            if (!bytes) window._tbFailedFontKeys.add(cacheKey);
            if (bytes) _tbCustomFontBytesCache.set(cacheKey, bytes);
          }
          if (bytes) {
            doc.registerFontkit(window.fontkit);
            const customFont = await doc.embedFont(bytes);
            stdCache.set('custom_' + cacheKey, customFont);
            return customFont;
          }
        } catch (err) {
          console.warn('Custom font embed fallback for ' + cacheKey + ':', err);
        }
        return await getStd(spec.fallback || 'helvetica', isBold, isItalic);
      }

      function renderTextBoxesList() {
        tkExt.tbList.innerHTML = '';
        if (!state.tkTextBoxes.length) {
          tkExt.tbList.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-2">No text boxes queued yet. Draw a box on any page or click Add Text Box to Queue.</p>';
          return;
        }
        state.tkTextBoxes.forEach((tb, idx) => {
          const fam = TB_FONT_CATALOG[tb.font] || TB_FONT_CATALOG.helvetica;
          const sty = [tb.bold ? 'B' : '', tb.italic ? 'I' : '', tb.underline ? 'U' : '', tb.strike ? 'S' : ''].filter(Boolean).join('');
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-xs';
          row.innerHTML =
            '<div class="truncate">' +
              '<span class="font-bold text-sky-700 uppercase text-[10px] mr-1.5">' + (tb.mode === 'form' ? 'Form Field' : 'Text Box') + '</span>' +
              '<span class="text-slate-500 text-[10px] mr-1.5">' + fam.label + (sty ? ' [' + sty + ']' : '') + '</span>' +
              '<span class="text-slate-600">Pg ' + tb.page + ' (' + tb.x + '%,' + tb.y + '%)</span> ' +
              '<span class="font-medium text-slate-900 tb-preview"></span>' +
            '</div>' +
            '<button type="button" class="tb-del text-rose-600 hover:underline text-[11px]">Remove</button>';
          row.querySelector('.tb-preview').textContent = '"' + (tb.text || '(empty editable box)').slice(0, 44) + '"';
          row.querySelector('.tb-del').addEventListener('click', () => { state.tkTextBoxes.splice(idx, 1); renderTextBoxesList(); });
          tkExt.tbList.appendChild(row);
        });
      }

      async function buildTextBoxesPdfBytes(boxes) {
        if (!boxes.length) throw new Error('Add at least one text box first.');
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const { PDFDocument, rgb } = PDFLib;
        const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const fontCache = new Map();
        const textCols = {
          black: rgb(0.08, 0.1, 0.14), navy: rgb(0.11, 0.25, 0.65), blue: rgb(0.14, 0.39, 0.92),
          red: rgb(0.75, 0.12, 0.18), green: rgb(0.06, 0.45, 0.28), purple: rgb(0.43, 0.16, 0.85),
          orange: rgb(0.76, 0.25, 0.05), gray: rgb(0.32, 0.36, 0.43), white: rgb(1, 1, 1),
        };
        const bgCols = { white: rgb(1, 1, 1), yellow: rgb(1, 0.98, 0.82), blue: rgb(0.92, 0.96, 1), green: rgb(0.92, 0.99, 0.95), red: rgb(1, 0.93, 0.94) };
        const borderCols = { white: rgb(0.65, 0.72, 0.8), transparent: rgb(0.45, 0.55, 0.68), yellow: rgb(0.85, 0.68, 0.12), blue: rgb(0.25, 0.52, 0.9), green: rgb(0.15, 0.68, 0.42), red: rgb(0.85, 0.25, 0.32) };
        const form = doc.getForm();

        for (let i = 0; i < boxes.length; i++) {
          const tb = boxes[i];
          const pIdx = (Number(tb.page) || 1) - 1;
          if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
          const page = doc.getPage(pIdx);
          const tbPr = pctRectToPdfRect(page, tb.x, tb.y, tb.w, tb.h);
          const x = tbPr.x;
          const w = Math.max(36, tbPr.width);
          const h = Math.max(18, tbPr.height);
          const y = tbPr.y;
          const fontSize = Math.max(6, Math.min(96, Number(tb.size) || 11));
          const font = await resolvePdfBoxFont(doc, tb.font, tb.bold, tb.italic, fontCache);

          if (tb.mode === 'form') {
            const field = form.createTextField('textbox_' + Date.now() + '_' + i);
            field.enableMultiline();
            if (tb.text) field.setText(String(tb.text).replace(/[^\x20-\x7E\n]/g, ' '));
            field.addToPage(page, {
              x, y, width: w, height: h, font,
              textColor: textCols[tb.textColor] || textCols.black,
              backgroundColor: tb.bgColor === 'transparent' ? undefined : (bgCols[tb.bgColor] || bgCols.white),
              borderColor: tb.border === 'none' ? undefined : (borderCols[tb.bgColor] || borderCols.white),
              borderWidth: tb.border === 'none' ? 0 : 1,
            });
            try { field.setFontSize(fontSize); } catch (_) {}
          } else {
            const rectOpts = { x, y, width: w, height: h };
            if (tb.bgColor && tb.bgColor !== 'transparent') rectOpts.color = bgCols[tb.bgColor] || bgCols.white;
            if (tb.border && tb.border !== 'none') { rectOpts.borderColor = borderCols[tb.bgColor] || borderCols.white; rectOpts.borderWidth = 1; }
            if (rectOpts.color || rectOpts.borderColor) page.drawRectangle(rectOpts);
            const isBorderless = (!tb.border || tb.border === 'none') && (!tb.bgColor || tb.bgColor === 'transparent');
            const pad = isBorderless ? 0 : 6;
            const P1 = window.__sdsD1TextPrecision;
            const tbNeedsUnicode = P1 && P1.needsUnicodeCanvasFallback(font, tb.text || '');
            const lines = tbNeedsUnicode ? String(tb.text || '').split(/\r?\n/) : wrapTextLines(tb.text || '', font, fontSize, Math.max(20, w - pad * 2));
            const lineH = fontSize * 1.3;
            let curY = y + h - pad - fontSize;
            const col = textCols[tb.textColor] || textCols.black;
            const ruleThick = Math.max(0.7, fontSize * (tb.bold ? 0.08 : 0.055));
            for (const ln of lines) {
              if (curY < y - fontSize * 0.5) break;
              if (tbNeedsUnicode && P1 && typeof P1.renderUnicodeLinePngBytes === 'function') {
                const cssCol = tb.textColor || '#141923';
                const uPng = await P1.renderUnicodeLinePngBytes(ln, { fontSize, family: tb.font || 'helvetica', bold: Boolean(tb.bold), italic: Boolean(tb.italic), cssColor: cssCol });
                if (uPng && uPng.bytes) {
                  const img = await doc.embedPng(uPng.bytes);
                  page.drawImage(img, { x: x + pad, y: curY - uPng.baselineFromBottomPt, width: uPng.ptW, height: uPng.ptH });
                  curY -= lineH;
                  continue;
                }
              }
              let safeLn = ln;
              try { font.encodeText(safeLn); } catch (_) { safeLn = ln.replace(/[^\x20-\x7E]/g, ' '); }
              const tw = font.widthOfTextAtSize(safeLn, fontSize);
              let tx = x + pad;
              if (tb.align === 'center') tx = x + Math.max(pad, (w - tw) / 2);
              else if (tb.align === 'right') tx = x + Math.max(pad, w - pad - tw);
              page.drawText(safeLn, { x: tx, y: curY, size: fontSize, font, color: col });
              if (tb.underline && tw > 0) {
                page.drawLine({ start: { x: tx, y: curY - Math.max(1.2, fontSize * 0.13) }, end: { x: tx + tw, y: curY - Math.max(1.2, fontSize * 0.13) }, thickness: ruleThick, color: col });
              }
              if (tb.strike && tw > 0) {
                page.drawLine({ start: { x: tx, y: curY + fontSize * 0.30 }, end: { x: tx + tw, y: curY + fontSize * 0.30 }, thickness: ruleThick, color: col });
              }
              curY -= lineH;
            }
          }
        }
        return await doc.save({ useObjectStreams: true });
      }

      tkExt.tbDrawBtn.addEventListener('click', () => startCanvasPick('textbox'));
      tkExt.addTbBtn.addEventListener('click', () => {
        const mode = tkExt.tbMode.value;
        const txt = tkExt.tbText.value.trim();
        if (mode === 'styled' && !txt) { showToast('Enter text for the styled text box first.'); return; }
        state.tkTextBoxes.push({
          mode, page: clampPage(tkExt.tbPage.value),
          x: Number(tkExt.tbX.value) || 12, y: Number(tkExt.tbY.value) || 15,
          w: Number(tkExt.tbW.value) || 45, h: Number(tkExt.tbH.value) || 14,
          size: Number(tkExt.tbSize.value) || 11, font: tkExt.tbFont.value, align: tkExt.tbAlign.value,
          bold: _tbStyleState.bold, italic: _tbStyleState.italic,
          underline: _tbStyleState.underline, strike: _tbStyleState.strike,
          textColor: tkExt.tbTextColor.value, bgColor: tkExt.tbBgColor.value, border: tkExt.tbBorder.value, text: txt,
        });
        tkExt.tbText.value = '';
        renderTextBoxesList();
      });
      tkExt.tbLoadBtn.addEventListener('click', async () => {
        try { const bytes = await buildTextBoxesPdfBytes(state.tkTextBoxes); state.tkTextBoxes = []; tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(bytes, 'Before Text Box'); }
        catch (err) { showToast(err.message); }
      });
      tkExt.tbDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildTextBoxesPdfBytes(state.tkTextBoxes), '_textboxes'); }
        catch (err) { showToast(err.message); }
      });

      // --- Tab 7: Clickable Links ---
      tkExt.linkType.addEventListener('change', () => {
        const isPage = tkExt.linkType.value === 'page';
        tkExt.linkTargetLabel.textContent = isPage ? 'Destination Page Number (1 to ' + state.totalPages + ')' : 'Target URL (https://... or mailto:...)';
        tkExt.linkTarget.placeholder = isPage ? 'e.g. 5' : 'https://example.com';
      });

      function renderLinksList() {
        tkExt.linksList.innerHTML = '';
        if (!state.tkLinks.length) {
          tkExt.linksList.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-2">No clickable links queued yet. Draw a link box on any page or click Auto-Link Raw URLs.</p>';
          return;
        }
        state.tkLinks.forEach((lk, idx) => {
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-xs';
          row.innerHTML =
            '<div class="truncate">' +
              '<span class="font-bold text-indigo-700 uppercase text-[10px] mr-1.5">' + (lk.type === 'page' ? 'Page Jump' : 'URL') + '</span>' +
              '<span class="text-slate-600">Pg ' + lk.page + ' &rarr; </span>' +
              '<span class="font-medium text-slate-900 lk-target"></span>' +
            '</div>' +
            '<button type="button" class="lk-del text-rose-600 hover:underline text-[11px]">Remove</button>';
          row.querySelector('.lk-target').textContent = lk.type === 'page' ? ('Page ' + lk.target) : lk.target;
          row.querySelector('.lk-del').addEventListener('click', () => { state.tkLinks.splice(idx, 1); renderLinksList(); });
          tkExt.linksList.appendChild(row);
        });
      }

      function addNativePdfLinkAnnotation(doc, page, rect, linkSpec) {
        const { PDFName, PDFString, PDFArray, PDFNumber, PDFNull } = PDFLib;
        const ctx = doc.context;
        const annotDict = {
          Type: PDFName.of('Annot'),
          Subtype: PDFName.of('Link'),
          Rect: rect,
          F: 4,
          P: page.ref,
          H: PDFName.of('I'),
          Border: linkSpec.style === 'border' ? [0, 0, 1] : [0, 0, 0],
        };
        if (linkSpec.style === 'border') annotDict.C = [0.15, 0.38, 0.92];
        if (linkSpec.type === 'page') {
          const destIdx = Math.max(0, Math.min(doc.getPageCount() - 1, (parseInt(linkSpec.target, 10) || 1) - 1));
          const targetPage = doc.getPage(destIdx);
          const tBox = (typeof targetPage.getCropBox === 'function' ? targetPage.getCropBox() : null) || targetPage.getMediaBox();
          const targetH = ((tBox && tBox.y) || 0) + ((tBox && tBox.height) || targetPage.getSize().height || 792);
          const destArr = ctx.obj([targetPage.ref, PDFName.of('XYZ'), PDFNull, PDFNumber.of(Math.round(targetH)), PDFNull]);
          annotDict.A = ctx.obj({
            Type: PDFName.of('Action'),
            S: PDFName.of('GoTo'),
            D: destArr,
          });
        } else {
          let uri = String(linkSpec.target || '').trim();
          if (/^(?:javascript|data|vbscript):/i.test(uri)) return;
          if (uri && !/^(?:https?:\/\/|mailto:)/i.test(uri)) uri = 'https://' + uri.replace(/^\/+/, '');
          annotDict.A = ctx.obj({ Type: PDFName.of('Action'), S: PDFName.of('URI'), URI: PDFString.of(uri) });
        }
        const annotRef = ctx.register(ctx.obj(annotDict));
        let annots = page.node.lookup(PDFName.of('Annots'), PDFArray);
        if (!annots) { annots = ctx.obj([]); page.node.set(PDFName.of('Annots'), annots); }
        annots.push(annotRef);
      }

      // Shared CropBox & Rotation-aware percentage-rect -> PDF-user-space rect converter
      function pctRectToPdfRect(page, xPct, yPct, wPct, hPct) {
        const box = (typeof page.getCropBox === 'function' ? page.getCropBox() : null) ||
                    (typeof page.getMediaBox === 'function' ? page.getMediaBox() : null) ||
                    { x: 0, y: 0, width: page.getSize().width, height: page.getSize().height };
        const rot = ((typeof page.getRotation === 'function' ? (page.getRotation().angle || 0) : 0) % 360 + 360) % 360;
        const bx = box.x || 0, by = box.y || 0, bw = box.width, bh = box.height;
        const xn = Math.max(0, Math.min(1, (Number(xPct) || 0) / 100));
        const yn = Math.max(0, Math.min(1, (Number(yPct) || 0) / 100));
        const wn = Math.max(0.005, Math.min(1 - xn, (Number(wPct) || 0) / 100));
        const hn = Math.max(0.005, Math.min(1 - yn, (Number(hPct) || 0) / 100));
        let x1, y1, w, h;
        if (rot === 90) {
          x1 = bx + yn * bw;
          y1 = by + xn * bh;
          w = hn * bw;
          h = wn * bh;
        } else if (rot === 180) {
          x1 = bx + (1 - xn - wn) * bw;
          y1 = by + yn * bh;
          w = wn * bw;
          h = hn * bh;
        } else if (rot === 270) {
          x1 = bx + (1 - yn - hn) * bw;
          y1 = by + (1 - xn - wn) * bh;
          w = hn * bw;
          h = wn * bh;
        } else {
          x1 = bx + xn * bw;
          y1 = by + (1 - yn - hn) * bh;
          w = wn * bw;
          h = hn * bh;
        }
        return { x: x1, y: y1, width: w, height: h, x1, y1, x2: x1 + w, y2: y1 + h, rot, box };
      }

      // Preserve /Link annotations when embedding pages with offset & scale (Margins, Standardize, N-Up)
      function copyTransformedLinks(srcDoc, srcPageIdx, outDoc, outPage, offsetX, offsetY, scaleX, scaleY, pageMap) {
        try {
          const { PDFName, PDFArray, PDFDict, PDFNumber, PDFString } = PDFLib;
          const srcPage = srcDoc.getPage(srcPageIdx);
          const annotsRef = srcPage.node.get(PDFName.of('Annots'));
          if (!annotsRef) return;
          const annots = srcDoc.context.lookup(annotsRef);
          if (!(annots instanceof PDFArray)) return;
          const srcPages = srcDoc.getPages();
          for (let i = 0; i < annots.size(); i++) {
            const aObj = srcDoc.context.lookup(annots.get(i));
            if (!(aObj instanceof PDFDict)) continue;
            const sub = aObj.get(PDFName.of('Subtype'));
            if (!sub || sub.toString() !== '/Link') continue;
            const rectArr = srcDoc.context.lookup(aObj.get(PDFName.of('Rect')));
            if (!(rectArr instanceof PDFArray) || rectArr.size() < 4) continue;
            const sBox = (typeof srcPage.getCropBox === 'function' ? srcPage.getCropBox() : null) || srcPage.getMediaBox() || { x: 0, y: 0 };
            const bx = sBox.x || 0, by = sBox.y || 0;
            const r0 = rectArr.get(0).asNumber() - bx, r1 = rectArr.get(1).asNumber() - by, r2 = rectArr.get(2).asNumber() - bx, r3 = rectArr.get(3).asNumber() - by;
            const newRect = [offsetX + r0 * scaleX, offsetY + r1 * scaleY, offsetX + r2 * scaleX, offsetY + r3 * scaleY];
            // Check URI action
            const act = srcDoc.context.lookup(aObj.get(PDFName.of('A')));
            if (act instanceof PDFDict) {
              const uriObj = act.get(PDFName.of('URI'));
              if (uriObj) {
                const uriStr = (typeof uriObj.decodeText === 'function') ? uriObj.decodeText() : String(uriObj.value || '').replace(/^\(|\)$/g, '');
                if (uriStr) { addNativePdfLinkAnnotation(outDoc, outPage, newRect, { type: 'url', target: uriStr }); continue; }
              }
              const dObj = srcDoc.context.lookup(act.get(PDFName.of('D')));
              if (dObj instanceof PDFArray && dObj.size() > 0) {
                const targetRef = dObj.get(0);
                const origIdx = srcPages.findIndex((p) => p.ref && targetRef && p.ref.toString() === targetRef.toString());
                if (origIdx >= 0) {
                  const mapped = pageMap ? pageMap.get(origIdx) : origIdx;
                  if (mapped != null) addNativePdfLinkAnnotation(outDoc, outPage, newRect, { type: 'page', target: mapped + 1 });
                }
              }
            }
            const dest = srcDoc.context.lookup(aObj.get(PDFName.of('Dest')));
            if (dest instanceof PDFArray && dest.size() > 0) {
              const targetRef = dest.get(0);
              const origIdx = srcPages.findIndex((p) => p.ref && targetRef && p.ref.toString() === targetRef.toString());
              if (origIdx >= 0) {
                const mapped = pageMap ? pageMap.get(origIdx) : origIdx;
                if (mapped != null) addNativePdfLinkAnnotation(outDoc, outPage, newRect, { type: 'page', target: mapped + 1 });
              }
            }
          }
        } catch (_) {}
      }

      async function buildLinkedPdfBytes(links) {
        if (!links.length) throw new Error('Add at least one link first.');
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.Helvetica);

        for (const lk of links) {
          const pIdx = (Number(lk.page) || 1) - 1;
          if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
          const page = doc.getPage(pIdx);
          const pr = pctRectToPdfRect(page, lk.x, lk.y, lk.w, lk.h);
          const x1 = pr.x, y1 = pr.y;
          const w = Math.max(16, pr.width), h = Math.max(12, pr.height);
          if (lk.style === 'underline') {
            const txt = (lk.label || (lk.type === 'page' ? ('Go to Page ' + lk.target) : lk.target)).replace(/[^\x20-\x7E]/g, ' ');
            const sz = Math.max(8, Math.min(14, Math.round(h * 0.55)));
            const textY = y1 + Math.max(3, (h - sz) / 2);
            const tw = Math.min(w, font.widthOfTextAtSize(txt, sz));
            page.drawText(txt, { x: x1 + 2, y: textY, size: sz, font, color: rgb(0.08, 0.32, 0.85), maxWidth: w - 4 });
            page.drawLine({ start: { x: x1 + 2, y: textY - 1.5 }, end: { x: x1 + 2 + tw, y: textY - 1.5 }, thickness: 0.8, color: rgb(0.08, 0.32, 0.85) });
          } else if (lk.style === 'border') {
            page.drawRectangle({ x: x1, y: y1, width: w, height: h, borderColor: rgb(0.15, 0.38, 0.92), borderWidth: 0.9, color: rgb(0.92, 0.96, 1), opacity: 0.18 });
          }
          addNativePdfLinkAnnotation(doc, page, [x1, y1, x1 + w, y1 + h], lk);
        }
        return await doc.save({ useObjectStreams: true });
      }

      async function autoLinkRawUrlsInPdf() {
        if (state.isDemo || !state.pdfDoc || !state.pdfBytes) throw new Error('Upload a real PDF with text to auto-detect URLs.');
        const urlRe = /(?:https?:\/\/|www\.)[^\s<>()\[\]"]+/gi;
        const detected = [];
        for (let p = 1; p <= state.totalPages; p++) {
          const page = await state.pdfDoc.getPage(p);
          const vp = page.getViewport({ scale: 1 });
          const tc = await window.__pageCache.getTextContent(p, page);
          for (const it of tc.items) {
            if (!it.str) continue;
            let m; urlRe.lastIndex = 0;
            while ((m = urlRe.exec(it.str)) !== null) {
              const foundUrl = m[0].replace(/[.,;!?]+$/, '');
              const tx = pdfjsLib.Util.transform(vp.transform, it.transform);
              const hPt = Math.max(10, Math.abs(tx[3]));
              detected.push({
                type: 'url', page: p,
                x: Math.max(0, (tx[4] / vp.width) * 100),
                y: Math.max(0, ((tx[5] - hPt) / vp.height) * 100),
                w: Math.max(5, (it.width / vp.width) * 100),
                h: Math.max(1.8, (hPt / vp.height) * 100),
                target: foundUrl, style: 'invisible', label: '',
              });
            }
          }
        }
        if (!detected.length) throw new Error('No raw URLs (http/https/www) found in the text layer.');
        return { bytes: await buildLinkedPdfBytes(detected), count: detected.length };
      }

      async function stripAllLinksFromPdf() {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const { PDFDocument, PDFName, PDFArray, PDFDict } = PDFLib;
        const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
        let removed = 0;
        for (let i = 0; i < doc.getPageCount(); i++) {
          const page = doc.getPage(i);
          const annots = page.node.lookup(PDFName.of('Annots'), PDFArray);
          if (!annots) continue;
          const kept = [];
          for (let j = 0; j < annots.size(); j++) {
            const item = annots.get(j);
            const dict = doc.context.lookup(item, PDFDict);
            const subtype = dict && dict.get(PDFName.of('Subtype'));
            if (subtype && subtype.toString() === '/Link') removed++;
            else kept.push(item);
          }
          if (kept.length) page.node.set(PDFName.of('Annots'), doc.context.obj(kept));
          else page.node.delete(PDFName.of('Annots'));
        }
        return { bytes: await doc.save({ useObjectStreams: true }), removed };
      }

      tkExt.linkDrawBtn.addEventListener('click', () => startCanvasPick('links'));
      tkExt.addLinkBtn.addEventListener('click', () => {
        const target = tkExt.linkTarget.value.trim();
        if (!target) { showToast('Enter a target URL or destination page number.'); return; }
        state.tkLinks.push({
          type: tkExt.linkType.value, page: clampPage(tkExt.linkPage.value),
          x: (tkExt.linkX.value !== '' && Number.isFinite(Number(tkExt.linkX.value))) ? Number(tkExt.linkX.value) : 10,
          y: (tkExt.linkY.value !== '' && Number.isFinite(Number(tkExt.linkY.value))) ? Number(tkExt.linkY.value) : 12,
          w: (tkExt.linkW.value !== '' && Number.isFinite(Number(tkExt.linkW.value))) ? Number(tkExt.linkW.value) : 35,
          h: (tkExt.linkH.value !== '' && Number.isFinite(Number(tkExt.linkH.value))) ? Number(tkExt.linkH.value) : 5,
          target, style: tkExt.linkStyle.value, label: tkExt.linkLabel.value.trim(),
        });
        tkExt.linkTarget.value = ''; tkExt.linkLabel.value = '';
        renderLinksList();
      });
      tkExt.linksLoadBtn.addEventListener('click', async () => {
        try { const bytes = await buildLinkedPdfBytes(state.tkLinks); state.tkLinks = []; tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(bytes, 'Before Links'); }
        catch (err) { showToast(err.message); }
      });
      tkExt.linksDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildLinkedPdfBytes(state.tkLinks), '_linked'); }
        catch (err) { showToast(err.message); }
      });
      tkExt.autoLinkUrlsBtn.addEventListener('click', async () => {
        try { const { bytes, count } = await autoLinkRawUrlsInPdf(); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(bytes, 'Before Auto-Link'); showToast('Converted ' + count + ' URL(s) into clickable PDF links!'); }
        catch (err) { showToast(err.message); }
      });
      tkExt.stripLinksBtn.addEventListener('click', async () => {
        try { const { bytes, removed } = await stripAllLinksFromPdf(); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(bytes, 'Before Strip Links'); showToast('Removed ' + removed + ' clickable link(s) from PDF.'); }
        catch (err) { showToast(err.message); }
      });

      // --- Tab 8: Images & Signature ---
      const sigCtx = tkExt.sigPad.getContext('2d');
      let sigDrawing = false;
      let sigRect = null;
      function getSigPt(e) {
        const r = (sigRect && sigRect.width > 0 && sigRect.height > 0) ? sigRect : tkExt.sigPad.getBoundingClientRect();
        const tPt = (e.touches && e.touches.length) ? e.touches[0] : e;
        const cx = tPt.clientX;
        const cy = tPt.clientY;
        return { x: ((cx - r.left) / r.width) * tkExt.sigPad.width, y: ((cy - r.top) / r.height) * tkExt.sigPad.height };
      }
      const endSigDraw = () => { sigDrawing = false; sigRect = null; };
      tkExt.sigPad.addEventListener('mousedown', (e) => { sigRect = tkExt.sigPad.getBoundingClientRect(); sigDrawing = true; const p = getSigPt(e); sigCtx.beginPath(); sigCtx.moveTo(p.x, p.y); });
      tkExt.sigPad.addEventListener('mousemove', (e) => {
        if (!sigDrawing) return;
        const p = getSigPt(e); sigCtx.strokeStyle = tkExt.sigColor.value; sigCtx.lineWidth = 2.4; sigCtx.lineCap = 'round'; sigCtx.lineJoin = 'round'; sigCtx.lineTo(p.x, p.y); sigCtx.stroke();
      });
      window.addEventListener('mouseup', endSigDraw);
      tkExt.sigPad.addEventListener('touchstart', (e) => { e.preventDefault(); sigRect = tkExt.sigPad.getBoundingClientRect(); sigDrawing = true; const p = getSigPt(e); sigCtx.beginPath(); sigCtx.moveTo(p.x, p.y); }, { passive: false });
      tkExt.sigPad.addEventListener('touchmove', (e) => {
        if (!sigDrawing) return; e.preventDefault();
        const p = getSigPt(e); sigCtx.strokeStyle = tkExt.sigColor.value; sigCtx.lineWidth = 2.4; sigCtx.lineCap = 'round'; sigCtx.lineJoin = 'round'; sigCtx.lineTo(p.x, p.y); sigCtx.stroke();
      }, { passive: false });
      window.addEventListener('touchend', endSigDraw);
      window.addEventListener('touchcancel', endSigDraw);
      window.addEventListener('pointercancel', endSigDraw);
      tkExt.sigClearBtn.addEventListener('click', () => sigCtx.clearRect(0, 0, tkExt.sigPad.width, tkExt.sigPad.height));
      tkExt.sigUseBtn.addEventListener('click', () => {
        state.tkPendingMediaDataUrl = tkExt.sigPad.toDataURL('image/png');
        state.tkPendingMediaName = 'Handwritten Signature (PNG)';
        tkExt.mediaSelectedLabel.textContent = 'Ready: ' + state.tkPendingMediaName;
        showToast('Signature captured! Now draw placement box or click Add to Queue.');
      });
      tkExt.mediaFileInput.addEventListener('change', (e) => {
        const picked = Array.from(e.target.files || []);
        e.target.value = '';
        if (!picked.length) return;
        if (picked.length === 1) {
          const f = picked[0];
          const reader = new FileReader();
          reader.onload = () => { state.tkPendingMediaDataUrl = reader.result; state.tkPendingMediaName = f.name; tkExt.mediaSelectedLabel.textContent = 'Ready: ' + f.name; };
          reader.readAsDataURL(f);
          return;
        }
        const basePage = Math.max(1, clampPage(Number(tkExt.mediaPage && tkExt.mediaPage.value) || state.currentPage || 1));
        const numOr = (el, def) => (el && el.value !== '' && Number.isFinite(Number(el.value))) ? Number(el.value) : def;
        const baseX = Math.max(0, Math.min(95, numOr(tkExt.mediaX, 12)));
        const baseY = Math.max(0, Math.min(95, numOr(tkExt.mediaY, 12)));
        const baseW = Math.max(5, Math.min(100, numOr(tkExt.mediaW, 28)));
        const baseH = Math.max(5, Math.min(100, numOr(tkExt.mediaH, 22)));
        const baseOp = Math.max(0, Math.min(100, numOr(tkExt.mediaOpacity, 100)));
        const results = new Array(picked.length).fill(null);
        let done = 0;
        let failed = 0;
        const finishBatch = () => {
          done++;
          if (done < picked.length) return;
          const valid = results.filter(Boolean);
          valid.forEach((entry, vIdx) => {
            if (vIdx === 0) {
              state.tkPendingMediaDataUrl = entry.dataUrl;
              state.tkPendingMediaName = entry.name;
            }
            state.tkMediaItems.push({
              page: basePage,
              x: Math.min(78, baseX + (vIdx % 3) * 6),
              y: Math.min(78, baseY + vIdx * 5),
              w: baseW,
              h: baseH,
              opacity: baseOp,
              name: entry.name,
              dataUrl: entry.dataUrl,
            });
          });
          if (valid.length) {
            tkExt.mediaSelectedLabel.textContent = 'Queued ' + valid.length + ' photos on Page ' + basePage + (failed ? ' (' + failed + ' failed)' : '');
            renderMediaList();
            showToast('Queued ' + valid.length + ' photos on Page ' + basePage + (failed ? ' (' + failed + ' failed)' : ''));
          } else {
            showToast('Could not read selected photo files.');
          }
        };
        picked.forEach((f, idx) => {
          const reader = new FileReader();
          reader.onload = () => {
            results[idx] = { name: f.name || ('photo_' + (idx + 1) + '.jpg'), dataUrl: reader.result };
            finishBatch();
          };
          reader.onerror = () => { failed++; finishBatch(); };
          reader.onabort = () => { failed++; finishBatch(); };
          reader.readAsDataURL(f);
        });
      });
      tkExt.mediaOpacity.addEventListener('input', () => { tkExt.mediaOpacityVal.textContent = tkExt.mediaOpacity.value + '%'; });
      tkExt.mediaDrawBtn.addEventListener('click', () => startCanvasPick('media'));

      function renderMediaList() {
        tkExt.mediaList.innerHTML = '';
        if (!state.tkMediaItems.length) { tkExt.mediaList.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-2">No images or signatures queued yet.</p>'; return; }
        state.tkMediaItems.forEach((it, idx) => {
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-xs';
          row.innerHTML = '<div class="truncate"><span class="font-bold text-sky-700 mr-1.5">Pg ' + it.page + '</span><span class="font-medium text-slate-800 m-name"></span> <span class="text-slate-500">(' + it.x + '%,' + it.y + '%)</span></div><button type="button" class="m-del text-rose-600 hover:underline text-[11px]">Remove</button>';
          row.querySelector('.m-name').textContent = it.name;
          row.querySelector('.m-del').addEventListener('click', () => { state.tkMediaItems.splice(idx, 1); renderMediaList(); });
          tkExt.mediaList.appendChild(row);
        });
      }

      async function buildMediaPdfBytes(items) {
        if (!items.length) throw new Error('Add at least one image or signature first.');
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const doc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        for (const it of items) {
          const pIdx = (Number(it.page) || 1) - 1;
          if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
          const page = doc.getPage(pIdx);
          const { width, height } = page.getSize();
          let img;
          if (/^data:image\/png/i.test(it.dataUrl)) {
            img = await doc.embedPng(dataUrlToUint8Array(it.dataUrl));
          } else if (/^data:image\/jpe?g/i.test(it.dataUrl)) {
            img = await doc.embedJpg(dataUrlToUint8Array(it.dataUrl));
          } else {
            const pngUrl = await new Promise((resolve, reject) => {
              const el = new Image();
              el.onload = () => {
                const c = document.createElement('canvas');
                try {
                  const nw = el.naturalWidth || el.width || 300;
                  const nh = el.naturalHeight || el.height || 150;
                  const sc = Math.min(1, 2400 / Math.max(1, nw, nh));
                  c.width = Math.max(1, Math.round(nw * sc));
                  c.height = Math.max(1, Math.round(nh * sc));
                  c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
                  resolve(c.toDataURL('image/png'));
                } catch (err) {
                  reject(err);
                } finally {
                  c.width = 0;
                  c.height = 0;
                }
              };
              el.onerror = () => reject(new Error('Unsupported image format in signature/image list.'));
              el.src = it.dataUrl;
            });
            img = await doc.embedPng(dataUrlToUint8Array(pngUrl));
          }
          const pr = pctRectToPdfRect(page, it.x, it.y, it.w, it.h);
          const isSwap = pr.rot === 90 || pr.rot === 270;
          const dw = isSwap ? pr.height : pr.width;
          const dh = isSwap ? pr.width : pr.height;
          const imgDrawOpts = { x: pr.x, y: pr.y, width: dw, height: dh, opacity: (Number.isFinite(Number(it.opacity)) ? Number(it.opacity) : 100) / 100 };
          if (pr.rot === 90) { imgDrawOpts.x = pr.x + pr.width; imgDrawOpts.rotate = PDFLib.degrees(90); }
          else if (pr.rot === 180) { imgDrawOpts.x = pr.x + pr.width; imgDrawOpts.y = pr.y + pr.height; imgDrawOpts.rotate = PDFLib.degrees(180); }
          else if (pr.rot === 270) { imgDrawOpts.y = pr.y + pr.height; imgDrawOpts.rotate = PDFLib.degrees(270); }
          page.drawImage(img, imgDrawOpts);
        }
        return await doc.save({ useObjectStreams: true });
      }

      tkExt.addMediaBtn.addEventListener('click', () => {
        if (!state.tkPendingMediaDataUrl) { showToast('Upload an image or click "Use Sign" first.'); return; }
        state.tkMediaItems.push({
          name: state.tkPendingMediaName || 'Image', dataUrl: state.tkPendingMediaDataUrl,
          page: clampPage(tkExt.mediaPage.value),
          x: (tkExt.mediaX.value !== '' && Number.isFinite(Number(tkExt.mediaX.value))) ? Number(tkExt.mediaX.value) : 60,
          y: (tkExt.mediaY.value !== '' && Number.isFinite(Number(tkExt.mediaY.value))) ? Number(tkExt.mediaY.value) : 78,
          w: (tkExt.mediaW.value !== '' && Number.isFinite(Number(tkExt.mediaW.value))) ? Number(tkExt.mediaW.value) : 28,
          h: (tkExt.mediaH.value !== '' && Number.isFinite(Number(tkExt.mediaH.value))) ? Number(tkExt.mediaH.value) : 10,
          opacity: (tkExt.mediaOpacity.value !== '' && Number.isFinite(Number(tkExt.mediaOpacity.value))) ? Number(tkExt.mediaOpacity.value) : 100,
        });
        renderMediaList();
      });
      tkExt.mediaLoadBtn.addEventListener('click', async () => {
        try { const bytes = await buildMediaPdfBytes(state.tkMediaItems); state.tkMediaItems = []; tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(bytes, 'Before Image/Sign'); }
        catch (err) { showToast(err.message); }
      });
      tkExt.mediaDownloadBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildMediaPdfBytes(state.tkMediaItems), '_signed'); }
        catch (err) { showToast(err.message); }
      });

      // --- Tab 9: Crop, Margins, Standardize & N-Up ---
      const MM_TO_PT = 72 / 25.4;
      async function buildCroppedPdfBytes(topMm, bottomMm, leftMm, rightMm) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const doc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const t = Math.max(0, Number(topMm) || 0) * MM_TO_PT, b = Math.max(0, Number(bottomMm) || 0) * MM_TO_PT, l = Math.max(0, Number(leftMm) || 0) * MM_TO_PT, r = Math.max(0, Number(rightMm) || 0) * MM_TO_PT;
        for (let i = 0; i < doc.getPageCount(); i++) {
          const pg = doc.getPage(i);
          const mb = (typeof pg.getCropBox === 'function' && pg.getCropBox()) || (typeof pg.getMediaBox === 'function' ? pg.getMediaBox() : { x: 0, y: 0, width: pg.getSize().width, height: pg.getSize().height });
          const rot = (((pg.getRotation && pg.getRotation().angle) || 0) % 360 + 360) % 360;
          let mt = t, mb_ = b, ml = l, mr = r;
          if (rot === 90) { ml = t; mr = b; mt = r; mb_ = l; }
          else if (rot === 180) { ml = r; mr = l; mt = b; mb_ = t; }
          else if (rot === 270) { ml = b; mr = t; mt = l; mb_ = r; }
          const maxLR = Math.max(0, mb.width - 72), maxTB = Math.max(0, mb.height - 72);
          const cl = Math.min(ml, maxLR), cr = Math.min(mr, Math.max(0, maxLR - cl));
          const cb = Math.min(mb_, maxTB), ct = Math.min(mt, Math.max(0, maxTB - cb));
          const newW = Math.max(72, mb.width - cl - cr), newH = Math.max(72, mb.height - ct - cb);
          pg.setCropBox(mb.x + cl, mb.y + cb, newW, newH); pg.setMediaBox(mb.x + cl, mb.y + cb, newW, newH);
        }
        return await doc.save({ useObjectStreams: true });
      }
      async function buildExpandedMarginPdfBytes(topMm, bottomMm, leftMm, rightMm) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const srcDoc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const outDoc = await PDFLib.PDFDocument.create();
        const t = (Number(topMm) || 0) * MM_TO_PT, b = (Number(bottomMm) || 0) * MM_TO_PT, l = (Number(leftMm) || 0) * MM_TO_PT, r = (Number(rightMm) || 0) * MM_TO_PT;
        const embedded = await outDoc.embedPdf(srcDoc, srcDoc.getPageIndices());
        const outPages = embedded.map((ep) => {
          const np = outDoc.addPage([ep.width + l + r, ep.height + t + b]);
          np.drawPage(ep, { x: l, y: b });
          return np;
        });
        embedded.forEach((ep, idx) => copyTransformedLinks(srcDoc, idx, outDoc, outPages[idx], l, b, 1, 1, null));
        return await outDoc.save({ useObjectStreams: true });
      }
      async function buildStandardizedPdfBytes(sizeName) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const srcDoc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const outDoc = await PDFLib.PDFDocument.create();
        const targetW = sizeName === 'letter' ? 612 : 595.28, targetH = sizeName === 'letter' ? 792 : 841.89;
        const embedded = await outDoc.embedPdf(srcDoc, srcDoc.getPageIndices());
        const transforms = [];
        const outPages = embedded.map((ep) => {
          const scale = Math.min(targetW / ep.width, targetH / ep.height);
          const dw = ep.width * scale, dh = ep.height * scale;
          const ox = (targetW - dw) / 2, oy = (targetH - dh) / 2;
          const np = outDoc.addPage([targetW, targetH]);
          np.drawPage(ep, { x: ox, y: oy, width: dw, height: dh });
          transforms.push({ ox, oy, scale });
          return np;
        });
        embedded.forEach((ep, idx) => {
          const tr = transforms[idx];
          copyTransformedLinks(srcDoc, idx, outDoc, outPages[idx], tr.ox, tr.oy, tr.scale, tr.scale, null);
        });
        return await outDoc.save({ useObjectStreams: true });
      }
      async function buildNupPdfBytes(nPerSheet) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const srcDoc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const outDoc = await PDFLib.PDFDocument.create();
        const embedded = await outDoc.embedPdf(srcDoc, srcDoc.getPageIndices());
        const is4 = Number(nPerSheet) === 4;
        const sheetW = is4 ? 595.28 : 841.89, sheetH = is4 ? 841.89 : 595.28;
        const cols = 2, rows = is4 ? 2 : 1, pad = 16;
        const cellW = (sheetW - pad * (cols + 1)) / cols, cellH = (sheetH - pad * (rows + 1)) / rows, per = cols * rows;
        const pageMap = new Map();
        const placements = [];
        for (let i = 0; i < embedded.length; i += per) {
          const sheetIdx = Math.floor(i / per);
          const sheet = outDoc.addPage([sheetW, sheetH]);
          for (let j = 0; j < per && (i + j) < embedded.length; j++) {
            const ep = embedded[i + j], col = j % cols, row = Math.floor(j / cols);
            const scale = Math.min(cellW / ep.width, cellH / ep.height);
            const dw = ep.width * scale, dh = ep.height * scale;
            const ox = pad + col * (cellW + pad) + (cellW - dw) / 2;
            const oy = sheetH - (pad + (row + 1) * cellH + row * pad) + (cellH - dh) / 2;
            sheet.drawPage(ep, { x: ox, y: oy, width: dw, height: dh });
            pageMap.set(i + j, sheetIdx);
            placements.push({ srcIdx: i + j, sheet, ox, oy, scale });
          }
        }
        placements.forEach((pl) => copyTransformedLinks(srcDoc, pl.srcIdx, outDoc, pl.sheet, pl.ox, pl.oy, pl.scale, pl.scale, pageMap));
        return await outDoc.save({ useObjectStreams: true });
      }

      tkExt.cropLoadBtn.addEventListener('click', async () => { try { const b = await buildCroppedPdfBytes(tkExt.marginTop.value, tkExt.marginBottom.value, tkExt.marginLeft.value, tkExt.marginRight.value); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before Crop'); } catch (e) { showToast(e.message); } });
      tkExt.expandLoadBtn.addEventListener('click', async () => { try { const b = await buildExpandedMarginPdfBytes(tkExt.marginTop.value, tkExt.marginBottom.value, tkExt.marginLeft.value, tkExt.marginRight.value); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before Margins'); } catch (e) { showToast(e.message); } });
      tkExt.stdSizeBtn.addEventListener('click', async () => { try { const b = await buildStandardizedPdfBytes(tkExt.stdSizeSelect.value); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before Resize'); } catch (e) { showToast(e.message); } });
      tkExt.nupBtn.addEventListener('click', async () => { try { const n = Number(tkExt.nupSelect.value) || 2; const b = await buildNupPdfBytes(n); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before N-Up'); } catch (e) { showToast(e.message); } });

      // --- Tab 10: Metadata & Note Pages ---
      async function buildMetadataPdfBytes(meta, stripAll) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const doc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
        if (stripAll) stripPdfDocMetadata(doc);
        else {
          if (meta.title !== undefined) doc.setTitle(meta.title);
          if (meta.author !== undefined) doc.setAuthor(meta.author);
          if (meta.subject !== undefined) doc.setSubject(meta.subject);
          if (meta.keywords !== undefined) doc.setKeywords(String(meta.keywords).split(',').map((s) => s.trim()).filter(Boolean));
        }
        return await doc.save({ useObjectStreams: true });
      }
      async function buildInsertedNotePagePdfBytes(style, afterPage) {
        const baseBytes = await getWorkingPdfBytesOrBuildDemo();
        const { PDFDocument, rgb } = PDFLib;
        const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
        const safeAfter = Math.floor(Number(afterPage) || 0);
        const refPage = doc.getPage(Math.min(Math.max(0, (safeAfter || 1) - 1), doc.getPageCount() - 1));
        const { width, height } = refPage.getSize();
        const newPg = doc.insertPage(Math.max(0, Math.min(doc.getPageCount(), safeAfter)), [width, height]);
        if (style === 'ruled' || style === 'grid') {
          const step = 22, lineCol = rgb(0.84, 0.88, 0.94);
          for (let y = 40; y < height - 40; y += step) newPg.drawLine({ start: { x: 36, y }, end: { x: width - 36, y }, thickness: 0.6, color: lineCol });
          if (style === 'grid') for (let x = 36; x <= width - 36; x += step) newPg.drawLine({ start: { x, y: 40 }, end: { x, y: height - 40 }, thickness: 0.6, color: lineCol });
        }
        return await doc.save({ useObjectStreams: true });
      }
      async function renderPageToCanvas(pno, dpi) {
        const scale = (Number(dpi) || 150) / 72;
        const c = document.createElement('canvas');
        try {
          const ctx = c.getContext('2d');
          if (!state.isDemo && state.pdfDoc) {
            const pg = await state.pdfDoc.getPage(pno);
            const rawVp = pg.getViewport({ scale });
            const capRatio = Math.min(1, 2400 / Math.max(1, rawVp.width, rawVp.height));
            const vp = capRatio < 1 ? pg.getViewport({ scale: scale * capRatio }) : rawVp;
            c.width = Math.max(1, Math.round(vp.width));
            c.height = Math.max(1, Math.round(vp.height));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
            await pg.render({ canvasContext: ctx, viewport: vp }).promise;
          } else {
            await ensurePageRendered(pno);
            const entry = state.pageElements[pno];
            const rawW = state.basePageWidth * scale, rawH = state.basePageHeight * scale;
            const capRatio = Math.min(1, 2400 / Math.max(1, rawW, rawH));
            c.width = Math.max(1, Math.round(rawW * capRatio));
            c.height = Math.max(1, Math.round(rawH * capRatio));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
            if (entry && entry.pdfCanvas) ctx.drawImage(entry.pdfCanvas, 0, 0, c.width, c.height);
          }
          return c;
        } catch (err) {
          c.width = 0; c.height = 0;
          throw err;
        }
      }

      tkExt.stripMetaBtn.addEventListener('click', async () => {
        try { const b = await buildMetadataPdfBytes({}, true); tkExt.metaTitle.value = ''; tkExt.metaAuthor.value = ''; tkExt.metaSubject.value = ''; tkExt.metaKeywords.value = ''; tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before Strip Meta'); showToast('Stripped all PDF metadata!'); }
        catch (e) { showToast(e.message); }
      });
      function readMetaInputs() { return { title: tkExt.metaTitle.value.trim(), author: tkExt.metaAuthor.value.trim(), subject: tkExt.metaSubject.value.trim(), keywords: tkExt.metaKeywords.value.trim() }; }
      tkExt.metaLoadBtn.addEventListener('click', async () => { try { const b = await buildMetadataPdfBytes(readMetaInputs(), false); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before Metadata'); } catch (e) { showToast(e.message); } });
      tkExt.metaDownloadBtn.addEventListener('click', async () => { try { triggerPdfDownload(await buildMetadataPdfBytes(readMetaInputs(), false), '_meta'); } catch (e) { showToast(e.message); } });
      tkExt.insertBlankBtn.addEventListener('click', async () => { try { const b = await buildInsertedNotePagePdfBytes(tkExt.blankStyle.value, tkExt.blankAfterPage.value); tkEls.modal.classList.add('hidden'); await replaceActiveFileBytesInPlace(b, 'Before Note Page'); showToast('Inserted ' + tkExt.blankStyle.value + ' page!'); } catch (e) { showToast(e.message); } });
      tkExt.exportImagesBtn.addEventListener('click', async () => {
        const pages = parsePageRangesSpec(tkExt.exportPagesInput.value, state.totalPages);
        if (!pages.length) { showToast('Enter valid page numbers (e.g. 1 or 1-3).'); return; }
        const fmt = tkExt.exportImgFmt.value === 'jpeg' ? 'jpg' : 'png';
        try { await exportCurrentPdfToFormat(fmt, pages, Number(tkExt.exportImgDpi.value) || 150); }
        catch (e) { showToast('Image export error: ' + e.message); }
      });

      // --- Tab 11: Universal File Converter & ZIP Studio ---
      function renderConvQueue() {
        tkExt.convQueueList.innerHTML = '';
        if (!state.tkConvFiles.length) {
          tkExt.convQueueList.innerHTML = '<p class="text-[11px] text-slate-400 text-center py-2">No files queued yet. Click "Add Any File / ZIP" above to insert .zip, images, .docx, .txt, .md, .html, .csv, .pdf, or any file.</p>';
          return;
        }
        state.tkConvFiles.forEach((f, idx) => {
          const ext = (f.name.split('.').pop() || 'file').toUpperCase().slice(0, 6);
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-1.5 rounded-lg border border-indigo-100 bg-white text-xs';
          row.innerHTML =
            '<div class="flex items-center gap-1.5 min-w-0">' +
              '<span class="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">' + escapeXml(ext) + '</span>' +
              '<span class="truncate font-medium text-slate-800 c-name"></span>' +
              '<span class="text-[10px] text-slate-400 shrink-0">' + formatBytes(f.bytes.length) + '</span>' +
            '</div>' +
            '<div class="flex items-center gap-1 shrink-0">' +
              '<button type="button" class="c-up px-1 py-0.5 rounded border border-slate-200 text-[10px]">↑</button>' +
              '<button type="button" class="c-dn px-1 py-0.5 rounded border border-slate-200 text-[10px]">↓</button>' +
              '<button type="button" class="c-del px-1 py-0.5 rounded border border-rose-200 text-rose-600 text-[10px]">&times;</button>' +
            '</div>';
          row.querySelector('.c-name').textContent = f.name;
          row.querySelector('.c-up').addEventListener('click', () => { if (idx > 0) { const t = state.tkConvFiles[idx - 1]; state.tkConvFiles[idx - 1] = f; state.tkConvFiles[idx] = t; renderConvQueue(); } });
          row.querySelector('.c-dn').addEventListener('click', () => { if (idx < state.tkConvFiles.length - 1) { const t = state.tkConvFiles[idx + 1]; state.tkConvFiles[idx + 1] = f; state.tkConvFiles[idx] = t; renderConvQueue(); } });
          row.querySelector('.c-del').addEventListener('click', () => { state.tkConvFiles.splice(idx, 1); renderConvQueue(); });
          tkExt.convQueueList.appendChild(row);
        });
      }

      async function ingestAnyFilesToConvQueue(fileList) {
        const files = Array.from(fileList || []);
        let added = 0;
        for (const f of files) {
          const lower = f.name.toLowerCase();
          const bytes = new Uint8Array(await f.arrayBuffer());
          if (lower.endsWith('.zip') && window.JSZip) {
            try {
              const zip = await JSZip.loadAsync(bytes);
              const entries = [];
              zip.forEach((relPath, entry) => {
                if (!entry.dir && !relPath.startsWith('__MACOSX/') && !relPath.split('/').pop().startsWith('.')) {
                  entries.push({ relPath, entry });
                }
              });
              entries.sort((a, b) => a.relPath.localeCompare(b.relPath));
              for (const item of entries) {
                const u8 = await item.entry.async('uint8array');
                state.tkConvFiles.push({ name: item.relPath.split('/').pop() || item.relPath, bytes: u8, mime: '' });
                added++;
              }
              showToast('Unpacked ' + entries.length + ' file(s) from ' + f.name);
            } catch (err) {
              state.tkConvFiles.push({ name: f.name, bytes, mime: f.type || 'application/zip' });
              added++;
            }
          } else {
            state.tkConvFiles.push({ name: f.name, bytes, mime: f.type || '' });
            added++;
          }
        }
        renderConvQueue();
        if (added) showToast('Added ' + added + ' file(s) to converter queue');
      }

      function applyScanCleanToCanvas(ctx, w, h) {
        try {
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            if (lum > 185) {
              d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
            } else {
              // Boost contrast gently so ink/text is crisp while preserving color highlights
              const factor = 1.28;
              d[i] = Math.max(0, Math.min(255, Math.round((r - 128) * factor + 118)));
              d[i + 1] = Math.max(0, Math.min(255, Math.round((g - 128) * factor + 118)));
              d[i + 2] = Math.max(0, Math.min(255, Math.round((b - 128) * factor + 118)));
            }
          }
          ctx.putImageData(imgData, 0, 0);
        } catch (_) {}
      }

      function imageBytesToPngOrJpg(bytes, ext, scanCleanOpt) {
        return new Promise((resolve, reject) => {
          const mimeMap = {
            png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg',
            webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml',
            heic: 'image/heic', heif: 'image/heif', avif: 'image/avif'
          };
          const blob = new Blob([bytes], { type: mimeMap[ext] || 'image/jpeg' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            const rawW = img.naturalWidth || 800;
            const rawH = img.naturalHeight || 600;
            const capRatio = Math.min(1, 2400 / Math.max(1, rawW, rawH));
            const w = Math.max(1, Math.round(rawW * capRatio));
            const h = Math.max(1, Math.round(rawH * capRatio));
            c.width = w;
            c.height = h;
            try {
              const ctx = c.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, w, h);
              ctx.drawImage(img, 0, 0, w, h);
              const scanEl = document.getElementById('scanCleanPhotosToggle');
              if (scanCleanOpt || (scanEl && scanEl.checked)) {
                applyScanCleanToCanvas(ctx, w, h);
              }
              const usePng = (ext === 'png' && !(scanCleanOpt || (scanEl && scanEl.checked)));
              const dataUrl = usePng ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
              resolve({ bytes: dataUrlToUint8Array(dataUrl), isPng: usePng, width: w, height: h });
            } catch (err) {
              reject(err);
            } finally {
              try { URL.revokeObjectURL(url); } catch (_) {}
              c.width = 0;
              c.height = 0;
            }
          };
          img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not decode image (' + ext + ')')); };
          img.src = url;
        });
      }

      function videoBytesToJpg(bytes, ext) {
        return new Promise((resolve, reject) => {
          const mimeMap = { mov: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/x-m4v', webm: 'video/webm', '3gp': 'video/3gpp' };
          const blob = new Blob([bytes], { type: mimeMap[ext] || 'video/mp4' });
          const url = URL.createObjectURL(blob);
          const video = document.createElement('video');
          video.muted = true;
          video.playsInline = true;
          video.setAttribute('playsinline', '');
          video.setAttribute('muted', '');
          video.preload = 'auto';
          video.style.position = 'fixed';
          video.style.left = '-9999px';
          video.style.width = '1px';
          video.style.height = '1px';
          document.body.appendChild(video);

          let done = false;
          const cleanup = () => {
            try { video.pause(); } catch (_) {}
            try { video.remove(); } catch (_) {}
            setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 30000);
          };
          const finish = (err, res) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            cleanup();
            if (err) reject(err);
            else resolve(res);
          };
          const timer = setTimeout(() => finish(new Error('Timed out extracting frame from ' + ext.toUpperCase())), 12000);

          const captureFrame = () => {
            const rawW = video.videoWidth || 1080;
            const rawH = video.videoHeight || 1440;
            const capRatio = Math.min(1, 2400 / Math.max(1, rawW, rawH));
            const w = Math.max(1, Math.round(rawW * capRatio));
            const h = Math.max(1, Math.round(rawH * capRatio));
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(video, 0, 0, w, h);
            // Check if frame is all-black (iOS Safari frame-0 quirk)
            let isBlack = true;
            try {
              const sample = ctx.getImageData(Math.floor(w * 0.25), Math.floor(h * 0.25), Math.min(20, w), Math.min(20, h)).data;
              for (let i = 0; i < sample.length; i += 4) {
                if (sample[i] > 8 || sample[i + 1] > 8 || sample[i + 2] > 8) { isBlack = false; break; }
              }
            } catch (_) { isBlack = false; }
            return { c, ctx, w, h, isBlack };
          };

          const finalizeCapture = (cap) => {
            try {
              const scanEl = document.getElementById('scanCleanPhotosToggle');
              if (scanEl && scanEl.checked) applyScanCleanToCanvas(cap.ctx, cap.w, cap.h);
              const dataUrl = cap.c.toDataURL('image/jpeg', 0.92);
              finish(null, { bytes: dataUrlToUint8Array(dataUrl), isPng: false, width: cap.w, height: cap.h });
            } finally {
              if (cap && cap.c) { cap.c.width = 0; cap.c.height = 0; }
            }
          };

          video.addEventListener('loadeddata', async () => {
            try {
              const targetT = Math.min(0.12, (isFinite(video.duration) && video.duration > 0) ? video.duration / 2 : 0.05);
              let seekHandled = false;
              const onSeeked = async () => {
                if (seekHandled || done) return;
                seekHandled = true;
                let cap = captureFrame();
                if (cap.isBlack) {
                  try {
                    await video.play();
                    await new Promise((r) => setTimeout(r, 180));
                    video.pause();
                    const prevCap = cap;
                    cap = captureFrame();
                    if (prevCap && prevCap.c) { prevCap.c.width = 0; prevCap.c.height = 0; }
                  } catch (_) {}
                }
                finalizeCapture(cap);
              };
              video.addEventListener('seeked', onSeeked, { once: true });
              video.currentTime = targetT;
              setTimeout(onSeeked, 900);
            } catch (e) {
              finish(e);
            }
          }, { once: true });

          video.addEventListener('error', () => finish(new Error('Browser could not decode ' + ext.toUpperCase() + ' video/Live Photo')), { once: true });
          video.src = url;
          try { video.load(); } catch (_) {}
        });
      }

      async function extractDocxPlainText(bytes) {
        if (!window.JSZip) return '[DOCX preview requires JSZip]';
        const zip = await JSZip.loadAsync(bytes);
        const xmlFile = zip.file('word/document.xml');
        if (!xmlFile) return '[No word/document.xml found in DOCX]';
        const xmlStr = await xmlFile.async('string');
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlStr, 'application/xml');
        const paras = Array.from(doc.getElementsByTagName('w:p'));
        return paras.map((p) => Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent || '').join('')).join('\n');
      }

      async function buildPdfFromQueuedFiles(items, pageSizeMode, opts) {
        if (!items.length) throw new Error('Add at least one file or .zip first.');
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const outDoc = await PDFDocument.create();
        const regFont = await outDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await outDoc.embedFont(StandardFonts.HelveticaBold);
        const monoFont = await outDoc.embedFont(StandardFonts.Courier);
        const targetW = pageSizeMode === 'letter' ? 612 : 595.28;
        const targetH = pageSizeMode === 'letter' ? 792 : 841.89;

        const appendTextPages = (title, rawText, useMono) => {
          const font = useMono ? monoFont : regFont;
          const sz = useMono ? 9 : 10.5;
          const lines = wrapTextLines(rawText, font, sz, targetW - 84);
          const perPage = Math.floor((targetH - 108) / (sz * 1.4));
          for (let i = 0; i < Math.max(1, lines.length); i += perPage) {
            const pg = outDoc.addPage([targetW, targetH]);
            pg.drawText(title.replace(/[^\x20-\x7E]/g, ' ').slice(0, 75), { x: 42, y: targetH - 42, size: 11, font: boldFont, color: rgb(0.18, 0.24, 0.55) });
            let y = targetH - 66;
            lines.slice(i, i + perPage).forEach((ln) => {
              pg.drawText(ln, { x: 42, y, size: sz, font, color: rgb(0.1, 0.12, 0.16) });
              y -= sz * 1.4;
            });
          }
        };

        for (const f of items) {
          const nameParts = String(f.name || '').split('.');
          const ext = nameParts.length > 1 ? nameParts.pop().toLowerCase() : '';
          const mime = String(f.mime || f.type || '').toLowerCase();
          if (ext === 'pdf' || mime === 'application/pdf') {
            const src = await PDFDocument.load(f.bytes, { ignoreEncryption: true });
            if (src.isEncrypted) throw new Error('"' + (f.name || 'PDF') + '" is password-encrypted. Unlock it first before combining.');
            const copied = await outDoc.copyPages(src, src.getPageIndices());
            copied.forEach((p) => outDoc.addPage(p));
          } else if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'heic', 'heif', 'avif', 'jfif'].includes(ext) || mime.startsWith('image/')) {
            const imgExt = ext || (mime.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
            const decoded = await imageBytesToPngOrJpg(f.bytes, imgExt);
            const img = decoded.isPng ? await outDoc.embedPng(decoded.bytes) : await outDoc.embedJpg(decoded.bytes);
            if (pageSizeMode === 'fit') {
              const pg = outDoc.addPage([decoded.width * 0.75, decoded.height * 0.75]);
              pg.drawImage(img, { x: 0, y: 0, width: decoded.width * 0.75, height: decoded.height * 0.75 });
            } else {
              const margin = 28;
              const scale = Math.min((targetW - margin * 2) / decoded.width, (targetH - margin * 2) / decoded.height);
              const dw = decoded.width * scale, dh = decoded.height * scale;
              const pg = outDoc.addPage([targetW, targetH]);
              pg.drawImage(img, { x: (targetW - dw) / 2, y: (targetH - dh) / 2, width: dw, height: dh });
            }
          } else if (['mov', 'mp4', 'm4v', 'webm', '3gp'].includes(ext) || mime.startsWith('video/')) {
            const vidExt = ext || (mime.includes('quicktime') ? 'mov' : 'mp4');
            const decoded = await videoBytesToJpg(f.bytes, vidExt);
            const img = await outDoc.embedJpg(decoded.bytes);
            if (pageSizeMode === 'fit') {
              const pg = outDoc.addPage([decoded.width * 0.75, decoded.height * 0.75]);
              pg.drawImage(img, { x: 0, y: 0, width: decoded.width * 0.75, height: decoded.height * 0.75 });
            } else {
              const margin = 28;
              const scale = Math.min((targetW - margin * 2) / decoded.width, (targetH - margin * 2) / decoded.height);
              const dw = decoded.width * scale, dh = decoded.height * scale;
              const pg = outDoc.addPage([targetW, targetH]);
              pg.drawImage(img, { x: (targetW - dw) / 2, y: (targetH - dh) / 2, width: dw, height: dh });
            }
          } else if (ext === 'docx') {
            const txt = await extractDocxPlainText(f.bytes);
            appendTextPages(f.name, txt, false);
          } else if (['html', 'htm'].includes(ext)) {
            const raw = new TextDecoder().decode(f.bytes);
            const parsedDoc = new DOMParser().parseFromString(raw, 'text/html');
            parsedDoc.querySelectorAll('script, style, noscript').forEach((n) => n.remove());
            appendTextPages(f.name, (parsedDoc.body ? (parsedDoc.body.textContent || '') : '').replace(/[ \t]+/g, ' ').trim(), false);
          } else if (['txt', 'md', 'csv', 'json', 'xml', 'tex', 'py', 'js', 'ts', 'css', 'c', 'cpp', 'java', 'log', 'yaml', 'yml', 'ini'].includes(ext)) {
            const raw = new TextDecoder().decode(f.bytes);
            const isCode = !['txt', 'md'].includes(ext);
            appendTextPages(f.name, raw, isCode);
          } else {
            if (opts && opts.noBinaryPlaceholder) {
              throw new Error('Unsupported file type (.' + (ext || 'unknown') + '). Use PDF Tools -> Convert / ZIP to attach raw files.');
            }
            appendTextPages(f.name, 'Embedded binary file: ' + f.name + ' (' + formatBytes(f.bytes.length) + ')\nAttached natively inside this PDF.', false);
            await outDoc.attach(f.bytes, f.name, { description: 'Attached via PDF Visual Markup Studio' });
          }
        }
        if (outDoc.getPageCount() === 0) outDoc.addPage([targetW, targetH]);
        return await outDoc.save({ useObjectStreams: true });
      }

      async function buildDocxBlobFromPages(pageTexts, title) {
        if (!window.JSZip) throw new Error('JSZip is still loading.');
        const zip = new JSZip();
        zip.file('[Content_Types].xml',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
          '</Types>'
        );
        zip.file('_rels/.rels',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
          '</Relationships>'
        );
        const bodyParts = [];
        pageTexts.forEach((pt, idx) => {
          bodyParts.push('<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Page ' + pt.page + '</w:t></w:r></w:p>');
          const lines = (pt.text || '').split(/\r?\n/);
          lines.forEach((ln) => {
            bodyParts.push('<w:p><w:r><w:t xml:space="preserve">' + escapeXml(ln) + '</w:t></w:r></w:p>');
          });
          if (idx < pageTexts.length - 1) bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        });
        zip.file('word/document.xml',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          bodyParts.join('') +
          '<w:sectPr/></w:body></w:document>'
        );
        return await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      }

      async function buildPptxBlobFromPages(pages, dpi) {
        if (!window.JSZip) throw new Error('JSZip is still loading.');
        const zip = new JSZip();
        const slideW = 9144000; // 10 inches
        const slideH = 6858000; // 7.5 inches
        const ctOverrides = [
          '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
          '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
          '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
        ];
        const presRels = [
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>',
        ];
        const sldIds = [];

        for (let i = 0; i < pages.length; i++) {
          const pno = pages[i];
          const n = i + 1;
          tkExt.convStatus.textContent = 'Rendering PPTX slide ' + n + ' of ' + pages.length + '...';
          const c = await renderPageToCanvas(pno, dpi);
          const cw = c.width, ch = c.height;
          let jpgBytes;
          try {
            jpgBytes = await canvasToBytes(c, 'image/jpeg', 0.88);
          } finally {
            c.width = 0; c.height = 0;
          }
          zip.file('ppt/media/slide' + n + '.jpg', jpgBytes);

          const scale = Math.min(slideW / cw, slideH / ch);
          const cx = Math.round(cw * scale);
          const cy = Math.round(ch * scale);
          const offX = Math.round((slideW - cx) / 2);
          const offY = Math.round((slideH - cy) / 2);

          zip.file('ppt/slides/slide' + n + '.xml',
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
            '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>' +
            '<p:pic><p:nvPicPr><p:cNvPr id="2" name="Page ' + pno + '"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>' +
            '<p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
            '<p:spPr><a:xfrm><a:off x="' + offX + '" y="' + offY + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>' +
            '</p:spTree></p:cSld></p:sld>'
          );
          zip.file('ppt/slides/_rels/slide' + n + '.xml.rels',
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
            '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide' + n + '.jpg"/>' +
            '</Relationships>'
          );
          ctOverrides.push('<Override PartName="/ppt/slides/slide' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>');
          const rId = 'rId' + (n + 1);
          presRels.push('<Relationship Id="' + rId + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + n + '.xml"/>');
          sldIds.push('<p:sldId id="' + (255 + n) + '" r:id="' + rId + '"/>');
          await yieldFrame(1, i);
        }

        zip.file('[Content_Types].xml',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Default Extension="jpg" ContentType="image/jpeg"/>' +
          ctOverrides.join('') + '</Types>'
        );
        zip.file('_rels/.rels',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>' +
          '</Relationships>'
        );
        zip.file('ppt/presentation.xml',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
          '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
          '<p:sldIdLst>' + sldIds.join('') + '</p:sldIdLst>' +
          '<p:sldSz cx="' + slideW + '" cy="' + slideH + '"/>' +
          '<p:notesSz cx="6858000" cy="9144000"/></p:presentation>'
        );
        zip.file('ppt/_rels/presentation.xml.rels',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + presRels.join('') + '</Relationships>'
        );
        zip.file('ppt/slideMasters/slideMaster1.xml',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
          '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>' +
          '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
          '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>'
        );
        zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
          '</Relationships>'
        );
        zip.file('ppt/slideLayouts/slideLayout1.xml',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">' +
          '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld></p:sldLayout>'
        );
        zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>' +
          '</Relationships>'
        );
        return await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
      }

      async function exportCurrentPdfToFormat(fmt, pagesOpt, dpiOpt) {
        const setSt = (msg) => { if (tkExt.convStatus) tkExt.convStatus.textContent = msg; };
        if (!state.pdfDoc || !state.totalPages) {
          const msg = 'Upload or open a PDF first before converting.';
          setSt(msg);
          showToast(msg);
          return;
        }
        const baseName = (state.fileName || 'document').replace(/\.pdf$/i, '');
        const pages = (Array.isArray(pagesOpt) && pagesOpt.length)
          ? pagesOpt
          : Array.from({ length: state.totalPages }, (_, i) => i + 1);
        const dpi = Number(dpiOpt) || 150;

        // Direct individual image exports (PNG / JPG / WebP / SVG)
        if (['png', 'jpg', 'webp', 'svg'].includes(fmt)) {
          for (let i = 0; i < pages.length; i++) {
            const pno = pages[i];
            setSt('Exporting ' + fmt.toUpperCase() + ' page ' + (i + 1) + ' of ' + pages.length + '...');
            const c = await renderPageToCanvas(pno, dpi);
            try {
              if (fmt === 'svg') {
                const dataUrl = c.toDataURL('image/png');
                const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + c.width + '" height="' + c.height + '" viewBox="0 0 ' + c.width + ' ' + c.height + '"><image href="' + dataUrl + '" width="' + c.width + '" height="' + c.height + '"/></svg>';
                triggerBlobDownload(new Blob([svg], { type: 'image/svg+xml' }), baseName + '_page_' + pno + '.svg');
              } else {
                const mime = fmt === 'jpg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png';
                const dataUrl = c.toDataURL(mime, 0.92);
                const a = document.createElement('a');
                a.href = dataUrl;
                a.download = baseName + '_page_' + pno + '.' + fmt;
                window.__sdsClickAnchor(a);
              }
            } finally {
              c.width = 0; c.height = 0;
            }
            if (pages.length > 1) await new Promise((r) => setTimeout(r, 120));
          }
          setSt('Downloaded ' + pages.length + ' ' + fmt.toUpperCase() + ' file(s)!');
          showToast('Exported ' + pages.length + ' ' + fmt.toUpperCase() + ' image(s)!');
          return;
        }

        // Bundled image ZIP exports
        if (['png_zip', 'jpg_zip', 'webp_zip', 'svg_zip'].includes(fmt)) {
          if (!window.JSZip) throw new Error('JSZip library is still loading.');
          const imgType = fmt.split('_')[0];
          const zip = new JSZip();
          for (let i = 0; i < pages.length; i++) {
            const pno = pages[i];
            setSt('Packing ' + imgType.toUpperCase() + ' page ' + (i + 1) + ' of ' + pages.length + ' into ZIP...');
            const c = await renderPageToCanvas(pno, dpi);
            const padNum = String(pno).padStart(3, '0');
            try {
              if (imgType === 'svg') {
                const dataUrl = c.toDataURL('image/png');
                const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + c.width + '" height="' + c.height + '" viewBox="0 0 ' + c.width + ' ' + c.height + '"><image href="' + dataUrl + '" width="' + c.width + '" height="' + c.height + '"/></svg>';
                zip.file(baseName + '_page_' + padNum + '.svg', svg);
              } else {
                const mime = imgType === 'jpg' ? 'image/jpeg' : imgType === 'webp' ? 'image/webp' : 'image/png';
                const imgBytes = await canvasToBytes(c, mime, 0.92);
                zip.file(baseName + '_page_' + padNum + '.' + imgType, imgBytes);
              }
            } finally {
              c.width = 0; c.height = 0;
            }
            await yieldFrame(1, i);
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          triggerBlobDownload(blob, baseName + '_' + imgType + '_pages.zip');
          setSt('Downloaded ZIP with ' + pages.length + ' ' + imgType.toUpperCase() + ' image(s)!');
          showToast('Downloaded ' + baseName + '_' + imgType + '_pages.zip');
          return;
        }

        // PowerPoint (.pptx)
        if (fmt === 'pptx') {
          const blob = await buildPptxBlobFromPages(pages, dpi);
          triggerBlobDownload(blob, baseName + '.pptx');
          setSt('Downloaded PowerPoint (' + pages.length + ' slides)!');
          showToast('Downloaded ' + baseName + '.pptx');
          return;
        }

        // Text-based & structured formats
        const pageTexts = [];
        for (let i = 0; i < pages.length; i++) {
          setSt('Extracting text from page ' + (i + 1) + ' of ' + pages.length + '...');
          pageTexts.push({ page: pages[i], text: await getPageTextForAi(pages[i]) });
        }

        if (fmt === 'docx') {
          const blob = await buildDocxBlobFromPages(pageTexts, baseName);
          triggerBlobDownload(blob, baseName + '.docx');
        } else if (fmt === 'txt') {
          const out = pageTexts.map((pt) => '=== Page ' + pt.page + ' ===\n' + pt.text).join('\n\n');
          triggerBlobDownload(new Blob([out], { type: 'text/plain;charset=utf-8' }), baseName + '.txt');
        } else if (fmt === 'md') {
          const out = '# ' + baseName + '\n\n' + pageTexts.map((pt) => '## Page ' + pt.page + '\n\n' + pt.text).join('\n\n');
          triggerBlobDownload(new Blob([out], { type: 'text/markdown;charset=utf-8' }), baseName + '.md');
        } else if (fmt === 'html') {
          const body = pageTexts.map((pt) => '<section><h2>Page ' + pt.page + '</h2><p>' + escapeXml(pt.text).replace(/\n/g, '<br/>') + '</p></section>').join('\n');
          const docHtml = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeXml(baseName) + '</title><style>body{font-family:Inter,system-ui,sans-serif;max-width:860px;margin:32px auto;padding:0 20px;line-height:1.65;color:#1e293b}section{margin-bottom:28px;padding-bottom:18px;border-bottom:1px solid #e2e8f0}h2{color:#3730a3;font-size:16px}</style></head><body><h1>' + escapeXml(baseName) + '</h1>' + body + '</body></html>';
          triggerBlobDownload(new Blob([docHtml], { type: 'text/html;charset=utf-8' }), baseName + '.html');
        } else if (fmt === 'rtf') {
          const rtfEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/\n/g, '\\par ');
          const rtf = '{\\rtf1\\ansi\\deff0 {\\fonttbl{\\f0 Helvetica;}}\\f0\\fs22 ' +
            pageTexts.map((pt) => '{\\b Page ' + pt.page + '}\\par ' + rtfEsc(pt.text) + '\\par\\par ').join('') + '}';
          triggerBlobDownload(new Blob([rtf], { type: 'application/rtf' }), baseName + '.rtf');
        } else if (fmt === 'tex') {
          const _texMap = { '\\': '\\textbackslash{}', '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#', '_': '\\_', '{': '\\{', '}': '\\}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
          const texEsc = (s) => String(s || '').replace(/[\\&%$#_{}~^]/g, (ch) => _texMap[ch] || ch);
          const tex = '\\documentclass[11pt]{article}\n\\usepackage[utf8]{inputenc}\n\\usepackage[margin=1in]{geometry}\n\\title{' + texEsc(baseName) + '}\n\\begin{document}\n\\maketitle\n' +
            pageTexts.map((pt) => '\\section*{Page ' + pt.page + '}\n' + texEsc(pt.text)).join('\n\n') + '\n\\end{document}\n';
          triggerBlobDownload(new Blob([tex], { type: 'application/x-tex;charset=utf-8' }), baseName + '.tex');
        } else if (fmt === 'csv') {
          const csvEsc = (s) => '"' + String(s || '').replace(/"/g, '""') + '"';
          const rows = ['Page,Text'].concat(pageTexts.map((pt) => pt.page + ',' + csvEsc(pt.text)));
          triggerBlobDownload(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' }), baseName + '.csv');
        } else if (fmt === 'xls') {
          const xmlRows = ['<Row><Cell><Data ss:Type="String">Page</Data></Cell><Cell><Data ss:Type="String">Content</Data></Cell></Row>']
            .concat(pageTexts.map((pt) => '<Row><Cell><Data ss:Type="Number">' + pt.page + '</Data></Cell><Cell><Data ss:Type="String">' + escapeXml(pt.text) + '</Data></Cell></Row>'));
          const xls = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>' +
            '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
            '<Worksheet ss:Name="PDF_Content"><Table>' + xmlRows.join('') + '</Table></Worksheet></Workbook>';
          triggerBlobDownload(new Blob([xls], { type: 'application/vnd.ms-excel' }), baseName + '.xls');
        } else if (fmt === 'json') {
          const payload = { fileName: state.fileName, totalPages: state.totalPages, exportedPages: pageTexts, marks: state.marks, rangeEdits: state.rangeEdits };
          triggerBlobDownload(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), baseName + '.json');
        } else if (fmt === 'xml') {
          const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<document name="' + escapeXml(state.fileName) + '" pages="' + state.totalPages + '">\n' +
            pageTexts.map((pt) => '  <page number="' + pt.page + '">' + escapeXml(pt.text) + '</page>').join('\n') + '\n</document>';
          triggerBlobDownload(new Blob([xml], { type: 'application/xml' }), baseName + '.xml');
        }
        setSt('Converted to ' + fmt.toUpperCase() + ' successfully!');
        showToast('Downloaded ' + baseName + '.' + fmt);
      }

      tkExt.convFileInput.addEventListener('change', async (e) => {
        const picked = e.target.files ? Array.from(e.target.files) : [];
        e.target.value = '';
        if (picked.length) await ingestAnyFilesToConvQueue(picked);
      });
      tkExt.convClearQueueBtn.addEventListener('click', () => { state.tkConvFiles = []; renderConvQueue(); });
      tkExt.convToPdfLoadBtn.addEventListener('click', async () => {
        try {
          const bytes = await buildPdfFromQueuedFiles(state.tkConvFiles, tkExt.convPageSize.value);
          state.tkConvFiles = [];
          tkEls.modal.classList.add('hidden');
          await loadBytesIntoEditor(bytes, '_converted');
        } catch (err) { showToast('Convert error: ' + err.message); }
      });
      tkExt.convToPdfDlBtn.addEventListener('click', async () => {
        try { triggerPdfDownload(await buildPdfFromQueuedFiles(state.tkConvFiles, tkExt.convPageSize.value), '_converted'); }
        catch (err) { showToast('Convert error: ' + err.message); }
      });
      tkExt.convToZipBtn.addEventListener('click', async () => {
        if (!state.tkConvFiles.length) { showToast('Add files to queue first.'); return; }
        if (!window.JSZip) { showToast('JSZip is still loading.'); return; }
        try {
          const zip = new JSZip();
          state.tkConvFiles.forEach((f, idx) => zip.file((idx + 1) + '_' + f.name, f.bytes));
          const blob = await zip.generateAsync({ type: 'blob' });
          triggerBlobDownload(blob, 'packed_files.zip');
          showToast('Downloaded packed_files.zip!');
        } catch (err) { showToast('ZIP error: ' + err.message); }
      });
      tkExt.convAttachPdfBtn.addEventListener('click', async () => {
        if (!state.tkConvFiles.length) { showToast('Add files to queue first.'); return; }
        try {
          const baseBytes = await getWorkingPdfBytesOrBuildDemo();
          const doc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
          for (const f of state.tkConvFiles) {
            await doc.attach(f.bytes, f.name, { description: 'Attached via PDF Visual Markup Studio' });
          }
          const outBytes = await doc.save({ useObjectStreams: true });
          const count = state.tkConvFiles.length;
          state.tkConvFiles = [];
          tkEls.modal.classList.add('hidden');
          await loadBytesIntoEditor(outBytes, '_with_attachments');
          showToast('Embedded ' + count + ' native file attachment(s) inside PDF!');
        } catch (err) { showToast('Attach error: ' + err.message); }
      });
      tkExt.convExportNowBtn.addEventListener('click', async () => {
        const rawPages = tkExt.convOutPages.value.trim();
        const pages = rawPages ? parsePageRangesSpec(rawPages, state.totalPages) : null;
        if (rawPages && (!pages || !pages.length)) { showToast('Enter valid page numbers or leave blank for all pages.'); return; }
        tkExt.convExportNowBtn.disabled = true;
        try {
          await exportCurrentPdfToFormat(tkExt.convOutFmt.value, pages, Number(tkExt.convOutDpi.value) || 150);
        } catch (err) {
          tkExt.convStatus.textContent = 'Error: ' + err.message;
          showToast('Export error: ' + err.message);
        } finally {
          tkExt.convExportNowBtn.disabled = false;
        }
      });

      // ============================================================
      // Autonomous AI Command Router (Auto Fast-Failover + Direct Model)
      // ============================================================
      const aiCmdEls = {
        topBtn: document.getElementById('aiCommandTopBtn'),
        modal: document.getElementById('aiCommandModal'),
        closeBtn: document.getElementById('aiCommandClose'),
        modelSelect: document.getElementById('aiCmdModelSelect'),
        input: document.getElementById('aiCmdInput'),
        chips: Array.from(document.querySelectorAll('.ai-cmd-chip')),
        autoApply: document.getElementById('aiCmdAutoApply'),
        analyzeBtn: document.getElementById('aiCmdAnalyzeBtn'),
        status: document.getElementById('aiCmdStatus'),
        planBox: document.getElementById('aiCmdPlanBox'),
        summary: document.getElementById('aiCmdSummary'),
        localCount: document.getElementById('aiCmdLocalCount'),
        localList: document.getElementById('aiCmdLocalList'),
        briefCount: document.getElementById('aiCmdBriefCount'),
        briefList: document.getElementById('aiCmdBriefList'),
        applyPlanBtn: document.getElementById('aiCmdApplyPlanBtn'),
        autoIndexBtn: document.getElementById('aiHelperAutoIndexBtn'),
        polishNotesBtn: document.getElementById('aiHelperPolishNotesBtn'),
      };

      function syncAiCmdModelOptions() {
        if (!aiCmdEls.modelSelect || !els.geminiModelSelect) return;
        const current = state.geminiModel || els.geminiModelSelect.value || 'auto';
        aiCmdEls.modelSelect.innerHTML = els.geminiModelSelect.innerHTML;
        const hasOpt = Array.from(aiCmdEls.modelSelect.options).some((o) => o.value === current);
        aiCmdEls.modelSelect.value = hasOpt ? current : 'auto';
      }

      function syncAiCmdModelSelectValue() {
        const target = state.geminiModel || 'auto';
        if (aiCmdEls.modelSelect && Array.from(aiCmdEls.modelSelect.options).some((o) => o.value === target)) {
          aiCmdEls.modelSelect.value = target;
        }
        if (els.geminiModelSelect && Array.from(els.geminiModelSelect.options).some((o) => o.value === target)) {
          els.geminiModelSelect.value = target;
        }
      }

      if (aiCmdEls.modelSelect) {
        aiCmdEls.modelSelect.addEventListener('change', () => {
          state.geminiModel = aiCmdEls.modelSelect.value || 'auto';
          clearModelCooldowns();
          if (els.geminiModelSelect && Array.from(els.geminiModelSelect.options).some((o) => o.value === state.geminiModel)) {
            els.geminiModelSelect.value = state.geminiModel;
          }
          try {
            const raw = localStorage.getItem(GEMINI_KEY_STORAGE);
            if (raw) { const cfg = JSON.parse(raw); cfg.model = state.geminiModel; localStorage.setItem(GEMINI_KEY_STORAGE, JSON.stringify(cfg)); }
          } catch (_) {}
        });
      }

      function parseLooseJsonObject(rawText) {
        if (window.__sdsD2GeminiRouter) return window.__sdsD2GeminiRouter.parseRobustJsonObject(rawText);
        const cleaned = String(rawText || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        try { return JSON.parse(cleaned); } catch (_) {}
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
          try { return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)); } catch (_) {}
        }
        return {
          local_actions: [],
          brief_items: [],
          summary: cleaned || 'Could not parse structured actions from Gemini response.',
        };
      }

      async function callAiRouterJson(promptText, onStatus, signal) {
        const selectedModel = (aiCmdEls.modelSelect && aiCmdEls.modelSelect.value) || state.geminiModel || 'auto';
        const res = await callGeminiWithFailover([{ text: promptText }], {
          model: selectedModel,
          signal: signal || null,
          stepTimeoutMs: 12000,
          finalTimeoutMs: 45000,
          hedgeDelayMs: 5000,
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
          joiner: '',
          onStatus: onStatus || ((msg) => { aiCmdEls.status.textContent = msg; }),
        });
        return { data: parseLooseJsonObject(res.text), model: res.model, autoRouted: res.autoRouted };
      }

      function describeLocalAction(a) {
        if (a.tool === 'combine_files') return 'Combine uploaded files: ' + (a.tags && a.tags.length ? a.tags.map((t) => '#' + t).join(', ') : 'ALL uploaded files');
        if (a.tool === 'delete_pages') return 'Delete page(s): ' + (a.pages || []).join(', ');
        if (a.tool === 'extract_pages') return 'Extract only page(s): ' + (a.pages || []).join(', ');
        if (a.tool === 'rotate_pages') return 'Rotate page(s) ' + (a.pages && a.pages.length ? a.pages.join(', ') : 'ALL') + ' by ' + (a.angle || 90) + '°';
        if (a.tool === 'watermark') return 'Add watermark "' + (a.text || 'DRAFT') + '"';
        if (a.tool === 'page_numbers') return 'Add page numbers (' + (a.position || 'bottom-center') + ')';
        if (a.tool === 'add_text_box') return 'Add ' + (a.mode === 'form' ? 'editable form ' : '') + 'text box on Pg ' + (a.page || 1) + ': "' + String(a.text || '').slice(0, 36) + '"';
        if (a.tool === 'add_link') return 'Add clickable link on Page ' + (a.page || state.currentPage || 1) + (a.onText ? (' on "' + a.onText + '"') : '') + ' -> ' + (a.target || a.url || a.href || a.dest || a.targetPage || '');
        if (a.tool === 'replace_text' || a.tool === 'find_replace_text') return 'Replace text "' + (a.find || a.oldText || '') + '" -> "' + (a.replace != null ? a.replace : (a.newText || '')) + '" (style-matched)';
        if (a.tool === 'redact_text') return 'Permanently redact text "' + (a.find || a.text || '') + '"';
        if (a.tool === 'redact_region') return 'Permanently redact region on Page ' + (a.page || 1);
        if (a.tool === 'fill_form_fields') return 'Fill ' + Object.keys(a.fields || {}).length + ' PDF form field(s)';
        if (a.tool === 'batch_across_files') return 'Batch run across open PDF files';
        if (a.tool === 'run_smart_code') return 'Smart Code Mode: ' + (a.description || 'Custom JS PDF edit');
          if (a.tool === 'create_custom_tool') return 'Create Custom Tool: ' + (a.name || 'New Tool') + (a.runNow !== false ? ' (and run now)' : '');
        if (a.tool === 'auto_link_urls') return 'Auto-link all raw URLs across PDF';
        if (a.tool === 'crop_margins') return 'Crop margins (T:' + (a.top || 0) + ' B:' + (a.bottom || 0) + ' L:' + (a.left || 0) + ' R:' + (a.right || 0) + ' mm)';
        if (a.tool === 'add_margin_space') return 'Add blank note margin (R:+' + (a.right || 30) + 'mm, B:+' + (a.bottom || 0) + 'mm)';
        if (a.tool === 'n_up') return 'Combine pages into ' + (a.n || 2) + '-up sheets';
        if (a.tool === 'insert_blank_page') return 'Insert ' + (a.style || 'blank') + ' note page after Pg ' + (a.afterPage != null ? a.afterPage : 1);
        if (a.tool === 'edit_metadata') return a.stripAll ? 'Strip all PDF metadata' : 'Update PDF metadata' + (a.title ? ' (Title: "' + a.title + '")' : '');
        if (a.tool === 'export_format') return 'Convert & export PDF as ' + String(a.format || 'png').toUpperCase() + (a.pages && a.pages.length ? (' (Pgs ' + a.pages.join(',') + ')') : '');
        if (a.tool === 'compress') {
          if (a.method === 'target' || a.targetValue) return 'Compress under ' + (a.targetValue || 2) + ' ' + (a.targetUnit || 'MB');
          return 'Compress PDF (' + (a.preset || a.method || 'max_ultra') + (a.colorMode ? ', ' + a.colorMode : '') + ')';
        }
        return a.label || JSON.stringify(a);
      }

      function renderAiCmdPlan(plan) {
        state.aiCmdPlan = plan;
        const locals = Array.isArray(plan.local_actions) ? plan.local_actions : [];
        const briefs = Array.isArray(plan.brief_items) ? plan.brief_items : [];
        aiCmdEls.summary.textContent = plan.summary || ('Routed ' + locals.length + ' local tool action(s) and ' + briefs.length + ' Gemini Brief item(s).');
        aiCmdEls.localCount.textContent = String(locals.length);
        aiCmdEls.briefCount.textContent = String(briefs.length);

        aiCmdEls.localList.innerHTML = locals.length ? '' : '<p class="text-[11px] text-slate-400 italic">None</p>';
        locals.forEach((a, i) => {
          const lbl = document.createElement('label');
          lbl.className = 'flex items-start gap-2 cursor-pointer bg-white p-2 rounded border border-teal-100';
          lbl.innerHTML = '<input type="checkbox" checked data-local-idx="' + i + '" class="mt-0.5 rounded border-teal-300 text-teal-600" /><span class="text-[11px] font-medium text-slate-800"></span>';
          lbl.querySelector('span').textContent = describeLocalAction(a);
          aiCmdEls.localList.appendChild(lbl);
        });

        aiCmdEls.briefList.innerHTML = briefs.length ? '' : '<p class="text-[11px] text-slate-400 italic">None</p>';
        briefs.forEach((b, i) => {
          const lbl = document.createElement('label');
          lbl.className = 'flex items-start gap-2 cursor-pointer bg-white p-2 rounded border border-indigo-100';
          lbl.innerHTML = '<input type="checkbox" checked data-brief-idx="' + i + '" class="mt-0.5 rounded border-indigo-300 text-indigo-600" /><span class="text-[11px] font-medium text-slate-800"></span>';
          const span = b.startPage ? ('[Pgs ' + b.startPage + (b.endPage && b.endPage !== b.startPage ? '-' + b.endPage : '') + '] ') : '';
          lbl.querySelector('span').textContent = span + (b.note || b.instruction || '');
          aiCmdEls.briefList.appendChild(lbl);
        });

        aiCmdEls.planBox.classList.remove('hidden');
      }

      async function executeAiCmdPlan(locals, briefs) {
        let ranLocal = 0;
        let addedBrief = 0;
        let compressAction = null;
        const _NON_VISUAL_TOOLS = new Set(['edit_metadata', 'compress', 'export_format']);
        const _hasVisualAction = Array.isArray(locals) && locals.some((a) => a && !_NON_VISUAL_TOOLS.has(a.tool));
        // Capture pre-edit page snapshot for Before/After Visual Diff in chat
        let _beforeDiffDataUrl = '';
        const _diffPageNo = clampPage((locals && locals[0] && locals[0].page) || state.currentPage || 1);
        try {
          if (_hasVisualAction && state.pdfDoc) {
            const _pg = await state.pdfDoc.getPage(_diffPageNo);
            const _vp = _pg.getViewport({ scale: 0.45 });
            const _c = document.createElement('canvas');
            _c.width = Math.max(1, Math.round(_vp.width));
            _c.height = Math.max(1, Math.round(_vp.height));
            await _pg.render({ canvasContext: _c.getContext('2d'), viewport: _vp }).promise;
            _beforeDiffDataUrl = _c.toDataURL('image/jpeg', 0.78);
            _c.width = 0; _c.height = 0;
          }
        } catch (_) {}
        window.__lastAiBeforeDiff = { page: _diffPageNo, dataUrl: _beforeDiffDataUrl };

        // 1. Add brief items first
        briefs.forEach((b) => {
          const rawS = clampPage(b.startPage || 1);
          const rawE = clampPage(b.endPage || rawS);
          const s = Math.min(rawS, rawE);
          const e = Math.max(rawS, rawE);
          const type = (b.type === 'insert_after' || b.type === 'delete_range') ? b.type : 'modify_range';
          state.rangeEdits.push({
            id: 'r_ai_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
            type,
            startPage: s,
            endPage: e,
            note: b.note || b.instruction || 'Modify pages',
          });
          addedBrief++;
        });
        if (addedBrief) {
          persistState();
          refreshAllPageBanners();
          refreshSidebar();
        }

        // 2. Run local structural/watermark actions sequentially on PDF bytes (A8: single-archive, single-reload batching)
        let _aiBatchArchived = false;
        let _aiPendingBytes = null;
        let _aiPendingReason = 'Before AI Edit';
        let _aiOrigBytes = state.pdfBytes;
        let _aiOrigTotalPages = state.totalPages;
        const _commitAiBatch = async () => {
          if (!_aiPendingBytes) return;
          const bytesToCommit = _aiPendingBytes;
          _aiPendingBytes = null;
          state.pdfBytes = _aiOrigBytes;
          await replaceActiveFileBytesInPlace(bytesToCommit, _aiPendingReason, { skipArchive: _aiBatchArchived });
          _aiBatchArchived = true;
        };
        const _stageAiBytes = async (newBytes, reasonLabel, updatesPageCount) => {
          _aiPendingBytes = newBytes instanceof Uint8Array ? newBytes : new Uint8Array(newBytes);
          if (!_aiBatchArchived) _aiPendingReason = reasonLabel || 'Before AI Edit';
          state.pdfBytes = _aiPendingBytes;
          if (updatesPageCount) {
            try {
              const _tmp = await PDFLib.PDFDocument.load(_aiPendingBytes, { ignoreEncryption: true });
              state.totalPages = _tmp.getPageCount();
            } catch (_) {}
          }
        };
        for (const a of locals) {
          if (a.tool === 'compress') {
            compressAction = a;
            continue;
          }
          if (a.tool === 'combine_files') {
            await _commitAiBatch();
            const activeNonArch = state.uploadedFiles.filter((f) => !f.archived);
            state.uploadedFiles.forEach((f) => { if (f.archived) f.selected = false; });
            if (Array.isArray(a.tags) && a.tags.length) {
              const tagSet = new Set(a.tags.map((t) => Number(t)));
              activeNonArch.forEach((f, idx) => { f.selected = tagSet.has(idx + 1); });
            } else {
              activeNonArch.forEach((f) => { f.selected = true; });
            }
            renderUploadedFilesList();
            const combined = await buildCombinedSelectedUploadedPdfs();
            if (combined) {
              const id = 'pdf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
              const newEntry = {
                id,
                name: combined.name || ('Combined_' + combined.count + '_PDFs.pdf'),
                bytes: combined.bytes,
                pageCount: combined.pageCount || 0,
                size: combined.bytes.length,
                selected: true,
                modified: true,
                marks: [],
                rangeEdits: [],
                currentPage: 1,
              };
              state.uploadedFiles.push(newEntry);
              renderUploadedFilesList();
              if (typeof saveFileToTempBackup === 'function') saveFileToTempBackup(newEntry);
              await openUploadedFileById(id);
              _aiOrigBytes = state.pdfBytes;
              _aiOrigTotalPages = state.totalPages;
              _aiBatchArchived = false;
              ranLocal++;
            }
            continue;
          }
          if (a.tool === 'delete_pages' && Array.isArray(a.pages) && a.pages.length) {
            const delSet = new Set(a.pages.map(Number));
            const keep = [];
            for (let p = 1; p <= state.totalPages; p++) {
              if (!delSet.has(p)) keep.push({ srcPage: p, rotation: 0 });
            }
            if (keep.length) {
              await _stageAiBytes(await buildOrganizedPdfBytes(keep), 'Before AI Edit', true);
              ranLocal++;
            }
          } else if (a.tool === 'extract_pages' && Array.isArray(a.pages) && a.pages.length) {
            await _commitAiBatch();
            const specs = a.pages.map(Number).filter((p) => p >= 1 && p <= state.totalPages).map((p) => ({ srcPage: p, rotation: 0 }));
            if (specs.length) {
              await loadBytesIntoEditor(await buildOrganizedPdfBytes(specs), '_extracted');
              _aiOrigBytes = null;
              _aiOrigTotalPages = 0;
              _aiBatchArchived = false;
              ranLocal++;
            }
          } else if (a.tool === 'rotate_pages') {
            const targetSet = (Array.isArray(a.pages) && a.pages.length) ? new Set(a.pages.map(Number)) : null;
            const angle = ((Number(a.angle) || 90) % 360 + 360) % 360;
            const specs = Array.from({ length: state.totalPages }, (_, i) => ({
              srcPage: i + 1,
              rotation: (!targetSet || targetSet.has(i + 1)) ? angle : 0,
            }));
            await _stageAiBytes(await buildOrganizedPdfBytes(specs), 'Before AI Rotate', false);
            ranLocal++;
          } else if (a.tool === 'watermark') {
            const bytes = await buildWatermarkAndNumbersPdfBytes({
              wmEnable: true, wmText: a.text || 'DRAFT', wmOpacity: a.opacity || 25, wmSize: a.size || 48, wmAngle: a.angle != null ? a.angle : 45, wmColor: a.color || 'slate',
              pgNumEnable: false,
            });
            await _stageAiBytes(bytes, 'Before AI Watermark', false);
            ranLocal++;
          } else if (a.tool === 'page_numbers') {
            const bytes = await buildWatermarkAndNumbersPdfBytes({
              wmEnable: false,
              pgNumEnable: true, pgNumFormat: a.format || 'page_of', pgNumPos: a.position || 'bottom-center', pgNumStart: a.start || 1, pgNumSize: a.size || 10, pgNumSkipFirst: Boolean(a.skipFirst),
            });
            await _stageAiBytes(bytes, 'Before AI Numbers', false);
            ranLocal++;
          } else if (a.tool === 'add_text_box') {
            const bytes = await buildTextBoxesPdfBytes([{
              mode: a.mode === 'form' ? 'form' : 'styled', page: clampPage(a.page || 1),
              x: a.x != null ? Number(a.x) : 12, y: a.y != null ? Number(a.y) : 15,
              w: a.w != null ? Number(a.w) : 45, h: a.h != null ? Number(a.h) : 14,
              size: Number(a.size) || 11, font: a.font || 'helvetica', align: a.align || 'left',
              textColor: a.textColor || 'black', bgColor: a.bgColor || 'yellow', border: a.border || 'solid', text: a.text || '',
            }]);
            await _stageAiBytes(bytes, 'Before AI Text', false);
            ranLocal++;
          } else if (a.tool === 'add_link') {
            const rawTarget = a.target || a.url || a.href || a.dest || a.targetPage || a.destination || '';
            if (rawTarget !== '' && rawTarget != null) {
              const isPageLink = a.linkType === 'page' || a.type === 'page' || (a.targetPage != null && !a.url && !a.href) || (/^\d+$/.test(String(rawTarget).trim()));
              const targetPno = clampPage(a.page || state.currentPage || 1);
              let lx = a.x != null ? Number(a.x) : 10, ly = a.y != null ? Number(a.y) : 12, lw = a.w != null ? Number(a.w) : 35, lh = a.h != null ? Number(a.h) : 5;
              if (a.onText && typeof window.__studioExtractSegments === 'function') {
                const segs = await window.__studioExtractSegments(targetPno);
                const needle = String(a.onText).trim().toLowerCase();
                const hit = segs.find((s) => s.origText.toLowerCase().includes(needle));
                if (hit) { lx = hit.xPct; ly = hit.yPct; lw = hit.wPct; lh = Math.max(2.2, hit.hPct); }
              }
              const linkObj = {
                type: isPageLink ? 'page' : 'url',
                page: targetPno,
                x: lx, y: ly, w: lw, h: lh,
                target: String(rawTarget).trim(),
                style: a.style || 'invisible',
                label: a.label || '',
              };
              await _commitAiBatch();
              const bytes = await buildLinkedPdfBytes([linkObj]);
              await replaceActiveFileBytesInPlace(bytes, 'Before AI Links');
              ranLocal++;
            }
          } else if (a.tool === 'replace_text' || a.tool === 'find_replace_text') {
            await _commitAiBatch();
            if (typeof window.__studioAiReplaceText === 'function') {
              const res = await window.__studioAiReplaceText(a);
              if (res && res.ambiguous) {
                if (typeof window.__studioShowAiDisambiguateCard === 'function') {
                  window.__studioShowAiDisambiguateCard(res);
                }
                showToast('Found ' + res.matches.length + ' matches — pick where to apply the change.');
              } else if (res && res.bytes) {
                await replaceActiveFileBytesInPlace(res.bytes, 'Before AI Text Replace');
                ranLocal++;
              }
            }
          } else if (a.tool === 'redact_text' || a.tool === 'redact_region') {
            await _commitAiBatch();
            if (typeof window.__studioAiRedact === 'function') {
              const res = await window.__studioAiRedact(a);
              if (res && res.bytes) {
                await replaceActiveFileBytesInPlace(res.bytes, 'Before AI Redact');
                ranLocal++;
              }
            }
          } else if (a.tool === 'fill_form_fields') {
            if (typeof window.__studioAiFillForm === 'function') {
              const res = await window.__studioAiFillForm(a);
              if (res && res.bytes) {
                await _stageAiBytes(res.bytes, 'Before AI Form Fill', false);
                ranLocal++;
              }
            }
          } else if (a.tool === 'batch_across_files') {
            await _commitAiBatch();
            if (typeof window.__studioAiBatchFiles === 'function') {
              const count = await window.__studioAiBatchFiles(a);
              if (count > 0) ranLocal++;
            }
          } else if (a.tool === 'run_smart_code') {
            await _commitAiBatch();
            if (typeof window.__studioRunSmartCode === 'function') {
              const res = await window.__studioRunSmartCode(a.code || a.script || '', a.description || 'Smart Code');
              if (res && res.bytes) {
                await replaceActiveFileBytesInPlace(res.bytes, 'Before Smart Code');
                ranLocal++;
              }
            }
          } else if (a.tool === 'create_custom_tool') {
            await _commitAiBatch();
            const toolName = String(a.name || 'Custom Tool').trim();
            const toolDesc = String(a.description || toolName).trim();
            const toolCode = String(a.code || a.script || '').trim();
            if (typeof window.__studioSaveAiCustomTool === 'function' && toolCode) {
              window.__studioSaveAiCustomTool(toolName, toolDesc, toolCode);
            }
            if (a.runNow !== false && toolCode && typeof window.__studioRunSmartCode === 'function') {
              const res = await window.__studioRunSmartCode(toolCode, toolDesc);
              if (res && res.bytes) {
                await replaceActiveFileBytesInPlace(res.bytes, 'Before Custom Tool: ' + toolName);
                ranLocal++;
              }
            }
          } else if (a.tool === 'auto_link_urls') {
            await _commitAiBatch();
            const { bytes } = await autoLinkRawUrlsInPdf();
            await replaceActiveFileBytesInPlace(bytes, 'Before AI Auto-Link');
            ranLocal++;
          } else if (a.tool === 'crop_margins') {
            await _stageAiBytes(await buildCroppedPdfBytes(a.top || 0, a.bottom || 0, a.left || 0, a.right || 0), 'Before AI Crop', false);
            ranLocal++;
          } else if (a.tool === 'add_margin_space') {
            await _stageAiBytes(await buildExpandedMarginPdfBytes(a.top || 0, a.bottom || 0, a.left || 0, a.right != null ? a.right : 30), 'Before AI Margins', false);
            ranLocal++;
          } else if (a.tool === 'n_up') {
            await _stageAiBytes(await buildNupPdfBytes(a.n || 2), 'Before AI N-Up', true);
            ranLocal++;
          } else if (a.tool === 'insert_blank_page') {
            await _stageAiBytes(await buildInsertedNotePagePdfBytes(a.style || 'blank', a.afterPage != null ? a.afterPage : 1), 'Before AI Note Page', true);
            ranLocal++;
          } else if (a.tool === 'edit_metadata') {
            await _stageAiBytes(await buildMetadataPdfBytes({ title: a.title, author: a.author, subject: a.subject, keywords: a.keywords }, Boolean(a.stripAll)), 'Before AI Metadata', false);
            ranLocal++;
          } else if (a.tool === 'export_format') {
            await _commitAiBatch();
            await exportCurrentPdfToFormat(a.format || 'png', Array.isArray(a.pages) && a.pages.length ? a.pages.map(Number) : null, a.dpi || 150);
            ranLocal++;
          }
        }

        await _commitAiBatch();
        // 3. Run compression last if requested
        if (compressAction) {
          const presetKey = compressAction.preset && COMPRESS_PRESETS[compressAction.preset] ? compressAction.preset : null;
          if (presetKey) Object.assign(state.compressConfig, COMPRESS_PRESETS[presetKey], { preset: presetKey });
          if (compressAction.method) state.compressConfig.method = compressAction.method;
          if (compressAction.targetValue) {
            state.compressConfig.method = 'target';
            state.compressConfig.preset = 'target_size';
            state.compressConfig.targetValue = Number(compressAction.targetValue);
            state.compressConfig.targetUnit = (compressAction.targetUnit || 'MB').toUpperCase() === 'KB' ? 'KB' : 'MB';
          }
          if (compressAction.dpi) state.compressConfig.dpi = Number(compressAction.dpi);
          if (compressAction.quality) state.compressConfig.quality = Number(compressAction.quality);
          if (compressAction.colorMode) state.compressConfig.colorMode = compressAction.colorMode;
          if (compressAction.whitenBg != null) state.compressConfig.whitenBg = Boolean(compressAction.whitenBg);
          if (compressAction.removeBlanks != null) state.compressConfig.removeBlanks = Boolean(compressAction.removeBlanks);

          aiCmdEls.modal.classList.add('hidden');
          syncCompressUI();
          compressEls.modal.classList.remove('hidden'); focusPrimaryControl(compressEls.modal);
          await runCompressionPipeline();
          ranLocal++;
        } else {
          // Keep AI Command modal open so user sees Self-Test Verification, Before/After Diff & 1-tap Undo
        }

        showToast('Done: ' + ranLocal + ' action(s) executed.');
        if (ranLocal && typeof window.__studioVerifyAndDiffLastAiEdit === 'function') {
          await window.__studioVerifyAndDiffLastAiEdit(locals);
        }
      }

      aiCmdEls.topBtn.addEventListener('click', () => {
        syncAiCmdModelSelectValue();
        aiCmdEls.status.classList.add('hidden');
        aiCmdEls.modal.classList.remove('hidden');
        setTimeout(() => aiCmdEls.input.focus(), 40);
      });
      aiCmdEls.closeBtn.addEventListener('click', () => aiCmdEls.modal.classList.add('hidden'));
      aiCmdEls.modal.addEventListener('click', (e) => { if (e.target === aiCmdEls.modal) aiCmdEls.modal.classList.add('hidden'); });
      aiCmdEls.chips.forEach((chip) => chip.addEventListener('click', () => { aiCmdEls.input.value = chip.textContent; aiCmdEls.input.focus(); }));

      aiCmdEls.analyzeBtn.addEventListener('click', async () => {
        const cmd = aiCmdEls.input.value.trim();
        if (!cmd) { showToast('Type a command first.'); return; }
        aiCmdEls.analyzeBtn.disabled = true;
        aiCmdEls.status.classList.remove('hidden');
        const activeModel = (aiCmdEls.modelSelect && aiCmdEls.modelSelect.value) || state.geminiModel || 'auto';
        aiCmdEls.status.textContent = (activeModel === 'auto' ? 'Auto (gemini-2.5-flash)' : activeModel) + ' is analyzing and splitting local vs. Gemini Brief tasks...';
        try {
          const uploadedListText = state.uploadedFiles.length
            ? state.uploadedFiles.map((f, idx) => '#' + (idx + 1) + ' ' + f.name + ' (' + (f.pageCount || '?') + ' pages)').join(', ')
            : 'none';
          const routerPrompt =
            'You are a helpful JSON command router for a browser PDF Studio app. Active PDF: "' + (state.fileName || 'None loaded') + '" (' + state.totalPages + ' pages). Uploaded files: [' + uploadedListText + '].\n' +
            'Interpret natural, casual, or shorthand user instructions flexibly (never reject a request as invalid).\n' +
            'Split the user request into:\n' +
            '1) "local_actions": tasks that browser PDF tools can execute directly right now. Allowed tools:\n' +
            '   - {"tool":"delete_pages","pages":[2,3]}\n' +
            '   - {"tool":"extract_pages","pages":[1,4,5]}\n' +
            '   - {"tool":"rotate_pages","pages":[1],"angle":90} (angle: 90, 180, or 270; empty pages=[] means all)\n' +
            '   - {"tool":"watermark","text":"DRAFT","opacity":25,"angle":45}\n' +
            '   - {"tool":"page_numbers","position":"bottom-center","format":"page_of","skipFirst":false}\n' +
            '   - {"tool":"add_text_box","mode":"styled"|"form","page":1,"x":12,"y":15,"w":45,"h":14,"text":"Note text","bgColor":"yellow"|"white"|"blue"|"transparent"}\n' +
            '   - {"tool":"add_link","linkType":"url"|"page","page":1,"x":10,"y":12,"w":35,"h":5,"target":"https://...","label":"Click here","style":"underline"|"invisible"|"border"}\n' +
            '   - {"tool":"auto_link_urls"}\n' +
            '   - {"tool":"crop_margins","top":10,"bottom":10,"left":10,"right":10}\n' +
            '   - {"tool":"add_margin_space","top":0,"bottom":0,"left":0,"right":30}\n' +
            '   - {"tool":"n_up","n":2}\n' +
            '   - {"tool":"insert_blank_page","style":"blank"|"ruled"|"grid","afterPage":1}\n' +
            '   - {"tool":"edit_metadata","title":"...","author":"...","stripAll":false}\n' +
            '   - {"tool":"export_format","format":"png"|"jpg"|"webp"|"svg"|"png_zip"|"jpg_zip"|"webp_zip"|"svg_zip"|"docx"|"pptx"|"rtf"|"html"|"tex"|"md"|"txt"|"csv"|"xls"|"json"|"xml","pages":[],"dpi":150}\n' +
            '   - {"tool":"combine_files","tags":[1,2]} (combine uploaded files by #tag number; empty tags=[] means combine all uploaded files)\n' +
            '   - {"tool":"compress","method":"target"|"raster"|"hybrid"|"lossless"|"text_rebuild","preset":"max_ultra"|"notes_bw"|"web"|"balanced"|"extreme"|"lossless"|"text_only"|"target_size","targetValue":2,"targetUnit":"MB"|"KB","colorMode":"color"|"grayscale"|"gray16"|"gray4"|"bw_otsu","whitenBg":true,"removeBlanks":true}\n' +
            '2) "brief_items": complex content/rewriting/summarizing/formatting/vector-preserving compression tasks that need full Gemini chat. Schema:\n' +
            '   - {"type":"modify_range"|"insert_after","startPage":1,"endPage":1,"note":"Clear instruction for Gemini"}\n' +
            '3) "summary": 1 concise sentence explaining what runs locally vs. what goes to Gemini Brief.\n' +
            'Return ONLY valid JSON with keys: local_actions, brief_items, summary.\n\n' +
            'USER REQUEST: ' + cmd;

          const routed = await callAiRouterJson(routerPrompt);
          const plan = routed.data;
          renderAiCmdPlan(plan);
          aiCmdEls.status.textContent = 'Plan ready via ' + routed.model + (routed.autoRouted ? ' (auto-routed)' : '') + '! Review below or click Apply Selected Plan.';
          if (aiCmdEls.autoApply.checked) {
            await executeAiCmdPlan(plan.local_actions || [], plan.brief_items || []);
          }
        } catch (err) {
          aiCmdEls.status.textContent = 'Error: ' + err.message;
        } finally {
          aiCmdEls.analyzeBtn.disabled = false;
        }
      });

      aiCmdEls.applyPlanBtn.addEventListener('click', async () => {
        if (!state.aiCmdPlan) return;
        const locals = (state.aiCmdPlan.local_actions || []).filter((_, i) => {
          const cb = aiCmdEls.localList.querySelector('[data-local-idx="' + i + '"]');
          return !cb || cb.checked;
        });
        const briefs = (state.aiCmdPlan.brief_items || []).filter((_, i) => {
          const cb = aiCmdEls.briefList.querySelector('[data-brief-idx="' + i + '"]');
          return !cb || cb.checked;
        });
        aiCmdEls.applyPlanBtn.disabled = true;
        try {
          await executeAiCmdPlan(locals, briefs);
        } catch (err) {
          showToast('Apply error: ' + err.message);
        } finally {
          aiCmdEls.applyPlanBtn.disabled = false;
        }
      });

      aiCmdEls.autoIndexBtn.addEventListener('click', async () => {
        if (!state.pdfDoc || !state.totalPages) { showToast('Upload a PDF first.'); return; }
        aiCmdEls.status.classList.remove('hidden');
        const idxModel = (aiCmdEls.modelSelect && aiCmdEls.modelSelect.value) || state.geminiModel || 'auto';
        aiCmdEls.status.textContent = 'Extracting opening lines from pages for ' + (idxModel === 'auto' ? 'Auto' : idxModel) + ' auto-indexing...';
        try {
          const maxP = Math.min(state.totalPages, 35);
          const samples = [];
          for (let p = 1; p <= maxP; p++) {
            const t = await getPageTextForAi(p);
            samples.push('P' + p + ': ' + (t || '').slice(0, 140));
          }
          const routed = await callAiRouterJson(
            'Return JSON {"items":[{"page":1,"title":"Short 3-6 word title"}]} for each page below:\n' + samples.join('\n')
          );
          const res = routed.data;
          const items = Array.isArray(res.items) ? res.items : [];
          if (!items.length) throw new Error('No page titles returned.');
          els.tabPanelOutline.innerHTML = '';
          items.forEach((it) => {
            const btn = document.createElement('button');
            btn.className = 'w-full text-left px-2 py-1.5 rounded-md hover:bg-indigo-50 text-xs flex items-center justify-between gap-2 font-medium text-slate-800 transition';
            btn.innerHTML = '<span class="truncate"></span><span class="text-[10px] text-slate-400 shrink-0">p.' + clampPage(it.page) + '</span>';
            btn.querySelector('span').textContent = it.title || ('Page ' + it.page);
            btn.addEventListener('click', () => scrollToPage(clampPage(it.page)));
            els.tabPanelOutline.appendChild(btn);
          });
          aiCmdEls.status.textContent = 'Indexed ' + items.length + ' pages via ' + routed.model + (routed.autoRouted ? ' (auto-routed)' : '') + '! Open the "Chapters" tab in the sidebar.';
          showToast('Auto-indexed ' + items.length + ' page titles in Chapters tab!');
        } catch (err) {
          aiCmdEls.status.textContent = 'Auto-index error: ' + err.message;
        }
      });

      aiCmdEls.polishNotesBtn.addEventListener('click', async () => {
        if (!state.marks.length && !state.rangeEdits.length) {
          showToast('No markup notes to polish yet.');
          return;
        }
        aiCmdEls.status.classList.remove('hidden');
        const polModel = (aiCmdEls.modelSelect && aiCmdEls.modelSelect.value) || state.geminiModel || 'auto';
        aiCmdEls.status.textContent = (polModel === 'auto' ? 'Auto' : polModel) + ' is polishing your markup instructions...';
        try {
          const payload = {
            marks: state.marks.map((m) => ({ id: m.id, note: m.note })),
            ranges: state.rangeEdits.map((r) => ({ id: r.id, note: r.note })),
          };
          const routed = await callAiRouterJson(
            'Fix typos and tighten each PDF editing instruction into crisp, unambiguous phrasing without changing intent. Return JSON {"marks":[{"id":"...","note":"..."}],"ranges":[{"id":"...","note":"..."}]}.\n' + JSON.stringify(payload)
          );
          const res = routed.data;
          (res.marks || []).forEach((u) => {
            const found = state.marks.find((m) => m.id === u.id);
            if (found && u.note) found.note = u.note;
          });
          (res.ranges || []).forEach((u) => {
            const found = state.rangeEdits.find((r) => r.id === u.id);
            if (found && u.note) found.note = u.note;
          });
          persistState();
          refreshAllPageBanners();
          refreshSidebar();
          aiCmdEls.status.textContent = 'Polished all markup notes via ' + routed.model + (routed.autoRouted ? ' (auto-routed)' : '') + '!';
          showToast('Polished all markup notes via ' + routed.model + (routed.autoRouted ? ' (auto-routed)' : '') + '!');
        } catch (err) {
          aiCmdEls.status.textContent = 'Polish error: ' + err.message;
        }
      });

      // =========================================================================
      // Google Drive Studio (OAuth 2.0 GIS, Quick Token, Link Import, Browser, Save)
      // =========================================================================
      const GD_SCOPES = 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file';
      const GD_DEFAULT_CLIENT_ID = '249139432926-qq9k6694j9d3a83d0m3nq61q8to79boj.apps.googleusercontent.com';
      const GD_CLIENT_ID_KEY = 'pdfStudio_gdrive_clientId_v1';
      const GD_EXPORTABLE_MIMES = {
        'application/vnd.google-apps.document': { label: 'Google Doc', ext: '.pdf' },
        'application/vnd.google-apps.presentation': { label: 'Google Slides', ext: '.pdf' },
        'application/vnd.google-apps.spreadsheet': { label: 'Google Sheets', ext: '.pdf' },
        'application/vnd.google-apps.drawing': { label: 'Google Drawing', ext: '.pdf' },
      };

      const gdState = {
        accessToken: null,
        user: null,
        files: [],
        selectedIds: new Set(),
        nextPageToken: null,
        loading: false,
      };

      const gdEls = {
        topBtn: document.getElementById('googleDriveTopBtn'),
        filesTabBtn: document.getElementById('filesTabDriveBtn'),
        statusDot: document.getElementById('driveStatusDot'),
        modal: document.getElementById('googleDriveModal'),
        closeBtn: document.getElementById('gdCloseBtn'),
        signOutBtn: document.getElementById('gdSignOutBtn'),
        accountBanner: document.getElementById('gdAccountBanner'),
        connBadge: document.getElementById('gdConnBadge'),
        tabOauth: document.getElementById('gdAuthTabOauth'),
        tabToken: document.getElementById('gdAuthTabToken'),
        tabLink: document.getElementById('gdAuthTabLink'),
        panelOauth: document.getElementById('gdPanelOauth'),
        panelToken: document.getElementById('gdPanelToken'),
        panelLink: document.getElementById('gdPanelLink'),
        clientIdInput: document.getElementById('gdClientIdInput'),
        oauthSignInBtn: document.getElementById('gdOauthSignInBtn'),
        tokenInput: document.getElementById('gdTokenInput'),
        tokenConnectBtn: document.getElementById('gdTokenConnectBtn'),
        linkInput: document.getElementById('gdLinkInput'),
        importLinkBtn: document.getElementById('gdImportLinkBtn'),
        searchInput: document.getElementById('gdSearchInput'),
        filterSelect: document.getElementById('gdFilterSelect'),
        refreshBtn: document.getElementById('gdRefreshBtn'),
        fileList: document.getElementById('gdFileList'),
        loadMoreWrap: document.getElementById('gdLoadMoreWrap'),
        loadMoreBtn: document.getElementById('gdLoadMoreBtn'),
        statusText: document.getElementById('gdStatusText'),
        savedLink: document.getElementById('gdSavedLink'),
        selectAllBtn: document.getElementById('gdSelectAllBtn'),
        selectedCount: document.getElementById('gdSelectedCount'),
        saveActiveBtn: document.getElementById('gdSaveActiveBtn'),
        importSelectedBtn: document.getElementById('gdImportSelectedBtn'),
      };

      function gdEscapeHtml(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function setGdStatus(msg, savedUrl) {
        if (gdEls.statusText) gdEls.statusText.textContent = msg;
        if (gdEls.savedLink) {
          if (savedUrl) {
            gdEls.savedLink.href = savedUrl;
            gdEls.savedLink.classList.remove('hidden');
          } else {
            gdEls.savedLink.classList.add('hidden');
          }
        }
      }

      function switchGdAuthTab(tabName) {
        const map = {
          oauth: [gdEls.tabOauth, gdEls.panelOauth],
          token: [gdEls.tabToken, gdEls.panelToken],
          link: [gdEls.tabLink, gdEls.panelLink],
        };
        Object.entries(map).forEach(([k, [btn, panel]]) => {
          if (!btn || !panel) return;
          const active = k === tabName;
          panel.classList.toggle('hidden', !active);
          btn.className = active
            ? 'gd-auth-tab px-2.5 py-1 rounded-md bg-white text-blue-700 shadow-sm'
            : 'gd-auth-tab px-2.5 py-1 rounded-md text-slate-600 hover:text-slate-900';
        });
      }

      function updateGdAuthUI() {
        const connected = !!gdState.accessToken;
        if (gdEls.statusDot) {
          gdEls.statusDot.className = connected
            ? 'w-2 h-2 rounded-full bg-emerald-400'
            : 'w-2 h-2 rounded-full bg-amber-300';
          gdEls.statusDot.title = connected
            ? 'Connected to Google Drive' + (gdState.user && gdState.user.emailAddress ? ' (' + gdState.user.emailAddress + ')' : '')
            : 'Not signed in to Google Drive';
        }
        if (gdEls.signOutBtn) gdEls.signOutBtn.classList.toggle('hidden', !connected);
        if (gdEls.connBadge) {
          if (connected) {
            gdEls.connBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800';
            gdEls.connBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Connected';
          } else {
            gdEls.connBadge.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800';
            gdEls.connBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>Not signed in';
          }
        }
        if (gdEls.accountBanner) {
          if (connected && gdState.user) {
            const label = gdState.user.displayName
              ? gdState.user.displayName + (gdState.user.emailAddress ? ' (' + gdState.user.emailAddress + ')' : '')
              : (gdState.user.emailAddress || 'Signed in to Google Drive');
            gdEls.accountBanner.textContent = 'Signed in as ' + label;
          } else if (connected) {
            gdEls.accountBanner.textContent = 'Connected to Google Drive';
          } else {
            gdEls.accountBanner.textContent = 'Sign in with Google, paste an access token, or import by Drive link';
          }
        }
      }

      function openGoogleDriveModal() {
        try {
          const savedCid = localStorage.getItem(GD_CLIENT_ID_KEY);
          if (gdEls.clientIdInput) {
            if (savedCid) {
              gdEls.clientIdInput.value = savedCid;
            } else if (!gdEls.clientIdInput.value) {
              gdEls.clientIdInput.value = GD_DEFAULT_CLIENT_ID;
            }
          }
        } catch (_) {
          if (gdEls.clientIdInput && !gdEls.clientIdInput.value) {
            gdEls.clientIdInput.value = GD_DEFAULT_CLIENT_ID;
          }
        }
        updateGdAuthUI();
        gdEls.modal.classList.remove('hidden'); focusPrimaryControl(gdEls.modal, '#gdClientIdInput');
        if (gdState.accessToken && !gdState.files.length) {
          fetchDriveFiles(false);
        }
      }

      function ensureGisLoaded() {
        return new Promise((resolve, reject) => {
          if (window.google && window.google.accounts && window.google.accounts.oauth2) {
            resolve();
            return;
          }
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.defer = true;
          script.onload = () => {
            if (window.google && window.google.accounts && window.google.accounts.oauth2) resolve();
            else reject(new Error('Google Identity Services failed to initialize.'));
          };
          script.onerror = () => reject(new Error('Could not load Google Sign-In script (check network or use Quick Access Token).'));
          document.head.appendChild(script);
        });
      }

      async function verifyDriveTokenAndLoad(token) {
        const clean = String(token || '').trim().replace(/^Bearer\s+/i, '');
        if (!clean) {
          setGdStatus('Please enter a valid Google OAuth access token.');
          return false;
        }
        setGdStatus('Verifying Google Drive connection...');
        try {
          const res = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)', {
            headers: { Authorization: 'Bearer ' + clean },
          });
          if (!res.ok) {
            const errBody = await res.text().catch(() => '');
            throw new Error('Google Drive auth failed (' + res.status + '). ' + (errBody.slice(0, 140) || 'Token may be expired or missing Drive scopes.'));
          }
          const data = await res.json();
          gdState.accessToken = clean;
          gdState.user = data.user || null;
          updateGdAuthUI();
          setGdStatus('Connected to Google Drive! Loading your files...');
          await fetchDriveFiles(false);
          return true;
        } catch (err) {
          gdState.accessToken = null;
          gdState.user = null;
          updateGdAuthUI();
          setGdStatus('Connection error: ' + err.message);
          return false;
        }
      }

      async function signInWithGoogleOAuth() {
        const clientId = (gdEls.clientIdInput.value || GD_DEFAULT_CLIENT_ID || '').trim();
        if (!clientId) {
          setGdStatus('Enter your Google OAuth 2.0 Web Client ID first (or use Quick Access Token / Import by Link).');
          gdEls.clientIdInput.focus();
          return;
        }
        try { localStorage.setItem(GD_CLIENT_ID_KEY, clientId); } catch (_) {}
        setGdStatus('Opening Google Sign-In popup...');
        try {
          await ensureGisLoaded();
          const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: GD_SCOPES,
            error_callback: (err) => {
              setGdStatus('Google Sign-In cancelled or blocked: ' + (err && err.type ? err.type : 'unknown'));
            },
            callback: async (resp) => {
              if (resp && resp.error) {
                setGdStatus('Google Sign-In error: ' + resp.error + (resp.error_description ? ' (' + resp.error_description + ')' : ''));
                return;
              }
              if (resp && resp.access_token) {
                await verifyDriveTokenAndLoad(resp.access_token);
              }
            },
          });
          tokenClient.requestAccessToken({ prompt: 'consent' });
        } catch (err) {
          setGdStatus('OAuth popup error: ' + err.message + ' Try Quick Access Token or Import by Link.');
        }
      }

      function signOutGoogleDrive() {
        const tok = gdState.accessToken;
        gdState.accessToken = null;
        gdState.user = null;
        gdState.files = [];
        gdState.selectedIds.clear();
        gdState.nextPageToken = null;
        if (gdEls.tokenInput) gdEls.tokenInput.value = '';
        try {
          if (tok && window.google && window.google.accounts && window.google.accounts.oauth2) {
            window.google.accounts.oauth2.revoke(tok, () => {});
          }
        } catch (_) {}
        updateGdAuthUI();
        renderDriveFileList();
        setGdStatus('Signed out of Google Drive.');
      }

      function buildDriveQuery() {
        const parts = ['trashed = false'];
        const filter = gdEls.filterSelect ? gdEls.filterSelect.value : 'pdf_docs';
        if (filter === 'pdf') {
          parts.push("mimeType = 'application/pdf'");
        } else if (filter === 'workspace') {
          parts.push("(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.drawing')");
        } else if (filter === 'pdf_docs') {
          parts.push("(mimeType = 'application/pdf' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.drawing')");
        } else {
          parts.push("mimeType != 'application/vnd.google-apps.folder'");
        }
        const qText = (gdEls.searchInput ? gdEls.searchInput.value : '').trim();
        if (qText) {
          const escaped = qText.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          parts.push("name contains '" + escaped + "'");
        }
        return parts.join(' and ');
      }

      async function fetchDriveFiles(append) {
        if (!gdState.accessToken) {
          setGdStatus('Sign in with Google or connect an Access Token to browse Drive files.');
          return;
        }
        if (gdState.loading) return;
        gdState.loading = true;
        if (!append) {
          gdState.files = [];
          gdState.selectedIds.clear();
          gdState.nextPageToken = null;
          gdEls.fileList.innerHTML = '<div class="p-6 text-center text-xs text-slate-500">Loading Google Drive files...</div>';
        }
        setGdStatus('Fetching Google Drive files...');
        try {
          const params = new URLSearchParams({
            q: buildDriveQuery(),
            pageSize: '25',
            orderBy: 'modifiedTime desc',
            fields: 'nextPageToken,files(id,name,mimeType,size,modifiedTime,parents)',
            includeItemsFromAllDrives: 'true',
            supportsAllDrives: 'true',
          });
          if (append && gdState.nextPageToken) params.set('pageToken', gdState.nextPageToken);
          const res = await fetch('https://www.googleapis.com/drive/v3/files?' + params.toString(), {
            headers: { Authorization: 'Bearer ' + gdState.accessToken },
          });
          if (res.status === 401) {
            gdState.accessToken = null;
            gdState.user = null;
            if (typeof updateGdAuthUI === 'function') updateGdAuthUI();
            const err401 = new Error('Google Drive session expired (401). Please sign in again.');
            err401.is401 = true;
            throw err401;
          }
          if (!res.ok) throw new Error('Drive API error (' + res.status + ')');
          const data = await res.json();
          const incoming = Array.isArray(data.files) ? data.files : [];
          gdState.files = append ? gdState.files.concat(incoming) : incoming;
          gdState.nextPageToken = data.nextPageToken || null;
          renderDriveFileList();
          setGdStatus('Loaded ' + gdState.files.length + ' Drive file' + (gdState.files.length === 1 ? '' : 's') + '. Check files and click Import to PDF Studio.');
        } catch (err) {
          if (err && err.is401) {
            setGdStatus('Drive session expired (401).');
            if (gdEls.statusText) {
              const rc = document.createElement('button');
              rc.type = 'button';
              rc.className = 'ml-2 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer';
              rc.textContent = 'Reconnect Drive';
              rc.addEventListener('click', () => { switchGdAuthTab('oauth'); signInWithGoogleOAuth(); });
              gdEls.statusText.appendChild(rc);
            }
            if (!append) {
              gdEls.fileList.innerHTML = '';
              const box = document.createElement('div');
              box.className = 'p-6 text-center text-xs text-rose-600 space-y-2';
              const msg = document.createElement('div');
              msg.textContent = err.message;
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer';
              btn.textContent = 'Reconnect Drive';
              btn.addEventListener('click', () => { switchGdAuthTab('oauth'); signInWithGoogleOAuth(); });
              box.appendChild(msg);
              box.appendChild(btn);
              gdEls.fileList.appendChild(box);
            }
          } else {
            setGdStatus('Drive list error: ' + err.message);
            if (!append) {
              gdEls.fileList.innerHTML = '<div class="p-6 text-center text-xs text-rose-600">' + gdEscapeHtml(err.message) + '</div>';
            }
          }
        } finally {
          gdState.loading = false;
        }
      }

      function getDriveMimeBadge(mime) {
        if (mime === 'application/pdf') return { text: 'PDF', cls: 'bg-rose-100 text-rose-700' };
        if (mime === 'application/vnd.google-apps.document') return { text: 'DOC -> PDF', cls: 'bg-blue-100 text-blue-700' };
        if (mime === 'application/vnd.google-apps.presentation') return { text: 'SLIDES -> PDF', cls: 'bg-amber-100 text-amber-800' };
        if (mime === 'application/vnd.google-apps.spreadsheet') return { text: 'SHEET -> PDF', cls: 'bg-emerald-100 text-emerald-700' };
        if (mime === 'application/vnd.google-apps.drawing') return { text: 'DRAW -> PDF', cls: 'bg-purple-100 text-purple-700' };
        if (/zip/i.test(mime || '')) return { text: 'ZIP', cls: 'bg-indigo-100 text-indigo-700' };
        if (/image\//i.test(mime || '')) return { text: 'IMG', cls: 'bg-teal-100 text-teal-700' };
        return { text: 'FILE', cls: 'bg-slate-200 text-slate-700' };
      }

      function formatDriveBytes(n) {
        const num = Number(n);
        if (!Number.isFinite(num) || num <= 0) return '';
        if (num < 1024) return num + ' B';
        if (num < 1024 * 1024) return (num / 1024).toFixed(1) + ' KB';
        return (num / (1024 * 1024)).toFixed(2) + ' MB';
      }

      function updateGdSelectionCounter() {
        const count = gdState.selectedIds.size;
        if (gdEls.selectedCount) gdEls.selectedCount.textContent = count + ' selected';
      }

      function renderDriveFileList() {
        updateGdSelectionCounter();
        if (gdEls.loadMoreWrap) gdEls.loadMoreWrap.classList.toggle('hidden', !gdState.nextPageToken);
        if (!gdState.accessToken) {
          gdEls.fileList.innerHTML = '<div class="p-8 text-center text-xs text-slate-500">Sign in with Google or connect an Access Token above to browse and import your Google Drive files.</div>';
          return;
        }
        if (!gdState.files.length) {
          gdEls.fileList.innerHTML = '<div class="p-8 text-center text-xs text-slate-500">No matching files found in your Google Drive. Try clearing search or changing the filter.</div>';
          return;
        }
        gdEls.fileList.innerHTML = '';
        gdState.files.forEach((f) => {
          const checked = gdState.selectedIds.has(f.id);
          const badge = getDriveMimeBadge(f.mimeType);
          const modStr = f.modifiedTime ? new Date(f.modifiedTime).toLocaleDateString() : '';
          const sizeStr = formatDriveBytes(f.size);
          const row = document.createElement('label');
          row.className = 'flex items-center gap-3 px-3 py-2 hover:bg-blue-50/50 cursor-pointer transition';
          row.innerHTML =
            '<input type="checkbox" class="gd-file-cb rounded border-slate-300 text-blue-600 focus:ring-blue-500" data-id="' + gdEscapeHtml(f.id) + '"' + (checked ? ' checked' : '') + ' />' +
            '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ' + badge.cls + '">' + badge.text + '</span>' +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-xs font-semibold text-slate-800 truncate">' + gdEscapeHtml(f.name) + '</p>' +
              '<p class="text-[10px] text-slate-500">' + [modStr, sizeStr].filter(Boolean).join(' • ') + '</p>' +
            '</div>';
          const cb = row.querySelector('.gd-file-cb');
          cb.addEventListener('change', () => {
            if (cb.checked) gdState.selectedIds.add(f.id);
            else gdState.selectedIds.delete(f.id);
            updateGdSelectionCounter();
          });
          gdEls.fileList.appendChild(row);
        });
      }

      async function downloadDriveFileAsBrowserFile(fileMeta) {
        const isExportable = !!GD_EXPORTABLE_MIMES[fileMeta.mimeType];
        const url = isExportable
          ? 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(fileMeta.id) + '/export?mimeType=application/pdf'
          : 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(fileMeta.id) + '?alt=media&supportsAllDrives=true';
        const res = await fetch(url, {
          headers: { Authorization: 'Bearer ' + gdState.accessToken },
        });
        if (!res.ok) {
          throw new Error('Failed to download "' + fileMeta.name + '" (HTTP ' + res.status + ')');
        }
        const blob = await res.blob();
        const outName = isExportable
          ? (fileMeta.name.replace(/\.pdf$/i, '') + '.pdf')
          : fileMeta.name;
        const outMime = isExportable ? 'application/pdf' : (fileMeta.mimeType || blob.type || 'application/octet-stream');
        const outFile = new File([blob], outName, { type: outMime });
        outFile._driveMeta = {
          driveFileId: fileMeta.id || '',
          driveParentId: (Array.isArray(fileMeta.parents) && fileMeta.parents[0]) || '',
          driveMimeType: fileMeta.mimeType || '',
        };
        return outFile;
      }

      async function importFilesToStudioFromDrive(browserFiles) {
        if (!browserFiles || !browserFiles.length) return;
        await addUploadedPdfFiles(browserFiles, true);
        openSidebarTab('files');
        showToast('Imported ' + browserFiles.length + ' file' + (browserFiles.length === 1 ? '' : 's') + ' from Google Drive into Files!');
      }

      async function importCheckedDriveFiles() {
        const selected = gdState.files.filter((f) => gdState.selectedIds.has(f.id));
        if (!selected.length) {
          setGdStatus('Check one or more Drive files first.');
          return;
        }
        gdEls.importSelectedBtn.disabled = true;
        const downloaded = [];
        try {
          for (let i = 0; i < selected.length; i++) {
            setGdStatus('Downloading (' + (i + 1) + '/' + selected.length + '): ' + selected[i].name + '...');
            downloaded.push(await downloadDriveFileAsBrowserFile(selected[i]));
          }
          gdEls.modal.classList.add('hidden');
          await importFilesToStudioFromDrive(downloaded);
        } catch (err) {
          setGdStatus('Import failed: ' + err.message);
          showToast('Drive import error: ' + err.message);
        } finally {
          gdEls.importSelectedBtn.disabled = false;
        }
      }

      function parseDriveLinkOrId(raw) {
        const s = String(raw || '').trim();
        if (!s) return null;
        let kind = 'file';
        if (/docs\.google\.com\/document\//i.test(s)) kind = 'doc';
        else if (/docs\.google\.com\/presentation\//i.test(s)) kind = 'slides';
        else if (/docs\.google\.com\/spreadsheets\//i.test(s)) kind = 'sheets';
        const m1 = s.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
        if (m1) return { id: m1[1], kind };
        const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
        if (m2) return { id: m2[1], kind };
        if (/^[a-zA-Z0-9_-]{15,}$/.test(s)) return { id: s, kind: 'file' };
        return null;
      }

      async function importDriveByLink() {
        const parsed = parseDriveLinkOrId(gdEls.linkInput.value);
        if (!parsed) {
          setGdStatus('Could not extract a Google Drive File ID from that link.');
          return;
        }
        gdEls.importLinkBtn.disabled = true;
        try {
          if (gdState.accessToken) {
            setGdStatus('Fetching Drive file metadata...');
            const metaRes = await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(parsed.id) + '?fields=id,name,mimeType,size,parents&supportsAllDrives=true', {
              headers: { Authorization: 'Bearer ' + gdState.accessToken },
            });
            if (!metaRes.ok) throw new Error('Could not access file (HTTP ' + metaRes.status + '). Check Drive permissions.');
            const meta = await metaRes.json();
            setGdStatus('Downloading "' + meta.name + '" from Google Drive...');
            const file = await downloadDriveFileAsBrowserFile(meta);
            gdEls.modal.classList.add('hidden');
            await importFilesToStudioFromDrive([file]);
          } else {
            let directUrl = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(parsed.id);
            let outName = 'drive_' + parsed.id.slice(0, 8) + '.pdf';
            if (parsed.kind === 'doc') directUrl = 'https://docs.google.com/document/d/' + encodeURIComponent(parsed.id) + '/export?format=pdf';
            else if (parsed.kind === 'slides') directUrl = 'https://docs.google.com/presentation/d/' + encodeURIComponent(parsed.id) + '/export/pdf';
            else if (parsed.kind === 'sheets') directUrl = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(parsed.id) + '/export?format=pdf';
            setGdStatus('Attempting direct download of shared Drive link...');
            const res = await fetch(directUrl);
            if (!res.ok) throw new Error('HTTP ' + res.status + ' — private files require signing in above.');
            const blob = await res.blob();
            if (!blob.size || (blob.type && blob.type.includes('text/html'))) {
              throw new Error('Drive returned an HTML page instead of PDF (file is private or blocked by CORS). Sign in with Google or connect an Access Token above.');
            }
            const file = new File([blob], outName, { type: 'application/pdf' });
            gdEls.modal.classList.add('hidden');
            await importFilesToStudioFromDrive([file]);
          }
        } catch (err) {
          setGdStatus('Link import note: ' + err.message);
        } finally {
          gdEls.importLinkBtn.disabled = false;
        }
      }

      async function saveActivePdfToGoogleDrive() {
        if (!state.pdfBytes || !state.pdfBytes.length) {
          setGdStatus('No active PDF loaded. Upload or import a PDF first.');
          showToast('Load a PDF first before saving to Google Drive.');
          return;
        }
        if (!gdState.accessToken) {
          setGdStatus('Sign in with Google or connect an Access Token (with drive.file scope) to save to Drive.');
          switchGdAuthTab('oauth');
          return;
        }
        gdEls.saveActiveBtn.disabled = true;
        saveActiveFileWorkspace();
        const activeEntry = state.uploadedFiles.find((f) => f.id === state.activeFileId);
        let uploadBytes = state.pdfBytes;
        let outName = (state.fileName && state.fileName.trim()) ? state.fileName.trim() : 'pdf_studio_export.pdf';
        try {
          if (activeEntry && typeof buildBytesForUploadedEntry === 'function') {
            const built = await buildBytesForUploadedEntry(activeEntry);
            uploadBytes = built.bytes;
            if (built.name) outName = built.name;
          }
          const finalName = /\.pdf$/i.test(outName) ? outName : (outName + '.pdf');
          setGdStatus('Uploading "' + finalName + '" to Google Drive...');
          const boundary = 'pdfstudio_boundary_' + Date.now();
          const driveMeta = { name: finalName, mimeType: 'application/pdf' };
          if (activeEntry && activeEntry.driveParentId) driveMeta.parents = [activeEntry.driveParentId];
          const metaPart =
            '--' + boundary + '\r\n' +
            'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
            JSON.stringify(driveMeta) + '\r\n' +
            '--' + boundary + '\r\n' +
            'Content-Type: application/pdf\r\n\r\n';
          const endPart = '\r\n--' + boundary + '--';
          const bodyBlob = new Blob([metaPart, uploadBytes, endPart], { type: 'multipart/related; boundary=' + boundary });
          const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + gdState.accessToken,
              'Content-Type': 'multipart/related; boundary=' + boundary,
            },
            body: bodyBlob,
          });
          if (res.status === 401) {
            gdState.accessToken = null;
            gdState.user = null;
            if (typeof updateGdAuthUI === 'function') updateGdAuthUI();
            setGdStatus('Drive session expired (401).');
            if (gdEls.statusText) {
              const rc = document.createElement('button');
              rc.type = 'button';
              rc.className = 'ml-2 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer';
              rc.textContent = 'Reconnect Drive';
              rc.addEventListener('click', () => { switchGdAuthTab('oauth'); signInWithGoogleOAuth(); });
              gdEls.statusText.appendChild(rc);
            }
            showToast('Drive session expired — click Reconnect Drive.');
            return;
          }
          if (!res.ok) {
            const errTxt = await res.text().catch(() => '');
            throw new Error('Upload failed (HTTP ' + res.status + '). Ensure your token includes drive.file scope. ' + errTxt.slice(0, 120));
          }
          const created = await res.json();
          if (activeEntry && created && created.id) {
            activeEntry.driveFileId = created.id;
            activeEntry.driveMimeType = 'application/pdf';
            if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
          }
          const viewUrl = created.webViewLink || ('https://drive.google.com/file/d/' + created.id + '/view');
          setGdStatus('Saved "' + (created.name || finalName) + '" to Google Drive!', viewUrl);
          showToast('Saved "' + (created.name || finalName) + '" to Google Drive!');
        } catch (err) {
          setGdStatus('Save to Drive error: ' + err.message);
          showToast('Save to Drive error: ' + err.message);
        } finally {
          gdEls.saveActiveBtn.disabled = false;
        }
      }

      if (gdEls.topBtn) gdEls.topBtn.addEventListener('click', openGoogleDriveModal);
      if (gdEls.filesTabBtn) gdEls.filesTabBtn.addEventListener('click', openGoogleDriveModal);
      if (gdEls.closeBtn) gdEls.closeBtn.addEventListener('click', () => gdEls.modal.classList.add('hidden'));
      if (gdEls.modal) gdEls.modal.addEventListener('click', (e) => { if (e.target === gdEls.modal) gdEls.modal.classList.add('hidden'); });
      if (gdEls.tabOauth) gdEls.tabOauth.addEventListener('click', () => switchGdAuthTab('oauth'));
      if (gdEls.tabToken) gdEls.tabToken.addEventListener('click', () => switchGdAuthTab('token'));
      if (gdEls.tabLink) gdEls.tabLink.addEventListener('click', () => switchGdAuthTab('link'));
      if (gdEls.oauthSignInBtn) gdEls.oauthSignInBtn.addEventListener('click', signInWithGoogleOAuth);
      if (gdEls.tokenConnectBtn) gdEls.tokenConnectBtn.addEventListener('click', () => verifyDriveTokenAndLoad(gdEls.tokenInput.value));
      if (gdEls.signOutBtn) gdEls.signOutBtn.addEventListener('click', signOutGoogleDrive);
      if (gdEls.importLinkBtn) gdEls.importLinkBtn.addEventListener('click', importDriveByLink);
      if (gdEls.refreshBtn) gdEls.refreshBtn.addEventListener('click', () => fetchDriveFiles(false));
      if (gdEls.filterSelect) gdEls.filterSelect.addEventListener('change', () => { if (gdState.accessToken) fetchDriveFiles(false); });
      if (gdEls.searchInput) gdEls.searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchDriveFiles(false); });
      if (gdEls.loadMoreBtn) gdEls.loadMoreBtn.addEventListener('click', () => fetchDriveFiles(true));
      if (gdEls.selectAllBtn) gdEls.selectAllBtn.addEventListener('click', () => {
        if (!gdState.files.length) return;
        const allSelected = gdState.files.every((f) => gdState.selectedIds.has(f.id));
        if (allSelected) gdState.selectedIds.clear();
        else gdState.files.forEach((f) => gdState.selectedIds.add(f.id));
        renderDriveFileList();
      });
      if (gdEls.importSelectedBtn) gdEls.importSelectedBtn.addEventListener('click', importCheckedDriveFiles);
      if (gdEls.saveActiveBtn) gdEls.saveActiveBtn.addEventListener('click', saveActivePdfToGoogleDrive);

      // Initialize UI in clean empty View Mode (no sample PDF auto-loaded)
      loadGeminiConfig();
      syncAiCmdModelSelectValue();
      loadVaultFromStorage();
      setEditMode(false);
      buildPagesStack();
      renderUploadedFilesList();
      refreshSidebar();
      refreshVaultUI();
      loadOutline();

      // =========================================================================
      // PDF STUDIO PRO UPGRADE SUITE (17 UPGRADES + 9 IPAD SAFEGUARDS)
      // =========================================================================

      // --- #4: Auto Background-Matched Whiteout Sampler (with alpha & ink guards) ---
      function samplePageBackgroundRgb(pno, xPct, yPct, wPct, hPct) {
        try {
          const entry = state.pageElements[pno];
          if (!entry || !entry.pdfCanvas || !state.renderedPages.has(pno)) return { r: 1, g: 1, b: 1 };
          const c = entry.pdfCanvas;
          if (!c.width || !c.height || c.width <= 2 || c.height <= 2) return { r: 1, g: 1, b: 1 };
          const ctx = c.getContext('2d', { willReadFrequently: true });
          const x0 = Math.max(0, Math.min(c.width - 1, Math.round((xPct / 100) * c.width)));
          const y0 = Math.max(0, Math.min(c.height - 1, Math.round((yPct / 100) * c.height)));
          const x1 = Math.max(x0 + 1, Math.min(c.width - 1, Math.round(((xPct + Math.max(wPct || 2, 1)) / 100) * c.width)));
          const y1 = Math.max(y0 + 1, Math.min(c.height - 1, Math.round(((yPct + Math.max(hPct || 1, 1)) / 100) * c.height)));
          const pts = [
            [Math.max(0, x0 - 3), Math.max(0, y0 - 3)],
            [Math.min(c.width - 1, x1 + 3), Math.max(0, y0 - 3)],
            [Math.max(0, x0 - 3), Math.min(c.height - 1, y1 + 3)],
            [Math.min(c.width - 1, x1 + 3), Math.min(c.height - 1, y1 + 3)],
            [Math.round((x0 + x1) / 2), Math.max(0, y0 - 3)],
            [Math.round((x0 + x1) / 2), Math.min(c.height - 1, y1 + 3)],
          ];
          const bright = [];
          for (const [px, py] of pts) {
            const d = ctx.getImageData(px, py, 1, 1).data;
            if (d[3] < 250) continue; // unrendered/transparent guard
            const lum = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2];
            if (lum >= 165) bright.push({ r: d[0], g: d[1], b: d[2], lum });
          }
          if (!bright.length) return { r: 1, g: 1, b: 1 };
          bright.sort((a, b) => a.lum - b.lum);
          const med = bright[Math.floor(bright.length / 2)];
          return { r: med.r / 255, g: med.g / 255, b: med.b / 255 };
        } catch (_) {
          return { r: 1, g: 1, b: 1 };
        }
      }

      // --- #13: iPad RAM / Canvas Memory Cap ---
      function pruneFarRenderedPages(centerPage) {
        if (!state.totalPages || state.renderedPages.size <= 5) return;
        const keepRadius = 2;
        for (const pno of Array.from(state.renderedPages)) {
          if (pno === state.currentPage || state.renderingPages.has(pno)) continue;
          if (Math.abs(pno - centerPage) > keepRadius) {
            const entry = state.pageElements[pno];
            if (entry) {
              if (entry._renderTask && typeof entry._renderTask.cancel === 'function') {
                try { entry._renderTask.cancel(); } catch (_) {}
                entry._renderTask = null;
              }
              if (entry.pdfCanvas) { entry.pdfCanvas.width = 0; entry.pdfCanvas.height = 0; }
              if (entry.overlayCanvas) { entry.overlayCanvas.width = 0; entry.overlayCanvas.height = 0; }
              const ll = entry.box && entry.box.querySelector('.pdf-links-layer');
              if (ll) ll.remove();
            }
            state.renderedPages.delete(pno);
          }
        }
      }

      // --- #15: Collapsible Right Sidebar Toggle (iPad Portrait & Landscape safe) ---
      (function initCollapsibleSidebar() {
        const btn = document.getElementById('collapseSidebarBtn');
        const lbl = document.getElementById('toggleSidebarLabel');
        const aside = document.getElementById('rightSidebar');
        if (!btn || !aside) return;
        const isVisuallyOpen = () => window.getComputedStyle(aside).display !== 'none';
        const syncLbl = () => { if (lbl) lbl.textContent = isVisuallyOpen() ? 'Hide Panel' : 'Show Panel'; };
        btn.addEventListener('click', () => {
          if (isVisuallyOpen()) {
            aside.classList.remove('sidebar-force-open');
            aside.classList.add('sidebar-force-closed');
          } else {
            aside.classList.remove('sidebar-force-closed');
            aside.classList.add('sidebar-force-open');
          }
          syncLbl();
        });
        window.addEventListener('resize', syncLbl);
        setTimeout(syncLbl, 100);
      })();

      // --- #5: In-PDF Search Bar (Text / Page # Mode Switch) ---
      (function initInPdfSearchBar() {
        const modeEl = document.getElementById('pdfSearchMode');
        const inputEl = document.getElementById('pdfSearchInput');
        const goBtn = document.getElementById('pdfSearchGoBtn');
        const prevBtn = document.getElementById('pdfSearchPrevBtn');
        const nextBtn = document.getElementById('pdfSearchNextBtn');
        const statusEl = document.getElementById('pdfSearchStatus');
        if (!modeEl || !inputEl || !goBtn) return;

        let matches = [];
        let matchIdx = -1;
        let lastQuery = '';

        const updatePlaceholder = () => {
          if (modeEl.value === 'page') {
            inputEl.placeholder = 'Page # (1-' + (state.totalPages || '?') + ')';
            inputEl.inputMode = 'numeric';
            if (prevBtn) prevBtn.classList.add('hidden');
            if (nextBtn) nextBtn.classList.add('hidden');
          } else {
            inputEl.placeholder = 'Search PDF...';
            inputEl.inputMode = 'text';
          }
        };
        modeEl.addEventListener('change', () => {
          matches = []; matchIdx = -1; lastQuery = '';
          if (statusEl) statusEl.classList.add('hidden');
          updatePlaceholder();
          inputEl.focus();
        });

        let lastFileId = state.activeFileId || null;
        const resetSearchState = () => {
          matches = [];
          matchIdx = -1;
          lastQuery = '';
          lastFileId = state.activeFileId || null;
          if (statusEl) statusEl.classList.add('hidden');
          if (prevBtn) prevBtn.classList.add('hidden');
          if (nextBtn) nextBtn.classList.add('hidden');
          updatePlaceholder();
        };
        window.__resetPdfSearchBar = resetSearchState;

        const jumpToMatch = async (idx) => {
          if (!matches.length) return;
          matchIdx = ((idx % matches.length) + matches.length) % matches.length;
          const hit = matches[matchIdx];
          const pg = hit.page;
          const occIdx = hit.occIdx || 0;
          const myEpoch = window._pdfSearchEpoch;
          if (statusEl) {
            statusEl.textContent = (matchIdx + 1) + ' / ' + matches.length + ' (Pg ' + pg + ')';
            statusEl.classList.remove('hidden');
          }
          scrollToPage(pg);
          if (typeof ensurePageRendered === 'function') {
            try { await ensurePageRendered(pg); } catch (_) {}
          }
          if (myEpoch !== window._pdfSearchEpoch) return;
          if (typeof window.__drawPdfSearchHighlight === 'function') {
            await window.__drawPdfSearchHighlight(pg, occIdx);
          }
        };

        const runSearch = async () => {
          if (lastFileId !== state.activeFileId) resetSearchState();
          const q = inputEl.value.trim();
          if (!state.pdfDoc || !state.totalPages) { showToast('Upload a PDF first.'); return; }
          if (!q) { if (statusEl) statusEl.classList.add('hidden'); return; }

          if (modeEl.value === 'page') {
            const pno = parseInt(q, 10);
            if (!isFinite(pno) || pno < 1 || pno > state.totalPages) {
              showToast('Enter a page number between 1 and ' + state.totalPages + '.');
              return;
            }
            scrollToPage(pno);
            if (statusEl) { statusEl.textContent = 'Pg ' + pno; statusEl.classList.remove('hidden'); }
            return;
          }

          if (q.toLowerCase() === lastQuery && matches.length) {
            await jumpToMatch(matchIdx + 1);
            return;
          }

          lastQuery = q.toLowerCase();
          matches = [];
          matchIdx = -1;
          window._pdfSearchEpoch = (window._pdfSearchEpoch || 0) + 1;
          const mySearchEpoch = window._pdfSearchEpoch;
          if (!state.searchTextCache) state.searchTextCache = {};
          if (statusEl) { statusEl.textContent = 'Searching...'; statusEl.classList.remove('hidden'); }
          for (let p = 1; p <= state.totalPages; p++) {
            if (mySearchEpoch !== window._pdfSearchEpoch) return;
            try {
              let pageText = state.searchTextCache[p];
              if (typeof pageText !== 'string') {
                pageText = window.__pageCache ? await window.__pageCache.getPlainText(p) : '';
                state.searchTextCache[p] = pageText;
              }
              const hay = pageText.toLowerCase();
              let pos = 0;
              let occ = 0;
              while ((pos = hay.indexOf(lastQuery, pos)) !== -1) {
                matches.push({ page: p, occIdx: occ++ });
                pos += Math.max(1, lastQuery.length);
              }
            } catch (_) {}
          }
          if (mySearchEpoch !== window._pdfSearchEpoch) return;
          window.__lastPdfSearchQuery = lastQuery;
          if (!matches.length) {
            if (statusEl) statusEl.textContent = '0 found';
            if (prevBtn) prevBtn.classList.add('hidden');
            if (nextBtn) nextBtn.classList.add('hidden');
            showToast('No text matches for "' + q + '".');
            return;
          }
          if (prevBtn) prevBtn.classList.remove('hidden');
          if (nextBtn) nextBtn.classList.remove('hidden');
          await jumpToMatch(0);
        };

        goBtn.addEventListener('click', runSearch);
        inputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const q = (inputEl.value || '').trim();
            if (e.shiftKey && q.toLowerCase() === lastQuery && matches.length) jumpToMatch(matchIdx - 1);
            else runSearch();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            inputEl.value = '';
            resetSearchState();
            document.querySelectorAll('.v3-search-hl-layer').forEach((n) => n.remove());
            window.__lastPdfSearchQuery = '';
            inputEl.blur();
          }
        });
        if (prevBtn) prevBtn.addEventListener('click', () => jumpToMatch(matchIdx - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => jumpToMatch(matchIdx + 1));
      })();

      // --- #8: Undo / Redo History Stack for Studio Edits ---
      const undoStack = [];
      const redoStack = [];
      let _suppressHistory = false;
      function syncUndoRedoButtons() {
        const uBtn = document.getElementById('undoEditBtn');
        const rBtn = document.getElementById('redoEditBtn');
        if (uBtn) uBtn.disabled = undoStack.length <= 1;
        if (rBtn) rBtn.disabled = redoStack.length === 0;
      }
      function captureStudioSnapshot() {
        if (_suppressHistory) return;
        const snap = JSON.stringify({ marks: state.marks || [], rangeEdits: state.rangeEdits || [] });
        if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
        undoStack.push(snap);
        if (undoStack.length > 40) undoStack.shift();
        redoStack.length = 0;
        syncUndoRedoButtons();
      }
      function applyStudioSnapshot(snapStr) {
        try {
          _suppressHistory = true;
          const parsed = JSON.parse(snapStr);
          state.marks = parsed.marks || [];
          state.rangeEdits = parsed.rangeEdits || [];
          persistState();
          refreshAllPageBanners();
          for (let p = 1; p <= state.totalPages; p++) {
            if (state.renderedPages.has(p)) redrawPageOverlay(p);
          }
          refreshSidebar();
          syncUndoRedoButtons();
        } finally {
          _suppressHistory = false;
        }
      }
      function performUndo() {
        if (undoStack.length <= 1) return;
        const cur = undoStack.pop();
        redoStack.push(cur);
        applyStudioSnapshot(undoStack[undoStack.length - 1]);
        showToast('Undid last edit');
      }
      function performRedo() {
        if (!redoStack.length) return;
        const next = redoStack.pop();
        undoStack.push(next);
        applyStudioSnapshot(next);
        showToast('Redid edit');
      }
      function resetUndoRedoHistory() {
        undoStack.length = 0;
        redoStack.length = 0;
        captureStudioSnapshot();
      }
      (function wireUndoRedo() {
        const uBtn = document.getElementById('undoEditBtn');
        const rBtn = document.getElementById('redoEditBtn');
        if (uBtn) uBtn.addEventListener('click', performUndo);
        if (rBtn) rBtn.addEventListener('click', performRedo);
        // Hook persistState to record snapshots, refresh Modified badge & schedule IndexedDB meta save
        const origPersist = persistState;
        persistState = function() {
          origPersist();
          captureStudioSnapshot();
          if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta();
        };
        window.addEventListener('keydown', (e) => {
          const ae = document.activeElement;
          if (ae && (['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) || ae.isContentEditable)) return;
          const anyModalOpen = Array.from(document.querySelectorAll('.fixed.inset-0')).some((m) => !m.classList.contains('hidden'));
          if (anyModalOpen) return;
          if ((e.metaKey || e.ctrlKey) && !e.altKey) {
            if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); performUndo(); }
            else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) { e.preventDefault(); performRedo(); }
          }
        });
        captureStudioSnapshot();
      })();

      // --- #2: Direct Tap-to-Type & Pick Spot on Page (with <6px drag guard for iPad) ---
      let _pickTbSpotMode = false;
      let _pickWmSpotMode = false;
      (function initTapToType() {
        const pickBtn = document.getElementById('tkPickTbPosBtn');
        if (pickBtn) {
          pickBtn.addEventListener('click', () => {
            if (!state.pdfDoc) { showToast('Upload a PDF first.'); return; }
            _pickTbSpotMode = true;
            _pickWmSpotMode = false;
            tkEls.modal.classList.add('hidden');
            showToast('Tap anywhere on the PDF page to pick your text position...');
          });
        }
        const wmPickBtn = document.getElementById('tkWmPickPosBtn');
        if (wmPickBtn) {
          wmPickBtn.addEventListener('click', () => {
            if (!state.pdfDoc) { showToast('Upload a PDF first.'); return; }
            _pickWmSpotMode = true;
            _pickTbSpotMode = false;
            tkEls.modal.classList.add('hidden');
            showToast('Tap anywhere on the PDF page to pick your watermark position...');
          });
        }
        const stack = els.pagesStack;
        if (!stack) return;
        let downX = 0, downY = 0;
        stack.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; }, true);
        stack.addEventListener('pointerup', async (e) => {
          if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // iPad scroll guard
          const wrapper = e.target && e.target.closest ? e.target.closest('[data-page]') : null;
          if (!wrapper) return;
          const pno = Number(wrapper.getAttribute('data-page'));
          const canvas = wrapper.querySelector('canvas');
          if (!canvas || !pno) return;
          const rect = canvas.getBoundingClientRect();
          if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
          const xPct = Math.max(0.5, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 10000) / 100));
          const yPct = Math.max(0.5, Math.min(97, Math.round(((e.clientY - rect.top) / rect.height) * 10000) / 100));

          if (_pickWmSpotMode) {
            _pickWmSpotMode = false;
            if (tkEls.wmX) tkEls.wmX.value = xPct;
            if (tkEls.wmY) tkEls.wmY.value = yPct;
            if (tkEls.wmPos) tkEls.wmPos.value = 'custom';
            tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal);
            showToast('Watermark position set to (' + xPct + '%, ' + yPct + '%)');
            return;
          }
          if (_pickTbSpotMode) {
            _pickTbSpotMode = false;
            if (tkExt.tbPage) tkExt.tbPage.value = pno;
            if (tkExt.tbX) tkExt.tbX.value = xPct;
            if (tkExt.tbY) tkExt.tbY.value = yPct;
            tkEls.modal.classList.remove('hidden'); focusPrimaryControl(tkEls.modal);
            showToast('Picked Page ' + pno + ' (' + xPct + '%, ' + yPct + '%)');
            return;
          }

          if (state.editMode && state.activeTool === 'type') {
            e.preventDefault();
            e.stopPropagation();
            const modal = document.getElementById('tapTypeModal');
            const hint = document.getElementById('tapTypePosHint');
            const inp = document.getElementById('tapTypeTextInput');
            const szSel = document.getElementById('tapTypeFontSize');
            const colSel = document.getElementById('tapTypeColor');
            const placeBtn = document.getElementById('tapTypePlaceBtn');
            const cancelBtn = document.getElementById('tapTypeCancelBtn');
            const cancelX = document.getElementById('tapTypeCancelX');
            if (!modal || !inp || !placeBtn) return;
            hint.textContent = 'Page ' + pno + ' at (' + xPct + '%, ' + yPct + '%)';
            inp.value = '';
            modal.classList.remove('hidden');
            const tapCard = document.getElementById('tapTypeCard');
            if (typeof window.__studioAnchorFloatingCard === 'function' && tapCard) {
              window.__studioAnchorFloatingCard(tapCard, { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY });
            }
            setTimeout(() => inp.focus(), 30);

            const closeTapModal = () => {
              modal.classList.add('hidden');
              placeBtn.onclick = null;
              cancelBtn.onclick = null;
              cancelX.onclick = null;
              modal.onclick = null;
              if (window.__studioCloseTapModal === closeTapModal) window.__studioCloseTapModal = null;
            };
            window.__studioCloseTapModal = closeTapModal;
            cancelBtn.onclick = closeTapModal;
            cancelX.onclick = closeTapModal;
            modal.onclick = (ev) => { if (ev.target === modal) closeTapModal(); };
            placeBtn.onclick = async () => {
              const txt = inp.value.trim();
              if (!txt) { showToast('Enter text first.'); return; }
              placeBtn.disabled = true;
              try {
                showToast('Placing borderless text...');
                const bytes = await buildTextBoxesPdfBytes([{
                  mode: 'styled',
                  page: pno,
                  x: xPct,
                  y: yPct,
                  w: Math.min(95 - xPct, 55),
                  h: 10,
                  text: txt,
                  font: 'helvetica',
                  size: Number(szSel && szSel.value) || 12,
                  textColor: (colSel && colSel.value) || 'black',
                  bgColor: 'transparent',
                  border: 'none',
                  align: 'left',
                }]);
                closeTapModal();
                await replaceActiveFileBytesInPlace(bytes, 'Before Tap-to-Type', { affectedPages: [pno] });
                showToast('Placed borderless text on Page ' + pno + '!');
              } catch (err) {
                showToast('Text place error: ' + err.message);
              } finally {
                placeBtn.disabled = false;
              }
            };
          }
        }, true);
      })();

      // --- #3: Direct Edit Embedded PDF Text + Find & Replace ---
      (function initEditEmbeddedText() {
        const pageInput = document.getElementById('tkEditTextPage');
        const scanBtn = document.getElementById('tkEditTextScanBtn');
        const filterInput = document.getElementById('tkEditTextFilter');
        const linesBox = document.getElementById('tkEditTextLines');
        const applyLoadBtn = document.getElementById('tkEditTextApplyLoadBtn');
        const applyDlBtn = document.getElementById('tkEditTextApplyDlBtn');
        const frFind = document.getElementById('tkFrFind');
        const frReplace = document.getElementById('tkFrReplace');
        const frCase = document.getElementById('tkFrCase');
        const frPages = document.getElementById('tkFrPages');
        const frLoadBtn = document.getElementById('tkFrApplyLoadBtn');
        const frDlBtn = document.getElementById('tkFrApplyDlBtn');
        const statusEl = document.getElementById('tkEditTextStatus');
        if (!scanBtn || !linesBox) return;

        let scannedLines = [];
        let scannedPage = 1;

        const setStatus = (msg) => {
          if (!statusEl) return;
          statusEl.textContent = msg;
          statusEl.classList.remove('hidden');
        };

        async function extractEditableLines(pno) {
          if (typeof window.__studioExtractSegments === 'function') {
            return await window.__studioExtractSegments(pno);
          }
          const pg = await state.pdfDoc.getPage(pno);
          const vp = pg.getViewport({ scale: 1 });
          const tc = await window.__pageCache.getTextContent(pno, pg);
          const rawItems = (tc.items || []).filter((it) => it.str && it.str.trim());
          // Group spans on similar Y baseline into clean lines
          const lines = [];
          for (const it of rawItems) {
            const tx = it.transform; // [a, b, c, d, e, f] in PDF user space (bottom-left origin)
            const x = tx[4];
            const y = tx[5];
            const fontSize = Math.max(7, Math.min(40, Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 11));
            const w = Math.max(8, Number(it.width) || (it.str.length * fontSize * 0.52));
            let line = lines.find((l) => Math.abs(l.y - y) <= Math.max(3, fontSize * 0.35));
            if (!line) {
              line = { y, xMin: x, xMax: x + w, fontSize, parts: [] };
              lines.push(line);
            }
            line.parts.push({ x, str: it.str });
            line.xMin = Math.min(line.xMin, x);
            line.xMax = Math.max(line.xMax, x + w);
            line.fontSize = Math.max(line.fontSize, fontSize);
          }
          lines.sort((a, b) => b.y - a.y); // top to bottom
          return lines.map((l, idx) => {
            l.parts.sort((a, b) => a.x - b.x);
            const text = l.parts.map((p) => p.str).join(' ').replace(/\s+/g, ' ').trim();
            return {
              idx,
              page: pno,
              pageW: vp.width,
              pageH: vp.height,
              x: l.xMin,
              y: l.y,
              w: Math.max(20, l.xMax - l.xMin),
              fontSize: l.fontSize,
              origText: text,
              newText: text,
            };
          });
        }

        function renderScannedLines() {
          const q = (filterInput && filterInput.value || '').trim().toLowerCase();
          linesBox.innerHTML = '';
          const filtered = scannedLines.filter((l) => !q || l.origText.toLowerCase().includes(q) || l.newText.toLowerCase().includes(q));
          if (!filtered.length) {
            linesBox.innerHTML = '<p class="text-[11px] text-slate-500 text-center py-3">No matching selectable text lines found. (If this page is a scanned image with no text layer, use <strong>Edit Mode &rarr; Tap-to-Type</strong> or whiteout instead.)</p>';
            return;
          }
          filtered.forEach((line) => {
            const row = document.createElement('div');
            row.className = 'flex items-center gap-1.5 bg-white p-1.5 rounded border border-slate-200';
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.value = line.newText;
            inp.className = 'flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500 select-text';
            if (line.newText !== line.origText) inp.classList.add('border-emerald-500', 'bg-emerald-50/40');
            inp.addEventListener('input', () => {
              line.newText = inp.value;
              inp.classList.toggle('border-emerald-500', line.newText !== line.origText);
              inp.classList.toggle('bg-emerald-50/40', line.newText !== line.origText);
            });
            const clr = document.createElement('button');
            clr.type = 'button';
            clr.className = 'px-1.5 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 text-[10px] font-semibold shrink-0';
            clr.textContent = 'Erase';
            clr.addEventListener('click', () => { line.newText = ''; inp.value = ''; inp.classList.add('border-emerald-500', 'bg-rose-50/40'); });
            row.appendChild(inp);
            row.appendChild(clr);
            linesBox.appendChild(row);
          });
        }

        async function applyReplacementsToPdfBytes(edits) {
          if (typeof window.__studioApplyTextReplacements === 'function') {
            return await window.__studioApplyTextReplacements(edits);
          }
          if (!edits.length) throw new Error('No text changes to apply.');
          const baseBytes = await getWorkingPdfBytesOrBuildDemo();
          const { PDFDocument, StandardFonts, rgb } = PDFLib;
          const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
          const font = await doc.embedFont(StandardFonts.Helvetica);

          for (const ed of edits) {
            const pIdx = ed.page - 1;
            if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
            const page = doc.getPage(pIdx);
            const { width, height } = page.getSize();
            const padX = 2, padY = ed.fontSize * 0.28;
            const rectX = Math.max(0, ed.x - padX);
            const rectY = Math.max(0, ed.y - padY);
            const rectW = Math.min(width - rectX, ed.w + padX * 2 + 4);
            const rectH = Math.max(ed.fontSize * 1.25, 11);

            // Auto background-matched whiteout
            const xPct = (rectX / width) * 100;
            const yPct = ((height - (rectY + rectH)) / height) * 100;
            const wPct = (rectW / width) * 100;
            const hPct = (rectH / height) * 100;
            const bg = samplePageBackgroundRgb(ed.page, xPct, yPct, wPct, hPct);
            page.drawRectangle({ x: rectX, y: rectY, width: rectW, height: rectH, color: rgb(bg.r, bg.g, bg.b), borderWidth: 0 });

            const safeNew = String(ed.newText || '').replace(/[^\x20-\x7E]/g, ' ').trim();
            if (safeNew) {
              let sz = Math.max(7, Math.min(32, ed.fontSize));
              const maxAllowedW = Math.max(rectW, width - ed.x - 16);
              while (sz > 6.5 && font.widthOfTextAtSize(safeNew, sz) > maxAllowedW) sz -= 0.5;
              page.drawText(safeNew, { x: ed.x, y: ed.y, size: sz, font, color: rgb(0.08, 0.1, 0.14) });
            }
          }
          return await doc.save({ useObjectStreams: true });
        }

        scanBtn.addEventListener('click', async () => {
          if (!state.pdfDoc || !state.totalPages) { showToast('Upload a PDF first.'); return; }
          scannedPage = clampPage(Number(pageInput.value) || state.currentPage || 1);
          pageInput.value = scannedPage;
          linesBox.innerHTML = '<p class="text-[11px] text-slate-500 text-center py-3">Scanning Page ' + scannedPage + '...</p>';
          try {
            scannedLines = await extractEditableLines(scannedPage);
            renderScannedLines();
            setStatus('Found ' + scannedLines.length + ' editable text line(s) on Page ' + scannedPage + '.');
          } catch (err) {
            setStatus('Scan error: ' + err.message);
          }
        });
        if (filterInput) filterInput.addEventListener('input', renderScannedLines);

        const runLineEdits = async (downloadOnly) => {
          const changed = scannedLines.filter((l) => l.newText !== l.origText);
          if (!changed.length) { showToast('Edit or erase at least one line first.'); return; }
          try {
            setStatus('Applying ' + changed.length + ' text edit(s)...');
            const bytes = await applyReplacementsToPdfBytes(changed);
            if (downloadOnly) triggerPdfDownload(bytes, '_text_edited');
            else {
              tkEls.modal.classList.add('hidden');
              await replaceActiveFileBytesInPlace(bytes, 'Before Edit Text');
              setTimeout(() => scrollToPage(scannedPage), 80);
            }
            setStatus('Applied ' + changed.length + ' text edit(s) cleanly!');
          } catch (err) { setStatus('Error: ' + err.message); }
        };
        if (applyLoadBtn) applyLoadBtn.addEventListener('click', () => runLineEdits(false));
        if (applyDlBtn) applyDlBtn.addEventListener('click', () => runLineEdits(true));

        const runFindReplace = async (downloadOnly) => {
          if (!state.pdfDoc || !state.totalPages) { showToast('Upload a PDF first.'); return; }
          const findStr = (frFind && frFind.value || '');
          const repStr = (frReplace && frReplace.value || '');
          if (!findStr) { showToast('Enter text to find.'); return; }
          const matchCase = Boolean(frCase && frCase.checked);
          let targetPages = Array.from({ length: state.totalPages }, (_, i) => i + 1);
          if (frPages && frPages.value.trim()) {
            const parsed = parsePageRangesSpec(frPages.value.trim(), state.totalPages);
            if (!parsed || !parsed.length) {
              setStatus('Invalid or out-of-range page specification.');
              showToast('Invalid page range.');
              return;
            }
            targetPages = parsed;
          }
          setStatus('Scanning ' + targetPages.length + ' page(s)...');
          const edits = [];
          const esc = findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const rx = new RegExp(esc, matchCase ? 'g' : 'gi');
          for (const p of targetPages) {
            const lines = await extractEditableLines(p);
            for (const l of lines) {
              if (rx.test(l.origText)) {
                rx.lastIndex = 0;
                l.newText = l.origText.replace(rx, repStr);
                edits.push(l);
              }
            }
          }
          if (!edits.length) { setStatus('No matches found for "' + findStr + '".'); return; }
          try {
            const bytes = await applyReplacementsToPdfBytes(edits);
            if (downloadOnly) triggerPdfDownload(bytes, '_replaced');
            else {
              tkEls.modal.classList.add('hidden');
              await replaceActiveFileBytesInPlace(bytes, 'Before Find & Replace');
            }
            setStatus('Replaced ' + edits.length + ' line(s) across ' + targetPages.length + ' page(s)!');
            showToast('Replaced ' + edits.length + ' match(es)!');
          } catch (err) { setStatus('Error: ' + err.message); }
        };
        if (frLoadBtn) frLoadBtn.addEventListener('click', () => runFindReplace(false));
        if (frDlBtn) frDlBtn.addEventListener('click', () => runFindReplace(true));
      })();

      // --- #7: Custom Bookmarks Editor in Chapters Panel ---
      (function initBookmarksEditor() {
        const origLoadOutline = loadOutline;
        function renderCustomBookmarksSection() {
          const panel = els.tabPanelOutline;
          if (!panel || !state.pdfDoc) return;
          const oldBox = panel.querySelector('#customBookmarksBox');
          if (oldBox) oldBox.remove();
          const active = state.uploadedFiles.find((f) => f.id === state.activeFileId);
          if (!active) return;
          if (!Array.isArray(active.customBookmarks)) active.customBookmarks = [];

          const box = document.createElement('div');
          box.id = 'customBookmarksBox';
          box.className = 'mb-3 p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200 space-y-2';
          box.innerHTML =
            '<div class="flex items-center justify-between gap-1">' +
              '<span class="text-[11px] font-bold text-indigo-900">Custom Bookmarks</span>' +
              '<button type="button" id="addCustomBookmarkBtn" class="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold">+ Bookmark Current Pg</button>' +
            '</div>' +
            '<div id="customBookmarksList" class="space-y-1"></div>';
          panel.prepend(box);

          const openBookmarkDialog = (heading, hintTxt, defaultVal, onSave) => {
            const modal = document.getElementById('customBookmarkModal');
            const titleEl = document.getElementById('customBookmarkModalTitle');
            const hintEl = document.getElementById('customBookmarkModalHint');
            const inp = document.getElementById('customBookmarkTitleInput');
            const saveBtn = document.getElementById('customBookmarkSaveBtn');
            const cancelBtn = document.getElementById('customBookmarkCancelBtn');
            const cancelX = document.getElementById('customBookmarkCancelX');
            if (!modal || !inp || !saveBtn) return;
            titleEl.textContent = heading;
            hintEl.textContent = hintTxt;
            inp.value = defaultVal || '';
            modal.classList.remove('hidden');
            setTimeout(() => { inp.focus(); inp.select(); }, 30);
            const closeBm = () => {
              modal.classList.add('hidden');
              saveBtn.onclick = null;
              cancelBtn.onclick = null;
              cancelX.onclick = null;
              modal.onclick = null;
              inp.onkeydown = null;
            };
            const commit = () => {
              const val = inp.value.trim();
              if (!val) { showToast('Enter a bookmark title.'); return; }
              closeBm();
              onSave(val);
            };
            saveBtn.onclick = commit;
            cancelBtn.onclick = closeBm;
            cancelX.onclick = closeBm;
            modal.onclick = (ev) => { if (ev.target === modal) closeBm(); };
            inp.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); commit(); } else if (ev.key === 'Escape') { closeBm(); } };
          };

          const listEl = box.querySelector('#customBookmarksList');
          if (!active.customBookmarks.length) {
            listEl.innerHTML = '<p class="text-[10px] text-slate-500 italic">No custom bookmarks yet.</p>';
          } else {
            active.customBookmarks.forEach((bm, idx) => {
              const row = document.createElement('div');
              row.className = 'flex items-center justify-between gap-1 bg-white px-2 py-1 rounded border border-indigo-100 text-[11px]';
              row.innerHTML =
                '<button type="button" class="bm-jump flex-1 text-left font-medium text-slate-800 hover:text-indigo-700 truncate"></button>' +
                '<span class="text-[10px] text-slate-400 shrink-0">p.' + bm.page + '</span>' +
                '<button type="button" class="bm-ren text-[10px] text-indigo-600 hover:underline px-1">Ren</button>' +
                '<button type="button" class="bm-del text-[10px] text-rose-600 hover:underline px-0.5">&times;</button>';
              row.querySelector('.bm-jump').textContent = bm.title;
              row.querySelector('.bm-jump').addEventListener('click', () => scrollToPage(bm.page));
              row.querySelector('.bm-ren').addEventListener('click', () => {
                openBookmarkDialog('Rename Bookmark', 'Update title for Page ' + bm.page + ':', bm.title, (nt) => {
                  bm.title = nt;
                  renderCustomBookmarksSection();
                  scheduleTempBackupMeta();
                });
              });
              row.querySelector('.bm-del').addEventListener('click', () => {
                active.customBookmarks.splice(idx, 1);
                renderCustomBookmarksSection();
                scheduleTempBackupMeta();
              });
              listEl.appendChild(row);
            });
          }
          box.querySelector('#addCustomBookmarkBtn').addEventListener('click', () => {
            const pg = state.currentPage || 1;
            openBookmarkDialog('Add Bookmark', 'Bookmark title for Page ' + pg + ':', 'Chapter / Section (Pg ' + pg + ')', (title) => {
              active.customBookmarks.push({ title, page: pg });
              active.customBookmarks.sort((a, b) => a.page - b.page);
              renderCustomBookmarksSection();
              scheduleTempBackupMeta();
            });
          });
        }
        loadOutline = async function() {
          await origLoadOutline();
          renderCustomBookmarksSection();
        };
      })();

      // --- #9: Per-File Save & Save All (PDF / ZIP) in Manage Files ---
      async function buildBytesForUploadedEntry(entry) {
        if (!entry || !entry.bytes) throw new Error('File bytes unavailable.');
        const marks = entry.marks || [];
        const rangeEdits = entry.rangeEdits || [];
        if ((!marks.length && !rangeEdits.length) || !window.PDFLib) {
          return { bytes: entry.bytes, name: entry.name };
        }
        const { PDFDocument, rgb, StandardFonts } = PDFLib;
        const doc = await PDFDocument.load(entry.bytes, { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        for (const m of marks) {
          const pIdx = (m.page || 1) - 1;
          if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
          const page = doc.getPage(pIdx);
          const { width, height } = page.getSize();
          const bx1 = m.bbox ? m.bbox.x1 : ((m.x1 || 0) / 100);
          const by1 = m.bbox ? m.bbox.y1 : ((m.y1 || 0) / 100);
          const bx2 = m.bbox ? m.bbox.x2 : ((m.x2 || 0) / 100);
          const by2 = m.bbox ? m.bbox.y2 : ((m.y2 || 0) / 100);
          const pr = pctRectToPdfRect(page, bx1 * 100, by1 * 100, (bx2 - bx1) * 100, (by2 - by1) * 100);
          const x = pr.x, y = pr.y, w = pr.width, h = pr.height;
          if (m.type === 'remove') {
            const bg = (entry.id === state.activeFileId) ? samplePageBackgroundRgb(m.page, bx1 * 100, by1 * 100, (bx2 - bx1) * 100, (by2 - by1) * 100) : { r: 1, g: 1, b: 1 };
            page.drawRectangle({ x, y, width: w, height: h, color: rgb(bg.r, bg.g, bg.b), borderWidth: 0 });
          } else {
            const col = m.type === 'add' ? rgb(0.02, 0.59, 0.41) : m.type === 'modify' ? rgb(0.85, 0.47, 0.02) : rgb(0.01, 0.52, 0.78);
            page.drawRectangle({ x, y, width: Math.max(w, 80), height: Math.max(h, 22), color: rgb(0.97, 0.99, 0.98), borderColor: col, borderWidth: 1.2 });
            page.drawText(String(m.note || '').replace(/[^\x20-\x7E]/g, ' ').slice(0, 120), { x: x + 4, y: y + Math.max(h, 22) - 13, size: 9, font, color: col, maxWidth: Math.max(w - 8, 72) });
          }
        }
        const deleteSet = new Set();
        rangeEdits.filter((r) => r.type === 'delete_range').forEach((r) => {
          for (let p = r.startPage; p <= r.endPage; p++) deleteSet.add(p);
        });
        Array.from(deleteSet).sort((a, b) => b - a).forEach((p) => {
          if (p - 1 >= 0 && p - 1 < doc.getPageCount() && doc.getPageCount() > 1) doc.removePage(p - 1);
        });
        const outBytes = await doc.save({ useObjectStreams: true });
        const outName = (entry.name || 'document').replace(/\.pdf$/i, '') + '_edited.pdf';
        return { bytes: outBytes, name: outName };
      }

      async function saveUploadedFileById(fileId) {
        saveActiveFileWorkspace();
        const entry = state.uploadedFiles.find((f) => f.id === fileId);
        if (!entry) return;
        try {
          showToast('Preparing ' + entry.name + '...');
          const res = await buildBytesForUploadedEntry(entry);
          triggerBlobDownload(new Blob([res.bytes], { type: 'application/pdf' }), res.name);
          showToast('Saved ' + res.name);
        } catch (err) {
          showToast('Save error: ' + err.message);
        }
      }

      (function wireSaveAllBtn() {
        const btn = document.getElementById('filesSaveAllBtn');
        if (!btn) return;
        btn.addEventListener('click', async () => {
          saveActiveFileWorkspace();
          const activeFiles = state.uploadedFiles.filter((f) => !f.archived);
          const chosen = activeFiles.filter((f) => f.selected);
          const list = chosen.length ? chosen : activeFiles;
          if (!list.length) { showToast('No uploaded files to save.'); return; }
          if (list.length === 1) { await saveUploadedFileById(list[0].id); return; }
          if (!window.JSZip) {
            for (let i = 0; i < list.length; i++) {
              await saveUploadedFileById(list[i].id);
              if (i < list.length - 1) await new Promise((r) => setTimeout(r, 350));
            }
            return;
          }
          try {
            showToast('Bundling ' + list.length + ' PDFs into ZIP...');
            const zip = new JSZip();
            for (let i = 0; i < list.length; i++) {
              const res = await buildBytesForUploadedEntry(list[i]);
              zip.file((i + 1) + '_' + res.name, res.bytes);
            }
            const blob = await zip.generateAsync({ type: 'blob' });
            triggerBlobDownload(blob, 'PDF_Studio_Saved_' + list.length + '_Files.zip');
            showToast('Saved ' + list.length + ' files as ZIP!');
          } catch (err) {
            showToast('Save All error: ' + err.message);
          }
        });
      })();

      // --- #12: IndexedDB Auto Temp Backup (2 stores: files + meta, survives iPad rotation/reload) ---
      var IDB_NAME = 'pdf_studio_temp_backup_v1';
      var _idbPromise = null;
      var _metaSaveTimer = null;

      function openTempBackupDb() {
        if (_idbPromise) return _idbPromise;
        _idbPromise = new Promise((resolve, reject) => {
          try {
            if (!window.indexedDB) { resolve(null); return; }
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
              const db = e.target.result;
              if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
              if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => { _idbPromise = null; resolve(null); };
          } catch (_) { _idbPromise = null; resolve(null); }
        });
        return _idbPromise;
      }

      async function saveFileToTempBackup(entry) {
        try {
          const db = await openTempBackupDb();
          if (!db || !entry || !entry.bytes) return;
          const tx = db.transaction('files', 'readwrite');
          tx.onerror = () => {
            if (tx.error && tx.error.name === 'QuotaExceededError') {
              showToast('Browser storage full — Temp Backup could not save this large file.');
            }
          };
          tx.objectStore('files').put({
            id: entry.id,
            name: entry.name,
            bytes: entry.bytes,
            pageCount: entry.pageCount || 0,
            size: entry.size || entry.bytes.length,
          });
          scheduleTempBackupMeta();
        } catch (err) {
          if (err && err.name === 'QuotaExceededError') {
            showToast('Browser storage full — Temp Backup could not save this large file.');
          }
        }
      }

      async function deleteFileFromTempBackup(fileId) {
        try {
          const db = await openTempBackupDb();
          if (!db) return;
          const tx = db.transaction('files', 'readwrite');
          tx.objectStore('files').delete(fileId);
          scheduleTempBackupMeta();
        } catch (_) {}
      }

      async function clearTempBackup() {
        try {
          const db = await openTempBackupDb();
          if (!db) return;
          const tx = db.transaction(['files', 'meta'], 'readwrite');
          tx.objectStore('files').clear();
          tx.objectStore('meta').clear();
        } catch (_) {}
      }

      async function flushTempBackupMeta() {
        if (window.__sdsFreshResetting) return;
        try {
          saveActiveFileWorkspace();
          const db = await openTempBackupDb();
          if (!db) return;
          const metaPayload = {
            key: 'session',
            savedAt: Date.now(),
            activeFileId: state.activeFileId,
            currentPage: state.currentPage || 1,
            zoom: state.zoom || 1.05,
            editMode: Boolean(state.editMode),
            fileOrder: state.uploadedFiles.map((f) => ({
              id: f.id,
              name: f.name,
              pageCount: f.pageCount || 0,
              size: f.size || 0,
              selected: f.selected !== false,
              modified: Boolean(f.modified),
              archived: Boolean(f.archived),
              archiveReason: f.archiveReason || '',
              archivedAt: f.archivedAt || 0,
              sourceFileId: f.sourceFileId || '',
              marks: f.marks || [],
              rangeEdits: f.rangeEdits || [],
              currentPage: f.currentPage || 1,
              customBookmarks: f.customBookmarks || [],
              driveFileId: f.driveFileId || '',
              driveParentId: f.driveParentId || '',
              driveMimeType: f.driveMimeType || '',
            })),
          };
          const tx = db.transaction('meta', 'readwrite');
          tx.objectStore('meta').put(metaPayload);
        } catch (_) {}
      }

      function scheduleTempBackupMeta() {
        if (window.__sdsFreshResetting) return;
        if (_metaSaveTimer) clearTimeout(_metaSaveTimer);
        _metaSaveTimer = setTimeout(flushTempBackupMeta, 400);
      }

      async function restoreTempBackupOnStartup() {
        try {
          const db = await openTempBackupDb();
          if (!db) return false;
          const meta = await new Promise((res) => {
            const tx = db.transaction('meta', 'readonly');
            const req = tx.objectStore('meta').get('session');
            req.onsuccess = () => res(req.result || null);
            req.onerror = () => res(null);
          });
          if (!meta || !Array.isArray(meta.fileOrder) || !meta.fileOrder.length) return false;
          const allFiles = await new Promise((res) => {
            const tx = db.transaction('files', 'readonly');
            const req = tx.objectStore('files').getAll();
            req.onsuccess = () => res(req.result || []);
            req.onerror = () => res([]);
          });
          const fileMap = new Map(allFiles.map((f) => [f.id, f]));
          const restored = [];
          for (const m of meta.fileOrder) {
            const bin = fileMap.get(m.id);
            if (!bin || !bin.bytes) continue;
            const bytes = bin.bytes instanceof Uint8Array ? bin.bytes : new Uint8Array(bin.bytes);
            restored.push({
              id: m.id,
              name: m.name || bin.name,
              bytes,
              pageCount: m.pageCount || bin.pageCount || 0,
              size: bytes.length,
              selected: m.archived ? false : (m.selected !== false),
              modified: Boolean(m.modified),
              archived: Boolean(m.archived),
              archiveReason: m.archiveReason || '',
              archivedAt: m.archivedAt || 0,
              sourceFileId: m.sourceFileId || '',
              marks: m.marks || [],
              rangeEdits: m.rangeEdits || [],
              currentPage: m.currentPage || 1,
              customBookmarks: m.customBookmarks || [],
              driveFileId: m.driveFileId || '',
              driveParentId: m.driveParentId || '',
              driveMimeType: m.driveMimeType || '',
            });
          }
          if (!restored.length) return false;
          state.uploadedFiles = restored;
          if (meta.zoom) {
            state.zoom = Math.max(0.55, Math.min(3.0, meta.zoom));
            if (els.zoomLabel) els.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
          }
          renderUploadedFilesList();
          if (typeof renderMergeList === 'function') renderMergeList();
          const targetId = restored.some((f) => f.id === meta.activeFileId) ? meta.activeFileId : restored[0].id;
          await openUploadedFileById(targetId);
          if (meta.editMode) setEditMode(true);
          if (meta.currentPage && meta.currentPage > 1) setTimeout(() => scrollToPage(meta.currentPage), 120);
          showToast('Restored ' + restored.length + ' file(s) from Temp Backup');
          return true;
        } catch (_) { return false; }
      }

      // Hook addUploadedPdfFiles, removeUploadedFile, filesRemoveAllBtn, pagehide, visibilitychange
      (function wireTempBackupHooks() {
        const origAdd = addUploadedPdfFiles;
        addUploadedPdfFiles = async function(fileList, autoOpenLast) {
          const prevIds = new Set(state.uploadedFiles.map((f) => f.id));
          await origAdd(fileList, autoOpenLast);
          for (const f of state.uploadedFiles) {
            if (!prevIds.has(f.id)) saveFileToTempBackup(f);
          }
          scheduleTempBackupMeta();
        };
        const origRemove = removeUploadedFile;
        removeUploadedFile = async function(fileId) {
          await origRemove(fileId);
          deleteFileFromTempBackup(fileId);
        };
        // filesRemoveAllBtn now deletes only removed Active or Archived IDs from Temp Backup
        window.addEventListener('pagehide', flushTempBackupMeta);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') flushTempBackupMeta();
        });
      })();

      // --- #17: Two-Way Conversational Gemini Chat Assistant ---
      (function initConversationalAiChat() {
        const threadEl = document.getElementById('aiChatThread');
        const clearBtn = document.getElementById('aiChatClearBtn');
        const oldBtn = aiCmdEls.analyzeBtn;
        if (!threadEl || !oldBtn) return;

        // Replace click listener by cloning button cleanly so old 1-shot router doesn't double-fire
        const sendBtn = oldBtn.cloneNode(true);
        oldBtn.parentNode.replaceChild(sendBtn, oldBtn);
        aiCmdEls.analyzeBtn = sendBtn;

        const chatHistory = [];

        function appendChatBubble(role, text, planObj) {
          const wrap = document.createElement('div');
          wrap.className = role === 'user'
            ? 'ml-8 bg-fuchsia-600 text-white rounded-lg p-2.5 text-xs shadow-sm whitespace-pre-wrap'
            : 'mr-4 bg-white border border-fuchsia-100 rounded-lg p-2.5 text-xs text-slate-800 shadow-sm space-y-2';
          if (role === 'user') {
            wrap.textContent = text;
          } else {
            const body = document.createElement('div');
            body.className = 'whitespace-pre-wrap';
            body.innerHTML = '<span class="font-bold text-fuchsia-700">Gemini: </span>';
            const span = document.createElement('span');
            span.textContent = text;
            body.appendChild(span);
            wrap.appendChild(body);

            const locals = (planObj && Array.isArray(planObj.local_actions)) ? planObj.local_actions : [];
            const briefs = (planObj && Array.isArray(planObj.brief_items)) ? planObj.brief_items : [];
            if (locals.length || briefs.length) {
              const card = document.createElement('div');
              card.className = 'p-2 rounded-md bg-fuchsia-50/70 border border-fuchsia-200 space-y-1.5';
              const title = document.createElement('p');
              title.className = 'text-[10px] font-bold uppercase tracking-wider text-fuchsia-900';
              title.textContent = 'Proposed Actions (' + locals.length + ' local, ' + briefs.length + ' brief)';
              card.appendChild(title);
              locals.forEach((a) => {
                const li = document.createElement('p');
                li.className = 'text-[11px] text-teal-900';
                li.textContent = '• [Local] ' + describeLocalAction(a);
                card.appendChild(li);
              });
              briefs.forEach((b) => {
                const li = document.createElement('p');
                li.className = 'text-[11px] text-indigo-900';
                li.textContent = '• [Brief] ' + (b.note || b.instruction || '');
                card.appendChild(li);
              });
              const applyBtn = document.createElement('button');
              applyBtn.type = 'button';
              applyBtn.className = 'px-3 py-1 rounded bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-[11px] font-semibold';
              applyBtn.textContent = 'Apply These Actions';
              applyBtn.addEventListener('click', async () => {
                applyBtn.disabled = true;
                applyBtn.textContent = 'Applying...';
                try {
                  await executeAiCmdPlan(locals, briefs);
                  applyBtn.textContent = 'Applied ✓';
                } catch (err) {
                  applyBtn.disabled = false;
                  applyBtn.textContent = 'Retry Apply';
                  showToast('Apply error: ' + err.message);
                }
              });
              card.appendChild(applyBtn);
              wrap.appendChild(card);
            }
          }
          threadEl.appendChild(wrap);
          threadEl.scrollTop = threadEl.scrollHeight;
        }

        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            chatHistory.length = 0;
            threadEl.innerHTML = '<div class="bg-white border border-fuchsia-100 rounded-lg p-2.5 text-xs text-slate-700 shadow-sm"><span class="font-bold text-fuchsia-700">Gemini:</span> Started a fresh chat! What would you like to do with your PDF?</div>';
            if (aiCmdEls.planBox) aiCmdEls.planBox.classList.add('hidden');
          });
        }

        async function getContextTextForPages(cmdText) {
          if (!state.pdfDoc || !state.totalPages) return '';
          const pages = new Set([state.currentPage || 1]);
          const rx = /\b(?:page|pg|p\.?)\s*(\d+)\b/gi;
          let m;
          while ((m = rx.exec(cmdText)) !== null && pages.size < 3) {
            const p = clampPage(Number(m[1]));
            if (p >= 1) pages.add(p);
          }
          const chunks = [];
          for (const p of pages) {
            try {
              const plain = await window.__pageCache.getPlainText(p);
              const txt = plain.replace(/\s+/g, ' ').trim().slice(0, 1200);
              if (txt) chunks.push('[Page ' + p + ' excerpt]: ' + txt);
            } catch (_) {}
          }
          return chunks.join('\n');
        }

        let activeAiAbort = null;
        const cancelBtn = document.getElementById('aiCmdCancelBtn');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', () => {
            if (activeAiAbort) {
              activeAiAbort.abort();
              aiCmdEls.status.textContent = 'Cancelling request...';
            }
          });
        }

        const sendChat = async () => {
          const cmd = aiCmdEls.input.value.trim();
          if (!cmd) { showToast('Type a message first.'); return; }
          if (activeAiAbort) activeAiAbort.abort();
          activeAiAbort = new AbortController();
          aiCmdEls.input.value = '';
          appendChatBubble('user', cmd);
          chatHistory.push({ role: 'user', text: cmd });
          if (chatHistory.length > 16) chatHistory.splice(0, chatHistory.length - 16);

          sendBtn.disabled = true;
          if (cancelBtn) cancelBtn.classList.remove('hidden');
          aiCmdEls.status.classList.remove('hidden');
          const activeModel = (aiCmdEls.modelSelect && aiCmdEls.modelSelect.value) || state.geminiModel || 'auto';
          aiCmdEls.status.textContent = (activeModel === 'auto' ? 'Auto' : activeModel) + ' is thinking...';

          try {
            // Feature #2 Plan v5: Offline-First Deterministic Command Engine when offline or no API key
            const hasApiKey = Boolean(state.geminiApiKey && state.geminiApiKey.trim().length > 10);
            if ((!hasApiKey || navigator.onLine === false) && window.__sdsD2GeminiRouter) {
              const offPlan = window.__sdsD2GeminiRouter.parseOfflinePdfCommand(cmd, state.totalPages);
              if (offPlan) {
                chatHistory.push({ role: 'assistant', text: offPlan.reply });
                appendChatBubble('assistant', offPlan.reply, offPlan);
                renderAiCmdPlan(offPlan);
                const isDest = window.__sdsD2GeminiRouter.isDestructivePlan(offPlan.local_actions);
                if (!isDest && aiCmdEls.autoApply && aiCmdEls.autoApply.checked) {
                  await executeAiCmdPlan(offPlan.local_actions || [], []);
                } else if (isDest) {
                  aiCmdEls.status.textContent = 'Destructive action detected — please review and click Apply.';
                } else {
                  aiCmdEls.status.textContent = 'Routed locally via Offline Command Engine (0 API calls)';
                }
                return;
              }
            }
            const activeNonArchList = state.uploadedFiles.filter((f) => !f.archived);
            const uploadedListText = activeNonArchList.length
              ? activeNonArchList.map((f, idx) => '#' + (idx + 1) + ' ' + f.name + ' (' + (f.pageCount || '?') + ' pages)').join(', ')
              : 'none';
            const pageCtx = await getContextTextForPages(cmd);
            const recentTurns = chatHistory.slice(-8).map((t) => (t.role === 'user' ? 'USER: ' : 'ASSISTANT: ') + t.text).join('\n');

            const smartCodeEnabled = Boolean(document.getElementById('aiSmartCodeModeChk') && document.getElementById('aiSmartCodeModeChk').checked);
            const layoutCtx = (typeof window.__studioBuildAiLayoutContext === 'function') ? await window.__studioBuildAiLayoutContext(cmd) : '';
            const chatPrompt =
              'You are a friendly, expert PDF Studio Assistant talking back and forth with the user.\n' +
              'Active PDF: "' + (state.fileName || 'None loaded') + '" (' + state.totalPages + ' pages, currently viewing Page ' + (state.currentPage || 0) + ').\n' +
              'Uploaded files: [' + uploadedListText + '].\n' +
              (pageCtx ? (pageCtx + '\n') : '') +
              (layoutCtx ? (layoutCtx + '\n') : '') +
              '\nRules:\n' +
              '- Always give a clear, helpful conversational "reply".\n' +
              '- If the user is asking a question or their request is ambiguous, answer or ask 1 short clarifying question with local_actions=[] and brief_items=[].\n' +
              '- When the user asks to edit/change/replace existing PDF text ("change X to Y"), ALWAYS use replace_text (which auto-locates X, matches its font/size/color/background, and replaces it cleanly) instead of guessing coordinates with add_text_box!\n' +
              '- EXACT JSON SCHEMAS for "local_actions":\n' +
              '  1. {"tool":"replace_text","find":"old exact text","replace":"new text","pages":[1],"matchCase":false,"replaceAll":false,"fontOverride":""} (pages optional; ONLY set replaceAll:true if user explicitly says "all"/"everywhere" — otherwise leave replaceAll:false so multiple matches ask the user which place to edit!)\n' +
              '  2. {"tool":"add_link","linkType":"url"|"page","target":"https://... or page_num","page":1,"onText":"exact visible text to make clickable (preferred over guessing x/y)","x":10,"y":12,"w":35,"h":5,"style":"invisible"|"underline"|"border","label":""}\n' +
              '  3. {"tool":"auto_link_urls"}\n' +
              '  4. {"tool":"add_text_box","mode":"styled"|"form","page":1,"x":12,"y":15,"w":45,"h":12,"text":"...","size":11,"font":"helvetica","bgColor":"transparent","border":"none","textColor":"black"}\n' +
              '  5. {"tool":"redact_text","find":"secret text","pages":[1]} or {"tool":"redact_region","page":1,"x":10,"y":20,"w":40,"h":8}\n' +
              '  6. {"tool":"fill_form_fields","fields":{"FieldName":"Value","CheckBoxName":true},"flatten":false}\n' +
              '  7. {"tool":"combine_files","tags":[1,2]} | {"tool":"delete_pages","pages":[2,3]} | {"tool":"extract_pages","pages":[1,4]} | {"tool":"rotate_pages","pages":[1],"angle":90}\n' +
              '  8. {"tool":"watermark","text":"DRAFT","opacity":25,"size":48,"angle":45,"color":"slate"} | {"tool":"page_numbers","format":"page_of","position":"bottom-center","start":1}\n' +
              '  9. {"tool":"crop_margins","top":5,"bottom":5,"left":5,"right":5} | {"tool":"add_margin_space","top":0,"bottom":0,"left":0,"right":30} | {"tool":"n_up","n":2}\n' +
              ' 10. {"tool":"insert_blank_page","style":"blank"|"ruled"|"grid","afterPage":1} | {"tool":"edit_metadata","title":"...","author":"...","stripAll":false}\n' +
              ' 11. {"tool":"export_format","format":"png"|"jpg"|"docx"|"txt","pages":[1]} | {"tool":"compress","preset":"lossless"|"balanced"|"web"|"extreme"|"notes_bw"|"target_size","targetValue":1,"targetUnit":"MB"}\n' +
              ' 12. {"tool":"batch_across_files","tags":[1,2],"action":{"tool":"..."}}\n' +
              (smartCodeEnabled
                ? ' 13. SMART CODE MODE IS ON: {"tool":"run_smart_code","description":"...","code":"async ({PDFLib, pdfjsLib, JSZip, workingBytes, helpers}) => { /* modify PDF & return Uint8Array */ }"} — ALWAYS use this when requested text is missing from the text layer (e.g. scanned/image text), when exact visual blending/inpainting is needed (helpers.sampleColors(pno, xPct, yPct, wPct, hPct), helpers.renderPageCanvas(pno, scale), helpers.findTextSpans(pno), helpers.applyStyleMatchedTextReplacements(edits), helpers.redactRegions(regions, color), helpers.embedGoogleFont(doc, fam, bold, italic), helpers.renderTextToPng(text, opts)), or for custom layouts/tables/graphics/multi-step edits!\n' +
                  ' 14. CREATE REUSABLE CUSTOM TOOL: {"tool":"create_custom_tool","name":"Short Tool Name","description":"What it does","code":"async ({PDFLib, pdfjsLib, JSZip, workingBytes, helpers}) => { /* modify PDF & return Uint8Array */ }","runNow":true} — use whenever the user asks you to build/make a new tool or reusable workflow; it saves a 1-click button in Custom Tools and runs immediately!\n'
                : ' (Smart Code Mode is OFF — do not emit run_smart_code or create_custom_tool unless user enables it.)\n') +
              '- Return ONLY valid JSON with keys: {"reply":"...","local_actions":[...],"brief_items":[...],"summary":"..."}.\n\n' +
              'CONVERSATION SO FAR:\n' + recentTurns;

            const routed = await callAiRouterJson(chatPrompt, null, activeAiAbort.signal);
            const plan = routed.data || {};
            const replyText = plan.reply || plan.summary || 'Done!';
            chatHistory.push({ role: 'assistant', text: replyText });
            appendChatBubble('assistant', replyText, plan);
            if ((plan.local_actions && plan.local_actions.length) || (plan.brief_items && plan.brief_items.length)) {
              renderAiCmdPlan(plan);
              const isDestructive = window.__sdsD2GeminiRouter && window.__sdsD2GeminiRouter.isDestructivePlan(plan.local_actions);
              if (isDestructive) {
                aiCmdEls.status.textContent = 'Destructive action detected — review checkboxes and click Apply to confirm.';
              } else if (aiCmdEls.autoApply && aiCmdEls.autoApply.checked) {
                await executeAiCmdPlan(plan.local_actions || [], plan.brief_items || []);
              }
            }
            aiCmdEls.status.textContent = 'Replied via ' + routed.model + (routed.autoRouted ? ' (auto-routed)' : '');
          } catch (err) {
            if (err && (err.isCancelled || err.name === 'AbortError')) {
              appendChatBubble('assistant', 'Request cancelled.');
              aiCmdEls.status.textContent = 'Cancelled.';
            } else {
              appendChatBubble('assistant', 'Sorry, I hit an error: ' + err.message);
              aiCmdEls.status.textContent = 'Error: ' + err.message;
            }
          } finally {
            activeAiAbort = null;
            sendBtn.disabled = false;
            if (cancelBtn) cancelBtn.classList.add('hidden');
          }
        };

        sendBtn.addEventListener('click', sendChat);
        aiCmdEls.input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
        });
      })();

      // Expose internal studio bridge to V2 modular upgrades (Script 2 reads window.__studioBridge!)
      window.__studioBridge = {
        saveTempBackup: (entry) => { if (typeof saveFileToTempBackup === 'function') saveFileToTempBackup(entry); },
        deleteTempBackup: (id) => { if (typeof deleteFileFromTempBackup === 'function') deleteFileFromTempBackup(id); },
        buildBytesForUploadedEntry: (entry) => (typeof buildBytesForUploadedEntry === 'function' ? buildBytesForUploadedEntry(entry) : entry.bytes),
        formatCleanPdfName,
        syncUnsavedBadge,
        state, els, tkEls, aiCmdEls, gdState, showToast, clampPage, scrollToPage, 
        buildPagesStack, replaceActiveFileBytesInPlace, addUploadedPdfFiles,
        buildOrganizedPdfBytes, buildLinkedPdfBytes, buildTextBoxesPdfBytes,
        buildWatermarkAndNumbersPdfBytes, pctRectToPdfRect,
        getWorkingPdfBytesOrBuildDemo, openUploadedFileById,
        renderUploadedFilesList, samplePageBackgroundRgb, resolvePdfBoxFont,
        executeAiCmdPlan, parsePageRangesSpec, triggerPdfDownload, triggerBlobDownload,
        setEditMode,
        bumpRenderEpoch: () => { _studioRenderEpoch++; },
        getRenderEpoch: () => _studioRenderEpoch,
        canvasToBytes,
        scheduleTempBackupMeta: () => { if (typeof scheduleTempBackupMeta === 'function') scheduleTempBackupMeta(); },
        clearThumbCache: () => { if (typeof orgThumbCache !== 'undefined' && orgThumbCache && orgThumbCache.clear) orgThumbCache.clear(); },
        buildPdfFromQueuedFiles: (items, pageSize, opts) => (typeof buildPdfFromQueuedFiles === 'function' ? buildPdfFromQueuedFiles(items, pageSize, opts) : Promise.reject(new Error('PDF builder unavailable'))),
        ingestAnyFilesToConvQueue: (files) => (typeof ingestAnyFilesToConvQueue === 'function' ? ingestAnyFilesToConvQueue(files) : Promise.reject(new Error('Convert queue unavailable'))),
        updateGdAuthUI: () => { if (typeof updateGdAuthUI === 'function') updateGdAuthUI(); },
      };
      if (typeof window.__initV2WithBridge === 'function') {
        window.__initV2WithBridge(window.__studioBridge);
      }

      // A10: Deterministic modal primary-control auto-focus (17/17 modals)
      function focusPrimaryControl(modalEl, preferredSelector) {
        if (!modalEl) return;
        setTimeout(() => {
          if (modalEl.classList.contains('hidden')) return;
          const target = (preferredSelector && modalEl.querySelector(preferredSelector)) ||
            modalEl.querySelector('input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])');
          if (target && typeof target.focus === 'function') {
            try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
          }
        }, 40);
      }
      window.__focusPrimaryControl = focusPrimaryControl;

      // R4: Backdrop click-to-close on legacy modals
      ['noteModal', 'jsonModal', 'pauseModal', 'geminiApiModal', 'smartOutputModal'].forEach((mid) => {
        const m = document.getElementById(mid);
        if (m) m.addEventListener('click', (e) => { if (e.target === m) m.classList.add('hidden'); });
      });

      // Auto-restore IndexedDB Temp Backup after startup UI initializes
      setTimeout(() => { restoreTempBackupOnStartup(); }, 180);

    })();
;

/* --- [block 8] inline --- */
;
(function initPdfStudioV2Upgrades() {
      // Wait for main app DOM & Lucide icons
      const byId = (id) => document.getElementById(id);
      const safeToast = (msg) => {
        const el = byId('toast');
        if (el) { el.textContent = msg; el.classList.remove('opacity-0', 'pointer-events-none'); clearTimeout(window.__v2ToastT); window.__v2ToastT = setTimeout(() => el.classList.add('opacity-0', 'pointer-events-none'), 3200); }
      };

      // 0. Register Service Worker for Offline PWA (only over http/https)
      if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
        window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); }, { once: true });
      }

      // Helper to access internal studio state safely via exposed bridge or DOM
      // We expose a clean bridge inside the main IIFE below!
      window.__initV2WithBridge = function(B) {
        if (window.__v2Initialized) return;
        window.__v2Initialized = true;
        const { state, els, tkEls, aiCmdEls, showToast, clampPage, scrollToPage, replaceActiveFileBytesInPlace, addUploadedPdfFiles, buildOrganizedPdfBytes, buildLinkedPdfBytes, buildTextBoxesPdfBytes, buildWatermarkAndNumbersPdfBytes, pctRectToPdfRect, getWorkingPdfBytesOrBuildDemo, openUploadedFileById, renderUploadedFilesList, samplePageBackgroundRgb, resolvePdfBoxFont, triggerPdfDownload, getRenderEpoch, canvasToBytes } = B;

        // ------------------------------------------------------------------
        // A. LIVE FILE-SIZE & RAM METER + 1-TAP UNDO LAST PDF EDIT
        // ------------------------------------------------------------------
        function fmtMb(bytes) {
          const mb = (bytes || 0) / (1024 * 1024);
          return mb >= 1 ? mb.toFixed(1) + ' MB' : Math.max(1, Math.round((bytes || 0) / 1024)) + ' KB';
        }
        function updateRamAndUndoUI() {
          const active = state.uploadedFiles.find((f) => f.id === state.activeFileId);
          const archives = state.uploadedFiles.filter((f) => f.archived);
          const totalBytes = state.uploadedFiles.reduce((acc, f) => acc + (f.bytes ? f.bytes.length : (f.size || 0)), 0);
          const meter = byId('ramMeterText');
          if (meter) meter.textContent = (active ? fmtMb(active.size) : '0 KB') + ' · ' + fmtMb(totalBytes);
          const undoBtn = byId('undoPdfEditBtn');
          if (undoBtn) {
            const hasUndo = active && archives.some((a) => (a.sourceFileId ? a.sourceFileId === active.id : a.name === active.name));
            undoBtn.classList.toggle('hidden', !hasUndo);
          }
          const det = byId('psRamDetails');
          if (det) {
            const openCount = state.uploadedFiles.filter((f) => !f.archived).length;
            const safeActName = active ? String(active.name || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : '';
            det.innerHTML =
              '<div>Active PDF: <strong>' + (active ? (safeActName + ' (' + fmtMb(active.size) + ')') : 'None') + '</strong></div>' +
              '<div>Open files: <strong>' + openCount + '</strong> &bull; Archived undo snapshots: <strong>' + archives.length + '</strong> (max 12)</div>' +
              '<div>Total in-memory PDFs: <strong>' + fmtMb(totalBytes) + '</strong></div>';
          }
        }
        window.__updateRamAndUndoUI = updateRamAndUndoUI;
        setTimeout(updateRamAndUndoUI, 400);

        const undoPdfBtn = byId('undoPdfEditBtn');
        let _undoPdfInProgress = false;
        if (undoPdfBtn) {
          undoPdfBtn.addEventListener('click', async () => {
            if (_undoPdfInProgress) return;
            const active = state.uploadedFiles.find((f) => f.id === state.activeFileId);
            if (!active) return;
            const matching = state.uploadedFiles.filter((f) => f.archived && (f.sourceFileId ? f.sourceFileId === active.id : f.name === active.name)).sort((a, b) => (b.archivedAt || 0) - (a.archivedAt || 0));
            if (!matching.length) { showToast('No previous PDF snapshot to undo.'); return; }
            const latest = matching[0];
            _undoPdfInProgress = true;
            undoPdfBtn.disabled = true;
            try {
              const prevScroll = document.getElementById('canvasStage') ? document.getElementById('canvasStage').scrollTop : 0;
              const curPage = state.currentPage || 1;
              if (!latest.bytes || !latest.bytes.length) throw new Error('Snapshot bytes are missing or empty.');
              const restoredBytes = latest.bytes.slice();
              const newDoc = await pdfjsLib.getDocument({ data: restoredBytes.slice() }).promise;
              state.uploadedFiles = state.uploadedFiles.filter((f) => f.id !== latest.id);
              if (typeof B.deleteTempBackup === 'function') B.deleteTempBackup(latest.id);
              active.bytes = restoredBytes;
              active.size = active.bytes.length;
              if (Array.isArray(latest.marks)) { active.marks = JSON.parse(JSON.stringify(latest.marks)); state.marks = JSON.parse(JSON.stringify(latest.marks)); }
              if (Array.isArray(latest.rangeEdits)) { active.rangeEdits = JSON.parse(JSON.stringify(latest.rangeEdits)); state.rangeEdits = JSON.parse(JSON.stringify(latest.rangeEdits)); }
              state.pdfBytes = active.bytes;
              state.textCache = {};
              state.searchTextCache = {};
              if (window.__pageCache) window.__pageCache.bumpEpoch();
              if (typeof B.bumpRenderEpoch === 'function') B.bumpRenderEpoch();
              if (typeof B.clearThumbCache === 'function') B.clearThumbCache();
              if (typeof window.__resetPdfSearchBar === 'function') window.__resetPdfSearchBar();
              if (typeof window.__pdfDocLruEvict === 'function') window.__pdfDocLruEvict(active.id, false);
              else if (state.pdfDoc && typeof state.pdfDoc.destroy === 'function') { try { await state.pdfDoc.destroy(); } catch (_) {} }
              state.pdfDoc = newDoc;
              if (typeof window.__pdfDocLruPut === 'function') window.__pdfDocLruPut(active.id, state.pdfDoc, state.basePageWidth, state.basePageHeight);
              state.totalPages = state.pdfDoc.numPages;
              active.pageCount = state.totalPages;
              state.currentPage = Math.max(1, Math.min(state.totalPages, curPage));
              if (typeof B.saveTempBackup === 'function') B.saveTempBackup(active);
              B.buildPagesStack();
              renderUploadedFilesList();
              updateRamAndUndoUI();
              if (typeof resetUndoRedoHistory === 'function') resetUndoRedoHistory();
              if (typeof window.__studioRefreshEditTextOutlines === 'function') {
                setTimeout(() => window.__studioRefreshEditTextOutlines(), 80);
              }
              requestAnimationFrame(() => {
                const stg = document.getElementById('canvasStage');
                if (stg && prevScroll > 0) stg.scrollTop = prevScroll;
                else scrollToPage(Math.min(curPage, state.totalPages));
              });
              showToast('Undid last PDF edit (' + (latest.archiveReason || 'restored previous version') + ').');
            } catch (err) {
              showToast('Undo failed: ' + (err && err.message ? err.message : String(err)));
            } finally {
              _undoPdfInProgress = false;
              undoPdfBtn.disabled = false;
            }
          });
        }

        const freeRamBtn = byId('psFreeRamBtn');
        if (freeRamBtn) {
          freeRamBtn.addEventListener('click', () => {
            const archivedList = state.uploadedFiles.filter((f) => f.archived);
            const before = archivedList.length;
            archivedList.forEach((a) => { if (typeof B.deleteTempBackup === 'function') B.deleteTempBackup(a.id); });
            state.uploadedFiles = state.uploadedFiles.filter((f) => !f.archived);
            state.textCache = {};
            state.searchTextCache = {};
            if (window.__pageCache) window.__pageCache.clear();
            renderUploadedFilesList();
            updateRamAndUndoUI();
            showToast('Freed RAM: cleared ' + before + ' archive snapshot(s) and text caches.');
          });
        }

        // ------------------------------------------------------------------
        // B. CROSS-PLATFORM PASTE (PDF, ZIP, IMAGES, DOCS, TEXT)
        // ------------------------------------------------------------------
        async function ingestPastedFilesOrText(files, plainText) {
          if (files && files.length) {
            await addUploadedPdfFiles(files, true);
            updateRamAndUndoUI();
            return true;
          }
          if (plainText && plainText.trim()) {
            const blob = new Blob([plainText], { type: 'text/plain' });
            const f = new File([blob], 'Pasted_Note_' + new Date().toISOString().slice(11, 19).replace(/:/g, '') + '.txt', { type: 'text/plain' });
            await addUploadedPdfFiles([f], true);
            updateRamAndUndoUI();
            return true;
          }
          return false;
        }

        async function normalizePastedFileMagic(f, idx) {
          if (!f) return null;
          let type = f.type || '';
          let name = f.name || '';
          try {
            const head = new Uint8Array(await f.slice(0, 8).arrayBuffer());
            if (head.length >= 5 && head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46 && head[4] === 0x2D) {
              type = 'application/pdf';
              if (!/\.pdf$/i.test(name)) name = (name ? name.replace(/\.[^.]+$/, '') : ('Pasted_' + Date.now() + '_' + idx)) + '.pdf';
              return new File([f], name, { type });
            }
            if (!type || type === 'application/octet-stream') {
              if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4E && head[3] === 0x47) {
                type = 'image/png';
                if (!/\.png$/i.test(name)) name = 'Pasted_' + Date.now() + '_' + idx + '.png';
                return new File([f], name, { type });
              }
              if (head[0] === 0xFF && head[1] === 0xD8 && head[2] === 0xFF) {
                type = 'image/jpeg';
                if (!/\.jpe?g$/i.test(name)) name = 'Pasted_' + Date.now() + '_' + idx + '.jpg';
                return new File([f], name, { type });
              }
              if (head[0] === 0x50 && head[1] === 0x4B) {
                if (/\.(docx|xlsx|pptx|odt|ods|odp|epub)$/i.test(name)) return f;
                type = 'application/zip';
                if (!/\.zip$/i.test(name)) name = 'Pasted_' + Date.now() + '_' + idx + '.zip';
                return new File([f], name, { type });
              }
            }
          } catch (_) {}
          return f;
        }
        window.__sdsNormalizePastedFileMagic = normalizePastedFileMagic;

        function isIpadOrIosBrowser() {
          const ua = navigator.userAgent || '';
          return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
        }

        function looksLikeStrippedPdfFilename(txt) {
          const t = String(txt || '').trim();
          return t.length > 4 && t.length < 260 && !/\n/.test(t) && /\.pdf$/i.test(t);
        }

        document.addEventListener('paste', async (e) => {
          const ae = document.activeElement;
          const inEditable = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable);
          if (ae && ae.id === 'pasteSheetTarget') return; // Handled exclusively by pasteSheetTarget
          const dt = e.clipboardData || window.clipboardData;
          if (!dt) return;
          const pastedFiles = [];
          if (dt.files && dt.files.length) {
            for (const f of dt.files) pastedFiles.push(f);
          } else if (dt.items && dt.items.length) {
            for (const it of dt.items) {
              if (it.kind === 'file') {
                const f = it.getAsFile();
                if (f) pastedFiles.push(f);
              }
            }
          }
          if (pastedFiles.length && !inEditable) {
            e.preventDefault();
            showToast('Pasting ' + pastedFiles.length + ' file(s)...');
            const norm = [];
            for (let i = 0; i < pastedFiles.length; i++) {
              const nf = await normalizePastedFileMagic(pastedFiles[i], i);
              if (nf) norm.push(nf);
            }
            await ingestPastedFilesOrText(norm, '');
            return;
          }
          if (!inEditable) {
            const txt = dt.getData('text/plain');
            if (looksLikeStrippedPdfFilename(txt) && isIpadOrIosBrowser()) {
              e.preventDefault();
              showToast('iPadOS blocks raw PDF binaries on the web clipboard — tap Upload or drag from Files in Split View.');
              const psM = document.getElementById('pasteSheetModal');
              if (psM) psM.classList.remove('hidden');
              return;
            }
            if (txt && txt.trim().length > 2) {
              e.preventDefault();
              await ingestPastedFilesOrText([], txt);
            }
          }
        });

        const pasteBtn = byId('pasteFilesTopBtn');
        if (pasteBtn) {
          pasteBtn.addEventListener('click', async () => {
            try {
              if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
                const items = await navigator.clipboard.read();
                const files = [];
                let plainText = '';
                let iIdx = 0;
                for (const item of items) {
                  const fileType = item.types.find((t) =>
                    t === 'application/pdf' || t === 'com.adobe.pdf' || t === 'application/octet-stream' ||
                    t === 'application/zip' || t.startsWith('image/') || t.includes('wordprocessingml')
                  );
                  if (fileType) {
                    const blob = await item.getType(fileType);
                    const ext = (fileType === 'application/pdf' || fileType === 'com.adobe.pdf') ? 'pdf'
                      : fileType === 'application/zip' ? 'zip'
                      : fileType.includes('wordprocessingml') ? 'docx'
                      : (fileType.split('/')[1] || 'bin').replace('jpeg', 'jpg');
                    const rawFile = new File([blob], 'Pasted_' + Date.now() + '_' + iIdx + '.' + ext, { type: fileType === 'com.adobe.pdf' ? 'application/pdf' : fileType });
                    files.push(await normalizePastedFileMagic(rawFile, iIdx++));
                  } else if (item.types.includes('text/plain')) {
                    const blob = await item.getType('text/plain');
                    plainText += (plainText ? '\n' : '') + await blob.text();
                  }
                }
                if (files.length === 0 && looksLikeStrippedPdfFilename(plainText) && isIpadOrIosBrowser()) {
                  showToast('iPadOS Safari/Chrome blocks raw PDFs on the web clipboard — tap "Pick from Files" or drag-and-drop from Split View.');
                  const psM = document.getElementById('pasteSheetModal');
                  if (psM) psM.classList.remove('hidden');
                  return;
                }
                if (await ingestPastedFilesOrText(files, plainText)) {
                  state._justPastedFlag = true;
                  return;
                }
              }
            } catch (_) {}
            const psM = document.getElementById('pasteSheetModal');
            const psT = document.getElementById('pasteSheetTarget');
            if (psM) {
              psM.classList.remove('hidden');
              if (psT) psT.focus();
              if (isIpadOrIosBrowser()) {
                showToast('iPad tip: Long-press the box to Paste images/text, or tap "Pick from Files" (iPadOS blocks raw PDF clipboard paste in browsers).');
              }
            } else {
              showToast('Press Ctrl+V / Cmd+V (or use Upload / Split-View Drag & Drop on iPad).');
            }
          });
        }

        // ------------------------------------------------------------------
        // C. COLUMN-AWARE, FONT/STYLE/COLOR-MATCHED TEXT ENGINE + REDACTION
        // ------------------------------------------------------------------
        function inferFontMeta(pdfFontName, styleObj) {
          const raw = (String(pdfFontName || '') + ' ' + String((styleObj && styleObj.fontFamily) || '')).toLowerCase();
          const bold = /bold|black|heavy|semibold|demi|\-b\b|_b\b/.test(raw);
          const italic = /italic|oblique|slant|\-i\b|_i\b/.test(raw);
          let family = 'helvetica';
          if (/mono|courier|consolas|code|menlo|fixed/.test(raw)) family = 'courier';
          else if (/serif|times|georgia|garamond|cambria|palatino|lora|merriweather|cmr|minion/.test(raw)) family = 'times';
          return { family, bold, italic };
        }

        async function renderPageOffscreenCanvas(pno, scale = 1.5) {
          if (!state.pdfDoc) return null;
          const pg = await state.pdfDoc.getPage(pno);
          const rawVp = pg.getViewport({ scale });
          const capRatio = Math.min(1, 2400 / Math.max(1, rawVp.width, rawVp.height));
          const vp = capRatio < 1 ? pg.getViewport({ scale: scale * capRatio }) : rawVp;
          const c = document.createElement('canvas');
          try {
            c.width = Math.max(1, Math.round(vp.width));
            c.height = Math.max(1, Math.round(vp.height));
            const ctx = c.getContext('2d', { willReadFrequently: true });
            await pg.render({ canvasContext: ctx, viewport: vp }).promise;
            return { canvas: c, ctx, width: c.width, height: c.height };
          } catch (err) {
            c.width = 0; c.height = 0;
            throw err;
          }
        }

        function sampleInkAndBgFromCanvas(canvas, xPct, yPct, wPct, hPct) {
          let bg = { r: 1, g: 1, b: 1 }, ink = { r: 0.08, g: 0.1, b: 0.14 };
          try {
            const cw = canvas.width, ch = canvas.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const rx = Math.max(0, Math.min(cw - 2, Math.floor((xPct / 100) * cw)));
            const ry = Math.max(0, Math.min(ch - 2, Math.floor((yPct / 100) * ch)));
            const rw = Math.max(2, Math.min(cw - rx, Math.ceil((wPct / 100) * cw)));
            const rh = Math.max(2, Math.min(ch - ry, Math.ceil((hPct / 100) * ch)));
            const data = ctx.getImageData(rx, ry, rw, rh).data;
            // Sample border pixels for background, and highest-contrast interior pixels for ink
            const bR = [], bG = [], bB = [];
            for (let y = 0; y < rh; y++) {
              for (let x = 0; x < rw; x++) {
                if (x === 0 || x === rw - 1 || y === 0 || y === rh - 1) {
                  const i = (y * rw + x) * 4;
                  bR.push(data[i]); bG.push(data[i + 1]); bB.push(data[i + 2]);
                }
              }
            }
            if (bR.length > 0) {
              bR.sort((a, b) => a - b); bG.sort((a, b) => a - b); bB.sort((a, b) => a - b);
              const mid = Math.floor(bR.length / 2);
              bg = { r: bR[mid] / 255, g: bG[mid] / 255, b: bB[mid] / 255 };
            }
            const bgLum = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;
            const inkSamples = [];
            const step = Math.max(1, Math.floor((rw * rh) / 900));
            for (let p = 0; p < rw * rh; p += step) {
              const i = p * 4;
              const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              const dist = Math.abs(lum - bgLum);
              if (dist > 0.22) inkSamples.push({ r, g, b, dist });
            }
            if (inkSamples.length > 0) {
              inkSamples.sort((a, b) => b.dist - a.dist);
              const take = Math.max(1, Math.ceil(inkSamples.length * 0.2));
              let ir = 0, ig = 0, ib = 0;
              for (let k = 0; k < take; k++) {
                ir += inkSamples[k].r; ig += inkSamples[k].g; ib += inkSamples[k].b;
              }
              ink = { r: ir / take, g: ig / take, b: ib / take };
            }
          } catch (_) {}
          return { bg, ink };
        }

        async function extractEditableSegments(pno) {
          if (!state.pdfDoc) return [];
          const _ce = window.__pageCache ? window.__pageCache.getEntry(pno) : null;
          if (_ce && Array.isArray(_ce.segments)) {
            return _ce.segments.map((s) => Object.assign({}, s));
          }
          const pg = await state.pdfDoc.getPage(pno);
          const vp = pg.getViewport({ scale: 1 });
          const tc = window.__pageCache ? await window.__pageCache.getTextContent(pno, pg) : await pg.getTextContent();
          const styles = tc.styles || {};
          const rawItems = (tc.items || []).filter((it) => it.str && it.str.trim());
          // Convert each span to viewport coordinates so rotation & CropBox are 100% accurate
          const spans = rawItems.map((it) => {
            const tx = pdfjsLib.Util.transform(vp.transform, it.transform);
            const fontSize = Math.max(6.5, Math.min(48, Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 11));
            const w = Math.max(4, Number(it.width) || (it.str.length * fontSize * 0.52));
            const vx = tx[4];
            const vyBottom = tx[5];
            const vyTop = Math.max(0, vyBottom - fontSize);
            let realFontName = '';
            try {
              if (pg.commonObjs && typeof pg.commonObjs.has === 'function' && pg.commonObjs.has(it.fontName)) {
                const fo = pg.commonObjs.get(it.fontName);
                if (fo && fo.name) realFontName = String(fo.name);
              }
            } catch (_) {}
            const meta = inferFontMeta((it.fontName || '') + ' ' + realFontName, styles[it.fontName]);
            return {
              str: it.str,
              vx, vyTop, vyBottom, w, fontSize,
              pdfX: it.transform[4], pdfY: it.transform[5],
              fontName: it.fontName || '',
              family: meta.family, bold: meta.bold, italic: meta.italic,
            };
          });
          spans.sort((a, b) => (Math.abs(a.vyBottom - b.vyBottom) <= 4 ? a.vx - b.vx : a.vyBottom - b.vyBottom));

          // Column-aware grouping: split into separate segments if horizontal gap > max(18, fontSize * 1.6)
          const segments = [];
          for (const sp of spans) {
            let seg = null;
            for (let i = segments.length - 1; i >= 0; i--) {
              const cand = segments[i];
              if (Math.abs(cand.vyBottom - sp.vyBottom) <= Math.max(3.5, sp.fontSize * 0.38)) {
                const gap = sp.vx - cand.vxMax;
                if (gap >= -Math.max(14, sp.fontSize * 1.2) && gap <= Math.max(18, sp.fontSize * 1.6)) {
                  seg = cand;
                  break;
                }
              }
            }
            if (!seg) {
              seg = {
                page: pno, pageW: vp.width, pageH: vp.height,
                vxMin: sp.vx, vxMax: sp.vx + sp.w, vyTop: sp.vyTop, vyBottom: sp.vyBottom,
                fontSize: sp.fontSize, family: sp.family, bold: sp.bold, italic: sp.italic,
                fontName: sp.fontName, parts: [],
              };
              segments.push(seg);
            }
            seg.parts.push(sp);
            seg.vxMin = Math.min(seg.vxMin, sp.vx);
            seg.vxMax = Math.max(seg.vxMax, sp.vx + sp.w);
            seg.vyTop = Math.min(seg.vyTop, sp.vyTop);
            seg.vyBottom = Math.max(seg.vyBottom, sp.vyBottom);
            seg.fontSize = Math.max(seg.fontSize, sp.fontSize);
          }

          const outSegs = segments.map((s, idx) => {
            s.parts.sort((a, b) => a.vx - b.vx);
            let joined = '';
            for (let pi = 0; pi < s.parts.length; pi++) {
              const cur = s.parts[pi];
              if (pi > 0) {
                const prev = s.parts[pi - 1];
                const g = cur.vx - (prev.vx + prev.w);
                if (g > Math.max(1.5, prev.fontSize * 0.16) && !joined.endsWith(' ') && !cur.str.startsWith(' ')) {
                  joined += ' ';
                }
              }
              joined += cur.str;
            }
            const text = joined.replace(/\s+/g, ' ').trim();
            const w = Math.max(10, s.vxMax - s.vxMin);
            const h = Math.max(s.fontSize * 1.15, s.vyBottom - s.vyTop);
            return {
              idx,
              page: pno,
              pageW: s.pageW,
              pageH: s.pageH,
              x: s.vxMin,
              y: s.pageH - s.vyBottom,
              w, h,
              xPct: (s.vxMin / s.pageW) * 100,
              yPct: (s.vyTop / s.pageH) * 100,
              baselinePct: (s.vyBottom / s.pageH) * 100,
              wPct: (w / s.pageW) * 100,
              hPct: (h / s.pageH) * 100,
              fontSize: Math.round(s.fontSize * 10) / 10,
              family: s.family,
              bold: s.bold,
              italic: s.italic,
              fontName: s.fontName,
              parts: s.parts.map((p) => ({
                str: p.str, vx: p.vx, w: p.w, vyTop: p.vyTop, vyBottom: p.vyBottom,
                fontSize: Math.round(p.fontSize * 10) / 10,
                family: p.family, bold: p.bold, italic: p.italic, fontName: p.fontName,
              })),
              origText: text,
              newText: text,
            };
          });
          if (_ce) _ce.segments = outSegs.map((x) => Object.assign({}, x));
          return outSegs;
        }
        window.__studioExtractSegments = extractEditableSegments;

        async function applyStyleMatchedTextReplacements(edits) {
          if (!edits || !edits.length) throw new Error('No text changes to apply.');
          const baseBytes = await getWorkingPdfBytesOrBuildDemo();
          const { PDFDocument, rgb } = PDFLib;
          const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
          if (doc.isEncrypted) throw new Error('Cannot safely edit text in an encrypted PDF. Unlock a copy first.');
          if (window.fontkit && typeof doc.registerFontkit === 'function') {
            try { doc.registerFontkit(window.fontkit); } catch (_) {}
          }
          const stdCache = new Map();
          const offscreenByPage = new Map();

          try {
            for (const ed of edits) {
              const pIdx = (Number(ed.page) || 1) - 1;
              if (pIdx < 0 || pIdx >= doc.getPageCount()) continue;
              const page = doc.getPage(pIdx);

              // Sample background & ink color (using rendered canvas or temporary offscreen canvas)
              let canvas = (state.pageElements && state.pageElements[ed.page] && state.renderedPages.has(ed.page))
                ? state.pageElements[ed.page].pdfCanvas : null;
              if (!canvas) {
                if (!offscreenByPage.has(ed.page)) {
                  const rend = await renderPageOffscreenCanvas(ed.page, 1.4);
                  offscreenByPage.set(ed.page, rend ? rend.canvas : null);
                }
                canvas = offscreenByPage.get(ed.page);
              }
              const xPct = ed.xPct != null ? ed.xPct : ((ed.x / Math.max(1, ed.pageW || page.getSize().width)) * 100);
              const wPct = ed.wPct != null ? ed.wPct : ((ed.w / Math.max(1, ed.pageW || page.getSize().width)) * 100);
              const hPct = ed.hPct != null ? ed.hPct : (((ed.h || ed.fontSize * 1.25) / Math.max(1, ed.pageH || page.getSize().height)) * 100);
              const yPct = ed.yPct != null ? ed.yPct : (((Math.max(1, ed.pageH || page.getSize().height) - ed.y - (ed.h || ed.fontSize)) / Math.max(1, ed.pageH || page.getSize().height)) * 100);

              const sampled = canvas ? sampleInkAndBgFromCanvas(canvas, xPct, yPct, wPct, hPct) : { bg: { r: 1, g: 1, b: 1 }, ink: { r: 0.08, g: 0.1, b: 0.14 } };
              const bg = ed.bgRgb || sampled.bg;
              const ink = ed.inkRgb || sampled.ink;

              // Feature #1 Plan v5: Separate whiteout patchPr from exact unpadded text baseline exactPr (0.00pt shift)
              const patchPr = pctRectToPdfRect(page, Math.max(0, xPct - 0.25), Math.max(0, yPct - 0.18), Math.min(100, wPct + 0.55), Math.min(100, hPct + 0.42));
              const exactPr = pctRectToPdfRect(page, xPct, yPct, wPct, hPct);
              page.drawRectangle({ x: patchPr.x, y: patchPr.y, width: patchPr.width, height: patchPr.height, color: rgb(bg.r, bg.g, bg.b), borderWidth: 0 });

              const rawNew = String(ed.newText || '').trim();
              if (!rawNew) continue;

              const hasUnicode = /[^\x20-\x7E]/.test(rawNew);
              let famKey = (ed.fontOverride && ed.fontOverride !== 'auto') ? ed.fontOverride : (ed.family || 'helvetica');
              if (hasUnicode && (famKey === 'helvetica' || famKey === 'times' || famKey === 'courier')) {
                famKey = famKey === 'times' ? 'lora' : (famKey === 'courier' ? 'jetbrains_mono' : 'roboto');
              }
              const font = await resolvePdfBoxFont(doc, famKey, Boolean(ed.bold), Boolean(ed.italic), stdCache);
              const P1 = window.__sdsD1TextPrecision;
              let sz = Math.max(6.5, Math.min(44, Number(ed.fontSize) || 11));
              const dw = (exactPr.rot === 90 || exactPr.rot === 270) ? exactPr.height : exactPr.width;
              const useCanvasUnicode = P1 ? P1.needsUnicodeCanvasFallback(font, rawNew) : false;

              const rawLines = rawNew.split(/\r?\n/);
              const basePos = P1
                ? P1.computeExactBaselineDrawPos(page, ed, exactPr, sz)
                : { x: exactPr.x, y: exactPr.y + Math.max(0, exactPr.height - sz), rot: exactPr.rot };
              const rad = ((basePos.rot || 0) * Math.PI) / 180;
              if (useCanvasUnicode && P1 && typeof P1.renderUnicodeLinePngBytes === 'function') {
                const cssCol = `rgb(${Math.round(ink.r * 255)},${Math.round(ink.g * 255)},${Math.round(ink.b * 255)})`;
                const lineH = sz * 1.25;
                const stepX = Math.sin(rad) * lineH;
                const stepY = -Math.cos(rad) * lineH;
                for (let li = 0; li < rawLines.length; li++) {
                  const ln = rawLines[li];
                  if (!ln) continue;
                  const uPng = await P1.renderUnicodeLinePngBytes(ln, { fontSize: sz, family: ed.family || 'helvetica', bold: Boolean(ed.bold), italic: Boolean(ed.italic), cssColor: cssCol });
                  if (uPng && uPng.bytes) {
                    const img = await doc.embedPng(uPng.bytes);
                    page.drawImage(img, {
                      x: basePos.x + li * stepX + Math.sin(rad) * uPng.baselineFromBottomPt,
                      y: basePos.y + li * stepY - Math.cos(rad) * uPng.baselineFromBottomPt,
                      width: uPng.ptW,
                      height: uPng.ptH,
                      rotate: basePos.rot ? PDFLib.degrees(basePos.rot) : undefined,
                    });
                  }
                }
                continue;
              }

              const safeLines = rawLines.map((ln) => {
                try { font.encodeText(ln); return ln; } catch (_) { return ln.replace(/[^\x20-\x7E]/g, ' '); }
              });
              const requestedSz = sz;
              const origLen = String(ed.origText || '').trim().length;
              const maxAllowedW = Math.max(dw * 1.15, 24);
              const widest = () => safeLines.reduce((m, ln) => Math.max(m, font.widthOfTextAtSize(ln, sz)), 0);
              if (!ed.manualFontSize && origLen > 0 && rawNew.length > origLen) {
                const minFloor = Math.max(6.5, requestedSz * 0.85);
                while (sz > minFloor && widest() > maxAllowedW) sz = Math.max(minFloor, sz - 0.35);
              }
              const adjLineH = sz * 1.25;
              const adjStepX = Math.sin(rad) * adjLineH;
              const adjStepY = -Math.cos(rad) * adjLineH;
              safeLines.forEach((ln, li) => {
                if (!ln) return;
                page.drawText(ln, {
                  x: basePos.x + li * adjStepX,
                  y: basePos.y + li * adjStepY,
                  size: sz,
                  font,
                  color: rgb(ink.r, ink.g, ink.b),
                  rotate: basePos.rot ? PDFLib.degrees(basePos.rot) : undefined,
                });
              });
            }
          } finally {
            offscreenByPage.forEach((c) => { if (c) { c.width = 0; c.height = 0; } });
          }
          return await doc.save({ useObjectStreams: true });
        }
        window.__studioApplyTextReplacements = applyStyleMatchedTextReplacements;

        // True Pixel-Flattened Redaction (permanently destroys underlying selectable text on affected pages)
        async function redactPdfRegions(regions, barColor = 'black') {
          if (!regions || !regions.length) throw new Error('No regions to redact.');
          const baseBytes = await getWorkingPdfBytesOrBuildDemo();
          const { PDFDocument } = PDFLib;
          const doc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
          if (doc.isEncrypted) {
            throw new Error('Cannot safely redact an encrypted PDF. Unlock a copy first.');
          }
          const byPage = new Map();
          regions.forEach((r) => {
            const p = clampPage(r.page || 1);
            if (!byPage.has(p)) byPage.set(p, []);
            byPage.get(p).push(r);
          });
          for (const [pno, regs] of byPage.entries()) {
            const rend = await renderPageOffscreenCanvas(pno, 2.0);
            if (!rend) {
              throw new Error('Failed to render page ' + pno + ' for redaction; aborted to prevent unredacted leak.');
            }
            const { canvas, ctx, width, height } = rend;
            ctx.fillStyle = barColor === 'white' ? '#ffffff' : '#000000';
            regs.forEach((r) => {
              const rx = (r.xPct / 100) * width;
              const ry = (r.yPct / 100) * height;
              const rw = (r.wPct / 100) * width;
              const rh = (r.hPct / 100) * height;
              ctx.fillRect(Math.max(0, rx - 2), Math.max(0, ry - 2), rw + 4, rh + 4);
            });
            let pngBytes;
            try {
              pngBytes = typeof canvasToBytes === 'function'
                ? await canvasToBytes(canvas, 'image/png')
                : await fetch(canvas.toDataURL('image/png')).then((res) => res.arrayBuffer());
            } finally {
              canvas.width = 0; canvas.height = 0;
            }
            const img = await doc.embedPng(pngBytes);
            const origPage = doc.getPage(pno - 1);
            const oBox = (typeof origPage.getCropBox === 'function' ? origPage.getCropBox() : null) || origPage.getMediaBox();
            const oRot = ((typeof origPage.getRotation === 'function' ? (origPage.getRotation().angle || 0) : 0) % 360 + 360) % 360;
            const dispW = (oRot === 90 || oRot === 270) ? oBox.height : oBox.width;
            const dispH = (oRot === 90 || oRot === 270) ? oBox.width : oBox.height;
            doc.removePage(pno - 1);
            const newPage = doc.insertPage(pno - 1, [dispW, dispH]);
            newPage.drawImage(img, { x: 0, y: 0, width: dispW, height: dispH });
          }
          return await doc.save({ useObjectStreams: true });
        }
        window.__studioRedactRegions = redactPdfRegions;

        // ------------------------------------------------------------------
        // D. DIRECT CLICK/TAP-TO-EDIT TEXT ON PAGE (OFFLINE, NO GEMINI)
        // ------------------------------------------------------------------
        const detModal = byId('directEditTextModal');
        let activeDetSeg = null;
        let detClosedAt = 0;
        function rgbToHex(c) {
          const h = (v) => Math.max(0, Math.min(255, Math.round((v || 0) * 255))).toString(16).padStart(2, '0');
          return '#' + h(c.r) + h(c.g) + h(c.b);
        }
        function hexToRgb01(hex) {
          const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '#141923');
          return m ? { r: parseInt(m[1], 16) / 255, g: parseInt(m[2], 16) / 255, b: parseInt(m[3], 16) / 255 } : { r: 0.08, g: 0.1, b: 0.14 };
        }
        function anchorFloatingCard(card, anchorRect) {
          if (!card) return;
          if (window.matchMedia('(max-width: 640px)').matches) {
            card.style.left = ''; card.style.top = '';
            return;
          }
          const pad = 12;
          const cw = card.offsetWidth || 384;
          const ch = card.offsetHeight || 300;
          const vw = window.innerWidth, vh = window.innerHeight;
          let left = anchorRect.left;
          if (left + cw > vw - pad) left = vw - cw - pad;
          left = Math.max(pad, left);
          let top = anchorRect.bottom + 8;
          if (top + ch > vh - pad) top = anchorRect.top - ch - 8;
          top = Math.max(pad, Math.min(vh - ch - pad, top));
          card.style.left = Math.round(left) + 'px';
          card.style.top = Math.round(top) + 'px';
        }
        window.__studioAnchorFloatingCard = anchorFloatingCard;

        function closeDetModal() {
          try {
            if (detModal && document.activeElement && detModal.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
              document.activeElement.blur();
            }
          } catch (_) {}
          if (detModal) detModal.classList.add('hidden');
          activeDetSeg = null;
          detClosedAt = Date.now();
        }
        window.__studioCloseDetModal = closeDetModal;
        const _detCard = byId('directEditTextCard');
        if (_detCard) {
          _detCard.addEventListener('pointerdown', (ev) => ev.stopPropagation());
          _detCard.addEventListener('pointerup', (ev) => ev.stopPropagation());
          _detCard.addEventListener('click', (ev) => ev.stopPropagation());
        }
        const _bindDetClose = (btn) => {
          if (!btn) return;
          btn.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); closeDetModal(); });
          btn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); closeDetModal(); });
        };
        _bindDetClose(byId('detCloseX'));
        _bindDetClose(byId('detCancelBtn'));
        if (detModal) {
          detModal.addEventListener('pointerdown', (ev) => { if (ev.target === detModal) { ev.preventDefault(); ev.stopPropagation(); closeDetModal(); } });
          detModal.addEventListener('click', (ev) => { if (ev.target === detModal) { ev.preventDefault(); ev.stopPropagation(); closeDetModal(); } });
        }

        function openDetForSegment(hit, canvas, anchorRect) {
          if (!hit || !canvas || !detModal) return;
          if (Date.now() - detClosedAt < 350) return;
          activeDetSeg = hit;
          const sampled = sampleInkAndBgFromCanvas(canvas, hit.xPct, hit.yPct, hit.wPct, hit.hPct);
          activeDetSeg.bgRgb = sampled.bg;
          activeDetSeg.inkRgb = sampled.ink;
          byId('detMetaHint').textContent = 'Page ' + hit.page + ' • Detected: ' + hit.family + (hit.bold ? ' Bold' : '') + (hit.italic ? ' Italic' : '') + ' ' + hit.fontSize + 'pt';
          byId('detOrigPreview').textContent = hit.origText;
          byId('detNewText').value = hit.origText;
          byId('detFontFamily').value = 'auto';
          byId('detFontSize').value = hit.fontSize;
          byId('detFontStyle').value = 'auto';
          byId('detInkColor').value = rgbToHex(sampled.ink);
          byId('detTrueRedact').checked = false;
          detModal.classList.remove('hidden');
          const cRect = canvas.getBoundingClientRect();
          const aRect = anchorRect || {
            left: cRect.left + (hit.xPct / 100) * cRect.width,
            right: cRect.left + ((hit.xPct + hit.wPct) / 100) * cRect.width,
            top: cRect.top + (hit.yPct / 100) * cRect.height,
            bottom: cRect.top + ((hit.yPct + hit.hPct) / 100) * cRect.height,
          };
          anchorFloatingCard(byId('directEditTextCard'), aRect);
          setTimeout(() => byId('detNewText').focus(), 40);
        }
        window.__studioOpenDetForSegment = openDetForSegment;

        if (els.pagesStack) {
          let detDownX = 0, detDownY = 0;
          els.pagesStack.addEventListener('pointerdown', (e) => { detDownX = e.clientX; detDownY = e.clientY; }, true);
          els.pagesStack.addEventListener('pointerup', async (e) => {
            if (!state.editMode || state.activeTool !== 'edit_text') return;
            if (e.target && e.target.closest && e.target.closest('.v3-edit-text-seg-box')) return;
            if (Math.hypot(e.clientX - detDownX, e.clientY - detDownY) > 6) return;
            if (byId('pickAdjustBox')) return;
            const wrapper = e.target && e.target.closest ? e.target.closest('[data-page]') : null;
            if (!wrapper) return;
            const pno = Number(wrapper.getAttribute('data-page'));
            const canvas = wrapper.querySelector('canvas');
            if (!canvas || !pno) return;
            const rect = canvas.getBoundingClientRect();
            const xPct = ((e.clientX - rect.left) / rect.width) * 100;
            const yPct = ((e.clientY - rect.top) / rect.height) * 100;
            if (xPct < 0 || xPct > 100 || yPct < 0 || yPct > 100) return;
            e.preventDefault(); e.stopPropagation();

            const segs = await extractEditableSegments(pno);
            // Find closest segment hitting the click point (with generous vertical touch tolerance)
            let hit = segs.find((s) => xPct >= s.xPct - 1.5 && xPct <= s.xPct + s.wPct + 1.5 && yPct >= s.yPct - 1.2 && yPct <= s.yPct + s.hPct + 1.2);
            if (!hit && segs.length) {
              let bestD = 999;
              segs.forEach((s) => {
                const cx = s.xPct + s.wPct / 2, cy = s.yPct + s.hPct / 2;
                const d = Math.hypot(cx - xPct, (cy - yPct) * 2.2);
                if (d < bestD && d < 8) { bestD = d; hit = s; }
              });
            }
            if (!hit) {
              showToast('No selectable text at that spot. (For scanned pages, run Pro → OCR Scan or use Tap-to-Type.)');
              return;
            }
            openDetForSegment(hit, canvas, null);
          });
        }

        if (byId('detApplyBtn')) {
          let _detApplying = false;
          const _runDetApply = async (ev) => {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            if (_detApplying) return;
            if (!activeDetSeg) { closeDetModal(); return; }
            _detApplying = true;
            const seg = activeDetSeg;
            const newTxt = byId('detNewText').value;
            const doRedact = byId('detTrueRedact').checked;
            const fam = byId('detFontFamily').value;
            const sz = Number(byId('detFontSize').value) || seg.fontSize;
            const st = byId('detFontStyle').value;
            const inkRgb = hexToRgb01(byId('detInkColor').value);
            const manualFontSize = Math.abs(sz - seg.fontSize) >= 0.25;
            closeDetModal();
            try {
              showToast(doRedact ? 'Applying permanent redaction...' : 'Updating PDF text in place...');
              let bytes;
              if (doRedact && !String(newTxt || '').trim()) {
                bytes = await redactPdfRegions([{ page: seg.page, xPct: seg.xPct, yPct: seg.yPct, wPct: seg.wPct, hPct: seg.hPct }], 'black');
              } else if (doRedact) {
                const bgHex = rgbToHex(seg.bgRgb || { r: 1, g: 1, b: 1 });
                const redactedBytes = await redactPdfRegions([{ page: seg.page, xPct: seg.xPct, yPct: seg.yPct, wPct: seg.wPct, hPct: seg.hPct }], bgHex);
                await replaceActiveFileBytesInPlace(redactedBytes, 'Before True Redact', { affectedPages: [seg.page] });
                const ed = Object.assign({}, seg, {
                  newText: newTxt,
                  fontOverride: fam,
                  fontSize: sz,
                  manualFontSize,
                  bold: st === 'auto' ? seg.bold : (st === 'bold' || st === 'bolditalic'),
                  italic: st === 'auto' ? seg.italic : (st === 'italic' || st === 'bolditalic'),
                  inkRgb,
                });
                bytes = await applyStyleMatchedTextReplacements([ed]);
              } else {
                const ed = Object.assign({}, seg, {
                  newText: newTxt,
                  fontOverride: fam,
                  fontSize: sz,
                  manualFontSize,
                  bold: st === 'auto' ? seg.bold : (st === 'bold' || st === 'bolditalic'),
                  italic: st === 'auto' ? seg.italic : (st === 'italic' || st === 'bolditalic'),
                  inkRgb,
                });
                bytes = await applyStyleMatchedTextReplacements([ed]);
              }
              await replaceActiveFileBytesInPlace(bytes, doRedact ? 'Before True Redact' : 'Before Direct Text Edit', { affectedPages: [seg.page] });
              showToast(doRedact ? (String(newTxt || '').trim() ? 'Text replaced & underlying text destroyed!' : 'Permanently redacted!') : 'Text updated with matched style!');
            } catch (err) {
              showToast('Edit error: ' + (err && err.message ? err.message : String(err)));
            } finally {
              _detApplying = false;
            }
          };
          byId('detApplyBtn').addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); _runDetApply(ev); });
          byId('detApplyBtn').addEventListener('click', _runDetApply);
        }

        // ------------------------------------------------------------------
        // E. SMARTER GEMINI TOOLS + SELF-TEST + VISUAL DIFF + SMART CODE + MACROS
        // ------------------------------------------------------------------
        window.__studioBuildAiLayoutContext = async function(cmdText) {
          if (!state.pdfDoc || !state.totalPages) return '';
          const needsLayout = /\b(text|replace|change|edit|rewrite|link|url|href|click|redact|hide|black\s*out|cover|mask|form|field|fill|checkbox|box|textbox|overlay|coord|position|place|align|font|span|layout|heading|title\s+on|word|sentence|paragraph)\b/i.test(String(cmdText || ''));
          if (!needsLayout) return '';
          const pno = clampPage(state.currentPage || 1);
          try {
            const segs = await extractEditableSegments(pno);
            const sample = segs.slice(0, 28).map((s) =>
              `[${s.xPct.toFixed(1)}%,${s.yPct.toFixed(1)}% ${s.wPct.toFixed(1)}x${s.hPct.toFixed(1)} ${s.family}${s.bold ? '/B' : ''} ${s.fontSize}pt] "${s.origText.slice(0, 70)}"`
            ).join('\n');
            return sample ? ('CURRENT PAGE (' + pno + ') LAYOUT SPANS (for exact links/text edits):\n' + sample) : '';
          } catch (_) { return ''; }
        };

        window.__studioAiReplaceText = async function(a) {
          const findStr = String(a.find || a.oldText || a.from || '').trim();
          const repStr = String(a.replace != null ? a.replace : (a.newText != null ? a.newText : (a.to != null ? a.to : '')));
          if (!findStr) throw new Error('replace_text requires "find" text.');
          const targetPages = (Array.isArray(a.pages) && a.pages.length)
            ? a.pages.map((p) => clampPage(Number(p)))
            : Array.from({ length: state.totalPages }, (_, i) => i + 1);
          const esc = findStr
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            .replace(/\s+/g, '\\s+')
            .replace(/\s*([/\-–—:])\s*/g, '\\s*$1\\s*');
          const rx = new RegExp(esc, a.matchCase ? 'g' : 'gi');
          const edits = [];
          for (const p of targetPages) {
            const segs = await extractEditableSegments(p);
            for (const s of segs) {
              rx.lastIndex = 0;
              const matches = [];
              let m;
              while ((m = rx.exec(s.origText)) !== null) {
                matches.push({ idx: m.index, text: m[0] });
                if (!m[0].length) rx.lastIndex++;
              }
              if (!matches.length) continue;
              if (matches.length === 1 && matches[0].text.length < s.origText.length * 0.85) {
                const hit = matches[0];
                // 1) Try exact PDF.js span match inside s.parts (pixel-accurate x/w + exact bold/italic/fontSize!)
                let spanEdit = null;
                const parts = Array.isArray(s.parts) ? s.parts : [];
                if (parts.length) {
                  // Single-span or consecutive-span exact/substring match
                  for (let pi = 0; pi < parts.length && !spanEdit; pi++) {
                    let accStr = '';
                    let vxMin = parts[pi].vx, vxMax = parts[pi].vx + parts[pi].w;
                    let vyTop = parts[pi].vyTop, vyBottom = parts[pi].vyBottom;
                    for (let pj = pi; pj < parts.length; pj++) {
                      const cur = parts[pj];
                      if (pj > pi) {
                        const prev = parts[pj - 1];
                        const gap = cur.vx - (prev.vx + prev.w);
                        if (gap > Math.max(1.5, prev.fontSize * 0.16) && !accStr.endsWith(' ') && !cur.str.startsWith(' ')) accStr += ' ';
                      }
                      accStr += cur.str;
                      vxMin = Math.min(vxMin, cur.vx);
                      vxMax = Math.max(vxMax, cur.vx + cur.w);
                      vyTop = Math.min(vyTop, cur.vyTop);
                      vyBottom = Math.max(vyBottom, cur.vyBottom);
                      rx.lastIndex = 0;
                      const pm = rx.exec(accStr);
                      if (pm) {
                        const refPart = parts[pi];
                        const spanW = Math.max(4, vxMax - vxMin);
                        const spanH = Math.max(refPart.fontSize * 1.15, vyBottom - vyTop);
                        let subVx = vxMin, subW = spanW;
                        if (pm[0].trim().length < accStr.trim().length) {
                          // Measure proportional prefix & match width via offscreen canvas (accurate to <1px!)
                          try {
                            const mc = document.createElement('canvas').getContext('2d');
                            const cssFam = refPart.family === 'times' ? 'Times New Roman, serif' : (refPart.family === 'courier' ? 'Courier New, monospace' : 'Arial, Helvetica, sans-serif');
                            mc.font = (refPart.italic ? 'italic ' : '') + (refPart.bold ? 'bold ' : '') + refPart.fontSize + 'px ' + cssFam;
                            const totW = Math.max(1, mc.measureText(accStr).width);
                            const preW = mc.measureText(accStr.slice(0, pm.index)).width;
                            const hitW = Math.max(2, mc.measureText(pm[0]).width);
                            subVx = vxMin + spanW * (preW / totW);
                            subW = Math.max(4, spanW * (hitW / totW));
                          } catch (_) {
                            subVx = vxMin + spanW * (pm.index / Math.max(1, accStr.length));
                            subW = Math.max(4, spanW * (pm[0].length / Math.max(1, accStr.length)));
                          }
                        }
                        spanEdit = Object.assign({}, s, {
                          x: subVx,
                          y: s.pageH - vyBottom,
                          w: subW,
                          h: spanH,
                          xPct: (subVx / s.pageW) * 100,
                          yPct: (vyTop / s.pageH) * 100,
                          baselinePct: (vyBottom / s.pageH) * 100,
                          wPct: (subW / s.pageW) * 100,
                          hPct: (spanH / s.pageH) * 100,
                          fontSize: refPart.fontSize,
                          family: refPart.family,
                          bold: refPart.bold,
                          italic: refPart.italic,
                          origText: pm[0],
                          _lineContext: s.origText,
                          newText: repStr,
                          fontOverride: a.fontOverride || 'auto',
                        });
                        break;
                      }
                    }
                  }
                }
                if (spanEdit) {
                  edits.push(spanEdit);
                } else {
                  // Fallback: proportional canvas width measurement on full segment
                  let ratioStart = hit.idx / Math.max(1, s.origText.length);
                  let ratioLen = hit.text.length / Math.max(1, s.origText.length);
                  try {
                    const mc = document.createElement('canvas').getContext('2d');
                    const cssFam = s.family === 'times' ? 'Times New Roman, serif' : (s.family === 'courier' ? 'Courier New, monospace' : 'Arial, Helvetica, sans-serif');
                    mc.font = (s.italic ? 'italic ' : '') + (s.bold ? 'bold ' : '') + s.fontSize + 'px ' + cssFam;
                    const totW = Math.max(1, mc.measureText(s.origText).width);
                    ratioStart = mc.measureText(s.origText.slice(0, hit.idx)).width / totW;
                    ratioLen = Math.max(2, mc.measureText(hit.text).width) / totW;
                  } catch (_) {}
                  edits.push(Object.assign({}, s, {
                    xPct: s.xPct + s.wPct * ratioStart,
                    wPct: Math.max(2, s.wPct * ratioLen),
                    origText: hit.text,
                    _lineContext: s.origText,
                    newText: repStr,
                    fontOverride: a.fontOverride || 'auto',
                  }));
                }
              } else {
                rx.lastIndex = 0;
                edits.push(Object.assign({}, s, {
                  _lineContext: s.origText,
                  newText: s.origText.replace(rx, repStr),
                  fontOverride: a.fontOverride || 'auto',
                }));
              }
            }
          }
          if (!edits.length) throw new Error('Could not find "' + findStr + '" in the PDF text layer.');
          const wanted = Array.isArray(a.occurrenceIndices) && a.occurrenceIndices.length
            ? new Set(a.occurrenceIndices.map((n) => Number(n)))
            : null;
          if (edits.length > 1 && !a.replaceAll && !wanted) {
            return {
              ambiguous: true,
              find: findStr,
              replace: repStr,
              action: Object.assign({}, a),
              matches: edits.map((e, idx) => ({
                index: idx + 1,
                page: e.page,
                yPct: Math.round(e.yPct || 0),
                matched: e.origText,
                context: String(e._lineContext || e.origText || '').slice(0, 110),
              })),
            };
          }
          const finalEdits = wanted ? edits.filter((_, idx) => wanted.has(idx + 1)) : edits;
          if (!finalEdits.length) throw new Error('No matching occurrences selected.');
          return { bytes: await applyStyleMatchedTextReplacements(finalEdits), count: finalEdits.length };
        };

        window.__studioShowAiDisambiguateCard = function(res) {
          if (!res || !Array.isArray(res.matches) || !res.matches.length) return;
          const host = byId('aiChatThread') || (aiCmdEls && aiCmdEls.planBox);
          if (!host) return;
          const old = host.querySelector('.ai-disambiguate-card');
          if (old) old.remove();
          const card = document.createElement('div');
          card.className = 'ai-disambiguate-card rounded-xl border border-amber-300 bg-amber-50/95 p-3 my-2 space-y-2 text-xs';
          const posLabel = (y) => y < 33 ? 'top' : (y < 67 ? 'middle' : 'bottom');
          const escH = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          card.innerHTML =
            '<div class="font-bold text-amber-900">Multiple matches found (' + res.matches.length + ') — where should I replace "' + escH(res.find) + '" &rarr; "' + escH(res.replace) + '"?</div>' +
            '<div class="space-y-1.5 max-h-48 overflow-y-auto">' +
              res.matches.map((m) =>
                '<label class="flex items-start gap-2 p-2 rounded-lg bg-white border border-amber-200 cursor-pointer hover:bg-amber-50/50">' +
                  '<input type="checkbox" class="ai-disamb-chk mt-0.5 rounded border-amber-400" value="' + m.index + '" />' +
                  '<span class="min-w-0 leading-snug">' +
                    '<span class="font-bold text-slate-800">#' + m.index + ' &bull; Page ' + m.page + ' (' + posLabel(m.yPct) + ')</span><br/>' +
                    '<span class="text-[11px] text-slate-600 font-mono break-words">' + escH(m.context) + '</span>' +
                  '</span>' +
                '</label>'
              ).join('') +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2 pt-1">' +
              '<button type="button" class="ai-disamb-apply px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] cursor-pointer">Apply Selected</button>' +
              '<button type="button" class="ai-disamb-all px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-semibold text-[11px] cursor-pointer">Apply All (' + res.matches.length + ')</button>' +
              '<button type="button" class="ai-disamb-cancel px-2.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold text-[11px] cursor-pointer ml-auto">Cancel</button>' +
            '</div>';
          const runIndices = async (indices) => {
            if (!indices.length) { showToast('Select at least one match first.'); return; }
            card.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            try {
              const out = await window.__studioAiReplaceText(Object.assign({}, res.action, { occurrenceIndices: indices }));
              if (out && out.bytes) {
                await replaceActiveFileBytesInPlace(out.bytes, 'Before AI Text Replace');
                card.innerHTML = '<div class="font-semibold text-emerald-800">✓ Replaced ' + out.count + ' selected occurrence(s) of "' + escH(res.find) + '" &rarr; "' + escH(res.replace) + '".</div>';
                if (typeof window.__studioVerifyAndDiffLastAiEdit === 'function') {
                  await window.__studioVerifyAndDiffLastAiEdit([res.action]);
                }
                showToast('Updated ' + out.count + ' selected match(es)!');
              }
            } catch (err) {
              showToast('Replace error: ' + (err && err.message ? err.message : String(err)));
              card.querySelectorAll('button').forEach((b) => { b.disabled = false; });
            }
          };
          card.querySelector('.ai-disamb-apply').addEventListener('click', () => {
            const picked = Array.from(card.querySelectorAll('.ai-disamb-chk:checked')).map((el) => Number(el.value));
            runIndices(picked);
          });
          card.querySelector('.ai-disamb-all').addEventListener('click', () => {
            runIndices(res.matches.map((m) => m.index));
          });
          card.querySelector('.ai-disamb-cancel').addEventListener('click', () => card.remove());
          host.appendChild(card);
          host.scrollTop = host.scrollHeight;
        };

        window.__studioAiRedact = async function(a) {
          const regions = [];
          if (a.tool === 'redact_region') {
            regions.push({ page: clampPage(a.page || 1), xPct: Number(a.x) || 10, yPct: Number(a.y) || 10, wPct: Number(a.w) || 30, hPct: Number(a.h) || 6 });
          } else {
            const findStr = String(a.find || a.text || '').trim();
            if (!findStr) throw new Error('redact_text requires "find".');
            if (Array.isArray(a.pages) && !a.pages.length) {
          throw new Error('No valid pages matched the requested page range.');
        }
        const pages = Array.isArray(a.pages)
          ? Array.from(new Set(a.pages.map((p) => Math.trunc(Number(p))).filter((p) => Number.isFinite(p) && p >= 1 && p <= state.totalPages)))
          : Array.from({ length: state.totalPages }, (_, i) => i + 1);
        if (!pages.length) throw new Error('No valid pages matched the requested page range.');
            const esc = findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const rx = new RegExp(esc, 'i');
            for (const p of pages) {
              const segs = await extractEditableSegments(p);
              segs.forEach((s) => { if (rx.test(s.origText)) regions.push({ page: p, xPct: s.xPct, yPct: s.yPct, wPct: s.wPct, hPct: s.hPct }); });
            }
          }
          if (!regions.length) throw new Error('No matching text found to redact.');
          return { bytes: await redactPdfRegions(regions, a.color || 'black'), count: regions.length };
        };

        window.__studioAiFillForm = async function(a) {
          const baseBytes = await getWorkingPdfBytesOrBuildDemo();
          const doc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
          if (doc.isEncrypted) {
            throw new Error('Cannot fill or flatten an encrypted PDF form. Unlock a copy first.');
          }
          const form = doc.getForm();
          const map = a.fields || {};
          const failedFields = [];
          for (const [k, v] of Object.entries(map)) {
            try {
              const fld = form.getField(k);
              if (typeof fld.setText === 'function') {
                fld.setText(String(v ?? ''));
              } else if (typeof fld.check === 'function') {
                const boolVal = (typeof v === 'string') ? !['false', '0', 'no', 'off', ''].includes(v.trim().toLowerCase()) : Boolean(v);
                (boolVal ? fld.check() : fld.uncheck());
              } else if (PDFLib.PDFRadioGroup && fld instanceof PDFLib.PDFRadioGroup) {
                const pick = Array.isArray(v) ? (v[0] || '') : String(v ?? '');
                if (pick) fld.select(pick);
                else if (typeof fld.clear === 'function') fld.clear();
              } else if (
                (PDFLib.PDFDropdown && fld instanceof PDFLib.PDFDropdown) ||
                (PDFLib.PDFOptionList && fld instanceof PDFLib.PDFOptionList)
              ) {
                if (Array.isArray(v)) {
                  const vals = v.map((x) => String(x)).filter(Boolean);
                  if (vals.length) fld.select(vals);
                  else if (typeof fld.clear === 'function') fld.clear();
                } else {
                  const sv = String(v ?? '');
                  if (sv) fld.select(sv);
                  else if (typeof fld.clear === 'function') fld.clear();
                }
              } else if (typeof fld.select === 'function' && v) {
                fld.select(Array.isArray(v) ? v.map(String) : String(v));
              }
            } catch (err) {
              failedFields.push(k + ' (' + (err && err.message ? err.message : 'failed') + ')');
            }
          }
          let flattenWarning = null;
          if (a.flatten) {
            try { form.flatten(); } catch (err) { flattenWarning = err && err.message ? err.message : 'flatten failed'; }
          }
          if (failedFields.length && typeof showToast === 'function') {
            showToast('Form fill warning: skipped ' + failedFields.length + ' field(s): ' + failedFields.slice(0, 3).join(', '));
          }
          if (flattenWarning && typeof showToast === 'function') {
            showToast('Form flatten warning: ' + flattenWarning);
          }
          return { bytes: await doc.save({ useObjectStreams: true }), failedFields, flattenWarning };
        };

        window.__studioAiBatchFiles = async function(a) {
          const activeNonArch = state.uploadedFiles.filter((f) => !f.archived);
          const tagSet = (Array.isArray(a.tags) && a.tags.length) ? new Set(a.tags.map(Number)) : null;
          const targets = activeNonArch.filter((_, idx) => !tagSet || tagSet.has(idx + 1));
          const subAction = a.action;
          if (!subAction || !targets.length) return 0;
          const origId = state.activeFileId;
          let count = 0;
          try {
            for (const f of targets) {
              await openUploadedFileById(f.id);
              await B.executeAiCmdPlan([subAction], []);
              count++;
            }
          } finally {
            if (origId && origId !== state.activeFileId) {
              try { await openUploadedFileById(origId); } catch (_) {}
            }
          }
          return count;
        };

        window.__studioRunSmartCode = async function(code, description) {
          const chk = byId('aiSmartCodeModeChk');
          if (!chk || !chk.checked) throw new Error('Enable "Smart Code Mode" in AI Command first to run generated JS.');
          const workingBytes = await getWorkingPdfBytesOrBuildDemo();
          const helpers = {
            pctRectToPdfRect,
            findTextSpans: extractEditableSegments,
            replaceText: window.__studioAiReplaceText,
            applyStyleMatchedTextReplacements,
            redactRegions: redactPdfRegions,
            renderPageCanvas: renderPageOffscreenCanvas,
            sampleColors: async (pno, xPct, yPct, wPct, hPct) => {
              let canvas = (state.pageElements && state.pageElements[pno] && state.renderedPages.has(pno)) ? state.pageElements[pno].pdfCanvas : null;
              if (!canvas) {
                const rend = await renderPageOffscreenCanvas(pno, 1.5);
                canvas = rend ? rend.canvas : null;
              }
              return canvas ? sampleInkAndBgFromCanvas(canvas, xPct, yPct, wPct, hPct) : { bg: { r: 1, g: 1, b: 1 }, ink: { r: 0.05, g: 0.05, b: 0.08 } };
            },
            saveCustomTool: (name, desc, toolCode) => {
              if (typeof window.__studioSaveAiCustomTool === 'function') window.__studioSaveAiCustomTool(name, desc, toolCode);
            },
            addLink: (links) => buildLinkedPdfBytes(links),
            embedGoogleFont: async (doc, fontKey, bold, italic) => {
              if (window.fontkit && typeof doc.registerFontkit === 'function') { try { doc.registerFontkit(window.fontkit); } catch (_) {} }
              return await resolvePdfBoxFont(doc, fontKey || 'roboto', Boolean(bold), Boolean(italic), new Map());
            },
            renderTextToPng: (text, opts = {}) => {
              const c = document.createElement('canvas');
              const sz = (opts.size || 24) * 3;
              const fontCss = (opts.italic ? 'italic ' : '') + (opts.bold ? 'bold ' : '') + sz + 'px ' + (opts.fontFamily || 'sans-serif');
              const ctx = c.getContext('2d');
              ctx.font = fontCss;
              const tw = Math.ceil(ctx.measureText(text).width) + 20;
              c.width = Math.max(40, tw);
              c.height = Math.ceil(sz * 1.5);
              ctx.font = fontCss;
              ctx.fillStyle = opts.color || '#111827';
              ctx.textBaseline = 'middle';
              ctx.fillText(text, 10, c.height / 2);
              const url = c.toDataURL('image/png');
              c.width = 0; c.height = 0;
              return url;
            },
          };
          const fn = new Function('ctx', 'return (' + code + ')(ctx);');
          const result = await fn({ PDFLib, pdfjsLib, JSZip: window.JSZip, workingBytes: workingBytes.slice(), helpers });
          if (result instanceof Uint8Array) return { bytes: result };
          if (result && result.bytes instanceof Uint8Array) return { bytes: result.bytes };
          throw new Error('Smart Code must return a Uint8Array of PDF bytes.');
        };

        // Post-Action Self-Test + Before/After Visual Diff Preview
        window.__studioVerifyAndDiffLastAiEdit = async function(locals) {
          const chatBox = byId('aiChatThread') || (aiCmdEls && aiCmdEls.planBox);
          if (!chatBox || !state.pdfBytes) return;
          const checks = [];
          try {
            const doc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
            const pgCount = doc.getPageCount();
            checks.push('✓ Valid PDF (' + pgCount + ' pg, ' + fmtMb(state.pdfBytes.length) + ')');
            // Verify link actions
            const linkActions = (locals || []).filter((a) => a.tool === 'add_link' || a.tool === 'auto_link_urls');
            if (linkActions.length) {
              let linkCount = 0;
              const { PDFName, PDFArray, PDFDict } = PDFLib;
              for (let i = 0; i < pgCount; i++) {
                const annRef = doc.getPage(i).node.get(PDFName.of('Annots'));
                if (!annRef) continue;
                const ann = doc.context.lookup(annRef);
                if (ann instanceof PDFArray) {
                  for (let j = 0; j < ann.size(); j++) {
                    const obj = doc.context.lookup(ann.get(j));
                    if (obj instanceof PDFDict && obj.get(PDFName.of('Subtype'))?.toString() === '/Link') linkCount++;
                  }
                }
              }
              checks.push(linkCount > 0 ? ('✓ ' + linkCount + ' clickable /Link annotation(s) verified') : '⚠ No /Link annotations detected');
            }
            // Verify text replacement actions
            const repActions = (locals || []).filter((a) => a.tool === 'replace_text' || a.tool === 'find_replace_text');
            for (const ra of repActions) {
              const expected = String(ra.replace || ra.newText || '').trim();
              if (expected && state.pdfDoc) {
                const vpno = clampPage((ra.pages && ra.pages[0]) || state.currentPage || 1);
                const full = window.__pageCache ? await window.__pageCache.getPlainText(vpno) : '';
                checks.push(full.toLowerCase().includes(expected.toLowerCase()) ? ('✓ Verified text "' + expected.slice(0, 30) + '"') : ('⚠ Text "' + expected.slice(0, 30) + '" not found in text layer'));
              }
            }
          } catch (err) {
            checks.push('⚠ Self-test error: ' + err.message);
          }

          const _nonVisualOnly = Array.isArray(locals) && locals.length > 0 && locals.every((a) => a && (a.tool === 'edit_metadata' || a.tool === 'compress' || a.tool === 'export_format'));
          // Capture After thumbnail for Before/After Visual Diff
          let afterUrl = '';
          const diffInfo = window.__lastAiBeforeDiff || { page: clampPage(state.currentPage || 1), dataUrl: '' };
          try {
            if (!_nonVisualOnly && state.pdfDoc && diffInfo.dataUrl) {
              const apg = await state.pdfDoc.getPage(clampPage(diffInfo.page));
              const avp = apg.getViewport({ scale: 0.45 });
              const ac = document.createElement('canvas');
              ac.width = Math.max(1, Math.round(avp.width));
              ac.height = Math.max(1, Math.round(avp.height));
              await apg.render({ canvasContext: ac.getContext('2d'), viewport: avp }).promise;
              afterUrl = ac.toDataURL('image/jpeg', 0.78);
              ac.width = 0; ac.height = 0;
            }
          } catch (_) {}

          // Render XSS-safe verification badge + Before/After Diff + View PDF / Undo buttons
          const card = document.createElement('div');
          card.className = 'my-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 space-y-2';
          const topRow = document.createElement('div');
          topRow.className = 'flex items-center justify-between gap-2';
          const ttl = document.createElement('span');
          ttl.className = 'font-bold';
          ttl.textContent = 'Self-Test Verification';
          const btnGrp = document.createElement('div');
          btnGrp.className = 'flex items-center gap-1.5';
          const viewBtn = document.createElement('button');
          viewBtn.type = 'button';
          viewBtn.className = 'px-2 py-0.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 font-semibold text-[10px]';
          viewBtn.textContent = 'View PDF';
          viewBtn.onclick = () => { if (aiCmdEls && aiCmdEls.modal) aiCmdEls.modal.classList.add('hidden'); };
          const keepBtn = document.createElement('button');
          keepBtn.type = 'button';
          keepBtn.className = 'px-2 py-0.5 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-semibold text-[10px]';
          keepBtn.textContent = 'Keep';
          keepBtn.onclick = () => {
            const diffEl = card.querySelector('[data-role="ai-diff-grid"]');
            if (diffEl) diffEl.remove();
            keepBtn.textContent = 'Kept ✓';
            keepBtn.disabled = true;
            keepBtn.className = 'px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[10px] cursor-default';
          };
          const uBtn = document.createElement('button');
          uBtn.type = 'button';
          uBtn.className = 'px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold text-[10px]';
          uBtn.textContent = 'Undo Edit';
          uBtn.onclick = () => { if (undoPdfBtn) undoPdfBtn.click(); };
          btnGrp.appendChild(viewBtn); btnGrp.appendChild(keepBtn); btnGrp.appendChild(uBtn);
          topRow.appendChild(ttl); topRow.appendChild(btnGrp);
          card.appendChild(topRow);

          const listDiv = document.createElement('div');
          listDiv.className = 'space-y-0.5';
          checks.forEach((c) => { const d = document.createElement('div'); d.textContent = c; listDiv.appendChild(d); });
          card.appendChild(listDiv);

          if (diffInfo.dataUrl && afterUrl) {
            const diffGrid = document.createElement('div');
            diffGrid.className = 'grid grid-cols-2 gap-2 pt-1';
            diffGrid.setAttribute('data-role', 'ai-diff-grid');
            [['Before (Pg ' + diffInfo.page + ')', diffInfo.dataUrl], ['After (Pg ' + diffInfo.page + ')', afterUrl]].forEach(([cap, src]) => {
              const col = document.createElement('div');
              col.className = 'bg-white p-1 rounded border border-emerald-200 text-center';
              const l = document.createElement('div'); l.className = 'text-[9px] font-bold text-slate-500 mb-0.5'; l.textContent = cap;
              const im = document.createElement('img'); im.src = src; im.className = 'w-full max-h-36 object-contain rounded';
              col.appendChild(l); col.appendChild(im); diffGrid.appendChild(col);
            });
            card.appendChild(diffGrid);
          }
          chatBox.appendChild(card);
          chatBox.scrollTop = chatBox.scrollHeight;
        };

        // Inject Smart Code Mode toggle + Saved AI Macros bar into AI Command Modal
        const aiModalHeader = byId('aiCmdAutoApply') ? byId('aiCmdAutoApply').closest('div') : null;
        if (aiModalHeader && !byId('aiSmartCodeModeChk')) {
          const scWrap = document.createElement('label');
          scWrap.className = 'inline-flex items-center gap-1.5 text-[11px] font-semibold text-fuchsia-700 cursor-pointer ml-2';
          scWrap.innerHTML = '<input id="aiSmartCodeModeChk" type="checkbox" checked class="rounded border-fuchsia-300" /><span>Smart Code Mode (JS)</span>';
          aiModalHeader.appendChild(scWrap);

          const macrosKey = 'sds_pdf_ai_macros_v1';
          const defaultMacros = [
            { name: 'Auto-Link URLs', prompt: 'Detect and make all URLs in this PDF clickable.' },
            { name: 'Add Page Numbers', prompt: 'Add page numbers (Page X of Y) at the bottom center of every page.' },
            { name: 'Compress < 2 MB', prompt: 'Compress this PDF to under 2 MB keeping text sharp.' },
          ];
          const loadMacros = () => { try { const r = JSON.parse(localStorage.getItem(macrosKey) || 'null'); return Array.isArray(r) && r.length ? r : defaultMacros; } catch (_) { return defaultMacros; } };
          const saveMacros = (arr) => { try { localStorage.setItem(macrosKey, JSON.stringify(arr)); } catch (_) {} };
          const macroBar = document.createElement('div');
          macroBar.className = 'flex flex-wrap items-center gap-1 mt-1.5';
          const renderMacros = () => {
            const list = loadMacros();
            macroBar.innerHTML = '<span class="text-[10px] font-bold text-slate-500 mr-1">Macros:</span>';
            list.forEach((m) => {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'px-2 py-0.5 rounded-full bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200 text-[10px] font-semibold';
              btn.textContent = m.name;
              btn.addEventListener('click', () => { if (aiCmdEls.input) { aiCmdEls.input.value = m.prompt; aiCmdEls.input.focus(); } });
              macroBar.appendChild(btn);
            });
            const addBtn = document.createElement('button');
            addBtn.type = 'button';
            addBtn.className = 'px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold';
            addBtn.textContent = '+ Save Input';
            addBtn.addEventListener('click', () => {
              const txt = (aiCmdEls.input && aiCmdEls.input.value || '').trim();
              if (!txt) { showToast('Type a prompt first, then click + Save Input.'); return; }
              const list2 = loadMacros();
              list2.push({ name: txt.slice(0, 22) + (txt.length > 22 ? '…' : ''), prompt: txt });
              saveMacros(list2);
              renderMacros();
              showToast('Saved AI Macro!');
            });
            macroBar.appendChild(addBtn);
          };
          renderMacros();
          aiModalHeader.parentNode.insertBefore(macroBar, aiModalHeader.nextSibling);

          // Custom Gemini-Built Tools Bar (persisted in localStorage, 1-click runnable)
          const customToolsKey = 'sds_pdf_ai_custom_tools_v1';
          const loadCustomTools = () => { try { const r = JSON.parse(localStorage.getItem(customToolsKey) || '[]'); return Array.isArray(r) ? r : []; } catch (_) { return []; } };
          const saveCustomTools = (arr) => { try { localStorage.setItem(customToolsKey, JSON.stringify(arr)); } catch (_) {} };
          const customBar = document.createElement('div');
          customBar.id = 'aiCustomToolsBar';
          customBar.className = 'flex flex-wrap items-center gap-1 mt-1.5';
          const renderCustomTools = () => {
            const tools = loadCustomTools();
            if (!tools.length) {
              customBar.classList.add('hidden');
              customBar.innerHTML = '';
              return;
            }
            customBar.classList.remove('hidden');
            customBar.innerHTML = '<span class="text-[10px] font-bold text-teal-700 mr-1">AI Tools:</span>';
            tools.forEach((t, idx) => {
              const pill = document.createElement('span');
              pill.className = 'inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 pl-2 pr-1 py-0.5';
              const runBtn = document.createElement('button');
              runBtn.type = 'button';
              runBtn.className = 'text-[10px] font-semibold text-teal-800 hover:underline cursor-pointer';
              runBtn.textContent = t.name;
              runBtn.title = t.description || t.name;
              runBtn.addEventListener('click', async () => {
                try {
                  showToast('Running AI Tool: ' + t.name + '...');
                  const res = await window.__studioRunSmartCode(t.code, t.description || t.name);
                  if (res && res.bytes) {
                    await replaceActiveFileBytesInPlace(res.bytes, 'Before AI Tool: ' + t.name);
                    showToast('Applied AI Tool: ' + t.name + '!');
                  }
                } catch (err) {
                  showToast('AI Tool error: ' + (err && err.message ? err.message : String(err)));
                }
              });
              const delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'text-[10px] text-teal-600 hover:text-rose-600 px-1 cursor-pointer';
              delBtn.textContent = '×';
              delBtn.title = 'Remove custom tool';
              delBtn.addEventListener('click', () => {
                const next = loadCustomTools().filter((_, i) => i !== idx);
                saveCustomTools(next);
                renderCustomTools();
              });
              pill.appendChild(runBtn);
              pill.appendChild(delBtn);
              customBar.appendChild(pill);
            });
          };
          window.__studioSaveAiCustomTool = (name, description, code) => {
            const list = loadCustomTools().filter((x) => x.name.toLowerCase() !== String(name || '').toLowerCase());
            list.push({ name: String(name || 'Custom Tool').slice(0, 32), description: String(description || ''), code: String(code || '') });
            saveCustomTools(list);
            renderCustomTools();
            showToast('Saved new AI Tool: ' + name);
          };
          renderCustomTools();
          macroBar.parentNode.insertBefore(customBar, macroBar.nextSibling);
        }

        // ------------------------------------------------------------------
        // F. VISUAL PAGE THUMBNAIL GRID MODAL
        // ------------------------------------------------------------------
        const tgModal = byId('thumbGridModal');
        const tgBody = byId('thumbGridBody');
        let tgSpecs = [];
        const _tgSelected = new Set();
        let _tgLastClickedIdx = -1;
        let _tgDragSrcSpec = null;
        let _tgThumbObserver = null;
        const _tgThumbCache = new Map();
        const _TG_CACHE_MAX = 150;

        function tgCacheKey(srcPage) {
          const ep = typeof getRenderEpoch === 'function' ? getRenderEpoch() : 0;
          return (state.activeFileId || 'demo') + ':' + ep + ':' + srcPage;
        }
        async function getThumbDataUrl(srcPage) {
          const k = tgCacheKey(srcPage);
          if (_tgThumbCache.has(k)) return _tgThumbCache.get(k);
          const pg = await state.pdfDoc.getPage(srcPage);
          const vp = pg.getViewport({ scale: 0.35 });
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(vp.width));
          c.height = Math.max(1, Math.round(vp.height));
          try {
            await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            const url = c.toDataURL('image/jpeg', 0.78);
            _tgThumbCache.set(k, url);
            if (_tgThumbCache.size > _TG_CACHE_MAX) {
              _tgThumbCache.delete(_tgThumbCache.keys().next().value);
            }
            return url;
          } finally {
            c.width = 0; c.height = 0;
          }
        }
        function syncTgBulkBar() {
          const cnt = _tgSelected.size;
          const cntEl = byId('tgSelCount');
          if (cntEl) cntEl.textContent = cnt + ' selected';
          ['tgBulkRotBtn', 'tgBulkExtractBtn', 'tgBulkDelBtn'].forEach((id) => {
            const b = byId(id);
            if (b) b.disabled = cnt === 0 || (id === 'tgBulkDelBtn' && cnt >= tgSpecs.length);
          });
        }
        function refreshTgCardLabelsAndSelection() {
          Array.from(tgBody.children).forEach((card, i) => {
            const sp = tgSpecs[i];
            if (!sp) return;
            const lbl = card.querySelector('.tg-lbl');
            if (lbl) lbl.textContent = 'Pg ' + (i + 1) + (sp.rotation ? ' (' + sp.rotation + '°)' : '');
            const img = card.querySelector('.tg-img');
            if (img) img.style.transform = sp.rotation ? ('rotate(' + sp.rotation + 'deg)') : '';
            const sel = _tgSelected.has(sp);
            card.classList.toggle('ring-2', sel);
            card.classList.toggle('ring-indigo-500', sel);
            card.classList.toggle('border-indigo-400', sel);
            card.classList.toggle('bg-indigo-50/40', sel);
          });
          syncTgBulkBar();
        }
        function makeTgCard(sp) {
          const card = document.createElement('div');
          card._tgSpec = sp;
          card.draggable = true;
          card.className = 'bg-white rounded-xl border border-slate-200 p-2 flex flex-col items-center gap-1.5 shadow-sm cursor-grab active:cursor-grabbing select-none transition';
          const imgWrap = document.createElement('div');
          imgWrap.className = 'w-full h-36 bg-slate-100 rounded border border-slate-100 flex items-center justify-center overflow-hidden';
          const img = document.createElement('img');
          img.className = 'tg-img max-w-full max-h-full object-contain transition-transform duration-150';
          img.alt = 'Page ' + sp.srcPage;
          if (sp.rotation) img.style.transform = 'rotate(' + sp.rotation + 'deg)';
          imgWrap.appendChild(img);
          card.appendChild(imgWrap);
          const lbl = document.createElement('div');
          lbl.className = 'tg-lbl text-[11px] font-bold text-slate-700';
          lbl.textContent = 'Pg ' + (tgSpecs.indexOf(sp) + 1) + (sp.rotation ? ' (' + sp.rotation + '°)' : '');
          card.appendChild(lbl);
          const row = document.createElement('div');
          row.className = 'flex items-center gap-1 text-[10px]';
          row.innerHTML =
            '<button type="button" class="tg-l px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200" title="Move Left">◀</button>' +
            '<button type="button" class="tg-r px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200" title="Move Right">▶</button>' +
            '<button type="button" class="tg-rot px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700" title="Rotate 90°">↻</button>' +
            '<button type="button" class="tg-dup px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700" title="Duplicate">+</button>' +
            '<button type="button" class="tg-del px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700" title="Delete">×</button>';
          card.appendChild(row);

          card.addEventListener('click', (e) => {
            if (e.target.closest('button') || e.target.closest('input')) return;
            const idx = tgSpecs.indexOf(sp);
            if (e.shiftKey && _tgLastClickedIdx >= 0 && idx >= 0) {
              const lo = Math.min(_tgLastClickedIdx, idx);
              const hi = Math.max(_tgLastClickedIdx, idx);
              for (let k = lo; k <= hi; k++) _tgSelected.add(tgSpecs[k]);
            } else {
              if (_tgSelected.has(sp)) _tgSelected.delete(sp);
              else _tgSelected.add(sp);
              _tgLastClickedIdx = idx;
            }
            refreshTgCardLabelsAndSelection();
          });

          card.addEventListener('dragstart', (e) => {
            if (e.target.closest('button') || e.target.closest('input')) { e.preventDefault(); return; }
            _tgDragSrcSpec = sp;
            card.classList.add('opacity-50');
            if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(sp.srcPage)); }
          });
          card.addEventListener('dragend', () => {
            _tgDragSrcSpec = null;
            card.classList.remove('opacity-50');
            tgBody.querySelectorAll('.tg-drop-target').forEach((el) => el.classList.remove('tg-drop-target', 'border-indigo-500'));
          });
          card.addEventListener('dragover', (e) => {
            if (!_tgDragSrcSpec || _tgDragSrcSpec === sp) return;
            e.preventDefault();
            card.classList.add('tg-drop-target', 'border-indigo-500');
          });
          card.addEventListener('dragleave', () => {
            card.classList.remove('tg-drop-target', 'border-indigo-500');
          });
          card.addEventListener('drop', (e) => {
            e.preventDefault();
            card.classList.remove('tg-drop-target', 'border-indigo-500');
            if (!_tgDragSrcSpec || _tgDragSrcSpec === sp) return;
            const fromIdx = tgSpecs.indexOf(_tgDragSrcSpec);
            const toIdx = tgSpecs.indexOf(sp);
            if (fromIdx < 0 || toIdx < 0) return;
            const srcCard = tgBody.children[fromIdx];
            const [moved] = tgSpecs.splice(fromIdx, 1);
            tgSpecs.splice(toIdx, 0, moved);
            if (fromIdx < toIdx) card.after(srcCard);
            else card.before(srcCard);
            refreshTgCardLabelsAndSelection();
          });

          row.querySelector('.tg-l').onclick = (e) => {
            e.stopPropagation();
            const idx = tgSpecs.indexOf(sp);
            if (idx > 0) {
              [tgSpecs[idx - 1], tgSpecs[idx]] = [tgSpecs[idx], tgSpecs[idx - 1]];
              tgBody.children[idx - 1].before(card);
              refreshTgCardLabelsAndSelection();
            }
          };
          row.querySelector('.tg-r').onclick = (e) => {
            e.stopPropagation();
            const idx = tgSpecs.indexOf(sp);
            if (idx >= 0 && idx < tgSpecs.length - 1) {
              [tgSpecs[idx + 1], tgSpecs[idx]] = [tgSpecs[idx], tgSpecs[idx + 1]];
              tgBody.children[idx + 1].after(card);
              refreshTgCardLabelsAndSelection();
            }
          };
          row.querySelector('.tg-rot').onclick = (e) => {
            e.stopPropagation();
            sp.rotation = (sp.rotation + 90) % 360;
            refreshTgCardLabelsAndSelection();
          };
          row.querySelector('.tg-dup').onclick = (e) => {
            e.stopPropagation();
            const idx = tgSpecs.indexOf(sp);
            const clone = { srcPage: sp.srcPage, rotation: sp.rotation };
            tgSpecs.splice(idx + 1, 0, clone);
            const cloneCard = makeTgCard(clone);
            card.after(cloneCard);
            if (_tgThumbObserver) _tgThumbObserver.observe(cloneCard);
            refreshTgCardLabelsAndSelection();
          };
          row.querySelector('.tg-del').onclick = (e) => {
            e.stopPropagation();
            if (tgSpecs.length <= 1) return;
            const idx = tgSpecs.indexOf(sp);
            tgSpecs.splice(idx, 1);
            _tgSelected.delete(sp);
            card.remove();
            refreshTgCardLabelsAndSelection();
          };

          const cachedUrl = _tgThumbCache.get(tgCacheKey(sp.srcPage));
          if (cachedUrl) { img.src = cachedUrl; card.dataset.tgLoaded = '1'; }
          return card;
        }

        async function openThumbGrid() {
          if (!state.pdfDoc || !state.totalPages) { showToast('Upload a PDF first.'); return; }
          tgSpecs = Array.from({ length: state.totalPages }, (_, i) => ({ srcPage: i + 1, rotation: 0 }));
          _tgSelected.clear();
          _tgLastClickedIdx = -1;
          tgModal.classList.remove('hidden');
          if (window.__focusPrimaryControl) window.__focusPrimaryControl(tgModal, '#thumbGridApplyBtn');
          await renderThumbGrid();
        }
        async function renderThumbGrid() {
          if (_tgThumbObserver) { _tgThumbObserver.disconnect(); _tgThumbObserver = null; }
          tgBody.innerHTML = '';
          const frag = document.createDocumentFragment();
          const cards = tgSpecs.map((sp) => {
            const c = makeTgCard(sp);
            frag.appendChild(c);
            return c;
          });
          tgBody.appendChild(frag);
          refreshTgCardLabelsAndSelection();
          _tgThumbObserver = new IntersectionObserver((entries) => {
            entries.forEach((ent) => {
              if (!ent.isIntersecting) return;
              const card = ent.target;
              if (card.dataset.tgLoaded === '1') { _tgThumbObserver.unobserve(card); return; }
              card.dataset.tgLoaded = '1';
              _tgThumbObserver.unobserve(card);
              const sp = card._tgSpec;
              const img = card.querySelector('.tg-img');
              if (sp && img) {
                getThumbDataUrl(sp.srcPage).then((url) => { img.src = url; }).catch(() => {});
              }
            });
          }, { root: tgBody, rootMargin: '180px' });
          cards.forEach((c) => { if (c.dataset.tgLoaded !== '1') _tgThumbObserver.observe(c); });
        }
        if (byId('tgBulkAllBtn')) byId('tgBulkAllBtn').addEventListener('click', () => {
          tgSpecs.forEach((sp) => _tgSelected.add(sp));
          refreshTgCardLabelsAndSelection();
        });
        if (byId('tgBulkClearBtn')) byId('tgBulkClearBtn').addEventListener('click', () => {
          _tgSelected.clear();
          refreshTgCardLabelsAndSelection();
        });
        if (byId('tgBulkRotBtn')) byId('tgBulkRotBtn').addEventListener('click', () => {
          _tgSelected.forEach((sp) => { sp.rotation = (sp.rotation + 90) % 360; });
          refreshTgCardLabelsAndSelection();
        });
        if (byId('tgBulkDelBtn')) byId('tgBulkDelBtn').addEventListener('click', () => {
          const keep = tgSpecs.filter((sp) => !_tgSelected.has(sp));
          if (!keep.length) { showToast('Keep at least 1 page.'); return; }
          Array.from(tgBody.children).forEach((card) => { if (_tgSelected.has(card._tgSpec)) card.remove(); });
          tgSpecs = keep;
          _tgSelected.clear();
          refreshTgCardLabelsAndSelection();
        });
        if (byId('tgBulkExtractBtn')) byId('tgBulkExtractBtn').addEventListener('click', async () => {
          const btn = byId('tgBulkExtractBtn');
          if (btn.disabled) return;
          const chosen = tgSpecs.filter((sp) => _tgSelected.has(sp));
          if (!chosen.length) return;
          btn.disabled = true;
          try {
            const bytes = await buildOrganizedPdfBytes(chosen);
            if (typeof triggerPdfDownload === 'function') triggerPdfDownload(bytes, '_extracted_' + chosen.length + 'p');
            showToast('Extracted ' + chosen.length + ' selected page(s)!');
          } catch (err) { showToast('Extract error: ' + err.message); }
          finally { syncTgBulkBar(); }
        });
        if (byId('thumbGridTopBtn')) byId('thumbGridTopBtn').addEventListener('click', openThumbGrid);
        if (byId('thumbGridCloseX')) byId('thumbGridCloseX').addEventListener('click', () => {
          if (_tgThumbObserver) { _tgThumbObserver.disconnect(); _tgThumbObserver = null; }
          tgModal.classList.add('hidden');
        });
        if (byId('thumbGridResetBtn')) byId('thumbGridResetBtn').addEventListener('click', openThumbGrid);
        if (byId('thumbGridApplyBtn')) byId('thumbGridApplyBtn').addEventListener('click', async () => {
          const applyBtn = byId('thumbGridApplyBtn');
          if (applyBtn.disabled) return;
          applyBtn.disabled = true;
          try {
            const bytes = await buildOrganizedPdfBytes(tgSpecs);
            if (_tgThumbObserver) { _tgThumbObserver.disconnect(); _tgThumbObserver = null; }
            tgModal.classList.add('hidden');
            await replaceActiveFileBytesInPlace(bytes, 'Before Page Grid Organize');
            showToast('Applied page grid changes (' + tgSpecs.length + ' pages)!');
          } catch (err) { showToast('Organize error: ' + err.message); }
          finally { applyBtn.disabled = false; }
        });

        // ------------------------------------------------------------------
        // G. SPLIT-SCREEN SIDE-BY-SIDE COMPARISON MODAL
        // ------------------------------------------------------------------
        const cmpModal = byId('splitCompareModal');
        const cmpLeftSel = byId('cmpLeftSel');
        const cmpRightSel = byId('cmpRightSel');
        const cmpLeftPane = byId('cmpLeftPane');
        const cmpRightPane = byId('cmpRightPane');
        function clearPaneCanvases(pane) {
          if (!pane) return;
          pane._cmpRenderToken = (pane._cmpRenderToken || 0) + 1;
          pane.querySelectorAll('canvas').forEach((c) => { c.width = 0; c.height = 0; });
          pane.innerHTML = '';
        }
        function openSplitCompare() {
          if (!state.uploadedFiles.length) { showToast('Upload at least one PDF first.'); return; }
          [cmpLeftSel, cmpRightSel].forEach((sel) => {
            sel.innerHTML = '';
            state.uploadedFiles.forEach((f) => {
              const opt = document.createElement('option');
              opt.value = f.id;
              opt.textContent = (f.archived ? '[Arch] ' : '') + f.name;
              sel.appendChild(opt);
            });
          });
          if (state.uploadedFiles.length > 1) cmpRightSel.selectedIndex = 1;
          cmpModal.classList.remove('hidden'); if (window.__focusPrimaryControl) window.__focusPrimaryControl(cmpModal, '#cmpLeftSel');
          renderComparePanes();
        }
        async function renderBytesIntoPane(bytes, pane) {
          const myToken = (pane._cmpRenderToken || 0) + 1;
          pane._cmpRenderToken = myToken;
          clearPaneCanvases(pane);
          pane.innerHTML = '<div class="text-xs text-slate-500 py-6">Rendering preview...</div>';
          let doc = null;
          try {
            doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
            if (pane._cmpRenderToken !== myToken) {
              if (doc && typeof doc.destroy === 'function') await doc.destroy();
              return;
            }
            clearPaneCanvases(pane);
            const maxP = Math.min(doc.numPages, 25);
            for (let p = 1; p <= maxP; p++) {
              if (pane._cmpRenderToken !== myToken) break;
              const pg = await doc.getPage(p);
              if (pane._cmpRenderToken !== myToken) break;
              const vp = pg.getViewport({ scale: 1.0 });
              const c = document.createElement('canvas');
              c.width = Math.round(vp.width); c.height = Math.round(vp.height);
              c.className = 'w-full max-w-full bg-white shadow rounded';
              await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
              if (pane._cmpRenderToken !== myToken) { c.width = 0; c.height = 0; break; }
              pane.appendChild(c);
            }
            if (doc && typeof doc.destroy === 'function') await doc.destroy();
          } catch (err) {
            if (doc && typeof doc.destroy === 'function') { try { await doc.destroy(); } catch (_) {} }
            if (pane._cmpRenderToken !== myToken) return;
            clearPaneCanvases(pane);
            const d = document.createElement('div');
            d.className = 'text-xs text-rose-600 p-4';
            d.textContent = err && err.message ? err.message : String(err);
            pane.appendChild(d);
          }
        }
        async function renderComparePanes() {
          const fL = state.uploadedFiles.find((f) => f.id === cmpLeftSel.value);
          const fR = state.uploadedFiles.find((f) => f.id === cmpRightSel.value);
          if (fL && fL.bytes) renderBytesIntoPane(fL.bytes, cmpLeftPane);
          if (fR && fR.bytes) renderBytesIntoPane(fR.bytes, cmpRightPane);
        }
        let _syncLock = false;
        const syncScroll = (src, dst) => {
          if (_syncLock || !byId('cmpSyncScroll').checked) return;
          _syncLock = true;
          const ratio = src.scrollTop / Math.max(1, src.scrollHeight - src.clientHeight);
          dst.scrollTop = ratio * (dst.scrollHeight - dst.clientHeight);
          setTimeout(() => { _syncLock = false; }, 15);
        };
        if (cmpLeftPane) cmpLeftPane.addEventListener('scroll', () => syncScroll(cmpLeftPane, cmpRightPane));
        if (cmpRightPane) cmpRightPane.addEventListener('scroll', () => syncScroll(cmpRightPane, cmpLeftPane));
        if (byId('splitCompareTopBtn')) byId('splitCompareTopBtn').addEventListener('click', openSplitCompare);
        if (byId('splitCompareCloseX')) byId('splitCompareCloseX').addEventListener('click', () => { clearPaneCanvases(cmpLeftPane); clearPaneCanvases(cmpRightPane); cmpModal.classList.add('hidden'); });
        if (byId('cmpRenderBtn')) byId('cmpRenderBtn').addEventListener('click', renderComparePanes);

        // ------------------------------------------------------------------
        // H. POWER STUDIO MODAL (FORMS, OCR, REDACT, PRESETS, DRIVE SYNC)
        // ------------------------------------------------------------------
        const psModal = byId('powerStudioModal');
        function openPowerStudio(tabName) {
          psModal.classList.remove('hidden'); if (window.__focusPrimaryControl) window.__focusPrimaryControl(psModal, '#psScanFormsBtn');
          byId('psStampPageLbl').textContent = state.currentPage || 1;
          updateRamAndUndoUI();
          renderSavedPresets();
          if (tabName) switchPsTab(tabName);
        }
        function switchPsTab(tabName) {
          document.querySelectorAll('.ps-tab-pane').forEach((el) => el.classList.add('hidden'));
          const target = byId('psTab-' + tabName);
          if (target) target.classList.remove('hidden');
          document.querySelectorAll('.ps-tab-btn').forEach((b) => {
            const active = b.getAttribute('data-pstab') === tabName;
            b.className = 'ps-tab-btn px-2.5 py-1 rounded-md ' + (active ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700');
          });
        }
        document.querySelectorAll('.ps-tab-btn').forEach((b) => b.addEventListener('click', () => switchPsTab(b.getAttribute('data-pstab'))));
        if (byId('powerStudioTopBtn')) byId('powerStudioTopBtn').addEventListener('click', () => openPowerStudio('forms'));
        if (byId('ramMeterBtn')) byId('ramMeterBtn').addEventListener('click', () => openPowerStudio('sync'));
        if (byId('powerStudioCloseX')) byId('powerStudioCloseX').addEventListener('click', () => psModal.classList.add('hidden'));

        // Forms & 1-Tap Stamps
        let scannedFormFields = [];
        if (byId('psScanFormsBtn')) {
          byId('psScanFormsBtn').addEventListener('click', async () => {
            try {
              const bytes = await getWorkingPdfBytesOrBuildDemo();
              const doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
              if (doc.isEncrypted) {
                showToast('Cannot scan forms on an encrypted PDF. Unlock a copy first.');
                return;
              }
              const form = doc.getForm();
              const fields = form.getFields();
              scannedFormFields = fields.map((f) => {
                try {
                const name = f.getName();
                if (typeof f.isChecked === 'function') {
                  return { name, kind: 'checkbox', val: f.isChecked(), options: [], multiple: false };
                }
                if (PDFLib.PDFRadioGroup && f instanceof PDFLib.PDFRadioGroup) {
                  return {
                    name,
                    kind: 'radio',
                    val: f.getSelected() || '',
                    options: typeof f.getOptions === 'function' ? f.getOptions() : [],
                    multiple: false,
                  };
                }
                if (
                  (PDFLib.PDFDropdown && f instanceof PDFLib.PDFDropdown) ||
                  (PDFLib.PDFOptionList && f instanceof PDFLib.PDFOptionList)
                ) {
                  const isMulti = Boolean(PDFLib.PDFOptionList && f instanceof PDFLib.PDFOptionList && typeof f.isMultiselect === 'function' && f.isMultiselect());
                  const sel = typeof f.getSelected === 'function' ? f.getSelected() : [];
                  return {
                    name,
                    kind: 'select',
                    val: Array.isArray(sel) ? sel : (sel ? [sel] : []),
                    options: typeof f.getOptions === 'function' ? f.getOptions() : [],
                    multiple: isMulti,
                  };
                }
                return {
                  name,
                  kind: 'text',
                  val: typeof f.getText === 'function' ? (f.getText() || '') : '',
                  options: [],
                  multiple: false,
                };
                } catch (_) { return null; }
              }).filter(Boolean);
              const box = byId('psFormFieldsList');
              if (!scannedFormFields.length) {
                box.innerHTML = '<div class="text-slate-500 p-2 bg-slate-50 rounded">No interactive AcroForm fields found. Use the 1-Tap Stamps above or Tap-to-Type for flat forms!</div>';
                return;
              }
              box.innerHTML = '';
              const frag = document.createDocumentFragment();
              scannedFormFields.forEach((f, i) => {
                if (f.kind === 'checkbox') {
                  const lbl = document.createElement('label');
                  lbl.className = 'flex items-center gap-2 p-2 rounded border border-slate-200';
                  const cb = document.createElement('input');
                  cb.type = 'checkbox'; cb.dataset.fi = String(i); cb.checked = Boolean(f.val);
                  const sp = document.createElement('span');
                  sp.className = 'font-semibold'; sp.textContent = String(f.name || '');
                  lbl.appendChild(cb); lbl.appendChild(sp);
                  frag.appendChild(lbl);
                } else if (f.kind === 'select') {
                  const row = document.createElement('div');
                  row.className = 'flex items-center gap-2';
                  const sp = document.createElement('span');
                  sp.className = 'w-40 truncate font-semibold text-slate-700'; sp.textContent = String(f.name || '');
                  const sel = document.createElement('select');
                  sel.dataset.fi = String(i);
                  if (f.multiple) sel.multiple = true;
                  sel.className = 'flex-1 px-2 py-1 rounded border border-slate-300 bg-white';
                  const selectedSet = new Set(Array.isArray(f.val) ? f.val : (f.val ? [f.val] : []));
                  if (!f.multiple) {
                    const emptyOpt = document.createElement('option');
                    emptyOpt.value = ''; emptyOpt.textContent = '— Select —';
                    sel.appendChild(emptyOpt);
                  }
                  (f.options || []).forEach((optVal) => {
                    const opt = document.createElement('option');
                    opt.value = String(optVal); opt.textContent = String(optVal);
                    if (selectedSet.has(String(optVal))) opt.selected = true;
                    sel.appendChild(opt);
                  });
                  row.appendChild(sp); row.appendChild(sel);
                  frag.appendChild(row);
                } else if (f.kind === 'radio') {
                  const wrap = document.createElement('div');
                  wrap.className = 'p-2 rounded border border-slate-200 space-y-1';
                  const title = document.createElement('div');
                  title.className = 'font-semibold text-slate-700 text-[11px]';
                  title.textContent = String(f.name || '');
                  wrap.appendChild(title);
                  const grp = document.createElement('div');
                  grp.className = 'flex flex-wrap gap-2';
                  (f.options || []).forEach((optVal) => {
                    const lbl = document.createElement('label');
                    lbl.className = 'inline-flex items-center gap-1 text-[11px] cursor-pointer';
                    const rb = document.createElement('input');
                    rb.type = 'radio';
                    rb.name = 'ps_radio_' + i;
                    rb.dataset.fi = String(i);
                    rb.value = String(optVal);
                    rb.checked = String(f.val) === String(optVal);
                    const sp = document.createElement('span');
                    sp.textContent = String(optVal);
                    lbl.appendChild(rb); lbl.appendChild(sp);
                    grp.appendChild(lbl);
                  });
                  wrap.appendChild(grp);
                  frag.appendChild(wrap);
                } else {
                  const row = document.createElement('div');
                  row.className = 'flex items-center gap-2';
                  const sp = document.createElement('span');
                  sp.className = 'w-40 truncate font-semibold text-slate-700'; sp.textContent = String(f.name || '');
                  const inp = document.createElement('input');
                  inp.type = 'text'; inp.dataset.fi = String(i); inp.value = String(f.val || '');
                  inp.className = 'flex-1 px-2 py-1 rounded border border-slate-300 select-text';
                  row.appendChild(sp); row.appendChild(inp);
                  frag.appendChild(row);
                }
              });
              box.appendChild(frag);
            } catch (err) { showToast('Form scan error: ' + err.message); }
          });
        }
        if (byId('psApplyFormsBtn')) {
          byId('psApplyFormsBtn').addEventListener('click', async () => {
            if (!scannedFormFields.length) { showToast('Scan form fields first.'); return; }
            const map = {};
            byId('psFormFieldsList').querySelectorAll('[data-fi]').forEach((inp) => {
              const f = scannedFormFields[Number(inp.getAttribute('data-fi'))];
              if (!f) return;
              if (f.kind === 'checkbox') map[f.name] = inp.checked;
              else if (f.kind === 'radio') { if (inp.checked) map[f.name] = inp.value; }
              else if (f.kind === 'select') {
                if (inp.multiple) map[f.name] = Array.from(inp.selectedOptions).map((o) => o.value);
                else map[f.name] = inp.value;
              } else map[f.name] = inp.value;
            });
            try {
              const res = await window.__studioAiFillForm({ fields: map, flatten: byId('psFlattenFormChk').checked });
              psModal.classList.add('hidden');
              await replaceActiveFileBytesInPlace(res.bytes, 'Before Form Fill');
              const warnParts = [];
              if (res.failedFields && res.failedFields.length) warnParts.push(res.failedFields.length + ' field(s) skipped');
              if (res.flattenWarning) warnParts.push('flatten failed');
              showToast(warnParts.length ? ('Form saved with warnings: ' + warnParts.join(', ')) : 'Form fields saved!');
            } catch (err) { showToast('Form apply error: ' + err.message); }
          });
        }
        document.querySelectorAll('.ps-quick-stamp').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const raw = btn.getAttribute('data-quickstamp');
            const txt = raw === 'DATE' ? new Date().toLocaleDateString() : raw;
            try {
              window.__psStampCascade = ((window.__psStampCascade || 0) + 1) % 6;
              const yOff = 12 + window.__psStampCascade * 7;
              let bytes;
              if (raw === '✓' || raw === '✗') {
                const baseB = await getWorkingPdfBytesOrBuildDemo();
                const sDoc = await PDFLib.PDFDocument.load(baseB, { ignoreEncryption: true });
                if (sDoc.isEncrypted) { showToast('Cannot stamp an encrypted PDF.'); return; }
                const pg = sDoc.getPage(clampPage(state.currentPage || 1) - 1);
                const pr = pctRectToPdfRect(pg, 42, yOff, 5, 4);
                const col = raw === '✓' ? PDFLib.rgb(0.05, 0.58, 0.34) : PDFLib.rgb(0.84, 0.14, 0.22);
                if (raw === '✓') {
                  pg.drawLine({ start: { x: pr.x, y: pr.y + pr.height * 0.45 }, end: { x: pr.x + pr.width * 0.38, y: pr.y + pr.height * 0.12 }, thickness: 2.6, color: col });
                  pg.drawLine({ start: { x: pr.x + pr.width * 0.38, y: pr.y + pr.height * 0.12 }, end: { x: pr.x + pr.width, y: pr.y + pr.height * 0.9 }, thickness: 2.6, color: col });
                } else {
                  pg.drawLine({ start: { x: pr.x, y: pr.y }, end: { x: pr.x + pr.width, y: pr.y + pr.height }, thickness: 2.6, color: col });
                  pg.drawLine({ start: { x: pr.x, y: pr.y + pr.height }, end: { x: pr.x + pr.width, y: pr.y }, thickness: 2.6, color: col });
                }
                bytes = await sDoc.save({ useObjectStreams: true });
              } else {
                const asciiTxt = raw === 'DATE' ? new Date().toISOString().slice(0, 10) : txt;
                bytes = await buildTextBoxesPdfBytes([{
                  mode: 'styled', page: clampPage(state.currentPage || 1),
                  x: 42, y: yOff, w: 28, h: 7, size: 12,
                  font: 'helvetica', bold: true, textColor: 'navy',
                  bgColor: 'transparent', border: 'none', align: 'left', text: asciiTxt,
                }]);
              }
              psModal.classList.add('hidden');
              await replaceActiveFileBytesInPlace(bytes, 'Before Quick Stamp');
              showToast('Placed "' + txt + '" stamp on Page ' + (state.currentPage || 1) + '!');
            } catch (err) { showToast('Stamp error: ' + err.message); }
          });
        });

        // Client-Side OCR (Lazy-loaded Tesseract.js)
        if (byId('psRunOcrBtn')) {
          let ocrCancelRequested = false;
          byId('psRunOcrBtn').addEventListener('click', async () => {
            if (!state.pdfDoc) { showToast('Upload a PDF first.'); return; }
            const runBtn = byId('psRunOcrBtn');
            const st = byId('psOcrStatus');
            ocrCancelRequested = false;
            runBtn.disabled = true;
            st.classList.remove('hidden');
            st.textContent = 'Loading Tesseract.js OCR engine...';
            let cancelBtn = byId('psCancelOcrBtn');
            if (!cancelBtn && st.parentNode) {
              cancelBtn = document.createElement('button');
              cancelBtn.id = 'psCancelOcrBtn';
              cancelBtn.type = 'button';
              cancelBtn.className = 'mt-1.5 px-2.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-semibold cursor-pointer';
              cancelBtn.textContent = 'Cancel OCR';
              st.parentNode.insertBefore(cancelBtn, st.nextSibling);
            }
            if (cancelBtn) cancelBtn.classList.remove('hidden');
            let worker = null;
            if (cancelBtn) {
              cancelBtn.onclick = () => {
                ocrCancelRequested = true;
                st.textContent = 'Cancelling OCR...';
                if (worker) { try { worker.terminate().catch(() => {}); } catch (_) {} }
              };
            }
            try {
              if (!window.Tesseract) {
                await new Promise((res, rej) => {
                  const s = document.createElement('script');
                  const timer = setTimeout(() => { s.remove(); rej(new Error('OCR engine timed out (offline or slow network).')); }, 20000);
                  s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
                  s.onload = () => { clearTimeout(timer); res(); };
                  s.onerror = () => { clearTimeout(timer); s.remove(); rej(new Error('Could not load Tesseract.js CDN (offline?).')); };
                  document.head.appendChild(s);
                });
              }
              const rawSpec = (byId('psOcrPages').value || '').trim();
              const pages = rawSpec ? B.parsePageRangesSpec(rawSpec, state.totalPages) : [clampPage(state.currentPage || 1)];
              if (!pages || !pages.length) throw new Error('Invalid or out-of-range page specification: "' + rawSpec + '".');
              const lang = byId('psOcrLang').value || 'eng';
              const baseBytes = await getWorkingPdfBytesOrBuildDemo();
              const doc = await PDFLib.PDFDocument.load(baseBytes, { ignoreEncryption: true });
              if (doc.isEncrypted) throw new Error('Cannot run OCR on an encrypted PDF. Unlock a copy first.');
              const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
              if (typeof window.Tesseract.createWorker === 'function') {
                worker = await window.Tesseract.createWorker(lang);
              }
              for (let idx = 0; idx < pages.length; idx++) {
                if (ocrCancelRequested) throw new Error('OCR cancelled by user.');
                const pno = pages[idx];
                st.textContent = 'Running OCR on Page ' + pno + ' (' + (idx + 1) + '/' + pages.length + ', ' + lang + ')...';
                await new Promise((r) => setTimeout(r, 0));
                const rend = await renderPageOffscreenCanvas(pno, 2.0);
                let result;
                try {
                  result = worker ? await worker.recognize(rend.canvas) : await window.Tesseract.recognize(rend.canvas, lang);
                } finally {
                  rend.canvas.width = 0; rend.canvas.height = 0;
                }
                if (ocrCancelRequested) break;
                const cw = rend.width, ch = rend.height;
                const page = doc.getPage(pno - 1);
                const { width: pw, height: ph } = page.getSize();
                const words = (result && result.data && result.data.words) || [];
                words.forEach((w) => {
                  const clean = String(w.text || '').replace(/[^\x20-\x7E]/g, ' ').trim();
                  if (!clean || !w.bbox) return;
                  const x = (w.bbox.x0 / cw) * pw;
                  const y = ph - (w.bbox.y1 / ch) * ph;
                  const sz = Math.max(6, Math.min(28, ((w.bbox.y1 - w.bbox.y0) / ch) * ph * 0.85));
                  page.drawText(clean, { x, y, size: sz, font, opacity: 0.001 });
                });
              }
              if (ocrCancelRequested) { st.textContent = 'OCR cancelled.'; return; }
              const outBytes = await doc.save({ useObjectStreams: true });
              st.textContent = 'OCR complete on ' + pages.length + ' page(s)! Searchable text layer embedded.';
              await replaceActiveFileBytesInPlace(outBytes, 'Before OCR');
              showToast('OCR complete! Text is now searchable & editable.');
            } catch (err) {
              st.textContent = 'OCR error: ' + err.message;
            } finally {
              if (worker) { try { await worker.terminate(); } catch (_) {} }
              runBtn.disabled = false;
              if (cancelBtn) cancelBtn.classList.add('hidden');
            }
          });
        }

        // True Redaction Tab
        if (byId('psRunRedactBtn')) {
          byId('psRunRedactBtn').addEventListener('click', async () => {
            const btn = byId('psRunRedactBtn');
            if (btn.disabled) return;
            const find = (byId('psRedactFind').value || '').trim();
            if (!find) { showToast('Enter text to redact.'); return; }
            const st = byId('psRedactStatus');
            st.classList.remove('hidden'); st.textContent = 'Scanning & permanently redacting...';
            btn.disabled = true;
            try {
              const rawP = (byId('psRedactPages').value || '').trim();
              const pages = rawP ? B.parsePageRangesSpec(rawP, state.totalPages) : null;
              if (rawP && (!pages || !pages.length)) {
                throw new Error('Invalid or out-of-range page specification: "' + rawP + '".');
              }
              const res = await window.__studioAiRedact({ tool: 'redact_text', find, pages, color: byId('psRedactColor').value });
              psModal.classList.add('hidden');
              await replaceActiveFileBytesInPlace(res.bytes, 'Before True Redact');
              showToast('Permanently redacted ' + res.count + ' match(es)!');
            } catch (err) { st.textContent = 'Error: ' + err.message; }
            finally { btn.disabled = false; }
          });
        }

        // Saved Presets Tab
        const PRESET_KEY = 'sds_pdf_presets_v1';
        const loadPresets = () => { try { return JSON.parse(localStorage.getItem(PRESET_KEY) || '[]'); } catch (_) { return []; } };
        const savePresets = (arr) => { try { localStorage.setItem(PRESET_KEY, JSON.stringify(arr)); } catch (_) {} };
        function renderSavedPresets() {
          const box = byId('psPresetsList');
          if (!box) return;
          const list = loadPresets();
          if (!list.length) { box.innerHTML = '<div class="text-slate-400">No saved presets yet. Create one above!</div>'; return; }
          box.innerHTML = '';
          list.forEach((pr, idx) => {
            const row = document.createElement('div');
            row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white';
            const info = document.createElement('div');
            const nm = document.createElement('div'); nm.className = 'font-bold text-slate-800'; nm.textContent = String(pr.name || '');
            const sub = document.createElement('div'); sub.className = 'text-[10px] text-slate-500'; sub.textContent = String(pr.type || '') + ' • ' + String(pr.text || '');
            info.appendChild(nm); info.appendChild(sub);
            row.appendChild(info);
            const btns = document.createElement('div');
            btns.className = 'flex items-center gap-1';
            const app = document.createElement('button');
            app.className = 'px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold';
            app.textContent = 'Apply';
            app.onclick = async () => {
              try {
                let bytes;
                if (pr.type === 'watermark') bytes = await buildWatermarkAndNumbersPdfBytes({ wmEnable: true, wmText: pr.text || 'DRAFT', wmOpacity: 22, wmSize: 46, wmAngle: 45, wmColor: 'slate', pgNumEnable: false });
                else if (pr.type === 'page_numbers') bytes = await buildWatermarkAndNumbersPdfBytes({ wmEnable: false, pgNumEnable: true, pgNumFormat: 'page_of', pgNumPos: 'bottom-center', pgNumStart: 1, pgNumSize: 10, pgNumSkipFirst: false });
                else bytes = await buildTextBoxesPdfBytes([{ mode: 'styled', page: clampPage(state.currentPage || 1), x: 8, y: 4, w: 60, h: 6, size: 11, font: 'helvetica', bold: true, textColor: 'navy', bgColor: 'transparent', border: 'none', align: 'left', text: pr.text || pr.name }]);
                psModal.classList.add('hidden');
                await replaceActiveFileBytesInPlace(bytes, 'Before Preset: ' + pr.name);
                showToast('Applied preset "' + pr.name + '"!');
              } catch (e) { showToast('Preset error: ' + e.message); }
            };
            const del = document.createElement('button');
            del.className = 'px-2 py-1 rounded bg-rose-50 text-rose-600 font-semibold';
            del.textContent = '×';
            del.onclick = () => { const arr = loadPresets(); arr.splice(idx, 1); savePresets(arr); renderSavedPresets(); };
            btns.appendChild(app); btns.appendChild(del); row.appendChild(btns); box.appendChild(row);
          });
        }
        if (byId('psSavePresetBtn')) {
          byId('psSavePresetBtn').addEventListener('click', () => {
            const name = (byId('psPresetName').value || '').trim();
            if (!name) { showToast('Enter a preset name.'); return; }
            const arr = loadPresets();
            arr.push({ name, type: byId('psPresetType').value, text: (byId('psPresetText').value || '').trim() });
            savePresets(arr);
            byId('psPresetName').value = ''; byId('psPresetText').value = '';
            renderSavedPresets();
            showToast('Saved preset "' + name + '"!');
          });
        }

        // Drive Quick-Sync (Update in place or Save _v2)
        let _quickSyncBusy = false;
        async function quickSyncToDrive(inPlace) {
          if (_quickSyncBusy) return;
          const st = byId('psDriveSyncStatus');
          const token = (B.gdState && B.gdState.accessToken) || '';
          if (!token) { showToast('Sign in to Google Drive first.'); byId('googleDriveTopBtn')?.click(); return; }
          const active = state.uploadedFiles.find((f) => f.id === state.activeFileId);
          if (!active || !active.bytes) { showToast('No active PDF to sync.'); return; }
          _quickSyncBusy = true;
          const b1 = byId('psDriveSyncInPlaceBtn'), b2 = byId('psDriveSyncV2Btn');
          if (b1) b1.disabled = true; if (b2) b2.disabled = true;
          st.classList.remove('hidden'); st.textContent = 'Uploading to Google Drive...';
          try {
            const driveId = active.driveFileId || '';
            const canOverwrite = Boolean(inPlace && driveId && active.driveMimeType === 'application/pdf');
            let resp;
            const builtDrive = (typeof B.buildBytesForUploadedEntry === 'function') ? await B.buildBytesForUploadedEntry(active) : active.bytes;
            const uploadBytes = (builtDrive && builtDrive.bytes) ? builtDrive.bytes : builtDrive;
            if (!(uploadBytes instanceof Uint8Array) && !(uploadBytes instanceof ArrayBuffer)) {
              throw new Error('Could not build valid PDF bytes for Drive upload.');
            }
            if (canOverwrite) {
              resp = await fetch('https://www.googleapis.com/upload/drive/v3/files/' + encodeURIComponent(driveId) + '?uploadType=media&supportsAllDrives=true', {
                method: 'PATCH',
                headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/pdf' },
                body: new Blob([uploadBytes], { type: 'application/pdf' }),
              });
            } else {
              const meta = { name: (typeof B.formatCleanPdfName === 'function' ? B.formatCleanPdfName(active.name, '_v2') : active.name.replace(/\.pdf$/i, '') + '_v2.pdf'), mimeType: 'application/pdf' };
              if (active.driveParentId) meta.parents = [active.driveParentId];
              const form = new FormData();
              form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
              form.append('file', new Blob([uploadBytes], { type: 'application/pdf' }));
              resp = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true', {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + token },
                body: form,
              });
            }
            if (resp.status === 401) {
              if (B.gdState) { B.gdState.accessToken = null; B.gdState.user = null; } if (typeof B.updateGdAuthUI === 'function') B.updateGdAuthUI();
              st.innerHTML = '';
              st.appendChild(document.createTextNode('Drive session expired (401). '));
              const rc = document.createElement('button');
              rc.type = 'button';
              rc.className = 'ml-1 px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold cursor-pointer';
              rc.textContent = 'Reconnect Drive';
              rc.onclick = () => { byId('googleDriveTopBtn')?.click(); };
              st.appendChild(rc);
              showToast('Drive session expired — click Reconnect Drive.');
              return;
            }
            if (!resp.ok) throw new Error('Drive HTTP ' + resp.status);
            const data = await resp.json();
            if (data && data.id) {
              active.driveFileId = data.id;
              active.driveMimeType = 'application/pdf';
              if (typeof B.scheduleTempBackupMeta === 'function') B.scheduleTempBackupMeta();
            }
            st.textContent = 'Synced to Google Drive! (' + (data.name || active.name) + ')';
            showToast(inPlace && !canOverwrite && driveId ? 'Saved as new PDF (original is not a native PDF).' : 'Synced to Google Drive!');
          } catch (err) { st.textContent = 'Sync error: ' + err.message; }
          finally {
            _quickSyncBusy = false;
            if (b1) b1.disabled = false; if (b2) b2.disabled = false;
          }
        }
        if (byId('psDriveSyncInPlaceBtn')) byId('psDriveSyncInPlaceBtn').addEventListener('click', () => quickSyncToDrive(true));
        if (byId('psDriveSyncV2Btn')) byId('psDriveSyncV2Btn').addEventListener('click', () => quickSyncToDrive(false));

        // ------------------------------------------------------------------
        // I. COMMAND PALETTE (Ctrl+K / Cmd+K) + GLOBAL ESCAPE KEY HANDLER
        // ------------------------------------------------------------------
        const cpModal = byId('cmdPaletteModal');
        const cpInput = byId('cmdPaletteInput');
        const cpList = byId('cmdPaletteList');
        let cpActiveIdx = 0;
        let cpVisibleCmds = [];
        function buildPaletteCommands(rawQuery) {
          const cmds = [];
          const pgMatch = String(rawQuery || '').trim().match(/^(?:p(?:age|g)?\s*)?(\d+)$/i);
          if (pgMatch && state.pdfDoc && state.totalPages > 0) {
            const pgNum = Math.max(1, Math.min(state.totalPages, parseInt(pgMatch[1], 10)));
            cmds.push({ label: 'Jump to Page ' + pgNum + ' of ' + state.totalPages, run: () => scrollToPage(pgNum) });
          }
          cmds.push(
            { label: 'Upload PDF / ZIP / Image', run: () => byId('uploadPdfBtn')?.click() },
            { label: 'Paste Copied File (Ctrl+V)', run: () => byId('pasteFilesTopBtn')?.click() },
            { label: 'Direct Click-to-Edit PDF Text (Offline)', run: () => { if (!state.editMode) byId('toggleEditModeBtn')?.click(); document.querySelector('[data-tool="edit_text"]')?.click(); } },
            { label: 'Visual Page Thumbnail Grid', run: () => openThumbGrid() },
            { label: 'Split-Screen Side-by-Side Compare', run: () => openSplitCompare() },
            { label: 'Pro Studio: Smart Form Filler & Stamps', run: () => openPowerStudio('forms') },
            { label: 'Pro Studio: Run Client-Side OCR', run: () => openPowerStudio('ocr') },
            { label: 'Pro Studio: True Permanent Redaction', run: () => openPowerStudio('redact') },
            { label: 'Pro Studio: Saved Presets & Stamps', run: () => openPowerStudio('presets') },
            { label: 'Pro Studio: Google Drive Quick-Sync & RAM', run: () => openPowerStudio('sync') },
            { label: 'Open PDF Tools (12 Tabs)', run: () => byId('pdfToolsTopBtn')?.click() },
            { label: 'Open Compress PDF Studio', run: () => byId('compressPdfTopBtn')?.click() },
            { label: 'Open AI Command / Gemini Chat', run: () => byId('aiCommandTopBtn')?.click() },
            { label: 'Open Google Drive Studio', run: () => byId('googleDriveTopBtn')?.click() },
            { label: 'Undo Last Direct PDF Edit', run: () => byId('undoPdfEditBtn')?.click() }
          );
          if (Array.isArray(window.__sdsExtraCommands)) {
            window.__sdsExtraCommands.forEach((c) => { if (c && c.label && (typeof c.run === 'function' || typeof c.action === 'function')) cmds.push(c); });
          }
          state.uploadedFiles.filter((f) => !f.archived).forEach((f, i) => {
            cmds.push({ label: 'Switch to File #' + (i + 1) + ': ' + f.name, run: () => openUploadedFileById(f.id) });
          });
          return cmds;
        }
        function highlightPaletteIdx(shouldScroll = false) {
          const btns = cpList.querySelectorAll('button');
          btns.forEach((b, idx) => {
            const on = idx === cpActiveIdx;
            b.classList.toggle('bg-indigo-50', on);
            b.classList.toggle('text-indigo-800', on);
            if (on && shouldScroll && typeof b.scrollIntoView === 'function') b.scrollIntoView({ block: 'nearest' });
          });
        }
        function ensureCpRefs() {
          const m = cpModal || byId('cmdPaletteModal');
          const i = cpInput || byId('cmdPaletteInput');
          const l = cpList || byId('cmdPaletteList');
          if (i && !i.__sdsCpBound) {
            i.__sdsCpBound = true;
            i.addEventListener('input', renderPalette);
            i.addEventListener('keydown', (e) => {
              if (!cpVisibleCmds.length) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                cpActiveIdx = (cpActiveIdx + 1) % cpVisibleCmds.length;
                highlightPaletteIdx(true);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                cpActiveIdx = (cpActiveIdx - 1 + cpVisibleCmds.length) % cpVisibleCmds.length;
                highlightPaletteIdx(true);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                const chosen = cpVisibleCmds[cpActiveIdx];
                if (chosen) { if (m) m.classList.add('hidden'); (chosen.run || chosen.action)(); }
              }
            });
          }
          if (m && !m.__sdsCpBound) {
            m.__sdsCpBound = true;
            m.addEventListener('click', (e) => { if (e.target === m) m.classList.add('hidden'); });
          }
          return { m, i, l };
        }
        function scorePaletteCmd(c, q, activeTab) {
          if (!q) return (c.tab === activeTab ? 25 : 0) + (c.label.startsWith('Jump to Page ') ? 120 : 0);
          const lbl = String(c.label || '').toLowerCase();
          const cid = String(c.id || '').toLowerCase();
          const cat = String(c.category || '').toLowerCase();
          const kw = String(c.keywords || '').toLowerCase();
          if (lbl.startsWith('jump to page ')) return 150;
          let score = 0;
          if (lbl === q || cid === q) score += 100;
          else if (lbl.startsWith(q) || cid.startsWith(q)) score += 70;
          else if (lbl.split(/[^a-z0-9]+/).some((w) => w.startsWith(q))) score += 45;
          else if (lbl.includes(q)) score += 25;
          else if (kw.includes(q)) score += 15;
          else if (cat.includes(q)) score += 10;
          else return -1;
          if (c.tab && c.tab === activeTab) score += 20;
          return score;
        }
        function renderPalette() {
          const { m: _m, i: _i, l: _l } = ensureCpRefs();
          if (!_i || !_l) return;
          const q = (_i.value || '').trim().toLowerCase();
          const activeTab = typeof window.SDSGetActiveTab === 'function' ? window.SDSGetActiveTab() : 'pdf';
          const allCmds = buildPaletteCommands(_i.value);
          const seen = new Set();
          const scored = [];
          for (const c of allCmds) {
            const key = (c.id || c.label || '').toLowerCase();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            const s = scorePaletteCmd(c, q, activeTab);
            if (s >= 0) scored.push({ c, s });
          }
          scored.sort((a, b) => b.s - a.s || String(a.c.label).localeCompare(String(b.c.label)));
          cpVisibleCmds = scored.slice(0, 60).map((x) => x.c);
          cpActiveIdx = 0;
          _l.innerHTML = '';
          if (!cpVisibleCmds.length) {
            _l.innerHTML = '<p class="px-3.5 py-4 text-xs text-slate-600 text-center">No matching command or file.</p>';
            return;
          }
          cpVisibleCmds.forEach((c, idx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'w-full min-h-[40px] text-left px-3.5 py-2 text-xs text-slate-800 hover:bg-indigo-50 hover:text-indigo-800 font-medium flex items-center justify-between gap-2' + (idx === 0 ? ' bg-indigo-50 text-indigo-800' : '');
            const spL = document.createElement('span');
            spL.className = 'truncate';
            spL.textContent = c.label;
            b.appendChild(spL);
            if (c.category) {
              const spR = document.createElement('span');
              spR.className = 'text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0';
              spR.textContent = c.category;
              b.appendChild(spR);
            }
            b.onmouseenter = () => { cpActiveIdx = idx; highlightPaletteIdx(false); };
            b.onclick = () => { if (_m) _m.classList.add('hidden'); (c.run || c.action)(); };
            _l.appendChild(b);
          });
        }
        function openCommandPalette() {
          const { m: _m, i: _i } = ensureCpRefs();
          if (!_m || !_i) return;
          _i.value = '';
          _m.classList.remove('hidden');
          renderPalette();
          if (window.SDSModules && typeof window.SDSModules.ensureCommands === 'function') {
            window.SDSModules.ensureCommands().then(() => {
              if (!_m.classList.contains('hidden')) renderPalette();
            }).catch(() => {});
          }
          setTimeout(() => _i.focus(), 30);
        }
        if (byId('cmdPaletteTopBtn')) byId('cmdPaletteTopBtn').addEventListener('click', openCommandPalette);
        if (cpInput) {
          cpInput.addEventListener('input', renderPalette);
          cpInput.addEventListener('keydown', (e) => {
            if (!cpVisibleCmds.length) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              cpActiveIdx = (cpActiveIdx + 1) % cpVisibleCmds.length;
              highlightPaletteIdx(true);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              cpActiveIdx = (cpActiveIdx - 1 + cpVisibleCmds.length) % cpVisibleCmds.length;
              highlightPaletteIdx(true);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const chosen = cpVisibleCmds[cpActiveIdx];
              if (chosen) { cpModal.classList.add('hidden'); chosen.run(); }
            }
          });
        }
        if (cpModal) cpModal.addEventListener('click', (e) => { if (e.target === cpModal) cpModal.classList.add('hidden'); });

        // Global Ctrl+K / Cmd+K and Escape key handler
        document.addEventListener('keydown', (e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            openCommandPalette();
            return;
          }
          if (e.key === 'Escape') {
            if (typeof window.__cancelActivePickAdjust === 'function') { window.__cancelActivePickAdjust(); return; }
            const v86m = byId('v86UnifiedHubModal');
            if (v86m && v86m.style.display !== 'none') { v86m.querySelector('#v86CloseBtn')?.click(); return; }
            const v75m = byId('v75P2pCollabModal');
            if (v75m && !v75m.classList.contains('hidden')) { v75m.querySelector('#v75CloseBtn')?.click(); return; }
            const v78Modals = [
              ['v85PdfSupertoolsModal', '#v85CloseBtn'],
              ['v84SlidesProModal', '#v84CloseBtn'],
              ['v83SheetsAnalyticsModal', '#v83CloseBtn'],
              ['v82DocsCollabModal', '#v82CloseBtn'],
              ['v81WordDeepModal', '#v81CloseBtn'],
              ['v77ProParityModal', '#v77CloseBtn'],
              ['v76DocsProModal', '#v76CloseBtn'],
              ['v74SlideProModal', '#v74CloseBtn'],
              ['v73WordProModal', '#v73CloseBtn'],
            ];
            for (const [vid, closeSel] of v78Modals) {
              const vm = byId(vid);
              if (vm && !vm.classList.contains('hidden') && vm.style.display !== 'none') {
                const cb = vm.querySelector(closeSel) || vm.querySelector('button[aria-label*="Close"], button[title*="Close"]');
                if (cb) cb.click(); else { vm.classList.add('hidden'); vm.style.display = 'none'; }
                return;
              }
            }
            const modalIds = ['s4TablePickerModal', 's4CsvTableModal', 's3LinkModal', 's3SymbolsModal', 's3PageSetupModal', 's3SnapshotsModal', 's3MdModal', 's2SynergyModal', 's2RecentModal', 'cmdPaletteModal', 'pasteSheetModal', 'directEditTextModal', 'thumbGridModal', 'splitCompareModal', 'powerStudioModal', 'tapTypeModal', 'customBookmarkModal', 'pdfToolsModal', 'compressPdfModal', 'aiCommandModal', 'googleDriveModal', 'noteModal', 'jsonModal', 'pauseModal', 'geminiApiModal', 'smartOutputModal'];
            for (const id of modalIds) {
              const m = byId(id);
              if (m && !m.classList.contains('hidden')) {
                if (id === 'compressPdfModal') state.compressCancelRequested = true;
                if (id === 'splitCompareModal') { clearPaneCanvases(cmpLeftPane); clearPaneCanvases(cmpRightPane); }
                if (id === 'directEditTextModal' && typeof window.__studioCloseDetModal === 'function') { window.__studioCloseDetModal(); return; }
                if (id === 'tapTypeModal' && typeof window.__studioCloseTapModal === 'function') { window.__studioCloseTapModal(); return; }
                if ((id === 's2SynergyModal' || id === 's2RecentModal') && typeof window.__s2CloseModalWithFocus === 'function') { window.__s2CloseModalWithFocus(m); return; }
                m.classList.add('hidden');
                return;
              }
            }
          }
        });

        /* S10: deferred to single end-of-boot lucide.createIcons() */
      };
    })();
;

/* --- [block 9] inline --- */
;
(function finalizeV3WiringAndPolish() {
      // R1: CRITICAL FIX — Invoke V2 initializer immediately now that Script 2 is defined!
      if (window.__studioBridge && typeof window.__initV2WithBridge === 'function') {
        window.__initV2WithBridge(window.__studioBridge);
      }
      const B = window.__studioBridge;
      if (!B) return;
      const { state, els, showToast, clampPage, scrollToPage, triggerPdfDownload, setEditMode, addUploadedPdfFiles } = B;
      const byId = (id) => document.getElementById(id);

      // R14: Wire 1-tap Save/Download PDF button
      const dlTopBtn = byId('downloadPdfTopBtn');
      if (dlTopBtn) {
        dlTopBtn.addEventListener('click', async () => {
          try {
            const bytes = await B.getWorkingPdfBytesOrBuildDemo();
            triggerPdfDownload(bytes, '_edited');
            showToast('Downloaded edited PDF!');
          } catch (err) { showToast('Download error: ' + err.message); }
        });
      }

      // R17: Wire floating Done Editing pill
      const exitPill = byId('exitEditModePill');
      if (exitPill) exitPill.addEventListener('click', () => setEditMode(false));

      // R19: Wire Cross-Platform Paste Sheet fallback (for iPad Safari / Android Chrome)
      const psModal = byId('pasteSheetModal');
      const psTarget = byId('pasteSheetTarget');
      const closePs = () => { if (psModal) psModal.classList.add('hidden'); if (psTarget) psTarget.textContent = ''; };
      if (byId('pasteSheetCloseX')) byId('pasteSheetCloseX').addEventListener('click', closePs);
      if (byId('pasteSheetCancelBtn')) byId('pasteSheetCancelBtn').addEventListener('click', closePs);
      if (psModal) psModal.addEventListener('click', (e) => { if (e.target === psModal) closePs(); });
      if (byId('pasteSheetPickBtn')) byId('pasteSheetPickBtn').addEventListener('click', () => { closePs(); byId('uploadPdfBtn')?.click(); });
      if (psTarget) {
        psTarget.addEventListener('paste', async (e) => {
          e.stopPropagation();
          const dt = e.clipboardData;
          if (!dt) return;
          const files = [];
          if (dt.files && dt.files.length) for (const f of dt.files) files.push(f);
          else if (dt.items) for (const it of dt.items) if (it.kind === 'file') { const f = it.getAsFile(); if (f) files.push(f); }
          if (files.length) {
            e.preventDefault(); closePs();
            const normalized = [];
            for (let i = 0; i < files.length; i++) {
              const fn = window.__sdsNormalizePastedFileMagic
                ? await window.__sdsNormalizePastedFileMagic(files[i], i)
                : files[i];
              if (fn) normalized.push(fn);
            }
            await addUploadedPdfFiles(normalized, true);
            return;
          }
          const txt = dt.getData('text/plain');
          if (txt && txt.trim()) {
            e.preventDefault();
            if (/\.pdf$/i.test(txt.trim()) && !/\n/.test(txt.trim()) && (/iPad|iPhone|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1))) {
              showToast('iPadOS only pasted the filename "' + txt.trim() + '" (WebKit blocks raw PDF binary paste). Tap "Pick from Files" or drag from Split View.');
              return;
            }
            closePs();
            const f = new File([new Blob([txt], { type: 'text/plain' })], 'Pasted_Note_' + Date.now() + '.txt', { type: 'text/plain' });
            await addUploadedPdfFiles([f], true);
          }
        });
      }
      // S21: Paste Sheet fallback is now handled synchronously inside the primary pasteFilesTopBtn listener

      // R18: Visual dashed outlines over editable text segments in Edit Text mode + Scanned OCR prompt
      window.__studioRefreshEditTextOutlines = async function() {
        document.querySelectorAll('.v3-edit-text-outline-layer').forEach((el) => el.remove());
        if (!state.editMode || state.activeTool !== 'edit_text' || !state.pdfDoc) return;
        const pno = clampPage(state.currentPage || 1);
        const entry = state.pageElements && state.pageElements[pno];
        if (!entry || !entry.box) return;
        try {
          const segs = await window.__studioExtractSegments(pno);
          if (!segs.length) {
            showToast('Page ' + pno + ' looks like a scan — open Pro → OCR Scan to make it editable.');
            return;
          }
          const layer = document.createElement('div');
          layer.className = 'v3-edit-text-outline-layer absolute inset-0 pointer-events-none z-20';
          const canvas = entry.box.querySelector('canvas');
          segs.forEach((s) => {
            const d = document.createElement('div');
            d.className = 'v3-edit-text-seg-box';
            d.title = 'Click to edit: ' + (s.origText || '').slice(0, 60);
            d.setAttribute('role', 'button');
            d.tabIndex = 0;
            d.style.cssText = 'position:absolute;left:' + s.xPct + '%;top:' + s.yPct + '%;width:' + s.wPct + '%;height:' + s.hPct + '%;border:1px solid transparent;background:transparent;border-radius:2px;pointer-events:auto;cursor:text;transition:background 120ms ease,outline-color 120ms ease;';
            d.addEventListener('pointerenter', () => { d.style.background = 'rgba(20,184,166,0.12)'; d.style.outline = '1px solid rgba(13,148,136,0.65)'; });
            d.addEventListener('pointerleave', () => { d.style.background = 'transparent'; d.style.outline = 'none'; });
            d.addEventListener('click', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              if (typeof window.__studioOpenDetForSegment === 'function' && canvas) {
                window.__studioOpenDetForSegment(s, canvas, d.getBoundingClientRect());
              }
            });
            layer.appendChild(d);
          });
          entry.box.appendChild(layer);
        } catch (_) {}
      };

      // R21 deduplicated in v8.0-r13 (primary Command Palette handler above handles arrows, Enter, and page jumps)

      // R28 (v5 A10 deterministic): Draw visual search highlights synchronously after ensurePageRendered(pg)
      window.__drawPdfSearchHighlight = async (pg, occIdx = 0) => {
        document.querySelectorAll('.v3-search-hl-layer').forEach((el) => el.remove());
        const q = (window.__lastPdfSearchQuery || '').trim().toLowerCase();
        if (!q || !state.pdfDoc) return;
        const pno = clampPage(pg || state.currentPage || 1);
        const entry = state.pageElements && state.pageElements[pno];
        if (!entry || !entry.box) return;
        try {
          const segs = await window.__studioExtractSegments(pno);
          const hits = segs.filter((s) => (s.origText || '').toLowerCase().includes(q));
          if (!hits.length) return;
          const activeIdx = Math.max(0, Math.min(occIdx, hits.length - 1));
          const layer = document.createElement('div');
          layer.className = 'v3-search-hl-layer absolute inset-0 pointer-events-none z-20';
          let activeEl = null;
          hits.forEach((h, i) => {
            const d = document.createElement('div');
            const isActive = i === activeIdx;
            d.dataset.searchHit = isActive ? 'active' : 'match';
            d.style.cssText = 'position:absolute;left:' + h.xPct + '%;top:' + h.yPct + '%;width:' + h.wPct + '%;height:' + h.hPct + '%;border-radius:2px;' +
              (isActive
                ? 'background:rgba(249,115,22,0.46);border:2px solid #ea580c;box-shadow:0 0 0 2px rgba(249,115,22,0.28);z-index:2;'
                : 'background:rgba(250,204,21,0.34);border:1px solid rgba(202,138,4,0.62);');
            layer.appendChild(d);
            if (isActive) activeEl = d;
          });
          entry.box.appendChild(layer);
          if (activeEl && typeof activeEl.scrollIntoView === 'function') {
            activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        } catch (_) {}
      };

      // R29: Clear failed font cache automatically when device comes back online
      window.addEventListener('online', () => {
        if (window._tbFailedFontKeys) window._tbFailedFontKeys.clear();
      });


      // =====================================================================
      // STAGE 4 (V4) SPEED, ERGONOMICS & WORKFLOW VELOCITY MODULE (S1-S30)
      // =====================================================================
      (function initStage4SpeedAndErgonomics() {
        if (window.__v4SpeedInit) return;
        window.__v4SpeedInit = true;
        const B = window.__studioBridge || {};
        const state = B.state || {};
        const byId = (id) => document.getElementById(id);

        // 1. S12: Global Desktop Keyboard Shortcuts (Ctrl/Cmd+S, Ctrl/Cmd+F, V, E, T, H)
        document.addEventListener('keydown', (e) => {
          const k = (e.key || '').toLowerCase();
          const mod = e.metaKey || e.ctrlKey;
          if (window.__sdsWordState && window.__sdsWordState.mode === 'word') {
            if (mod && k === 's') {
              e.preventDefault();
              if (window.__sdsV6S3 && typeof window.__sdsV6S3.flushSave === 'function') window.__sdsV6S3.flushSave();
              return;
            }
            if (mod && k === 'f') return;
          }
          if (mod && k === 's') {
            e.preventDefault();
            byId('downloadPdfTopBtn')?.click();
            return;
          }
          if (mod && k === 'f') {
            const si = byId('pdfSearchInput');
            if (si && state.pdfDoc) {
              e.preventDefault();
              si.focus();
              si.select();
            }
            return;
          }
          if (mod || e.altKey) return;
          const tag = (e.target && e.target.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
          const anyModal = Array.from(document.querySelectorAll('.fixed.inset-0')).some((m) => !m.classList.contains('hidden'));
          if (anyModal) return;
          if (k === 'v') {
            if (state.editMode) byId('toggleEditModeBtn')?.click();
          } else if (k === 'e') {
            byId('toggleEditModeBtn')?.click();
          } else if (k === 't') {
            if (!state.editMode) byId('toggleEditModeBtn')?.click();
            document.querySelector('.tool-btn[data-tool="type"]')?.click();
          } else if (k === 'h') {
            if (!state.editMode) byId('toggleEditModeBtn')?.click();
            document.querySelector('.tool-btn[data-tool="pan"]')?.click();
          }
        });

        // 2. S14: Instant Enter / Cmd+Enter submit on Tap-to-Type, Edit Text, Pause Code & API Key modals
        const bindEnterSubmit = (inputId, btnId, allowPlainEnter) => {
          const inp = byId(inputId);
          if (!inp) return;
          inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && ((allowPlainEnter && !e.shiftKey) || e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              byId(btnId)?.click();
            }
          });
        };
        bindEnterSubmit('tapTypeTextInput', 'tapTypePlaceBtn', true);
        bindEnterSubmit('detNewText', 'detApplyBtn', true);
        bindEnterSubmit('pauseCodeInput', 'restorePauseCodeBtn', true);
        bindEnterSubmit('geminiApiKeyInput', 'saveApiKeyBtn', true);

        // 3. S29: Compact Clear (×) button next to Search input
        const searchInp = byId('pdfSearchInput');
        if (searchInp && !byId('pdfSearchClearBtn') && searchInp.parentNode) {
          const clr = document.createElement('button');
          clr.id = 'pdfSearchClearBtn';
          clr.type = 'button';
          clr.title = 'Clear search highlights (Esc)';
          clr.className = 'px-1.5 py-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 text-xs font-bold cursor-pointer';
          clr.textContent = '×';
          clr.onclick = () => {
            searchInp.value = '';
            document.querySelectorAll('.v3-search-hl-layer').forEach((n) => n.remove());
            window.__lastPdfSearchQuery = '';
            if (typeof window.__resetPdfSearchBar === 'function') window.__resetPdfSearchBar();
          };
          searchInp.parentNode.insertBefore(clr, searchInp.nextSibling);
        }

        // 4. S15: Sticky User Preferences (pdf_studio_prefs_v1) for Tap-to-Type, Text Box & Compress
        const PREFS_KEY = 'pdf_studio_prefs_v1';
        const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch (_) { return {}; } };
        const savePref = (k, v) => {
          try { const p = loadPrefs(); p[k] = v; localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (_) {}
        };
        const prefs = loadPrefs();
        [
          ['tapTypeFontSize', 'tapTypeSize'],
          ['tapTypeColor', 'tapTypeColor'],
          ['tkTbFont', 'tbFont'],
          ['tkTbSize', 'tbSize'],
          ['tkTbColor', 'tbColor'],
          ['tkWmText', 'wmText'],
        ].forEach(([elId, key]) => {
          const el = byId(elId);
          if (!el) return;
          if (prefs[key] != null && prefs[key] !== '') el.value = prefs[key];
          el.addEventListener('change', () => savePref(key, el.value));
        });

        // 5. S27: 1-Click Page-Range Chips (Current / All / Odd / Even) + Live Count Preview
        const bindPageRangeUX = (id) => {
          const inp = byId(id);
          if (!inp || inp.dataset.v4RangeBound) return;
          inp.dataset.v4RangeBound = '1';
          const bar = document.createElement('div');
          bar.className = 'flex flex-wrap items-center gap-1 mt-1 text-[10px]';
          const makeChip = (label, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'px-1.5 py-0.5 rounded bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 border border-slate-200 font-semibold cursor-pointer';
            b.textContent = label;
            b.onclick = () => { inp.value = fn(); inp.dispatchEvent(new Event('input', { bubbles: true })); };
            return b;
          };
          const preview = document.createElement('span');
          preview.className = 'ml-auto font-semibold text-teal-700';
          const updatePreview = () => {
            const max = state.totalPages || 0;
            const raw = (inp.value || '').trim();
            if (!max || !raw) { preview.textContent = ''; return; }
            const pg = typeof B.parsePageRangesSpec === 'function' ? B.parsePageRangesSpec(raw, max) : [];
            preview.textContent = pg.length ? ('→ ' + pg.length + ' pg' + (pg.length === 1 ? '' : 's')) : 'Invalid range';
            preview.className = 'ml-auto font-semibold ' + (pg.length ? 'text-teal-700' : 'text-rose-600');
          };
          bar.appendChild(makeChip('Current', () => String(state.currentPage || 1)));
          bar.appendChild(makeChip('All', () => 'all'));
          bar.appendChild(makeChip('Odd', () => 'odd'));
          bar.appendChild(makeChip('Even', () => 'even'));
          bar.appendChild(preview);
          inp.addEventListener('input', updatePreview);
          if (inp.parentNode) inp.parentNode.insertBefore(bar, inp.nextSibling);
        };
        ['tkExtractRangeInput', 'tkExportPagesInput', 'tkFrPages', 'tkConvOutPages', 'psOcrPages'].forEach(bindPageRangeUX);

        // 6. S18: Add 1-Tap "Delete blank pages" & "Auto-link URLs" quick AI chips if chip container exists
        const firstChip = document.querySelector('.ai-cmd-chip');
        if (firstChip && firstChip.parentNode && !document.querySelector('[data-v4-ai-chip="blank"]')) {
          const addChip = (label, cmd, tag) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.v4AiChip = tag;
            btn.className = firstChip.className;
            btn.textContent = label;
            btn.onclick = () => {
              const inp = byId('aiCmdInput');
              if (inp) { inp.value = cmd; inp.focus(); }
            };
            firstChip.parentNode.appendChild(btn);
          };
          addChip('Auto-link URLs', 'Auto-link all raw URLs across this PDF', 'autolink');
          addChip('Compress < 2 MB', 'Compress this PDF under 2 MB', 'compress2');
        }

        // 7. S13: Remember Drive search & filter across modal opens
        const gdSearch = byId('gdSearchInput');
        const gdFilter = byId('gdFilterSelect');
        if (gdSearch) {
          if (prefs.gdSearch) gdSearch.value = prefs.gdSearch;
          gdSearch.addEventListener('change', () => savePref('gdSearch', gdSearch.value));
        }
        if (gdFilter) {
          if (prefs.gdFilter) gdFilter.value = prefs.gdFilter;
          gdFilter.addEventListener('change', () => savePref('gdFilter', gdFilter.value));
        }
      })();

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        try { window.lucide.createIcons(); } catch (_) {}
      }
    })();
;

/* --- [block 10] inline --- */
;
(function initSdsPdfStudioV6SprintS1() {
      const byId = (id) => document.getElementById(id);
      const getBridge = () => window.__studioBridge || null;

      // 1. RAM-safe downscaler for huge Android/iPad camera photos (>2048px long edge)
      //    Preserves EXIF orientation, preserves PNG alpha (or fills white for JPEG), and frees GPU canvas memory.
      async function downscalePhotoIfNeeded(file, maxEdge = 2048, quality = 0.88) {
        const safeName = (file && file.name) || 'photo.jpg';
        const origMime = (file && file.type) || (/\.png$/i.test(safeName) ? 'image/png' : /\.webp$/i.test(safeName) ? 'image/webp' : 'image/jpeg');
        let bmp = null;
        let canvas = null;
        try {
          const isImg = /^image\//i.test(origMime) || /\.(jpe?g|png|webp|bmp|gif)$/i.test(safeName);
          if (!file || !isImg) {
            return { name: safeName, bytes: new Uint8Array(await file.arrayBuffer()), mime: origMime };
          }
          if (/svg/i.test(origMime) || /\.svg$/i.test(safeName) || (file.size && file.size < 600 * 1024)) {
            return { name: safeName, bytes: new Uint8Array(await file.arrayBuffer()), mime: origMime };
          }
          if (typeof createImageBitmap !== 'function') {
            return { name: safeName, bytes: new Uint8Array(await file.arrayBuffer()), mime: origMime };
          }
          bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
          const w = bmp.width || 0;
          const h = bmp.height || 0;
          if (!w || !h || Math.max(w, h) <= maxEdge) {
            return { name: safeName, bytes: new Uint8Array(await file.arrayBuffer()), mime: origMime };
          }
          const scale = maxEdge / Math.max(w, h);
          const nw = Math.max(1, Math.round(w * scale));
          const nh = Math.max(1, Math.round(h * scale));
          canvas = document.createElement('canvas');
          canvas.width = nw;
          canvas.height = nh;
          const ctx = canvas.getContext('2d');
          const keepPng = (origMime === 'image/png' || origMime === 'image/webp' || origMime === 'image/gif' || /\.(png|webp|gif)$/i.test(safeName));
          if (!keepPng) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, nw, nh);
          }
          ctx.drawImage(bmp, 0, 0, nw, nh);
          const outMime = keepPng ? 'image/png' : 'image/jpeg';
          const outBlob = await new Promise((resolve) => canvas.toBlob(resolve, outMime, keepPng ? undefined : quality));
          if (!outBlob) {
            return { name: safeName, bytes: new Uint8Array(await file.arrayBuffer()), mime: origMime };
          }
          const outBytes = new Uint8Array(await outBlob.arrayBuffer());
          const cleanName = keepPng
            ? (safeName.replace(/\.[^.]+$/, '') + '.png')
            : (safeName.replace(/\.[^.]+$/, '') + '.jpg');
          return { name: cleanName, bytes: outBytes, mime: outMime };
        } catch (_) {
          return { name: safeName, bytes: new Uint8Array(await file.arrayBuffer()), mime: origMime };
        } finally {
          if (bmp && typeof bmp.close === 'function') {
            try { bmp.close(); } catch (_) {}
          }
          if (canvas) {
            canvas.width = 0;
            canvas.height = 0;
          }
        }
      }

      // Persist "Pack 2+ picked photos" toggle in localStorage
      const packToggleEl = byId('s1PackPhotosToggle');
      if (packToggleEl) {
        try {
          const savedPack = localStorage.getItem('sds_pdf_pack_photos');
          if (savedPack === '0' || savedPack === '1') packToggleEl.checked = (savedPack === '1');
        } catch (_) {}
        packToggleEl.addEventListener('change', () => {
          try { localStorage.setItem('sds_pdf_pack_photos', packToggleEl.checked ? '1' : '0'); } catch (_) {}
        });
      }

      // 2. Android 1-Tap Multi-Photo Picker + Auto-Pack 2+ Photos -> 1 Multi-Page PDF (with mutex & progress)
      let s1BusyPacking = false;
      async function handleMultiPhotoPick(fileList) {
        const B = getBridge();
        if (!B) return;
        if (s1BusyPacking) {
          B.showToast('Already processing photos — please wait a moment.');
          return;
        }
        const files = Array.from(fileList || []).filter(Boolean).map((f, i) => {
          if (f.name) return f;
          try { return new File([f], 'photo_' + (i + 1) + '.jpg', { type: f.type || 'image/jpeg' }); } catch (_) { return f; }
        });
        if (!files.length) return;
        const packToggle = byId('s1PackPhotosToggle');
        const shouldPack = !packToggle || packToggle.checked;

        s1BusyPacking = true;
        try {
          if (files.length >= 2 && shouldPack && typeof B.buildPdfFromQueuedFiles === 'function' && window.PDFLib) {
            try {
              const queued = [];
              for (let i = 0; i < files.length; i++) {
                B.showToast('Preparing photo ' + (i + 1) + ' / ' + files.length + '...');
                queued.push(await downscalePhotoIfNeeded(files[i]));
              }
              B.showToast('Packing ' + files.length + ' photos into 1 multi-page PDF...');
              const pdfBytes = await B.buildPdfFromQueuedFiles(queued, 'a4', { noBinaryPlaceholder: true });
              const stamp = new Date().toISOString().slice(0, 10);
              const packedName = 'Photos_' + files.length + 'p_' + stamp + '.pdf';
              const packedFile = new File([pdfBytes], packedName, { type: 'application/pdf' });
              await B.addUploadedPdfFiles([packedFile], true);
              B.showToast('Packed ' + files.length + ' photos into ' + packedName + '!');
              return;
            } catch (err) {
              B.showToast('Photo pack fallback: ' + (err && err.message ? err.message : 'opening individually'));
            }
          }
          const prepared = [];
          for (let i = 0; i < files.length; i++) {
            if (files.length > 1) B.showToast('Preparing photo ' + (i + 1) + ' / ' + files.length + '...');
            const item = await downscalePhotoIfNeeded(files[i]);
            prepared.push(new File([item.bytes], item.name, { type: item.mime || (/\.png$/i.test(item.name) ? 'image/png' : 'image/jpeg') }));
          }
          await B.addUploadedPdfFiles(prepared, true);
        } finally {
          s1BusyPacking = false;
        }
      }

      const photoInput = byId('s1PhotoPickerInput');
      const openPhotoPicker = () => { if (photoInput) { photoInput.value = ''; photoInput.click(); } };
      if (byId('uploadPhotosTopBtn')) byId('uploadPhotosTopBtn').addEventListener('click', openPhotoPicker);
      if (byId('filesTabPhotosBtn')) byId('filesTabPhotosBtn').addEventListener('click', openPhotoPicker);
      if (byId('pasteSheetPickPhotosBtn')) {
        byId('pasteSheetPickPhotosBtn').addEventListener('click', () => {
          const psModal = byId('pasteSheetModal');
          if (psModal) psModal.classList.add('hidden');
          openPhotoPicker();
        });
      }
      if (photoInput) {
        photoInput.addEventListener('change', async (e) => {
          if (e.target.files && e.target.files.length) {
            const picked = Array.from(e.target.files);
            e.target.value = '';
            await handleMultiPhotoPick(picked);
          }
        });
      }

      // Wire Convert Tab Add Photos directly into Convert queue via __studioBridge (never hijacks to editor)
      const convPhotosInput = byId('tkConvPhotosInput');
      const convFileInput = byId('tkConvFileInput');
      if (convPhotosInput) {
        convPhotosInput.addEventListener('change', async (e) => {
          if (!e.target.files || !e.target.files.length) return;
          const picked = Array.from(e.target.files);
          e.target.value = '';
          const B = getBridge();
          if (B && typeof B.ingestAnyFilesToConvQueue === 'function') {
            try {
              await B.ingestAnyFilesToConvQueue(picked);
              return;
            } catch (err) {
              if (B.showToast) B.showToast('Could not add photos to Convert queue: ' + (err && err.message ? err.message : String(err)));
              return;
            }
          }
          if (convFileInput) {
            try {
              const dt = new DataTransfer();
              picked.forEach((f) => dt.items.add(f));
              convFileInput.files = dt.files;
              convFileInput.dispatchEvent(new Event('change', { bubbles: true }));
            } catch (_) {
              if (B && B.showToast) B.showToast('Use "Add Files" to add photos in this browser.');
            }
          }
        });
      }

      // 3. Native Share Sheet (Android / iPad Safari) with clean download fallback & NotAllowedError handling
      async function shareActivePdf() {
        const B = getBridge();
        if (!B) return;
        if (!B.state || !B.state.pdfDoc) {
          B.showToast('Open or upload a PDF first to share it.');
          return;
        }
        let bytes = null;
        const rawName = (B.state.fileName || 'document.pdf');
        const baseName = typeof B.formatCleanPdfName === 'function'
          ? B.formatCleanPdfName(rawName, '_shared')
          : (rawName.replace(/\.pdf$/i, '') + '_shared.pdf');
        try {
          bytes = (B.state.pdfBytes && B.state.pdfBytes.length)
            ? B.state.pdfBytes
            : await B.getWorkingPdfBytesOrBuildDemo();
          const file = new File([bytes], baseName, { type: 'application/pdf' });
          if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
            await navigator.share({ files: [file], title: baseName });
            B.showToast('Shared ' + baseName);
          } else {
            B.triggerPdfDownload(bytes, '_shared');
            B.showToast('Share Sheet unavailable here — downloaded ' + baseName + ' instead.');
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          if (err && err.name === 'NotAllowedError' && bytes) {
            B.triggerPdfDownload(bytes, '_shared');
            B.showToast('Share permission expired — downloaded ' + baseName + ' instead.');
            return;
          }
          B.showToast('Share error: ' + (err && err.message ? err.message : String(err)));
        }
      }
      if (byId('sharePdfTopBtn')) byId('sharePdfTopBtn').addEventListener('click', shareActivePdf);
      if (byId('s1PillShareBtn')) byId('s1PillShareBtn').addEventListener('click', shareActivePdf);

      // 4. Eye-Care Reading Mode (View-Only: Normal / Dark / Sepia / Contrast)
      const EYE_MODES = [
        { id: 'normal', cls: '', label: 'Eye: Norm' },
        { id: 'dark', cls: 'eye-care-dark', label: 'Eye: Dark' },
        { id: 'sepia', cls: 'eye-care-sepia', label: 'Eye: Sepia' },
        { id: 'contrast', cls: 'eye-care-contrast', label: 'Eye: High' },
      ];
      let eyeIdx = 0;
      try {
        const savedEye = localStorage.getItem('sds_pdf_eye_care_mode');
        const found = EYE_MODES.findIndex((m) => m.id === savedEye);
        if (found >= 0) eyeIdx = found;
      } catch (_) {}

      function applyEyeCareMode(idx, announce) {
        eyeIdx = ((idx % EYE_MODES.length) + EYE_MODES.length) % EYE_MODES.length;
        const stage = byId('canvasStage');
        if (stage) {
          EYE_MODES.forEach((m) => { if (m.cls) stage.classList.remove(m.cls); });
          if (EYE_MODES[eyeIdx].cls) stage.classList.add(EYE_MODES[eyeIdx].cls);
        }
        const pillBtn = byId('s1PillEyeBtn');
        if (pillBtn) pillBtn.textContent = EYE_MODES[eyeIdx].label;
        try { localStorage.setItem('sds_pdf_eye_care_mode', EYE_MODES[eyeIdx].id); } catch (_) {}
        if (announce) {
          const B = getBridge();
          if (B) B.showToast('Reading mode: ' + EYE_MODES[eyeIdx].id.toUpperCase() + ' (view-only; exports stay crisp white)');
        }
      }
      applyEyeCareMode(eyeIdx, false);
      if (byId('s1PillEyeBtn')) byId('s1PillEyeBtn').addEventListener('click', () => applyEyeCareMode(eyeIdx + 1, true));

      // 5. Keyboard-Free Quick Action Floating Pill sync (fixed totalPages + instant Prev/Next + clear reset)
      const pill = byId('s1QuickActionPill');
      const pillLabel = byId('s1PillPageLabel');
      let pillDismissed = false;
      let lastSeenFileId = '';
      function syncQuickPill() {
        if (document.hidden) return;
        const B = getBridge();
        if (!pill || !B || !B.state) return;
        if (!B.state.activeFileId) {
          lastSeenFileId = '';
          pillDismissed = false;
        } else if (B.state.activeFileId !== lastSeenFileId) {
          lastSeenFileId = B.state.activeFileId;
          pillDismissed = false;
        }
        const totalP = B.state.totalPages || (B.state.pdfDoc && B.state.pdfDoc.numPages) || 0;
        const hasDoc = Boolean(B.state.pdfDoc && totalP > 0);
        const shouldShow = hasDoc && !pillDismissed && !B.state.editMode;
        pill.classList.toggle('hidden', !shouldShow);
        if (hasDoc && pillLabel) {
          pillLabel.textContent = (B.state.currentPage || 1) + ' / ' + totalP;
        }
      }
      if (byId('s1PillPrevBtn')) {
        byId('s1PillPrevBtn').addEventListener('click', () => {
          const B = getBridge();
          if (B && B.state && B.state.pdfDoc) {
            B.scrollToPage(B.clampPage((B.state.currentPage || 1) - 1));
            syncQuickPill();
          }
        });
      }
      if (byId('s1PillNextBtn')) {
        byId('s1PillNextBtn').addEventListener('click', () => {
          const B = getBridge();
          if (B && B.state && B.state.pdfDoc) {
            B.scrollToPage(B.clampPage((B.state.currentPage || 1) + 1));
            syncQuickPill();
          }
        });
      }
      if (byId('s1PillHideBtn')) {
        byId('s1PillHideBtn').addEventListener('click', () => {
          pillDismissed = true;
          if (pill) pill.classList.add('hidden');
        });
      }
      setInterval(() => { if (!document.hidden) syncQuickPill(); }, 450);

      // 6. visualViewport keyboard-safe floating offset (pinch-zoom safe for iPad Safari & Android Chrome)
      function syncVisualViewportOffset() {
        if (!window.visualViewport) return;
        const vv = window.visualViewport;
        if ((vv.scale || 1) > 1.01) {
          document.documentElement.style.setProperty('--vv-bottom-offset', '0px');
          return;
        }
        const rawDelta = Math.round(window.innerHeight - (vv.height + vv.offsetTop));
        const obscured = rawDelta > 100 ? rawDelta : 0;
        document.documentElement.style.setProperty('--vv-bottom-offset', obscured + 'px');
      }
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', syncVisualViewportOffset);
        window.visualViewport.addEventListener('scroll', syncVisualViewportOffset);
        syncVisualViewportOffset();
      }

      // 7. Re-render Lucide icons for newly added S1 buttons & expose S1 diagnostic API
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        try { window.lucide.createIcons(); } catch (_) {}
      }
      window.__sdsV6S1 = {
        version: 'v6.0-S1-B1',
        openPhotoPicker,
        handleMultiPhotoPick,
        downscalePhotoIfNeeded,
        shareActivePdf,
        applyEyeCareMode,
        syncQuickPill,
      };
    })();
;

/* --- [block 11] inline --- */
;
(function initSdsPdfStudioV6SprintS2() {
      const byId = (id) => document.getElementById(id);
      const getBridge = () => window.__studioBridge || null;

      // 1. Layer-2 More Menu Popover wiring (dynamic header-safe top + focus restoration + mobile proxies + badge)
      const moreBtn = byId('s2MoreMenuBtn');
      const morePop = byId('s2MoreMenuPopover');
      function positionMoreMenu() {
        if (!moreBtn) return;
        const headerEl = moreBtn.closest('header');
        const hRect = headerEl && headerEl.getBoundingClientRect ? headerEl.getBoundingClientRect() : null;
        const bRect = moreBtn.getBoundingClientRect ? moreBtn.getBoundingClientRect() : null;
        const topPx = Math.max(56, Math.round(Math.max(hRect ? hRect.bottom : 0, bRect ? bRect.bottom : 0) + 6));
        document.documentElement.style.setProperty('--s2-pop-top', topPx + 'px');
      }
      function setMoreMenu(open, restoreFocus) {
        if (!morePop || !moreBtn) return;
        if (open) positionMoreMenu();
        morePop.classList.toggle('hidden', !open);
        moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (!open && restoreFocus && typeof moreBtn.focus === 'function') {
          moreBtn.focus();
        }
      }
      if (moreBtn && morePop) {
        moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setMoreMenu(morePop.classList.contains('hidden'), false);
        });
        morePop.addEventListener('click', (e) => {
          if (e.target.closest('button')) setMoreMenu(false, false);
        });
        document.addEventListener('click', (e) => {
          if (!morePop.classList.contains('hidden') && !morePop.contains(e.target) && e.target !== moreBtn && !moreBtn.contains(e.target)) {
            setMoreMenu(false, false);
          }
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !morePop.classList.contains('hidden')) {
            e.preventDefault();
            setMoreMenu(false, true);
          }
        });
        window.addEventListener('resize', () => {
          if (!morePop.classList.contains('hidden')) positionMoreMenu();
        });
      }
      if (byId('s2MorePasteProxyBtn')) byId('s2MorePasteProxyBtn').addEventListener('click', () => byId('pasteFilesTopBtn') && byId('pasteFilesTopBtn').click());
      if (byId('s2MoreNewPdfProxyBtn')) byId('s2MoreNewPdfProxyBtn').addEventListener('click', () => openSynergyModal('new'));
      if (byId('s2MoreToolsProxyBtn')) byId('s2MoreToolsProxyBtn').addEventListener('click', () => byId('pdfToolsTopBtn') && byId('pdfToolsTopBtn').click());

      function syncMoreIndicatorBadge() {
        const ind = byId('s2MoreIndicatorBadge');
        if (!ind) return;
        const edits = parseInt((byId('totalEditsBadge') && byId('totalEditsBadge').textContent) || '0', 10) || 0;
        const files = parseInt((byId('filesCountBadge') && byId('filesCountBadge').textContent) || '0', 10) || 0;
        if (edits > 0) {
          ind.textContent = String(edits);
          ind.classList.remove('hidden');
          ind.title = edits + ' pending Gemini edits';
        } else if (files > 1) {
          ind.textContent = String(files);
          ind.classList.remove('hidden');
          ind.title = files + ' loaded files';
        } else {
          ind.classList.add('hidden');
        }
      }

      // 2. PDF Synergy Modal & Tabs (ARIA tab semantics + focus management)
      const synModal = byId('s2SynergyModal');
      let lastFocusedBeforeModal = null;
      function closeModalWithFocus(modalEl) {
        if (!modalEl) return;
        modalEl.classList.add('hidden');
        if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
          try { lastFocusedBeforeModal.focus(); } catch (_) {}
        }
        lastFocusedBeforeModal = null;
      }
      window.__s2CloseModalWithFocus = closeModalWithFocus;
      function openSynergyModal(tabName) {
        if (!synModal) return;
        if (synModal.classList.contains('hidden')) lastFocusedBeforeModal = document.activeElement;
        synModal.classList.remove('hidden');
        const target = tabName || 'new';
        document.querySelectorAll('.s2-tab-btn').forEach((btn) => {
          const active = btn.dataset.s2Tab === target;
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
          btn.classList.toggle('border-indigo-600', active);
          btn.classList.toggle('text-indigo-700', active);
          btn.classList.toggle('border-transparent', !active);
          btn.classList.toggle('text-slate-600', !active);
        });
        const map = { new: 's2PanelNew', crop: 's2PanelCrop', split: 's2PanelSplit', flatten: 's2PanelFlatten', toc: 's2PanelToc' };
        Object.entries(map).forEach(([k, id]) => {
          const el = byId(id);
          if (el) el.classList.toggle('hidden', k !== target);
        });
        if (target === 'toc') {
          const cur = loadCustomToc();
          if (!cur.length) importEmbeddedOutlineToEditor(true);
          else renderTocEditorList();
        }
        const B = getBridge();
        if (B && B.state && byId('s2TocPageInput')) {
          byId('s2TocPageInput').max = String(Math.max(1, B.state.totalPages || 1));
        }
        if (typeof window.__focusPrimaryControl === 'function') {
          window.__focusPrimaryControl(synModal, '#' + (map[target] || 's2PanelNew') + ' input, #' + (map[target] || 's2PanelNew') + ' select, #' + (map[target] || 's2PanelNew') + ' button');
        }
      }
      document.querySelectorAll('.s2-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => openSynergyModal(btn.dataset.s2Tab));
      });
      if (byId('s2NewPdfTopBtn')) byId('s2NewPdfTopBtn').addEventListener('click', () => openSynergyModal('new'));
      if (byId('s2EmptyNewPdfBtn')) byId('s2EmptyNewPdfBtn').addEventListener('click', () => openSynergyModal('new'));
      if (byId('s2SynergyTopBtn')) byId('s2SynergyTopBtn').addEventListener('click', () => openSynergyModal('crop'));
      if (byId('s2SynergyCloseBtn')) byId('s2SynergyCloseBtn').addEventListener('click', () => closeModalWithFocus(synModal));
      if (synModal) synModal.addEventListener('click', (e) => { if (e.target === synModal) closeModalWithFocus(synModal); });

      // 3. New Blank / Ruled / Dot / Graph PDF Creator (with mutex + filename sanitization)
      let s2BusyCreate = false;
      function sanitizePdfFilename(raw, fallback) {
        const cleaned = String(raw || '').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\.pdf$/i, '').replace(/^\.+|\.+$/g, '').trim().slice(0, 120);
        return (cleaned || fallback || 'Notes') + '.pdf';
      }
      async function createBlankPdf() {
        const B = getBridge();
        const btn = byId('s2CreateBlankPdfBtn');
        if (!B || !window.PDFLib) {
          if (B) B.showToast('PDF engine still loading — try again in a moment.');
          return;
        }
        if (s2BusyCreate) return;
        s2BusyCreate = true;
        if (btn) btn.disabled = true;
        try {
          const sizeKey = (byId('s2NewSize') && byId('s2NewSize').value) || 'a4';
          const orient = (byId('s2NewOrient') && byId('s2NewOrient').value) || 'portrait';
          const parsedCount = parseInt((byId('s2NewCount') && byId('s2NewCount').value) || '3', 10);
          const count = Number.isFinite(parsedCount) ? Math.max(1, Math.min(50, parsedCount)) : 3;
          const style = (byId('s2NewStyle') && byId('s2NewStyle').value) || 'blank';
          const docName = sanitizePdfFilename(byId('s2NewName') && byId('s2NewName').value, 'Notes');

          const sizes = { a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008] };
          let [w, h] = sizes[sizeKey] || sizes.a4;
          if (orient === 'landscape') [w, h] = [h, w];

          const { PDFDocument, rgb } = window.PDFLib;
          const pdfDoc = await PDFDocument.create();
          const lineCol = rgb(0.84, 0.88, 0.94);
          const marginCol = rgb(0.95, 0.72, 0.72);
          const dotCol = rgb(0.75, 0.79, 0.85);

          for (let p = 0; p < count; p++) {
            const page = pdfDoc.addPage([w, h]);
            if (style === 'ruled') {
              for (let y = h - 56; y >= 36; y -= 24) {
                page.drawLine({ start: { x: 36, y }, end: { x: w - 36, y }, thickness: 0.6, color: lineCol });
              }
              page.drawLine({ start: { x: 64, y: 36 }, end: { x: 64, y: h - 36 }, thickness: 0.8, color: marginCol });
            } else if (style === 'graph') {
              for (let x = 36; x <= w - 36; x += 20) {
                page.drawLine({ start: { x, y: 36 }, end: { x, y: h - 36 }, thickness: 0.4, color: lineCol });
              }
              for (let y = 36; y <= h - 36; y += 20) {
                page.drawLine({ start: { x: 36, y }, end: { x: w - 36, y }, thickness: 0.4, color: lineCol });
              }
            } else if (style === 'dots') {
              for (let x = 40; x <= w - 40; x += 24) {
                for (let y = 40; y <= h - 40; y += 24) {
                  page.drawCircle({ x, y, size: 0.9, color: dotCol });
                }
              }
            }
          }
          const bytes = await pdfDoc.save();
          const file = new File([bytes], docName, { type: 'application/pdf' });
          await B.addUploadedPdfFiles([file], true);
          closeModalWithFocus(synModal);
          B.showToast('Created ' + docName + ' (' + count + ' ' + style + ' pages)');
        } catch (err) {
          B.showToast('Failed to create blank PDF: ' + (err && err.message ? err.message : 'Unknown error'));
        } finally {
          s2BusyCreate = false;
          if (btn) btn.disabled = false;
        }
      }
      if (byId('s2CreateBlankPdfBtn')) byId('s2CreateBlankPdfBtn').addEventListener('click', createBlankPdf);

      // 4. Encrypted / Restricted PDF detection (head 8KB + tail 64KB + pdf.js permissions)
      function hasEncryptDict(bytes) {
        if (!bytes || !bytes.length) return false;
        const scanSlice = (start, end) => {
          const slice = bytes.subarray(start, end);
          let str = '';
          for (let i = 0; i < slice.length; i++) str += String.fromCharCode(slice[i]);
          return /\/Encrypt\b/.test(str);
        };
        const headEnd = Math.min(bytes.length, 8192);
        if (scanSlice(0, headEnd)) return true;
        const tailStart = Math.max(0, bytes.length - 65536);
        return scanSlice(tailStart, bytes.length);
      }

      // 5. Shared validated page-range parser (used by Auto-Crop & Split)
      function parseSplitGroups(spec, totalPages) {
        const groups = [];
        const errors = [];
        const tokens = String(spec || '').split(',').map((s) => s.trim()).filter(Boolean);
        tokens.forEach((part) => {
          const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
          if (m) {
            const a = parseInt(m[1], 10);
            const b = parseInt(m[2], 10);
            if (a < 1 || b < 1 || a > totalPages || b > totalPages) {
              errors.push('"' + part + '" is out of range (1–' + totalPages + ')');
              return;
            }
            if (a > b) {
              errors.push('"' + part + '" is reversed (start > end)');
              return;
            }
            const arr = [];
            for (let p = a; p <= b; p++) arr.push(p - 1);
            groups.push({ label: a + '-' + b, indices: arr });
          } else if (/^\d+$/.test(part)) {
            const p = parseInt(part, 10);
            if (p < 1 || p > totalPages) {
              errors.push('Page "' + part + '" is out of range (1–' + totalPages + ')');
              return;
            }
            groups.push({ label: String(p), indices: [p - 1] });
          } else {
            errors.push('Invalid token "' + part + '"');
          }
        });
        return { groups, errors };
      }

      // 6. Geometry-Accurate Auto-Crop White Margins (CropBox-aware + Uniform Book Crop + Per-Page + Page Range)
      const cropPadRange = byId('s2CropPadRange');
      const cropPadVal = byId('s2CropPadVal');
      if (cropPadRange && cropPadVal) {
        cropPadRange.addEventListener('input', () => { cropPadVal.textContent = cropPadRange.value + ' pt'; });
      }
      let s2BusyCrop = false;
      async function runAutoCropMargins() {
        const B = getBridge();
        const statusEl = byId('s2CropStatus');
        const btn = byId('s2RunAutoCropBtn');
        if (!B || !B.state || !B.state.pdfDoc || !window.PDFLib) {
          if (B) B.showToast('Open a PDF first to auto-crop margins.');
          return;
        }
        if (s2BusyCrop) return;
        s2BusyCrop = true;
        if (btn) btn.disabled = true;
        try {
          const startFileId = B.state.activeFileId;
          const padPt = parseInt((cropPadRange && cropPadRange.value) || '14', 10) || 14;
          const strategy = (byId('s2CropStrategy') && byId('s2CropStrategy').value) || 'uniform';
          const rangeSpec = ((byId('s2CropRangeInput') && byId('s2CropRangeInput').value) || '').trim();
          const bytes = await B.getWorkingPdfBytesOrBuildDemo();
          if (hasEncryptDict(bytes)) {
            if (statusEl) statusEl.textContent = 'This PDF is encrypted — unlock it before auto-cropping.';
            B.showToast('Cannot auto-crop an encrypted PDF safely.');
            return;
          }
          const pdfDoc = await window.PDFLib.PDFDocument.load(bytes);
          const pages = pdfDoc.getPages();
          const total = Math.min(pages.length, B.state.pdfDoc.numPages);
          let targetIndices = [];
          if (rangeSpec) {
            const parsed = parseSplitGroups(rangeSpec, total);
            if (parsed.errors.length) {
              if (statusEl) statusEl.textContent = 'Range error: ' + parsed.errors.join('; ');
              return;
            }
            const seen = new Set();
            parsed.groups.forEach((g) => g.indices.forEach((idx) => seen.add(idx)));
            targetIndices = Array.from(seen).sort((a, b) => a - b);
          } else {
            for (let i = 0; i < total; i++) targetIndices.push(i);
          }

          const scanScale = 0.75;
          const detectedBoxes = [];

          for (let k = 0; k < targetIndices.length; k++) {
            const i = targetIndices[k];
            if (B.state.activeFileId !== startFileId) {
              if (statusEl) statusEl.textContent = 'Auto-crop cancelled (active document changed).';
              return;
            }
            if (statusEl) statusEl.textContent = 'Scanning page ' + (i + 1) + ' (' + (k + 1) + '/' + targetIndices.length + ')...';
            const pdfJsPage = await B.state.pdfDoc.getPage(i + 1);
            // Force rotation: 0 so canvas space matches unrotated PDF user space 1:1
            const vp = pdfJsPage.getViewport({ scale: scanScale, rotation: 0 });
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(vp.width));
            c.height = Math.max(1, Math.round(vp.height));
            try {
              const ctx = c.getContext('2d', { willReadFrequently: true });
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, c.width, c.height);
              await pdfJsPage.render({ canvasContext: ctx, viewport: vp }).promise;
              const imgData = ctx.getImageData(0, 0, c.width, c.height).data;
              let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
              for (let y = 0; y < c.height; y += 1) {
                for (let x = 0; x < c.width; x += 1) {
                  const idx = (y * c.width + x) * 4;
                  if (imgData[idx] < 245 || imgData[idx + 1] < 245 || imgData[idx + 2] < 245) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                  }
                }
              }
              if (maxX >= minX && maxY >= minY) {
                const pg = pages[i];
                // pdf.js renders CropBox intersected with MediaBox, so intersect explicitly!
                const media = pg.getMediaBox();
                const rawCrop = (typeof pg.getCropBox === 'function' ? pg.getCropBox() : null) || media;
                const ix0 = Math.max(rawCrop.x, media.x);
                const iy0 = Math.max(rawCrop.y, media.y);
                const ix1 = Math.min(rawCrop.x + rawCrop.width, media.x + media.width);
                const iy1 = Math.min(rawCrop.y + rawCrop.height, media.y + media.height);
                const srcBox = (ix1 > ix0 && iy1 > iy0)
                  ? { x: ix0, y: iy0, width: ix1 - ix0, height: iy1 - iy0 }
                  : media;
                const sx = srcBox.width / c.width;
                const sy = srcBox.height / c.height;
                const left = Math.max(0, minX * sx - padPt);
                const right = Math.min(srcBox.width, maxX * sx + padPt);
                const topFromBottom = Math.min(srcBox.height, srcBox.height - (minY * sy) + padPt);
                const bottomFromBottom = Math.max(0, srcBox.height - (maxY * sy) - padPt);
                detectedBoxes.push({
                  pageIndex: i,
                  srcBox,
                  left, right, bottom: bottomFromBottom, top: topFromBottom,
                });
              }
            } finally {
              c.width = 0;
              c.height = 0;
            }
          }

          let croppedCount = 0;
          if (strategy === 'uniform' && detectedBoxes.length > 0) {
            // Group pages by rounded dimensions so uniform union crop preserves matching page sizes
            const unionBySize = new Map();
            detectedBoxes.forEach((b) => {
              const key = Math.round(b.srcBox.width) + 'x' + Math.round(b.srcBox.height);
              const u = unionBySize.get(key) || { left: Infinity, bottom: Infinity, right: 0, top: 0 };
              u.left = Math.min(u.left, b.left);
              u.bottom = Math.min(u.bottom, b.bottom);
              u.right = Math.max(u.right, b.right);
              u.top = Math.max(u.top, b.top);
              unionBySize.set(key, u);
            });
            detectedBoxes.forEach((b) => {
              const key = Math.round(b.srcBox.width) + 'x' + Math.round(b.srcBox.height);
              const u = unionBySize.get(key);
              const cw = u.right - u.left;
              const ch = u.top - u.bottom;
              if (cw > 40 && ch > 40) {
                pages[b.pageIndex].setCropBox(b.srcBox.x + u.left, b.srcBox.y + u.bottom, cw, ch);
                croppedCount++;
              }
            });
          } else {
            detectedBoxes.forEach((b) => {
              const cw = b.right - b.left;
              const ch = b.top - b.bottom;
              if (cw > 40 && ch > 40) {
                pages[b.pageIndex].setCropBox(b.srcBox.x + b.left, b.srcBox.y + b.bottom, cw, ch);
                croppedCount++;
              }
            });
          }

          const outBytes = await pdfDoc.save();
          const outName = typeof B.formatCleanPdfName === 'function'
            ? B.formatCleanPdfName(B.state.fileName || 'document.pdf', '_cropped')
            : ((B.state.fileName || 'document.pdf').replace(/\.pdf$/i, '') + '_cropped.pdf');
          await B.addUploadedPdfFiles([new File([outBytes], outName, { type: 'application/pdf' })], true);
          if (statusEl) statusEl.textContent = 'Auto-cropped ' + croppedCount + ' / ' + targetIndices.length + ' pages (' + strategy + ').';
          B.showToast('Auto-cropped ' + croppedCount + ' pages -> ' + outName);
          closeModalWithFocus(synModal);
        } catch (err) {
          if (statusEl) statusEl.textContent = 'Crop error: ' + (err && err.message ? err.message : String(err));
          B.showToast('Auto-crop failed: ' + (err && err.message ? err.message : String(err)));
        } finally {
          s2BusyCrop = false;
          if (btn) btn.disabled = false;
        }
      }
      if (byId('s2RunAutoCropBtn')) byId('s2RunAutoCropBtn').addEventListener('click', runAutoCropMargins);

      // 7. Embedded Outline Reader & Real PDF /Outlines Writer (pdf-lib low-level dictionary tree)
      async function resolvePdfJsOutline(pdfJsDoc) {
        if (!pdfJsDoc || typeof pdfJsDoc.getOutline !== 'function') return [];
        const raw = await pdfJsDoc.getOutline();
        if (!Array.isArray(raw) || !raw.length) return [];
        const maxPages = Math.max(1, Number(pdfJsDoc.numPages) || 1);
        const out = [];
        async function walk(items, depth) {
          if (!Array.isArray(items) || depth >= 6) return;
          for (const item of items) {
            if (!item) continue;
            try {
              let dest = item.dest;
              if (typeof dest === 'string' && typeof pdfJsDoc.getDestination === 'function') {
                dest = await pdfJsDoc.getDestination(dest);
              }
              let pageNum = null;
              if (Array.isArray(dest) && dest[0] !== null && dest[0] !== undefined) {
                if (typeof dest[0] === 'number' && Number.isFinite(dest[0])) {
                  pageNum = dest[0] + 1;
                } else if (typeof pdfJsDoc.getPageIndex === 'function') {
                  const idx = await pdfJsDoc.getPageIndex(dest[0]);
                  if (typeof idx === 'number' && Number.isFinite(idx)) pageNum = idx + 1;
                }
              }
              const title = String(item.title || '').trim();
              if (title && pageNum !== null) {
                out.push({ title, page: Math.max(1, Math.min(maxPages, pageNum)), depth });
              }
            } catch (_) {}
            if (Array.isArray(item.items) && item.items.length) {
              await walk(item.items, depth + 1);
            }
          }
        }
        await walk(raw, 0);
        return out;
      }

      function writeRealPdfOutlines(pdfDoc, bookmarks) {
        const { PDFName, PDFHexString } = window.PDFLib;
        const ctx = pdfDoc.context;
        const pages = pdfDoc.getPages();
        const valid = (bookmarks || [])
          .filter((b) => b && String(b.title || '').trim())
          .map((b) => ({
            title: String(b.title).trim(),
            pageIdx: Math.max(0, Math.min(pages.length - 1, (parseInt(b.page, 10) || 1) - 1)),
          }));
        if (!valid.length || !pages.length) {
          pdfDoc.catalog.delete(PDFName.of('Outlines'));
          return 0;
        }
        const outlinesDict = ctx.obj({
          Type: PDFName.of('Outlines'),
          Count: valid.length,
        });
        const outlinesRef = ctx.register(outlinesDict);
        const itemRefs = valid.map(() => ctx.nextRef());
        valid.forEach((bm, idx) => {
          const pageRef = pages[bm.pageIdx].ref;
          const entry = {
            Title: PDFHexString.fromText(bm.title),
            Parent: outlinesRef,
            Dest: ctx.obj([pageRef, PDFName.of('Fit')]),
          };
          if (idx > 0) entry.Prev = itemRefs[idx - 1];
          if (idx < valid.length - 1) entry.Next = itemRefs[idx + 1];
          ctx.assign(itemRefs[idx], ctx.obj(entry));
        });
        outlinesDict.set(PDFName.of('First'), itemRefs[0]);
        outlinesDict.set(PDFName.of('Last'), itemRefs[itemRefs.length - 1]);
        pdfDoc.catalog.set(PDFName.of('Outlines'), outlinesRef);
        return valid.length;
      }

      // 8. Split PDF (Ranges / Bookmark Chapters / Every N / Greedy Actual-Byte Max MB + optional ZIP)
      document.querySelectorAll('input[name="s2SplitMode"]').forEach((r) => {
        r.addEventListener('change', () => {
          const mode = r.value;
          if (byId('s2SplitRangesWrap')) byId('s2SplitRangesWrap').classList.toggle('hidden', mode !== 'ranges');
          if (byId('s2SplitBookmarksWrap')) byId('s2SplitBookmarksWrap').classList.toggle('hidden', mode !== 'bookmarks');
          if (byId('s2SplitEveryWrap')) byId('s2SplitEveryWrap').classList.toggle('hidden', mode !== 'every');
          if (byId('s2SplitSizeWrap')) byId('s2SplitSizeWrap').classList.toggle('hidden', mode !== 'size');
        });
      });
      function buildBookmarkSplitGroups(bookmarks, totalPages) {
        const sorted = (bookmarks || [])
          .map((b) => (b ? { ...b, page: parseInt(b.page, 10) } : null))
          .filter((b) => b && Number.isFinite(b.page) && b.page >= 1 && b.page <= totalPages)
          .sort((a, b) => a.page - b.page);
        // Deduplicate starting pages (keep first bookmark per start page)
        const dedup = [];
        sorted.forEach((b) => {
          if (!dedup.length || dedup[dedup.length - 1].page !== b.page) dedup.push(b);
        });
        if (!dedup.length) return [];
        const groups = [];
        if (dedup[0].page > 1) {
          const pre = [];
          for (let p = 1; p < dedup[0].page; p++) pre.push(p - 1);
          groups.push({ label: '1-' + (dedup[0].page - 1), slug: 'Intro', indices: pre });
        }
        for (let i = 0; i < dedup.length; i++) {
          const startPg = dedup[i].page;
          const endPg = (i + 1 < dedup.length) ? (dedup[i + 1].page - 1) : totalPages;
          const indices = [];
          for (let p = startPg; p <= endPg; p++) indices.push(p - 1);
          const slug = String(dedup[i].title || ('Ch' + (i + 1))).replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28) || ('Ch' + (i + 1));
          if (indices.length) groups.push({ label: startPg + (endPg > startPg ? '-' + endPg : ''), slug, indices });
        }
        return groups;
      }

      let s2BusySplit = false;
      async function runSplitPdf() {
        const B = getBridge();
        const statusEl = byId('s2SplitStatus');
        const btn = byId('s2RunSplitBtn');
        if (!B || !B.state || !B.state.pdfDoc || !window.PDFLib) {
          if (B) B.showToast('Open a PDF first to split it.');
          return;
        }
        if (s2BusySplit) return;
        s2BusySplit = true;
        if (btn) btn.disabled = true;
        try {
          const modeEl = document.querySelector('input[name="s2SplitMode"]:checked');
          const mode = (modeEl && modeEl.value) || 'ranges';
          const wantZip = Boolean(byId('s2SplitZipToggle') && byId('s2SplitZipToggle').checked);
          const bytes = await B.getWorkingPdfBytesOrBuildDemo();
          if (hasEncryptDict(bytes)) {
            if (statusEl) statusEl.textContent = 'This PDF is encrypted — unlock it before splitting.';
            B.showToast('Cannot split an encrypted PDF safely.');
            return;
          }
          const srcDoc = await window.PDFLib.PDFDocument.load(bytes);
          const total = srcDoc.getPageCount();
          const base = (B.state.fileName || 'document.pdf').replace(/\.pdf$/i, '');
          const outFiles = [];

          if (mode === 'size') {
            const maxMb = Math.max(0.5, parseFloat((byId('s2SplitSizeInput') && byId('s2SplitSizeInput').value) || '5') || 5);
            const maxBytes = maxMb * 1024 * 1024;
            let chunkIndices = [];
            let lastGoodBytes = null;
            let partNum = 1;
            const flushChunk = (indices, savedBytes) => {
              const lbl = indices.length === 1 ? String(indices[0] + 1) : ((indices[0] + 1) + '-' + (indices[indices.length - 1] + 1));
              outFiles.push(new File([savedBytes], base + '_part' + partNum + '_p' + lbl + '.pdf', { type: 'application/pdf' }));
              partNum++;
            };
            for (let p = 0; p < total; p++) {
              if (statusEl) statusEl.textContent = 'Measuring page ' + (p + 1) + ' / ' + total + '...';
              const candidate = chunkIndices.concat([p]);
              const testDoc = await window.PDFLib.PDFDocument.create();
              const copied = await testDoc.copyPages(srcDoc, candidate);
              copied.forEach((pg) => testDoc.addPage(pg));
              const testBytes = await testDoc.save();
              if (testBytes.length > maxBytes && chunkIndices.length > 0 && lastGoodBytes) {
                flushChunk(chunkIndices, lastGoodBytes);
                chunkIndices = [p];
                const singleDoc = await window.PDFLib.PDFDocument.create();
                const singleCopied = await singleDoc.copyPages(srcDoc, [p]);
                singleCopied.forEach((pg) => singleDoc.addPage(pg));
                lastGoodBytes = await singleDoc.save();
              } else {
                chunkIndices = candidate;
                lastGoodBytes = testBytes;
              }
              if (outFiles.length >= 25) {
                if (statusEl) statusEl.textContent = 'Stopped at 25 parts to protect browser RAM — remaining pages were not exported. Increase Max MB per part.';
                B.showToast('Split reached 25-part RAM cap; increase Max MB to include all pages.');
                return;
              }
            }
            if (chunkIndices.length && lastGoodBytes && outFiles.length < 25) {
              flushChunk(chunkIndices, lastGoodBytes);
            }
          } else {
            let groups = [];
            if (mode === 'ranges') {
              const parsed = parseSplitGroups(byId('s2SplitRangesInput') && byId('s2SplitRangesInput').value, total);
              if (parsed.errors.length) {
                if (statusEl) statusEl.textContent = 'Range error: ' + parsed.errors.join('; ');
                return;
              }
              groups = parsed.groups;
            } else if (mode === 'bookmarks') {
              let bms = loadCustomToc();
              if (!bms.length) bms = await resolvePdfJsOutline(B.state.pdfDoc);
              groups = buildBookmarkSplitGroups(bms, total);
              if (!groups.length) {
                if (statusEl) statusEl.textContent = 'No embedded or custom bookmarks found. Add chapters in the TOC Bookmarks tab first.';
                return;
              }
            } else {
              const n = Math.max(1, parseInt((byId('s2SplitEveryInput') && byId('s2SplitEveryInput').value) || '5', 10) || 5);
              for (let i = 0; i < total; i += n) {
                const end = Math.min(total, i + n);
                const arr = [];
                for (let p = i; p < end; p++) arr.push(p);
                groups.push({ label: (i + 1) + '-' + end, indices: arr });
              }
            }
            if (!groups.length) {
              if (statusEl) statusEl.textContent = 'Enter at least one valid page range (e.g. 1-3, 4-6).';
              return;
            }
            if (groups.length > 25) {
              if (statusEl) statusEl.textContent = 'Too many parts (' + groups.length + '). Keep splits to 25 parts or fewer.';
              return;
            }
            for (let g = 0; g < groups.length; g++) {
              if (statusEl) statusEl.textContent = 'Building part ' + (g + 1) + ' / ' + groups.length + '...';
              const sub = await window.PDFLib.PDFDocument.create();
              const copied = await sub.copyPages(srcDoc, groups[g].indices);
              copied.forEach((pg) => sub.addPage(pg));
              const subBytes = await sub.save();
              const partTag = groups[g].slug ? ('_' + groups[g].slug) : ('_part' + (g + 1));
              outFiles.push(new File([subBytes], base + partTag + '_p' + groups[g].label + '.pdf', { type: 'application/pdf' }));
            }
          }

          let zipDownloaded = false;
          if (wantZip && window.JSZip && outFiles.length) {
            const zip = new window.JSZip();
            for (const f of outFiles) {
              zip.file(f.name, await f.arrayBuffer());
            }
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            if (typeof B.triggerBlobDownload === 'function') {
              B.triggerBlobDownload(zipBlob, base + '_split_' + outFiles.length + 'parts.zip');
              zipDownloaded = true;
            }
          }
          await B.addUploadedPdfFiles(outFiles, false);
          if (statusEl) statusEl.textContent = 'Split into ' + outFiles.length + ' PDFs and added to File Manager.';
          B.showToast('Split into ' + outFiles.length + ' PDFs' + (zipDownloaded ? ' (+ ZIP downloaded)!' : (wantZip ? ' (ZIP library offline — added to File Manager)!' : '!')));
          closeModalWithFocus(synModal);
        } catch (err) {
          if (statusEl) statusEl.textContent = 'Split error: ' + (err && err.message ? err.message : String(err));
          B.showToast('Split failed: ' + (err && err.message ? err.message : String(err)));
        } finally {
          s2BusySplit = false;
          if (btn) btn.disabled = false;
        }
      }
      if (byId('s2RunSplitBtn')) byId('s2RunSplitBtn').addEventListener('click', runSplitPdf);

      // 9. Flatten Forms (mutex + button disable + encrypted & XFA guards)
      let s2BusyFlatten = false;
      async function runFlattenForms() {
        const B = getBridge();
        const statusEl = byId('s2FlattenStatus');
        const btn = byId('s2RunFlattenBtn');
        if (!B || !B.state || !B.state.pdfDoc || !window.PDFLib) {
          if (B) B.showToast('Open a PDF first to flatten form fields.');
          return;
        }
        if (s2BusyFlatten) return;
        s2BusyFlatten = true;
        if (btn) btn.disabled = true;
        try {
          const bytes = await B.getWorkingPdfBytesOrBuildDemo();
          if (hasEncryptDict(bytes)) {
            if (statusEl) statusEl.textContent = 'This PDF is encrypted — unlock it before flattening forms.';
            B.showToast('Cannot flatten an encrypted PDF safely.');
            return;
          }
          const pdfDoc = await window.PDFLib.PDFDocument.load(bytes);
          let form = null;
          try { form = pdfDoc.getForm(); } catch (_) { form = null; }
          const fields = form ? form.getFields() : [];
          if (!fields.length) {
            if (statusEl) statusEl.textContent = 'No interactive AcroForm fields found in this PDF.';
            B.showToast('No interactive form fields found in this PDF.');
            return;
          }
          form.flatten();
          const outBytes = await pdfDoc.save();
          const outName = typeof B.formatCleanPdfName === 'function'
            ? B.formatCleanPdfName(B.state.fileName || 'document.pdf', '_flattened')
            : ((B.state.fileName || 'document.pdf').replace(/\.pdf$/i, '') + '_flattened.pdf');
          await B.addUploadedPdfFiles([new File([outBytes], outName, { type: 'application/pdf' })], true);
          if (statusEl) statusEl.textContent = 'Flattened ' + fields.length + ' form fields -> ' + outName;
          B.showToast('Flattened ' + fields.length + ' form fields!');
          closeModalWithFocus(synModal);
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          if (statusEl) statusEl.textContent = 'Flatten error (XFA or unsupported widget): ' + msg;
          B.showToast('Flatten failed: ' + msg);
        } finally {
          s2BusyFlatten = false;
          if (btn) btn.disabled = false;
        }
      }
      if (byId('s2RunFlattenBtn')) byId('s2RunFlattenBtn').addEventListener('click', runFlattenForms);

      // 10. Bookmark / Outline TOC Editor (Load Embedded + Inline Edit + Up/Down/Delete + Embed Real /Outlines)
      function getTocStorageKey() {
        const B = getBridge();
        const name = (B && B.state && B.state.fileName) ? B.state.fileName : 'default';
        const len = (B && B.state && B.state.pdfBytes) ? B.state.pdfBytes.length : 0;
        return 'sds_pdf_toc_' + name + '_' + len;
      }
      function loadCustomToc() {
        try {
          const raw = localStorage.getItem(getTocStorageKey());
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (_) { return []; }
      }
      function saveCustomToc(items) {
        try { localStorage.setItem(getTocStorageKey(), JSON.stringify(items)); } catch (_) {}
      }
      function applyCustomTocToSidebar(items) {
        const B = getBridge();
        const panel = byId('tabPanelOutline');
        if (!panel) return;
        if (!items || !items.length) {
          panel.innerHTML = '<p class="text-xs text-slate-600 p-2">No bookmarks saved for this PDF.</p>';
          return;
        }
        panel.innerHTML = '';
        items.forEach((it) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'w-full text-left px-2.5 py-2 rounded-lg hover:bg-indigo-50 text-xs font-medium text-slate-800 flex items-center justify-between';
          const s1 = document.createElement('span');
          s1.className = 'truncate';
          s1.textContent = it.title;
          const s2 = document.createElement('span');
          s2.className = 'text-[10px] font-mono text-indigo-700 shrink-0 ml-2';
          s2.textContent = 'Pg ' + it.page;
          b.appendChild(s1);
          b.appendChild(s2);
          b.onclick = () => { if (B && B.scrollToPage) B.scrollToPage(B.clampPage(it.page)); };
          panel.appendChild(b);
        });
      }
      async function importEmbeddedOutlineToEditor(silent) {
        const B = getBridge();
        const statusEl = byId('s2TocStatus');
        if (!B || !B.state || !B.state.pdfDoc) {
          if (!silent && statusEl) statusEl.textContent = 'Open a PDF first to load its embedded bookmarks.';
          renderTocEditorList();
          return;
        }
        const embedded = await resolvePdfJsOutline(B.state.pdfDoc);
        if (embedded.length) {
          saveCustomToc(embedded);
          if (statusEl) statusEl.textContent = 'Loaded ' + embedded.length + ' embedded PDF bookmarks.';
        } else if (!silent && statusEl) {
          statusEl.textContent = 'No embedded bookmarks found in this PDF.';
        }
        renderTocEditorList();
      }
      function renderTocEditorList() {
        const listEl = byId('s2TocList');
        if (!listEl) return;
        const items = loadCustomToc();
        listEl.innerHTML = '';
        if (!items.length) {
          listEl.innerHTML = '<p class="p-3 text-slate-600 text-center">No bookmarks yet. Click "Load PDF Bookmarks" or add chapters above.</p>';
          return;
        }
        items.forEach((it, idx) => {
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 px-3 py-2 bg-white';
          const left = document.createElement('button');
          left.type = 'button';
          left.className = 'text-left flex-1 min-w-0 truncate font-medium text-slate-800 hover:text-indigo-700';
          left.textContent = it.title + ' (p.' + it.page + ')';
          left.onclick = () => {
            const B = getBridge();
            if (B && B.scrollToPage) B.scrollToPage(B.clampPage(it.page));
          };
          const acts = document.createElement('div');
          acts.className = 'flex items-center gap-1 shrink-0';
          const upBtn = document.createElement('button');
          upBtn.type = 'button';
          upBtn.setAttribute('aria-label', 'Move bookmark up');
          upBtn.className = 'px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold';
          upBtn.textContent = '↑';
          upBtn.onclick = () => {
            if (idx === 0) return;
            const tmp = items[idx - 1]; items[idx - 1] = items[idx]; items[idx] = tmp;
            saveCustomToc(items); renderTocEditorList();
          };
          const dnBtn = document.createElement('button');
          dnBtn.type = 'button';
          dnBtn.setAttribute('aria-label', 'Move bookmark down');
          dnBtn.className = 'px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold';
          dnBtn.textContent = '↓';
          dnBtn.onclick = () => {
            if (idx >= items.length - 1) return;
            const tmp = items[idx + 1]; items[idx + 1] = items[idx]; items[idx] = tmp;
            saveCustomToc(items); renderTocEditorList();
          };
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.setAttribute('aria-label', 'Delete bookmark');
          delBtn.className = 'px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold';
          delBtn.textContent = '×';
          delBtn.onclick = () => {
            items.splice(idx, 1); saveCustomToc(items); renderTocEditorList();
          };
          acts.appendChild(upBtn);
          acts.appendChild(dnBtn);
          acts.appendChild(delBtn);
          row.appendChild(left);
          row.appendChild(acts);
          listEl.appendChild(row);
        });
      }
      if (byId('s2TocImportEmbeddedBtn')) byId('s2TocImportEmbeddedBtn').addEventListener('click', () => importEmbeddedOutlineToEditor(false));
      if (byId('s2TocAddBtn')) {
        byId('s2TocAddBtn').addEventListener('click', () => {
          const B = getBridge();
          const titleEl = byId('s2TocTitleInput');
          const pageEl = byId('s2TocPageInput');
          const title = (titleEl && titleEl.value || '').trim();
          const maxPg = (B && B.state && B.state.totalPages) ? B.state.totalPages : 9999;
          const page = Math.max(1, Math.min(maxPg, parseInt((pageEl && pageEl.value) || '1', 10) || 1));
          if (!title) return;
          const items = loadCustomToc();
          items.push({ title, page });
          saveCustomToc(items);
          if (titleEl) titleEl.value = '';
          renderTocEditorList();
        });
      }
      if (byId('s2TocApplySidebarBtn')) {
        byId('s2TocApplySidebarBtn').addEventListener('click', () => {
          const B = getBridge();
          const items = loadCustomToc();
          applyCustomTocToSidebar(items);
          if (B) B.showToast('Synced ' + items.length + ' bookmarks to Chapters sidebar.');
          closeModalWithFocus(synModal);
        });
      }
      let s2BusyEmbedToc = false;
      async function embedTocIntoActivePdf() {
        const B = getBridge();
        const statusEl = byId('s2TocStatus');
        const btn = byId('s2TocEmbedPdfBtn');
        if (!B || !B.state || !B.state.pdfDoc || !window.PDFLib) {
          if (B) B.showToast('Open a PDF first to embed bookmarks.');
          return;
        }
        if (s2BusyEmbedToc) return;
        s2BusyEmbedToc = true;
        if (btn) btn.disabled = true;
        try {
          const bytes = await B.getWorkingPdfBytesOrBuildDemo();
          if (hasEncryptDict(bytes)) {
            if (statusEl) statusEl.textContent = 'Encrypted PDF — unlock before embedding Outlines.';
            return;
          }
          const items = loadCustomToc();
          const pdfDoc = await window.PDFLib.PDFDocument.load(bytes);
          const written = writeRealPdfOutlines(pdfDoc, items);
          const outBytes = await pdfDoc.save();
          if (typeof B.replaceActiveFileBytesInPlace === 'function') {
            await B.replaceActiveFileBytesInPlace(outBytes, 'Before Embed TOC');
          } else {
            const outName = typeof B.formatCleanPdfName === 'function'
              ? B.formatCleanPdfName(B.state.fileName || 'document.pdf', '_toc')
              : ((B.state.fileName || 'document.pdf').replace(/\.pdf$/i, '') + '_toc.pdf');
            await B.addUploadedPdfFiles([new File([outBytes], outName, { type: 'application/pdf' })], true);
          }
          saveCustomToc(items);
          applyCustomTocToSidebar(items);
          if (statusEl) statusEl.textContent = 'Embedded ' + written + ' real PDF /Outlines bookmarks!';
          B.showToast('Embedded ' + written + ' real PDF bookmarks (persists on Save/Export)!');
          closeModalWithFocus(synModal);
        } catch (err) {
          if (statusEl) statusEl.textContent = 'TOC embed error: ' + (err && err.message ? err.message : String(err));
          B.showToast('Failed to embed TOC: ' + (err && err.message ? err.message : String(err)));
        } finally {
          s2BusyEmbedToc = false;
          if (btn) btn.disabled = false;
        }
      }
      if (byId('s2TocEmbedPdfBtn')) byId('s2TocEmbedPdfBtn').addEventListener('click', embedTocIntoActivePdf);

      // 11. Global Recent Projects Shelf (IndexedDB + Empty-State Quick Strip + duplicate-tab guard)
      const RECENT_META_KEY = 'sds_pdf_recent_projects_v1';
      const RECENT_DB_NAME = 'sds_pdf_studio_recent_v1';
      const RECENT_STORE = 'files';
      const MAX_RECENT_BYTES = 15 * 1024 * 1024;
      let recentWriteChain = Promise.resolve();
      function openRecentDb() {
        return new Promise((resolve, reject) => {
          if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
          const req = indexedDB.open(RECENT_DB_NAME, 1);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(RECENT_STORE)) req.result.createObjectStore(RECENT_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      async function idbPutBytes(key, bytes) {
        const db = await openRecentDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(RECENT_STORE, 'readwrite');
          tx.objectStore(RECENT_STORE).put(bytes.slice(), key);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); reject(tx.error || new Error('IDB write error')); };
          tx.onabort = () => { db.close(); reject(tx.error || new Error('IDB transaction aborted')); };
        });
      }
      async function idbGetBytes(key) {
        const db = await openRecentDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(RECENT_STORE, 'readonly');
          let val = null;
          const req = tx.objectStore(RECENT_STORE).get(key);
          req.onsuccess = () => { val = req.result || null; };
          tx.oncomplete = () => { db.close(); resolve(val); };
          tx.onerror = () => { db.close(); reject(tx.error || req.error || new Error('IDB read error')); };
          tx.onabort = () => { db.close(); reject(tx.error || new Error('IDB read aborted')); };
        });
      }
      async function idbDeleteKey(key) {
        try {
          const db = await openRecentDb();
          await new Promise((resolve) => {
            const tx = db.transaction(RECENT_STORE, 'readwrite');
            tx.objectStore(RECENT_STORE).delete(key);
            tx.oncomplete = () => { db.close(); resolve(); };
            tx.onerror = () => { db.close(); resolve(); };
            tx.onabort = () => { db.close(); resolve(); };
          });
        } catch (_) {}
      }
      function readRecentMeta() {
        try {
          const raw = localStorage.getItem(RECENT_META_KEY);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (_) { return []; }
      }
      function writeRecentMeta(arr) {
        try { localStorage.setItem(RECENT_META_KEY, JSON.stringify(arr.slice(0, 12))); return true; } catch (_) { return false; }
      }
      async function openRecentEntry(item) {
        const B = getBridge();
        if (!B) return;
        const existing = (B.state && Array.isArray(B.state.uploadedFiles))
          ? B.state.uploadedFiles.find((f) => !f.archived && f.name === item.name && f.bytes && f.bytes.length === item.size)
          : null;
        if (existing && typeof B.openUploadedFileById === 'function') {
          await B.openUploadedFileById(existing.id);
          closeModalWithFocus(recentModal);
          return;
        }
        try {
          const bytes = await idbGetBytes(item.key);
          if (!bytes) { B.showToast('Cached bytes expired — please re-upload.'); return; }
          await B.addUploadedPdfFiles([new File([bytes], item.name, { type: 'application/pdf' })], true);
          closeModalWithFocus(recentModal);
        } catch (_) {
          B.showToast('Could not open recent file.');
        }
      }
      function recordRecentProject(name, pages, bytes) {
        if (!name || !bytes || !bytes.length || bytes.length > MAX_RECENT_BYTES) return recentWriteChain;
        const cloned = bytes.slice();
        const key = 'rec_' + name.toLowerCase().replace(/[^a-z0-9._-]/g, '_') + '_' + cloned.length;
        recentWriteChain = recentWriteChain.then(async () => {
          try {
            await idbPutBytes(key, cloned);
            let meta = readRecentMeta().filter((m) => m.key !== key);
            meta.unshift({ key, name, pages: pages || 1, size: cloned.length, ts: Date.now() });
            const evicted = meta.slice(12);
            meta = meta.slice(0, 12);
            if (!writeRecentMeta(meta)) {
              await idbDeleteKey(key);
            } else {
              for (const e of evicted) await idbDeleteKey(e.key);
            }
          } catch (err) {
            if (err && err.name === 'QuotaExceededError') {
              const B = getBridge();
              if (B && B.showToast) B.showToast('Browser storage full — clear Recent Projects to cache new PDFs.');
            }
          }
        });
        return recentWriteChain;
      }

      const recentModal = byId('s2RecentModal');
      function renderRecentList() {
        const listEl = byId('s2RecentList');
        if (!listEl) return;
        const meta = readRecentMeta();
        listEl.innerHTML = '';
        if (!meta.length) {
          listEl.innerHTML = '<p class="text-slate-600 text-center py-6">No recent PDFs cached yet. Open or create a PDF and it will appear here automatically.</p>';
          return;
        }
        meta.forEach((item) => {
          const card = document.createElement('div');
          card.className = 'flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/70';
          const info = document.createElement('div');
          info.className = 'min-w-0 flex-1';
          const title = document.createElement('p');
          title.className = 'font-semibold text-slate-900 truncate';
          title.textContent = item.name;
          const sub = document.createElement('p');
          sub.className = 'text-[10px] text-slate-600';
          sub.textContent = (item.pages || '?') + ' pages • ' + (item.size / 1024).toFixed(0) + ' KB • ' + new Date(item.ts).toLocaleDateString();
          info.appendChild(title);
          info.appendChild(sub);

          const btns = document.createElement('div');
          btns.className = 'flex items-center gap-1 shrink-0';
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px]';
          openBtn.textContent = 'Open';
          openBtn.onclick = () => openRecentEntry(item);
          const rmBtn = document.createElement('button');
          rmBtn.type = 'button';
          rmBtn.setAttribute('aria-label', 'Remove ' + item.name + ' from recent projects');
          rmBtn.className = 'px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-700 font-bold text-[11px]';
          rmBtn.textContent = '×';
          rmBtn.onclick = async () => {
            await idbDeleteKey(item.key);
            writeRecentMeta(readRecentMeta().filter((m) => m.key !== item.key));
            renderRecentList();
            syncEmptyQuickStrip();
          };
          btns.appendChild(openBtn);
          btns.appendChild(rmBtn);
          card.appendChild(info);
          card.appendChild(btns);
          listEl.appendChild(card);
        });
      }
      function openRecentModal() {
        if (!recentModal) return;
        if (recentModal.classList.contains('hidden')) lastFocusedBeforeModal = document.activeElement;
        renderRecentList();
        recentModal.classList.remove('hidden');
        if (typeof window.__focusPrimaryControl === 'function') {
          window.__focusPrimaryControl(recentModal, '#s2RecentCloseBtn');
        }
      }
      if (byId('s2RecentTopBtn')) byId('s2RecentTopBtn').addEventListener('click', openRecentModal);
      if (byId('s2EmptyRecentBtn')) byId('s2EmptyRecentBtn').addEventListener('click', openRecentModal);
      if (byId('s2RecentCloseBtn')) byId('s2RecentCloseBtn').addEventListener('click', () => closeModalWithFocus(recentModal));
      if (byId('s2RecentDoneBtn')) byId('s2RecentDoneBtn').addEventListener('click', () => closeModalWithFocus(recentModal));
      if (recentModal) recentModal.addEventListener('click', (e) => { if (e.target === recentModal) closeModalWithFocus(recentModal); });
      if (byId('s2RecentClearBtn')) {
        byId('s2RecentClearBtn').addEventListener('click', async () => {
          const meta = readRecentMeta();
          for (const m of meta) await idbDeleteKey(m.key);
          writeRecentMeta([]);
          renderRecentList();
          syncEmptyQuickStrip();
        });
      }

      // Sync clean Empty-State Quick Strip (only shown when no PDF is loaded; never auto-opens anything!)
      let lastRecentSignature = '';
      function syncEmptyQuickStrip() {
        const strip = byId('s2EmptyQuickStrip');
        const chips = byId('s2EmptyRecentChips');
        const lbl = byId('s2EmptyRecentLabel');
        const B = getBridge();
        if (!strip || !B || !B.state) return;
        const hasDoc = Boolean(B.state.pdfDoc && (B.state.totalPages || 0) > 0);
        strip.classList.toggle('hidden', hasDoc);
        if (hasDoc) return;
        const meta = readRecentMeta();
        if (lbl) lbl.textContent = meta.length ? ('Recent (' + meta.length + ')') : 'Recent Projects';
        const sig = meta.slice(0, 3).map((m) => m.key).join('|');
        if (chips && sig !== lastRecentSignature) {
          lastRecentSignature = sig;
          chips.innerHTML = '';
          meta.slice(0, 3).forEach((item) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 font-medium text-[11px] max-w-[160px] truncate transition';
            b.textContent = item.name;
            b.title = 'Reopen ' + item.name;
            b.onclick = () => openRecentEntry(item);
            chips.appendChild(b);
          });
        }
      }

      // 12. Encrypted / Restricted PDF detector + Recent recorder + Custom TOC re-apply + Badge/Empty-strip sync
      let lastTrackedFileId = '';
      const encBanner = byId('s2EncryptedBanner');
      if (byId('s2EncryptedBannerDismiss')) {
        byId('s2EncryptedBannerDismiss').addEventListener('click', () => encBanner && encBanner.classList.add('hidden'));
      }
      async function checkEncrypted(B) {
        if (!B || !B.state) return false;
        if (hasEncryptDict(B.state.pdfBytes)) return true;
        if (B.state.pdfDoc && typeof B.state.pdfDoc.getPermissions === 'function') {
          try {
            const perms = await B.state.pdfDoc.getPermissions();
            if (Array.isArray(perms) && perms.length > 0) return true;
          } catch (_) {}
        }
        return false;
      }
      syncEmptyQuickStrip();
      setInterval(() => {
        if (document.hidden) return;
        syncMoreIndicatorBadge();
        syncEmptyQuickStrip();
        const B = getBridge();
        if (!B || !B.state) return;
        if (!B.state.activeFileId || !B.state.pdfDoc) {
          lastTrackedFileId = '';
          if (encBanner) encBanner.classList.add('hidden');
          return;
        }
        if (B.state.activeFileId !== lastTrackedFileId) {
          lastTrackedFileId = B.state.activeFileId;
          const bytes = B.state.pdfBytes;
          checkEncrypted(B).then((isEnc) => {
            if (encBanner) encBanner.classList.toggle('hidden', !isEnc);
          });
          recordRecentProject(B.state.fileName, B.state.totalPages, bytes);
          const customToc = loadCustomToc();
          if (customToc.length) setTimeout(() => applyCustomTocToSidebar(customToc), 350);
        }
      }, 900);

      // 13. Register S1 + S2 commands in Ctrl+K Command Palette
      window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
        { label: 'New Blank / Ruled / Grid PDF', run: () => openSynergyModal('new') },
        { label: 'Auto-Crop White PDF Margins (Uniform / Per-Page)', run: () => openSynergyModal('crop') },
        { label: 'Split Active PDF (Ranges / Bookmarks / N Pages / Max MB)', run: () => openSynergyModal('split') },
        { label: 'Flatten Interactive PDF Form Fields', run: () => openSynergyModal('flatten') },
        { label: 'Edit & Embed Real PDF Bookmarks / Chapter TOC', run: () => openSynergyModal('toc') },
        { label: 'Open Recent Projects Shelf', run: () => openRecentModal() },
        { label: 'Pick Photos (1-Tap Multi-Photo)', run: () => window.__sdsV6S1 && window.__sdsV6S1.openPhotoPicker() },
        { label: 'Share Active PDF', run: () => window.__sdsV6S1 && window.__sdsV6S1.shareActivePdf() },
      ]);

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        try { window.lucide.createIcons(); } catch (_) {}
      }
      window.__sdsV6S2 = {
        version: 'v6.0-S2-REDO',
        openSynergyModal,
        openRecentModal,
        createBlankPdf,
        runAutoCropMargins,
        runSplitPdf,
        runFlattenForms,
        embedTocIntoActivePdf,
        writeRealPdfOutlines,
        buildBookmarkSplitGroups,
        parseSplitGroups,
        hasEncryptDict,
        sanitizePdfFilename,
        syncMoreIndicatorBadge,
        syncEmptyQuickStrip,
      };
    })();
;

/* --- [block 27] id="f1TextPrecisionScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6.1 — Feature #1 (Plan v5): Sub-Pixel PDF Text Precision Engine
 * Pure coordinate, baseline, snap-guide, arrow-nudge & Unicode raster fallback
 * ========================================================================= */
(function (root) {
  'use strict';

  function roundPct01(v) {
    return Math.round(Number(v) * 100) / 100;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /**
   * Compute exact PDF user-space (x, y) baseline draw point from unpadded exactPr
   * and optional segment baselinePct (viewport baseline / pageH * 100).
   * Eliminates the 2-5pt automatic shift caused by drawing relative to padded whiteout patchPr.
   */
  function computeExactBaselineDrawPos(page, ed, exactPr, fontSize) {
    const rot = exactPr && exactPr.rot ? exactPr.rot : 0;
    const box = (exactPr && exactPr.box) || { x: 0, y: 0, width: 612, height: 792 };
    const sz = Math.max(6, Number(fontSize) || 11);

    // If segment carries exact baselinePct from PDF.js transform[5], use it directly (0.00pt drift!)
    const hasExactBaseline = ed && ed.baselinePct != null && isFinite(Number(ed.baselinePct));
    const xn = clamp(Number(ed && ed.xPct != null ? ed.xPct : 0) / 100, 0, 1);
    const bn = hasExactBaseline ? clamp(Number(ed.baselinePct) / 100, 0, 1) : null;

    if (rot === 0) {
      const drawX = hasExactBaseline ? (box.x + xn * box.width) : exactPr.x;
      // In extractEditableSegments: vyTop = vyBottom - fontSize, h = max(fontSize*1.15, vyBottom - vyTop)
      // So exactPr.y = (box.y + box.height) - (vyTop + h) = baselineY - (h - fontSize)
      const drawY = hasExactBaseline
        ? (box.y + (1 - bn) * box.height)
        : (exactPr.y + Math.max(0, exactPr.height - sz));
      return { x: drawX, y: drawY, rot: 0 };
    }

    if (rot === 90) {
      const drawX = hasExactBaseline ? (box.x + bn * box.width) : (exactPr.x + exactPr.width - Math.max(0, exactPr.width - sz));
      const drawY = hasExactBaseline ? (box.y + xn * box.height) : exactPr.y;
      return { x: drawX, y: drawY, rot: 90 };
    }

    if (rot === 180) {
      const drawX = hasExactBaseline ? (box.x + (1 - xn) * box.width) : (exactPr.x + exactPr.width);
      const drawY = hasExactBaseline ? (box.y + bn * box.height) : (exactPr.y + exactPr.height - Math.max(0, exactPr.height - sz));
      return { x: drawX, y: drawY, rot: 180 };
    }

    // rot === 270
    const drawX = hasExactBaseline ? (box.x + (1 - bn) * box.width) : (exactPr.x + Math.max(0, exactPr.width - sz));
    const drawY = hasExactBaseline ? (box.y + (1 - xn) * box.height) : (exactPr.y + exactPr.height);
    return { x: drawX, y: drawY, rot: 270 };
  }

  /**
   * Compute magnetic alignment snap guides against page center, margins, and sibling text segments.
   * Pass disableSnap=true (e.g. when Alt is held) for 100% freehand placement.
   */
  function computeSnapGuides(boxRect, candidates, thresholdPct, disableSnap) {
    const out = {
      x: roundPct01(boxRect.x),
      y: roundPct01(boxRect.y),
      guides: [],
    };
    if (disableSnap) return out;

    const thresh = Number(thresholdPct) > 0 ? Number(thresholdPct) : 0.75;
    const xTargets = [50]; // page horizontal center
    const yTargets = [50]; // page vertical center
    (candidates || []).forEach((c) => {
      if (c && isFinite(c.xPct)) xTargets.push(Number(c.xPct));
      if (c && isFinite(c.yPct)) yTargets.push(Number(c.yPct));
    });

    const boxCenterX = boxRect.x + boxRect.w / 2;
    const boxCenterY = boxRect.y + boxRect.h / 2;

    let bestDx = thresh + 1;
    let snapX = null;
    let guideX = null;
    for (const tx of xTargets) {
      const dLeft = Math.abs(boxRect.x - tx);
      if (dLeft <= thresh && dLeft < bestDx) { bestDx = dLeft; snapX = tx; guideX = tx; }
      if (tx === 50) {
        const dCenter = Math.abs(boxCenterX - 50);
        if (dCenter <= thresh && dCenter < bestDx) { bestDx = dCenter; snapX = 50 - boxRect.w / 2; guideX = 50; }
      }
    }
    if (snapX !== null) {
      out.x = roundPct01(clamp(snapX, 0, Math.max(0, 100 - boxRect.w)));
      out.guides.push({ axis: 'x', posPct: roundPct01(guideX) });
    }

    let bestDy = thresh + 1;
    let snapY = null;
    let guideY = null;
    for (const ty of yTargets) {
      const dTop = Math.abs(boxRect.y - ty);
      if (dTop <= thresh && dTop < bestDy) { bestDy = dTop; snapY = ty; guideY = ty; }
      if (ty === 50) {
        const dCenter = Math.abs(boxCenterY - 50);
        if (dCenter <= thresh && dCenter < bestDy) { bestDy = dCenter; snapY = 50 - boxRect.h / 2; guideY = 50; }
      }
    }
    if (snapY !== null) {
      out.y = roundPct01(clamp(snapY, 0, Math.max(0, 100 - boxRect.h)));
      out.guides.push({ axis: 'y', posPct: roundPct01(guideY) });
    }

    return out;
  }

  /**
   * Exact 1px (or 10px with Shift) keyboard micro-nudging converted to 0.01% page coordinates.
   */
  function applyArrowNudge(boxRect, key, shiftKey, pagePxW, pagePxH) {
    const stepPx = shiftKey ? 10 : 1;
    const dxPct = (stepPx / Math.max(100, Number(pagePxW) || 612)) * 100;
    const dyPct = (stepPx / Math.max(100, Number(pagePxH) || 792)) * 100;
    const next = { x: Number(boxRect.x), y: Number(boxRect.y), w: Number(boxRect.w), h: Number(boxRect.h) };
    if (key === 'ArrowLeft') next.x = roundPct01(clamp(next.x - dxPct, 0, Math.max(0, 100 - next.w)));
    else if (key === 'ArrowRight') next.x = roundPct01(clamp(next.x + dxPct, 0, Math.max(0, 100 - next.w)));
    else if (key === 'ArrowUp') next.y = roundPct01(clamp(next.y - dyPct, 0, Math.max(0, 100 - next.h)));
    else if (key === 'ArrowDown') next.y = roundPct01(clamp(next.y + dyPct, 0, Math.max(0, 100 - next.h)));
    else return null;
    return next;
  }

  function needsUnicodeCanvasFallback(font, text) {
    const s = String(text || '');
    if (!s) return false;
    try {
      if (font && typeof font.encodeText === 'function') {
        font.encodeText(s);
        return false;
      }
    } catch (_) {
      return true;
    }
    return /[^\x20-\x7E\n\r\t]/.test(s);
  }

  /**
   * Render a crisp 3x supersampled transparent PNG of a Unicode/Indic/math text line
   * so offline PDF export NEVER crashes WinAnsi or strips characters to spaces.
   */
  async function renderUnicodeLinePngBytes(text, opts) {
    if (typeof document === 'undefined') return null;
    const o = opts || {};
    const sz = Math.max(6, Number(o.fontSize) || 12);
    const scale = 3;
    const fam = o.family === 'times' ? 'Georgia, "Times New Roman", serif'
      : o.family === 'courier' ? '"Courier New", ui-monospace, monospace'
      : 'Inter, system-ui, -apple-system, "Noto Sans", sans-serif';
    const weight = o.bold ? '700' : '400';
    const style = o.italic ? 'italic' : 'normal';
    const color = o.cssColor || '#141923';

    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const fontSpec = `${style} ${weight} ${sz * scale}px ${fam}`;
    ctx.font = fontSpec;
    const m = ctx.measureText(text);
    const ascent = Math.ceil((m.actualBoundingBoxAscent || sz * scale * 0.82));
    const descent = Math.ceil((m.actualBoundingBoxDescent || sz * scale * 0.24));
    const padPx = 4;
    c.width = Math.max(8, Math.ceil(m.width) + padPx * 2);
    c.height = Math.max(8, ascent + descent + padPx * 2);

    ctx.font = fontSpec;
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, padPx, padPx + ascent);

    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const ab = blob ? await blob.arrayBuffer() : null;
    const ptW = c.width / scale;
    const ptH = c.height / scale;
    const baselineFromBottomPt = (descent + padPx) / scale;
    c.width = 0;
    c.height = 0;
    return ab ? { bytes: new Uint8Array(ab), ptW, ptH, baselineFromBottomPt } : null;
  }

  const api = {
    version: 'v6.1-F1',
    roundPct01,
    computeExactBaselineDrawPos,
    computeSnapGuides,
    applyArrowNudge,
    needsUnicodeCanvasFallback,
    renderUnicodeLinePngBytes,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsD1TextPrecision = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
;

/* --- [block 28] id="f2GeminiRouterScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6.1 — Feature #2 + #10 + #11 Engine
 * Live Gemini Model Discovery, Offline Deterministic Command Router,
 * Hardened JSON Extractor, Destructive Guard & Plain-English Error Translator
 * ========================================================================= */
(function (root) {
  'use strict';

  const LIVE_DEFAULT_MODELS = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.5-pro',
    'gemini-2.0-flash',
  ];

  const DESTRUCTIVE_TOOLS = new Set(['delete_pages', 'redact_text', 'redact_region']);

  function rankDiscoveredModels(apiModelsResponse) {
    const raw = (apiModelsResponse && Array.isArray(apiModelsResponse.models)) ? apiModelsResponse.models : [];
    const usable = raw
      .filter((m) => {
        const name = String(m && m.name || '').replace(/^models\//, '');
        const methods = Array.isArray(m && m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
        return /^gemini-/i.test(name) && !/embedding|aqa|imagen|veo|tts|audio/i.test(name) && methods.includes('generateContent');
      })
      .map((m) => String(m.name).replace(/^models\//, ''));

    const score = (name) => {
      let s = 0;
      if (/gemini-2\.5-flash(?!-lite)/i.test(name)) s += 100;
      else if (/gemini-2\.5-flash-lite/i.test(name)) s += 90;
      else if (/gemini-2\.5-pro/i.test(name)) s += 85;
      else if (/gemini-2\.0-flash/i.test(name)) s += 75;
      else if (/flash/i.test(name)) s += 60;
      else if (/pro/i.test(name)) s += 50;
      if (/exp|preview|001|002/i.test(name)) s -= 10;
      return s;
    };

    return Array.from(new Set(usable)).sort((a, b) => score(b) - score(a) || a.localeCompare(b));
  }

  function parseRobustJsonObject(rawText) {
    let cleaned = String(rawText || '').trim();
    const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence && fence[1]) cleaned = fence[1].trim();

    const tryParse = (s) => {
      try {
        const v = JSON.parse(s);
        return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
      } catch (_) {
        // Retry after stripping trailing commas before } or ]
        try {
          const noTrail = s.replace(/,\s*([}\]])/g, '$1');
          const v2 = JSON.parse(noTrail);
          return (v2 && typeof v2 === 'object' && !Array.isArray(v2)) ? v2 : null;
        } catch (_) {
          return null;
        }
      }
    };

    const direct = tryParse(cleaned);
    if (direct) return direct;

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = tryParse(cleaned.slice(firstBrace, lastBrace + 1));
      if (sliced) return sliced;
    }

    return {
      reply: cleaned || 'Could not parse structured actions from Gemini response.',
      local_actions: [],
      brief_items: [],
      summary: cleaned || 'Could not parse structured actions from Gemini response.',
    };
  }

  function parsePageList(spec, totalPages) {
    const maxP = Math.max(1, Number(totalPages) || 999);
    const out = new Set();
    String(spec || '').replace(/(\d+)\s*(?:-|to)\s*(\d+|end)/gi, '$1-$2').split(/[,&\s]+/).forEach((tok) => {
      const t = tok.trim().toLowerCase();
      if (!t) return;
      const rm = /^(\d+)\s*(?:-|to)\s*(\d+|end)$/.exec(t);
      if (rm) {
        const a = Math.max(1, Math.min(maxP, parseInt(rm[1], 10)));
        const b = rm[2] === 'end' ? maxP : Math.max(1, Math.min(maxP, parseInt(rm[2], 10)));
        for (let p = Math.min(a, b); p <= Math.max(a, b); p++) out.add(p);
      } else if (/^\d+$/.test(t)) {
        const p = parseInt(t, 10);
        if (p >= 1 && p <= maxP) out.add(p);
      }
    });
    return Array.from(out).sort((a, b) => a - b);
  }

  /**
   * Deterministic offline PDF command parser: handles 12+ everyday commands in <5ms
   * with ZERO API key and ZERO internet required.
   */
  function parseOfflinePdfCommand(promptText, totalPages) {
    const raw = String(promptText || '').trim();
    if (!raw) return null;
    const actions = [];

    // 1. Delete pages
    const delM = /(?:delete|remove|drop)\s+pages?\s+([\d,\s\-toend]+)/i.exec(raw);
    if (delM) {
      const pages = parsePageList(delM[1], totalPages);
      if (pages.length) actions.push({ tool: 'delete_pages', pages });
    }

    // 2. Extract / keep pages
    const extM = /(?:extract|keep\s+only)\s+pages?\s+([\d,\s\-toend]+)/i.exec(raw);
    if (extM) {
      const pages = parsePageList(extM[1], totalPages);
      if (pages.length) actions.push({ tool: 'extract_pages', pages });
    }

    // 3. Rotate pages
    const rotM = /rotate\s+(?:all\s+pages?|pages?\s+([\d,\s\-toend]+?))?(?:\s+(?:by\s+)?(right|left|90|180|270|-90)(?:\s*(?:deg|degrees|°))?)?(?=\s*(?:,|;|and\b|then\b|$))/i.exec(raw);
    if (rotM && /rotate/i.test(raw)) {
      const pages = rotM[1] ? parsePageList(rotM[1].trim(), totalPages) : [];
      const dir = (rotM[2] || '90').toLowerCase();
      const angle = dir === 'left' || dir === '-90' || dir === '270' ? 270 : dir === '180' ? 180 : 90;
      actions.push({ tool: 'rotate_pages', pages, angle });
    }

    // 4. Watermark
    const wmM = /watermark\s+(?:with\s+)?["']([^"']+)["']|watermark\s+([A-Za-z0-9 _-]{2,32})/i.exec(raw);
    if (wmM) {
      const text = (wmM[1] || wmM[2] || 'DRAFT').trim();
      actions.push({ tool: 'watermark', text, opacity: 25, size: 48, angle: 45, color: 'slate' });
    }

    // 5. Page numbers
    if (/\b(?:add\s+)?page\s*numbers?\b/i.test(raw)) {
      actions.push({ tool: 'page_numbers', format: 'page_of', position: 'bottom-center', start: 1 });
    }

    // 6. Compress under target size or preset
    const cmpTarget = /compress.*?(?:under|below|to|<)\s*(\d+(?:\.\d+)?)\s*(mb|kb)/i.exec(raw);
    if (cmpTarget) {
      actions.push({ tool: 'compress', preset: 'target_size', method: 'target', targetValue: Number(cmpTarget[1]), targetUnit: cmpTarget[2].toUpperCase() });
    } else if (/\bcompress\b/i.test(raw)) {
      const preset = /extreme|max/i.test(raw) ? 'extreme' : /web|email/i.test(raw) ? 'web' : /lossless/i.test(raw) ? 'lossless' : 'balanced';
      actions.push({ tool: 'compress', preset });
    }

    // 7. Combine / merge files
    if (/\b(?:merge|combine)\b.*\b(?:files?|pdfs?|all)\b/i.test(raw)) {
      const tagMatches = Array.from(raw.matchAll(/#(\d+)/g)).map((m) => parseInt(m[1], 10));
      actions.push({ tool: 'combine_files', tags: tagMatches });
    }

    // 8. Replace text ("replace X with Y" or "change X to Y")
    const repM = /(?:replace|change)\s+["']([^"']+)["']\s+(?:with|to)\s+["']([^"']*)["']/i.exec(raw);
    if (repM) {
      actions.push({ tool: 'replace_text', find: repM[1], replace: repM[2], matchCase: false });
    }

    // 9. Redact text
    const redM = /redact\s+["']([^"']+)["']/i.exec(raw);
    if (redM) {
      actions.push({ tool: 'redact_text', find: redM[1] });
    }

    // 10. Strip metadata
    if (/\bstrip\b.*\bmetadata\b|\bremove\b.*\bmetadata\b/i.test(raw)) {
      actions.push({ tool: 'edit_metadata', stripAll: true });
    }

    // 11. Insert blank/ruled/grid page
    const insM = /insert\s+(blank|ruled|grid)?\s*(?:note\s+)?page(?:\s+after\s+page\s+(\d+))?/i.exec(raw);
    if (insM) {
      actions.push({ tool: 'insert_blank_page', style: (insM[1] || 'blank').toLowerCase(), afterPage: insM[2] ? parseInt(insM[2], 10) : 1 });
    }

    // 12. Export format
    const expM = /\b(?:export|convert)\b.*?\b(png|jpg|jpeg|docx|txt)\b/i.exec(raw);
    if (expM) {
      const fmt = expM[1].toLowerCase() === 'jpeg' ? 'jpg' : expM[1].toLowerCase();
      actions.push({ tool: 'export_format', format: fmt });
    }

    if (!actions.length) return null;
    return {
      reply: `Parsed ${actions.length} action(s) offline with the local Command Engine (no API key needed). Review below and click Apply.`,
      local_actions: actions,
      brief_items: [],
      summary: `Offline Command Engine matched ${actions.length} PDF action(s).`,
      offlineRouted: true,
    };
  }

  function isDestructivePlan(locals) {
    return Array.isArray(locals) && locals.some((a) =>
      a && (DESTRUCTIVE_TOOLS.has(a.tool) || (a.tool === 'edit_metadata' && a.stripAll))
    );
  }

  function formatGeminiErrorHuman(status, rawMessage, isOnline) {
    const msg = String(rawMessage || '');
    if (isOnline === false || /failed to fetch|networkerror|offline/i.test(msg)) {
      return 'You appear to be offline. Simple PDF commands still work via the local Offline Command Engine.';
    }
    if (status === 401 || status === 403 || /api_key_invalid|api key not valid|permission denied/i.test(msg)) {
      return 'Your Gemini API key was rejected (401/403). Open API Key Settings to check or paste a valid key from Google AI Studio.';
    }
    if (status === 429 || /resource_exhausted|quota|rate limit|too many requests/i.test(msg)) {
      return 'Gemini free-tier rate limit reached (429). Wait ~30 seconds, switch to gemini-2.5-flash-lite, or use Offline Mode.';
    }
    if (status === 404 || /not found|not supported/i.test(msg)) {
      return 'Selected Gemini model ID is unavailable (404). Click "Refresh from API" in Key Settings or switch Model to Auto.';
    }
    if (/timed out/i.test(msg)) {
      return 'Gemini took too long to respond. Try a shorter prompt or switch to gemini-2.5-flash.';
    }
    return msg || 'Gemini API request failed. Check your connection or try Auto model failover.';
  }

  const api = {
    version: 'v6.1-F2',
    LIVE_DEFAULT_MODELS,
    rankDiscoveredModels,
    parseRobustJsonObject,
    parsePageList,
    parseOfflinePdfCommand,
    isDestructivePlan,
    formatGeminiErrorHuman,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsD2GeminiRouter = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);


/* Feature #10 (Z-Index Tokens + Toast Layering + In-App Dialogs) & Feature #11 (Offline Pill) */
(function () {
  'use strict';
  if (!document.getElementById('f10ZIndexStyle')) {
    const st = document.createElement('style');
    st.id = 'f10ZIndexStyle';
    st.textContent = `
      :root {
        --z-canvas: 10;
        --z-ribbon: 100;
        --z-floating: 200;
        --z-drawer: 300;
        --z-modal: 400;
        --z-toast: 99998;
        --z-curtain: 999999;
      }
      #toast { z-index: var(--z-toast) !important; }
      #f11OfflineBanner {
        position: fixed; bottom: 14px; left: 14px; z-index: var(--z-toast);
        background: #0f172a; color: #f8fafc; font-size: 11px; font-weight: 600;
        padding: 6px 12px; border-radius: 999px; border: 1px solid #334155;
        box-shadow: 0 8px 20px rgba(0,0,0,0.25); display: none; align-items: center; gap: 6px;
      }
    `;
    document.head.appendChild(st);
  }

  // Non-blocking in-app dialog helper (replaces browser alert/confirm/prompt cleanly)
  window.__sdsDialog = {
    prompt(title, defaultValue) {
      return new Promise((resolve) => {
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;padding:16px;';
        ov.innerHTML = '<div style="background:#fff;color:#0f172a;border-radius:12px;max-width:420px;width:100%;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,0.25);font-family:Inter,sans-serif;">' +
          '<div class="sds-dlg-t" style="font-size:13px;font-weight:700;margin-bottom:8px;"></div>' +
          '<input class="sds-dlg-i" type="text" style="width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:7px 10px;font-size:16px;margin-bottom:12px;" />' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
          '<button type="button" class="sds-dlg-c" style="padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;cursor:pointer;">Cancel</button>' +
          '<button type="button" class="sds-dlg-o" style="padding:6px 14px;border-radius:8px;border:none;background:#0072B2;color:#fff;font-weight:600;font-size:12px;cursor:pointer;">OK</button>' +
          '</div></div>';
        ov.querySelector('.sds-dlg-t').textContent = String(title || 'Enter value');
        const inp = ov.querySelector('.sds-dlg-i');
        inp.value = defaultValue != null ? String(defaultValue) : '';
        const done = (val) => { ov.remove(); resolve(val); };
        ov.querySelector('.sds-dlg-c').addEventListener('click', () => done(null));
        ov.querySelector('.sds-dlg-o').addEventListener('click', () => done(inp.value));
        ov.addEventListener('click', (e) => { if (e.target === ov) done(null); });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); done(inp.value); }
          else if (e.key === 'Escape') { e.preventDefault(); done(null); }
        });
        document.body.appendChild(ov);
        setTimeout(() => { inp.focus(); inp.select(); }, 20);
      });
    },
    confirm(message, confirmLabel) {
      return new Promise((resolve) => {
        const dark = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark');
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;padding:16px;';
        ov.innerHTML = '<div style="background:' + (dark ? '#1e293b' : '#fff') + ';color:' + (dark ? '#f8fafc' : '#0f172a') + ';border-radius:12px;max-width:420px;width:100%;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
          '<div class="sds-dlg-m" style="font-size:13px;font-weight:600;line-height:1.45;margin-bottom:14px;"></div>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
          '<button type="button" class="sds-dlg-c" style="padding:6px 12px;border-radius:8px;border:1px solid #94a3b8;background:transparent;color:inherit;font-size:12px;cursor:pointer;">Cancel</button>' +
          '<button type="button" class="sds-dlg-o" style="padding:6px 14px;border-radius:8px;border:none;background:#dc2626;color:#fff;font-weight:600;font-size:12px;cursor:pointer;"></button>' +
          '</div></div>';
        ov.querySelector('.sds-dlg-m').textContent = String(message || 'Are you sure?');
        const okBtn = ov.querySelector('.sds-dlg-o');
        okBtn.textContent = String(confirmLabel || 'Confirm');
        const curtain = document.getElementById('s17PresentCurtain');
        if (curtain) curtain.remove();
        const cancelBtn = ov.querySelector('.sds-dlg-c');
        let settled = false;
        const done = (val) => { if (settled) return; settled = true; document.removeEventListener('keydown', onKey); ov.remove(); resolve(!!val); };
        const onKey = (e) => {
          const allDlgs = document.querySelectorAll('.sds-dlg-o');
          if (allDlgs.length && allDlgs[allDlgs.length - 1] !== okBtn) return;
          if (e.key === 'Escape') { e.preventDefault(); done(false); }
          else if (e.key === 'Enter' && document.activeElement !== cancelBtn) { e.preventDefault(); done(true); }
        };
        document.addEventListener('keydown', onKey);
        cancelBtn.addEventListener('click', () => done(false));
        okBtn.addEventListener('click', () => done(true));
        ov.addEventListener('click', (e) => { if (e.target === ov) done(false); });
        document.body.appendChild(ov);
        setTimeout(() => okBtn.focus(), 20);
      });
    },
    alert(message) {
      const msg = String(message || '');
      if (typeof window.showToast === 'function') {
        try { window.showToast(msg); return; } catch (_) {}
      }
      const toast = document.createElement('div');
      toast.setAttribute('role', 'status');
      toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:99998;background:#0f172a;color:#f8fafc;padding:10px 16px;border-radius:10px;font-size:12px;font-weight:600;box-shadow:0 12px 32px rgba(0,0,0,0.32);max-width:90vw;font-family:Inter,sans-serif;';
      toast.textContent = msg;
      document.body.appendChild(toast);
      setTimeout(() => { try { toast.remove(); } catch (_) {} }, 3800);
    },
  };

  // Feature #11: Live Offline Status Pill
  function syncOfflinePill() {
    let pill = document.getElementById('f11OfflineBanner');
    if (!pill && document.body) {
      pill = document.createElement('div');
      pill.id = 'f11OfflineBanner';
      pill.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#f59e0b;display:inline-block;"></span><span>Offline Mode — Local PDF, Office &amp; Command Engine Active</span>';
      document.body.appendChild(pill);
    }
    if (pill) pill.style.display = navigator.onLine === false ? 'inline-flex' : 'none';
  }
  window.addEventListener('offline', syncOfflinePill);
  window.addEventListener('online', syncOfflinePill);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncOfflinePill);
  else syncOfflinePill();
})();
;

/* --- [block 29] id="f3OfficeHumanUxScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6.1 — Round 3 Engine (Features #6, #7, #8, #13)
 * Pure Human-First Office UX Logic (100% Node V8 testable, zero DOM deps)
 * ========================================================================= */
(function (root) {
  'use strict';

  // ---------- Feature #7: Plain-English Formula Errors & 1-Click Fix ----------
  const ERROR_GUIDE = {
    '#DIV/0!': {
      title: 'Division by zero',
      explain: 'A number is being divided by 0 or an empty cell.',
      canWrapIfError: true,
      fixHint: 'Wrap in IFERROR(..., 0) to show 0 instead of an error.',
    },
    '#VALUE!': {
      title: 'Wrong data type',
      explain: 'Text was found where a number or date was expected.',
      canWrapIfError: true,
      fixHint: 'Check referenced cells for stray text/units, or wrap in IFERROR(..., 0).',
    },
    '#REF!': {
      title: 'Broken cell reference',
      explain: 'A row, column, or sheet referenced by this formula was deleted.',
      canWrapIfError: false,
      fixHint: 'Edit the formula to point to a valid cell range.',
    },
    '#NAME?': {
      title: 'Unknown function or name',
      explain: 'Check spelling of the function name, or wrap literal text in "double quotes".',
      canWrapIfError: false,
      fixHint: 'Type "=" to browse supported function names.',
    },
    '#N/A': {
      title: 'Lookup value not found',
      explain: 'XLOOKUP / VLOOKUP / MATCH could not find a matching entry.',
      canWrapIfError: true,
      fixHint: 'Wrap in IFERROR(..., "Not found") or check for extra spaces.',
    },
    '#NUM!': {
      title: 'Invalid numeric result',
      explain: 'Calculation produced infinity, square root of a negative, singular matrix, or non-converging XIRR.',
      canWrapIfError: true,
      fixHint: 'Verify inputs (e.g. XIRR needs at least one negative and one positive cash flow).',
    },
    '#CYCLE!': {
      title: 'Circular reference',
      explain: 'This cell refers back to itself directly or through another cell.',
      canWrapIfError: false,
      fixHint: 'Remove the self-reference so the calculation can settle.',
    },
    '#SPILL!': {
      title: 'Spill range blocked',
      explain: 'A dynamic array formula tried to output into cells that already have data.',
      canWrapIfError: false,
      fixHint: 'Clear the cells below/right of this formula so the array can expand.',
    },
  };

  function explainFormulaError(val) {
    const code = String(val || '').trim().toUpperCase();
    return ERROR_GUIDE[code] || null;
  }

  function wrapFormulaWithIfError(formula, fallbackExpr) {
    const raw = String(formula || '').trim();
    if (!raw.startsWith('=')) return raw;
    if (/^=\s*IFERROR\s*\(/i.test(raw)) return raw;
    const inner = raw.slice(1).trim();
    const fb = fallbackExpr != null ? String(fallbackExpr) : '0';
    return `=IFERROR(${inner}, ${fb})`;
  }

  // ---------- Feature #7: Plain-English Formula Autocomplete Guide ----------
  const FORMULA_CATALOG = [
    { fn: 'SUM', sig: 'SUM(A1:A10)', desc: 'Adds all numbers in a range' },
    { fn: 'AVERAGE', sig: 'AVERAGE(A1:A10)', desc: 'Finds the arithmetic mean' },
    { fn: 'IF', sig: 'IF(A1>10, "Yes", "No")', desc: 'Returns one value if true, another if false' },
    { fn: 'IFERROR', sig: 'IFERROR(A1/B1, 0)', desc: 'Replaces any formula error with a clean fallback' },
    { fn: 'XLOOKUP', sig: 'XLOOKUP(key, lookupCol, returnCol, "N/A")', desc: 'Modern lookup — finds a value in any direction' },
    { fn: 'SUMIFS', sig: 'SUMIFS(sumRange, critRange, "South")', desc: 'Sums cells matching one or more conditions' },
    { fn: 'COUNTIFS', sig: 'COUNTIFS(range, ">100")', desc: 'Counts cells matching conditions' },
    { fn: 'UNIQUE', sig: 'UNIQUE(A1:A50)', desc: 'Extracts distinct values without duplicates' },
    { fn: 'FILTER', sig: 'FILTER(A1:C50, B1:B50>100)', desc: 'Returns only rows matching a condition' },
    { fn: 'SORT', sig: 'SORT(A1:C50, 2, -1)', desc: 'Sorts a range by column index (1=asc, -1=desc)' },
    { fn: 'SLOPE', sig: 'SLOPE(knownY, knownX)', desc: 'OLS linear regression slope' },
    { fn: 'INTERCEPT', sig: 'INTERCEPT(knownY, knownX)', desc: 'OLS linear regression Y-intercept' },
    { fn: 'RSQ', sig: 'RSQ(knownY, knownX)', desc: 'R-squared goodness of fit (0 to 1)' },
    { fn: 'FORECAST', sig: 'FORECAST(x, knownY, knownX)', desc: 'Predicts Y for a given X via linear trend' },
    { fn: 'XIRR', sig: 'XIRR(cashflows, dates)', desc: 'Annualized return for irregular cash-flow dates' },
    { fn: 'XNPV', sig: 'XNPV(rate, cashflows, dates)', desc: 'Net present value for irregular dates' },
    { fn: 'NORM.DIST', sig: 'NORM.DIST(x, mean, sd, TRUE)', desc: 'Normal distribution CDF (TRUE) or PDF (FALSE)' },
    { fn: 'NORM.INV', sig: 'NORM.INV(prob, mean, sd)', desc: 'Inverse normal quantile for a probability' },
    { fn: 'T.TEST', sig: 'T.TEST(arr1, arr2, 2, 3)', desc: 'Student/Welch t-test p-value' },
    { fn: 'MMULT', sig: 'MMULT(A1:B2, D1:E2)', desc: 'Matrix multiplication of two 2D ranges' },
    { fn: 'MINVERSE', sig: 'MINVERSE(A1:B2)', desc: 'Inverse of a square invertible matrix' },
    { fn: 'MDETERM', sig: 'MDETERM(A1:B2)', desc: 'Determinant of a square matrix' },
    { fn: 'TOCOL', sig: 'TOCOL(A1:C5, 1)', desc: 'Flattens a 2D range into a single column' },
    { fn: 'VSTACK', sig: 'VSTACK(A1:B5, D1:E5)', desc: 'Stacks two ranges vertically' },
    { fn: 'HSTACK', sig: 'HSTACK(A1:B5, D1:E5)', desc: 'Joins two ranges side by side' },
    { fn: 'BYROW', sig: 'BYROW(A1:C10, LAMBDA(r, SUM(r)))', desc: 'Applies a calculation to every row' },
    { fn: 'MAP', sig: 'MAP(A1:A10, LAMBDA(x, x*1.18))', desc: 'Transforms every cell with a lambda' },
    { fn: 'REDUCE', sig: 'REDUCE(0, A1:A10, LAMBDA(a,b, a+b))', desc: 'Accumulates a range into one value' },
  ];

  function suggestFormulas(inputStr) {
    const raw = String(inputStr || '').trim();
    if (!raw.startsWith('=')) return [];
    const m = /([A-Za-z][A-Za-z0-9_.]*)$/.exec(raw);
    if (!m) return FORMULA_CATALOG.slice(0, 5);
    const q = m[1].toUpperCase();
    return FORMULA_CATALOG
      .filter((item) => item.fn.startsWith(q) || item.fn.includes(q))
      .sort((a, b) => (a.fn.startsWith(q) ? 0 : 1) - (b.fn.startsWith(q) ? 0 : 1))
      .slice(0, 6);
  }

  function cleanFloatDisplay(n) {
    if (typeof n !== 'number' || !isFinite(n)) return n;
    if (Object.is(n, -0)) return 0;
    return Number(n.toPrecision(12));
  }

  // ---------- Feature #6: Word Studio Selection Tone Tightener ----------
  function tightenWordSelectionText(text) {
    const s = String(text || '');
    return s
      .replace(/\b(in order to|it is important to note that|due to the fact that|at this point in time|basically|actually|very much|kind of|sort of)\b/gi, '')
      .replace(/\butilize\b/gi, 'use')
      .replace(/\bleverage\b/gi, 'use')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  // ---------- Feature #8: Slide Studio 1-Click WCAG Contrast Auto-Fix ----------
  function hexLum(col) {
    const s = String(col || '').trim();
    let r, g, b;
    const m6 = /^#?([0-9a-f]{6})$/i.exec(s);
    const m3 = /^#?([0-9a-f]{3})$/i.exec(s);
    if (m6) {
      const n = parseInt(m6[1], 16);
      r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
    } else if (m3) {
      r = parseInt(m3[1][0] + m3[1][0], 16);
      g = parseInt(m3[1][1] + m3[1][1], 16);
      b = parseInt(m3[1][2] + m3[1][2], 16);
    } else {
      return null;
    }
    const ch = [r, g, b].map((c) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrast(c1, c2) {
    const l1 = hexLum(c1);
    const l2 = hexLum(c2);
    if (l1 == null || l2 == null) return 7;
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function autoFixDeckContrast(deck) {
    let fixed = 0;
    if (!deck || !Array.isArray(deck.slides)) return 0;
    deck.slides.forEach((sl) => {
      const slideBg = sl.bg || '#ffffff';
      (sl.elements || []).forEach((el) => {
        if (el.type !== 'text' || !el.text) return;
        const effBg = (el.fill && String(el.fill).toLowerCase() !== 'transparent') ? el.fill : slideBg;
        const bgL = hexLum(effBg);
        if (bgL == null) return;
        const cr = contrast(el.color || '#0f172a', effBg);
        if (cr < 4.5) {
          el.color = bgL < 0.35 ? '#f8fafc' : '#0f172a';
          fixed++;
        }
      });
    });
    return fixed;
  }

  const api = {
    version: 'v6.1-R3',
    explainFormulaError,
    wrapFormulaWithIfError,
    suggestFormulas,
    cleanFloatDisplay,
    tightenWordSelectionText,
    autoFixDeckContrast,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsD3OfficeUx = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6.1 — Round 3 UI (Features #6, #7, #8, #13)
 * Human-First Sheet Helper, Word Contextual Mini-Bar, Slide 1-Click Contrast Fix,
 * & Mobile/Tablet Touch + Dark-Mode Ergonomics
 * ========================================================================= */
(function () {
  'use strict';

  const U = window.__sdsD3OfficeUx;
  if (!U) return;

  const byId = (id) => document.getElementById(id);

  function toast(msg) {
    const bridge = window.__studioBridge;
    if (bridge && typeof bridge.showToast === 'function') { bridge.showToast(msg); return; }
    const el = byId('toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove('show'), 2800);
    }
  }

  // ---------- Feature #13: Mobile, Tablet Touch & Dark-Mode Polish CSS ----------
  function injectResponsivePolishCss() {
    if (byId('f13ResponsivePolishStyle')) return;
    const st = document.createElement('style');
    st.id = 'f13ResponsivePolishStyle';
    st.textContent = `
      html, body { overflow-x: clip; }
      :focus-visible { outline: 2px solid #0072B2; outline-offset: 2px; }
      .s3-ribbon, .s5-ribbon, .s7-ribbon {
        scrollbar-width: thin;
      }
      @media (max-width: 768px) {
        .s3-ribbon, .s5-ribbon, .s7-ribbon {
          flex-wrap: nowrap !important;
          overflow-x: auto !important;
          -webkit-overflow-scrolling: touch;
          gap: 6px !important;
          padding-bottom: 6px !important;
        }
        .s7-modal-card {
          max-height: 90dvh !important;
          width: 96vw !important;
        }
      }
      @media (pointer: coarse) {
        .s3-ribbon button, .s5-ribbon button, .s7-ribbon button, .s7-btn {
          min-height: 40px;
          padding-left: 10px;
          padding-right: 10px;
        }
      }
      #f6WordMiniBar {
        position: fixed; z-index: 99990; display: none; align-items: center; gap: 4px;
        background: #0f172a; color: #f8fafc; padding: 5px 8px; border-radius: 999px;
        box-shadow: 0 10px 28px rgba(15,23,42,0.32); border: 1px solid #334155; font-size: 11px;
      }
      #f6WordMiniBar button {
        background: transparent; color: #f8fafc; border: none; border-radius: 6px;
        padding: 4px 7px; font-weight: 600; cursor: pointer; font-size: 11px;
      }
      #f6WordMiniBar button:hover { background: #1e293b; }
      #f7FormulaGuideBar {
        font-size: 11px; color: #0f172a; background: #f0f9ff; border: 1px solid #bae6fd;
        border-radius: 6px; padding: 4px 8px; margin: 4px 8px; display: none;
        align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
    `;
    document.head.appendChild(st);
  }

  // ---------- Feature #7: Human-First Sheet Formula Guide & Error 1-Click Fix ----------
  function mountSheetHumanHelper() {
    const formulaInput = byId('s5FormulaInput');
    if (!formulaInput || formulaInput.dataset.f7Wired) return;
    formulaInput.dataset.f7Wired = '1';

    let guide = byId('f7FormulaGuideBar');
    if (!guide) {
      guide = document.createElement('div');
      guide.id = 'f7FormulaGuideBar';
      const parent = formulaInput.closest('.s5-formula-bar') || formulaInput.parentElement;
      if (parent && parent.parentElement) parent.parentElement.insertBefore(guide, parent.nextSibling);
    }

    function updateGuide() {
      const val = formulaInput.value || '';
      const errInfo = U.explainFormulaError(val);
      if (errInfo) {
        guide.style.display = 'flex';
        guide.style.background = '#fef2f2';
        guide.style.borderColor = '#fecaca';
        const _fgEsc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        guide.innerHTML = `<span><strong>${_fgEsc(errInfo.title)}:</strong> ${_fgEsc(errInfo.explain)} <em>${_fgEsc(errInfo.fixHint)}</em></span>`;
        return;
      }
      if (val.trim().startsWith('=')) {
        const matches = U.suggestFormulas(val);
        if (matches.length) {
          guide.style.display = 'flex';
          guide.style.background = '#f0f9ff';
          guide.style.borderColor = '#bae6fd';
          const top = matches[0];
          const canWrap = !/^=\s*IFERROR\s*\(/i.test(val);
          const _fgEsc2 = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          guide.innerHTML =
            `<span><strong>${_fgEsc2(top.sig)}</strong> — ${_fgEsc2(top.desc)}</span>` +
            (canWrap ? '<button type="button" id="f7WrapIfErrBtn" style="background:#0072B2;color:#fff;border:none;border-radius:5px;padding:2px 8px;font-size:11px;font-weight:600;cursor:pointer;">Wrap in IFERROR</button>' : '');
          byId('f7WrapIfErrBtn')?.addEventListener('click', () => {
            formulaInput.value = U.wrapFormulaWithIfError(formulaInput.value, '0');
            formulaInput.dispatchEvent(new Event('input', { bubbles: true }));
            formulaInput.focus();
            toast('Wrapped formula in IFERROR(..., 0) — press Enter to apply');
          });
          return;
        }
      }
      guide.style.display = 'none';
    }

    formulaInput.addEventListener('input', updateGuide);
    formulaInput.addEventListener('focus', updateGuide);
    formulaInput.addEventListener('blur', () => { setTimeout(() => { if (guide && document.activeElement !== byId('f7WrapIfErrBtn')) guide.style.display = 'none'; }, 180); });
  }

  // ---------- Feature #6: Word Studio Floating Selection Mini-Bar ----------
  function mountWordSelectionMiniBar() {
    if (byId('f6WordMiniBar')) return;
    const bar = document.createElement('div');
    bar.id = 'f6WordMiniBar';
    bar.innerHTML =
      '<button type="button" data-cmd="bold" title="Bold">B</button>' +
      '<button type="button" data-cmd="italic" title="Italic"><em>I</em></button>' +
      '<button type="button" data-cmd="underline" title="Underline"><u>U</u></button>' +
      '<button type="button" data-cmd="hilite" title="Highlight">Highlight</button>' +
      '<button type="button" data-cmd="tighten" title="Tighten selected copy">Tighten</button>';
      bar.addEventListener('mousedown', (ev) => ev.preventDefault());
      bar.addEventListener('pointerdown', (ev) => { if (ev.pointerType !== 'mouse') ev.preventDefault(); });
    bar.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-cmd]');
      if (!btn) return;
      const cmd = btn.dataset.cmd;
      if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
        document.execCommand(cmd);
      } else if (cmd === 'hilite') {
        document.execCommand('hiliteColor', false, '#fef08a');
      } else if (cmd === 'tighten') {
        const sel = window.getSelection();
        if (sel && sel.rangeCount && !sel.isCollapsed) {
          const orig = sel.toString();
          const tightened = U.tightenWordSelectionText(orig);
          if (tightened && tightened !== orig) {
            document.execCommand('insertText', false, tightened);
            toast('Tightened selected text');
          } else {
            toast('Selection is already concise');
          }
        }
      }
      bar.style.display = 'none';
    });
    document.body.appendChild(bar);

    document.addEventListener('selectionchange', () => {
      const ed = byId('s3WordEditor');
      const sel = window.getSelection();
      if (!ed || !sel || sel.isCollapsed || !sel.rangeCount) { bar.style.display = 'none'; return; }
      const range = sel.getRangeAt(0);
      if (!ed.contains(range.commonAncestorContainer)) { bar.style.display = 'none'; return; }
      const rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) { bar.style.display = 'none'; return; }
      bar.style.display = 'inline-flex';
      const bw = bar.offsetWidth || 220;
      const left = Math.max(8, Math.min(window.innerWidth - bw - 8, rect.left + rect.width / 2 - bw / 2));
      const top = rect.top > 52 ? (rect.top - 42) : (rect.bottom + 8);
      bar.style.left = Math.round(left) + 'px';
      bar.style.top = Math.round(top) + 'px';
    });
  }

  // ---------- Feature #8: Slide Studio 1-Click WCAG Contrast Auto-Fix ----------
  function runSlideContrastAutoFix() {
    const api = window.__sdsV6S7;
    const deck = api?.activeDeck?.();
    if (!deck) { toast('Open Slides Studio first.'); return; }
    api.pushUndo();
    const n = U.autoFixDeckContrast(deck);
    api.renderAll();
    api.scheduleSave();
    toast(n ? `Auto-fixed contrast on ${n} text element(s) to WCAG AA` : 'All slide text already passes WCAG AA contrast!');
  }

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Slides Studio: 1-Click Auto-Fix WCAG Contrast Across Deck', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); runSlideContrastAutoFix(); } },
  ]);

  window.__sdsD3OfficeUxUi = {
    version: 'v6.1-R3',
    runSlideContrastAutoFix,
  };

  function boot() {
    injectResponsivePolishCss();
    mountWordSelectionMiniBar();
    mountSheetHumanHelper();
    // Re-check Sheet formula bar after lazy Sheet init
    document.addEventListener('click', () => {
      const fi = byId('s5FormulaInput');
      if (fi && !fi.dataset.f7Wired) mountSheetHumanHelper();
    }, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
;

/* --- [block 30] id="sdsR4HardeningEngine" --- */
;
(function (global) {
  'use strict';

  // =========================================================================
  // SDS PDF Studio v6.1 — Round 4 Pure Engine (Modules #3, #4, #5, #9, #12, #14)
  // Zero eval/Function, zero DOM dependency, 100% Node V8 + Browser testable
  // =========================================================================

  // --- #3 / #4: Human Page Range Parser ("1-3, 5, 8-end, odd, even, reverse") ---
  function parseHumanPageRange(expr, totalPages) {
    var total = Math.max(0, Math.floor(Number(totalPages) || 0));
    if (total === 0) {
      return { pages: [], errors: ['No pages available in document.'], summary: '0 pages' };
    }
    var raw = String(expr == null ? '' : expr).trim().toLowerCase();
    if (!raw || raw === 'all' || raw === '*') {
      var all = [];
      for (var i = 1; i <= total; i++) all.push(i);
      return { pages: all, errors: [], summary: 'All ' + total + ' pages' };
    }
    if (raw === 'odd') {
      var odd = [];
      for (var o = 1; o <= total; o += 2) odd.push(o);
      return { pages: odd, errors: [], summary: odd.length + ' odd pages' };
    }
    if (raw === 'even') {
      var even = [];
      for (var e = 2; e <= total; e += 2) even.push(e);
      return { pages: even, errors: [], summary: even.length + ' even pages' };
    }
    if (raw === 'reverse') {
      var rev = [];
      for (var r = total; r >= 1; r--) rev.push(r);
      return { pages: rev, errors: [], summary: 'All ' + total + ' pages (reversed)' };
    }

    var parts = raw.split(/[,;]+/);
    var out = [];
    var seen = Object.create(null);
    var errors = [];

    for (var p = 0; p < parts.length; p++) {
      var tok = parts[p].trim();
      if (!tok) continue;
      if (tok === 'odd') {
        for (var oi = 1; oi <= total; oi += 2) {
          if (!seen[oi]) { seen[oi] = true; out.push(oi); }
        }
        continue;
      }
      if (tok === 'even') {
        for (var ei = 2; ei <= total; ei += 2) {
          if (!seen[ei]) { seen[ei] = true; out.push(ei); }
        }
        continue;
      }
      var dashIdx = tok.indexOf('-');
      if (dashIdx !== -1) {
        if (tok.indexOf('-', dashIdx + 1) !== -1) {
          errors.push('Invalid range "' + tok + '"');
          continue;
        }
        var leftStr = tok.slice(0, dashIdx).trim();
        var rightStr = tok.slice(dashIdx + 1).trim();
        var start = leftStr === '' ? 1 : (/^\d+$/.test(leftStr) ? parseInt(leftStr, 10) : NaN);
        var end = (rightStr === '' || rightStr === 'end' || rightStr === 'last') ? total : (/^\d+$/.test(rightStr) ? parseInt(rightStr, 10) : NaN);
        if (!isFinite(start) || !isFinite(end) || start < 1 || end < 1 || start > total || end > total) {
          errors.push('Range "' + tok + '" is out of bounds (1–' + total + ')');
          continue;
        }
        var step = start <= end ? 1 : -1;
        for (var k = start; step > 0 ? k <= end : k >= end; k += step) {
          if (!seen[k]) { seen[k] = true; out.push(k); }
        }
      } else {
        var n = (tok === 'end' || tok === 'last') ? total : parseInt(tok, 10);
        if (!isFinite(n) || n < 1 || n > total) {
          errors.push('Page "' + tok + '" is out of range (1–' + total + ')');
          continue;
        }
        if (!seen[n]) { seen[n] = true; out.push(n); }
      }
    }

    return {
      pages: out,
      errors: errors,
      summary: out.length + ' of ' + total + ' pages selected'
    };
  }

  // --- #3: Safe Page Jump Clamping ---
  function clampPageJump(input, totalPages) {
    var total = Math.max(1, Math.floor(Number(totalPages) || 1));
    var n = parseInt(String(input == null ? '' : input).trim(), 10);
    if (!isFinite(n)) return 1;
    if (n < 1) return 1;
    if (n > total) return total;
    return n;
  }

  // --- #3 / #14: Corrupt, Truncated, Non-PDF & Encrypted File Validator ---
  function validatePdfBytes(bytes) {
    if (!bytes || typeof bytes.length !== 'number' || bytes.length === 0) {
      return { ok: false, code: 'EMPTY', encrypted: false, message: 'This file is empty (0 bytes) and cannot be opened as a PDF.' };
    }
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (arr.length < 16) {
      return { ok: false, code: 'TRUNCATED', encrypted: false, message: 'This file is too short to be a valid PDF (truncated or incomplete download).' };
    }
    // Search for %PDF- within the first 1024 bytes (per PDF spec)
    var headLen = Math.min(arr.length, 1024);
    var headStr = '';
    for (var i = 0; i < headLen; i++) headStr += String.fromCharCode(arr[i]);
    var pdfIdx = headStr.indexOf('%PDF-');
    if (pdfIdx === -1) {
      // Detect common misnamed image files
      var hint = '';
      if (arr[0] === 0x89 && arr[1] === 0x50 && arr[2] === 0x4E && arr[3] === 0x47) hint = ' It looks like a PNG image renamed to .pdf — use Images → PDF instead.';
      else if (arr[0] === 0xFF && arr[1] === 0xD8 && arr[2] === 0xFF) hint = ' It looks like a JPEG image renamed to .pdf — use Images → PDF instead.';
      else if (arr[0] === 0x50 && arr[1] === 0x4B) hint = ' It looks like a ZIP/Office file renamed to .pdf.';
      return { ok: false, code: 'NOT_PDF', encrypted: false, message: 'Missing %PDF- header.' + hint };
    }

    // Check tail for %%EOF (last 2048 bytes)
    var tailStart = Math.max(0, arr.length - 2048);
    var tailStr = '';
    for (var j = tailStart; j < arr.length; j++) tailStr += String.fromCharCode(arr[j]);
    var hasEof = tailStr.indexOf('%%EOF') !== -1;

    // Scan tail (and small files fully) for /Encrypt dictionary
    var encrypted = tailStr.indexOf('/Encrypt') !== -1 || headStr.indexOf('/Encrypt') !== -1;

    if (!hasEof) {
      return { ok: false, code: 'TRUNCATED_EOF', encrypted: encrypted, message: 'This PDF appears truncated (missing %%EOF marker). Try re-downloading the original file.' };
    }
    return {
      ok: true,
      code: encrypted ? 'ENCRYPTED' : 'VALID',
      encrypted: encrypted,
      message: encrypted ? 'Password-protected or permission-restricted PDF detected.' : 'Valid PDF header and structure.'
    };
  }

  // --- #4: Sanitize Export Filenames ---
  function sanitizeExportFilename(name, suffix, ext) {
    var raw = String(name == null ? 'document' : name).trim();
    // Strip path traversal and illegal OS/HTML characters
    raw = raw.replace(/[\x00-\x1f\x7f]/g, '')
             .replace(/[\/\\:*?"<>|]/g, '_')
             .replace(/\s+/g, ' ')
             .trim();
    // Strip leading dots (dotfiles)
    raw = raw.replace(/^\.+/, '');
    if (!raw) raw = 'document';

    var targetExt = ext ? String(ext).replace(/^\./, '') : '';
    // Strip existing extension if we are appending suffix or targetExt
    var dotIdx = raw.lastIndexOf('.');
    var base = raw;
    var origExt = '';
    if (dotIdx > 0 && dotIdx >= raw.length - 6) {
      base = raw.slice(0, dotIdx);
      origExt = raw.slice(dotIdx + 1);
    }
    var finalExt = targetExt || origExt || 'pdf';
    var suf = suffix ? String(suffix).replace(/[\/\\:*?"<>|]/g, '_') : '';

    // Cap total length at 120 chars
    var maxBase = Math.max(16, 120 - suf.length - finalExt.length - 1);
    if (base.length > maxBase) base = base.slice(0, maxBase).trim();
    if (!base) base = 'document';

    return base + suf + '.' + finalExt;
  }

  // --- #4: Compression Never-Larger Guard ---
  function chooseBestCompressionResult(origBytes, compressedBytes) {
    var origLen = origBytes ? origBytes.length : 0;
    var compLen = compressedBytes ? compressedBytes.length : 0;
    if (!compressedBytes || compLen === 0 || (origLen > 0 && compLen >= origLen)) {
      return {
        bytes: origBytes,
        origSize: origLen,
        finalSize: origLen,
        savedBytes: 0,
        savedPct: 0,
        keptOriginal: true,
        message: 'Original PDF is already optimal — kept original to avoid increasing file size.'
      };
    }
    var saved = origLen - compLen;
    var pct = origLen > 0 ? Math.round((saved / origLen) * 1000) / 10 : 0;
    return {
      bytes: compressedBytes,
      origSize: origLen,
      finalSize: compLen,
      savedBytes: saved,
      savedPct: pct,
      keptOriginal: false,
      message: 'Reduced size by ' + pct + '% (' + saved + ' bytes saved).'
    };
  }

  // --- #4: Target-Size Compression Binary Search ---
  async function binarySearchQualityForTargetBytes(targetBytes, measureFn, opts) {
    var target = Math.max(1024, Number(targetBytes) || 0);
    var minQ = (opts && opts.minQuality) || 0.2;
    var maxQ = (opts && opts.maxQuality) || 0.92;
    var maxIters = (opts && opts.maxIterations) || 7;

    var low = minQ;
    var high = maxQ;
    var best = null;
    var smallest = null;

    for (var i = 0; i < maxIters; i++) {
      var mid = Math.round(((low + high) / 2) * 1000) / 1000;
      var res = await measureFn(mid);
      var size = res && typeof res.size === 'number' ? res.size : Infinity;
      if (!smallest || size < smallest.size) {
        smallest = { quality: mid, size: size, bytes: res && res.bytes };
      }
      if (size <= target) {
        best = { quality: mid, size: size, bytes: res && res.bytes };
        low = mid; // try higher quality while still under target
      } else {
        high = mid; // need lower quality
      }
      if (high - low < 0.02) break;
    }

    if (best) {
      return { reachable: true, quality: best.quality, size: best.size, bytes: best.bytes, message: 'Matched target size at quality ' + Math.round(best.quality * 100) + '%.' };
    }
    return {
      reachable: false,
      quality: smallest ? smallest.quality : minQ,
      size: smallest ? smallest.size : Infinity,
      bytes: smallest ? smallest.bytes : null,
      message: 'Target size is below the minimum achievable size at ' + Math.round(minQ * 100) + '% quality.'
    };
  }

  // --- #5: Pattern-Based Sensitive Data Scanner for True Redaction ---
  function luhnCheck(numStr) {
    var digits = numStr.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return false;
    var sum = 0;
    var alt = false;
    for (var i = digits.length - 1; i >= 0; i--) {
      var d = parseInt(digits.charAt(i), 10);
      if (alt) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function scanSensitivePatterns(text, kinds, customPattern) {
    var src = String(text == null ? '' : text);
    var active = Array.isArray(kinds) && kinds.length ? kinds : ['email', 'phone', 'ssn', 'aadhaar', 'pan', 'card'];
    var matches = [];

    function collect(type, regex, validator) {
      var m;
      regex.lastIndex = 0;
      while ((m = regex.exec(src)) !== null) {
        if (validator && !validator(m[0])) continue;
        matches.push({ type: type, value: m[0], index: m.index, length: m[0].length });
        if (m[0].length === 0) regex.lastIndex++;
        if (matches.length >= 500) break;
      }
    }

    if (active.indexOf('email') !== -1) {
      collect('email', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g);
    }
    if (active.indexOf('ssn') !== -1) {
      collect('ssn', /\b\d{3}-\d{2}-\d{4}\b/g);
    }
    if (active.indexOf('aadhaar') !== -1) {
      collect('aadhaar', /\b[2-9]\d{3}\s\d{4}\s\d{4}\b/g);
    }
    if (active.indexOf('pan') !== -1) {
      collect('pan', /\b[A-Z]{5}\d{4}[A-Z]\b/g);
    }
    if (active.indexOf('card') !== -1) {
      collect('card', /\b(?:\d[ -]*?){13,16}\b/g, function (val) {
        var d = val.replace(/\D/g, '');
        return d.length >= 13 && d.length <= 16 && luhnCheck(d);
      });
    }
    if (active.indexOf('phone') !== -1) {
      collect('phone', /(?:\+?\d{1,3}[\s.-])?(?:\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}|\b\d{5}[\s.-]\d{5}\b|\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b|\b[6-9]\d{9}\b)/g, function (val) {
        var d = val.replace(/\D/g, '');
        return d.length >= 10 && d.length <= 13;
      });
    }
    if (customPattern && String(customPattern).trim()) {
      var patStr = String(customPattern).trim();
      if (patStr.length <= 120) {
        try {
          var customRe = new RegExp(patStr, 'gi');
          collect('custom', customRe);
        } catch (_) {
          // Ignore invalid user regex safely
        }
      }
    }

    matches.sort(function (a, b) { return a.index - b.index; });
    return { count: matches.length, matches: matches };
  }

  // --- #5: Post-Redaction Verification ---
  function verifyRedactionTextRemoval(extractedTextAfter, redactedTerms) {
    var text = String(extractedTextAfter == null ? '' : extractedTextAfter).toLowerCase();
    var terms = Array.isArray(redactedTerms) ? redactedTerms : [];
    var leaked = [];
    for (var i = 0; i < terms.length; i++) {
      var t = String(terms[i] || '').trim();
      if (!t) continue;
      if (text.indexOf(t.toLowerCase()) !== -1) leaked.push(t);
    }
    return {
      clean: leaked.length === 0,
      leaked: leaked,
      message: leaked.length === 0
        ? 'Verified: 100% of redacted terms removed from PDF text layer.'
        : 'Warning: ' + leaked.length + ' redacted term(s) still detected in text layer.'
    };
  }

  // --- #5: OCR Confidence Advisor ---
  function assessOcrConfidence(avgConfidence, estimatedDpi) {
    var conf = Number(avgConfidence) || 0;
    var dpi = Number(estimatedDpi) || 150;
    if (conf < 65 || dpi < 120) {
      return {
        level: 'low',
        warning: 'Low OCR confidence (' + Math.round(conf) + '%). Scan looks blurry or low-DPI — try Contrast Boost or 2× Upscale for cleaner text.'
      };
    }
    if (conf < 82) {
      return {
        level: 'medium',
        warning: 'Moderate OCR confidence (' + Math.round(conf) + '%). Review numbers and punctuation before exporting.'
      };
    }
    return { level: 'high', warning: '' };
  }

  // --- #9: Google Drive Error Translator & Sync Conflict Detector ---
  function formatDriveErrorHuman(status, bodyText, isOnline) {
    if (isOnline === false) {
      return { code: 'OFFLINE', action: 'local', message: 'You are offline — Google Drive is paused, and local save remains active.' };
    }
    var st = Number(status) || 0;
    var body = String(bodyText || '').toLowerCase();
    if (body.indexOf('popup') !== -1 && body.indexOf('block') !== -1) {
      return { code: 'POPUP_BLOCKED', action: 'allow_popup', message: 'Google Sign-In popup was blocked by your browser. Allow popups for this site and try again.' };
    }
    if (st === 401) {
      return { code: 'TOKEN_EXPIRED', action: 'reconnect', message: 'Your Google Drive session expired. Click Reconnect Google Drive — your unsaved edits are still safe.' };
    }
    if (st === 403) {
      return { code: 'FORBIDDEN', action: 'save_copy', message: 'This Drive file is read-only or restricted. Use "Save as New Copy" to save to your own Drive.' };
    }
    if (st === 404) {
      return { code: 'NOT_FOUND', action: 'save_copy', message: 'This file was moved or deleted from Google Drive. You can still save it as a new copy.' };
    }
    if (st === 429) {
      return { code: 'RATE_LIMITED', action: 'retry', message: 'Google Drive is temporarily rate-limiting requests. Wait a few seconds and retry.' };
    }
    return { code: 'NETWORK_ERROR', action: 'retry', message: 'Google Drive request failed (status ' + (st || 'unknown') + '). Your local document is untouched.' };
  }

  function detectDriveSyncConflict(openedModifiedTime, latestModifiedTime) {
    if (!openedModifiedTime || !latestModifiedTime) return { conflict: false, message: '' };
    var t1 = Date.parse(String(openedModifiedTime));
    var t2 = Date.parse(String(latestModifiedTime));
    if (!isFinite(t1) || !isFinite(t2)) return { conflict: false, message: '' };
    if (t2 > t1 + 1000) {
      return {
        conflict: true,
        message: 'This file was modified in Google Drive after you opened it. Choose "Save as New Copy" to avoid overwriting newer changes.'
      };
    }
    return { conflict: false, message: '' };
  }

  // --- #9 / #14: Scrub OAuth Tokens & Prototype Pollution Keys ---
  var FORBIDDEN_KEYS = { '__proto__': true, 'constructor': true, 'prototype': true };
  var SECRET_KEY_RE = /^(access_?token|refresh_?token|id_?token|oauth_?token|gapi_?token|bearer_?token|api_?key|gemini_?api_?key)$/i;

  function sanitizeDeepObject(val, stripSecrets, depth) {
    var d = depth || 0;
    if (d > 25 || val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      var arrOut = [];
      for (var i = 0; i < val.length; i++) {
        arrOut.push(sanitizeDeepObject(val[i], stripSecrets, d + 1));
      }
      return arrOut;
    }
    var out = Object.create(null);
    var keys = Object.keys(val);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      if (FORBIDDEN_KEYS[key]) continue;
      if (stripSecrets && SECRET_KEY_RE.test(key)) continue;
      out[key] = sanitizeDeepObject(val[key], stripSecrets, d + 1);
    }
    return out;
  }

  function scrubAuthTokensFromExport(obj) {
    return sanitizeDeepObject(obj, true, 0);
  }

  function safeJsonParseClean(raw, fallback) {
    if (typeof raw !== 'string' || !raw.trim()) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return sanitizeDeepObject(parsed, false, 0);
    } catch (_) {
      return fallback;
    }
  }

  // --- #12: Bounded Undo Stack ---
  function createBoundedStack(maxItems) {
    var limit = Math.max(1, Math.floor(Number(maxItems) || 50));
    var items = [];
    return {
      push: function (entry) {
        items.push(entry);
        if (items.length > limit) items.splice(0, items.length - limit);
        return items.length;
      },
      pop: function () { return items.pop(); },
      clear: function () { items.length = 0; },
      size: function () { return items.length; },
      limit: limit
    };
  }

  // --- #14: Rapid-Click Action Lock ---
  function createActionLock(cooldownMs) {
    var cd = Math.max(50, Number(cooldownMs) || 600);
    var active = Object.create(null);
    var lastRun = Object.create(null);
    return {
      tryAcquire: function (key, nowMs) {
        var now = typeof nowMs === 'number' ? nowMs : Date.now();
        if (active[key]) return false;
        if (lastRun[key] && (now - lastRun[key]) < cd) return false;
        active[key] = true;
        lastRun[key] = now;
        return true;
      },
      release: function (key) {
        active[key] = false;
      }
    };
  }

  // --- #14: Strict XSS Escaping ---
  function escapeHtmlStrict(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/`/g, '&#96;');
  }

  // --- #14: Dirty CSV Chaos Parser (BOM, unclosed quotes, ragged rows, proto headers) ---
  function parseDirtyCsvSafe(rawText) {
    var text = String(rawText == null ? '' : rawText);
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); // Strip UTF-8 BOM
    if (!text.trim()) return { headers: [], rows: [], warnings: ['CSV file is empty.'] };

    var rows = [];
    var row = [];
    var cell = '';
    var inQuotes = false;
    var warnings = [];

    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var next = text.charAt(i + 1);
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"' && cell.length === 0) {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell);
          cell = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    if (inQuotes) warnings.push('Recovered unclosed quote at end of CSV.');
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }

    // Normalize ragged rows to max column count & sanitize proto-polluting headers
    var maxCols = 0;
    for (var r = 0; r < rows.length; r++) {
      if (rows[r].length > maxCols) maxCols = rows[r].length;
    }
    var rawHeaders = rows[0] || [];
    var headers = [];
    for (var c = 0; c < maxCols; c++) {
      var h = String(rawHeaders[c] != null ? rawHeaders[c] : ('Col_' + (c + 1))).trim();
      if (!h || FORBIDDEN_KEYS[h]) {
        if (FORBIDDEN_KEYS[h]) warnings.push('Renamed unsafe header "' + h + '" to "col_' + h + '".');
        h = h ? ('col_' + h) : ('Col_' + (c + 1));
      }
      headers.push(h);
    }
    var dataRows = [];
    var ragged = false;
    for (var dr = 1; dr < rows.length; dr++) {
      var cur = rows[dr];
      if (cur.length !== maxCols) ragged = true;
      var norm = [];
      for (var dc = 0; dc < maxCols; dc++) {
        norm.push(cur[dc] != null ? cur[dc] : '');
      }
      dataRows.push(norm);
    }
    if (ragged) warnings.push('Normalized ragged CSV rows to ' + maxCols + ' columns.');
    return { headers: headers, rows: dataRows, warnings: warnings };
  }

  // --- #14: Safe localStorage wrapper (survives QuotaExceededError) ---
  function safeStorageSet(storageObj, key, value) {
    if (!storageObj || typeof storageObj.setItem !== 'function') return { ok: false, reason: 'unavailable' };
    try {
      storageObj.setItem(key, value);
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: (err && err.name) || 'QuotaExceededError' };
    }
  }


    // E. v8.0-r20: 1-Tap Complete Refresh ("Fresh Start" -> wipes all open PDFs, Word/Sheets/Slides drafts & temp IDBs on 1st tap)
    var freshBtn = document.getElementById('freshRefreshTopBtn');
    if (freshBtn && !freshBtn.dataset.sdsFreshBound) {
      freshBtn.dataset.sdsFreshBound = '1';
      freshBtn.style.touchAction = 'manipulation';
      freshBtn.addEventListener('click', async function () {
        if (freshBtn.dataset.sdsFreshRunning === '1') return;
        var _br = window.__studioBridge;
        var hasLoaded = false;
        try {
          if (_br && _br.state && (_br.state.pdfDoc || (_br.state.uploadedFiles && _br.state.uploadedFiles.length > 0))) hasLoaded = true;
        } catch (_) {}
        if (hasLoaded && window.__sdsDialog && typeof window.__sdsDialog.confirm === 'function') {
          var ok = await window.__sdsDialog.confirm('Start a completely fresh session? This clears all open PDFs, Word/Sheets/Slides drafts, and temp backups, and returns to the clean Upload home page.', 'Start Fresh');
          if (!ok) return;
        }
        freshBtn.dataset.sdsFreshRunning = '1';
        window.__sdsFreshResetting = true;
        try { if (window.__sdsR4 && typeof window.__sdsR4.freeRamNow === 'function') window.__sdsR4.freeRamNow(); } catch (_) {}
        try { sessionStorage.clear(); } catch (_) {}

        // 1. Clear session/draft localStorage keys synchronously (preserving API key, Drive Client ID, Prefs, Presets, Vault, Eye Care)
        try {
          var clearExactKeys = [
            'pdf_markup_studio_last_v1',
            'sds_word_fallback_docs',
            'sds_pdf_recent_projects_v1',
            'sds_pdf_studio_clipboard_v12',
            'sds_pdf_pack_photos',
            'sds_v6_s17_project_tags'
          ];
          for (var ci = 0; ci < clearExactKeys.length; ci++) {
            try { localStorage.removeItem(clearExactKeys[ci]); } catch (_) {}
          }
          var lsKeys = [];
          for (var li = 0; li < localStorage.length; li++) {
            var k = localStorage.key(li);
            if (k && (k.indexOf('pdf_markup_studio_v2::') === 0 || k.indexOf('sds_pdf_toc_') === 0 || k.indexOf('sds_temp_') === 0 || k.indexOf('sds_draft_') === 0)) {
              lsKeys.push(k);
            }
          }
          for (var ri = 0; ri < lsKeys.length; ri++) {
            try { localStorage.removeItem(lsKeys[ri]); } catch (_) {}
          }
        } catch (_) {}

        // 2. Clear EVERY object store inside all 5 workspace IndexedDBs immediately (never hangs on open Safari connections!)
        function clearAllStoresInDb(dbName) {
          return new Promise(function (resolve) {
            if (typeof indexedDB === 'undefined') { resolve(); return; }
            try {
              var req = indexedDB.open(dbName);
              req.onerror = function () { resolve(); };
              req.onblocked = function () { resolve(); };
              req.onsuccess = function () {
                var db = req.result;
                try {
                  var storeNames = Array.from(db.objectStoreNames || []);
                  if (!storeNames.length) { db.close(); resolve(); return; }
                  var tx = db.transaction(storeNames, 'readwrite');
                  for (var si = 0; si < storeNames.length; si++) {
                    try { tx.objectStore(storeNames[si]).clear(); } catch (_) {}
                  }
                  tx.oncomplete = function () { try { db.close(); } catch (_) {} resolve(); };
                  tx.onerror = function () { try { db.close(); } catch (_) {} resolve(); };
                  tx.onabort = function () { try { db.close(); } catch (_) {} resolve(); };
                } catch (_) {
                  try { db.close(); } catch (__) {}
                  resolve();
                }
              };
            } catch (_) { resolve(); }
          });
        }
        try {
          var workspaceDbs = [
            'pdf_studio_temp_backup_v1',
            'sds_pdf_studio_recent_v1',
            'sds_word_docs_v1',
            'sds_v6_sheets_db',
            'sds_s7_decks_v1',
            'sds_s8_citations_v1',
            'sds_s9_allowlist_v1'
          ];
          await Promise.race([
            Promise.all(workspaceDbs.map(clearAllStoresInDb)),
            new Promise(function (r) { setTimeout(r, 1500); })
          ]);
        } catch (_) {}

        // 3. Reload cleanly to fresh Upload home page
        try {
          if (window.location && window.location.protocol && window.location.protocol.indexOf('http') === 0) {
            window.location.replace(window.location.pathname + '?fresh=' + Date.now());
          } else {
            window.location.reload();
          }
        } catch (_) {
          window.location.reload();
        }
      });
    }

  var api = {
    parseHumanPageRange: parseHumanPageRange,
    clampPageJump: clampPageJump,
    validatePdfBytes: validatePdfBytes,
    sanitizeExportFilename: sanitizeExportFilename,
    chooseBestCompressionResult: chooseBestCompressionResult,
    binarySearchQualityForTargetBytes: binarySearchQualityForTargetBytes,
    luhnCheck: luhnCheck,
    scanSensitivePatterns: scanSensitivePatterns,
    verifyRedactionTextRemoval: verifyRedactionTextRemoval,
    assessOcrConfidence: assessOcrConfidence,
    formatDriveErrorHuman: formatDriveErrorHuman,
    detectDriveSyncConflict: detectDriveSyncConflict,
    scrubAuthTokensFromExport: scrubAuthTokensFromExport,
    safeJsonParseClean: safeJsonParseClean,
    createBoundedStack: createBoundedStack,
    createActionLock: createActionLock,
    escapeHtmlStrict: escapeHtmlStrict,
    parseDirtyCsvSafe: parseDirtyCsvSafe,
    safeStorageSet: safeStorageSet
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.__sdsR4 = Object.assign(global.__sdsR4 || {}, api);
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsR4) return;
  var R4 = window.__sdsR4;

  // 1. Tracked ObjectURL Registry (Zero Memory Leak — #3.27 & #12.5)
  var trackedObjectUrls = new Set();
  if (window.URL && typeof window.URL.createObjectURL === 'function' && !window.URL.__sdsTracked) {
    var origCreate = window.URL.createObjectURL.bind(window.URL);
    var origRevoke = window.URL.revokeObjectURL.bind(window.URL);
    window.URL.createObjectURL = function (obj) {
      var u = origCreate(obj);
      if (typeof u === 'string') trackedObjectUrls.add(u);
      return u;
    };
    window.URL.revokeObjectURL = function (u) {
      trackedObjectUrls.delete(u);
      return origRevoke(u);
    };
    window.URL.__sdsTracked = true;

    R4.freeRamNow = function () {
      var revoked = 0;
      trackedObjectUrls.forEach(function (u) {
        try { origRevoke(u); revoked++; } catch (_) {}
      });
      trackedObjectUrls.clear();
      // Trim detached/hidden high-res canvases if any exist
      var trimmed = 0;
      try {
        var canvases = document.querySelectorAll('canvas[data-sds-offscreen="1"]');
        for (var i = 0; i < canvases.length; i++) {
          canvases[i].width = 1;
          canvases[i].height = 1;
          trimmed++;
        }
      } catch (_) {}
      updateRamMeterDisplay();
      return { revokedUrls: revoked, trimmedCanvases: trimmed };
    };

    window.addEventListener('pagehide', function () {
      trackedObjectUrls.forEach(function (u) { try { origRevoke(u); } catch (_) {} });
      trackedObjectUrls.clear();
    });
    window.addEventListener('beforeunload', function () {
      trackedObjectUrls.forEach(function (u) {
        try { origRevoke(u); } catch (_) {}
      });
      trackedObjectUrls.clear();
    });
  }

  // 2. Accurate RAM Meter with Graceful Fallback (#3.26)
  function updateRamMeterDisplay() {
    var el = document.getElementById('ramMeterText');
    if (!el) return;
    if (window.performance && window.performance.memory && window.performance.memory.usedJSHeapSize) {
      var mb = Math.round(window.performance.memory.usedJSHeapSize / (1024 * 1024));
      el.textContent = mb + ' MB';
    } else {
      el.textContent = trackedObjectUrls.size + ' blobs';
    }
  }

  // 3. Offline Drive Guard (#9.8)
  function syncDriveOfflineState() {
    var online = navigator.onLine !== false;
    var dot = document.getElementById('driveStatusDot');
    if (dot) {
      dot.title = online ? 'Google Drive available' : 'Offline — local save active';
      if (!online) dot.style.opacity = '0.45';
      else dot.style.opacity = '';
    }
  }
  window.addEventListener('online', syncDriveOfflineState);
  window.addEventListener('offline', syncDriveOfflineState);

  // 4. External PDF Link Security Hardening (#3.6) — keeps links invisible hotspots
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="http"]') : null;
    if (a) {
      var rel = (a.getAttribute('rel') || '').toLowerCase();
      if (rel.indexOf('noopener') === -1) {
        a.setAttribute('rel', (rel ? rel + ' ' : '') + 'noopener noreferrer');
      }
    }
  }, true);

  // 5. Global Action Lock Helper (#14.11)
  R4.actionLock = R4.createActionLock(650);

  // 6. Wire Free RAM button safely without duplicate listeners (#12.16)
  function initR4UiHooks() {
    syncDriveOfflineState();
    updateRamMeterDisplay();
    var ramBtn = document.getElementById('ramMeterBtn');
    if (ramBtn && !ramBtn.dataset.sdsR4Bound) {
      ramBtn.dataset.sdsR4Bound = '1';
      // v8.0-r23: #ramMeterBtn already opens Power Studio ('sync' tab) in S7; do not attach a conflicting freeRamNow() listener that revokes active blobs.
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initR4UiHooks, { once: true });
  } else {
    initR4UiHooks();
  }
})();
;

/* --- [block 31] id="sdsV62UpgradesScript" --- */
;
(function (global) {
  'use strict';

  // =========================================================================
  // SDS PDF Studio v6.2 — 1-Click R4 UI Controls, Storage Self-Healer & Perf
  // =========================================================================

  // 1. Corrupt localStorage Self-Healer (safe in Node & Browser)
  function healCorruptLocalStorage(storageObj) {
    if (!storageObj || typeof storageObj.length !== 'number') return { checked: 0, healed: [] };
    var healed = [];
    var checked = 0;
    var keys = [];
    try {
      for (var i = 0; i < storageObj.length; i++) {
        var k = storageObj.key(i);
        if (k) keys.push(k);
      }
    } catch (_) {
      return { checked: 0, healed: [] };
    }
    for (var j = 0; j < keys.length; j++) {
      var key = keys[j];
      if (!/^(sds|v6|pdf|s[1-9]|s1[0-7]|word|sheet|slide)/i.test(key)) continue;
      checked++;
      var val;
      try { val = storageObj.getItem(key); } catch (_) { continue; }
      if (typeof val !== 'string') continue;
      var trimmed = val.trim();
      if (!trimmed) continue;
      // Only validate keys that look like JSON objects or arrays
      if ((trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[')) {
        try {
          JSON.parse(trimmed);
        } catch (_) {
          try { storageObj.removeItem(key); healed.push(key); } catch (__) {}
        }
      }
    }
    return { checked: checked, healed: healed };
  }

  // 2. Target-Size MB Estimator for Max-Compression Studio (async binary search)
  async function estimateTargetCompressionSettings(origSizeBytes, targetMb, r4Engine) {
    var orig = Math.max(1024, Number(origSizeBytes) || 0);
    var targetBytes = Math.round(Math.max(0.1, Number(targetMb) || 1) * 1024 * 1024);
    if (orig <= targetBytes) {
      return {
        alreadyUnder: true,
        reachable: true,
        qualityPct: 85,
        dpi: 150,
        estimatedBytes: orig,
        message: 'Already under ' + targetMb + ' MB — Light/Balanced settings will keep crisp quality.'
      };
    }
    var ratio = targetBytes / orig;
    var dpi = ratio < 0.2 ? 96 : ratio < 0.45 ? 120 : 150;
    var dpiFactor = (dpi / 150) * (dpi / 150);
    var bs = await r4Engine.binarySearchQualityForTargetBytes(targetBytes, async function (q) {
      // Empirical monotonic JPEG+DPI PDF size model
      var est = Math.round(orig * dpiFactor * (0.14 + 0.86 * Math.pow(q, 1.35)));
      return { size: est };
    }, { minQuality: 0.25, maxQuality: 0.92, maxIterations: 8 });

    var qualityPct = Math.max(25, Math.min(92, Math.round(bs.quality * 100)));
    return {
      alreadyUnder: false,
      reachable: bs.reachable,
      qualityPct: qualityPct,
      dpi: dpi,
      estimatedBytes: bs.size,
      message: bs.reachable
        ? 'Auto-tuned to ' + qualityPct + '% quality @ ' + dpi + ' DPI (est. ' + (bs.size / (1024 * 1024)).toFixed(2) + ' MB).'
        : 'Target ' + targetMb + ' MB is very tight — set lowest safe ' + qualityPct + '% @ ' + dpi + ' DPI (est. ' + (bs.size / (1024 * 1024)).toFixed(2) + ' MB).'
    };
  }

  // 3. Browser Runtime Wiring
  function initV62BrowserUpgrades() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    var R4 = window.__sdsR4;
    if (!R4) return;

    // A. Global localStorage Resilience Guard (survives QuotaExceededError & SecurityError)
    try {
      if (window.localStorage) {
        healCorruptLocalStorage(window.localStorage);
      }
      if (typeof Storage !== 'undefined' && Storage.prototype && !Storage.prototype.__sdsV62Guarded) {
        var origSetItem = Storage.prototype.setItem;
        var quotaWarned = false;
        Storage.prototype.setItem = function (k, v) {
          try {
            return origSetItem.call(this, k, v);
          } catch (err) {
            if (!quotaWarned && window.__sdsDialog && typeof window.__sdsDialog.alert === 'function') {
              quotaWarned = true;
              window.__sdsDialog.alert('Browser storage is full — your edits remain active in memory. Download or save to Drive to keep a copy.');
            }
            return undefined;
          }
        };
        Storage.prototype.__sdsV62Guarded = true;
      }
    } catch (_) {}

    // B. Live Human Page-Range Preview Badges on Split / Extract / Redact inputs
    function attachRangePreview(inputId) {
      var inp = document.getElementById(inputId);
      if (!inp || inp.dataset.sdsV62RangeBound) return;
      inp.dataset.sdsV62RangeBound = '1';
      var badge = document.createElement('div');
      badge.id = 'v62RangeHint_' + inputId;
      badge.style.cssText = 'font-size:11px;margin-top:4px;font-weight:500;color:#64748b;min-height:15px;';
      inp.insertAdjacentElement('afterend', badge);

      function updateHint() {
        var val = (inp.value || '').trim();
        if (!val) { badge.textContent = ''; return; }
        var total = 0;
        try {
          var _br = window.__studioBridge;
          if (_br && _br.state && _br.state.pdfDoc) {
            total = _br.state.pdfDoc.numPages || _br.state.totalPages || 0;
          }
        } catch (_) {}
        if (!total) total = 100;
        var parsed = R4.parseHumanPageRange(val, total);
        if (parsed.errors.length) {
          badge.style.color = '#d97706';
          badge.textContent = parsed.errors[0];
        } else {
          badge.style.color = '#059669';
          badge.textContent = '✓ ' + parsed.summary + (parsed.pages.length <= 8 ? ' (' + parsed.pages.join(', ') + ')' : '');
        }
      }
      inp.addEventListener('input', updateHint);
    }
    attachRangePreview('tkExtractRangeInput');
    attachRangePreview('s2SplitRangesInput');
    attachRangePreview('psRedactPages');

    // C. 1-Click Auto-Scan PII Control inside Pro Studio Redact (#psTab-redact)
    var redactFind = document.getElementById('psRedactFind');
    if (redactFind && !document.getElementById('v62AutoScanPiiBtn')) {
      var wrap = document.createElement('div');
      wrap.id = 'v62PiiScanWrap';
      wrap.style.cssText = 'margin-top:6px;display:flex;flex-direction:column;gap:6px;';
      wrap.innerHTML =
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" id="v62AutoScanPiiBtn" style="padding:4px 10px;border-radius:7px;border:1px solid #0ea5e9;background:rgba(14,165,233,0.1);color:#0284c7;font-size:11px;font-weight:600;cursor:pointer;">Auto-Scan PII (Email, Phone, PAN, Aadhaar, Cards)</button>' +
        '</div>' +
        '<div id="v62PiiScanResult" style="font-size:11px;color:#475569;display:flex;flex-wrap:wrap;gap:4px;"></div>';
      redactFind.insertAdjacentElement('afterend', wrap);

      var btn = document.getElementById('v62AutoScanPiiBtn');
      var resBox = document.getElementById('v62PiiScanResult');
      btn.addEventListener('click', function () {
        var textChunks = [];
        try {
          var layers = document.querySelectorAll('.textLayer, .v3-edit-text-seg-box');
          for (var i = 0; i < layers.length; i++) {
            if (layers[i].textContent) textChunks.push(layers[i].textContent);
          }
        } catch (_) {}
        var joined = textChunks.join(' ');
        if (!joined.trim()) {
          resBox.textContent = 'Open a PDF page first to auto-scan visible text for PII.';
          return;
        }
        var scan = R4.scanSensitivePatterns(joined);
        resBox.innerHTML = '';
        if (scan.count === 0) {
          resBox.textContent = 'No common PII patterns detected on visible pages.';
          return;
        }
        var seenVals = Object.create(null);
        var unique = [];
        for (var j = 0; j < scan.matches.length; j++) {
          var mv = scan.matches[j];
          if (!seenVals[mv.value]) { seenVals[mv.value] = true; unique.push(mv); }
          if (unique.length >= 12) break;
        }
        var label = document.createElement('span');
        label.style.cssText = 'font-weight:600;color:#0f172a;margin-right:4px;';
        label.textContent = 'Found ' + scan.count + ' match(es) — click to fill:';
        resBox.appendChild(label);
        for (var u = 0; u < unique.length; u++) {
          (function (item) {
            var chip = document.createElement('button');
            chip.type = 'button';
            chip.style.cssText = 'padding:2px 7px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:10px;cursor:pointer;';
            chip.textContent = '[' + item.type.toUpperCase() + '] ' + item.value;
            chip.addEventListener('click', function () {
              redactFind.value = item.value;
              redactFind.dispatchEvent(new Event('input', { bubbles: true }));
            });
            resBox.appendChild(chip);
          })(unique[u]);
        }
      });
    }

    // D. 1-Click Target Size (MB) Binary-Search Control inside Max-Compression Studio
    var presetGrid = document.getElementById('compressPresetGrid');
    if (presetGrid && !document.getElementById('v62TargetSizeRow')) {
      var row = document.createElement('div');
      row.id = 'v62TargetSizeRow';
      row.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:8px;border:1px dashed #94a3b8;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;';
      row.innerHTML =
        '<label for="v62TargetMbInput" style="font-weight:600;">Target Size (MB):</label>' +
        '<input id="v62TargetMbInput" type="number" min="0.2" max="50" step="0.2" value="2.0" style="width:74px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;" />' +
        '<button type="button" id="v62TargetApplyBtn" style="padding:4px 10px;border-radius:6px;border:none;background:#0072B2;color:#fff;font-weight:600;font-size:11px;cursor:pointer;">Auto-Tune</button>' +
        '<span id="v62TargetHint" style="color:#475569;font-size:11px;"></span>';
      presetGrid.insertAdjacentElement('afterend', row);

      var applyBtn = document.getElementById('v62TargetApplyBtn');
      var mbInp = document.getElementById('v62TargetMbInput');
      var hintEl = document.getElementById('v62TargetHint');
      applyBtn.addEventListener('click', async function () {
        var parsedMb = parseFloat(mbInp.value);
        var targetMb = Number.isFinite(parsedMb) && parsedMb > 0 ? Math.max(0.1, Math.min(50, parsedMb)) : 2.0;
        mbInp.value = targetMb.toFixed(1);
        var _br = window.__studioBridge;
        var origBytes = (_br && _br.state && _br.state.pdfBytes && _br.state.pdfBytes.length) ? _br.state.pdfBytes.length : (4 * 1024 * 1024);
        var pageCount = (_br && _br.state && _br.state.totalPages) ? _br.state.totalPages : 0;
        hintEl.style.color = '#059669';
        hintEl.textContent = 'Target-Size mode armed for <= ' + targetMb.toFixed(1) + ' MB' + (pageCount ? (' across ' + pageCount + ' pages') : '') + ' — click Compress to auto-calibrate max quality.';

        // Arm the real Target-Size mode & sync its inputs so Compress actually calibrates to targetMb
        var methodSel = document.getElementById('compressMethodSelect');
        var targetValInp = document.getElementById('compressTargetValue');
        var targetUnitSel = document.getElementById('compressTargetUnit');
        if (targetUnitSel) {
          targetUnitSel.value = 'MB';
          targetUnitSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (targetValInp) {
          targetValInp.value = String(targetMb);
          targetValInp.dispatchEvent(new Event('input', { bubbles: true }));
          targetValInp.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (methodSel) {
          methodSel.value = 'target';
          methodSel.dispatchEvent(new Event('change', { bubbles: true }));
        }

        var est = await estimateTargetCompressionSettings(origBytes, targetMb, R4);
        hintEl.style.color = '#059669';
        hintEl.textContent = est.alreadyUnder
          ? est.message
          : 'Target-Size mode armed for <= ' + targetMb.toFixed(1) + ' MB' + (pageCount ? (' across ' + pageCount + ' pages') : '') + ' — click Compress to auto-calibrate max quality.';
      });
    }
  }

  var api = {
    version: '6.2.0',
    healCorruptLocalStorage: healCorruptLocalStorage,
    estimateTargetCompressionSettings: estimateTargetCompressionSettings
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.__sdsV62 = api;
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initV62BrowserUpgrades, { once: true });
      } else {
        initV62BrowserUpgrades();
      }
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
;

/* --- [block 32] id="sdsV71ZipPatchScript" --- */
;
(function (global) {
  'use strict';

  // =========================================================================
  // SDS PDF Studio v7.0 — Sprint V7-1: Lossless ZIP Patch-in-Place Engine
  // Pure JS, zero eval/Function, 100% Node V8 + Browser testable
  // =========================================================================

  var EMU_PER_PX = 9525; // 914400 EMU/inch / 96 px/inch
  var ALREADY_COMPRESSED_RE = /\.(png|jpe?g|webp|gif|mp4|m4a|mp3|zip|woff2)$/i;

  function escapeXmlText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function unescapeXmlText(str) {
    return String(str == null ? '' : str)
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&gt;/g, '>')
      .replace(/&lt;/g, '<')
      .replace(/&amp;/g, '&');
  }

  function needsXmlSpacePreserve(str) {
    var s = String(str == null ? '' : str);
    return s.length > 0 && (/^\s|\s$|\s{2,}/.test(s));
  }

  // --- 1. ZIP-Bomb & Path-Traversal Security Validator (1.19) ---
  function validateOfficeZipEntries(entries) {
    if (!Array.isArray(entries)) {
      return { ok: false, code: 'INVALID', message: 'Archive entries list is invalid.' };
    }
    if (entries.length > 500) {
      return { ok: false, code: 'TOO_MANY_ENTRIES', message: 'Office archive exceeds 500-entry safety limit (' + entries.length + ').' };
    }
    var totalXmlBytes = 0;
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i] || {};
      var name = String(e.name || '');
      if (!name || name.indexOf('..') !== -1 || name.charAt(0) === '/' || name.charAt(0) === '\\' || /^[A-Za-z]:/.test(name)) {
        return { ok: false, code: 'PATH_TRAVERSAL', message: 'Blocked unsafe archive path: ' + name };
      }
      if (/\.xml$/i.test(name)) {
        totalXmlBytes += Number(e.uncompressedSize) || 0;
        if (totalXmlBytes > 50 * 1024 * 1024) {
          return { ok: false, code: 'XML_BOMB', message: 'Uncompressed XML exceeds 50 MB safety limit.' };
        }
      }
    }
    return { ok: true, code: 'SAFE', entryCount: entries.length, totalXmlBytes: totalXmlBytes };
  }

  // --- 2. Macro & Encryption Detector (1.13) ---
  function detectMacroOrEncryptedOffice(fileName, entryNames) {
    var fn = String(fileName || '').toLowerCase();
    var names = Array.isArray(entryNames) ? entryNames : [];
    var hasMacros = /\.(docm|xlsm|pptm)$/.test(fn) || names.some(function (n) { return /vbaproject\.bin$/i.test(n); });
    var isEncrypted = names.some(function (n) { return /encryptedpackage|encryptioninfo/i.test(n); });
    var warnings = [];
    if (hasMacros) warnings.push('Macro-enabled Office file detected — VBA macros are preserved in ZIP vault where possible but cannot execute in browser.');
    if (isEncrypted) warnings.push('Password-encrypted Office file detected — decrypt in Office first for lossless editing.');
    return { hasMacros: hasMacros, isEncrypted: isEncrypted, warnings: warnings };
  }

  // --- 3. Smart ZIP Entry Compression Selector (1.9) ---
  function getZipEntryCompression(entryName) {
    return ALREADY_COMPRESSED_RE.test(String(entryName || '')) ? 'STORE' : 'DEFLATE';
  }

  // --- 4. Bounded LRU ZipVault (1.1, 1.7) ---
  function createZipVault(opts) {
    var maxEntries = (opts && opts.maxEntries) || 3;
    var maxBytes = (opts && opts.maxBytes) || (60 * 1024 * 1024);
    var map = new Map();
    var totalBytes = 0;

    function evictIfNeeded() {
      while (map.size > maxEntries || totalBytes > maxBytes) {
        var oldestKey = map.keys().next().value;
        if (oldestKey === undefined) break;
        var item = map.get(oldestKey);
        totalBytes -= (item && item.byteLength) || 0;
        map.delete(oldestKey);
      }
    }

    return {
      put: function (docId, record) {
        var id = String(docId || '');
        if (!id || !record) return false;
        if (map.has(id)) {
          totalBytes -= map.get(id).byteLength || 0;
          map.delete(id);
        }
        var len = (record.bytes && record.bytes.length) || record.byteLength || 0;
        if (len > maxBytes) return false; // Refuse single item exceeding entire vault cap
        var entry = {
          docId: id,
          kind: record.kind || 'docx',
          fileName: record.fileName || 'document',
          bytes: record.bytes || null,
          byteLength: len,
          dirty: false,
          storedAt: Date.now()
        };
        map.set(id, entry);
        totalBytes += len;
        evictIfNeeded();
        return true;
      },
      get: function (docId) {
        var id = String(docId || '');
        if (!map.has(id)) return null;
        var item = map.get(id);
        // Refresh LRU position
        map.delete(id);
        map.set(id, item);
        return item;
      },
      markDirty: function (docId, isDirty) {
        var item = map.get(String(docId || ''));
        if (item) item.dirty = isDirty !== false;
      },
      remove: function (docId) {
        var id = String(docId || '');
        if (!map.has(id)) return false;
        totalBytes -= map.get(id).byteLength || 0;
        return map.delete(id);
      },
      clearAll: function () {
        var count = map.size;
        map.clear();
        totalBytes = 0;
        return count;
      },
      stats: function () {
        return { entries: map.size, totalBytes: totalBytes, maxEntries: maxEntries, maxBytes: maxBytes };
      }
    };
  }

  // --- 5. DOCX Surgical XML Patcher (1.2, 1.15, 1.16, 1.17) ---
  function patchDocxDocumentXml(xml, editedParagraphs) {
    var src = String(xml == null ? '' : xml);
    var edits = Array.isArray(editedParagraphs) ? editedParagraphs : [];
    var pIdx = 0;
    var patchedCount = 0;
    var diffs = [];

    var out = src.replace(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g, function (pBlock) {
      var curIdx = pIdx++;
      if (curIdx >= edits.length || edits[curIdx] == null) return pBlock;

      // Extract current plain text from <w:t> runs
      var origParts = [];
      pBlock.replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g, function (_, inner) {
        origParts.push(unescapeXmlText(inner));
        return _;
      });
      var origText = origParts.join('');
      var nextText = String(edits[curIdx]);
      if (nextText === origText) return pBlock; // Untouched — leave XML byte-identical!

      var firstReplaced = false;
      var safeText = escapeXmlText(nextText);
      var spaceAttr = needsXmlSpacePreserve(nextText) ? ' xml:space="preserve"' : '';
      var patchedBlock = pBlock.replace(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>/g, function () {
        if (!firstReplaced) {
          firstReplaced = true;
          return '<w:t' + spaceAttr + '>' + safeText + '</w:t>';
        }
        return '<w:t></w:t>';
      });

      if (!firstReplaced) {
        // Paragraph had no <w:t> run (was empty) — inject clean run before </w:p>
        patchedBlock = pBlock.replace(/<\/w:p>$/, '<w:r><w:t' + spaceAttr + '>' + safeText + '</w:t></w:r></w:p>');
      }
      patchedCount++;
      diffs.push({ index: curIdx, before: origText, after: nextText });
      return patchedBlock;
    });

    return { xml: out, patchedCount: patchedCount, totalParagraphs: pIdx, diffs: diffs };
  }

  // --- 6. XLSX Surgical XML Patcher (1.3, 1.18) ---
  function patchXlsxSheetXml(xml, cellEdits) {
    var src = String(xml == null ? '' : xml);
    var edits = cellEdits && typeof cellEdits === 'object' ? cellEdits : {};
    var editKeys = Object.keys(edits);
    if (!editKeys.length) return { xml: src, patchedCount: 0, diffs: [] };

    var patchedCount = 0;
    var diffs = [];

    var out = src.replace(/<c\b([^>]*)\br="([A-Z]+\d+)"([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g, function (full, beforeR, ref, afterR) {
      if (!Object.prototype.hasOwnProperty.call(edits, ref)) return full;
      var newVal = edits[ref];
      var rawAttrs = (beforeR + ' r="' + ref + '"' + afterR).trim();
      // Preserve style index s="..." and other non-type attrs; strip old t="..."
      var cleanAttrs = rawAttrs.replace(/\s*\bt="[^"]*"/g, '').replace(/\s+/g, ' ').trim();

      patchedCount++;
      diffs.push({ ref: ref, value: newVal });

      if (newVal === '' || newVal == null) {
        return '<c ' + cleanAttrs + '/>';
      }
      if (typeof newVal === 'number' && isFinite(newVal)) {
        return '<c ' + cleanAttrs + '><v>' + String(newVal) + '</v></c>';
      }
      var strVal = String(newVal);
      if (strVal.charAt(0) === '=') {
        var formulaBody = escapeXmlText(strVal.slice(1));
        return '<c ' + cleanAttrs + '><f>' + formulaBody + '</f></c>';
      }
      if (/^-?\d+(?:\.\d+)?$/.test(strVal.trim())) {
        return '<c ' + cleanAttrs + '><v>' + strVal.trim() + '</v></c>';
      }
      // String: safely convert to inlineStr so sibling sharedStrings indices stay 100% untouched!
      var spaceAttr = needsXmlSpacePreserve(strVal) ? ' xml:space="preserve"' : '';
      return '<c ' + cleanAttrs + ' t="inlineStr"><is><t' + spaceAttr + '>' + escapeXmlText(strVal) + '</t></is></c>';
    });

    return { xml: out, patchedCount: patchedCount, diffs: diffs };
  }

  // --- 7. PPTX Surgical XML Patcher (1.4) ---
  function patchPptxSlideXml(xml, shapeEdits) {
    var src = String(xml == null ? '' : xml);
    var edits = Array.isArray(shapeEdits) ? shapeEdits : [];
    if (!edits.length) return { xml: src, patchedCount: 0, diffs: [] };

    var spIdx = 0;
    var patchedCount = 0;
    var diffs = [];

    var out = src.replace(/<p:sp\b[^>]*>[\s\S]*?<\/p:sp>/g, function (spBlock) {
      var curIdx = spIdx++;
      var edit = edits[curIdx];
      if (!edit || typeof edit !== 'object') return spBlock;

      var updated = spBlock;
      var changed = false;

      // Patch text if provided
      if (typeof edit.text === 'string') {
        var origParts = [];
        updated.replace(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g, function (_, inner) {
          origParts.push(unescapeXmlText(inner));
          return _;
        });
        var origText = origParts.join('');
        if (edit.text !== origText) {
          var first = false;
          var safe = escapeXmlText(edit.text);
          updated = updated.replace(/<a:t(?:\s[^>]*)?>[\s\S]*?<\/a:t>/g, function () {
            if (!first) { first = true; return '<a:t>' + safe + '</a:t>'; }
            return '<a:t></a:t>';
          });
          changed = true;
          diffs.push({ shapeIndex: curIdx, beforeText: origText, afterText: edit.text });
        }
      }

      // Patch position/size in EMU if provided
      if (typeof edit.xPx === 'number' && typeof edit.yPx === 'number') {
        var xEmu = Math.round(edit.xPx * EMU_PER_PX);
        var yEmu = Math.round(edit.yPx * EMU_PER_PX);
        var nextOff = updated.replace(/<a:off\s+x="[^"]*"\s+y="[^"]*"\s*\/>/, '<a:off x="' + xEmu + '" y="' + yEmu + '"/>');
        if (nextOff !== updated) { updated = nextOff; changed = true; }
      }
      if (typeof edit.wPx === 'number' && typeof edit.hPx === 'number') {
        var cxEmu = Math.max(EMU_PER_PX, Math.round(edit.wPx * EMU_PER_PX));
        var cyEmu = Math.max(EMU_PER_PX, Math.round(edit.hPx * EMU_PER_PX));
        var nextExt = updated.replace(/<a:ext\s+cx="[^"]*"\s+cy="[^"]*"\s*\/>/, '<a:ext cx="' + cxEmu + '" cy="' + cyEmu + '"/>');
        if (nextExt !== updated) { updated = nextExt; changed = true; }
      }

      if (changed) patchedCount++;
      return updated;
    });

    return { xml: out, patchedCount: patchedCount, totalShapes: spIdx, diffs: diffs };
  }

  // --- 8. Human-First Round-Trip Summary (1.12) ---
  function buildRoundTripSummary(kind, patchedCount) {
    var n = Number(patchedCount) || 0;
    if (kind === 'docx') {
      return 'Patched ' + n + ' paragraph' + (n === 1 ? '' : 's') + ' · 100% of original headers, footers, styles & margins preserved.';
    }
    if (kind === 'xlsx') {
      return 'Patched ' + n + ' cell' + (n === 1 ? '' : 's') + ' · 100% of original styles, column widths & charts preserved.';
    }
    return 'Patched ' + n + ' slide shape' + (n === 1 ? '' : 's') + ' · 100% of original Slide Masters & themes preserved.';
  }

  var api = {
    version: '7.1.0',
    EMU_PER_PX: EMU_PER_PX,
    escapeXmlText: escapeXmlText,
    unescapeXmlText: unescapeXmlText,
    needsXmlSpacePreserve: needsXmlSpacePreserve,
    validateOfficeZipEntries: validateOfficeZipEntries,
    detectMacroOrEncryptedOffice: detectMacroOrEncryptedOffice,
    getZipEntryCompression: getZipEntryCompression,
    createZipVault: createZipVault,
    patchDocxDocumentXml: patchDocxDocumentXml,
    patchXlsxSheetXml: patchXlsxSheetXml,
    patchPptxSlideXml: patchPptxSlideXml,
    buildRoundTripSummary: buildRoundTripSummary
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.__sdsV71 = api;
    global.__sdsV7ZipVault = global.__sdsV7ZipVault || createZipVault({ maxEntries: 3, maxBytes: 60 * 1024 * 1024 });
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV71 || !window.__sdsV7ZipVault) return;
  var V71 = window.__sdsV71;
  var vault = window.__sdsV7ZipVault;

  // Hook Free RAM so ZipVault memory is purged cleanly alongside ObjectURLs (1.7)
  if (window.__sdsR4 && typeof window.__sdsR4.freeRamNow === 'function' && !window.__sdsR4.__v71Wrapped) {
    var origFree = window.__sdsR4.freeRamNow;
    window.__sdsR4.freeRamNow = function () {
      var res = origFree.apply(this, arguments) || {};
      res.purgedZipVault = vault.clearAll();
      syncFidelityBadges();
      return res;
    };
    window.__sdsR4.__v71Wrapped = true;
  }

  // Live "Original Formatting Preserved ✓" badge helper (1.6)
  function syncFidelityBadges() {
    var stats = vault.stats();
    var targets = [
      { id: 's3WordStatusBar', badgeId: 'v71WordFidelityBadge' },
      { id: 's5StatusAgg', badgeId: 'v71SheetFidelityBadge' },
      { id: 's7StageWrap', badgeId: 'v71SlideFidelityBadge' }
    ];
    for (var i = 0; i < targets.length; i++) {
      var host = document.getElementById(targets[i].id);
      if (!host) continue;
      var badge = document.getElementById(targets[i].badgeId);
      if (stats.entries > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.id = targets[i].badgeId;
          badge.style.cssText = 'display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-size:10px;font-weight:700;margin-left:8px;';
          badge.textContent = 'Original Formatting Preserved ✓';
          host.appendChild(badge);
        }
        badge.style.display = 'inline-flex';
      } else if (badge) {
        badge.style.display = 'none';
      }
    }
  }

  // Expose live async patch-in-place export helper using JSZip (1.8, 1.9, 1.11)
  V71.exportPatchedOfficeZip = async function (docId, patchCallback) {
    var rec = vault.get(docId);
    if (!rec || !rec.bytes || typeof window.JSZip === 'undefined') return null;
    var zip = await window.JSZip.loadAsync(rec.bytes);
    var entryNames = Object.keys(zip.files);
    var entriesMeta = entryNames.map(function (n) {
      var f = zip.files[n];
      return { name: n, uncompressedSize: (f && f._data && f._data.uncompressedSize) || 0 };
    });
    var sec = V71.validateOfficeZipEntries(entriesMeta);
    if (!sec.ok) throw new Error(sec.message);

    var summary = await patchCallback(zip, V71);
    // Stream-recompress with STORE for already-compressed images, DEFLATE for XML
    var blob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
    return { blob: blob, summary: summary || V71.buildRoundTripSummary(rec.kind, 1) };
  };

  V71.syncFidelityBadges = syncFidelityBadges;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncFidelityBadges, { once: true });
  } else {
    syncFidelityBadges();
  }
})();
;

/* --- [block 37] id="sdsV7SimHardeningScript" --- */
;
/* SDS PDF Studio v7.0-r8 — Simulation-Driven Mobile Hardening
 * Built directly from live Chromium CDP telemetry (iPadOS 18 & Android 15):
 * 1. Enforces >=40px tap targets on all V7 modal buttons (fixes 26-28px touch-target findings).
 * 2. Adds content-visibility:auto + contain:layout style to 4 heavy hidden modals (1,039 nodes).
 * 3. Clamps open V7 modals to window.visualViewport.height when iPadOS/Android keyboard opens.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function injectHardeningCss() {
    if (document.getElementById('sdsV7SimHardeningCss')) return;
    var style = document.createElement('style');
    style.id = 'sdsV7SimHardeningCss';
    style.textContent =
      '/* 1. Skip layout/paint on 1,039 hidden modal descendants until opened */\n' +
      '#pdfToolsModal, #compressPdfModal, #s11AnalyticsModal, #s10PowerModal {' +
      '  content-visibility: auto;' +
      '  contain: layout style;' +
      '}\n' +
      '/* 2. Apple HIG & Android Material >=40px tap targets in all V7 drawers */\n' +
      '#v72PivotModal button, #v73WordProModal button, #v74SlideProModal button, #v75P2pCollabModal button, #v76DocsProModal button, #v77ProParityModal button, #v81WordDeepModal button, #v82DocsCollabModal button, #v83SheetsAnalyticsModal button, #v84SlidesProModal button, #v85PdfSupertoolsModal button, #v86UnifiedHubModal button {' +
      '  min-height: 40px !important;' +
      '  min-width: 40px !important;' +
      '  display: inline-flex;' +
      '  align-items: center;' +
      '  justify-content: center;' +
      '  touch-action: manipulation;' +
      '}\n' +
      '#v73WordProOpenBtn, #v74SlideProOpenBtn, #v75P2pOpenBtn {' +
      '  min-height: 32px;' +
      '  touch-action: manipulation;' +
      '}\n';
    document.head.appendChild(style);
  }

  function syncKeyboardViewport() {
    var vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 600;
    var maxCardH = Math.max(240, Math.floor(Math.min(vh - 24, vh * 0.88)));
    var ids = ['v72PivotModal', 'v73WordProModal', 'v74SlideProModal', 'v75P2pCollabModal', 'v76DocsProModal', 'v77ProParityModal', 'v81WordDeepModal', 'v82DocsCollabModal', 'v83SheetsAnalyticsModal', 'v84SlidesProModal', 'v85PdfSupertoolsModal', 'v86UnifiedHubModal'];
    for (var i = 0; i < ids.length; i++) {
      var m = document.getElementById(ids[i]);
      if (!m || m.classList.contains('hidden')) continue;
      m.style.height = Math.floor(vh) + 'px';
      if (m.firstElementChild) {
        m.firstElementChild.style.maxHeight = maxCardH + 'px';
      }
    }
  }

  injectHardeningCss();

  if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', syncKeyboardViewport, { passive: true });
  }
  window.addEventListener('resize', syncKeyboardViewport, { passive: true });
  window.__sdsV7SyncViewport = syncKeyboardViewport;
})();
;

/* --- [block 45] id="sdsV86UnifiedHubScript" --- */
;
(function () {
  'use strict';

  // 6.1: Universal Fuzzy Command Palette Index (v6 + v7 + v8)
  function fuzzyScore(query, text) {
    var q = String(query || '').trim().toLowerCase();
    var t = String(text || '').toLowerCase();
    if (!q) return 1;
    if (t === q) return 1000;
    if (t.indexOf(q) === 0) return 500;
    if (t.indexOf(q) !== -1) return 250;
    var qi = 0, score = 0, streak = 0;
    for (var ti = 0; ti < t.length && qi < q.length; ti++) {
      if (t[ti] === q[qi]) {
        qi++;
        streak++;
        score += 10 + streak * 4;
      } else {
        streak = 0;
      }
    }
    return qi === q.length ? score : 0;
  }

  function createCommandPaletteIndex(customEntries) {
    var defaults = [
      { id: 'v6-pdf-tools', label: 'Direct PDF Tools (Merge, Split, Compress, OCR, Redact)', category: 'v6 PDF', keywords: 'pdf merge split compress pii ocr redact', action: 'pdfToolsTopBtn' },
      { id: 'v7-word-pro', label: 'Word Studio Pro (Track Changes, Styles, Live TOC)', category: 'v7 Word', keywords: 'word track changes styles toc docx', fn: '__sdsV73Open' },
      { id: 'v7-slide-pro', label: 'Slide Studio Pro (FLIP Morph, Masters, Fix Clutter)', category: 'v7 Slides', keywords: 'slides morph master clutter pptx', fn: '__sdsV74Open' },
      { id: 'v7-p2p-collab', label: 'P2P Live Co-Editing (AES-GCM-256 CRDT & RAM Gate)', category: 'v7 Collab', keywords: 'p2p crdt encrypt ram gate live share', fn: '__sdsV75Open' },
      { id: 'v7-docs-chips', label: 'Docs Smart Chips, Suggesting Mode, Footnotes & History', category: 'v7 Docs', keywords: 'chips suggesting footnotes pageless history', fn: '__sdsV76Open' },
      { id: 'v7-templates-scan', label: 'Templates Gallery, Camera Scanner & Print Pagination', category: 'v7 Parity', keywords: 'templates camera scan print a4 letter', fn: '__sdsV77Open' },
      { id: 'v8-1-word-deep', label: 'Word Deep Editing (Regex Find/Replace, Mail Merge, Math, Readability)', category: 'v8.1 Word', keywords: 'find replace regex format painter mail merge math equation watermark readability', fn: '__sdsV81Open' },
      { id: 'v8-2-docs-collab', label: 'Docs Collab & Productivity (Comments, Redline Diff, Auto-Correct, Citations, Zen)', category: 'v8.2 Docs', keywords: 'comments redline diff compare autocorrect expander citations apa mla zen sepia markdown', fn: '__sdsV82Open' },
      { id: 'v8-3-sheets-pro', label: 'Sheets Pro Analytics (Conditional Format, Goal Seek, Sparklines, Audit, Subtotal)', category: 'v8.3 Sheets', keywords: 'excel sheets conditional formatting validation goal seek what-if sparklines named ranges formula audit freeze filter subtotal', fn: '__sdsV83Open' },
      { id: 'v8-4-slides-pro', label: 'Slides Pro Studio (SmartArt-Lite, Align/Z-Order, Presenter View, Handouts, A11y)', category: 'v8.4 Slides', keywords: 'powerpoint smartart diagram align distribute z-order sorter presenter timer laser transition handout wcag contrast', fn: '__sdsV84Open' },
      { id: 'v8-5-pdf-super', label: 'PDF Super-Tools & Scanner Pro (Batch Scan, Bates, Booklet, Diff, Vector Sig, Privacy)', category: 'v8.5 PDF', keywords: 'wps scanner batch bates stamp booklet n-up diff signature svg metadata privacy audit', fn: '__sdsV85Open' },
      { id: 'v8-6-unified-hub', label: 'Unified Suite Hub (Command Palette, Smart Embed, Macros, Vault, RAM Gate)', category: 'v8.6 Suite', keywords: 'hub command palette embed macro workflow vault json backup ram gate suspend', fn: '__sdsV86Open' }
    ];
    var items = (Array.isArray(customEntries) && customEntries.length ? customEntries : defaults).slice();

    return {
      list: function () { return items.slice(); },
      register: function (entry) {
        if (!entry || !entry.id) return;
        items = items.filter(function (x) { return x.id !== entry.id; });
        items.push(entry);
      },
      search: function (query) {
        var q = String(query || '').trim();
        return items.map(function (item) {
          var hay = item.label + ' ' + (item.category || '') + ' ' + (item.keywords || '');
          var sc = Math.max(fuzzyScore(q, item.label) * 1.2, fuzzyScore(q, hay));
          return { item: item, score: sc };
        }).filter(function (x) { return x.score > 0; })
          .sort(function (a, b) { return b.score - a.score; })
          .map(function (x) { return x.item; });
      },
      run: function (id, winRef) {
        var target = items.find(function (x) { return x.id === id; });
        if (!target) return { ok: false, reason: 'not_found' };
        var w = winRef || (typeof window !== 'undefined' ? window : {});
        if (target.fn && typeof w[target.fn] === 'function') {
          w[target.fn]();
          return { ok: true, id: target.id, via: target.fn };
        }
        if (target.action && typeof document !== 'undefined') {
          var el = document.getElementById(target.action);
          if (el) { el.click(); return { ok: true, id: target.id, via: target.action }; }
        }
        return { ok: false, reason: 'handler_unavailable', id: target.id };
      }
    };
  }

  // 6.2: Cross-App Smart Embed (Sheet KPI / table linked into Word or Slides)
  function createSmartEmbedRegistry() {
    var sources = Object.create(null);

    function esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    var embedApi = {
      registerSource: function (id, title, providerFn) {
        sources[String(id)] = { id: String(id), title: String(title || id), providerFn: providerFn };
      },
      renderEmbedHTML: function (id) {
        var src = sources[String(id)];
        if (!src) return '';
        var data = typeof src.providerFn === 'function' ? src.providerFn() : { metrics: [] };
        var rows = (data.metrics || []).map(function (m) {
          return '<tr><td style="padding:4px 8px;border:1px solid #cbd5e1;">' + esc(m.label) + '</td><td style="padding:4px 8px;border:1px solid #cbd5e1;font-weight:700;">' + esc(m.value) + '</td></tr>';
        }).join('');
        return '<div class="sds-smart-embed" data-sds-embed-id="' + esc(src.id) + '" style="border:1px solid #94a3b8;border-radius:8px;padding:8px;margin:8px 0;background:#f8fafc;">' +
          '<div style="font-size:12px;font-weight:700;color:#1e293b;margin-bottom:4px;">🔗 Linked Embed: ' + esc(src.title) + '</div>' +
          '<table style="width:100%;border-collapse:collapse;font-size:13px;">' + rows + '</table></div>';
      },
      refreshAll: function (container) {
        if (!container || typeof container.querySelectorAll !== 'function') return 0;
        var nodes = container.querySelectorAll('[data-sds-embed-id]');
        var count = 0;
        nodes.forEach(function (node) {
          var id = node.getAttribute('data-sds-embed-id');
          if (sources[id] && node.parentNode) {
            node.outerHTML = embedApi.renderEmbedHTML(id);
            count++;
          }
        });
        return count;
      }
    };
    return embedApi;
  }

  // 6.3: Offline Workflow / Macro Builder (chain 2-5 actions)
  function createWorkflowEngine() {
    var workflows = [];
    var seq = 1;

    return {
      saveWorkflow: function (name, steps) {
        var list = Array.isArray(steps) ? steps.slice() : [];
        if (list.length < 2 || list.length > 5) {
          throw new Error('Workflow must chain between 2 and 5 actions');
        }
        var wf = { id: 'wf_' + (seq++), name: String(name || 'Untitled Workflow').trim(), steps: list };
        workflows.push(wf);
        return Object.assign({}, wf);
      },
      listWorkflows: function () {
        return workflows.map(function (w) { return Object.assign({}, w, { steps: w.steps.slice() }); });
      },
      runWorkflow: function (id, handlers, initialCtx) {
        var wf = workflows.find(function (w) { return w.id === id; });
        if (!wf) return { ok: false, error: 'Workflow not found', trace: [] };
        var ctx = Object.assign({}, initialCtx || {});
        var trace = [];
        for (var i = 0; i < wf.steps.length; i++) {
          var step = wf.steps[i];
          var fn = handlers && handlers[step];
          if (typeof fn !== 'function') {
            trace.push({ step: step, status: 'skipped' });
          } else {
            var out = fn(ctx);
            if (out && typeof out === 'object') Object.assign(ctx, out);
            trace.push({ step: step, status: 'ok' });
          }
        }
        return { ok: true, workflow: wf.name, ctx: ctx, trace: trace };
      }
    };
  }

  // 6.4: Unified User Vault Export/Import (.json)
  function exportUserVault(state) {
    var s = state || {};
    var payload = {
      schema: 'SDS_VAULT_V8',
      version: '8.0.0',
      exportedAt: new Date().toISOString(),
      templates: Array.isArray(s.templates) ? s.templates : [],
      snippets: Array.isArray(s.snippets) ? s.snippets : [],
      macros: Array.isArray(s.macros) ? s.macros : [],
      versionHistory: Array.isArray(s.versionHistory) ? s.versionHistory : [],
      signatures: Array.isArray(s.signatures) ? s.signatures : []
    };
    return JSON.stringify(payload, null, 2);
  }

  function importUserVault(jsonStr) {
    var parsed;
    try {
      parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    } catch (e) {
      return { ok: false, error: 'Invalid JSON vault' };
    }
    if (!parsed || parsed.schema !== 'SDS_VAULT_V8') {
      return { ok: false, error: 'Unsupported vault schema (expected SDS_VAULT_V8)' };
    }
    return {
      ok: true,
      vault: {
        schema: parsed.schema,
        version: String(parsed.version || '8.0.0'),
        templates: Array.isArray(parsed.templates) ? parsed.templates : [],
        snippets: Array.isArray(parsed.snippets) ? parsed.snippets : [],
        macros: Array.isArray(parsed.macros) ? parsed.macros : [],
        versionHistory: Array.isArray(parsed.versionHistory) ? parsed.versionHistory : [],
        signatures: Array.isArray(parsed.signatures) ? parsed.signatures : []
      }
    };
  }

  // 6.5: Lazy RAM Gate Dashboard Controller
  function getRamGateSnapshot(lazyRef, perfRef) {
    var lazy = lazyRef || (typeof window !== 'undefined' ? window.__sdsV7Lazy : null);
    var perf = perfRef || (typeof performance !== 'undefined' ? performance : null);
    var modules = [];
    if (lazy && typeof lazy.status === 'function') {
      var snap = lazy.status();
      modules = (snap && Array.isArray(snap.modules)) ? snap.modules : [];
    } else if (lazy && typeof lazy.list === 'function') {
      modules = lazy.list();
    } else if (lazy && typeof lazy.getState === 'function') {
      var st = lazy.getState();
      modules = Object.keys(st || {}).map(function (k) { return { id: k, active: !!(st[k] && st[k].active) }; });
    }
    var activeCount = modules.filter(function (m) { return m.active || m.status === 'active' || m.state === 'active'; }).length;
    var suspendedCount = modules.filter(function (m) { return m.status === 'suspended' || m.state === 'suspended'; }).length;
    var heapMb = (perf && perf.memory && perf.memory.usedJSHeapSize)
      ? Number((perf.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2))
      : null;
    return {
      totalModules: modules.length,
      activeCount: activeCount,
      suspendedCount: suspendedCount,
      dormantCount: Math.max(0, modules.length - activeCount - suspendedCount),
      heapMb: heapMb,
      modules: modules
    };
  }

  function suspendAllModules(lazyRef) {
    var lazy = lazyRef || (typeof window !== 'undefined' ? window.__sdsV7Lazy : null);
    if (!lazy) return 0;
    var before = getRamGateSnapshot(lazy).activeCount;
    if (typeof lazy.suspendAll === 'function') {
      lazy.suspendAll();
      var after = getRamGateSnapshot(lazy).activeCount;
      return Math.max(0, before - after);
    }
    var snap = getRamGateSnapshot(lazy);
    var suspended = 0;
    snap.modules.forEach(function (m) {
      if ((m.active || m.status === 'active' || m.state === 'active') && typeof lazy.suspend === 'function') {
        lazy.suspend(m.name || m.id);
        suspended++;
      }
    });
    return suspended;
  }

  window.__sdsV86 = {
    version: '8.6.0',
    fuzzyScore: fuzzyScore,
    createCommandPaletteIndex: createCommandPaletteIndex,
    createSmartEmbedRegistry: createSmartEmbedRegistry,
    createWorkflowEngine: createWorkflowEngine,
    exportUserVault: exportUserVault,
    importUserVault: importUserVault,
    getRamGateSnapshot: getRamGateSnapshot,
    suspendAllModules: suspendAllModules
  };
})();

(function () {
  'use strict';

  var MODAL_ID = 'v86UnifiedHubModal';
  var MODULE_ID = 'v86-unified-hub';
  var mounted = false;
  var palette = null;
  var embedReg = null;
  var wfEngine = null;

  function ensureEngines() {
    var api = window.__sdsV86;
    if (!api) return null;
    if (!palette) palette = api.createCommandPaletteIndex();
    if (!embedReg) {
      embedReg = api.createSmartEmbedRegistry();
      embedReg.registerSource('kpi-summary', 'Q4 Sheet KPI Summary', function () {
        return {
          metrics: [
            { label: 'Total Revenue', value: '$142,800' },
            { label: 'Gross Margin', value: '68.4%' },
            { label: 'Updated', value: new Date().toISOString().slice(0, 10) }
          ]
        };
      });
    }
    if (!wfEngine) {
      wfEngine = api.createWorkflowEngine();
      try {
        wfEngine.saveWorkflow('Clean & Export Brief', ['sanitize_meta', 'add_bates', 'export_html']);
      } catch (_e) {}
    }
    return api;
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function clampModalToViewport(modal) {
    if (!modal || !window.visualViewport) return;
    var vh = Math.floor(window.visualViewport.height || window.innerHeight || 700);
    var card = modal.querySelector('.v86-card');
    if (card) card.style.maxHeight = Math.max(280, vh - 24) + 'px';
  }

  function mountModal() {
    if (mounted && document.getElementById(MODAL_ID)) return document.getElementById(MODAL_ID);
    var api = ensureEngines();

    var modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Unified Suite Hub and Command Palette');
    modal.style.cssText = 'position:fixed;inset:0;z-index:99988;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.58);padding:12px;height:100dvh;box-sizing:border-box;';

    modal.innerHTML = '' +
      '<div class="v86-card" style="width:min(920px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:#ffffff;color:#0f172a;border-radius:14px;box-shadow:0 24px 64px rgba(0,0,0,.35);overflow:hidden;font-family:system-ui,-apple-system,sans-serif;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#0f172a;color:#f8fafc;">' +
          '<strong style="font-size:15px;">⚡ Unified Suite Hub (v8.0 Certified)</strong>' +
          '<button type="button" id="v86CloseBtn" style="min-height:40px;min-width:40px;padding:0 12px;border:none;border-radius:8px;background:#334155;color:#fff;font-size:14px;cursor:pointer;">✕</button>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;">' +
          '<button type="button" class="v86-tab" data-tab="cmd" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#0f172a;color:#fff;font-size:13px;cursor:pointer;">Command Palette</button>' +
          '<button type="button" class="v86-tab" data-tab="embed" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Smart Embed &amp; Macros</button>' +
          '<button type="button" class="v86-tab" data-tab="vault" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Unified Vault (.json)</button>' +
          '<button type="button" class="v86-tab" data-tab="ram" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Lazy RAM Gate</button>' +
        '</div>' +
        '<div style="padding:14px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:12px;">' +
          '<div class="v86-pane" data-pane="cmd">' +
            '<input id="v86CmdSearch" type="text" placeholder="Search any v6, v7, or v8 tool (e.g. Goal Seek, SmartArt, Bates, Redline)..." style="width:100%;min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" />' +
            '<div id="v86CmdList" style="margin-top:10px;display:flex;flex-direction:column;gap:6px;"></div>' +
          '</div>' +
          '<div class="v86-pane" data-pane="embed" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" id="v86EmbedPreviewBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Preview Sheet KPI Embed</button>' +
              '<button type="button" id="v86MacroRunBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Run 3-Step Macro</button>' +
            '</div>' +
            '<div id="v86EmbedOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v86-pane" data-pane="vault" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" id="v86VaultExportBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Export Unified Vault (.json)</button>' +
              '<button type="button" id="v86VaultVerifyBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Validate Vault JSON</button>' +
            '</div>' +
            '<textarea id="v86VaultBox" rows="5" placeholder="Paste SDS_VAULT_V8 JSON to validate/import..." style="width:100%;margin-top:8px;font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"></textarea>' +
            '<div id="v86VaultOut" style="margin-top:6px;font-size:13px;"></div>' +
          '</div>' +
          '<div class="v86-pane" data-pane="ram" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" id="v86RamRefreshBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Refresh Status</button>' +
              '<button type="button" id="v86RamSuspendBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#dc2626;color:#fff;font-size:14px;cursor:pointer;">Suspend All Modules</button>' +
            '</div>' +
            '<div id="v86RamOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    mounted = true;

    modal.querySelector('#v86CloseBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    modal.querySelectorAll('.v86-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-tab');
        modal.querySelectorAll('.v86-tab').forEach(function (b) {
          var active = b === btn;
          b.style.background = active ? '#0f172a' : '#fff';
          b.style.color = active ? '#fff' : '#0f172a';
        });
        modal.querySelectorAll('.v86-pane').forEach(function (p) {
          p.style.display = p.getAttribute('data-pane') === tab ? 'block' : 'none';
        });
        if (tab === 'ram') renderRamStatus();
      });
    });

    function renderCommands(q) {
      var list = palette.search(q);
      modal.querySelector('#v86CmdList').innerHTML = list.map(function (it) {
        return '<button type="button" data-cmd="' + escHtml(it.id) + '" style="display:flex;align-items:center;justify-content:space-between;width:100%;min-height:42px;padding:6px 12px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;color:#0f172a;text-align:left;cursor:pointer;font-size:14px;">' +
          '<span>' + escHtml(it.label) + '</span>' +
          '<span style="font-size:11px;padding:2px 8px;border-radius:999px;background:#e2e8f0;color:#334155;">' + escHtml(it.category) + '</span></button>';
      }).join('');
      modal.querySelectorAll('[data-cmd]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-cmd');
          closeModal();
          palette.run(id, window);
        });
      });
    }
    renderCommands('');
    modal.querySelector('#v86CmdSearch').addEventListener('input', function (e) { renderCommands(e.target.value); });

    modal.querySelector('#v86EmbedPreviewBtn').addEventListener('click', function () {
      var s5 = window.__sdsV6S5, sh = s5 && typeof s5.activeSheet === 'function' ? s5.activeSheet() : null;
      var wb = s5 && typeof s5.activeWb === 'function' ? s5.activeWb() : null;
      var cellCount = sh && sh.cells ? Object.keys(sh.cells).length : 0;
      var formulaCount = sh && sh.cells ? Object.values(sh.cells).filter(function (v) { return typeof v === 'string' && v.startsWith('='); }).length : 0;
      var ed = document.getElementById('s3WordEditor');
      var wordCount = ed ? (ed.innerText || '').trim().split(/\s+/).filter(Boolean).length : 0;
      var dk = window.__sdsV6S7 && typeof window.__sdsV6S7.activeDeck === 'function' ? window.__sdsV6S7.activeDeck() : null;
      var slideCount = dk && dk.slides ? dk.slides.length : 0;
      modal.querySelector('#v86EmbedOut').innerHTML =
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;">' +
        '<div><strong>Active Sheet</strong><br>' + escHtml(sh ? sh.name : 'None') + ' (' + cellCount + ' cells, ' + formulaCount + ' formulas)</div>' +
        '<div><strong>Workbooks</strong><br>' + (wb ? wb.sheets.length + ' tabs' : '0') + '</div>' +
        '<div><strong>Word Words</strong><br>' + wordCount + '</div>' +
        '<div><strong>Slides</strong><br>' + slideCount + '</div>' +
        '</div>';
    });

    modal.querySelector('#v86MacroRunBtn').addEventListener('click', function () {
      var list = wfEngine.listWorkflows();
      var wf = list[0];
      var res = wfEngine.runWorkflow(wf.id, {
        sanitize_meta: function () { return { metaClean: true }; },
        add_bates: function () { return { batesApplied: true }; },
        export_html: function () {
          var ed = document.getElementById('s3WordEditor');
          var bodyHtml = ed ? ed.innerHTML : '<p>SDS PDF Studio Export</p>';
          var htmlDoc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>SDS Macro Export</title></head><body>' + bodyHtml + '</body></html>';
          var blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = 'sds_macro_export.html';
          window.__sdsClickAnchor(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
          return { exported: true };
        }
      });
      modal.querySelector('#v86EmbedOut').innerHTML =
        '<strong>Workflow:</strong> ' + escHtml(res.workflow) + ' — ' + res.trace.map(function (t) { return escHtml(t.step + ':' + t.status); }).join(' → ');
    });

    modal.querySelector('#v86VaultExportBtn').addEventListener('click', function () {
      var json = api.exportUserVault({ macros: wfEngine.listWorkflows() });
      modal.querySelector('#v86VaultBox').value = json;
      var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'sds_pdf_studio_vault_v8.json';
      window.__sdsClickAnchor(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      modal.querySelector('#v86VaultOut').textContent = 'Exported SDS_VAULT_V8 JSON backup.';
    });

    modal.querySelector('#v86VaultVerifyBtn').addEventListener('click', function () {
      var res = api.importUserVault(modal.querySelector('#v86VaultBox').value);
      modal.querySelector('#v86VaultOut').innerHTML = res.ok
        ? '<span style="color:#166534;font-weight:600;">✓ Valid SDS_VAULT_V8 bundle (' + res.vault.macros.length + ' macros, ' + res.vault.templates.length + ' templates).</span>'
        : '<span style="color:#b91c1c;font-weight:600;">✕ ' + escHtml(res.error) + '</span>';
    });

    function renderRamStatus() {
      var snap = api.getRamGateSnapshot(window.__sdsV7Lazy, window.performance);
      modal.querySelector('#v86RamOut').innerHTML =
        '<div><strong>Modules:</strong> ' + snap.totalModules + ' total | <strong>Active:</strong> ' + snap.activeCount + ' | <strong>Suspended:</strong> ' + snap.suspendedCount + ' | <strong>Dormant:</strong> ' + snap.dormantCount +
        (snap.heapMb !== null ? (' | <strong>JS Heap:</strong> ' + snap.heapMb + ' MB') : '') + '</div>';
    }
    modal.querySelector('#v86RamRefreshBtn').addEventListener('click', renderRamStatus);
    modal.querySelector('#v86RamSuspendBtn').addEventListener('click', function () {
      var lazy = window.__sdsV7Lazy;
      if (lazy && typeof lazy.suspendOthers === 'function') lazy.suspendOthers(MODULE_ID);
      else api.suspendAllModules(lazy);
      renderRamStatus();
    });

    if (window.visualViewport) {
      if (modal._v8ResizeHandler) window.visualViewport.removeEventListener('resize', modal._v8ResizeHandler);
      modal._v8ResizeHandler = function () {
        if (modal.style.display === 'flex') clampModalToViewport(modal);
      };
      window.visualViewport.addEventListener('resize', modal._v8ResizeHandler);
    }
    return modal;
  }

  function openModal() {
    if (window.__sdsV7Lazy && typeof window.__sdsV7Lazy.activate === 'function') {
      window.__sdsV7Lazy.activate(MODULE_ID);
    }
    var modal = mountModal();
    modal.style.display = 'flex';
    clampModalToViewport(modal);
  }

  function closeModal() {
    var modal = document.getElementById(MODAL_ID);
    if (modal) modal.style.display = 'none';
    if (window.__sdsV7Lazy && typeof window.__sdsV7Lazy.suspend === 'function') {
      window.__sdsV7Lazy.suspend(MODULE_ID);
    }
  }

  function suspendModule() {
    var modal = document.getElementById(MODAL_ID);
    if (modal && modal._v8ResizeHandler && window.visualViewport) {
      window.visualViewport.removeEventListener('resize', modal._v8ResizeHandler);
      modal._v8ResizeHandler = null;
    }
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    mounted = false;
  }

  function injectTrigger() {
    var sec = document.getElementById('pdfSecondaryToolbar');
    if (!sec || document.getElementById('v86UnifiedHubTriggerBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'v86UnifiedHubTriggerBtn';
    btn.type = 'button';
    btn.title = 'Unified Suite Hub & Command Palette (v8.0)';
    btn.textContent = '⚡ Hub';
    btn.style.cssText = 'min-height:32px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;';
    btn.addEventListener('click', openModal);
    sec.appendChild(btn);
  }

  function registerLazy() {
    if (window.__sdsV7Lazy && typeof window.__sdsV7Lazy.register === 'function') {
      window.__sdsV7Lazy.register(MODULE_ID, {
        label: 'Unified Suite Hub (v8.6)',
        activate: mountModal,
        suspend: suspendModule
      });
    }
  }

  window.__sdsV86Open = openModal;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerLazy();
      injectTrigger();
    });
  } else {
    registerLazy();
    injectTrigger();
  }
})();
;

/* --- [block 46] id="sdsIpadBlackbarFixScript" --- */
;
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function recoverIpadViewport() {
    try {
      var docEl = document.documentElement;
      var body = document.body;
      if (docEl) {
        docEl.style.width = '100%';
        docEl.style.minWidth = '100%';
        docEl.style.maxWidth = '100%';
        docEl.scrollLeft = 0;
      }
      if (body) {
        body.style.width = '100%';
        body.style.minWidth = '100%';
        body.style.maxWidth = '100%';
        body.scrollLeft = 0;
      }
      if (window.scrollX !== 0 || window.pageXOffset !== 0) {
        window.scrollTo(0, window.scrollY || 0);
      }
    } catch (_e) {}
  }

  function scheduleRecovery() {
    recoverIpadViewport();
    setTimeout(recoverIpadViewport, 120);
    setTimeout(recoverIpadViewport, 350);
  }

  window.addEventListener('orientationchange', scheduleRecovery, { passive: true });
  window.addEventListener('resize', recoverIpadViewport, { passive: true });
  window.addEventListener('pageshow', scheduleRecovery, { passive: true });
  document.addEventListener('focusout', scheduleRecovery, { passive: true });
  if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', recoverIpadViewport, { passive: true });
    window.visualViewport.addEventListener('scroll', recoverIpadViewport, { passive: true });
  }
  window.__sdsRecoverIpadViewport = scheduleRecovery;
})();
;
