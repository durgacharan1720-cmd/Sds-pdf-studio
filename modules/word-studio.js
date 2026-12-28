/* === Word Studio Lazy Module (SDS PDF Studio v9.0-r1) === */

/* --- [block 12] id="s3WordModule" --- */
;
(function () {
      'use strict';
      const byId = (id) => document.getElementById(id);

      function validateSafeUrl(rawUrl) {
        const u = String(rawUrl || '').trim();
        if (!u) return '';
        const lower = u.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
        if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:')) return '';
        if (/^(https?:\/\/|mailto:|tel:|#|\/|\.\.?\/)/i.test(u)) return u;
        if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(u)) return 'https://' + u;
        return '';
      }

      function escapeHtml(s) {
        return String(s || '')
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }

      function decodeHtmlEntitiesBasic(str) {
        return String(str || '')
          .replace(/&colon;/gi, ':')
          .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
          .replace(/&#(\d+);?/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
          .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
          .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&amp;/gi, '&');
      }

      function sanitizeCssDecl(styleText) {
        const allow = new Set(['text-align', 'font-weight', 'font-style', 'text-decoration', 'color', 'background-color', 'background', 'font-family', 'font-size', 'line-height', 'width', 'padding', 'padding-left', 'margin', 'margin-bottom', 'border', 'border-left', 'border-collapse', 'border-radius', 'display', 'vertical-align']);
        return String(styleText || '').split(';').map((part) => {
          const colon = part.indexOf(':');
          if (colon === -1) return '';
          const k = part.slice(0, colon).trim().toLowerCase();
          const v = part.slice(colon + 1).trim();
          if (!allow.has(k) || !v) return '';
          if (/(expression|javascript:|vbscript:|url\s*\(|@import|behavior)/i.test(v)) return '';
          return k + ': ' + v;
        }).filter(Boolean).join('; ');
      }

      function sanitizeWordHtml(dirtyHtml) {
        const raw = String(dirtyHtml || '');
        if (typeof DOMParser === 'function') {
          const allowedTags = new Set(['P','DIV','SPAN','SECTION','BR','HR','H1','H2','H3','H4','STRONG','B','EM','I','U','S','DEL','INS','STRIKE','CODE','PRE','SUP','SUB','UL','OL','LI','BLOCKQUOTE','A','IMG','FIGURE','FIGCAPTION','CAPTION','INPUT','TABLE','THEAD','TBODY','TR','TH','TD','MARK']);
          const doc = new DOMParser().parseFromString(raw, 'text/html');
          const cleanNode = (node) => {
            if (node.nodeType === 3) return;
            if (node.nodeType !== 1) { node.remove(); return; }
            const tag = node.tagName.toUpperCase();
            if (['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','FORM','TEXTAREA','SELECT','BUTTON','META','LINK','BASE'].includes(tag)) {
              node.remove(); return;
            }
            if (!allowedTags.has(tag)) {
              const parent = node.parentNode;
              if (parent) {
                while (node.firstChild) parent.insertBefore(node.firstChild, node);
                node.remove();
              }
              return;
            }
            Array.from(node.attributes).forEach((attr) => {
              const name = attr.name.toLowerCase();
              const val = attr.value || '';
              if (name.startsWith('on')) { node.removeAttribute(attr.name); return; }
              if (name === 'href') {
                const safe = validateSafeUrl(decodeHtmlEntitiesBasic(val));
                if (!safe) node.removeAttribute(attr.name);
                else node.setAttribute('href', safe);
              } else if (name === 'src') {
                const trimmed = decodeHtmlEntitiesBasic(val).trim();
                const isRasterData = /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed);
                if (isRasterData) node.setAttribute('src', trimmed.replace(/\s+/g, ''));
                else {
                  const safe = validateSafeUrl(trimmed);
                  if (!safe) node.removeAttribute(attr.name);
                  else node.setAttribute('src', safe);
                }
              } else if (name === 'style') {
                const kept = sanitizeCssDecl(val);
                if (kept) node.setAttribute('style', kept);
                else node.removeAttribute('style');
              } else if (tag === 'INPUT' && name === 'type' && val.toLowerCase() === 'checkbox') {
                node.setAttribute('type', 'checkbox');
              } else if (tag === 'INPUT' && name === 'checked') {
                node.setAttribute('checked', 'checked');
              } else if (name === 'id' && /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(val)) {
                node.setAttribute('id', val);
              } else if (name === 'data-r4wsch-fntext') {
                node.setAttribute(name, val.slice(0, 4096));
              } else if (name.startsWith('data-s8-') || name.startsWith('data-s9-') || name.startsWith('data-r2w-') || name.startsWith('data-r3wout-') || name.startsWith('data-r3-') || name.startsWith('data-r4wsch-') || name.startsWith('data-r4-') || name.startsWith('data-r5-')) {
                node.setAttribute(name, val.slice(0, 512));
              } else if (!['class','target','rel','alt','title','aria-label','contenteditable','data-callout','colspan','rowspan','data-rev-id','data-author','data-fn-id','data-chip','data-bm-id'].includes(name)) {
                node.removeAttribute(attr.name);
              }
            });
            if (tag === 'INPUT' && (node.getAttribute('type') || '').toLowerCase() !== 'checkbox') { node.remove(); return; }
            if (tag === 'A' && node.getAttribute('target') === '_blank') node.setAttribute('rel', 'noopener noreferrer');
            Array.from(node.childNodes).forEach(cleanNode);
          };
          Array.from(doc.body.childNodes).forEach(cleanNode);
          return doc.body.innerHTML;
        }
        // Fallback for non-DOM environments (Node V8 pure tests)
        let s = raw;
        s = s.replace(/<(script|style|iframe|object|embed|svg|math|form|textarea|select|button)\b[\s\S]*?<\/\1>/gi, '');
        s = s.replace(/<\/?(script|style|iframe|object|embed|svg|math|meta|link|base|form)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi, '');
        s = s.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
        s = s.replace(/\s+(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (m, attr, q1, q2, q3) => {
          const val = decodeHtmlEntitiesBasic(q1 !== undefined ? q1 : (q2 !== undefined ? q2 : (q3 || ''))).trim();
          if (attr.toLowerCase() === 'src' && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(val)) {
            return ' ' + attr + '="' + val.replace(/"/g, '&quot;') + '"';
          }
          const safe = validateSafeUrl(val);
          return safe ? ' ' + attr + '="' + safe.replace(/"/g, '&quot;') + '"' : '';
        });
        s = s.replace(/\s+style\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (m, q1, q2, q3) => {
          const kept = sanitizeCssDecl(q1 !== undefined ? q1 : (q2 !== undefined ? q2 : (q3 || '')));
          return kept ? ' style="' + kept.replace(/"/g, '&quot;') + '"' : '';
        });
        return s;
      }

      function applySmartTypography(text) {
        let t = String(text || '');
        t = t.replace(/---/g, '\u2014').replace(/--/g, '\u2013').replace(/\.\.\./g, '\u2026');
        t = t.replace(/\(c\)/gi, '\u00A9').replace(/\(r\)/gi, '\u00AE').replace(/\(tm\)/gi, '\u2122');
        t = t.replace(/->/g, '\u2192').replace(/<-/g, '\u2190');
        t = t.replace(/(^|[\s(\[{])"/g, '$1\u201C').replace(/"/g, '\u201D');
        t = t.replace(/(^|[\s(\[{])'/g, '$1\u2018').replace(/'/g, '\u2019');
        return t;
      }

      function parseMarkdownShortcut(lineText) {
        const s = String(lineText || '');
        if (/^###\s$/.test(s)) return { type: 'block', tag: 'h3' };
        if (/^##\s$/.test(s)) return { type: 'block', tag: 'h2' };
        if (/^#\s$/.test(s)) return { type: 'block', tag: 'h1' };
        if (/^>\s$/.test(s)) return { type: 'block', tag: 'blockquote' };
        if (/^[-*]\s$/.test(s)) return { type: 'list', tag: 'ul' };
        if (/^1\.\s$/.test(s)) return { type: 'list', tag: 'ol' };
        if (/^\[\s?\]\s$/.test(s)) return { type: 'checklist' };
        if (/^---$/.test(s.trim())) return { type: 'hr' };
        return null;
      }

      function markdownToWordHtml(md) {
        const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
        const out = [];
        let inUl = false, inOl = false, inCode = false, codeBuf = [];
        const closeLists = () => {
          if (inUl) { out.push('</ul>'); inUl = false; }
          if (inOl) { out.push('</ol>'); inOl = false; }
        };
        const inlineMd = (txt) => {
          let t = escapeHtml(txt);
          t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
          t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
          t = t.replace(/\*([^*]+)\*/g, '<em>$1</em>');
          t = t.replace(/~~([^~]+)~~/g, '<s>$1</s>');
          t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, url) => {
            const safe = validateSafeUrl(decodeHtmlEntitiesBasic(url));
            return safe ? '<a href="' + escapeHtml(safe) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : label;
          });
          return t;
        };
        for (const raw of lines) {
          if (raw.trim().startsWith('```')) {
            if (!inCode) { closeLists(); inCode = true; codeBuf = []; }
            else { out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>'); inCode = false; }
            continue;
          }
          if (inCode) { codeBuf.push(raw); continue; }
          const t = raw.trim();
          if (!t) { closeLists(); continue; }
          if (/^---+$/.test(t)) { closeLists(); out.push('<hr />'); continue; }
          let m;
          if ((m = raw.match(/^###\s+(.*)$/))) { closeLists(); out.push('<h3>' + inlineMd(m[1]) + '</h3>'); continue; }
          if ((m = raw.match(/^##\s+(.*)$/))) { closeLists(); out.push('<h2>' + inlineMd(m[1]) + '</h2>'); continue; }
          if ((m = raw.match(/^#\s+(.*)$/))) { closeLists(); out.push('<h1>' + inlineMd(m[1]) + '</h1>'); continue; }
          if ((m = raw.match(/^>\s?(.*)$/))) { closeLists(); out.push('<blockquote>' + inlineMd(m[1]) + '</blockquote>'); continue; }
          if ((m = raw.match(/^-\s\[(x|X| )\]\s+(.*)$/))) {
            closeLists();
            const checked = m[1].toLowerCase() === 'x';
            out.push('<div class="w-checklist-item' + (checked ? ' is-checked' : '') + '"><input type="checkbox"' + (checked ? ' checked' : '') + ' /><span class="w-check-text">' + inlineMd(m[2]) + '</span></div>');
            continue;
          }
          if ((m = raw.match(/^[-*]\s+(.*)$/))) {
            if (inOl) { out.push('</ol>'); inOl = false; }
            if (!inUl) { out.push('<ul>'); inUl = true; }
            out.push('<li>' + inlineMd(m[1]) + '</li>');
            continue;
          }
          if ((m = raw.match(/^\d+\.\s+(.*)$/))) {
            if (inUl) { out.push('</ul>'); inUl = false; }
            if (!inOl) { out.push('<ol>'); inOl = true; }
            out.push('<li>' + inlineMd(m[1]) + '</li>');
            continue;
          }
          closeLists();
          out.push('<p>' + inlineMd(raw) + '</p>');
        }
        if (inCode) out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
        closeLists();
        return out.join('\n');
      }

      function wordHtmlToMarkdown(htmlStr) {
        let s = String(htmlStr || '');
        s = s.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (m, c) => '\n```\n' + c.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') + '\n```\n\n');
        s = s.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n');
        s = s.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n');
        s = s.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n');
        s = s.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, '> $1\n\n');
        s = s.replace(/<hr[^>]*>/gi, '\n---\n\n');
        s = s.replace(/<div[^>]*class="[^"]*w-checklist-item[^"]*"[^>]*>[\s\S]*?(<input[^>]*>)[\s\S]*?<span[^>]*>([\s\S]*?)<\/span><\/div>/gi, (m, inp, txt) => (/\bchecked\b/i.test(inp) ? '- [x] ' : '- [ ] ') + txt + '\n');
        s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
        s = s.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
        s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
        s = s.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');
        s = s.replace(/<(s|strike|del)[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~');
        s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
        s = s.replace(/<br\s*\/?>/gi, '\n');
        s = s.replace(/<\/p>/gi, '\n\n');
        s = s.replace(/<[^>]+>/g, '');
        s = s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
        return s.replace(/\n{3,}/g, '\n\n').trim();
      }

      function computeWordStats(plainText, goal) {
        const raw = String(plainText || '');
        const trimmed = raw.trim();
        const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
        const charsWithSpaces = raw.length;
        const charsNoSpaces = raw.replace(/\s+/g, '').length;
        const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0).length : 0;
        const readingTimeMin = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));
        const g = Math.max(0, parseInt(goal, 10) || 0);
        const goalPct = g > 0 ? Math.min(100, Math.round((words / g) * 100)) : 0;
        return { words, charsWithSpaces, charsNoSpaces, paragraphs, readingTimeMin, goalPct };
      }

      function escapeRegExp(s) {
        return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }

      function buildFindRegex(query, opts) {
        const q = String(query || '');
        if (!q) return null;
        const flags = 'g' + (opts && opts.matchCase ? '' : 'i');
        let pattern = (opts && opts.useRegex) ? q : escapeRegExp(q);
        if (opts && opts.wholeWord) pattern = '\\b' + pattern + '\\b';
        try { return new RegExp(pattern, flags); } catch (_) { return null; }
      }

      function createHistoryStack(maxSteps = 100) {
        let stack = [], idx = -1;
        return {
          push(val) {
            if (idx >= 0 && stack[idx] === val) return;
            if (idx < stack.length - 1) stack = stack.slice(0, idx + 1);
            stack.push(val);
            if (stack.length > maxSteps) stack.shift();
            idx = stack.length - 1;
          },
          undo() { if (idx <= 0) return null; idx--; return stack[idx]; },
          redo() { if (idx >= stack.length - 1) return null; idx++; return stack[idx]; },
          canUndo: () => idx > 0,
          canRedo: () => idx < stack.length - 1,
          size: () => stack.length,
        };
      }

      const TEMPLATES = {
        blank: { title: 'Untitled Document', html: '<p><br></p>' },
        notes: {
          title: 'Study Notes',
          html: '<div class="w-title">Topic Title</div><div class="w-subtitle">Date &bull; Key Concept Summary</div><h2>1. Core Principles</h2><ul><li>First principle</li><li>Second principle</li></ul><h2>2. Formulas &amp; Examples</h2><blockquote>Key takeaway or invariant rule goes here.</blockquote><h2>3. Review Checklist</h2><div class="w-checklist-item"><input type="checkbox" /><span class="w-check-text">Solve 5 practice problems</span></div>',
        },
        letter: {
          title: 'Formal Letter',
          html: '<p><strong>Your Name</strong><br>City, Country</p><p>Date</p><p><strong>Recipient Name</strong><br>Organization</p><p>Dear Recipient,</p><p>Write the body of your letter here.</p><p>Sincerely,<br>Your Name</p>',
        },
        minutes: {
          title: 'Meeting Minutes',
          html: '<h1>Meeting Minutes</h1><p><strong>Date:</strong> Today &nbsp;|&nbsp; <strong>Attendees:</strong> Team</p><h2>Agenda</h2><ul><li>Status review</li><li>Open blockers</li></ul><h2>Action Items</h2><div class="w-checklist-item"><input type="checkbox" /><span class="w-check-text">Follow up on next milestone</span></div>',
        },
        brief: {
          title: 'Project Brief',
          html: '<div class="w-title">Project Brief</div><div class="w-subtitle">Goals, Scope &amp; Timeline</div><h2>Objective</h2><p>Summarize the primary outcome this project delivers.</p><h2>Scope</h2><ul><li>In scope</li><li>Out of scope</li></ul><div class="w-callout" data-callout="tip"><strong>Success Metric:</strong> Define measurable criteria here.</div>',
        },
      };

      function createWordDocFromTemplate(templateId, customTitle) {
        const tpl = TEMPLATES[templateId] || TEMPLATES.blank;
        const now = Date.now();
        return {
          id: 'wdoc_' + now + '_' + Math.random().toString(36).slice(2, 7),
          title: String(customTitle || tpl.title).trim() || 'Untitled Document',
          html: tpl.html,
          paperSize: 'a4',
          orientation: 'portrait',
          marginsMm: 20,
          theme: 'white',
          headerText: '',
          footerText: 'Page {page} / {pages}',
          wordGoal: 0,
          smartType: true,
          snapshots: [],
          updatedAt: now,
        };
      }

      const DB_NAME = 'sds_word_docs_v1', STORE = 'docs';
      function openWordDb() {
        return new Promise((resolve, reject) => {
          if (!window.indexedDB) return resolve(null);
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      async function saveDocToDb(doc) {
        try {
          const db = await openWordDb();
          if (!db) { localStorage.setItem('sds_word_fallback_docs', JSON.stringify(state.docs)); return; }
          await new Promise((res, rej) => {
            const tx = db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).put(doc);
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error);
          });
        } catch (_) {
          try { localStorage.setItem('sds_word_fallback_docs', JSON.stringify(state.docs)); } catch (__) {}
        }
      }
      async function deleteDocFromDb(id) {
        try {
          const db = await openWordDb();
          if (!db) {
            try {
              const raw = localStorage.getItem('sds_word_fallback_docs');
              if (raw) {
                const arr = JSON.parse(raw).filter((d) => d && d.id !== id);
                localStorage.setItem('sds_word_fallback_docs', JSON.stringify(arr));
              }
            } catch (_) {}
            return;
          }
          await new Promise((res) => {
            const tx = db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).delete(id);
            tx.oncomplete = () => res();
            tx.onerror = () => res();
          });
        } catch (_) {}
      }
      async function loadAllDocsFromDb() {
        try {
          const db = await openWordDb();
          if (!db) {
            const raw = localStorage.getItem('sds_word_fallback_docs');
            return raw ? JSON.parse(raw) : [];
          }
          return await new Promise((res) => {
            const tx = db.transaction(STORE, 'readonly');
            const req = tx.objectStore(STORE).getAll();
            req.onsuccess = () => res(Array.isArray(req.result) ? req.result : []);
            req.onerror = () => {
              try { const raw = localStorage.getItem('sds_word_fallback_docs'); res(raw ? JSON.parse(raw) : []); } catch (__) { res([]); }
            };
          });
        } catch (_) {
          try { const raw = localStorage.getItem('sds_word_fallback_docs'); return raw ? JSON.parse(raw) : []; } catch (__) { return []; }
        }
      }

      const state = {
        mode: 'pdf', docs: [], activeDocId: null,
        history: createHistoryStack(100), pdfPrevModifyBarHidden: true,
        saveTimer: null, histTimer: null, formatPainter: null, selectedImg: null,
        findIdx: -1, findHits: [], savedRange: null, initialized: false,
      };
      window.__sdsWordState = state;
      const getActiveDoc = () => state.docs.find((d) => d.id === state.activeDocId) || state.docs[0] || null;

      function setWorkspaceMode(nextMode) {
        const mode = (nextMode === 'word' || nextMode === 'sheet' || nextMode === 'slides') ? nextMode : 'pdf';
        const pdfBar = byId('pdfSecondaryToolbar'), modifyBar = byId('modifyPagesBar'), pdfMain = byId('pdfMainWorkspace');
        const wordWs = byId('s3WordWorkspace'), sheetWs = byId('s5SheetWorkspace'), slidesWs = byId('s7SlidesWorkspace');
        const pdfBtn = byId('s3ModePdfBtn'), wordBtn = byId('s3ModeWordBtn'), sheetBtn = byId('s5ModeSheetBtn'), slidesBtn = byId('s7ModeSlidesBtn');
        if (state.mode === mode) return;
        if (state.mode === 'pdf' && modifyBar) state.pdfPrevModifyBarHidden = modifyBar.classList.contains('hidden');
        if (wordWs) wordWs.classList.toggle('hidden', mode !== 'word');
        if (mode !== 'word' && window.__sdsV6S8 && typeof window.__sdsV6S8.hideReadingRuler === 'function') window.__sdsV6S8.hideReadingRuler();
        if (sheetWs) sheetWs.classList.toggle('hidden', mode !== 'sheet');
        if (slidesWs) slidesWs.classList.toggle('hidden', mode !== 'slides');
        document.body.classList.toggle('s3-word-mode', mode === 'word');
        document.body.classList.toggle('s5-sheet-mode', mode === 'sheet');
        document.body.classList.toggle('s7-slides-mode', mode === 'slides');
        if (mode === 'pdf') {
          if (pdfBar) pdfBar.classList.remove('hidden');
          if (modifyBar && !state.pdfPrevModifyBarHidden) modifyBar.classList.remove('hidden');
          if (pdfMain) pdfMain.classList.remove('hidden');
        } else {
          if (pdfBar) pdfBar.classList.add('hidden');
          if (modifyBar) modifyBar.classList.add('hidden');
          if (pdfMain) pdfMain.classList.add('hidden');
        }
        state.mode = mode;
        if (pdfBtn) pdfBtn.setAttribute('aria-pressed', String(mode === 'pdf'));
        if (wordBtn) wordBtn.setAttribute('aria-pressed', String(mode === 'word'));
        if (sheetBtn) sheetBtn.setAttribute('aria-pressed', String(mode === 'sheet'));
        if (slidesBtn) slidesBtn.setAttribute('aria-pressed', String(mode === 'slides'));
        if (mode === 'word') initWordOnce();
        else if (mode === 'sheet' && window.__sdsV6S5 && typeof window.__sdsV6S5.initSheetOnce === 'function') {
          window.__sdsV6S5.initSheetOnce();
        } else if (mode === 'slides' && window.__sdsV6S7 && typeof window.__sdsV6S7.initSlidesOnce === 'function') {
          window.__sdsV6S7.initSlidesOnce();
        }
      }

      function applyPaperLayout(doc) {
        const ws = byId('s3WordWorkspace');
        if (!ws || !doc) return;
        ws.setAttribute('data-paper-theme', doc.theme || 'white');
        const dims = { a4: [210, 297], letter: [215.9, 279.4], legal: [215.9, 355.6] }[doc.paperSize || 'a4'] || [210, 297];
        const w = doc.orientation === 'landscape' ? dims[1] : dims[0];
        const h = doc.orientation === 'landscape' ? dims[0] : dims[1];
        const m = Math.max(8, Math.min(45, parseInt(doc.marginsMm, 10) || 20));
        ws.style.setProperty('--w-page-w', w + 'mm');
        ws.style.setProperty('--w-page-h', h + 'mm');
        ws.style.setProperty('--w-pad-t', m + 'mm');
        ws.style.setProperty('--w-pad-r', m + 'mm');
        ws.style.setProperty('--w-pad-b', m + 'mm');
        ws.style.setProperty('--w-pad-l', m + 'mm');
        if (byId('s3WordHeaderBand')) byId('s3WordHeaderBand').textContent = doc.headerText || '';
        if (byId('s3WordFooterBand')) {
          const ft = doc.footerText || '';
          const fb = byId('s3WordFooterBand');
          fb.dataset.hasPageToken = /\{pages?\}/.test(ft) ? '1' : '0';
          fb.textContent = ft.replace(/\{page\}/g, '1').replace(/\{pages\}/g, '1');
        }
      }

      function renderTabs() {
        const list = byId('s3WordTabsList');
        if (!list) return;
        list.innerHTML = '';
        state.docs.forEach((doc) => {
          const b = document.createElement('button');
          b.type = 'button';
          const active = doc.id === state.activeDocId;
          b.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold truncate max-w-[140px] border transition shrink-0 ' +
            (active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100');
          b.textContent = doc.title || 'Untitled';
          b.onclick = () => switchDoc(doc.id);
          list.appendChild(b);
        });
      }

      function refreshStatsAndOutline() {
        const editor = byId('s3WordEditor'), doc = getActiveDoc();
        if (!editor || !doc) return;
        const stats = computeWordStats(editor.innerText || '', doc.wordGoal || 0);
        if (byId('s3StatWords')) byId('s3StatWords').textContent = stats.words + (stats.words === 1 ? ' word' : ' words');
        if (byId('s3StatChars')) byId('s3StatChars').textContent = stats.charsWithSpaces + ' chars (' + stats.charsNoSpaces + ' no spaces)';
        if (byId('s3StatParas')) byId('s3StatParas').textContent = stats.paragraphs + (stats.paragraphs === 1 ? ' para' : ' paras');
        if (byId('s3StatRead')) byId('s3StatRead').textContent = stats.readingTimeMin === 0 ? '<1 min read' : (stats.readingTimeMin + ' min read');
        const gw = byId('s3GoalWrap');
        if (gw) {
          const hasGoal = (parseInt(doc.wordGoal, 10) || 0) > 0;
          gw.classList.toggle('hidden', !hasGoal);
          if (hasGoal) {
            byId('s3GoalLabel').textContent = stats.words + ' / ' + doc.wordGoal + ' (' + stats.goalPct + '%)';
            byId('s3GoalBar').style.width = stats.goalPct + '%';
          }
        }
        const ol = byId('s3WordOutlineList');
        if (ol) {
          ol.innerHTML = '';
          const headings = editor.querySelectorAll('h1, h2, h3');
          if (!headings.length) {
            ol.innerHTML = '<p class="text-[11px] text-slate-400">Add Heading 1–3 to build an outline.</p>';
          } else {
            headings.forEach((h) => {
              const btn = document.createElement('button');
              btn.type = 'button';
              const lvl = h.tagName === 'H1' ? 0 : (h.tagName === 'H2' ? 1 : 2);
              btn.className = 'w-full text-left truncate py-1 px-1.5 rounded hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 ' +
                (lvl === 0 ? 'font-bold' : (lvl === 1 ? 'pl-3 font-medium' : 'pl-6 text-[11px] text-slate-500'));
              btn.textContent = h.textContent.trim() || '(Empty heading)';
              btn.onclick = () => h.scrollIntoView({ behavior: 'smooth', block: 'center' });
              ol.appendChild(btn);
            });
          }
        }
      }

      function scheduleAutoSave() {
        if (window.__sdsFreshResetting) return;
        const doc = getActiveDoc(), editor = byId('s3WordEditor');
        if (!doc || !editor) return;
        doc.html = editor.innerHTML;
        doc.updatedAt = Date.now();
        const st = byId('s3WordSaveStatus');
        if (st) st.textContent = 'Saving…';
        clearTimeout(state.saveTimer);
        state.saveTimer = setTimeout(async () => {
          if (window.__sdsFreshResetting) return;
          await saveDocToDb(doc);
          if (st) st.textContent = 'Saved just now';
        }, 400);
      }

      function stripFindMarksFromHtml(rawHtml) {
        return String(rawHtml || '').replace(/<mark\b[^>]*class="[^"]*s3-find-hit[^"]*"[^>]*>([\s\S]*?)<\/mark>/gi, '$1');
      }
      function pushHistorySnapshot() {
        const editor = byId('s3WordEditor');
        if (editor) state.history.push(stripFindMarksFromHtml(editor.innerHTML));
      }

      function switchDoc(docId) {
        const target = state.docs.find((d) => d.id === docId);
        if (!target) return;
        state.activeDocId = target.id;
        state.findHits = []; state.findIdx = -1;
        const editor = byId('s3WordEditor');
        if (editor) editor.innerHTML = sanitizeWordHtml(target.html || '<p><br></p>');
        state.history = createHistoryStack(100);
        pushHistorySnapshot();
        applyPaperLayout(target);
        renderTabs();
        refreshStatsAndOutline();
      }

      async function initWordOnce() {
        if (state.initialized) return;
        state.initialized = true;
        const existing = await loadAllDocsFromDb();
        if (existing && existing.length) {
          existing.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          state.docs = existing;
        } else {
          const fresh = createWordDocFromTemplate('blank', 'Untitled Document');
          state.docs = [fresh];
          await saveDocToDb(fresh);
        }
        switchDoc(state.docs[0].id);
      }

      function execFormat(cmd, value) {
        const editor = byId('s3WordEditor');
        if (!editor) return;
        editor.focus();
        try { document.execCommand(cmd, false, value || null); } catch (_) {}
        pushHistorySnapshot();
        refreshStatsAndOutline();
        scheduleAutoSave();
      }

      function insertHtmlAtCursor(htmlFrag) {
        const editor = byId('s3WordEditor');
        if (!editor) return;
        editor.focus();
        try {
          const sel = window.getSelection();
          if (sel && sel.rangeCount) {
            const anc = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
            const fig = anc && anc.closest ? anc.closest('figure.w-img-wrap') : null;
            if (fig && fig.parentNode) {
              fig.insertAdjacentHTML('afterend', htmlFrag);
              pushHistorySnapshot(); refreshStatsAndOutline(); scheduleAutoSave();
              return;
            }
            if (editor.lastElementChild && editor.lastElementChild.tagName === 'FIGURE' && sel.isCollapsed) {
              editor.lastElementChild.insertAdjacentHTML('afterend', htmlFrag);
              pushHistorySnapshot(); refreshStatsAndOutline(); scheduleAutoSave();
              return;
            }
          }
          document.execCommand('insertHTML', false, htmlFrag);
          editor.querySelectorAll('figure.w-img-wrap > .w-checklist-item, figure.w-img-wrap > .w-callout, figure.w-img-wrap > .w-page-break').forEach((child) => {
            const f = child.closest('figure.w-img-wrap');
            const host = (f && f.parentElement && f.parentElement.tagName === 'P') ? f.parentElement : f;
            if (host && host.parentNode) host.insertAdjacentElement('afterend', child);
          });
        } catch (_) {}
        pushHistorySnapshot();
        refreshStatsAndOutline();
        scheduleAutoSave();
      }

      function clearFindHighlights() {
        const editor = byId('s3WordEditor');
        if (!editor) return;
        editor.querySelectorAll('mark.s3-find-hit').forEach((m) => {
          const p = m.parentNode;
          if (!p) return;
          p.replaceChild(document.createTextNode(m.textContent), m);
          p.normalize();
        });
        state.findHits = [];
        state.findIdx = -1;
      }

      function runFindHighlight() {
        clearFindHighlights();
        const editor = byId('s3WordEditor'), q = byId('s3FindInput')?.value || '', countEl = byId('s3FindCount');
        if (!editor || !q) { if (countEl) countEl.textContent = '0/0'; return; }
        const rx = buildFindRegex(q, {
          matchCase: byId('s3FindCase')?.checked,
          wholeWord: byId('s3FindWord')?.checked,
          useRegex: byId('s3FindRegex')?.checked,
        });
        if (!rx) { if (countEl) countEl.textContent = 'Bad regex'; return; }
        const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement && node.parentElement.closest('script,style,[contenteditable="false"]')) continue;
          textNodes.push(node);
        }
        const hits = [];
        textNodes.forEach((tn) => {
          const val = tn.nodeValue;
          rx.lastIndex = 0;
          if (!rx.test(val)) return;
          rx.lastIndex = 0;
          const frag = document.createDocumentFragment();
          let last = 0, m;
          while ((m = rx.exec(val)) !== null) {
            if (m[0].length === 0) { rx.lastIndex++; continue; }
            if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
            const mark = document.createElement('mark');
            mark.className = 's3-find-hit';
            mark.textContent = m[0];
            frag.appendChild(mark);
            hits.push(mark);
            last = m.index + m[0].length;
          }
          if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
          tn.parentNode.replaceChild(frag, tn);
        });
        state.findHits = hits;
        state.findIdx = hits.length ? 0 : -1;
        updateActiveFindHit();
      }

      function updateActiveFindHit() {
        const countEl = byId('s3FindCount');
        state.findHits.forEach((h, i) => h.classList.toggle('is-active', i === state.findIdx));
        if (state.findIdx >= 0 && state.findHits[state.findIdx]) {
          state.findHits[state.findIdx].scrollIntoView({ block: 'center', behavior: 'smooth' });
          if (countEl) countEl.textContent = (state.findIdx + 1) + '/' + state.findHits.length;
        } else if (countEl) { countEl.textContent = '0/0'; }
      }

      async function sendWordDocToPdfStudio() {
        const doc = getActiveDoc(), editor = byId('s3WordEditor');
        if (!doc || !editor || !window.PDFLib) { window.__sdsDialog.alert('PDF engine not ready yet.'); return; }
        const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const mmToPt = (mm) => mm * 2.83464567;
        const dims = { a4: [210, 297], letter: [215.9, 279.4], legal: [215.9, 355.6] }[doc.paperSize || 'a4'] || [210, 297];
        const pw = mmToPt(doc.orientation === 'landscape' ? dims[1] : dims[0]);
        const ph = mmToPt(doc.orientation === 'landscape' ? dims[0] : dims[1]);
        const margin = mmToPt(Math.max(10, Math.min(40, parseInt(doc.marginsMm, 10) || 20)));
        const maxW = pw - margin * 2;
        let page = pdfDoc.addPage([pw, ph]), y = ph - margin;
        const addPage = () => { page = pdfDoc.addPage([pw, ph]); y = ph - margin; };
        const wrapDraw = (text, size, isBold, indent, gapAfter) => {
          const f = isBold ? fontBold : font;
          const clean = String(text || '').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ').trim();
          if (!clean) { y -= size * 0.8; return; }
          const words = clean.split(/\s+/), lh = size * 1.42, avail = Math.max(80, maxW - indent);
          let line = '';
          for (const w of words) {
            const test = line ? (line + ' ' + w) : w;
            if (f.widthOfTextAtSize(test, size) > avail && line) {
              if (y < margin + lh) addPage();
              page.drawText(line, { x: margin + indent, y, size, font: f, color: rgb(0.12, 0.16, 0.23) });
              y -= lh; line = w;
            } else { line = test; }
          }
          if (line) {
            if (y < margin + lh) addPage();
            page.drawText(line, { x: margin + indent, y, size, font: f, color: rgb(0.12, 0.16, 0.23) });
            y -= lh;
          }
          y -= gapAfter;
        };
        const blocks = editor.children.length ? Array.from(editor.children) : [{ tagName: 'P', innerText: editor.innerText }];
        for (const el of blocks) {
          const tag = (el.tagName || 'P').toUpperCase();
          if (el.classList && el.classList.contains('w-page-break')) { addPage(); continue; }
          if (tag === 'HR') {
            if (y < margin + 20) addPage();
            page.drawLine({ start: { x: margin, y: y + 4 }, end: { x: pw - margin, y: y + 4 }, thickness: 0.7, color: rgb(0.7, 0.75, 0.82) });
            y -= 12; continue;
          }
          if (tag === 'H1' || (el.classList && el.classList.contains('w-title'))) wrapDraw(el.textContent, 19, true, 0, 8);
          else if (tag === 'H2') wrapDraw(el.textContent, 14.5, true, 0, 6);
          else if (tag === 'H3') wrapDraw(el.textContent, 12, true, 0, 4);
          else if (tag === 'UL' || tag === 'OL') {
            Array.from(el.querySelectorAll('li')).forEach((li, i) => wrapDraw((tag === 'OL' ? (i + 1) + '. ' : '* ') + li.textContent, 11, false, 14, 3));
            y -= 4;
          } else if (tag === 'TABLE') {
            const rows = Array.from(el.querySelectorAll('tr'));
            const maxCols = Math.max(1, ...rows.map((r) =>
              Array.from(r.querySelectorAll('th,td')).reduce((s, c) => s + Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1), 0)
            ));
            const colW = maxW / maxCols;
            const wrapCell = (txt, f, availW) => {
              const clean = String(txt || '').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ').trim();
              if (!clean) return [];
              const words = clean.split(/\s+/), lines = [];
              let cur = '';
              for (const w of words) {
                const test = cur ? (cur + ' ' + w) : w;
                if (f.widthOfTextAtSize(test, 9.5) > availW && cur) { lines.push(cur); cur = w; }
                else cur = test;
              }
              if (cur) lines.push(cur);
              return lines.slice(0, 6).map((ln) => {
                let s = ln;
                while (s.length > 0 && f.widthOfTextAtSize(s, 9.5) > availW) s = s.slice(0, -1);
                return s;
              }).filter(Boolean);
            };
            for (let ri = 0; ri < rows.length; ri++) {
              const cells = Array.from(rows[ri].querySelectorAll('th,td'));
              const isHdr = ri === 0 && (rows[ri].parentElement?.tagName === 'THEAD' || el.classList.contains('w-tbl-header'));
              const f = isHdr ? fontBold : font;
              const wrapped = cells.map((c) => {
                const span = Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1);
                return { span, lines: wrapCell(c.textContent, f, Math.max(12, colW * span - 8)) };
              });
              const maxLines = Math.max(1, ...wrapped.map((w) => w.lines.length));
              const rowH = Math.max(20, maxLines * 12 + 8);
              if (y < margin + rowH + 6) addPage();
              let cx = margin;
              for (let ci = 0; ci < wrapped.length; ci++) {
                const w = Math.min(pw - margin - cx, colW * wrapped[ci].span);
                if (w <= 4) break;
                if (isHdr) page.drawRectangle({ x: cx, y: y - rowH + 5, width: w, height: rowH, color: rgb(0.93, 0.95, 0.99) });
                page.drawRectangle({ x: cx, y: y - rowH + 5, width: w, height: rowH, borderWidth: 0.6, borderColor: rgb(0.75, 0.8, 0.86) });
                wrapped[ci].lines.forEach((ln, li) => {
                  page.drawText(ln, { x: cx + 4, y: y - 9 - li * 12, size: 9.5, font: f, color: rgb(0.12, 0.16, 0.23) });
                });
                cx += w;
              }
              y -= rowH;
            }
            y -= 8;
          } else if (tag === 'BLOCKQUOTE') wrapDraw(el.textContent, 10.5, false, 16, 6);
          else wrapDraw(el.textContent, 11, false, 0, 5);
        }
        const pages = pdfDoc.getPages(), total = pages.length;
        pages.forEach((pg, idx) => {
          if (doc.headerText) pg.drawText(String(doc.headerText).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ').slice(0, 90), { x: margin, y: ph - margin * 0.55, size: 8.5, font, color: rgb(0.45, 0.5, 0.58) });
          if (doc.footerText) {
            const ft = String(doc.footerText).replace(/\{page\}/g, String(idx + 1)).replace(/\{pages\}/g, String(total)).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ');
            pg.drawText(ft.slice(0, 90), { x: margin, y: margin * 0.45, size: 8.5, font, color: rgb(0.45, 0.5, 0.58) });
          }
        });
        const bytes = await pdfDoc.save();
        const safeName = (doc.title || 'document').replace(/[^a-zA-Z0-9_-]+/g, '_') + '.pdf';
        const file = new File([bytes], safeName, { type: 'application/pdf' });
        setWorkspaceMode('pdf');
        const bridge = window.__studioBridge;
        if (bridge && typeof bridge.addUploadedPdfFiles === 'function') {
          await bridge.addUploadedPdfFiles([file], true);
          if (typeof bridge.showToast === 'function') bridge.showToast('Opened "' + safeName + '" in PDF Studio!');
        } else {
          window.__sdsDialog.alert('PDF Studio bridge is not ready yet. Please try again.');
        }
      }

      const bindClick = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
      bindClick('s3ModePdfBtn', () => setWorkspaceMode('pdf'));
      bindClick('s3ModeWordBtn', () => setWorkspaceMode('word'));
      bindClick('s3MoreNewWordBtn', () => { byId('s2MoreMenuPopover')?.classList.add('hidden'); setWorkspaceMode('word'); });
      bindClick('s3EmptyNewWordBtn', () => setWorkspaceMode('word'));
      bindClick('s3WordNewDocBtn', async () => {
        const d = createWordDocFromTemplate('blank', 'Untitled ' + (state.docs.length + 1));
        state.docs.unshift(d); await saveDocToDb(d); switchDoc(d.id);
      });
      if (byId('s3WordTemplateSelect')) {
        byId('s3WordTemplateSelect').addEventListener('change', async (e) => {
          const val = e.target.value; e.target.value = ''; if (!val) return;
          const d = createWordDocFromTemplate(val); state.docs.unshift(d); await saveDocToDb(d); switchDoc(d.id);
        });
      }
      bindClick('s3WordRenameDocBtn', async () => {
        const doc = getActiveDoc(); if (!doc) return;
        const next = await window.__sdsDialog.prompt('Rename document:', doc.title);
        if (next && next.trim()) { doc.title = next.trim(); await saveDocToDb(doc); renderTabs(); }
      });
      bindClick('s3WordDupDocBtn', async () => {
        const doc = getActiveDoc(); if (!doc) return;
        const copy = Object.assign({}, doc, { id: 'wdoc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), title: doc.title + ' (Copy)', updatedAt: Date.now(), snapshots: Array.isArray(doc.snapshots) ? JSON.parse(JSON.stringify(doc.snapshots)) : [] });
        state.docs.unshift(copy); await saveDocToDb(copy); switchDoc(copy.id);
      });
      bindClick('s3WordDelDocBtn', async () => {
        const doc = getActiveDoc(); if (!doc || !(await window.__sdsDialog.confirm('Delete "' + doc.title + '"?', 'Delete'))) return;
        await deleteDocFromDb(doc.id);
        state.docs = state.docs.filter((d) => d.id !== doc.id);
        if (!state.docs.length) { const fresh = createWordDocFromTemplate('blank', 'Untitled Document'); state.docs = [fresh]; await saveDocToDb(fresh); }
        switchDoc(state.docs[0].id);
      });

      document.querySelectorAll('#s3WordRibbon [data-wcmd]').forEach((btn) => {
        btn.addEventListener('mousedown', (e) => e.preventDefault());
        btn.addEventListener('click', () => execFormat(btn.getAttribute('data-wcmd')));
      });
      if (byId('s3StyleSelect')) byId('s3StyleSelect').addEventListener('change', (e) => {
        const v = e.target.value;
        if (v === 'title' || v === 'subtitle') insertHtmlAtCursor('<div class="w-' + v + '">Text</div>');
        else execFormat('formatBlock', v);
      });
      if (byId('s3FontSelect')) byId('s3FontSelect').addEventListener('change', (e) => execFormat('fontName', e.target.value));
      if (byId('s3SizeSelect')) byId('s3SizeSelect').addEventListener('change', (e) => {
        const editor = byId('s3WordEditor');
        const sel = window.getSelection();
        if (editor && sel && sel.rangeCount && !sel.isCollapsed) {
          const range = sel.getRangeAt(0);
          if (!editor.contains(range.commonAncestorContainer)) return;
          const span = document.createElement('span'); span.style.fontSize = e.target.value;
          const frag = range.extractContents();
          span.appendChild(frag);
          range.insertNode(span);
          pushHistorySnapshot(); scheduleAutoSave();
        }
      });
      if (byId('s3TextColorInput')) byId('s3TextColorInput').addEventListener('input', (e) => execFormat('foreColor', e.target.value));
      if (byId('s3HighlightColorInput')) byId('s3HighlightColorInput').addEventListener('input', (e) => execFormat('hiliteColor', e.target.value));
      bindClick('s3InlineCodeBtn', () => { const sel = window.getSelection(); insertHtmlAtCursor('<code>' + escapeHtml((sel ? sel.toString() : '') || 'code') + '</code>'); });
      bindClick('s3ClearFmtBtn', () => execFormat('removeFormat'));
      bindClick('s3ChecklistBtn', () => insertHtmlAtCursor('<div class="w-checklist-item"><input type="checkbox" /><span class="w-check-text">Task item</span></div>'));
      bindClick('s3CalloutBtn', () => insertHtmlAtCursor('<div class="w-callout" data-callout="info"><strong>Note:</strong> Write key context here.</div>'));
      bindClick('s3HrBtn', () => insertHtmlAtCursor('<hr />'));
      bindClick('s3PageBreakBtn', () => insertHtmlAtCursor('<div class="w-page-break" contenteditable="false">Page Break</div><p><br></p>'));
      if (byId('s3LineSpacingSelect')) byId('s3LineSpacingSelect').addEventListener('change', (e) => byId('s3WordWorkspace').style.setProperty('--w-line-height', e.target.value));
      bindClick('s3OutlineToggleBtn', () => byId('s3WordOutlineSidebar')?.classList.toggle('hidden'));
      bindClick('s3PagelessToggleBtn', () => byId('s3WordWorkspace')?.classList.toggle('s3-pageless'));
      bindClick('s3FocusToggleBtn', () => byId('s3WordWorkspace')?.classList.toggle('s3-focus-mode'));
      if (byId('s3ZoomSelect')) byId('s3ZoomSelect').addEventListener('change', (e) => { const p = byId('s3WordPaper'); if (p) p.style.transform = 'scale(' + e.target.value + ')'; });
      bindClick('s3UndoBtn', () => { const prev = state.history.undo(); if (prev !== null && byId('s3WordEditor')) { byId('s3WordEditor').innerHTML = stripFindMarksFromHtml(prev); clearFindHighlights(); refreshStatsAndOutline(); scheduleAutoSave(); } });
      bindClick('s3RedoBtn', () => { const next = state.history.redo(); if (next !== null && byId('s3WordEditor')) { byId('s3WordEditor').innerHTML = stripFindMarksFromHtml(next); clearFindHighlights(); refreshStatsAndOutline(); scheduleAutoSave(); } });

      const fpBtn = byId('s3FmtPainterBtn');
      if (fpBtn) {
        fpBtn.addEventListener('click', () => {
          if (state.formatPainter && !state.formatPainter.sticky) { state.formatPainter = null; fpBtn.classList.remove('is-active'); return; }
          const sel = window.getSelection();
          if (!sel || !sel.rangeCount || sel.isCollapsed) { state.formatPainter = null; fpBtn.classList.remove('is-active'); return; }
          const el = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
          if (!el) return;
          const cs = window.getComputedStyle(el);
          state.formatPainter = {
            sticky: false,
            bold: parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === 'bold',
            italic: cs.fontStyle === 'italic',
            color: cs.color,
          };
          fpBtn.classList.add('is-active');
        });
        fpBtn.addEventListener('dblclick', () => {
          if (state.formatPainter) { state.formatPainter.sticky = true; fpBtn.classList.add('is-active'); }
        });
      }

      const editor = byId('s3WordEditor');
      if (editor) {
        editor.addEventListener('input', () => {
          refreshStatsAndOutline();
          scheduleAutoSave();
          clearTimeout(state.histTimer);
          state.histTimer = setTimeout(pushHistorySnapshot, 500);
        });
        editor.addEventListener('click', (e) => {
          if (e.target && e.target.matches('input[type="checkbox"]')) {
            if (e.target.checked) e.target.setAttribute('checked', 'checked');
            else e.target.removeAttribute('checked');
            e.target.closest('.w-checklist-item')?.classList.toggle('is-checked', e.target.checked);
            pushHistorySnapshot();
            scheduleAutoSave(); return;
          }
          if (e.target && e.target.tagName === 'IMG') {
            if (state.selectedImg) state.selectedImg.classList.remove('s3-img-selected');
            state.selectedImg = e.target; state.selectedImg.classList.add('s3-img-selected');
            byId('s3WordImgToolbar')?.classList.remove('hidden'); return;
          }
          if (state.selectedImg) { state.selectedImg.classList.remove('s3-img-selected'); state.selectedImg = null; byId('s3WordImgToolbar')?.classList.add('hidden'); }
        });
        editor.addEventListener('mouseup', () => {
          if (!state.formatPainter) return;
          const sel = window.getSelection();
          if (!sel || sel.isCollapsed) return;
          const fp = state.formatPainter;
          if (document.queryCommandState('bold') !== Boolean(fp.bold)) execFormat('bold');
          if (document.queryCommandState('italic') !== Boolean(fp.italic)) execFormat('italic');
          if (fp.color) execFormat('foreColor', fp.color);
          if (!fp.sticky) { state.formatPainter = null; fpBtn?.classList.remove('is-active'); }
        });
        editor.addEventListener('paste', (e) => {
          e.preventDefault();
          const cd = e.clipboardData; if (!cd) return;
          const htmlData = cd.getData('text/html'), textData = cd.getData('text/plain');
          if (e.shiftKey || !htmlData) insertHtmlAtCursor(escapeHtml(textData).replace(/\n/g, '<br>'));
          else insertHtmlAtCursor(sanitizeWordHtml(htmlData));
        });
        editor.addEventListener('keydown', (e) => {
          if (e.key === 'Tab') { e.preventDefault(); execFormat(e.shiftKey ? 'outdent' : 'indent'); return; }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); e.stopPropagation(); byId('s3WordFindBar')?.classList.remove('hidden'); byId('s3FindInput')?.focus(); return; }
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); insertHtmlAtCursor('<div class="w-page-break" contenteditable="false">Page Break</div><p><br></p>'); return; }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); byId('s3UndoBtn')?.click(); return; }
          if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); byId('s3RedoBtn')?.click(); return; }
          if (e.key === ' ') {
            const sel = window.getSelection();
            if (sel && sel.rangeCount && sel.isCollapsed) {
              const node = sel.anchorNode;
              if (node && node.nodeType === 3 && !node.parentElement.closest('pre,code')) {
                const before = node.nodeValue.slice(0, sel.anchorOffset);
                const sc = parseMarkdownShortcut(before + ' ');
                if (sc) {
                  e.preventDefault();
                  node.nodeValue = node.nodeValue.slice(sel.anchorOffset);
                  if (sc.type === 'block') execFormat('formatBlock', sc.tag);
                  else if (sc.type === 'list') execFormat(sc.tag === 'ul' ? 'insertUnorderedList' : 'insertOrderedList');
                  else if (sc.type === 'checklist') insertHtmlAtCursor('<div class="w-checklist-item"><input type="checkbox" /><span class="w-check-text"></span></div>');
                  else if (sc.type === 'hr') insertHtmlAtCursor('<hr /><p><br></p>');
                  return;
                }
                const doc = getActiveDoc();
                if (doc && doc.smartType !== false) {
                  const replaced = applySmartTypography(before);
                  if (replaced !== before) {
                    const diff = replaced.length - before.length, off = sel.anchorOffset;
                    node.nodeValue = replaced + node.nodeValue.slice(off);
                    const r = document.createRange(); r.setStart(node, Math.max(0, off + diff)); r.collapse(true);
                    sel.removeAllRanges(); sel.addRange(r);
                  }
                }
              }
            }
          }
        });
      }

      bindClick('s3ImgBtn', () => byId('s3ImgFileInput')?.click());
      if (byId('s3ImgFileInput')) byId('s3ImgFileInput').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(f.type)) {
          window.__sdsDialog.alert('Only PNG, JPEG, GIF, and WebP images are allowed.');
          return;
        }
        if (f.size > 10 * 1024 * 1024) {
          window.__sdsDialog.alert('Image must be smaller than 10 MB.');
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => window.__sdsDialog.alert('Could not read the selected image file.');
        reader.onload = () => {
          if (!reader.result) return;
          insertHtmlAtCursor('<figure class="w-img-wrap"><img src="' + escapeHtml(String(reader.result)) + '" style="width:75%" alt="Inserted image" /></figure><p><br></p>');
        };
        reader.readAsDataURL(f);
      });
      document.querySelectorAll('#s3WordImgToolbar [data-img-w]').forEach((b) => b.addEventListener('click', () => { if (state.selectedImg) { state.selectedImg.style.width = b.getAttribute('data-img-w'); scheduleAutoSave(); } }));
      bindClick('s3ImgCaptionBtn', async () => {
        if (!state.selectedImg) return;
        const cap = await window.__sdsDialog.prompt('Image caption:', ''); if (cap === null) return;
        const fig = state.selectedImg.closest('figure');
        if (fig) { let fc = fig.querySelector('figcaption'); if (!fc) { fc = document.createElement('figcaption'); fig.appendChild(fc); } fc.textContent = cap; scheduleAutoSave(); }
      });
      bindClick('s3ImgDeleteBtn', () => {
        if (!state.selectedImg) return;
        (state.selectedImg.closest('figure') || state.selectedImg).remove();
        state.selectedImg = null; byId('s3WordImgToolbar')?.classList.add('hidden');
        pushHistorySnapshot(); scheduleAutoSave();
      });

      bindClick('s3FindBtn', () => {
        const bar = byId('s3WordFindBar');
        if (!bar) return;
        bar.classList.toggle('hidden');
        if (!bar.classList.contains('hidden')) byId('s3FindInput')?.focus();
      });
      bindClick('s3FindCloseBtn', () => { clearFindHighlights(); byId('s3WordFindBar')?.classList.add('hidden'); });
      ['s3FindInput', 's3FindCase', 's3FindWord', 's3FindRegex'].forEach((id) => { const el = byId(id); if (el) el.addEventListener(id === 's3FindInput' ? 'input' : 'change', runFindHighlight); });
      bindClick('s3FindNextBtn', () => { if (!state.findHits.length) return; state.findIdx = (state.findIdx + 1) % state.findHits.length; updateActiveFindHit(); });
      bindClick('s3FindPrevBtn', () => { if (!state.findHits.length) return; state.findIdx = (state.findIdx - 1 + state.findHits.length) % state.findHits.length; updateActiveFindHit(); });
      bindClick('s3ReplaceOneBtn', () => {
        if (state.findIdx < 0 || !state.findHits[state.findIdx]) return;
        const prevIdx = state.findIdx;
        state.findHits[state.findIdx].replaceWith(document.createTextNode(byId('s3ReplaceInput')?.value || ''));
        clearFindHighlights();
        pushHistorySnapshot();
        refreshStatsAndOutline();
        scheduleAutoSave();
        runFindHighlight();
        if (state.findHits.length) { state.findIdx = Math.min(prevIdx, state.findHits.length - 1); updateActiveFindHit(); }
      });
      bindClick('s3ReplaceAllBtn', () => {
        if (!state.findHits.length) return;
        const rep = byId('s3ReplaceInput')?.value || '';
        state.findHits.forEach((h) => h.replaceWith(document.createTextNode(rep)));
        clearFindHighlights(); pushHistorySnapshot(); refreshStatsAndOutline(); scheduleAutoSave();
      });

      bindClick('s3LinkBtn', () => {
        const sel = window.getSelection();
        state.savedRange = (sel && sel.rangeCount) ? sel.getRangeAt(0).cloneRange() : null;
        byId('s3LinkTextInput').value = sel ? sel.toString() : '';
        byId('s3LinkUrlInput').value = ''; byId('s3LinkError').classList.add('hidden');
        byId('s3LinkModal').classList.remove('hidden'); byId('s3LinkUrlInput').focus();
      });
      bindClick('s3LinkCancelBtn', () => byId('s3LinkModal').classList.add('hidden'));
      bindClick('s3LinkApplyBtn', () => {
        const safe = validateSafeUrl(byId('s3LinkUrlInput').value);
        if (!safe) { byId('s3LinkError').textContent = 'Enter a valid http(s), mailto, tel, or relative URL.'; byId('s3LinkError').classList.remove('hidden'); return; }
        const txt = (byId('s3LinkTextInput').value || '').trim() || safe;
        const sel = window.getSelection();
        if (state.savedRange && sel) { sel.removeAllRanges(); sel.addRange(state.savedRange); }
        insertHtmlAtCursor('<a href="' + escapeHtml(safe) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(txt) + '</a>');
        byId('s3LinkModal').classList.add('hidden');
      });

      const SYMBOLS = ['±','×','÷','≤','≥','≠','≈','∞','∑','∫','√','∂','Δ','α','β','γ','θ','λ','μ','π','σ','ω','Ω','→','←','↔','⇒','°','€','£','¥','₹','©','®','™','§','¶','•','…','—'];
      const symGrid = byId('s3SymbolsGrid');
      if (symGrid) SYMBOLS.forEach((ch) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'p-2 rounded-lg border border-slate-200 hover:bg-indigo-50 text-sm font-semibold'; b.textContent = ch;
        b.onclick = () => { insertHtmlAtCursor(escapeHtml(ch)); byId('s3SymbolsModal').classList.add('hidden'); };
        symGrid.appendChild(b);
      });
      bindClick('s3SymbolsBtn', () => byId('s3SymbolsModal').classList.remove('hidden'));
      bindClick('s3SymbolsCloseBtn', () => byId('s3SymbolsModal').classList.add('hidden'));

      bindClick('s3WordPageSetupBtn', () => {
        const doc = getActiveDoc(); if (!doc) return;
        byId('s3SetPaperSize').value = doc.paperSize || 'a4';
        byId('s3SetOrientation').value = doc.orientation || 'portrait';
        byId('s3SetMargins').value = String(doc.marginsMm || 20);
        byId('s3SetTheme').value = doc.theme || 'white';
        byId('s3SetHeader').value = doc.headerText || '';
        byId('s3SetFooter').value = doc.footerText || '';
        byId('s3SetWordGoal').value = doc.wordGoal || 0;
        byId('s3SetSmartType').checked = doc.smartType !== false;
        byId('s3PageSetupModal').classList.remove('hidden');
      });
      bindClick('s3PageSetupCloseBtn', () => byId('s3PageSetupModal').classList.add('hidden'));
      bindClick('s3PageSetupApplyBtn', async () => {
        const doc = getActiveDoc(); if (!doc) return;
        doc.paperSize = byId('s3SetPaperSize').value;
        doc.orientation = byId('s3SetOrientation').value;
        doc.marginsMm = parseInt(byId('s3SetMargins').value, 10) || 20;
        doc.theme = byId('s3SetTheme').value;
        doc.headerText = byId('s3SetHeader').value;
        doc.footerText = byId('s3SetFooter').value;
        doc.wordGoal = Math.max(0, parseInt(byId('s3SetWordGoal').value, 10) || 0);
        doc.smartType = byId('s3SetSmartType').checked;
        applyPaperLayout(doc); refreshStatsAndOutline(); await saveDocToDb(doc);
        byId('s3PageSetupModal').classList.add('hidden');
      });

      function renderSnapshots() {
        const doc = getActiveDoc(), list = byId('s3SnapshotsList');
        if (!doc || !list) return;
        list.innerHTML = '';
        const snaps = Array.isArray(doc.snapshots) ? doc.snapshots : [];
        if (!snaps.length) { list.innerHTML = '<p class="text-slate-400 text-center py-4">No snapshots saved yet.</p>'; return; }
        snaps.forEach((s, idx) => {
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200';
          row.innerHTML = '<div class="min-w-0"><p class="font-semibold truncate">' + escapeHtml(s.label) + '</p><p class="text-[10px] text-slate-500">' + new Date(s.ts).toLocaleString() + '</p></div>';
          const btns = document.createElement('div'); btns.className = 'flex gap-1 shrink-0';
          const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'px-2 py-1 rounded bg-indigo-50 text-indigo-700 font-semibold'; rb.textContent = 'Restore';
          rb.onclick = () => { byId('s3WordEditor').innerHTML = sanitizeWordHtml(s.html); pushHistorySnapshot(); refreshStatsAndOutline(); scheduleAutoSave(); byId('s3SnapshotsModal').classList.add('hidden'); };
          const db = document.createElement('button'); db.type = 'button'; db.className = 'px-2 py-1 rounded bg-rose-50 text-rose-700 font-semibold'; db.textContent = 'Del';
          db.onclick = async () => { doc.snapshots.splice(idx, 1); await saveDocToDb(doc); renderSnapshots(); };
          btns.appendChild(rb); btns.appendChild(db); row.appendChild(btns); list.appendChild(row);
        });
      }
      bindClick('s3WordSnapshotsBtn', () => { renderSnapshots(); byId('s3SnapshotsModal').classList.remove('hidden'); });
      bindClick('s3SnapshotsCloseBtn', () => byId('s3SnapshotsModal').classList.add('hidden'));
      bindClick('s3SnapshotSaveBtn', async () => {
        const doc = getActiveDoc(), ed = byId('s3WordEditor'); if (!doc || !ed) return;
        const label = (byId('s3SnapshotNameInput').value || '').trim() || ('Snapshot ' + ((doc.snapshots || []).length + 1));
        doc.snapshots = Array.isArray(doc.snapshots) ? doc.snapshots : [];
        doc.snapshots.unshift({ label, ts: Date.now(), html: ed.innerHTML });
        byId('s3SnapshotNameInput').value = ''; await saveDocToDb(doc); renderSnapshots();
      });

      bindClick('s3WordMdBtn', () => {
        const rawHtml = byId('s3WordEditor')?.innerHTML || '';
        const preTables = (window.__sdsV6S4 && typeof window.__sdsV6S4.htmlTablesToMarkdown === 'function')
          ? window.__sdsV6S4.htmlTablesToMarkdown(rawHtml) : rawHtml;
        byId('s3MdTextarea').value = wordHtmlToMarkdown(preTables);
        byId('s3MdModal').classList.remove('hidden');
      });
      bindClick('s3MdCloseBtn', () => byId('s3MdModal').classList.add('hidden'));
      bindClick('s3MdImportBtn', () => {
        const mdVal = byId('s3MdTextarea').value || '';
        const parsed = (window.__sdsV6S4 && typeof window.__sdsV6S4.markdownWithTablesToHtml === 'function')
          ? window.__sdsV6S4.markdownWithTablesToHtml(mdVal, markdownToWordHtml)
          : markdownToWordHtml(mdVal);
        byId('s3WordEditor').innerHTML = sanitizeWordHtml(parsed);
        pushHistorySnapshot(); refreshStatsAndOutline(); scheduleAutoSave();
        byId('s3MdModal').classList.add('hidden');
      });
      bindClick('s3MdDownloadBtn', () => {
        const doc = getActiveDoc(), blob = new Blob([byId('s3MdTextarea').value], { type: 'text/markdown;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = ((doc && doc.title ? doc.title : 'document').replace(/[^a-zA-Z0-9_-]+/g, '_')) + '.md'; window.__sdsClickAnchor(a);
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      });

      bindClick('s3WordPrintBtn', () => window.print());
      bindClick('s3WordSendPdfBtn', sendWordDocToPdfStudio);

      window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
        { label: 'Word: Open / Switch to Word Editor', run: () => setWorkspaceMode('word') },
        { label: 'PDF: Switch back to PDF Studio', run: () => setWorkspaceMode('pdf') },
        { label: 'Word: New Blank Document', run: async () => { setWorkspaceMode('word'); await initWordOnce(); byId('s3WordNewDocBtn')?.click(); } },
        { label: 'Word: Find & Replace', run: () => { setWorkspaceMode('word'); byId('s3WordFindBar')?.classList.remove('hidden'); byId('s3FindInput')?.focus(); } },
        { label: 'Word: Toggle Focus Mode', run: () => { setWorkspaceMode('word'); byId('s3WordWorkspace')?.classList.toggle('s3-focus-mode'); } },
        { label: 'Word: Export / Import Markdown (.md)', run: () => { setWorkspaceMode('word'); byId('s3WordMdBtn')?.click(); } },
        { label: 'Word: Send Active Doc to PDF Studio', run: () => { setWorkspaceMode('word'); sendWordDocToPdfStudio(); } },
      ]);

      async function flushSave() {
        const doc = getActiveDoc(), ed = byId('s3WordEditor');
        if (!doc || !ed) return;
        clearTimeout(state.saveTimer);
        doc.html = ed.innerHTML; doc.updatedAt = Date.now();
        await saveDocToDb(doc);
        const st = byId('s3WordSaveStatus');
        if (st) st.textContent = 'Saved';
      }
      async function createAndOpenDoc(title, initialHtml) {
        await initWordOnce();
        const d = createWordDocFromTemplate('blank', title || 'Imported Document');
        d.html = sanitizeWordHtml(initialHtml || '<p><br></p>');
        state.docs.unshift(d);
        await saveDocToDb(d);
        switchDoc(d.id);
        return d;
      }
      window.__sdsV6S3 = {
        version: 'v6.0-S3-B3', setWorkspaceMode, initWordOnce, createAndOpenDoc, flushSave, validateSafeUrl, sanitizeWordHtml, decodeHtmlEntitiesBasic, sanitizeCssDecl,
        applySmartTypography, parseMarkdownShortcut, markdownToWordHtml, wordHtmlToMarkdown,
        computeWordStats, escapeRegExp, buildFindRegex, createHistoryStack,
        createWordDocFromTemplate, sendWordDocToPdfStudio,
      };
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        try { window.lucide.createIcons(); } catch (_) {}
      }
    })();
;

/* --- [block 13] id="s4WordTablesDocxModule" --- */
;
(function () {
      'use strict';
      const byId = (id) => document.getElementById(id);

      // ===== Pure Testable S4 Engines (B4 Hardened) =====
      function xmlEscape(s) {
        return String(s || '')
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      }

      function xmlUnescape(s) {
        return String(s || '')
          .replace(/&apos;/g, "'").replace(/&quot;/g, '"')
          .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
      }

      function cssColorToHex6(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        let m;
        if ((m = s.match(/^#([0-9a-f]{6})$/i))) return m[1].toUpperCase();
        if ((m = s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i))) {
          return (m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toUpperCase();
        }
        if ((m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i))) {
          const hex = (n) => Math.max(0, Math.min(255, parseInt(n, 10) || 0)).toString(16).padStart(2, '0');
          return (hex(m[1]) + hex(m[2]) + hex(m[3])).toUpperCase();
        }
        return '';
      }

      function parseCsvTsvToMatrix(raw) {
        const text = String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
        if (!text) return [];
        const firstLine = text.split('\n')[0];
        const delim = firstLine.includes('\t') ? '\t' : ',';
        const rows = [];
        let row = [], cell = '', inQuotes = false;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (inQuotes) {
            if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
            else if (ch === '"') inQuotes = false;
            else cell += ch;
          } else {
            if (ch === '"') inQuotes = true;
            else if (ch === delim) { row.push(cell.trim()); cell = ''; }
            else if (ch === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
            else cell += ch;
          }
        }
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        const maxCols = Math.max(1, ...rows.map((r) => r.length));
        return rows.map((r) => {
          const padded = r.slice();
          while (padded.length < maxCols) padded.push('');
          return padded;
        });
      }

      function buildHtmlTableFromMatrix(matrix, opts) {
        const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const rows = Array.isArray(matrix) ? matrix : [];
        if (!rows.length) return '';
        const styleClass = (opts && opts.style) ? ('w-tbl-' + opts.style) : 'w-tbl-header';
        const hasHeader = !(opts && opts.header === false);
        let html = '<table class="w-table ' + styleClass + '">';
        if (hasHeader) html += '<thead><tr>' + rows[0].map((c) => '<th>' + (esc(c) || '<br>') + '</th>').join('') + '</tr></thead>';
        const bodyRows = hasHeader ? rows.slice(1) : rows;
        html += '<tbody>';
        bodyRows.forEach((r) => { html += '<tr>' + r.map((c) => '<td>' + (esc(c) || '<br>') + '</td>').join('') + '</tr>'; });
        html += '</tbody></table><p><br></p>';
        return html;
      }

      function sortTableMatrix(bodyRows, colIdx, desc) {
        const idx = Math.max(0, parseInt(colIdx, 10) || 0);
        return bodyRows.slice().sort((a, b) => {
          const va = String((Array.isArray(a) ? a[idx] : '') ?? '').trim();
          const vb = String((Array.isArray(b) ? b[idx] : '') ?? '').trim();
          const na = Number(va.replace(/[,$%]/g, ''));
          const nb = Number(vb.replace(/[,$%]/g, ''));
          let cmp = 0;
          if (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)) cmp = na - nb;
          else cmp = va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' });
          return desc ? -cmp : cmp;
        });
      }

      function markdownTablesToHtml(md) {
        const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
        const out = [];
        let i = 0;
        while (i < lines.length) {
          if (lines[i].trim().startsWith('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
            const parseRow = (ln) => ln.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
            const header = parseRow(lines[i]);
            i += 2;
            const matrix = [header];
            while (i < lines.length && lines[i].trim().startsWith('|')) { matrix.push(parseRow(lines[i])); i++; }
            out.push(buildHtmlTableFromMatrix(matrix, { style: 'header', header: true }));
          } else { out.push(lines[i]); i++; }
        }
        return out.join('\n');
      }

      function markdownWithTablesToHtml(md, mdParserFn) {
        const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
        const chunks = [];
        const tables = [];
        let i = 0;
        while (i < lines.length) {
          if (lines[i].trim().startsWith('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
            const parseRow = (ln) => ln.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
            const header = parseRow(lines[i]);
            i += 2;
            const matrix = [header];
            while (i < lines.length && lines[i].trim().startsWith('|')) { matrix.push(parseRow(lines[i])); i++; }
            const tok = '@@S4TBL' + tables.length + '@@';
            tables.push(buildHtmlTableFromMatrix(matrix, { style: 'header', header: true }));
            chunks.push(tok);
          } else { chunks.push(lines[i]); i++; }
        }
        let parsed = typeof mdParserFn === 'function' ? mdParserFn(chunks.join('\n')) : chunks.join('\n');
        tables.forEach((tblHtml, idx) => {
          const tok = '@@S4TBL' + idx + '@@';
          parsed = parsed.replace('<p>' + tok + '</p>', tblHtml).replace(tok, tblHtml);
        });
        return parsed;
      }

      function htmlTablesToMarkdown(htmlStr) {
        const unesc = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
        return String(htmlStr || '').replace(/<table[\s\S]*?<\/table>/gi, (tbl) => {
          const rows = [];
          const trMatches = tbl.match(/<tr[\s\S]*?<\/tr>/gi) || [];
          trMatches.forEach((tr) => {
            const cells = [];
            const cellMatches = tr.match(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi) || [];
            cellMatches.forEach((c) => {
              const txt = unesc(c.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
              cells.push(txt);
            });
            if (cells.length) rows.push(cells);
          });
          if (!rows.length) return '';
          const cols = Math.max(1, ...rows.map((r) => r.length));
          const pad = (r) => { const a = r.slice(); while (a.length < cols) a.push(''); return a; };
          const hdr = '| ' + pad(rows[0]).join(' | ') + ' |';
          const sep = '| ' + Array(cols).fill('---').join(' | ') + ' |';
          const body = rows.slice(1).map((r) => '| ' + pad(r).join(' | ') + ' |');
          return '\n' + [hdr, sep].concat(body).join('\n') + '\n\n';
        });
      }

      function buildDocxPackageXml(blocks, docMeta) {
        const meta = docMeta || {};
        const s3 = window.__sdsV6S3 || {};
        const validateUrl = s3.validateSafeUrl || ((u) => (/^https?:\/\//i.test(u) ? u : ''));
        const rels = [];
        const mediaFiles = [];
        const imgExts = new Set();
        let imgSeq = 1;
        let relId = 2;
        const addImageRel = (dataUrl) => {
          const m = String(dataUrl || '').match(/^data:image\/(png|jpe?g|gif|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
          if (!m) return null;
          let ext = m[1].toLowerCase();
          if (ext === 'jpeg') ext = 'jpg';
          const b64 = m[2].replace(/\s+/g, '');
          const fname = 'image' + (imgSeq++) + '.' + ext;
          const id = 'rId' + (relId++);
          mediaFiles.push({ path: 'word/media/' + fname, base64: b64 });
          imgExts.add(ext);
          rels.push({ id, type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', target: 'media/' + fname });
          return { id, num: imgSeq - 1 };
        };
        const addLinkRel = (rawUrl) => {
          const safe = validateUrl(rawUrl);
          if (!safe) return '';
          const id = 'rId' + (relId++);
          rels.push({ id, type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', target: safe, targetMode: 'External' });
          return id;
        };

        // OOXML CT_RPr valid XSD order: b, i, strike, color, u, vertAlign
        const renderRuns = (runs) => (runs || []).map((r) => {
          let rPr = '';
          if (r.bold) rPr += '<w:b/>';
          if (r.italic) rPr += '<w:i/>';
          if (r.strike) rPr += '<w:strike/>';
          if (r.color && /^[0-9a-f]{6}$/i.test(r.color)) rPr += '<w:color w:val="' + r.color.toUpperCase() + '"/>';
          if (r.underline) rPr += '<w:u w:val="single"/>';
          if (r.sup) rPr += '<w:vertAlign w:val="superscript"/>';
          else if (r.sub) rPr += '<w:vertAlign w:val="subscript"/>';
          const rXml = '<w:r>' + (rPr ? '<w:rPr>' + rPr + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xmlEscape(r.text || '') + '</w:t></w:r>';
          if (r.href) {
            const rid = addLinkRel(r.href);
            if (rid) return '<w:hyperlink r:id="' + rid + '">' + rXml + '</w:hyperlink>';
          }
          return rXml;
        }).join('');

        const safeBlocks = (Array.isArray(blocks) && blocks.length) ? blocks : [{ type: 'p', runs: [] }];
        const bodyXml = safeBlocks.map((b) => {
          if (b.type === 'pagebreak') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
          if (b.type === 'hr') return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CBD5E1"/></w:pBdr></w:pPr></w:p>';
          if (b.type === 'image' && b.dataUrl) {
            const imgRef = addImageRel(b.dataUrl);
            if (imgRef) {
              const cx = Math.max(914400, Math.min(5486400, Math.round((Number(b.wPx) || 420) * 9525)));
              const cy = Math.max(914400, Math.min(6858000, Math.round((Number(b.hPx) || 320) * 9525)));
              const altEsc = xmlEscape(b.alt || 'Image ' + imgRef.num);
              return '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
                '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
                '<wp:docPr id="' + imgRef.num + '" name="Picture ' + imgRef.num + '" descr="' + altEsc + '"/>' +
                '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
                '<pic:pic><pic:nvPicPr><pic:cNvPr id="' + imgRef.num + '" name="Picture ' + imgRef.num + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
                '<pic:blipFill><a:blip r:embed="' + imgRef.id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
                '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
                '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
            }
          }
          if (b.type === 'table') {
            const rowsXml = (b.rows || []).map((row, ri) => {
              const cellsXml = row.map((cell) => {
                const span = Math.max(1, parseInt(cell.colspan, 10) || 1);
                let tcPr = '<w:tcW w:w="2400" w:type="dxa"/>';
                if (span > 1) tcPr += '<w:gridSpan w:val="' + span + '"/>';
                if (cell.isHeader || (ri === 0 && b.hasHeader)) tcPr += '<w:shd w:val="clear" w:color="auto" w:fill="EEF2FF"/>';
                const cellRuns = Array.isArray(cell.runs) && cell.runs.length
                  ? cell.runs : [{ text: cell.text || '', bold: Boolean(cell.isHeader) }];
                return '<w:tc><w:tcPr>' + tcPr + '</w:tcPr><w:p>' + renderRuns(cellRuns) + '</w:p></w:tc>';
              }).join('');
              return '<w:tr>' + cellsXml + '</w:tr>';
            }).join('');
            const maxCols = Math.max(1, ...(b.rows || []).map((row) =>
              row.reduce((sum, cell) => sum + Math.max(1, parseInt(cell.colspan, 10) || 1), 0)
            ));
            const tblGridXml = '<w:tblGrid>' + '<w:gridCol w:w="2400"/>'.repeat(maxCols) + '</w:tblGrid>';
            return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>' +
              '<w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>' +
              '<w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>' +
              '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>' +
              '<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>' +
              '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>' +
              '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>' +
              '</w:tblBorders></w:tblPr>' + tblGridXml + rowsXml + '</w:tbl>';
          }
          // OOXML CT_PPr valid XSD order: pStyle, pBdr, ind, jc
          let pPr = '';
          const styleMap = { h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', title: 'Title', subtitle: 'Subtitle', quote: 'Quote' };
          if (styleMap[b.type]) pPr += '<w:pStyle w:val="' + styleMap[b.type] + '"/>';
          if (b.type === 'li') pPr += '<w:ind w:left="480"/>';
          if (b.align && ['left', 'center', 'right', 'both'].includes(b.align)) pPr += '<w:jc w:val="' + b.align + '"/>';
          const runs = b.type === 'li' ? [{ text: (b.prefix || '• ') }].concat(b.runs || []) : (b.runs || []);
          return '<w:p>' + (pPr ? '<w:pPr>' + pPr + '</w:pPr>' : '') + renderRuns(runs) + '</w:p>';
        }).join('\n');

        const headerRid = 'rId' + (relId++);
        const footerRid = 'rId' + (relId++);
        rels.push({ id: headerRid, type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header', target: 'header1.xml' });
        rels.push({ id: footerRid, type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer', target: 'footer1.xml' });

        const footerTokensToXml = (txt) => String(txt || '').split(/(\{page\}|\{pages\})/g).map((p) => {
          if (p === '{page}') return '<w:fldSimple w:instr=" PAGE "/>';
          if (p === '{pages}') return '<w:fldSimple w:instr=" NUMPAGES "/>';
          return p ? '<w:r><w:t xml:space="preserve">' + xmlEscape(p) + '</w:t></w:r>' : '';
        }).join('');

        const headerXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t xml:space="preserve">' +
          xmlEscape(meta.headerText || '') + '</w:t></w:r></w:p></w:hdr>';
        const footerXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p>' +
          footerTokensToXml(meta.footerText || '') + '</w:p></w:ftr>';

        const documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
          '<w:body>' + bodyXml +
          '<w:sectPr><w:headerReference w:type="default" r:id="' + headerRid + '"/><w:footerReference w:type="default" r:id="' + footerRid + '"/></w:sectPr>' +
          '</w:body></w:document>';

        const relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
          rels.map((r) => '<Relationship Id="' + r.id + '" Type="' + r.type + '" Target="' + xmlEscape(r.target) + '"' + (r.targetMode ? ' TargetMode="' + r.targetMode + '"' : '') + '/>').join('') +
          '</Relationships>';

        const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
          '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:sz w:val="44"/></w:rPr></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:rPr><w:color w:val="64748B"/><w:sz w:val="26"/></w:rPr></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:sz w:val="36"/></w:rPr></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style>' +
          '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:rPr><w:i/><w:color w:val="475569"/></w:rPr></w:style>' +
          '</w:styles>';

        const contentTypesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
          '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
          Array.from(imgExts).map((ex) => '<Default Extension="' + ex + '" ContentType="image/' + (ex === 'jpg' ? 'jpeg' : ex) + '"/>').join('') +
          '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
          '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
          '</Types>';

        const rootRelsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
          '</Relationships>';

        return { documentXml, relsXml, stylesXml, headerXml, footerXml, contentTypesXml, rootRelsXml, mediaFiles };
      }

      function normalizeMediaTarget(t) {
        return String(t || '').replace(/^\/+/, '').replace(/^\.\//, '').replace(/^word\//i, '');
      }

      function docxXmlToWordHtml(docXml, relsXml, mediaMap) {
        const s3 = window.__sdsV6S3 || {};
        const validateUrl = s3.validateSafeUrl || ((u) => (/^https?:\/\//i.test(u) ? u : ''));
        const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const relMap = {};
        (String(relsXml || '').match(/<Relationship\b[^>]*>/gi) || []).forEach((tag) => {
          const id = (tag.match(/\bId="([^"]+)"/i) || [])[1];
          const target = (tag.match(/\bTarget="([^"]+)"/i) || [])[1];
          if (id && target) relMap[id] = xmlUnescape(target);
        });
        const lookupMedia = (rid) => {
          if (!rid || !relMap[rid] || !mediaMap) return '';
          const norm = normalizeMediaTarget(relMap[rid]);
          return mediaMap[norm] || mediaMap[relMap[rid]] || '';
        };

        if (typeof DOMParser === 'function') {
          const xmlDoc = new DOMParser().parseFromString(String(docXml || ''), 'application/xml');
          if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
            throw new Error('Malformed word/document.xml in .docx archive.');
          }
          const bodyEl = xmlDoc.getElementsByTagName('w:body')[0];
          if (bodyEl) {
            const localName = (el) => (el.localName || el.tagName.split(':').pop() || '').toLowerCase();
            const getAttr = (el, name) => el.getAttribute('w:' + name) || el.getAttribute('r:' + name) || el.getAttribute(name) || '';
            const renderRun = (rEl) => {
              let out = '', rPr = null;
              Array.from(rEl.childNodes).forEach((ch) => {
                if (ch.nodeType !== 1) return;
                const ln = localName(ch);
                if (ln === 'rpr') { rPr = ch; return; }
                if (ln === 'br' || ln === 'cr') {
                  out += getAttr(ch, 'type').toLowerCase() === 'page'
                    ? '<div class="w-page-break" contenteditable="false">Page Break</div>' : '<br>';
                  return;
                }
                if (ln === 'drawing' || ln === 'pict') {
                  const blip = ch.getElementsByTagName('a:blip')[0] || ch.getElementsByTagName('blip')[0];
                  const src = lookupMedia(blip ? getAttr(blip, 'embed') : '');
                  if (src) out += '<figure class="w-img-wrap"><img src="' + esc(src) + '" style="width:75%" alt="Embedded image" /></figure>';
                  return;
                }
                if (ln === 't') out += esc(ch.textContent || '');
              });
              if (!out || out.startsWith('<div class="w-page-break') || out.startsWith('<figure')) return out;
              if (rPr) {
                const hasOn = (tag) => {
                  const el = rPr.getElementsByTagName('w:' + tag)[0];
                  if (!el) return false;
                  const v = getAttr(el, 'val').toLowerCase();
                  return v !== '0' && v !== 'false' && v !== 'none';
                };
                if (hasOn('b')) out = '<strong>' + out + '</strong>';
                if (hasOn('i')) out = '<em>' + out + '</em>';
                if (hasOn('u')) out = '<u>' + out + '</u>';
                if (hasOn('strike')) out = '<s>' + out + '</s>';
                const va = rPr.getElementsByTagName('w:vertAlign')[0];
                if (va) {
                  const v = getAttr(va, 'val').toLowerCase();
                  if (v === 'superscript') out = '<sup>' + out + '</sup>';
                  else if (v === 'subscript') out = '<sub>' + out + '</sub>';
                }
                const col = rPr.getElementsByTagName('w:color')[0];
                if (col) {
                  const hex = getAttr(col, 'val');
                  if (/^[0-9a-f]{6}$/i.test(hex)) out = '<span style="color:#' + hex + '">' + out + '</span>';
                }
              }
              return out;
            };
            const renderParaInner = (pEl) => {
              let inner = '';
              Array.from(pEl.childNodes).forEach((ch) => {
                if (ch.nodeType !== 1) return;
                const ln = localName(ch);
                if (ln === 'r') inner += renderRun(ch);
                else if (ln === 'hyperlink') {
                  const safe = validateUrl(relMap[getAttr(ch, 'id')] || '');
                  let linkInner = '';
                  Array.from(ch.childNodes).forEach((c2) => { if (c2.nodeType === 1 && localName(c2) === 'r') linkInner += renderRun(c2); });
                  inner += safe ? ('<a href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">' + linkInner + '</a>') : linkInner;
                }
              });
              return inner;
            };
            const renderPara = (pEl) => {
              const pPr = Array.from(pEl.childNodes).find((c) => c.nodeType === 1 && localName(c) === 'ppr');
              const pStyle = pPr ? pPr.getElementsByTagName('w:pStyle')[0] : null;
              const styleVal = (pStyle ? getAttr(pStyle, 'val') : '').toLowerCase();
              const jc = pPr ? pPr.getElementsByTagName('w:jc')[0] : null;
              const jcVal = (jc ? getAttr(jc, 'val') : '').toLowerCase();
              const alignStyle = ['center', 'right', 'both', 'justify'].includes(jcVal)
                ? (' style="text-align:' + (jcVal === 'both' ? 'justify' : jcVal) + '"') : '';
              const inner = renderParaInner(pEl);
              if (!inner) return '';
              if (styleVal.includes('heading1') || styleVal === 'h1') return '<h1' + alignStyle + '>' + inner + '</h1>';
              if (styleVal.includes('heading2') || styleVal === 'h2') return '<h2' + alignStyle + '>' + inner + '</h2>';
              if (styleVal.includes('heading3') || styleVal === 'h3') return '<h3' + alignStyle + '>' + inner + '</h3>';
              if (styleVal === 'title') return '<div class="w-title"' + alignStyle + '>' + inner + '</div>';
              if (styleVal === 'subtitle') return '<div class="w-subtitle"' + alignStyle + '>' + inner + '</div>';
              if (styleVal.includes('quote')) return '<blockquote' + alignStyle + '>' + inner + '</blockquote>';
              const numPr = pPr ? pPr.getElementsByTagName('w:numPr')[0] : null;
              if (numPr || styleVal.includes('listbullet') || styleVal.includes('listnumber') || styleVal.includes('listparagraph')) {
                const isOrd = styleVal.includes('number');
                return { __list: isOrd ? 'ol' : 'ul', html: '<li' + alignStyle + '>' + inner + '</li>' };
              }
              return '<p' + alignStyle + '>' + inner + '</p>';
            };
            const renderTbl = (tblEl) => {
              let out = '<table class="w-table w-tbl-header"><tbody>';
              let ri = 0;
              Array.from(tblEl.childNodes).forEach((tr) => {
                if (tr.nodeType !== 1 || localName(tr) !== 'tr') return;
                let rowHtml = '';
                Array.from(tr.childNodes).forEach((tc) => {
                  if (tc.nodeType !== 1 || localName(tc) !== 'tc') return;
                  const gs = tc.getElementsByTagName('w:gridSpan')[0];
                  const span = gs ? Math.max(1, parseInt(getAttr(gs, 'val'), 10) || 1) : 1;
                  const spanAttr = span > 1 ? (' colspan="' + span + '"') : '';
                  const cellParts = [];
                  Array.from(tc.childNodes).forEach((cc) => {
                    if (cc.nodeType !== 1) return;
                    const cln = localName(cc);
                    if (cln === 'p') { const pi = renderParaInner(cc); if (pi) cellParts.push(pi); }
                    else if (cln === 'tbl') cellParts.push(renderTbl(cc));
                  });
                  const tag = ri === 0 ? 'th' : 'td';
                  rowHtml += '<' + tag + spanAttr + '>' + (cellParts.join('<br>') || '<br>') + '</' + tag + '>';
                });
                if (rowHtml) { out += '<tr>' + rowHtml + '</tr>'; ri++; }
              });
              return out + '</tbody></table>';
            };
            const outBlocks = [];
            let openListTag = null;
            const closeList = () => { if (openListTag) { outBlocks.push('</' + openListTag + '>'); openListTag = null; } };
            Array.from(bodyEl.childNodes).forEach((ch) => {
              if (ch.nodeType !== 1) return;
              const ln = localName(ch);
              if (ln === 'p') {
                const h = renderPara(ch);
                if (!h) return;
                if (typeof h === 'object' && h.__list) {
                  if (openListTag !== h.__list) { closeList(); openListTag = h.__list; outBlocks.push('<' + openListTag + '>'); }
                  outBlocks.push(h.html);
                } else { closeList(); outBlocks.push(h); }
              } else if (ln === 'tbl') { closeList(); outBlocks.push(renderTbl(ch)); }
            });
            closeList();
            const joined = outBlocks.join('\n') || '<p><br></p>';
            return typeof s3.sanitizeWordHtml === 'function' ? s3.sanitizeWordHtml(joined) : joined;
          }
        }

        // Fallback parser for non-DOM Node V8 tests
        const extractRunsHtml = (xmlFrag) => {
          let out = '';
          const tokenRe = /<w:hyperlink\b[^>]*r:id="([^"]+)"[^>]*>([\s\S]*?)<\/w:hyperlink>|<w:r\b[^>]*>([\s\S]*?)<\/w:r>/gi;
          let m;
          while ((m = tokenRe.exec(xmlFrag)) !== null) {
            if (m[1]) {
              const safe = validateUrl(relMap[m[1]] || '');
              const inner = extractRunsHtml(m[2]);
              out += safe ? ('<a href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>') : inner;
              continue;
            }
            const runBody = m[3] || '';
            if (/<w:br\b[^>]*w:type="page"/i.test(runBody)) { out += '<div class="w-page-break" contenteditable="false">Page Break</div>'; continue; }
            if (/<w:(?:br|cr)\b/i.test(runBody)) { out += '<br>'; continue; }
            const blip = runBody.match(/r:embed="([^"]+)"/i);
            const mSrc = blip ? lookupMedia(blip[1]) : '';
            if (mSrc) { out += '<figure class="w-img-wrap"><img src="' + esc(mSrc) + '" style="width:75%" alt="Embedded image" /></figure>'; continue; }
            const texts = [];
            const tRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
            let tm;
            while ((tm = tRe.exec(runBody)) !== null) texts.push(xmlUnescape(tm[1]));
            let txt = esc(texts.join(''));
            if (!txt) continue;
            const rPr = (runBody.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/i) || [])[1] || '';
            if (/<w:b(?:\s|\/|>)/.test(rPr) && !/<w:b\b[^>]*w:val="0"/i.test(rPr)) txt = '<strong>' + txt + '</strong>';
            if (/<w:i(?:\s|\/|>)/.test(rPr) && !/<w:i\b[^>]*w:val="0"/i.test(rPr)) txt = '<em>' + txt + '</em>';
            if (/<w:u\b/i.test(rPr) && !/<w:u\b[^>]*w:val="none"/i.test(rPr)) txt = '<u>' + txt + '</u>';
            if (/<w:strike(?:\s|\/|>)/i.test(rPr)) txt = '<s>' + txt + '</s>';
            if (/w:val="superscript"/i.test(rPr)) txt = '<sup>' + txt + '</sup>';
            if (/w:val="subscript"/i.test(rPr)) txt = '<sub>' + txt + '</sub>';
            const col = rPr.match(/<w:color\b[^>]*w:val="([0-9a-f]{6})"/i);
            if (col) txt = '<span style="color:#' + col[1] + '">' + txt + '</span>';
            out += txt;
          }
          return out;
        };
        const bodyMatch = String(docXml || '').match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/i);
        const body = bodyMatch ? bodyMatch[1] : String(docXml || '');
        const blocks = [];
        const topRe = /<w:tbl\b[^>]*>[\s\S]*?<\/w:tbl>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/gi;
        let bm;
        while ((bm = topRe.exec(body)) !== null) {
          const chunk = bm[0];
          if (chunk.startsWith('<w:tbl')) {
            const trRe = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/gi;
            let trm, ri = 0, tblHtml = '<table class="w-table w-tbl-header"><tbody>';
            while ((trm = trRe.exec(chunk)) !== null) {
              const tcRe = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/gi;
              let tcm, rowCells = '';
              while ((tcm = tcRe.exec(trm[1])) !== null) {
                const spanM = tcm[1].match(/<w:gridSpan\b[^>]*w:val="(\d+)"/i);
                const spanAttr = spanM && parseInt(spanM[1], 10) > 1 ? (' colspan="' + parseInt(spanM[1], 10) + '"') : '';
                const pMatches = tcm[1].match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/gi) || [tcm[1]];
                const cellTxt = pMatches.map(extractRunsHtml).filter(Boolean).join('<br>') || '<br>';
                const tag = ri === 0 ? 'th' : 'td';
                rowCells += '<' + tag + spanAttr + '>' + cellTxt + '</' + tag + '>';
              }
              if (rowCells) { tblHtml += '<tr>' + rowCells + '</tr>'; ri++; }
            }
            tblHtml += '</tbody></table>';
            blocks.push(tblHtml);
            continue;
          }
          const pPr = (chunk.match(/<w:pPr>([\s\S]*?)<\/w:pPr>/i) || [])[1] || '';
          const styleVal = ((pPr.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/i) || [])[1] || '').toLowerCase();
          const jcVal = ((pPr.match(/<w:jc\b[^>]*w:val="([^"]+)"/i) || [])[1] || '').toLowerCase();
          const alignStyle = ['center', 'right', 'both', 'justify'].includes(jcVal) ? (' style="text-align:' + (jcVal === 'both' ? 'justify' : jcVal) + '"') : '';
          const inner = extractRunsHtml(chunk);
          if (!inner) continue;
          if (styleVal.includes('heading1') || styleVal === 'h1') blocks.push('<h1' + alignStyle + '>' + inner + '</h1>');
          else if (styleVal.includes('heading2') || styleVal === 'h2') blocks.push('<h2' + alignStyle + '>' + inner + '</h2>');
          else if (styleVal.includes('heading3') || styleVal === 'h3') blocks.push('<h3' + alignStyle + '>' + inner + '</h3>');
          else if (styleVal === 'title') blocks.push('<div class="w-title"' + alignStyle + '>' + inner + '</div>');
          else if (styleVal === 'subtitle') blocks.push('<div class="w-subtitle"' + alignStyle + '>' + inner + '</div>');
          else if (styleVal.includes('quote')) blocks.push('<blockquote' + alignStyle + '>' + inner + '</blockquote>');
          else blocks.push('<p' + alignStyle + '>' + inner + '</p>');
        }
        const joined = blocks.join('\n') || '<p><br></p>';
        return typeof s3.sanitizeWordHtml === 'function' ? s3.sanitizeWordHtml(joined) : joined;
      }

      function extractEditorBlocksForDocx(editorEl) {
        const blocks = [];
        const seenCommentIds = new Set();
        const extractRuns = (node, inherited) => {
          const runs = [];
          const base = Object.assign({ bold: false, italic: false, underline: false, strike: false, sup: false, sub: false, color: '', href: '' }, inherited || {});
          node.childNodes.forEach((ch) => {
            if (ch.nodeType === 3) {
              if (ch.nodeValue) runs.push(Object.assign({}, base, { text: ch.nodeValue }));
            } else if (ch.nodeType === 1) {
              const t = ch.tagName.toUpperCase();
              const next = Object.assign({}, base);
              if (t === 'STRONG' || t === 'B') next.bold = true;
              if (t === 'EM' || t === 'I') next.italic = true;
              if (t === 'U') next.underline = true;
              if (t === 'S' || t === 'DEL' || t === 'STRIKE') next.strike = true;
              if (t === 'SUP') { next.sup = true; next.sub = false; }
              if (t === 'SUB') { next.sub = true; next.sup = false; }
              if (t === 'A' && ch.getAttribute('href')) next.href = ch.getAttribute('href');
              const hex = cssColorToHex6((ch.style && ch.style.color) || ch.getAttribute('color') || '');
              if (hex) next.color = hex;
              runs.push(...extractRuns(ch, next));
              if (t === 'MARK' && ch.classList && ch.classList.contains('s9-comment-mark')) {
                const cid = ch.getAttribute('data-s9-comment-id') || '';
                const note = ch.getAttribute('data-s9-note') || '';
                const author = ch.getAttribute('data-s9-author') || 'Reviewer';
                if (note && (!cid || !seenCommentIds.has(cid))) {
                  if (cid) seenCommentIds.add(cid);
                  runs.push({ text: ' [Comment (' + author + '): ' + note + ']', italic: true, color: 'B45309' });
                }
              }
            }
          });
          return runs;
        };
        const getAlign = (el) => {
          const a = (el.style && el.style.textAlign) || '';
          if (a === 'justify') return 'both';
          return ['left', 'center', 'right'].includes(a) ? a : '';
        };
        const walkBlock = (node) => {
          if (node.nodeType === 3) {
            if (node.nodeValue && node.nodeValue.trim()) blocks.push({ type: 'p', runs: [{ text: node.nodeValue }] });
            return;
          }
          if (node.nodeType !== 1) return;
          const tag = node.tagName.toUpperCase();
          if (node.classList && node.classList.contains('w-page-break')) { blocks.push({ type: 'pagebreak' }); return; }
          if (tag === 'HR') { blocks.push({ type: 'hr' }); return; }
          if (tag === 'IMG' || tag === 'FIGURE') {
            const imgEl = tag === 'IMG' ? node : node.querySelector('img');
            if (imgEl && imgEl.getAttribute('src') && /^data:image\//i.test(imgEl.getAttribute('src'))) {
              const natW = imgEl.naturalWidth || imgEl.width || 420;
              const natH = imgEl.naturalHeight || imgEl.height || 320;
              const scale = natW > 480 ? (480 / natW) : 1;
              blocks.push({ type: 'image', dataUrl: imgEl.getAttribute('src'), wPx: Math.round(natW * scale), hPx: Math.round(natH * scale), alt: imgEl.getAttribute('alt') || '' });
              return;
            }
          }
          if (node.querySelector && node.querySelector('img[src^="data:image/"]') && tag !== 'TABLE') {
            const imgs = Array.from(node.querySelectorAll('img[src^="data:image/"]'));
            imgs.forEach((imgEl) => {
              const natW = imgEl.naturalWidth || imgEl.width || 420;
              const natH = imgEl.naturalHeight || imgEl.height || 320;
              const scale = natW > 480 ? (480 / natW) : 1;
              blocks.push({ type: 'image', dataUrl: imgEl.getAttribute('src'), wPx: Math.round(natW * scale), hPx: Math.round(natH * scale), alt: imgEl.getAttribute('alt') || '' });
            });
            const remRuns = extractRuns(node).filter((r) => String(r.text || '').trim());
            if (!remRuns.length) return;
          }
          if (tag === 'TABLE') {
            const directRows = Array.from(node.rows || []).filter((tr) => tr.closest('table') === node);
            const rows = directRows.map((tr) =>
              Array.from(tr.cells || []).map((td) => {
                const isHdr = td.tagName === 'TH';
                const cellRuns = extractRuns(td, { bold: isHdr });
                return {
                  text: td.textContent || '',
                  runs: cellRuns.length ? cellRuns : [{ text: '', bold: isHdr }],
                  colspan: parseInt(td.getAttribute('colspan'), 10) || 1,
                  isHeader: isHdr,
                };
              })
            );
            blocks.push({ type: 'table', hasHeader: node.classList.contains('w-tbl-header') || Boolean(node.querySelector('thead')), rows });
            return;
          }
          if (tag === 'UL' || tag === 'OL') {
            Array.from(node.querySelectorAll('li')).forEach((li, i) => {
              blocks.push({ type: 'li', prefix: tag === 'OL' ? (i + 1) + '. ' : '• ', runs: extractRuns(li) });
            });
            return;
          }
          if (tag === 'DIV' && !node.classList.contains('w-title') && !node.classList.contains('w-subtitle') && node.querySelector('p,div,h1,h2,h3,table,ul,ol')) {
            Array.from(node.childNodes).forEach(walkBlock);
            return;
          }
          let type = 'p';
          if (tag === 'H1') type = 'h1';
          else if (tag === 'H2') type = 'h2';
          else if (tag === 'H3') type = 'h3';
          else if (node.classList && node.classList.contains('w-title')) type = 'title';
          else if (node.classList && node.classList.contains('w-subtitle')) type = 'subtitle';
          else if (tag === 'BLOCKQUOTE') type = 'quote';
          blocks.push({ type, align: getAlign(node), runs: extractRuns(node) });
        };
        Array.from(editorEl.childNodes).forEach(walkBlock);
        return blocks.length ? blocks : [{ type: 'p', runs: [] }];
      }

      function getCellVisualCol(tr, targetCell) {
        let col = 0;
        for (const c of Array.from(tr.children)) {
          if (c === targetCell) return col;
          col += Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1);
        }
        return col;
      }

      function findCellAtVisualCol(tr, targetCol) {
        let col = 0;
        for (const c of Array.from(tr.children)) {
          const span = Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1);
          if (targetCol >= col && targetCol < col + span) return { cell: c, start: col, span };
          col += span;
        }
        return null;
      }

      let activeCell = null;
      let savedEditorRange = null;

      function getActiveTable() {
        if (!activeCell || !activeCell.isConnected) { setActiveCell(null); return null; }
        return activeCell.closest('table');
      }

      function setActiveCell(cell) {
        if (activeCell) activeCell.classList.remove('s4-cell-active');
        activeCell = (cell && cell.isConnected) ? cell : null;
        if (activeCell) activeCell.classList.add('s4-cell-active');
        const bar = byId('s4TableToolbar');
        if (bar) bar.classList.toggle('hidden', !activeCell);
        const tbl = activeCell ? activeCell.closest('table') : null;
        if (tbl && byId('s4TableStyleSelect')) {
          const st = ['header', 'zebra', 'minimal'].find((k) => tbl.classList.contains('w-tbl-' + k)) || 'plain';
          byId('s4TableStyleSelect').value = st;
        }
      }

      function saveCurrentEditorRange() {
        const ed = byId('s3WordEditor'), sel = window.getSelection();
        savedEditorRange = (ed && sel && sel.rangeCount && ed.contains(sel.anchorNode)) ? sel.getRangeAt(0).cloneRange() : null;
      }

      function restoreEditorRangeAndInsert(htmlFrag) {
        const ed = byId('s3WordEditor'); if (!ed) return;
        ed.focus();
        const sel = window.getSelection();
        if (savedEditorRange && sel) { try { sel.removeAllRanges(); sel.addRange(savedEditorRange); } catch (_) {} }
        savedEditorRange = null;
        try { document.execCommand('insertHTML', false, htmlFrag); } catch (_) { ed.insertAdjacentHTML('beforeend', htmlFrag); }
        notifyEditorChanged();
      }

      function notifyEditorChanged() {
        const ed = byId('s3WordEditor');
        if (ed) ed.dispatchEvent(new Event('input', { bubbles: true }));
      }

      function insertTableAtCursor(rows, cols) {
        const r = Math.max(1, Math.min(30, parseInt(rows, 10) || 3));
        const c = Math.max(1, Math.min(12, parseInt(cols, 10) || 3));
        const matrix = [];
        for (let i = 0; i < r; i++) {
          const row = [];
          for (let j = 0; j < c; j++) row.push(i === 0 ? ('Header ' + (j + 1)) : '');
          matrix.push(row);
        }
        restoreEditorRangeAndInsert(buildHtmlTableFromMatrix(matrix, { style: 'header', header: true }));
      }

      const grid = byId('s4GridPicker'), gridLbl = byId('s4GridPickerLabel');
      if (grid) {
        for (let r = 1; r <= 8; r++) {
          for (let c = 1; c <= 8; c++) {
            const cell = document.createElement('button');
            cell.type = 'button'; cell.dataset.r = String(r); cell.dataset.c = String(c);
            cell.className = 'w-6 h-6 rounded border border-slate-300 bg-white transition';
            cell.onmouseenter = () => {
              if (gridLbl) gridLbl.textContent = r + ' × ' + c + ' table';
              grid.querySelectorAll('button').forEach((b) => {
                const on = Number(b.dataset.r) <= r && Number(b.dataset.c) <= c;
                b.classList.toggle('bg-indigo-200', on); b.classList.toggle('border-indigo-500', on);
              });
            };
            cell.onclick = () => { byId('s4TablePickerModal')?.classList.add('hidden'); insertTableAtCursor(r, c); };
            grid.appendChild(cell);
          }
        }
      }

      const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
      bind('s4TableBtn', () => { saveCurrentEditorRange(); byId('s4TablePickerModal')?.classList.remove('hidden'); });
      bind('s4TablePickerCloseBtn', () => byId('s4TablePickerModal')?.classList.add('hidden'));
      bind('s4InsertCustomTableBtn', () => {
        byId('s4TablePickerModal')?.classList.add('hidden');
        insertTableAtCursor(byId('s4CustomRows')?.value, byId('s4CustomCols')?.value);
      });
      bind('s4CsvTableBtn', () => { saveCurrentEditorRange(); byId('s4CsvTableModal')?.classList.remove('hidden'); byId('s4CsvTextarea')?.focus(); });
      bind('s4CsvCloseBtn', () => byId('s4CsvTableModal')?.classList.add('hidden'));
      bind('s4CsvCancelBtn', () => byId('s4CsvTableModal')?.classList.add('hidden'));
      bind('s4CsvInsertBtn', () => {
        const matrix = parseCsvTsvToMatrix(byId('s4CsvTextarea')?.value || '');
        byId('s4CsvTableModal')?.classList.add('hidden');
        if (matrix.length) restoreEditorRangeAndInsert(buildHtmlTableFromMatrix(matrix, { style: 'header', header: true }));
      });

      const addRow = (after) => {
        const tbl = getActiveTable(); if (!tbl || !activeCell) return;
        const tr = activeCell.closest('tr'); if (!tr) return;
        const cols = Array.from(tr.children).reduce((s, c) => s + Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1), 0);
        const nr = document.createElement('tr');
        for (let i = 0; i < cols; i++) { const td = document.createElement('td'); td.innerHTML = '<br>'; nr.appendChild(td); }
        if (after) tr.after(nr); else tr.before(nr);
        notifyEditorChanged();
      };
      bind('s4RowAboveBtn', () => addRow(false));
      bind('s4RowBelowBtn', () => addRow(true));
      bind('s4RowDelBtn', () => {
        const tbl = getActiveTable(); if (!tbl || !activeCell) return;
        const tr = activeCell.closest('tr'); if (!tr) return;
        if (tbl.querySelectorAll('tr').length <= 1) tbl.remove(); else tr.remove();
        setActiveCell(null); notifyEditorChanged();
      });

      const addCol = (after) => {
        const tbl = getActiveTable(); if (!tbl || !activeCell) return;
        const activeTr = activeCell.closest('tr'); if (!activeTr) return;
        const targetCol = getCellVisualCol(activeTr, activeCell);
        tbl.querySelectorAll('tr').forEach((tr) => {
          const hit = findCellAtVisualCol(tr, targetCol);
          if (hit && hit.span > 1 && targetCol > hit.start && !after) {
            hit.cell.setAttribute('colspan', String(hit.span + 1));
          } else if (hit) {
            const cell = document.createElement(hit.cell.tagName === 'TH' ? 'th' : 'td');
            cell.innerHTML = '<br>';
            if (after) hit.cell.after(cell); else hit.cell.before(cell);
          } else {
            const cell = document.createElement(tr.children[0] && tr.children[0].tagName === 'TH' ? 'th' : 'td');
            cell.innerHTML = '<br>';
            tr.appendChild(cell);
          }
        });
        notifyEditorChanged();
      };
      bind('s4ColLeftBtn', () => addCol(false));
      bind('s4ColRightBtn', () => addCol(true));
      bind('s4ColDelBtn', () => {
        const tbl = getActiveTable(); if (!tbl || !activeCell) return;
        const activeTr = activeCell.closest('tr'); if (!activeTr) return;
        const targetCol = getCellVisualCol(activeTr, activeCell);
        const maxCols = Math.max(...Array.from(tbl.querySelectorAll('tr')).map((tr) =>
          Array.from(tr.children).reduce((s, c) => s + Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1), 0)
        ));
        if (maxCols <= 1) { tbl.remove(); setActiveCell(null); notifyEditorChanged(); return; }
        tbl.querySelectorAll('tr').forEach((tr) => {
          const hit = findCellAtVisualCol(tr, targetCol);
          if (!hit) return;
          if (hit.span > 1) hit.cell.setAttribute('colspan', String(hit.span - 1));
          else hit.cell.remove();
        });
        setActiveCell(null); notifyEditorChanged();
      });

      bind('s4MergeRightBtn', () => {
        if (!getActiveTable() || !activeCell || !activeCell.nextElementSibling) return;
        const next = activeCell.nextElementSibling;
        const r1 = Math.max(1, parseInt(activeCell.getAttribute('rowspan'), 10) || 1);
        const r2 = Math.max(1, parseInt(next.getAttribute('rowspan'), 10) || 1);
        if (r1 !== r2) return;
        const s1 = Math.max(1, parseInt(activeCell.getAttribute('colspan'), 10) || 1);
        const s2 = Math.max(1, parseInt(next.getAttribute('colspan'), 10) || 1);
        activeCell.setAttribute('colspan', String(s1 + s2));
        const nextHtml = next.innerHTML.trim();
        if (nextHtml && nextHtml !== '<br>') {
          const curHtml = activeCell.innerHTML.trim();
          activeCell.innerHTML = (curHtml && curHtml !== '<br>') ? (curHtml + ' ' + nextHtml) : nextHtml;
        }
        next.remove(); notifyEditorChanged();
      });
      bind('s4SplitCellBtn', () => {
        if (!getActiveTable() || !activeCell) return;
        const span = Math.max(1, parseInt(activeCell.getAttribute('colspan'), 10) || 1);
        if (span <= 1) return;
        activeCell.removeAttribute('colspan');
        for (let i = 1; i < span; i++) {
          const td = document.createElement(activeCell.tagName.toLowerCase());
          td.innerHTML = '<br>';
          activeCell.after(td);
        }
        notifyEditorChanged();
      });
      bind('s4ToggleHeaderBtn', () => { const tbl = getActiveTable(); if (tbl) { tbl.classList.toggle('w-tbl-header'); notifyEditorChanged(); } });
      if (byId('s4TableStyleSelect')) byId('s4TableStyleSelect').addEventListener('change', (e) => {
        const tbl = getActiveTable(); if (!tbl) return;
        tbl.classList.remove('w-tbl-plain', 'w-tbl-header', 'w-tbl-zebra', 'w-tbl-minimal');
        tbl.classList.add('w-tbl-' + e.target.value); notifyEditorChanged();
      });
      if (byId('s4TableWidthSelect')) byId('s4TableWidthSelect').addEventListener('change', (e) => {
        const tbl = getActiveTable(); if (!tbl) return;
        tbl.classList.remove('w-tbl-equal', 'w-tbl-compact');
        if (e.target.value === 'equal') tbl.classList.add('w-tbl-equal');
        else if (e.target.value === 'compact') tbl.classList.add('w-tbl-compact');
        notifyEditorChanged();
      });
      if (byId('s4CellBgInput')) byId('s4CellBgInput').addEventListener('input', (e) => {
        if (getActiveTable() && activeCell) { activeCell.style.backgroundColor = e.target.value; notifyEditorChanged(); }
      });
      document.querySelectorAll('#s4TableToolbar [data-cell-align]').forEach((b) => {
        b.addEventListener('click', () => { if (getActiveTable() && activeCell) { activeCell.style.textAlign = b.getAttribute('data-cell-align'); notifyEditorChanged(); } });
      });

      const sortActiveCol = (desc) => {
        const tbl = getActiveTable(); if (!tbl || !activeCell) return;
        const activeTr = activeCell.closest('tr'); if (!activeTr) return;
        const colIdx = getCellVisualCol(activeTr, activeCell);
        const tbody = tbl.querySelector('tbody') || tbl;
        const trs = Array.from(tbody.querySelectorAll('tr'));
        const hasInlineHdr = !tbl.querySelector('thead') && tbl.classList.contains('w-tbl-header') && trs.length > 1;
        const toSort = hasInlineHdr ? trs.slice(1) : trs;
        const expanded = toSort.map((tr) => {
          const vals = [];
          Array.from(tr.children).forEach((c) => {
            const span = Math.max(1, parseInt(c.getAttribute('colspan'), 10) || 1);
            const t = c.textContent || '';
            for (let s = 0; s < span; s++) vals.push(t);
          });
          return { tr, val: vals[colIdx] || '' };
        });
        expanded.sort((a, b) => {
          const va = a.val.trim(), vb = b.val.trim();
          const na = Number(va.replace(/[,$%]/g, '')), nb = Number(vb.replace(/[,$%]/g, ''));
          let cmp = (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb))
            ? (na - nb) : va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' });
          return desc ? -cmp : cmp;
        });
        expanded.forEach((item) => tbody.appendChild(item.tr));
        notifyEditorChanged();
      };
      bind('s4SortAscBtn', () => sortActiveCol(false));
      bind('s4SortDescBtn', () => sortActiveCol(true));
      bind('s4DelTableBtn', async () => { const tbl = getActiveTable(); if (!tbl || !(await window.__sdsDialog.confirm('Delete this table?', 'Delete'))) return; tbl.remove(); setActiveCell(null); notifyEditorChanged(); });

      const editor = byId('s3WordEditor');
      if (editor) {
        editor.addEventListener('click', (e) => {
          const cell = e.target && e.target.closest ? e.target.closest('td,th') : null;
          setActiveCell(cell && editor.contains(cell) ? cell : null);
        });
        editor.addEventListener('keydown', (e) => {
          if (e.key === 'Tab') {
            const sel = window.getSelection();
            const anchor = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
            const cell = anchor && anchor.closest ? anchor.closest('td,th') : null;
            if (cell && editor.contains(cell)) {
              e.preventDefault(); e.stopImmediatePropagation();
              const tbl = cell.closest('table');
              const cells = Array.from(tbl.querySelectorAll('th,td'));
              const idx = cells.indexOf(cell);
              let target = e.shiftKey ? cells[idx - 1] : cells[idx + 1];
              if (!target && !e.shiftKey) {
                setActiveCell(cell); addRow(true);
                const updated = Array.from(tbl.querySelectorAll('th,td'));
                target = updated[idx + 1] || null;
              }
              if (target) {
                setActiveCell(target);
                const r = document.createRange(); r.selectNodeContents(target); r.collapse(false);
                sel.removeAllRanges(); sel.addRange(r);
              }
            }
          }
        }, true);
      }

      async function exportWordDocToDocx() {
        const ws = window.__sdsWordState, ed = byId('s3WordEditor');
        if (!ws || !ed || !window.JSZip) { window.__sdsDialog.alert('DOCX export requires JSZip.'); return; }
        const doc = ws.docs.find((d) => d.id === ws.activeDocId) || ws.docs[0] || {};
        const blocks = extractEditorBlocksForDocx(ed);
        const pkg = buildDocxPackageXml(blocks, doc);
        const zip = new window.JSZip();
        zip.file('[Content_Types].xml', pkg.contentTypesXml);
        zip.file('_rels/.rels', pkg.rootRelsXml);
        zip.file('word/document.xml', pkg.documentXml);
        zip.file('word/_rels/document.xml.rels', pkg.relsXml);
        zip.file('word/styles.xml', pkg.stylesXml);
        zip.file('word/header1.xml', pkg.headerXml);
        zip.file('word/footer1.xml', pkg.footerXml);
        (pkg.mediaFiles || []).forEach((mf) => zip.file(mf.path, mf.base64, { base64: true }));
        const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = ((doc.title || 'document').replace(/[^a-zA-Z0-9_-]+/g, '_')) + '.docx';
        window.__sdsClickAnchor(a);
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }

      async function importDocxFileToWord(file) {
        if (!file || !window.JSZip) return;
        if (file.size > 25 * 1024 * 1024) { window.__sdsDialog.alert('DOCX file exceeds 25 MB safety limit.'); return; }
        try {
          const zip = await window.JSZip.loadAsync(file);
          const names = Object.keys(zip.files);
          if (names.length > 500) { window.__sdsDialog.alert('DOCX archive has too many entries (>500).'); return; }
          let totalUncompressed = 0;
          for (const n of names) {
            const entry = zip.files[n];
            const uSize = (entry && entry._data && Number(entry._data.uncompressedSize)) || 0;
            totalUncompressed += uSize;
            if (totalUncompressed > 50 * 1024 * 1024) { window.__sdsDialog.alert('DOCX uncompressed content exceeds 50 MB safety limit.'); return; }
          }
          const docEntry = zip.file('word/document.xml');
          if (!docEntry) { window.__sdsDialog.alert('Invalid .docx file (missing word/document.xml).'); return; }
          if (((docEntry._data && Number(docEntry._data.uncompressedSize)) || 0) > 20 * 1024 * 1024) {
            window.__sdsDialog.alert('DOCX document.xml exceeds 20 MB safety limit.'); return;
          }
          const docXml = await docEntry.async('string');
          const relsEntry = zip.file('word/_rels/document.xml.rels');
          const relsXml = relsEntry ? await relsEntry.async('string') : '';
          const mediaMap = {};
          const mimeByExt = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
          for (const n of names) {
            if (!n.startsWith('word/media/')) continue;
            const ext = n.split('.').pop().toLowerCase();
            if (!mimeByExt[ext]) continue;
            const ent = zip.file(n);
            if (((ent._data && Number(ent._data.uncompressedSize)) || 0) > 6 * 1024 * 1024) continue;
            const b64 = await ent.async('base64');
            if (b64.length > 8 * 1024 * 1024) continue;
            mediaMap[normalizeMediaTarget(n)] = 'data:' + mimeByExt[ext] + ';base64,' + b64;
          }
          const importedHtml = docxXmlToWordHtml(docXml, relsXml, mediaMap);
          const s3 = window.__sdsV6S3;
          if (s3 && typeof s3.setWorkspaceMode === 'function') s3.setWorkspaceMode('word');
          const title = String(file.name || 'Imported').replace(/\.docx$/i, '').trim() || 'Imported DOCX';
          if (s3 && typeof s3.createAndOpenDoc === 'function') {
            await s3.createAndOpenDoc(title, importedHtml);
          } else if (byId('s3WordEditor')) {
            const safeDocxHtml = (window.__sdsV82 && typeof window.__sdsV82.sanitizeExportHtml === 'function')
              ? window.__sdsV82.sanitizeExportHtml(importedHtml)
              : importedHtml.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
            byId('s3WordEditor').innerHTML = safeDocxHtml; notifyEditorChanged();
          }
        } catch (err) {
          window.__sdsDialog.alert('Could not import .docx file: ' + (err && err.message ? err.message : String(err)));
        }
      }

      async function extractActivePdfToWord() {
        const bridge = window.__studioBridge;
        if (!bridge || !bridge.state || !bridge.state.pdfDoc) {
          window.__sdsDialog.alert('Open a PDF in PDF Studio first to convert it to Word.'); return;
        }
        const pdf = bridge.state.pdfDoc;
        const maxPages = Math.min(pdf.numPages || 0, 40);
        const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const parts = [];
        for (let p = 1; p <= maxPages; p++) {
          const pg = await pdf.getPage(p);
          const tc = await pg.getTextContent();
          const lines = [];
          let cur = '', lastY = null;
          (tc.items || []).forEach((it) => {
            const y = it.transform ? Math.round(it.transform[5]) : null;
            if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
              if (cur.trim()) lines.push(cur.trim());
              cur = it.str || '';
            } else { cur += (cur && !cur.endsWith(' ') ? ' ' : '') + (it.str || ''); }
            lastY = y;
          });
          if (cur.trim()) lines.push(cur.trim());
          parts.push('<h2>Page ' + p + '</h2>' + lines.map((l) => '<p>' + esc(l) + '</p>').join(''));
        }
        const s3 = window.__sdsV6S3;
        if (s3 && typeof s3.setWorkspaceMode === 'function') s3.setWorkspaceMode('word');
        const title = String(bridge.state.fileName || 'PDF Extract').replace(/\.pdf$/i, '') + ' (Word)';
        const htmlOut = parts.join('\n') || '<p>No extractable text found.</p>';
        if (s3 && typeof s3.createAndOpenDoc === 'function') {
          await s3.createAndOpenDoc(title, htmlOut);
        } else if (byId('s3WordEditor')) {
          byId('s3WordEditor').innerHTML = htmlOut; notifyEditorChanged();
        }
      }

      bind('s4ExportDocxBtn', exportWordDocToDocx);
      bind('s4ImportDocxBtn', () => byId('s4ImportDocxInput')?.click());
      if (byId('s4ImportDocxInput')) byId('s4ImportDocxInput').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) importDocxFileToWord(f);
      });
      bind('s4PdfToWordBtn', extractActivePdfToWord);

      window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
        { label: 'Word: Insert Table', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); byId('s4TableBtn')?.click(); } },
        { label: 'Word: Import .docx File', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); byId('s4ImportDocxBtn')?.click(); } },
        { label: 'Word: Export Active Doc as .docx', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); exportWordDocToDocx(); } },
        { label: 'PDF → Convert Active PDF to Word', run: extractActivePdfToWord },
        { label: 'P2P Encrypted Collab (AES-GCM-256)', run: () => { if (typeof window.__sdsV75Open === 'function') window.__sdsV75Open(); } },
      ]);

      window.__sdsV6S4 = {
        version: 'v6.0-S4-B4',
        xmlEscape, xmlUnescape, cssColorToHex6, parseCsvTsvToMatrix, buildHtmlTableFromMatrix,
        sortTableMatrix, markdownTablesToHtml, markdownWithTablesToHtml, htmlTablesToMarkdown,
        buildDocxPackageXml, normalizeMediaTarget, docxXmlToWordHtml, exportWordDocToDocx,
        importDocxFileToWord, extractActivePdfToWord,
      };
    })();
;

/* --- [block 17] id="s8AcademicScript" --- */
;
/* ===== v6 Sprint S8 Word Academic & Publishing Pure Core Engine ===== */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function applySmartQuotes(text) {
    const urls = [];
    let s = String(text || '').replace(/https?:\/\/\S+/gi, (u) => {
      urls.push(u);
      return '\uE000URL' + (urls.length - 1) + '\uE001';
    });
    s = s
      .replace(/---/g, '\u2014')
      .replace(/--/g, '\u2014')
      .replace(/(^|[\s(\[{\u2014])"(\S)/g, '$1\u201C$2')
      .replace(/"/g, '\u201D')
      .replace(/(^|[\s(\[{\u2014])'(\S)/g, '$1\u2018$2')
      .replace(/'/g, '\u2019');
    return s.replace(/\uE000URL(\d+)\uE001/g, (_, idx) => urls[Number(idx)] || '');
  }

  function inlineMarkdownToHtml(rawText) {
    let s = escHtml(rawText || '');
    const codeTokens = [];
    s = s.replace(/`([^`]+)`/g, (_, inner) => {
      codeTokens.push('<code>' + inner + '</code>');
      return '\uE000CODE' + (codeTokens.length - 1) + '\uE001';
    });
    s = s.replace(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~\s](?:[^~]*[^~\s])?)~~/g, '<s>$1</s>');
    s = s.replace(/(^|[^*])\*([^*\s](?:[^*]*[^*\s])?)\*(?!\*)/g, '$1<em>$2</em>');
    return s.replace(/\uE000CODE(\d+)\uE001/g, (_, idx) => codeTokens[Number(idx)] || '');
  }

  // ===== Safe Zero-Eval Word Table Formula Evaluator =====
  function parseCellRef(ref) {
    const m = String(ref || '').trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
    if (!m) return null;
    let col = 0;
    for (let i = 0; i < m[1].length; i++) col = col * 26 + (m[1].charCodeAt(i) - 64);
    return { r: parseInt(m[2], 10) - 1, c: col - 1 };
  }

  function toNum(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const cleaned = String(v == null ? '' : v).replace(/[₹$€£,\s]/g, '').trim();
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }

  function evaluateWordTableFormula(expr, matrix, rowIdx, colIdx) {
    const raw = String(expr || '').trim();
    if (!raw.startsWith('=')) return raw;
    const m = raw.slice(1).trim().match(/^(SUM|AVG|AVERAGE|COUNT|MIN|MAX)\s*\(([^)]+)\)$/i);
    if (!m) return '#ERR!';
    const fn = m[1].toUpperCase();
    const arg = m[2].trim().toUpperCase();
    const nums = [];

    const pushCell = (r, c) => {
      if (r === rowIdx && c === colIdx) return;
      if (r < 0 || c < 0 || !matrix[r] || c >= matrix[r].length) return;
      const n = toNum(matrix[r][c]);
      if (n !== null) nums.push(n);
    };

    if (arg === 'ABOVE') {
      for (let r = rowIdx - 1; r >= 0; r--) pushCell(r, colIdx);
    } else if (arg === 'BELOW') {
      for (let r = rowIdx + 1; r < matrix.length; r++) pushCell(r, colIdx);
    } else if (arg === 'LEFT') {
      for (let c = colIdx - 1; c >= 0; c--) pushCell(rowIdx, c);
    } else if (arg === 'RIGHT') {
      const row = matrix[rowIdx] || [];
      for (let c = colIdx + 1; c < row.length; c++) pushCell(rowIdx, c);
    } else {
      arg.split(',').forEach((part) => {
        const p = part.trim();
        if (p.includes(':')) {
          const [a, b] = p.split(':').map(parseCellRef);
          if (a && b) {
            const r1 = Math.min(a.r, b.r), r2 = Math.max(a.r, b.r);
            const c1 = Math.min(a.c, b.c), c2 = Math.max(a.c, b.c);
            for (let r = r1; r <= r2; r++) {
              for (let c = c1; c <= c2; c++) pushCell(r, c);
            }
          }
        } else {
          const single = parseCellRef(p);
          if (single) pushCell(single.r, single.c);
          else {
            const lit = toNum(p);
            if (lit !== null) nums.push(lit);
          }
        }
      });
    }

    if (fn === 'COUNT') return String(nums.length);
    if (!nums.length) return '0';
    let val = 0;
    if (fn === 'SUM') val = nums.reduce((a, b) => a + b, 0);
    else if (fn === 'AVG' || fn === 'AVERAGE') val = nums.reduce((a, b) => a + b, 0) / nums.length;
    else if (fn === 'MIN') val = Math.min(...nums);
    else if (fn === 'MAX') val = Math.max(...nums);
    return Number.isInteger(val) ? String(val) : String(Math.round(val * 100) / 100);
  }

  // ===== Offline Citations & Bibliography (APA / MLA / IEEE / Chicago) =====
  function shortAuthorSurname(author) {
    const a = String(author || 'Anon.').trim();
    if (!a) return 'Anon.';
    if (a.includes(',')) return a.split(',')[0].trim();
    const parts = a.split(/\s+/);
    return parts[parts.length - 1] || a;
  }

  function formatInTextCitation(src, style, ieeeNum) {
    const st = String(style || 'APA').toUpperCase();
    const sur = shortAuthorSurname(src.author);
    const yr = (src.year || 'n.d.').trim();
    if (st === 'IEEE') return '[' + (ieeeNum || 1) + ']';
    if (st === 'MLA') return '(' + sur + ')';
    if (st === 'CHICAGO') return '(' + sur + ' ' + yr + ')';
    return '(' + sur + ', ' + yr + ')'; // APA
  }

  function formatBibliographyEntry(src, style, ieeeNum) {
    const st = String(style || 'APA').toUpperCase();
    const author = (src.author || 'Anonymous').trim();
    const year = (src.year || 'n.d.').trim();
    const title = (src.title || 'Untitled').trim();
    const venue = (src.venue || '').trim();
    const url = (src.url || '').trim();
    const tail = url ? (' ' + url) : '';

    if (st === 'IEEE') {
      return '[' + (ieeeNum || 1) + '] ' + author + ', "' + title + ',"' + (venue ? ' ' + venue + ',' : '') + ' ' + year + '.' + tail;
    }
    if (st === 'MLA') {
      return author + '. "' + title + '."' + (venue ? ' ' + venue + ',' : '') + ' ' + year + '.' + tail;
    }
    if (st === 'CHICAGO') {
      return author + '. ' + year + '. "' + title + '."' + (venue ? ' ' + venue + '.' : '') + tail;
    }
    // APA
    return author + ' (' + year + '). ' + title + '.' + (venue ? ' ' + venue + '.' : '') + tail;
  }

  // ===== Academic Readability & Stats =====
  function countSyllables(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = cleaned.match(/[aeiouy]{1,2}/g);
    return Math.max(1, m ? m.length : 1);
  }

  function computeReadabilityStats(text, extraCounts) {
    const raw = String(text || '').trim();
    const words = raw ? raw.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const sentences = raw ? raw.split(/[.!?]+/).filter((s) => s.trim().length > 0) : [];
    const sentenceCount = Math.max(1, sentences.length);
    const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);

    const fkGrade = wordCount > 0
      ? Math.max(0, Math.round((0.39 * (wordCount / sentenceCount) + 11.8 * (syllables / wordCount) - 15.59) * 10) / 10)
      : 0;
    const fkEase = wordCount > 0
      ? Math.max(0, Math.min(100, Math.round((206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (syllables / wordCount)) * 10) / 10))
      : 100;
    const readMins = Math.max(1, Math.ceil(wordCount / 220));

    return Object.assign({
      words: wordCount,
      sentences: sentences.length,
      syllables,
      fkGrade,
      fkEase,
      readMins,
    }, extraCounts || {});
  }

  // ===== Booklet 2-Up & 4-Up Imposition Ordering =====
  function computeBooklet2UpOrder(pageCount) {
    const n = Math.max(0, Math.floor(Number(pageCount) || 0));
    if (n === 0) return [];
    const padded = Math.ceil(n / 4) * 4;
    const sheets = [];
    for (let i = 0; i < padded / 2; i++) {
      const a = padded - 1 - i;
      const b = i;
      const left = (i % 2 === 0) ? a : b;
      const right = (i % 2 === 0) ? b : a;
      sheets.push([left < n ? left : null, right < n ? right : null]);
    }
    return sheets;
  }

  function compute4UpGroups(pageCount) {
    const n = Math.max(0, Math.floor(Number(pageCount) || 0));
    const groups = [];
    for (let i = 0; i < n; i += 4) {
      groups.push([
        i < n ? i : null,
        i + 1 < n ? i + 1 : null,
        i + 2 < n ? i + 2 : null,
        i + 3 < n ? i + 3 : null,
      ]);
    }
    return groups;
  }

  function formatBatesLabel(prefix, startNum, padWidth, pageIdx) {
    const pfx = String(prefix == null ? '' : prefix);
    const start = Math.max(0, Math.floor(Number(startNum) || 1));
    const width = Math.max(1, Math.min(12, Math.floor(Number(padWidth) || 6)));
    const num = String(start + (Math.max(0, Math.floor(Number(pageIdx) || 0))));
    return pfx + num.padStart(width, '0');
  }

  function getAcademicPresetHtml(key) {
    if (key === 'research') {
      return [
        '<h1>Research Paper Title</h1>',
        '<p><em>Author Name · Department · Date</em></p>',
        '<div class="s8-callout" data-s8-callout="note"><strong>Abstract:</strong> Summarize the research question, methodology, key quantitative result, and primary conclusion in 150–250 words.</div>',
        '<h2>1. Introduction</h2><p>Establish context, prior work, and your core hypothesis.</p>',
        '<h2>2. Methodology</h2><p>Describe experimental setup, boundary conditions, and controls.</p>',
        '<h2>3. Results &amp; Analysis</h2><p>Present primary findings with captions and citations.</p>',
        '<h2>4. Conclusion</h2><p>State implications and future work.</p>',
      ].join('');
    }
    if (key === 'legal_brief') {
      return [
        '<div class="s8-letterhead" data-s8-block="letterhead"><div><strong>LEGAL MEMORANDUM / BRIEF</strong><br><span>Matter Reference: #2026-001</span></div><div style="text-align:right;"><span>Confidential</span><br><span>Prepared for Review</span></div></div>',
        '<h1>Statement of Issues Presented</h1>',
        '<p>1. Whether the governing agreement establishes the obligation under applicable precedent.</p>',
        '<h2>Summary of Argument</h2><p>Provide a concise synthesis of each controlling point.</p>',
        '<h2>Argument</h2><p>Detail statutory and factual analysis with margin line numbers enabled.</p>',
      ].join('');
    }
    if (key === 'lab_report') {
      return [
        '<h1>Laboratory Experiment Report</h1>',
        '<p><strong>Objective:</strong> Measure and verify the physical relation within experimental uncertainty.</p>',
        '<h2>Apparatus &amp; Setup</h2><ul><li>Instrument 1 (resolution ±0.01)</li><li>Instrument 2</li></ul>',
        '<h2>Observations</h2>',
        '<table><thead><tr><th>Trial</th><th>Input (x)</th><th>Output (y)</th></tr></thead><tbody><tr><td>1</td><td>10</td><td>20.2</td></tr><tr><td>2</td><td>20</td><td>39.8</td></tr><tr><td>Total</td><td data-s8-formula="=SUM(ABOVE)">30</td><td data-s8-formula="=SUM(ABOVE)">60</td></tr></tbody></table>',
        '<p class="s8-caption" data-s8-caption="table">Table 1: Experimental trial measurements with automatic =SUM(ABOVE) totals.</p>',
        '<h2>Error Analysis &amp; Conclusion</h2><p>Discuss systematic vs. random error bounds.</p>',
      ].join('');
    }
    return '';
  }

  root.__sdsV6S8Core = {
    escHtml,
    applySmartQuotes,
    inlineMarkdownToHtml,
    parseCellRef,
    evaluateWordTableFormula,
    shortAuthorSurname,
    formatInTextCitation,
    formatBibliographyEntry,
    countSyllables,
    computeReadabilityStats,
    computeBooklet2UpOrder,
    compute4UpGroups,
    formatBatesLabel,
    getAcademicPresetHtml,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S8 Publishing: Watermark, Bates Numbering & 2-Up/4-Up Imposition ===== */
(function (root) {
  'use strict';

  const C = root.__sdsV6S8Core;

  function toWinAnsi(str) {
    return String(str == null ? '' : str)
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2022/g, '*')
      .replace(/\u20B9/g, 'Rs.')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
  }

  function wrapText(text, font, size, maxW) {
    const out = [];
    toWinAnsi(text).split('\n').forEach((para) => {
      if (!para.trim()) { out.push(''); return; }
      const words = para.split(/\s+/);
      let line = '';
      words.forEach((w) => {
        const cand = line ? (line + ' ' + w) : w;
        if (font.widthOfTextAtSize(cand, size) <= maxW || !line) line = cand;
        else { out.push(line); line = w; }
      });
      if (line) out.push(line);
    });
    return out;
  }

  async function applyBatesAndWatermarkToPdfBytes(srcBytes, opts) {
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, StandardFonts, rgb, degrees } = root.PDFLib;
    const pdfDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

    const bates = opts && opts.bates;
    const wm = opts && opts.watermark;
    const pages = pdfDoc.getPages();

    pages.forEach((page, idx) => {
      const box = (typeof page.getCropBox === 'function' ? page.getCropBox() : null) || page.getMediaBox();
      const bx = box.x || 0, by = box.y || 0, bw = box.width || 595, bh = box.height || 842;

      const rotAngle = (typeof page.getRotation === 'function' && page.getRotation()) ? (page.getRotation().angle % 360) : 0;

      if (wm && wm.text && String(wm.text).trim()) {
        const txt = toWinAnsi(wm.text).trim();
        const op = Math.max(0.05, Math.min(0.6, Number(wm.opacity) || 0.14));
        const sz = Math.max(28, Math.min(72, Math.round(Math.min(bw, bh) * 0.1)));
        const tw = fontBold.widthOfTextAtSize(txt, sz);
        const deg = 35 + rotAngle;
        const rad = deg * Math.PI / 180;
        const cx = bx + bw / 2, cy = by + bh / 2;
        page.drawText(txt, {
          x: cx - (tw / 2) * Math.cos(rad) + (sz / 2) * Math.sin(rad),
          y: cy - (tw / 2) * Math.sin(rad) - (sz / 2) * Math.cos(rad),
          size: sz,
          font: fontBold,
          color: rgb(0.39, 0.45, 0.55),
          opacity: op,
          rotate: degrees(deg),
        });
      }

      if (bates && bates.enabled) {
        const label = toWinAnsi(C.formatBatesLabel(bates.prefix, bates.start, bates.pad, idx));
        const sz = Math.max(8, Math.min(18, Number(bates.fontSize) || 10));
        const tw = fontMono.widthOfTextAtSize(label, sz);
        const padX = 24, padY = 18;
        const pos = bates.position || 'br';
        // Map visual corner onto unrotated PDF coordinates when page is rotated
        let tx = (pos === 'bl' || pos === 'tl') ? (bx + padX) : (bx + bw - tw - padX);
        let ty = (pos === 'tl' || pos === 'tr') ? (by + bh - sz - padY) : (by + padY);
        if (rotAngle === 90) {
          tx = (pos === 'tl' || pos === 'tr') ? (bx + padX + sz) : (bx + bw - padX);
          ty = (pos === 'bl' || pos === 'tl') ? (by + padY) : (by + bh - tw - padY);
        } else if (rotAngle === 180) {
          tx = (pos === 'bl' || pos === 'tl') ? (bx + bw - padX) : (bx + padX + tw);
          ty = (pos === 'tl' || pos === 'tr') ? (by + padY + sz) : (by + bh - padY);
        } else if (rotAngle === 270) {
          tx = (pos === 'tl' || pos === 'tr') ? (bx + bw - padX - sz) : (bx + padX);
          ty = (pos === 'bl' || pos === 'tl') ? (by + bh - padY) : (by + padY + tw);
        }
        if (rotAngle === 0) {
          page.drawRectangle({
            x: tx - 4, y: ty - 3, width: tw + 8, height: sz + 6,
            color: rgb(1, 1, 1), opacity: 0.82,
          });
        }
        page.drawText(label, { x: tx, y: ty, size: sz, font: fontMono, color: rgb(0.06, 0.09, 0.16), rotate: degrees(rotAngle) });
      }
    });

    return await pdfDoc.save();
  }

  async function buildBooklet2UpPdfBytes(srcBytes) {
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, rgb } = root.PDFLib;
    const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
    if (srcDoc.isEncrypted) throw new Error('Encrypted PDF cannot be imposed without unlocking first');
    const count = srcDoc.getPageCount();
    if (!count) throw new Error('Source PDF has no pages');

    const outDoc = await PDFDocument.create();
    const srcPages = srcDoc.getPages();
    const cropBoxes = srcPages.map((p) => {
      const b = (typeof p.getCropBox === 'function' ? p.getCropBox() : null) || p.getMediaBox();
      return { left: b.x || 0, bottom: b.y || 0, right: (b.x || 0) + b.width, top: (b.y || 0) + b.height };
    });
    const embedded = await outDoc.embedPages(srcPages, cropBoxes);
    const pairs = C.computeBooklet2UpOrder(count);

    const SHEET_W = 842, SHEET_H = 595, MARGIN = 18;
    const SLOT_W = (SHEET_W - MARGIN * 3) / 2;
    const SLOT_H = SHEET_H - MARGIN * 2;

    for (const [leftIdx, rightIdx] of pairs) {
      const sheet = outDoc.addPage([SHEET_W, SHEET_H]);
      // Fold center line
      sheet.drawLine({
        start: { x: SHEET_W / 2, y: MARGIN },
        end: { x: SHEET_W / 2, y: SHEET_H - MARGIN },
        thickness: 0.5,
        color: rgb(0.82, 0.85, 0.9),
      });

      const drawSlot = (pageIdx, slotX) => {
        if (pageIdx === null || !embedded[pageIdx]) return;
        const ep = embedded[pageIdx];
        const sc = Math.min(SLOT_W / Math.max(1, ep.width), SLOT_H / Math.max(1, ep.height));
        const dw = ep.width * sc, dh = ep.height * sc;
        sheet.drawPage(ep, {
          x: slotX + (SLOT_W - dw) / 2,
          y: MARGIN + (SLOT_H - dh) / 2,
          width: dw,
          height: dh,
        });
      };

      drawSlot(leftIdx, MARGIN);
      drawSlot(rightIdx, MARGIN * 2 + SLOT_W);
    }

    return await outDoc.save();
  }

  async function buildHandout4UpPdfBytes(srcBytes) {
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, rgb } = root.PDFLib;
    const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
    if (srcDoc.isEncrypted) throw new Error('Encrypted PDF cannot be imposed without unlocking first');
    const count = srcDoc.getPageCount();
    if (!count) throw new Error('Source PDF has no pages');

    const outDoc = await PDFDocument.create();
    const srcPages = srcDoc.getPages();
    const cropBoxes = srcPages.map((p) => {
      const b = (typeof p.getCropBox === 'function' ? p.getCropBox() : null) || p.getMediaBox();
      return { left: b.x || 0, bottom: b.y || 0, right: (b.x || 0) + b.width, top: (b.y || 0) + b.height };
    });
    const embedded = await outDoc.embedPages(srcPages, cropBoxes);
    const groups = C.compute4UpGroups(count);

    const SHEET_W = 842, SHEET_H = 595, M = 18, GAP = 14;
    const CELL_W = (SHEET_W - M * 2 - GAP) / 2;
    const CELL_H = (SHEET_H - M * 2 - GAP) / 2;
    const coords = [
      [M, M + CELL_H + GAP],
      [M + CELL_W + GAP, M + CELL_H + GAP],
      [M, M],
      [M + CELL_W + GAP, M],
    ];

    for (const grp of groups) {
      const sheet = outDoc.addPage([SHEET_W, SHEET_H]);
      grp.forEach((pIdx, slot) => {
        if (pIdx === null || !embedded[pIdx]) return;
        const [cx, cy] = coords[slot];
        sheet.drawRectangle({
          x: cx, y: cy, width: CELL_W, height: CELL_H,
          borderColor: rgb(0.8, 0.84, 0.89), borderWidth: 0.75,
        });
        const ep = embedded[pIdx];
        const sc = Math.min((CELL_W - 8) / Math.max(1, ep.width), (CELL_H - 8) / Math.max(1, ep.height));
        const dw = ep.width * sc, dh = ep.height * sc;
        sheet.drawPage(ep, {
          x: cx + (CELL_W - dw) / 2,
          y: cy + (CELL_H - dh) / 2,
          width: dw,
          height: dh,
        });
      });
    }
    return await outDoc.save();
  }

  async function buildEnhancedWordPdfBytes(editorEl, title, opts) {
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const PAGE_W = 595, PAGE_H = 842, M = 48, MAX_W = PAGE_W - M * 2;
    let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - M;

    const newPage = () => {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - M;
    };

    const drawLines = (text, fnt, sz, colorRgb, indent, extraGap) => {
      const lines = wrapText(text, fnt, sz, MAX_W - (indent || 0));
      const step = sz * 1.4;
      for (const ln of lines) {
        if (y - step < M) newPage();
        page.drawText(ln, { x: M + (indent || 0), y: y - sz, size: sz, font: fnt, color: colorRgb });
        y -= step;
      }
      y -= (extraGap || 4);
    };

    const children = editorEl ? Array.from(editorEl.children) : [];
    if (!children.length) {
      drawLines(title || 'Document', fontBold, 16, rgb(0.06, 0.09, 0.16), 0, 8);
      if (editorEl && editorEl.innerText) drawLines(editorEl.innerText, fontReg, 11, rgb(0.15, 0.2, 0.28), 0, 6);
    }

    const renderNode = (node) => {
      const tag = node.tagName.toUpperCase();
      if (tag === 'H1') {
        drawLines(node.innerText, fontBold, 18, rgb(0.06, 0.09, 0.16), 0, 8);
      } else if (tag === 'H2') {
        drawLines(node.innerText, fontBold, 14, rgb(0.12, 0.16, 0.24), 0, 6);
      } else if (tag === 'H3') {
        drawLines(node.innerText, fontBold, 12, rgb(0.18, 0.23, 0.32), 0, 4);
      } else if (node.classList && node.classList.contains('s8-callout')) {
        const lines = wrapText(node.innerText, fontReg, 10.5, MAX_W - 22);
        const boxH = Math.max(28, lines.length * 15 + 14);
        if (y - boxH < M) newPage();
        page.drawRectangle({ x: M, y: y - boxH, width: MAX_W, height: boxH, color: rgb(0.94, 0.95, 1) });
        page.drawRectangle({ x: M, y: y - boxH, width: 4, height: boxH, color: rgb(0.31, 0.27, 0.9) });
        let cy = y - 16;
        for (const ln of lines) {
          page.drawText(ln, { x: M + 12, y: cy, size: 10.5, font: fontReg, color: rgb(0.12, 0.16, 0.24) });
          cy -= 15;
        }
        y -= (boxH + 10);
      } else if (tag === 'TABLE') {
        const directRows = (secTag) => {
          const secs = Array.from(node.children).filter((ch) => ch.tagName.toUpperCase() === secTag);
          return secs.reduce((acc, sec) => acc.concat(Array.from(sec.children).filter((ch) => ch.tagName.toUpperCase() === 'TR')), []);
        };
        const theadRows = directRows('THEAD');
        const tbodyRows = directRows('TBODY').concat(Array.from(node.children).filter((ch) => ch.tagName.toUpperCase() === 'TR'));
        const tfootRows = directRows('TFOOT');
        const theadRow = theadRows[0] || null;
        const bodyRows = theadRows.slice(1).concat(tbodyRows, tfootRows);
        const allRows = theadRow ? [theadRow, ...bodyRows] : bodyRows;
        if (!allRows.length) return;
        const cols = Math.max(1, ...allRows.map((tr) => Array.from(tr.children).reduce((acc, c) => acc + Math.max(1, parseInt(c.getAttribute('colspan') || '1', 10)), 0)));
        const colW = MAX_W / cols;

        const measureRow = (tr, isHdr) => {
          const fnt = isHdr ? fontBold : fontReg;
          let maxLines = 1;
          Array.from(tr.children).forEach((cell) => {
            const cs = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10));
            const lines = wrapText(cell.innerText || '', fnt, 9.5, Math.max(16, colW * cs - 8));
            if (lines.length > maxLines) maxLines = lines.length;
          });
          return Math.max(22, maxLines * 13 + 8);
        };

        const drawTableRow = (tr, isHdr) => {
          const rowH = measureRow(tr, isHdr);
          const fnt = isHdr ? fontBold : fontReg;
          let colCursor = 0;
          Array.from(tr.children).forEach((cell) => {
            const cs = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10));
            const cx = M + colCursor * colW;
            const cw = Math.min(MAX_W - colCursor * colW, colW * cs);
            page.drawRectangle({
              x: cx, y: y - rowH, width: cw, height: rowH,
              color: isHdr ? rgb(0.89, 0.91, 0.94) : rgb(1, 1, 1),
              borderColor: rgb(0.65, 0.7, 0.77), borderWidth: 0.6,
            });
            const lines = wrapText(cell.innerText || '', fnt, 9.5, Math.max(16, cw - 8));
            lines.forEach((ln, li) => {
              page.drawText(ln, { x: cx + 4, y: y - 13 - li * 13, size: 9.5, font: fnt, color: rgb(0.06, 0.09, 0.16) });
            });
            colCursor += cs;
          });
          y -= rowH;
        };

        if (y - 44 < M) newPage();
        if (theadRow) drawTableRow(theadRow, true);
        for (const tr of bodyRows) {
          const needed = measureRow(tr, false);
          if (y - needed < M) {
            newPage();
            if (theadRow) drawTableRow(theadRow, true);
          }
          drawTableRow(tr, false);
        }
        y -= 10;
      } else if (tag === 'UL' || tag === 'OL') {
        Array.from(node.children).forEach((li, liIdx) => {
          const pfx = tag === 'OL' ? ((liIdx + 1) + '. ') : '* ';
          drawLines(pfx + li.innerText, fontReg, 11, rgb(0.15, 0.2, 0.28), 14, 2);
        });
        y -= 4;
      } else if (tag === 'DIV' && node.querySelector('table, h1, h2, h3')) {
        Array.from(node.children).forEach(renderNode);
      } else {
        const txt = (node.innerText || '').trim();
        if (txt) drawLines(txt, fontReg, 11, rgb(0.15, 0.2, 0.28), 0, 6);
      }
    };
    children.forEach(renderNode);

    let bytes = await pdfDoc.save();
    if (opts && (opts.watermark || (opts.bates && opts.bates.enabled))) {
      bytes = await applyBatesAndWatermarkToPdfBytes(bytes, opts);
    }
    return bytes;
  }

  root.__sdsV6S8Pdf = {
    toWinAnsi,
    applyBatesAndWatermarkToPdfBytes,
    buildBooklet2UpPdfBytes,
    buildHandout4UpPdfBytes,
    buildEnhancedWordPdfBytes,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S8 Word Academic & Publishing UI Controller ===== */
(function () {
  'use strict';

  const C = window.__sdsV6S8Core;
  const PDF = window.__sdsV6S8Pdf;
  if (!C || !PDF) return;

  const byId = (id) => document.getElementById(id);
  const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  const getEditor = () => byId('s3WordEditor');
  const getWs = () => byId('s3WordWorkspace');

  const CIT_DB = 'sds_s8_citations_v1';
  const CIT_STORE = 'sources';
  let citDbPromise = null;

  function openCitDb() {
    if (citDbPromise) return citDbPromise;
    citDbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(CIT_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(CIT_STORE)) db.createObjectStore(CIT_STORE, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
    return citDbPromise;
  }

  async function loadAllCitations() {
    const db = await openCitDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const req = db.transaction(CIT_STORE, 'readonly').objectStore(CIT_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
  }

  async function saveCitation(src) {
    const db = await openCitDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(CIT_STORE, 'readwrite');
        tx.objectStore(CIT_STORE).put(src);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  async function deleteCitation(id) {
    const db = await openCitDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(CIT_STORE, 'readwrite');
        tx.objectStore(CIT_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  const S = {
    painterStyle: null,
    smartMdEnabled: true,
    rulerActive: false,
    endnotesMode: false,
    citStyle: 'APA',
    citations: [],
    watermark: { text: '', opacity: 0.14 },
  };

  function toast(msg) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === 'function') {
      window.__studioBridge.showToast(msg);
    }
  }

  function activeWordTitle() {
    const ws = window.__sdsWordState;
    const doc = ws && Array.isArray(ws.docs) ? ws.docs.find((d) => d.id === ws.activeDocId) : null;
    return (doc && doc.title) ? doc.title : 'Word Document';
  }

  function flushWord() {
    if (window.__sdsV6S3 && typeof window.__sdsV6S3.flushSave === 'function') {
      window.__sdsV6S3.flushSave();
    }
  }

  let _s8SavedRange = null;
  document.addEventListener('selectionchange', () => {
    const ed = getEditor();
    const sel = window.getSelection();
    if (ed && sel && sel.rangeCount > 0) {
      const r = sel.getRangeAt(0);
      if (ed.contains(r.commonAncestorContainer)) {
        try { _s8SavedRange = r.cloneRange(); } catch (_) {}
      }
    }
  });

  function insertHtmlAtCursor(html) {
    const ed = getEditor();
    if (!ed) return;
    ed.focus();
    const sel = window.getSelection();
    if (sel && (!sel.rangeCount || !ed.contains(sel.getRangeAt(0).commonAncestorContainer)) && _s8SavedRange && ed.contains(_s8SavedRange.commonAncestorContainer)) {
      try { sel.removeAllRanges(); sel.addRange(_s8SavedRange); } catch (_) {}
    }
    if (sel && sel.rangeCount > 0 && ed.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const frag = range.createContextualFragment(html);
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        range.setStartAfter(last);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        try { _s8SavedRange = range.cloneRange(); } catch (_) {}
      }
    } else {
      ed.insertAdjacentHTML('beforeend', html);
    }
    flushWord();
  }

  // ===== 1. Word Format Painter =====
  function toggleFormatPainter() {
    const btn = byId('s8FormatPainterBtn');
    if (S.painterStyle) {
      S.painterStyle = null;
      btn?.classList.remove('bg-indigo-100', 'text-indigo-800', 'border-indigo-400');
      return;
    }
    const sel = window.getSelection();
    const ed = getEditor();
    if (!sel || !sel.rangeCount || !ed || !ed.contains(sel.anchorNode)) {
      toast('Select source text in Word first');
      return;
    }
    const node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
    if (!node) return;
    const cs = window.getComputedStyle(node);
    S.painterStyle = {
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      textDecoration: cs.textDecorationLine || cs.textDecoration,
      color: cs.color,
      backgroundColor: cs.backgroundColor,
    };
    btn?.classList.add('bg-indigo-100', 'text-indigo-800', 'border-indigo-400');
    toast('Format copied — select target text to apply');
  }

  function applyPainterOnMouseUp() {
    if (!S.painterStyle) return;
    const sel = window.getSelection();
    const ed = getEditor();
    if (!sel || sel.isCollapsed || !sel.rangeCount || !ed || !ed.contains(sel.anchorNode)) return;
    const range = sel.getRangeAt(0);
    if (!ed.contains(range.commonAncestorContainer)) return;
    const st = S.painterStyle;
    const styleSpan = (sp) => {
      sp.style.fontFamily = st.fontFamily;
      sp.style.fontSize = st.fontSize;
      sp.style.fontWeight = st.fontWeight;
      sp.style.fontStyle = st.fontStyle;
      if (st.textDecoration && st.textDecoration !== 'none') sp.style.textDecoration = st.textDecoration;
      sp.style.color = st.color;
      if (st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent') {
        sp.style.backgroundColor = st.backgroundColor;
      }
    };
    try {
      const sameBlock = range.startContainer === range.endContainer;
      if (sameBlock) {
        const sp = document.createElement('span');
        styleSpan(sp);
        sp.appendChild(range.extractContents());
        range.insertNode(sp);
      } else {
        const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let cur;
        while ((cur = walker.nextNode())) {
          if (cur.textContent && range.intersectsNode(cur)) textNodes.push(cur);
        }
        textNodes.forEach((tn) => {
          const r = document.createRange();
          r.selectNodeContents(tn);
          if (tn === range.startContainer) r.setStart(tn, range.startOffset);
          if (tn === range.endContainer) r.setEnd(tn, range.endOffset);
          if (!r.collapsed) {
            const sp = document.createElement('span');
            styleSpan(sp);
            sp.appendChild(r.extractContents());
            r.insertNode(sp);
          }
        });
      }
    } catch (_) {}
    S.painterStyle = null;
    byId('s8FormatPainterBtn')?.classList.remove('bg-indigo-100', 'text-indigo-800', 'border-indigo-400');
    flushWord();
    toast('Format applied');
  }

  // ===== 2. Inline Markdown & Smart Quotes on Space / Enter =====
  function handleSmartInlineTyping(ev) {
    if (!S.smartMdEnabled) return;
    if (ev.key !== ' ' && ev.key !== 'Enter') return;
    const sel = window.getSelection();
    const ed = getEditor();
    if (!sel || !sel.isCollapsed || !sel.rangeCount || !ed || !ed.contains(sel.anchorNode)) return;
    const node = sel.anchorNode;
    if (node.nodeType !== 3) return;
    const text = node.textContent || '';
    const offset = sel.anchorOffset;
    const before = text.slice(0, offset);
    const after = text.slice(offset);

    // Check inline markdown patterns right before caret
    const mdMatch = before.match(/(.*?)(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*\s][^*]*\*)$/);
    if (mdMatch) {
      ev.preventDefault();
      const prefix = C.applySmartQuotes(mdMatch[1]);
      const tokenHtml = C.inlineMarkdownToHtml(mdMatch[2]);
      const parent = node.parentNode;
      if (!parent) return;
      const frag = document.createDocumentFragment();
      if (prefix) frag.appendChild(document.createTextNode(prefix));
      const tmp = document.createRange().createContextualFragment(tokenHtml);
      frag.appendChild(tmp);
      let caretTarget = null;
      if (ev.key === ' ') {
        caretTarget = document.createTextNode('\u00A0');
        frag.appendChild(caretTarget);
      } else {
        caretTarget = document.createElement('br');
        frag.appendChild(caretTarget);
      }
      if (after) frag.appendChild(document.createTextNode(after));
      parent.replaceChild(frag, node);
      if (caretTarget) {
        const r = document.createRange();
        if (caretTarget.nodeType === 3) r.setStart(caretTarget, caretTarget.textContent.length);
        else r.setStartAfter(caretTarget);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
      }
      flushWord();
      return;
    }

    // Smart quotes / em-dash conversion on text node
    const quoted = C.applySmartQuotes(before);
    if (quoted !== before) {
      node.textContent = quoted + after;
      const r = document.createRange();
      r.setStart(node, quoted.length);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  }

  // ===== 3. Table Power: Merge, Split, =SUM Formulas, Repeating thead =====
  function getActiveTableCell() {
    const sel = window.getSelection();
    const ed = getEditor();
    if (!sel || !sel.rangeCount || !ed || !ed.contains(sel.anchorNode)) return null;
    const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
    return el ? el.closest('td, th') : null;
  }

  function mergeCellRight() {
    const cell = getActiveTableCell();
    if (!cell || !cell.nextElementSibling) { toast('Place cursor in a table cell with a right neighbor'); return; }
    const next = cell.nextElementSibling;
    const rs1 = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10));
    const rs2 = Math.max(1, parseInt(next.getAttribute('rowspan') || '1', 10));
    if (rs1 !== rs2) { toast('Right neighbor has mismatched row span'); return; }
    const cs1 = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10));
    const cs2 = Math.max(1, parseInt(next.getAttribute('colspan') || '1', 10));
    cell.setAttribute('colspan', String(cs1 + cs2));
    if (next.innerText.trim()) cell.innerHTML += ' ' + next.innerHTML;
    next.remove();
    flushWord();
    toast('Merged cell right');
  }

  function buildTableVisualGrid(tbl) {
    const rows = Array.from(tbl.querySelectorAll('tr')).filter((tr) => tr.closest('table') === tbl);
    const grid = [];
    const posMap = new Map();
    rows.forEach((tr, r) => {
      if (!grid[r]) grid[r] = [];
      let col = 0;
      Array.from(tr.children).forEach((cell) => {
        while (grid[r][col]) col++;
        const cs = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10));
        const rs = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10));
        posMap.set(cell, { r, c: col, rs, cs });
        for (let rr = r; rr < r + rs; rr++) {
          if (!grid[rr]) grid[rr] = [];
          for (let cc = col; cc < col + cs; cc++) grid[rr][cc] = cell;
        }
        col += cs;
      });
    });
    return { rows, grid, posMap };
  }

  function mergeCellDown() {
    const cell = getActiveTableCell();
    const tbl = cell ? cell.closest('table') : null;
    if (!cell || !tbl) { toast('Place cursor inside a table cell'); return; }
    const { grid, posMap } = buildTableVisualGrid(tbl);
    const info = posMap.get(cell);
    if (!info) return;
    const targetRow = info.r + info.rs;
    const below = grid[targetRow] ? grid[targetRow][info.c] : null;
    if (!below || below === cell) { toast('No aligned cell below'); return; }
    const bInfo = posMap.get(below);
    if (!bInfo || bInfo.c !== info.c || bInfo.cs !== info.cs) {
      toast('Cell below has mismatched column span');
      return;
    }
    cell.setAttribute('rowspan', String(info.rs + bInfo.rs));
    if (below.innerText.trim()) cell.innerHTML += '<br>' + below.innerHTML;
    below.remove();
    flushWord();
    toast('Merged cell down');
  }

  function splitActiveCell() {
    const cell = getActiveTableCell();
    const tbl = cell ? cell.closest('table') : null;
    if (!cell || !tbl) { toast('Place cursor inside a merged cell'); return; }
    const { rows, grid, posMap } = buildTableVisualGrid(tbl);
    const info = posMap.get(cell);
    if (!info || (info.cs <= 1 && info.rs <= 1)) { toast('Cell is not merged'); return; }
    cell.removeAttribute('colspan');
    cell.removeAttribute('rowspan');
    const tag = cell.tagName.toLowerCase();
    for (let i = 1; i < info.cs; i++) {
      const nc = document.createElement(tag);
      nc.innerHTML = '&nbsp;';
      cell.insertAdjacentElement('afterend', nc);
    }
    for (let rr = info.r + 1; rr < info.r + info.rs; rr++) {
      const tr = rows[rr];
      if (!tr) continue;
      // Find first DOM cell in row rr whose visual column > info.c + info.cs - 1
      let refNode = null;
      for (const ch of Array.from(tr.children)) {
        const ci = posMap.get(ch);
        if (ci && ci.c >= info.c + info.cs) { refNode = ch; break; }
      }
      for (let i = 0; i < info.cs; i++) {
        const nc = document.createElement('td');
        nc.innerHTML = '&nbsp;';
        if (refNode) tr.insertBefore(nc, refNode);
        else tr.appendChild(nc);
      }
    }
    flushWord();
    toast('Cell split');
  }

  function recalcAllWordTableFormulas() {
    const ed = getEditor();
    if (!ed) return 0;
    let updated = 0;
    ed.querySelectorAll('table').forEach((tbl) => {
      const { grid, posMap } = buildTableVisualGrid(tbl);
      const matrix = grid.map((row) => (row || []).map((c) => (c ? c.innerText.trim() : '')));
      posMap.forEach((info, cell) => {
        let expr = cell.getAttribute('data-s8-formula') || '';
        const raw = cell.innerText.trim();
        if (raw.startsWith('=')) {
          expr = raw;
          cell.setAttribute('data-s8-formula', expr);
        }
        if (expr && expr.startsWith('=')) {
          const val = C.evaluateWordTableFormula(expr, matrix, info.r, info.c);
          cell.textContent = val;
          if (matrix[info.r]) matrix[info.r][info.c] = val;
          updated++;
        }
      });
    });
    if (updated) flushWord();
    return updated;
  }

  function insertTableSumAbove() {
    const cell = getActiveTableCell();
    if (!cell) { toast('Place cursor inside a table cell first'); return; }
    cell.setAttribute('data-s8-formula', '=SUM(ABOVE)');
    cell.textContent = '=SUM(ABOVE)';
    const n = recalcAllWordTableFormulas();
    toast('Evaluated ' + n + ' table formula(s)');
  }

  function promoteRepeatingThead() {
    const cell = getActiveTableCell();
    const tbl = cell ? cell.closest('table') : null;
    if (!tbl) { toast('Place cursor inside a table first'); return; }
    if (tbl.querySelector('thead')) { toast('Table already has repeating <thead>'); return; }
    const firstRow = tbl.querySelector('tr');
    if (!firstRow) return;
    const thead = document.createElement('thead');
    const newTr = document.createElement('tr');
    Array.from(firstRow.children).forEach((c) => {
      const th = document.createElement('th');
      Array.from(c.attributes).forEach((a) => th.setAttribute(a.name, a.value));
      th.innerHTML = c.innerHTML;
      newTr.appendChild(th);
    });
    thead.appendChild(newTr);
    firstRow.remove();
    tbl.insertBefore(thead, tbl.firstChild);
    flushWord();
    toast('Row 1 promoted to repeating <thead>');
  }

  // ===== 4. Auto-TOC, Footnotes/Endnotes, Captions & LOF/LOT =====
  function insertOrRefreshToc() {
    const ed = getEditor();
    if (!ed) return;
    const headings = Array.from(ed.querySelectorAll('h1, h2, h3')).filter((h) => !h.closest('.s8-toc-box'));
    if (!headings.length) { toast('Add H1–H3 headings first'); return; }
    const items = headings.map((h, idx) => {
      const hid = 's8-hd-' + (idx + 1);
      h.setAttribute('id', hid);
      const cls = h.tagName === 'H1' ? 's8-toc-l1' : (h.tagName === 'H2' ? 's8-toc-l2' : 's8-toc-l3');
      return '<div class="' + cls + '"><a href="#' + hid + '">' + C.escHtml(h.innerText.trim()) + '</a></div>';
    }).join('');
    const html = '<div class="s8-toc-box" data-s8-block="toc"><strong>Table of Contents</strong>' + items + '</div>';
    const existing = ed.querySelector('[data-s8-block="toc"]');
    if (existing) existing.outerHTML = html;
    else ed.insertAdjacentHTML('afterbegin', html);
    flushWord();
    toast('Auto-TOC updated (' + headings.length + ' headings)');
  }

  function renumberFootnotes() {
    const ed = getEditor();
    if (!ed) return;
    const refs = Array.from(ed.querySelectorAll('sup.s8-fn-ref'));
    const box = ed.querySelector('[data-s8-block="footnotes"]');
    const items = box ? Array.from(box.querySelectorAll('[data-s8-fn-item]')) : [];
    const itemMap = {};
    items.forEach((it) => { itemMap[it.getAttribute('data-s8-fn-item')] = it; });

    const seenIds = new Set();
    refs.forEach((sup, idx) => {
      const n = idx + 1;
      const fid = sup.getAttribute('data-s8-fn-id');
      sup.textContent = '[' + n + ']';
      if (fid && itemMap[fid]) {
        seenIds.add(fid);
        const numSpan = itemMap[fid].querySelector('.s8-fn-num');
        if (numSpan) numSpan.textContent = '[' + n + '] ';
        if (box) box.appendChild(itemMap[fid]); // enforce body order
      }
    });
    // Prune orphaned footnote items whose inline marker was deleted
    items.forEach((it) => {
      const fid = it.getAttribute('data-s8-fn-item');
      if (!seenIds.has(fid)) it.remove();
    });
    if (box && !seenIds.size) box.remove();
  }

  async function insertFootnote() {
    const ed = getEditor();
    if (!ed) return;
    const _sel = window.getSelection();
    const _savedRange = (_sel && _sel.rangeCount > 0 && ed.contains(_sel.anchorNode)) ? _sel.getRangeAt(0).cloneRange() : null;
    const noteText = (window.__sdsDialog && typeof window.__sdsDialog.prompt === 'function')
      ? await window.__sdsDialog.prompt('Enter footnote text:', '')
      : null;
    if (noteText === null || !noteText.trim()) return;
    if (_savedRange && _sel) { ed.focus(); _sel.removeAllRanges(); _sel.addRange(_savedRange); }
    const fid = 'fn_' + Date.now().toString(36);
    insertHtmlAtCursor('<sup class="s8-fn-ref" data-s8-fn-id="' + fid + '">[1]</sup>');
    let box = ed.querySelector('[data-s8-block="footnotes"]');
    if (!box) {
      const title = S.endnotesMode ? 'Endnotes' : 'Footnotes';
      ed.insertAdjacentHTML('beforeend', '<div class="s8-footnotes-box" data-s8-block="footnotes"><strong data-s8-fn-heading="1">' + title + '</strong></div>');
      box = ed.querySelector('[data-s8-block="footnotes"]');
    }
    box.insertAdjacentHTML('beforeend', '<div class="s8-fn-item" data-s8-fn-item="' + fid + '"><span class="s8-fn-num">[1] </span>' + C.escHtml(noteText.trim()) + '</div>');
    renumberFootnotes();
    flushWord();
    toast('Footnote inserted & numbered');
  }

  function toggleFootnotesEndnotes() {
    const ed = getEditor();
    if (!ed) return;
    S.endnotesMode = !S.endnotesMode;
    const box = ed.querySelector('[data-s8-block="footnotes"]');
    if (box) {
      const hd = box.querySelector('[data-s8-fn-heading]');
      if (hd) hd.textContent = S.endnotesMode ? 'Endnotes' : 'Footnotes';
      ed.appendChild(box);
      flushWord();
    }
    toast('Switched to ' + (S.endnotesMode ? 'Endnotes' : 'Footnotes') + ' mode');
  }

  async function insertCaption(kind) {
    const ed = getEditor();
    if (!ed) return;
    const existing = ed.querySelectorAll('[data-s8-caption="' + kind + '"]').length;
    const label = (kind === 'figure' ? 'Figure ' : 'Table ') + (existing + 1);
    const _sel = window.getSelection();
    const _savedRange = (_sel && _sel.rangeCount > 0 && ed.contains(_sel.anchorNode)) ? _sel.getRangeAt(0).cloneRange() : null;
    const desc = (window.__sdsDialog && typeof window.__sdsDialog.prompt === 'function')
      ? await window.__sdsDialog.prompt('Caption description for ' + label + ':', '')
      : null;
    if (desc === null) return;
    if (_savedRange && _sel) { ed.focus(); _sel.removeAllRanges(); _sel.addRange(_savedRange); }
    const cid = 's8-cap-' + kind + '-' + (existing + 1);
    insertHtmlAtCursor('<p id="' + cid + '" class="s8-caption" data-s8-caption="' + kind + '"><strong>' + label + ':</strong> ' + C.escHtml(desc.trim() || 'Description') + '</p>');
    toast(label + ' caption added');
  }

  function insertLofLot() {
    const ed = getEditor();
    if (!ed) return;
    const figs = Array.from(ed.querySelectorAll('[data-s8-caption="figure"]'));
    const tbls = Array.from(ed.querySelectorAll('[data-s8-caption="table"]'));
    if (!figs.length && !tbls.length) { toast('Insert Figure or Table captions first'); return; }
    let html = '<div class="s8-lof-box" data-s8-block="loflot">';
    if (figs.length) {
      html += '<strong>List of Figures</strong>' + figs.map((f, i) => {
        const id = f.id || ('s8-cap-fig-' + (i + 1));
        f.id = id;
        return '<div style="font-size:12px;margin:2px 0;"><a href="#' + C.escHtml(id) + '" style="color:#4338ca;text-decoration:none;">' + C.escHtml(f.innerText.trim()) + '</a></div>';
      }).join('');
    }
    if (tbls.length) {
      html += '<strong style="display:block;margin-top:8px;">List of Tables</strong>' + tbls.map((t, i) => {
        const id = t.id || ('s8-cap-tbl-' + (i + 1));
        t.id = id;
        return '<div style="font-size:12px;margin:2px 0;"><a href="#' + C.escHtml(id) + '" style="color:#4338ca;text-decoration:none;">' + C.escHtml(t.innerText.trim()) + '</a></div>';
      }).join('');
    }
    html += '</div>';
    const existing = ed.querySelector('[data-s8-block="loflot"]');
    if (existing) existing.outerHTML = html;
    else ed.insertAdjacentHTML('afterbegin', html);
    flushWord();
    toast('List of Figures/Tables updated');
  }

  // ===== 5. Offline Citations & Auto-Bibliography =====
  async function renderCitationsModal() {
    S.citations = await loadAllCitations();
    const list = byId('s8CitList');
    if (!list) return;
    list.innerHTML = '';
    if (!S.citations.length) {
      list.innerHTML = '<div class="text-xs text-slate-400 italic p-2">No saved sources yet. Add one above.</div>';
      return;
    }
    S.citations.forEach((src, idx) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white text-xs';
      const info = document.createElement('div');
      info.className = 'min-w-0 flex-1 truncate';
      info.textContent = C.formatBibliographyEntry(src, S.citStyle, idx + 1);
      const btns = document.createElement('div');
      btns.className = 'flex gap-1 shrink-0';
      const citeBtn = document.createElement('button');
      citeBtn.type = 'button'; citeBtn.className = 's3-rbtn bg-indigo-50 text-indigo-700 border-indigo-200';
      citeBtn.textContent = 'Cite';
      citeBtn.onclick = () => {
        const txt = C.formatInTextCitation(src, S.citStyle, idx + 1);
        byId('s8CitationsModal')?.classList.add('hidden');
        insertHtmlAtCursor('<span data-s8-cite="' + C.escHtml(src.id) + '">' + C.escHtml(txt) + '</span> ');
        toast('Inserted ' + S.citStyle + ' citation');
      };
      const delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.className = 's3-rbtn text-rose-600';
      delBtn.textContent = '✕';
      delBtn.onclick = async () => { await deleteCitation(src.id); renderCitationsModal(); };
      btns.append(citeBtn, delBtn);
      row.append(info, btns);
      list.appendChild(row);
    });
  }

  async function insertOrRefreshBibliography() {
    const ed = getEditor();
    if (!ed) return;
    S.citations = await loadAllCitations();
    if (!S.citations.length) { toast('Add at least one citation source first'); return; }
    const entries = S.citations.map((src, idx) => (
      '<p class="s8-bib-entry">' +
      C.escHtml(C.formatBibliographyEntry(src, S.citStyle, idx + 1)) + '</p>'
    )).join('');
    const html = '<div class="s8-bib-box" data-s8-block="bibliography"><strong>References (' + C.escHtml(S.citStyle) + ')</strong>' + entries + '</div>';
    const existing = ed.querySelector('[data-s8-block="bibliography"]');
    if (existing) existing.outerHTML = html;
    else ed.insertAdjacentHTML('beforeend', html);
    flushWord();
    byId('s8CitationsModal')?.classList.add('hidden');
    toast('Bibliography updated (' + S.citations.length + ' sources)');
  }

  // ===== 6. Reading Ruler & Watermark Preview =====
  function hideReadingRuler() {
    S.rulerActive = false;
    byId('s8ReadingRuler')?.classList.add('hidden');
    byId('s8RulerToggleBtn')?.classList.remove('bg-indigo-100');
  }

  function toggleReadingRuler() {
    S.rulerActive = !S.rulerActive;
    byId('s8ReadingRuler')?.classList.toggle('hidden', !S.rulerActive);
    byId('s8RulerToggleBtn')?.classList.toggle('bg-indigo-100', S.rulerActive);
  }

  window.addEventListener('pointermove', (e) => {
    if (!S.rulerActive || !document.body.classList.contains('s3-word-mode')) return;
    const r = byId('s8ReadingRuler');
    if (r) r.style.top = Math.max(48, e.clientY - 22) + 'px';
  });

  function ensureWatermarkOverlay() {
    const ed = getEditor();
    const host = ed ? ed.parentElement : null;
    if (!host) return null;
    host.style.position = 'relative';
    let ov = byId('s8WatermarkOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 's8WatermarkOverlay';
      ov.className = 'hidden';
      ov.innerHTML = '<div id="s8WatermarkText"></div>';
      host.appendChild(ov);
    }
    return ov;
  }

  function applyWatermarkPreview() {
    const ov = ensureWatermarkOverlay();
    const txtEl = byId('s8WatermarkText');
    if (!ov || !txtEl) return;
    if (S.watermark.text) {
      txtEl.textContent = S.watermark.text;
      txtEl.style.opacity = String(S.watermark.opacity || 0.14);
      ov.classList.remove('hidden');
    } else {
      ov.classList.add('hidden');
    }
  }

  // ===== 7. Publishing: Bates, Booklet 2-Up, 4-Up Handout =====
  async function openBytesInPdfStudio(bytes, filename) {
    if (window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === 'function') {
      const file = new File([bytes], filename, { type: 'application/pdf' });
      await window.__studioBridge.addUploadedPdfFiles([file], true);
      window.__sdsV6S3?.setWorkspaceMode('pdf');
    } else {
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = filename; window.__sdsClickAnchor(a);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }

  function readBatesConfig() {
    return {
      enabled: true,
      prefix: byId('s8BatesPrefix')?.value || 'SDS-',
      start: Number(byId('s8BatesStart')?.value) || 1,
      pad: Number(byId('s8BatesPad')?.value) || 6,
      position: byId('s8BatesPos')?.value || 'br',
    };
  }

  async function getImpositionSourceBytes() {
    const src = byId('s8ImposeSource')?.value || 'word';
    if (src === 'pdf') {
      const br = window.__studioBridge;
      const active = br?.state?.uploadedFiles?.find((f) => f.id === br.state.activeFileId) || br?.state?.uploadedFiles?.[0];
      if (!active) throw new Error('No active PDF loaded in PDF Studio');
      return await br.buildBytesForUploadedEntry(active);
    }
    const ed = getEditor();
    if (!ed) throw new Error('Word editor unavailable');
    return await PDF.buildEnhancedWordPdfBytes(ed, activeWordTitle(), {
      watermark: S.watermark.text ? S.watermark : null,
    });
  }

  // ===== 8. Wire Events =====
  bind('s8FormatPainterBtn', toggleFormatPainter);
  bind('s8RulerToggleBtn', toggleReadingRuler);
  bind('s8AcademicMenuBtn', () => byId('s8AcademicModal')?.classList.remove('hidden'));
  bind('s8AcadCloseBtn', () => byId('s8AcademicModal')?.classList.add('hidden'));
  bind('s8PublishMenuBtn', () => byId('s8PublishModal')?.classList.remove('hidden'));
  bind('s8PubCloseBtn', () => byId('s8PublishModal')?.classList.add('hidden'));

  const ed = getEditor();
  if (ed) {
    ed.addEventListener('mouseup', applyPainterOnMouseUp);
    ed.addEventListener('keydown', handleSmartInlineTyping);
    let fnSyncTimer = null;
    ed.addEventListener('input', () => {
      if (ed.querySelector('[data-s8-formula]')) {
        clearTimeout(ed._s8TblRecalcTimer);
        ed._s8TblRecalcTimer = setTimeout(() => { try { recalcAllWordTableFormulas(); } catch (_) {} }, 120);
      }
      if (!ed.querySelector('[data-s8-block="footnotes"]')) return;
      clearTimeout(fnSyncTimer);
      fnSyncTimer = setTimeout(renumberFootnotes, 250);
    });
  }

  // Academic modal actions
  bind('s8InsertTocBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); insertOrRefreshToc(); });
  bind('s8InsertFnBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); insertFootnote(); });
  bind('s8ToggleEndnotesBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); toggleFootnotesEndnotes(); });
  bind('s8InsertFigCapBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); insertCaption('figure'); });
  bind('s8InsertTblCapBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); insertCaption('table'); });
  bind('s8InsertLofLotBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); insertLofLot(); });
  bind('s8OpenCitationsBtn', () => {
    byId('s8AcademicModal')?.classList.add('hidden');
    byId('s8CitationsModal')?.classList.remove('hidden');
    renderCitationsModal();
  });

  if (byId('s8ColsSelect')) byId('s8ColsSelect').addEventListener('change', (e) => {
    const editor = getEditor();
    if (editor) editor.setAttribute('data-s8-cols', e.target.value);
    toast('Layout set to ' + e.target.value + ' column(s)');
  });
  if (byId('s8CalloutSelect')) byId('s8CalloutSelect').addEventListener('change', (e) => {
    const kind = e.target.value; e.target.value = '';
    if (!kind) return;
    byId('s8AcademicModal')?.classList.add('hidden');
    const title = kind.charAt(0).toUpperCase() + kind.slice(1);
    insertHtmlAtCursor('<div class="s8-callout" data-s8-callout="' + C.escHtml(kind) + '"><strong>' + C.escHtml(title) + ':</strong> Write callout content here.</div><p><br></p>');
  });
  bind('s8FloatFrameBtn', () => {
    byId('s8AcademicModal')?.classList.add('hidden');
    insertHtmlAtCursor('<div class="s8-float-frame" data-s8-block="frame"><strong>Sidebar Note</strong><br>Editable floating text frame.</div>');
  });
  bind('s8LetterheadBtn', () => {
    byId('s8AcademicModal')?.classList.add('hidden');
    const editor = getEditor();
    if (!editor) return;
    editor.insertAdjacentHTML('afterbegin', '<div class="s8-letterhead" data-s8-block="letterhead"><div><strong>ORGANIZATION NAME</strong><br><span style="font-size:12px;color:#475569;">Department · Address · Contact</span></div><div style="text-align:right;font-size:12px;color:#475569;">Ref: #2026<br>Date: ' + new Date().toLocaleDateString() + '</div></div>');
    flushWord();
    toast('Letterhead inserted');
  });
  if (byId('s8StampSelect')) byId('s8StampSelect').addEventListener('change', (e) => {
    const val = e.target.value; e.target.value = '';
    if (!val) return;
    byId('s8AcademicModal')?.classList.add('hidden');
    insertHtmlAtCursor('<span class="s8-stamp" data-s8-stamp="' + C.escHtml(val) + '">' + C.escHtml(val) + '</span> ');
  });

  bind('s8TblMergeRightBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); mergeCellRight(); });
  bind('s8TblMergeDownBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); mergeCellDown(); });
  bind('s8TblSplitBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); splitActiveCell(); });
  bind('s8TblFormulaBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); insertTableSumAbove(); });
  bind('s8TblRecalcBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); toast('Recalculated ' + recalcAllWordTableFormulas() + ' formula(s)'); });
  bind('s8TblTheadBtn', () => { byId('s8AcademicModal')?.classList.add('hidden'); promoteRepeatingThead(); });

  bind('s8LineNumsBtn', () => {
    const editor = getEditor(); if (!editor) return;
    const on = editor.getAttribute('data-s8-linenums') === 'on';
    editor.setAttribute('data-s8-linenums', on ? 'off' : 'on');
    toast('Margin line numbers ' + (on ? 'OFF' : 'ON'));
  });
  bind('s8SmartMdBtn', () => {
    S.smartMdEnabled = !S.smartMdEnabled;
    const b = byId('s8SmartMdBtn');
    if (b) b.textContent = 'Inline MD + Quotes: ' + (S.smartMdEnabled ? 'ON' : 'OFF');
  });
  if (byId('s8ProfileSelect')) byId('s8ProfileSelect').addEventListener('change', (e) => {
    const ws = getWs();
    if (ws) ws.setAttribute('data-s8-profile', e.target.value);
    toast('Profile: ' + e.target.value);
  });
  bind('s8StatsBtn', () => {
    byId('s8AcademicModal')?.classList.add('hidden');
    const editor = getEditor();
    const txt = editor ? (editor.innerText || '') : '';
    const stats = C.computeReadabilityStats(txt, {
      footnotes: editor ? editor.querySelectorAll('sup.s8-fn-ref').length : 0,
      citations: editor ? editor.querySelectorAll('[data-s8-cite]').length : 0,
      figures: editor ? editor.querySelectorAll('[data-s8-caption="figure"]').length : 0,
      tables: editor ? editor.querySelectorAll('table').length : 0,
    });
    const body = byId('s8StatsBody');
    if (body) {
      body.innerHTML = [
        '<div><strong>Words:</strong> ' + stats.words + ' · <strong>Sentences:</strong> ' + stats.sentences + '</div>',
        '<div><strong>Reading Time:</strong> ~' + stats.readMins + ' min</div>',
        '<div><strong>Flesch-Kincaid Grade Level:</strong> ' + stats.fkGrade + '</div>',
        '<div><strong>Flesch Reading Ease:</strong> ' + stats.fkEase + ' / 100</div>',
        '<div class="pt-2 border-t border-slate-200"><strong>Footnotes:</strong> ' + stats.footnotes + ' · <strong>Citations:</strong> ' + stats.citations + ' · <strong>Figures:</strong> ' + stats.figures + ' · <strong>Tables:</strong> ' + stats.tables + '</div>',
      ].join('');
    }
    byId('s8StatsModal')?.classList.remove('hidden');
  });
  bind('s8StatsCloseBtn', () => byId('s8StatsModal')?.classList.add('hidden'));

  // Citations modal events
  bind('s8CitCloseBtn', () => byId('s8CitationsModal')?.classList.add('hidden'));
  if (byId('s8CitStyleSelect')) byId('s8CitStyleSelect').addEventListener('change', (e) => {
    S.citStyle = e.target.value;
    renderCitationsModal();
  });
  bind('s8CitAddBtn', async () => {
    const author = byId('s8CitAuthor')?.value.trim() || '';
    const year = byId('s8CitYear')?.value.trim() || '';
    const title = byId('s8CitTitle')?.value.trim() || '';
    const venue = byId('s8CitVenue')?.value.trim() || '';
    const url = byId('s8CitUrl')?.value.trim() || '';
    if (!title) { toast('Enter a work title'); return; }
    await saveCitation({ id: 'cit_' + Date.now().toString(36), author, year, title, venue, url });
    ['s8CitAuthor', 's8CitYear', 's8CitTitle', 's8CitVenue', 's8CitUrl'].forEach((id) => { const el = byId(id); if (el) el.value = ''; });
    renderCitationsModal();
    toast('Source saved offline');
  });
  bind('s8InsertBibBtn', insertOrRefreshBibliography);

  // Publish modal events
  bind('s8WmApplyBtn', () => {
    S.watermark.text = (byId('s8WmTextInput')?.value || '').trim();
    S.watermark.opacity = Number(byId('s8WmOpacityInput')?.value) || 0.14;
    applyWatermarkPreview();
    toast(S.watermark.text ? ('Watermark set: ' + S.watermark.text) : 'Watermark cleared');
  });
  bind('s8WmClearBtn', () => {
    S.watermark.text = '';
    if (byId('s8WmTextInput')) byId('s8WmTextInput').value = '';
    applyWatermarkPreview();
    toast('Watermark cleared');
  });
  bind('s8BatesWordPdfBtn', async () => {
    try {
      const bytes = await PDF.buildEnhancedWordPdfBytes(getEditor(), activeWordTitle(), {
        watermark: S.watermark.text ? S.watermark : null,
        bates: readBatesConfig(),
      });
      byId('s8PublishModal')?.classList.add('hidden');
      await openBytesInPdfStudio(bytes, activeWordTitle().replace(/[^\w\- ]+/g, '_') + '_Bates.pdf');
      toast('Exported Word PDF with Bates numbering');
    } catch (err) { toast('Export failed: ' + err.message); }
  });
  bind('s8BatesActivePdfBtn', async () => {
    try {
      const br = window.__studioBridge;
      const active = br?.state?.uploadedFiles?.find((f) => f.id === br.state.activeFileId) || br?.state?.uploadedFiles?.[0];
      if (!active) { toast('Open a PDF in PDF Studio first'); return; }
      const raw = await br.buildBytesForUploadedEntry(active);
      const stamped = await PDF.applyBatesAndWatermarkToPdfBytes(raw, {
        watermark: S.watermark.text ? S.watermark : null,
        bates: readBatesConfig(),
      });
      byId('s8PublishModal')?.classList.add('hidden');
      await openBytesInPdfStudio(stamped, (active.name || 'document').replace(/\.pdf$/i, '') + '_Bates.pdf');
      toast('Applied Bates numbering to PDF');
    } catch (err) { toast('Bates failed: ' + err.message); }
  });
  bind('s8Booklet2UpBtn', async () => {
    try {
      const srcBytes = await getImpositionSourceBytes();
      const out = await PDF.buildBooklet2UpPdfBytes(srcBytes);
      byId('s8PublishModal')?.classList.add('hidden');
      await openBytesInPdfStudio(out, 'Booklet_2Up.pdf');
      toast('Built 2-Up Saddle-Stitch Booklet PDF');
    } catch (err) { toast('2-Up failed: ' + err.message); }
  });
  bind('s8Handout4UpBtn', async () => {
    try {
      const srcBytes = await getImpositionSourceBytes();
      const out = await PDF.buildHandout4UpPdfBytes(srcBytes);
      byId('s8PublishModal')?.classList.add('hidden');
      await openBytesInPdfStudio(out, 'Handout_4Up.pdf');
      toast('Built 4-Up Handout PDF');
    } catch (err) { toast('4-Up failed: ' + err.message); }
  });

  // Intercept 3 Academic presets in #s3WordTemplateSelect
  if (byId('s3WordTemplateSelect')) {
    byId('s3WordTemplateSelect').addEventListener('change', async (e) => {
      const val = e.target.value;
      if (val === 'research' || val === 'legal_brief' || val === 'lab_report') {
        e.stopImmediatePropagation();
        const html = C.getAcademicPresetHtml(val);
        const titles = { research: 'Research Paper', legal_brief: 'Legal Brief', lab_report: 'Lab Report' };
        if (window.__sdsV6S3 && typeof window.__sdsV6S3.createAndOpenDoc === 'function') {
          await window.__sdsV6S3.createAndOpenDoc(titles[val] || 'Academic Doc', html);
        } else {
          const editor = getEditor();
          if (editor && html) editor.innerHTML = html;
        }
        const editor = getEditor();
        if (editor) editor.setAttribute('data-s8-linenums', val === 'legal_brief' ? 'on' : 'off');
        recalcAllWordTableFormulas();
        flushWord();
        toast('Created academic preset: ' + (titles[val] || val));
        e.target.value = '';
      }
    }, true);
  }

  // Register 6 Ctrl+K Commands
  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Word: Insert / Refresh Auto-TOC', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); insertOrRefreshToc(); } },
    { label: 'Word: Insert Auto-Numbered Footnote', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); insertFootnote(); } },
    { label: 'Word: Open Offline Citations & Bibliography', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); byId('s8CitationsModal')?.classList.remove('hidden'); renderCitationsModal(); } },
    { label: 'Word: Toggle Reading Ruler', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); toggleReadingRuler(); } },
    { label: 'Publish: 2-Up / 4-Up Booklet Imposition PDF', run: () => { byId('s8PublishModal')?.classList.remove('hidden'); } },
    { label: 'Publish: Apply Bates Numbering & Watermark', run: () => { byId('s8PublishModal')?.classList.remove('hidden'); } },
  ]);

  window.__sdsV6S8 = {
    version: 'v6.0-S8-B8',
    core: C,
    pdf: PDF,
    insertOrRefreshToc,
    insertFootnote,
    renumberFootnotes,
    recalcAllWordTableFormulas,
    toggleReadingRuler,
    hideReadingRuler,
  };
})();
;

/* --- [block 18] id="s9ReviewScript" --- */
;
/* ===== v6 Sprint S9 Word Review, Diff, Mail Merge, X-Cut & AcroForm Pure Core (B9 Hardened) ===== */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===== 1. Two-Document Word-Level LCS Visual Diff =====
  function tokenizeForDiff(text) {
    const raw = String(text || '').replace(/\r\n/g, '\n');
    if (!raw.trim()) return [];
    const tokens = raw.match(/\S+|\s+/g) || [];
    if (tokens.length > 1400) {
      return raw.split('\n').map((l, i, arr) => i < arr.length - 1 ? (l + '\n') : l);
    }
    return tokens;
  }

  function computeWordDiff(textA, textB) {
    const a = tokenizeForDiff(textA);
    const b = tokenizeForDiff(textB);
    const m = a.length, n = b.length;

    let start = 0;
    while (start < m && start < n && a[start] === b[start]) start++;
    let endA = m - 1, endB = n - 1;
    while (endA >= start && endB >= start && a[endA] === b[endB]) { endA--; endB--; }

    const midA = a.slice(start, endA + 1);
    const midB = b.slice(start, endB + 1);
    const ma = midA.length, mb = midB.length;

    const ops = [];
    for (let i = 0; i < start; i++) ops.push({ type: 'eq', text: a[i] });

    if (ma * mb > 400000) {
      if (ma) ops.push({ type: 'del', text: midA.join('') });
      if (mb) ops.push({ type: 'add', text: midB.join('') });
    } else {
      const dp = Array.from({ length: ma + 1 }, () => new Uint32Array(mb + 1));
      for (let i = ma - 1; i >= 0; i--) {
        for (let j = mb - 1; j >= 0; j--) {
          if (midA[i] === midB[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
          else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
      let i = 0, j = 0;
      while (i < ma && j < mb) {
        if (midA[i] === midB[j]) { ops.push({ type: 'eq', text: midA[i] }); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ type: 'del', text: midA[i] }); i++; }
        else { ops.push({ type: 'add', text: midB[j] }); j++; }
      }
      while (i < ma) ops.push({ type: 'del', text: midA[i++] });
      while (j < mb) ops.push({ type: 'add', text: midB[j++] });
    }

    for (let i = endA + 1; i < m; i++) ops.push({ type: 'eq', text: a[i] });

    let added = 0, removed = 0, unchanged = 0;
    ops.forEach((op) => {
      const words = (op.text.match(/\S+/g) || []).length;
      if (op.type === 'add') added += words;
      else if (op.type === 'del') removed += words;
      else unchanged += words;
    });
    return { ops, added, removed, unchanged };
  }

  function renderDiffHtml(diff) {
    return (diff.ops || []).map((op) => {
      const safe = escHtml(op.text);
      if (op.type === 'add') return '<ins class="s9-diff-add">' + safe + '</ins>';
      if (op.type === 'del') return '<del class="s9-diff-del">' + safe + '</del>';
      return safe;
    }).join('');
  }

  // ===== 2. Reorderable Outline Section Grouping & Hierarchical Subtree Move (B9-5) =====
  function groupOutlineSections(nodesMeta) {
    // nodesMeta: [{ idx, tag, text, isPinnedFooter }] (supports #TEXT and Element nodes)
    const sections = [];
    const leading = [];
    const trailingPinned = [];
    let cur = null;

    const levelOf = (tag) => (tag === 'H1' ? 1 : (tag === 'H2' ? 2 : (tag === 'H3' ? 3 : 0)));

    for (const item of (nodesMeta || [])) {
      if (item.isPinnedFooter) {
        trailingPinned.push(item.idx);
        continue;
      }
      const lvl = levelOf(item.tag);
      if (lvl > 0) {
        cur = {
          headingIdx: item.idx,
          level: lvl,
          title: item.text || ('Heading ' + (sections.length + 1)),
          indices: [item.idx],
          words: (String(item.text || '').match(/\S+/g) || []).length,
        };
        sections.push(cur);
      } else if (cur) {
        cur.indices.push(item.idx);
        cur.words += (String(item.text || '').match(/\S+/g) || []).length;
      } else {
        leading.push(item.idx);
      }
    }
    return { leading, sections, trailingPinned };
  }

  function computeSectionMoveOrder(grouped, fromIdx, delta) {
    const secs = (grouped && grouped.sections) ? grouped.sections.slice() : [];
    if (fromIdx < 0 || fromIdx >= secs.length || !delta) return null;
    const baseLevel = secs[fromIdx].level;
    // Collect the heading plus all immediately following descendant headings (level > baseLevel)
    let spanEnd = fromIdx + 1;
    while (spanEnd < secs.length && secs[spanEnd].level > baseLevel) {
      spanEnd++;
    }
    const blockLen = spanEnd - fromIdx;

    if (delta < 0) {
      if (fromIdx === 0) return null;
      // Find the start of the preceding sibling/peer block (walk up over any deeper children of that peer)
      let targetIdx = fromIdx - 1;
      while (targetIdx > 0 && secs[targetIdx].level > baseLevel) {
        targetIdx--;
      }
      const moved = secs.splice(fromIdx, blockLen);
      secs.splice(targetIdx, 0, ...moved);
    } else {
      if (spanEnd >= secs.length) return null;
      // Find the end of the next sibling/peer block
      const nextLevel = secs[spanEnd].level;
      let nextEnd = spanEnd + 1;
      while (nextEnd < secs.length && secs[nextEnd].level > Math.min(baseLevel, nextLevel)) {
        nextEnd++;
      }
      const moved = secs.splice(fromIdx, blockLen);
      secs.splice(nextEnd - blockLen, 0, ...moved);
    }

    const flat = [];
    (grouped.leading || []).forEach((i) => flat.push(i));
    secs.forEach((s) => s.indices.forEach((i) => flat.push(i)));
    (grouped.trailingPinned || []).forEach((i) => flat.push(i));
    return flat;
  }

  // ===== 3. Mail Merge CSV Parser & Safe Substitution (B9-8 Hardened Filename) =====
  function parseCsvRowsForMerge(csvText) {
    const raw = String(csvText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n+$/, '');
    if (!raw.trim()) return { headers: [], rows: [] };
    const matrix = [];
    let row = [], field = '', inQ = false;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (inQ) {
        if (ch === '"' && raw[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') inQ = false;
        else field += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { row.push(field); field = ''; }
        else if (ch === '\n') { row.push(field); matrix.push(row); row = []; field = ''; }
        else field += ch;
      }
    }
    row.push(field);
    matrix.push(row);
    const headers = (matrix[0] || []).map((h, i) => String(h || '').trim() || ('Col' + (i + 1)));
    const rows = matrix.slice(1).filter((r) => r.some((c) => String(c || '').trim() !== '')).map((r) => {
      const rec = {};
      headers.forEach((h, i) => { rec[h] = r[i] == null ? '' : String(r[i]); });
      return rec;
    });
    return { headers, rows };
  }

  function renderMailMergeTemplate(templateText, record) {
    const rec = record || {};
    const lowerMap = {};
    Object.keys(rec).forEach((k) => { lowerMap[k.toLowerCase()] = rec[k]; });
    return String(templateText || '').replace(/\r\n/g, '\n').replace(/\{\{\s*([^}]+?)\s*\}\}/g, (full, key) => {
      const k = key.trim();
      if (Object.prototype.hasOwnProperty.call(rec, k)) return String(rec[k]);
      const lk = k.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(lowerMap, lk)) return String(lowerMap[lk]);
      return full;
    });
  }

  function sanitizeMergeFilename(pattern, record, rowIdx, usedNames) {
    const filled = renderMailMergeTemplate(pattern || 'Merged_{{Row}}.pdf', Object.assign({ Row: String(rowIdx + 1) }, record || {}));
    let base = filled.replace(/\.pdf$/i, '');
    base = base
      .replace(/[\\/:*?"<>|\x00-\x1F]+/g, '_')
      .replace(/\s+/g, '_')
      .replace(/\.{2,}/g, '_')
      .replace(/^[\._]+|[\._]+$/g, '')
      .trim();
    if (!base) base = 'Record_' + (rowIdx + 1);
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(base)) {
      base = '_' + base;
    }
    const safe = base + '.pdf';
    if (usedNames) {
      let cand = safe, n = 2;
      while (usedNames.has(cand.toLowerCase())) { cand = base + '_' + (n++) + '.pdf'; }
      usedNames.add(cand.toLowerCase());
      return cand;
    }
    return safe;
  }

  // ===== 4. Multi-Column Recursive XY-Cut PDF Text Reordering (B9-6: 2/3/N Cols + Mid-Page Headers) =====
  function xCutReorderPdfItems(items, pageWidth) {
    const clean = (items || []).filter((it) => it && String(it.str || '').trim().length > 0).map((it) => ({
      str: String(it.str),
      x: Number(it.x) || 0,
      y: Number(it.y) || 0,
      w: Math.max(4, Number(it.w) || 20),
      h: Math.max(6, Number(it.h) || 12),
    }));
    if (!clean.length) return [];
    const pw = Math.max(200, Number(pageWidth) || 612);

    const groupLines = (arr) => {
      const sorted = arr.slice().sort((a, b) => (Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x));
      const lines = [];
      for (const it of sorted) {
        const last = lines[lines.length - 1];
        if (last && Math.abs(last.y - it.y) <= 5) {
          last.items.push(it);
        } else {
          lines.push({ y: it.y, items: [it] });
        }
      }
      return lines.map((ln) => {
        ln.items.sort((a, b) => a.x - b.x);
        return ln.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();
      }).filter(Boolean);
    };

    // Detect clean vertical whitespace gutters within a Y-band (supports 2, 3, or N columns)
    const splitColumnsInBand = (bandItems) => {
      if (bandItems.length < 4) return [bandItems];
      // Merge horizontal intervals of all items in the band
      const intervals = bandItems.map((it) => [it.x, it.x + it.w]).sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const iv of intervals) {
        const last = merged[merged.length - 1];
        if (last && iv[0] <= last[1] + 6) {
          if (iv[1] > last[1]) last[1] = iv[1];
        } else {
          merged.push([iv[0], iv[1]]);
        }
      }
      if (merged.length < 2) return [bandItems];

      // Partition items into horizontal column buckets
      const buckets = merged.map(() => []);
      for (const it of bandItems) {
        const cx = it.x + it.w / 2;
        let bi = merged.findIndex((iv) => cx >= iv[0] - 4 && cx <= iv[1] + 4);
        if (bi < 0) bi = 0;
        buckets[bi].push(it);
      }

      // Verify genuine multi-column vertical overlap across at least 2 buckets
      const nonEmpty = buckets.filter((b) => b.length >= 2);
      if (nonEmpty.length < 2) return [bandItems];
      let hasOverlap = false;
      const yBounds = (arr) => {
        let mn = Infinity, mx = -Infinity;
        for (let k = 0; k < arr.length; k++) { const y = arr[k].y; if (y < mn) mn = y; if (y > mx) mx = y; }
        return [mn, mx];
      };
      for (let i = 0; i < nonEmpty.length - 1; i++) {
        const [minA, maxA] = yBounds(nonEmpty[i]);
        const [minB, maxB] = yBounds(nonEmpty[i + 1]);
        const ov = Math.min(maxA, maxB) - Math.max(minA, minB);
        if (ov > 18) { hasOverlap = true; break; }
      }
      if (!hasOverlap) return [bandItems];
      return buckets.filter((b) => b.length > 0);
    };

    // Step 1: Identify full-width spanning items (w > 45% of pageWidth) that act as horizontal Y-band dividers
    const fullItems = clean.filter((it) => it.w > pw * 0.45);
    const colCandidates = clean.filter((it) => it.w <= pw * 0.45);

    if (!fullItems.length) {
      const cols = splitColumnsInBand(clean);
      return cols.reduce((acc, col) => acc.concat(groupLines(col)), []);
    }

    // Group full-width items into horizontal divider rows sorted top-to-bottom (descending Y)
    const fullSorted = fullItems.slice().sort((a, b) => b.y - a.y);
    const dividers = [];
    for (const it of fullSorted) {
      const last = dividers[dividers.length - 1];
      if (last && Math.abs(last.y - it.y) <= 8) {
        last.items.push(it);
      } else {
        dividers.push({ y: it.y, items: [it] });
      }
    }

    // Slice colCandidates into Y-bands above, between, and below each full-width divider
    const result = [];
    let upperY = Infinity;
    for (const div of dividers) {
      const band = colCandidates.filter((it) => it.y <= upperY && it.y > div.y);
      if (band.length) {
        const cols = splitColumnsInBand(band);
        cols.forEach((col) => result.push(...groupLines(col)));
      }
      result.push(...groupLines(div.items));
      upperY = div.y;
    }
    const bottomBand = colCandidates.filter((it) => it.y <= upperY);
    if (bottomBand.length) {
      const cols = splitColumnsInBand(bottomBand);
      cols.forEach((col) => result.push(...groupLines(col)));
    }
    return result;
  }

  // ===== 5. Fillable AcroForm Token Parser (Guaranteed Unique Field Names) =====
  function parseWordFormTokens(lineText, usedNames) {
    const seen = usedNames || new Set();
    const uniq = (base) => {
      const cleanBase = String(base || 'field').replace(/[^a-zA-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'field';
      let name = cleanBase, n = 2;
      while (seen.has(name)) name = cleanBase + '_' + (n++);
      seen.add(name);
      return name;
    };

    const parts = [];
    const rx = /(\[\s*[xX ]?\s*\]|\{\{\s*field:([^}]+)\}\}|\{\{\s*dropdown:([^}]+)\}\}|_{4,})/g;
    let lastIdx = 0, m;
    const raw = String(lineText || '');
    while ((m = rx.exec(raw)) !== null) {
      if (m.index > lastIdx) parts.push({ kind: 'text', text: raw.slice(lastIdx, m.index) });
      const tok = m[0];
      if (tok.startsWith('[')) {
        parts.push({ kind: 'checkbox', name: uniq('checkbox'), checked: /x/i.test(tok) });
      } else if (m[2]) {
        parts.push({ kind: 'textfield', name: uniq(m[2].trim()), label: m[2].trim() });
      } else if (m[3]) {
        const opts = m[3].split('|').map((s) => s.trim()).filter(Boolean);
        parts.push({ kind: 'dropdown', name: uniq('dropdown'), options: opts.length ? opts : ['Option 1', 'Option 2'] });
      } else {
        parts.push({ kind: 'textfield', name: uniq('blank'), label: '' });
      }
      lastIdx = rx.lastIndex;
    }
    if (lastIdx < raw.length) parts.push({ kind: 'text', text: raw.slice(lastIdx) });
    return parts;
  }

  // ===== 6. Custom Spellcheck Allow-List Scanner =====
  const COMMON_WORDS = new Set([
    'the','be','to','of','and','a','in','that','have','i','it','for','not','on','with','he','as','you','do','at',
    'this','but','his','by','from','they','we','say','her','she','or','an','will','my','one','all','would','there',
    'their','what','so','up','out','if','about','who','get','which','go','me','when','make','can','like','time','no',
    'just','him','know','take','into','year','your','good','some','could','them','see','other','than','then','now',
    'look','only','come','its','over','think','also','back','after','use','two','how','our','work','first','well',
    'way','even','new','want','because','any','these','give','day','most','us','is','are','was','were','been','has',
    'had','more','very','each','such','may','must','should','document','table','section','page','figure','notes','summary',
  ]);

  function scanUnknownWords(text, allowSet) {
    const allow = allowSet || new Set();
    const tokens = String(text || '').match(/[A-Za-z][A-Za-z0-9'-]{2,}/g) || [];
    const seen = new Set();
    const flagged = [];
    for (const tok of tokens) {
      const low = tok.toLowerCase();
      if (seen.has(low) || COMMON_WORDS.has(low) || allow.has(low)) continue;
      if (/^[A-Z0-9]{2,}$/.test(tok) || /[a-z][A-Z]/.test(tok) || tok.includes('-') || tok.length >= 10) {
        seen.add(low);
        flagged.push(tok);
        if (flagged.length >= 40) break;
      }
    }
    return flagged;
  }

  // ===== 7. OpenXML .docx Lossless Audit Scorecard =====
  function runOpenXmlLosslessAudit(stats) {
    const s = stats || {};
    const checks = [
      { label: 'Headings (H1–H3)', count: s.headings || 0, status: 'pass', note: 'Mapped to native Word Heading styles' },
      { label: 'Tables', count: s.tables || 0, status: s.hasMergedCells ? 'warn' : 'pass', note: s.hasMergedCells ? 'Merged cells (colspan/rowspan) flatten to basic grid in lightweight .docx' : 'Native OOXML w:tbl structure' },
      { label: 'Table Formulas', count: s.formulas || 0, status: 'pass', note: 'Evaluated cached values preserved in cells' },
      { label: 'Footnotes / Endnotes', count: s.footnotes || 0, status: 'pass', note: 'Preserved in synchronized notes block' },
      { label: 'Margin Comments', count: s.comments || 0, status: s.comments ? 'warn' : 'pass', note: s.comments ? 'Exported as inline annotated review notes' : 'No active comments' },
      { label: 'Embedded Images', count: s.images || 0, status: 'pass', note: 'Raster PNG/JPEG embedded in word/media/' },
      { label: 'Callouts & Stamps', count: s.callouts || 0, status: 'pass', note: 'Preserved as bordered paragraph blocks' },
    ];
    const warnings = checks.filter((c) => c.status === 'warn').length;
    return { checks, warnings, score: Math.max(70, 100 - warnings * 10) };
  }

  root.__sdsV6S9Core = {
    escHtml,
    computeWordDiff,
    renderDiffHtml,
    groupOutlineSections,
    computeSectionMoveOrder,
    parseCsvRowsForMerge,
    renderMailMergeTemplate,
    sanitizeMergeFilename,
    xCutReorderPdfItems,
    parseWordFormTokens,
    scanUnknownWords,
    runOpenXmlLosslessAudit,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S9 AcroForm Generator, Mail Merge Batch .zip & Multi-Column X-Cut PDF (B9 Hardened) ===== */
(function (root) {
  'use strict';

  const C = root.__sdsV6S9Core;

  function toWinAnsi(str) {
    return String(str == null ? '' : str)
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2022/g, '*')
      .replace(/\u20B9/g, 'Rs.')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
  }

  function wrapLines(text, font, size, maxW) {
    const out = [];
    toWinAnsi(text).split('\n').forEach((para) => {
      if (!para.trim()) { out.push(''); return; }
      const words = para.split(/\s+/);
      let line = '';
      words.forEach((w) => {
        const cand = line ? (line + ' ' + w) : w;
        if (font.widthOfTextAtSize(cand, size) <= maxW || !line) line = cand;
        else { out.push(line); line = w; }
      });
      if (line) out.push(line);
    });
    return out;
  }

  // B9-2: Explicit DOM block-boundary walker (never relies on detached clone.innerText)
  const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'BLOCKQUOTE', 'PRE', 'HR', 'SECTION', 'ARTICLE']);

  function extractLinesFromDom(rootEl) {
    if (!rootEl) return [];
    const lines = [];
    let cur = '';
    const flush = () => {
      lines.push(cur.replace(/[ \t]+/g, ' ').trim());
      cur = '';
    };
    const walk = (node) => {
      if (!node) return;
      if (node.nodeType === 3) {
        cur += String(node.nodeValue || '').replace(/\r\n/g, '\n').replace(/\n/g, ' ');
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = String(node.tagName || '').toUpperCase();
      if (tag === 'BR') { flush(); return; }
      if (tag === 'INPUT' && String(node.type || '').toLowerCase() === 'checkbox') {
        cur += node.checked ? '[x] ' : '[ ] ';
        return;
      }
      const isBlock = BLOCK_TAGS.has(tag);
      if (isBlock && cur.trim()) flush();
      const children = node.childNodes || [];
      for (let i = 0; i < children.length; i++) walk(children[i]);
      if (isBlock && cur.trim()) flush();
    };
    walk(rootEl);
    if (cur.trim()) flush();
    return lines;
  }

  async function buildFillableAcroFormPdfBytes(editorEl, title) {
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const form = pdfDoc.getForm();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const PAGE_W = 595, PAGE_H = 842, M = 48, MAX_W = PAGE_W - M * 2;
    let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - M;
    const usedNames = new Set();
    let fieldCount = 0;

    const ensureSpace = (h) => {
      if (y - h < M) {
        page = pdfDoc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - M;
      }
    };

    const rawLines = extractLinesFromDom(editorEl);
    if (!rawLines.length || !rawLines.join('').trim()) {
      rawLines.push(title || 'Fillable Form');
      rawLines.push('Name: {{field:FullName}}');
      rawLines.push('[ ] I agree to the terms');
    }

    for (const line of rawLines) {
      if (!line.trim()) { y -= 10; continue; }
      const tokens = C.parseWordFormTokens(line, usedNames);
      const hasInteractive = tokens.some((t) => t.kind !== 'text');

      if (!hasInteractive) {
        const wrapped = wrapLines(line, fontReg, 11, MAX_W);
        for (const wln of wrapped) {
          ensureSpace(16);
          page.drawText(wln, { x: M, y: y - 11, size: 11, font: fontReg, color: rgb(0.08, 0.11, 0.18) });
          y -= 16;
        }
        continue;
      }

      ensureSpace(24);
      let curX = M;
      for (const tok of tokens) {
        if (tok.kind === 'text') {
          // B9-3: Word-wrap long text tokens on mixed text+field lines so text never clips past right margin
          const words = toWinAnsi(tok.text).split(/(\s+)/).filter((w) => w.length > 0);
          let chunk = '';
          const drawChunk = (txt) => {
            if (!txt) return;
            const tw = fontReg.widthOfTextAtSize(txt, 11);
            if (curX + tw > PAGE_W - M && curX > M) {
              y -= 20; ensureSpace(24); curX = M;
            }
            page.drawText(txt, { x: curX, y: y - 14, size: 11, font: fontReg, color: rgb(0.08, 0.11, 0.18) });
            curX += tw;
          };
          for (const w of words) {
            const cand = chunk + w;
            const avail = Math.max(40, PAGE_W - M - curX);
            if (fontReg.widthOfTextAtSize(cand, 11) <= avail) {
              chunk = cand;
            } else {
              if (chunk.trim()) {
                drawChunk(chunk);
                y -= 20; ensureSpace(24); curX = M;
                chunk = w.replace(/^\s+/, '');
              } else {
                if (curX > M) { y -= 20; ensureSpace(24); curX = M; }
                chunk = w.replace(/^\s+/, '');
              }
            }
          }
          if (chunk) drawChunk(chunk);
          curX += 2;
        } else if (tok.kind === 'checkbox') {
          if (curX + 18 > PAGE_W - M) { y -= 22; ensureSpace(24); curX = M; }
          const cb = form.createCheckBox(tok.name);
          cb.addToPage(page, { x: curX, y: y - 16, width: 13, height: 13 });
          if (tok.checked) cb.check();
          curX += 18;
          fieldCount++;
        } else if (tok.kind === 'textfield') {
          const fw = Math.min(180, Math.max(90, PAGE_W - M - curX));
          if (curX + fw > PAGE_W - M) { y -= 24; ensureSpace(24); curX = M; }
          const tf = form.createTextField(tok.name);
          tf.addToPage(page, { x: curX, y: y - 18, width: fw, height: 17 });
          curX += fw + 6;
          fieldCount++;
        } else if (tok.kind === 'dropdown') {
          const dw = Math.min(160, Math.max(95, PAGE_W - M - curX));
          if (curX + dw > PAGE_W - M) { y -= 24; ensureSpace(24); curX = M; }
          const dd = form.createDropdown(tok.name);
          dd.addOptions(tok.options.map(toWinAnsi));
          dd.addToPage(page, { x: curX, y: y - 18, width: dw, height: 17 });
          curX += dw + 6;
          fieldCount++;
        }
      }
      y -= 24;
    }

    const bytes = await pdfDoc.save();
    return { bytes, fieldCount };
  }

  async function buildSingleTextPdfBytes(title, bodyText) {
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const PAGE_W = 595, PAGE_H = 842, M = 48;
    let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - M;
    if (title) {
      page.drawText(toWinAnsi(title), { x: M, y: y - 16, size: 16, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
      y -= 28;
    }
    const lines = wrapLines(bodyText, fontReg, 11, PAGE_W - M * 2);
    for (const ln of lines) {
      if (y - 16 < M) { page = pdfDoc.addPage([PAGE_W, PAGE_H]); y = PAGE_H - M; }
      page.drawText(ln, { x: M, y: y - 11, size: 11, font: fontReg, color: rgb(0.12, 0.16, 0.24) });
      y -= 16;
    }
    return await pdfDoc.save();
  }

  async function buildMailMergeBatchZipBlob(templateText, records, filenamePattern, docTitle) {
    if (!root.PDFLib || typeof JSZip === 'undefined') throw new Error('PDFLib or JSZip unavailable');
    const cleanTpl = String(templateText || '').replace(/\r\n/g, '\n');
    if (!cleanTpl.trim()) throw new Error('Template text is empty');
    const capped = (records || []).slice(0, 200);
    if (!capped.length) throw new Error('No records to merge');
    const zip = new JSZip();
    const usedNames = new Set();

    for (let i = 0; i < capped.length; i++) {
      const rec = capped[i];
      const mergedText = C.renderMailMergeTemplate(cleanTpl, rec);
      const bytes = await buildSingleTextPdfBytes(C.renderMailMergeTemplate(docTitle || '', rec), mergedText);
      const fname = C.sanitizeMergeFilename(filenamePattern, rec, i, usedNames);
      zip.file(fname, bytes);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    return { blob, count: capped.length };
  }

  async function extractMultiColumnPdfToWordHtml(pdfBytes) {
    if (!root.pdfjsLib) throw new Error('PDF.js unavailable');
    let pdf;
    try {
      const loadingTask = root.pdfjsLib.getDocument({ data: pdfBytes.slice ? pdfBytes.slice(0) : pdfBytes });
      pdf = await loadingTask.promise;
    } catch (err) {
      if (err && (err.name === 'PasswordException' || /password/i.test(String(err.message || '')))) {
        throw new Error('This PDF is password-protected. Unlock it in PDF Studio first.');
      }
      throw err;
    }
    const htmlParts = [];
    const maxPages = Math.min(pdf.numPages, 60);

    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1.0 });
      const tc = await page.getTextContent();
      const items = (tc.items || []).map((it) => {
        const tx = it.transform || [1, 0, 0, 1, 0, 0];
        const fontSize = Math.max(6, Math.hypot(tx[0] || 0, tx[1] || 0) || it.height || 12);
        return {
          str: it.str || '',
          x: tx[4] || 0,
          y: tx[5] || 0,
          w: Math.max(4, it.width || (String(it.str || '').length * fontSize * 0.5)),
          h: fontSize,
        };
      });
      const lines = C.xCutReorderPdfItems(items, vp.width);
      htmlParts.push('<h2>Page ' + p + '</h2>');
      if (lines.length) {
        lines.forEach((ln) => htmlParts.push('<p>' + C.escHtml(ln) + '</p>'));
      } else {
        htmlParts.push('<p><em>(No extractable text layer on this page)</em></p>');
      }
    }
    return htmlParts.join('');
  }

  root.__sdsV6S9Pdf = {
    toWinAnsi,
    extractLinesFromDom,
    buildFillableAcroFormPdfBytes,
    buildMailMergeBatchZipBlob,
    extractMultiColumnPdfToWordHtml,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S9 Word Review, Diff, Mail Merge & AcroForm UI Controller (B9 Hardened) ===== */
(function () {
  'use strict';

  const C = window.__sdsV6S9Core;
  const PDF = window.__sdsV6S9Pdf;
  if (!C || !PDF) return;

  const byId = (id) => document.getElementById(id);
  const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  const getEditor = () => byId('s3WordEditor');
  const getWs = () => byId('s3WordWorkspace');

  const ALLOW_DB = 'sds_s9_allowlist_v1';
  const ALLOW_STORE = 'words';
  let allowDbPromise = null;

  function openAllowDb() {
    if (allowDbPromise) return allowDbPromise;
    allowDbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(ALLOW_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(ALLOW_STORE)) db.createObjectStore(ALLOW_STORE, { keyPath: 'word' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
    return allowDbPromise;
  }

  async function loadAllowWords() {
    const db = await openAllowDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const req = db.transaction(ALLOW_STORE, 'readonly').objectStore(ALLOW_STORE).getAll();
        req.onsuccess = () => resolve((req.result || []).map((r) => r.word));
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
  }

  async function saveAllowWord(word) {
    const db = await openAllowDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(ALLOW_STORE, 'readwrite');
        tx.objectStore(ALLOW_STORE).put({ word: word.toLowerCase(), label: word });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  async function deleteAllowWord(word) {
    const db = await openAllowDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(ALLOW_STORE, 'readwrite');
        tx.objectStore(ALLOW_STORE).delete(word.toLowerCase());
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  const S = {
    comments: {},
    draftView: false,
    localFileHandle: null,
    backupTimer: null,
    mergeHeaders: [],
    mergeRows: [],
    mergePreviewIdx: 0,
    lastDiffHtml: '',
  };

  function toast(msg) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === 'function') {
      window.__studioBridge.showToast(msg);
    }
  }

  function flushWord() {
    window.__sdsV6S3?.flushSave?.();
    scheduleLocalBackup();
  }

  function activeWordTitle() {
    const ws = window.__sdsWordState;
    const doc = ws && Array.isArray(ws.docs) ? ws.docs.find((d) => d.id === ws.activeDocId) : null;
    return (doc && doc.title) ? doc.title : 'Word Document';
  }

  function insertAtCursor(html) {
    const ed = getEditor();
    if (!ed) return;
    ed.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const frag = range.createContextualFragment(html);
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        range.setStartAfter(last);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else {
      ed.insertAdjacentHTML('beforeend', html);
    }
    flushWord();
  }

  async function openBytesInPdfStudio(bytes, filename) {
    if (window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === 'function') {
      const file = new File([bytes], filename, { type: 'application/pdf' });
      await window.__studioBridge.addUploadedPdfFiles([file], true);
      window.__sdsV6S3?.setWorkspaceMode('pdf');
    } else {
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = filename; window.__sdsClickAnchor(a);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }

  // ===== 1. Margin Comments (B9-4 Safe Cross-Block Wrapping + B9-9 Delegated Click) =====
  function syncCommentsFromDom() {
    const ed = getEditor();
    if (!ed) return [];
    const marks = Array.from(ed.querySelectorAll('mark.s9-comment-mark[data-s9-comment-id]'));
    const byCid = new Map();
    marks.forEach((m) => {
      const id = m.getAttribute('data-s9-comment-id');
      if (!S.comments[id]) {
        S.comments[id] = {
          id,
          author: m.getAttribute('data-s9-author') || 'Reviewer',
          text: m.getAttribute('data-s9-note') || '',
          time: m.getAttribute('data-s9-time') || '',
          resolved: m.getAttribute('data-s9-resolved') === 'true',
        };
      }
      if (!byCid.has(id)) {
        byCid.set(id, { marks: [m], meta: S.comments[id] });
      } else {
        byCid.get(id).marks.push(m);
      }
    });
    return Array.from(byCid.values());
  }

  function renderCommentsModal() {
    const list = byId('s9ComList');
    if (!list) return;
    const entries = syncCommentsFromDom();
    list.innerHTML = '';
    if (!entries.length) {
      list.innerHTML = '<div class="text-xs text-slate-400 italic p-2">No margin comments yet. Select text in Word and add a comment above.</div>';
      return;
    }
    entries.forEach(({ marks, meta }) => {
      const firstMark = marks[0];
      const card = document.createElement('div');
      card.className = 'p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1 text-xs';
      const hdr = document.createElement('div');
      hdr.className = 'flex items-center justify-between gap-2';
      hdr.innerHTML = '<strong>' + C.escHtml(meta.author) + '</strong><span class="text-[10px] text-slate-400">' + C.escHtml(meta.time) + '</span>';
      const quote = document.createElement('div');
      quote.className = 'text-[11px] italic text-slate-500 truncate';
      const qTxt = marks.map((m) => (m.textContent || '').trim()).join(' ').trim();
      quote.textContent = '"' + qTxt.slice(0, 80) + '"';
      const body = document.createElement('div');
      body.className = meta.resolved ? 'line-through text-slate-400' : 'text-slate-800';
      body.textContent = meta.text;
      const acts = document.createElement('div');
      acts.className = 'flex gap-1.5 pt-1';

      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button'; jumpBtn.className = 's3-rbtn'; jumpBtn.textContent = 'Jump';
      jumpBtn.onclick = () => { byId('s9CommentsModal')?.classList.add('hidden'); firstMark.scrollIntoView({ behavior: 'smooth', block: 'center' }); };

      const resBtn = document.createElement('button');
      resBtn.type = 'button'; resBtn.className = 's3-rbtn'; resBtn.textContent = meta.resolved ? 'Reopen' : 'Resolve';
      resBtn.onclick = () => {
        meta.resolved = !meta.resolved;
        marks.forEach((m) => m.setAttribute('data-s9-resolved', String(meta.resolved)));
        flushWord(); renderCommentsModal();
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.className = 's3-rbtn text-rose-600'; delBtn.textContent = 'Delete';
      delBtn.onclick = () => {
        marks.forEach((m) => {
          const parent = m.parentNode;
          if (parent) {
            while (m.firstChild) parent.insertBefore(m.firstChild, m);
            m.remove();
          }
        });
        delete S.comments[meta.id];
        flushWord(); renderCommentsModal();
      };
      acts.append(jumpBtn, resBtn, delBtn);
      card.append(hdr, quote, body, acts);
      list.appendChild(card);
    });
  }

  function makeCommentMark(cid, author, txt, time) {
    const mark = document.createElement('mark');
    mark.className = 's9-comment-mark';
    mark.setAttribute('data-s9-comment-id', cid);
    mark.setAttribute('data-s9-author', author);
    mark.setAttribute('data-s9-note', txt);
    mark.setAttribute('data-s9-time', time);
    mark.setAttribute('data-s9-resolved', 'false');
    return mark;
  }

  function wrapRangeTextNodesWithComment(range, ed, cid, author, txt, time) {
    const rootNode = range.commonAncestorContainer.nodeType === 3
      ? range.commonAncestorContainer.parentNode
      : range.commonAncestorContainer;
    if (!rootNode || !ed.contains(rootNode)) return false;

    const textNodes = [];
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.nodeValue.trim()) continue;
      if (range.intersectsNode(n)) textNodes.push(n);
    }
    if (!textNodes.length) return false;

    let wrappedCount = 0;
    textNodes.forEach((tn) => {
      let target = tn;
      let startOff = (tn === range.startContainer) ? range.startOffset : 0;
      let endOff = (tn === range.endContainer) ? range.endOffset : tn.nodeValue.length;
      if (endOff <= startOff) return;
      if (endOff < target.nodeValue.length) target.splitText(endOff);
      if (startOff > 0) target = target.splitText(startOff);
      const mark = makeCommentMark(cid, author, txt, time);
      target.parentNode.insertBefore(mark, target);
      mark.appendChild(target);
      wrappedCount++;
    });
    return wrappedCount > 0;
  }

  function addMarginComment() {
    const ed = getEditor();
    const txt = (byId('s9ComTextInput')?.value || '').trim();
    const author = (byId('s9ComAuthorInput')?.value || 'Reviewer').trim();
    if (!ed || !txt) { toast('Enter a comment first'); return; }
    const cid = 'cm_' + Date.now().toString(36);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const sel = window.getSelection();
    let wrapped = false;
    if (sel && !sel.isCollapsed && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      try {
        wrapped = wrapRangeTextNodesWithComment(sel.getRangeAt(0), ed, cid, author, txt, time);
      } catch (_) { wrapped = false; }
    }
    if (!wrapped) {
      ed.insertAdjacentHTML('beforeend', '<p><mark class="s9-comment-mark" data-s9-comment-id="' + cid + '" data-s9-author="' + C.escHtml(author) + '" data-s9-note="' + C.escHtml(txt) + '" data-s9-time="' + C.escHtml(time) + '" data-s9-resolved="false">[Comment Anchor]</mark></p>');
    }
    S.comments[cid] = { id: cid, author, text: txt, time, resolved: false };
    if (byId('s9ComTextInput')) byId('s9ComTextInput').value = '';
    flushWord();
    renderCommentsModal();
    toast('Comment added');
  }

  // B9-9: Delegated click handler on Word editor for margin comment highlights
  const edInit = getEditor();
  if (edInit) {
    edInit.addEventListener('click', (e) => {
      const mk = e.target && e.target.closest ? e.target.closest('mark.s9-comment-mark[data-s9-comment-id]') : null;
      if (mk) {
        renderCommentsModal();
        byId('s9CommentsModal')?.classList.remove('hidden');
      }
    });
  }

  // ===== 2. Reorderable Outline (B9-5: Preserve Text Nodes + Move Hierarchical Subtrees) =====
  function renderOutlineModal() {
    const ed = getEditor();
    const list = byId('s9OutlineList');
    if (!ed || !list) return;
    const nodes = Array.from(ed.childNodes);
    const meta = nodes.map((nd, idx) => {
      const isEl = nd.nodeType === 1;
      const tag = isEl ? nd.tagName.toUpperCase() : '#TEXT';
      const isPinned = isEl && (nd.getAttribute('data-s8-block') === 'footnotes' || nd.getAttribute('data-s8-block') === 'bibliography');
      return {
        idx,
        tag,
        text: (nd.textContent || '').trim(),
        isPinnedFooter: isPinned,
      };
    });
    const grouped = C.groupOutlineSections(meta);
    list.innerHTML = '';
    if (!grouped.sections.length) {
      list.innerHTML = '<div class="text-xs text-slate-400 italic p-2">Add H1–H3 headings to reorder sections.</div>';
      return;
    }

    const moveSection = (fromIdx, delta) => {
      const newOrder = C.computeSectionMoveOrder(grouped, fromIdx, delta);
      if (!newOrder) return;
      const frag = document.createDocumentFragment();
      newOrder.forEach((i) => { if (nodes[i]) frag.appendChild(nodes[i]); });
      ed.innerHTML = '';
      ed.appendChild(frag);
      flushWord();
      renderOutlineModal();
    };

    grouped.sections.forEach((sec, idx) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50 text-xs';
      const left = document.createElement('div');
      left.className = 'min-w-0 flex-1 truncate';
      left.style.paddingLeft = ((sec.level - 1) * 14) + 'px';
      left.innerHTML = '<span class="font-bold text-indigo-700">H' + sec.level + '</span> ' + C.escHtml(sec.title) +
        ' <span class="ml-1.5 px-1.5 py-0.5 rounded bg-slate-200 text-[10px] font-semibold text-slate-600">' + sec.words + 'w</span>';
      const right = document.createElement('div');
      right.className = 'flex gap-1 shrink-0';
      const up = document.createElement('button');
      up.type = 'button'; up.className = 's3-rbtn'; up.textContent = '▲';
      up.onclick = () => moveSection(idx, -1);
      const dn = document.createElement('button');
      dn.type = 'button'; dn.className = 's3-rbtn'; dn.textContent = '▼';
      dn.onclick = () => moveSection(idx, 1);
      right.append(up, dn);
      row.append(left, right);
      list.appendChild(row);
    });
  }

  // ===== 3. Two-Document Visual Diff (B9-12 & B9-13) =====
  function getAllWordDocsForDiff() {
    const ws = window.__sdsWordState;
    const docs = (ws && Array.isArray(ws.docs)) ? ws.docs : [];
    const ed = getEditor();
    return docs.map((d) => ({
      id: d.id,
      title: d.title || 'Untitled',
      html: (d.id === ws.activeDocId && ed) ? ed.innerHTML : (d.html || ''),
    }));
  }

  // B9-13: Safe inert DOMParser extraction (never touches live document innerHTML)
  function htmlToPlainText(html) {
    if (typeof DOMParser === 'function') {
      const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
      return (doc.body ? (doc.body.textContent || '') : '').trim();
    }
    return String(html || '').replace(/<[^>]+>/g, ' ').trim();
  }

  function openDiffModal() {
    const docs = getAllWordDocsForDiff();
    const selA = byId('s9DiffDocA'), selB = byId('s9DiffDocB');
    if (!selA || !selB) return;
    selA.innerHTML = ''; selB.innerHTML = '';
    docs.forEach((d, idx) => {
      const o1 = new Option(d.title, d.id);
      const o2 = new Option(d.title, d.id);
      if (idx === 0) o1.selected = true;
      if (idx === Math.min(1, docs.length - 1)) o2.selected = true;
      selA.add(o1); selB.add(o2);
    });
    byId('s9DiffOutput').innerHTML = docs.length < 2
      ? '<span class="text-amber-700 font-semibold">Only 1 Word document is open. Create or open a second Word document to compare two different documents.</span>'
      : '<span class="text-slate-400">Select two documents and click Run Visual Diff.</span>';
    byId('s9DiffStats').textContent = '';
    byId('s9DiffModal')?.classList.remove('hidden');
  }

  function runVisualDiff() {
    const docs = getAllWordDocsForDiff();
    const docA = docs.find((d) => d.id === byId('s9DiffDocA')?.value);
    const docB = docs.find((d) => d.id === byId('s9DiffDocB')?.value);
    if (!docA || !docB) { toast('Need at least one Word document'); return; }
    if (docA.id === docB.id) {
      toast('Both selectors point to the same document — select two different documents to compare');
    }
    const diff = C.computeWordDiff(htmlToPlainText(docA.html), htmlToPlainText(docB.html));
    S.lastDiffHtml = C.renderDiffHtml(diff);
    byId('s9DiffOutput').innerHTML = S.lastDiffHtml || '<span class="text-slate-400">Documents are identical.</span>';
    byId('s9DiffStats').textContent = '+' + diff.added + ' added · -' + diff.removed + ' removed · ' + diff.unchanged + ' unchanged';
  }

  // ===== 4. Custom Spellcheck Allow-List =====
  async function renderSpellModal() {
    const words = await loadAllowWords();
    const chips = byId('s9SpellAllowChips');
    if (!chips) return;
    chips.innerHTML = '';
    if (!words.length) {
      chips.innerHTML = '<span class="text-xs text-slate-400 italic">Empty allow-list</span>';
      return;
    }
    words.forEach((w) => {
      const chip = document.createElement('span');
      chip.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200';
      chip.appendChild(document.createTextNode(w));
      const x = document.createElement('button');
      x.type = 'button'; x.textContent = '×'; x.className = 'text-indigo-400 hover:text-rose-600 ml-0.5';
      x.onclick = async () => { await deleteAllowWord(w); renderSpellModal(); };
      chip.appendChild(x);
      chips.appendChild(chip);
    });
  }

  async function scanDocSpellCandidates() {
    const words = await loadAllowWords();
    const ed = getEditor();
    const flagged = C.scanUnknownWords(ed ? ed.innerText : '', new Set(words));
    const box = byId('s9SpellCandidates');
    if (!box) return;
    box.innerHTML = '';
    if (!flagged.length) {
      box.innerHTML = '<div class="text-xs text-emerald-700 font-semibold">No unrecognized technical/domain terms found.</div>';
      return;
    }
    flagged.forEach((tok) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between px-2 py-1 rounded border border-slate-200 bg-slate-50 text-xs';
      row.innerHTML = '<span class="font-mono">' + C.escHtml(tok) + '</span>';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 's3-rbtn bg-indigo-50 text-indigo-700 border-indigo-200';
      btn.textContent = '+ Allow';
      btn.onclick = async () => { await saveAllowWord(tok); renderSpellModal(); scanDocSpellCandidates(); };
      row.appendChild(btn);
      box.appendChild(row);
    });
  }

  // ===== 5. Local File Auto-Backup =====
  function scheduleLocalBackup() {
    if (!S.localFileHandle) return;
    clearTimeout(S.backupTimer);
    S.backupTimer = setTimeout(async () => {
      try {
        const ed = getEditor();
        if (!ed || !S.localFileHandle) return;
        const writable = await S.localFileHandle.createWritable();
        const safeBody = (window.__sdsV82 && typeof window.__sdsV82.sanitizeExportHtml === 'function')
          ? window.__sdsV82.sanitizeExportHtml(ed.innerHTML)
          : ed.innerHTML;
        await writable.write('<!doctype html><meta charset="utf-8"><title>' + C.escHtml(activeWordTitle()) + '</title>' + safeBody);
        await writable.close();
      } catch (err) {
        console.warn('Local auto-backup failed:', err);
        if (typeof toast === 'function') toast('Local auto-backup failed: ' + (err && err.message ? err.message : 'write error'));
      }
    }, 1000);
  }

  async function setupLocalAutoBackup() {
    const ed = getEditor();
    if (!ed) return;
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        S.localFileHandle = await window.showSaveFilePicker({
          suggestedName: activeWordTitle().replace(/[^\w\- ]+/g, '_') + '_backup.html',
          types: [{ description: 'HTML Document Backup', accept: { 'text/html': ['.html'] } }],
        });
        scheduleLocalBackup();
        toast('Local File Auto-Backup linked');
        return;
      } catch (_) {}
    }
    const safeSnapBody = (window.__sdsV82 && typeof window.__sdsV82.sanitizeExportHtml === 'function')
      ? window.__sdsV82.sanitizeExportHtml(ed.innerHTML)
      : ed.innerHTML;
    const blob = new Blob(['<!doctype html><meta charset="utf-8"><title>' + C.escHtml(activeWordTitle()) + '</title>' + safeSnapBody], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = activeWordTitle().replace(/[^\w\- ]+/g, '_') + '_backup.html'; window.__sdsClickAnchor(a);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast('Downloaded local HTML backup snapshot');
  }

  // ===== 6. Mail Merge (B9-11 Filtered Rows + Formatting + 200-Row Warning & B9-14) =====
  function updateMergePreview() {
    const ctr = byId('s9MmRecCounter');
    const box = byId('s9MmPreviewBox');
    const st = byId('s9MmSourceStatus');
    if (st) st.textContent = S.mergeRows.length ? (S.mergeRows.length + ' rows (' + S.mergeHeaders.join(', ') + ')') : 'No data loaded';
    if (!S.mergeRows.length) {
      if (ctr) ctr.textContent = '0 / 0';
      if (box) box.textContent = 'Load spreadsheet or CSV data to preview merged text.';
      return;
    }
    S.mergePreviewIdx = Math.max(0, Math.min(S.mergePreviewIdx, S.mergeRows.length - 1));
    if (ctr) ctr.textContent = (S.mergePreviewIdx + 1) + ' / ' + S.mergeRows.length;
    const ed = getEditor();
    const tpl = ed ? (ed.innerText || '').replace(/\r\n/g, '\n') : '';
    if (box) box.textContent = C.renderMailMergeTemplate(tpl, S.mergeRows[S.mergePreviewIdx]);
  }

  function loadActiveSheetForMerge() {
    const s5 = window.__sdsV6S5;
    const sh = s5?.activeSheet?.();
    if (!sh || !sh.cells || !Object.keys(sh.cells).length) { toast('Spreadsheet is empty'); return; }
    if (typeof s5.recalcAndRender === 'function') s5.recalcAndRender(); else if (typeof s5.evaluateWorkbook === 'function') s5.evaluateWorkbook();
    const comp = (s5.getState().computed && s5.getState().computed[sh.id]) || {};
    const fmtVal = (k) => {
      const raw = (k in comp) ? comp[k] : sh.cells[k];
      if (raw == null) return '';
      if (typeof s5.formatDisplayVal === 'function' && sh.formats && sh.formats[k]) {
        return String(s5.formatDisplayVal(raw, sh.formats[k]));
      }
      return String(raw);
    };
    let maxR = 0, maxC = 0;
    Object.keys(sh.cells).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    });
    const headers = [];
    for (let c = 0; c <= maxC; c++) {
      headers.push(fmtVal('0,' + c).trim() || ('Col' + (c + 1)));
    }
    const rows = [];
    let visibleTotal = 0;
    for (let r = 1; r <= maxR; r++) {
      if (window.__sdsV6S6 && typeof window.__sdsV6S6.isRowHidden === 'function' && window.__sdsV6S6.isRowHidden(sh, r)) {
        continue;
      }
      const rec = {};
      let nonEmpty = false;
      for (let c = 0; c <= maxC; c++) {
        const s = fmtVal(r + ',' + c);
        if (s.trim()) nonEmpty = true;
        rec[headers[c]] = s;
      }
      if (nonEmpty) {
        visibleTotal++;
        if (rows.length < 200) rows.push(rec);
      }
    }
    S.mergeHeaders = headers; S.mergeRows = rows; S.mergePreviewIdx = 0;
    updateMergePreview();
    if (visibleTotal > 200) {
      toast('Loaded first 200 of ' + visibleTotal + ' visible rows (batch cap)');
    } else {
      toast('Loaded ' + rows.length + ' visible rows from Spreadsheet');
    }
  }

  // ===== 7. OpenXML Lossless Audit =====
  function openAuditModal() {
    const ed = getEditor();
    const uniqueCommentIds = new Set();
    if (ed) {
      ed.querySelectorAll('mark.s9-comment-mark[data-s9-comment-id]').forEach((m) => uniqueCommentIds.add(m.getAttribute('data-s9-comment-id')));
    }
    const stats = {
      headings: ed ? ed.querySelectorAll('h1,h2,h3').length : 0,
      tables: ed ? ed.querySelectorAll('table').length : 0,
      hasMergedCells: !!(ed && ed.querySelector('td[colspan],td[rowspan],th[colspan],th[rowspan]')),
      formulas: ed ? ed.querySelectorAll('[data-s8-formula]').length : 0,
      footnotes: ed ? ed.querySelectorAll('sup.s8-fn-ref').length : 0,
      comments: uniqueCommentIds.size,
      images: ed ? ed.querySelectorAll('img').length : 0,
      callouts: ed ? ed.querySelectorAll('.s8-callout, .s8-stamp').length : 0,
    };
    const res = C.runOpenXmlLosslessAudit(stats);
    const body = byId('s9AuditBody');
    if (body) {
      body.innerHTML = '<div class="font-bold text-sm mb-2">Fidelity Score: ' + res.score + '/100 (' + res.warnings + ' warning' + (res.warnings === 1 ? '' : 's') + ')</div>' +
        res.checks.map((c) => (
          '<div class="flex items-start justify-between gap-2 p-2 rounded border border-slate-200 bg-slate-50">' +
          '<div><strong>' + C.escHtml(c.label) + ' (' + c.count + ')</strong><div class="text-[11px] text-slate-500">' + C.escHtml(c.note) + '</div></div>' +
          '<span class="px-1.5 py-0.5 rounded font-bold text-[10px] ' + (c.status === 'pass' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800') + '">' + c.status.toUpperCase() + '</span>' +
          '</div>'
        )).join('');
    }
    byId('s9AuditModal')?.classList.remove('hidden');
  }

  // ===== 8. Wire Events =====
  bind('s9ReviewMenuBtn', () => byId('s9ReviewModal')?.classList.remove('hidden'));
  bind('s9RevCloseBtn', () => byId('s9ReviewModal')?.classList.add('hidden'));

  bind('s9OpenCommentsBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); renderCommentsModal(); byId('s9CommentsModal')?.classList.remove('hidden'); });
  bind('s9ComCloseBtn', () => byId('s9CommentsModal')?.classList.add('hidden'));
  bind('s9ComAddBtn', addMarginComment);
  bind('s9ComExportPdfBtn', async () => {
    let offscreenHost = null;
    try {
      const ed = getEditor(); if (!ed) return;
      // B9-10: Guard S8 PDF engine availability
      if (!window.__sdsV6S8Pdf || typeof window.__sdsV6S8Pdf.buildEnhancedWordPdfBytes !== 'function') {
        toast('PDF export engine unavailable'); return;
      }
      const clean = !!byId('s9ComCleanExportChk')?.checked;
      const clone = ed.cloneNode(true);
      if (!clean) {
        const annotatedIds = new Set();
        clone.querySelectorAll('mark.s9-comment-mark').forEach((m) => {
          const cid = m.getAttribute('data-s9-comment-id') || '';
          if (cid && annotatedIds.has(cid)) return;
          if (cid) annotatedIds.add(cid);
          const note = m.getAttribute('data-s9-note') || '';
          const author = m.getAttribute('data-s9-author') || 'Reviewer';
          if (note) m.insertAdjacentText('afterend', ' [Comment (' + author + '): ' + note + ']');
        });
      }
      // B9-2: Attach clone offscreen during PDF extraction so layout/block boundaries are preserved
      offscreenHost = document.createElement('div');
      offscreenHost.style.cssText = 'position:fixed;left:-99999px;top:0;width:720px;pointer-events:none;opacity:0;';
      offscreenHost.appendChild(clone);
      document.body.appendChild(offscreenHost);
      const bytes = await window.__sdsV6S8Pdf.buildEnhancedWordPdfBytes(clone, activeWordTitle(), {});
      byId('s9CommentsModal')?.classList.add('hidden');
      await openBytesInPdfStudio(bytes, activeWordTitle().replace(/[^\w\- ]+/g, '_') + (clean ? '_Clean.pdf' : '_Annotated.pdf'));
      toast('Exported ' + (clean ? 'Clean' : 'Annotated') + ' PDF');
    } catch (err) { toast('Export failed: ' + err.message); }
    finally {
      if (offscreenHost && offscreenHost.parentNode) offscreenHost.parentNode.removeChild(offscreenHost);
    }
  });

  bind('s9OpenOutlineBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); renderOutlineModal(); byId('s9OutlineModal')?.classList.remove('hidden'); });
  bind('s9OutCloseBtn', () => byId('s9OutlineModal')?.classList.add('hidden'));

  bind('s9OpenDiffBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); openDiffModal(); });
  bind('s9DiffCloseBtn', () => byId('s9DiffModal')?.classList.add('hidden'));
  bind('s9DiffRunBtn', runVisualDiff);
  bind('s9DiffSaveDocBtn', () => {
    if (!S.lastDiffHtml) { toast('Run Visual Diff first'); return; }
    window.__sdsV6S3?.createAndOpenDoc?.('Visual Diff Report', '<h1>Visual Diff Report</h1><p>' + S.lastDiffHtml + '</p>');
    byId('s9DiffModal')?.classList.add('hidden');
    toast('Saved Diff as new Word doc');
  });

  bind('s9OpenSpellBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); renderSpellModal(); byId('s9SpellModal')?.classList.remove('hidden'); });
  bind('s9SpellCloseBtn', () => byId('s9SpellModal')?.classList.add('hidden'));
  bind('s9SpellAddBtn', async () => {
    const w = (byId('s9SpellWordInput')?.value || '').trim();
    if (!w) return;
    await saveAllowWord(w);
    if (byId('s9SpellWordInput')) byId('s9SpellWordInput').value = '';
    renderSpellModal();
  });
  bind('s9SpellScanBtn', scanDocSpellCandidates);

  bind('s9DraftToggleBtn', () => {
    S.draftView = !S.draftView;
    const ws = getWs();
    if (ws) ws.setAttribute('data-s9-view', S.draftView ? 'draft' : 'paginated');
    const b = byId('s9DraftToggleBtn');
    if (b) b.textContent = 'View: ' + (S.draftView ? 'Draft' : 'Paginated');
    toast('Switched to ' + (S.draftView ? 'Draft' : 'Paginated') + ' view');
  });
  bind('s9LocalBackupBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); setupLocalAutoBackup(); });

  bind('s9InsertPlaceholderBtn', async () => {
    byId('s9ReviewModal')?.classList.add('hidden');
    const ed = getEditor(), _sel = window.getSelection();
    const _savedRange = (ed && _sel && _sel.rangeCount > 0 && ed.contains(_sel.anchorNode)) ? _sel.getRangeAt(0).cloneRange() : null;
    const name = (window.__sdsDialog && typeof window.__sdsDialog.prompt === 'function')
      ? await window.__sdsDialog.prompt('Mail Merge column name (e.g. Name):', 'Name')
      : null;
    if (name && name.trim()) {
      if (_savedRange && _sel) { ed.focus(); _sel.removeAllRanges(); _sel.addRange(_savedRange); }
      insertAtCursor('<span class="s9-form-chip" data-s9-merge="1">{{' + C.escHtml(name.trim()) + '}}</span> ');
    }
  });
  bind('s9OpenMailMergeBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); updateMergePreview(); byId('s9MailMergeModal')?.classList.remove('hidden'); });
  bind('s9MmCloseBtn', () => byId('s9MailMergeModal')?.classList.add('hidden'));
  bind('s9MmLoadSheetBtn', loadActiveSheetForMerge);
  bind('s9MmUploadCsvBtn', () => byId('s9MmCsvInput')?.click());
  if (byId('s9MmCsvInput')) byId('s9MmCsvInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const txt = await f.text();
      const parsed = C.parseCsvRowsForMerge(txt);
      if (!parsed.headers.length || !parsed.rows.length) {
        toast('CSV has no data rows to merge.');
      }
      S.mergeHeaders = parsed.headers; S.mergeRows = parsed.rows; S.mergePreviewIdx = 0;
      updateMergePreview();
    } catch (err) {
      toast('CSV load failed: ' + (err && err.message ? err.message : String(err)));
    }
  });
  bind('s9MmParsePasteBtn', () => {
    const parsed = C.parseCsvRowsForMerge(byId('s9MmCsvPaste')?.value || '');
    S.mergeHeaders = parsed.headers; S.mergeRows = parsed.rows; S.mergePreviewIdx = 0;
    updateMergePreview();
  });
  bind('s9MmPrevRecBtn', () => { S.mergePreviewIdx = Math.max(0, S.mergePreviewIdx - 1); updateMergePreview(); });
  bind('s9MmNextRecBtn', () => { S.mergePreviewIdx = Math.min(S.mergeRows.length - 1, S.mergePreviewIdx + 1); updateMergePreview(); });
  bind('s9MmBuildZipBtn', async () => {
    try {
      const ed = getEditor();
      const tpl = ed ? (ed.innerText || '').replace(/\r\n/g, '\n') : '';
      // B9-14: Guard empty template
      if (!tpl.trim()) { toast('Word document template is empty'); return; }
      const pattern = byId('s9MmFilenamePattern')?.value || 'Merged_{{Name}}.pdf';
      const res = await PDF.buildMailMergeBatchZipBlob(tpl, S.mergeRows, pattern, activeWordTitle());
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement('a'); a.href = url; a.download = 'MailMerge_Batch_' + res.count + '_PDFs.zip'; window.__sdsClickAnchor(a);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      byId('s9MailMergeModal')?.classList.add('hidden');
      toast('Generated ' + res.count + ' merged PDFs in .zip');
    } catch (err) { toast('Mail Merge failed: ' + err.message); }
  });

  bind('s9InsertChkFieldBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); insertAtCursor('[ ] Option label '); });
  bind('s9InsertTextFieldBtn', async () => {
    byId('s9ReviewModal')?.classList.add('hidden');
    const ed = getEditor(), _sel = window.getSelection();
    const _savedRange = (ed && _sel && _sel.rangeCount > 0 && ed.contains(_sel.anchorNode)) ? _sel.getRangeAt(0).cloneRange() : null;
    const name = (window.__sdsDialog && typeof window.__sdsDialog.prompt === 'function')
      ? await window.__sdsDialog.prompt('Form field name:', 'FullName')
      : null;
    if (name && name.trim()) {
      if (_savedRange && _sel) { ed.focus(); _sel.removeAllRanges(); _sel.addRange(_savedRange); }
      insertAtCursor('{{field:' + C.escHtml(name.trim()) + '}} ');
    }
  });
  bind('s9InsertDropFieldBtn', async () => {
    byId('s9ReviewModal')?.classList.add('hidden');
    const ed = getEditor(), _sel = window.getSelection();
    const _savedRange = (ed && _sel && _sel.rangeCount > 0 && ed.contains(_sel.anchorNode)) ? _sel.getRangeAt(0).cloneRange() : null;
    const opts = (window.__sdsDialog && typeof window.__sdsDialog.prompt === 'function')
      ? await window.__sdsDialog.prompt('Dropdown options separated by | :', 'Yes|No|Maybe')
      : null;
    if (opts && opts.trim()) {
      if (_savedRange && _sel) { ed.focus(); _sel.removeAllRanges(); _sel.addRange(_savedRange); }
      insertAtCursor('{{dropdown:' + C.escHtml(opts.trim()) + '}} ');
    }
  });
  bind('s9BuildAcroFormBtn', async () => {
    try {
      const res = await PDF.buildFillableAcroFormPdfBytes(getEditor(), activeWordTitle());
      byId('s9ReviewModal')?.classList.add('hidden');
      await openBytesInPdfStudio(res.bytes, activeWordTitle().replace(/[^\w\- ]+/g, '_') + '_FillableForm.pdf');
      toast('Created fillable AcroForm PDF (' + res.fieldCount + ' fields)');
    } catch (err) { toast('AcroForm export failed: ' + err.message); }
  });
  bind('s9XCutPdfToWordBtn', async () => {
    try {
      const br = window.__studioBridge;
      const active = br?.state?.uploadedFiles?.find((f) => f.id === br.state.activeFileId) || br?.state?.uploadedFiles?.[0];
      if (!active) { toast('Open a PDF in PDF Studio first'); return; }
      const raw = await br.buildBytesForUploadedEntry(active);
      const html = await PDF.extractMultiColumnPdfToWordHtml(raw);
      byId('s9ReviewModal')?.classList.add('hidden');
      window.__sdsV6S3?.setWorkspaceMode('word');
      await window.__sdsV6S3?.initWordOnce?.();
      window.__sdsV6S3?.createAndOpenDoc?.((active.name || 'PDF').replace(/\.pdf$/i, '') + ' (X-Cut)', html);
      toast('Extracted multi-column PDF via X-Cut into Word');
    } catch (err) { toast('X-Cut extraction failed: ' + err.message); }
  });

  bind('s9OpenAuditBtn', () => { byId('s9ReviewModal')?.classList.add('hidden'); openAuditModal(); });
  bind('s9AudCloseBtn', () => byId('s9AuditModal')?.classList.add('hidden'));
  bind('s9AudExportDocxBtn', () => {
    byId('s9AuditModal')?.classList.add('hidden');
    window.__sdsV6S4?.exportWordDocToDocx?.();
  });

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Word: Add / Manage Margin Comments', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); renderCommentsModal(); byId('s9CommentsModal')?.classList.remove('hidden'); } },
    { label: 'Word: Compare Two Documents (Visual Diff)', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openDiffModal(); } },
    { label: 'Word: Mail Merge (Excel/CSV → Batch PDF .zip)', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); updateMergePreview(); byId('s9MailMergeModal')?.classList.remove('hidden'); } },
    { label: 'Word: Generate Fillable AcroForm PDF', run: () => { byId('s9BuildAcroFormBtn')?.click(); } },
    { label: 'PDF → Multi-Column X-Cut Extract to Word', run: () => { byId('s9XCutPdfToWordBtn')?.click(); } },
  ]);

  window.__sdsV6S9 = {
    version: 'v6.0-S9-B9',
    core: C,
    pdf: PDF,
    openDiffModal,
    openAuditModal,
  };
})();
;

/* --- [block 22] id="s13WordSlashScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6 — Sprint S13: Word Slash Blocks & Study/Paste Engine
 * Pure logic module (DOM-independent, 100% Node V8 testable)
 * ========================================================================= */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // ---------- 1. Okabe-Ito Color-Blind-Safe Palette & IAST/Indic Bank ----------
  const OKABE_ITO_PALETTE = Object.freeze([
    { name: 'Orange', hex: '#E69F00', bg: '#FFF8EB' },
    { name: 'Sky Blue', hex: '#56B4E9', bg: '#EEF8FE' },
    { name: 'Bluish Green', hex: '#009E73', bg: '#EBFAF5' },
    { name: 'Yellow', hex: '#F0E442', bg: '#FEFCE8' },
    { name: 'Blue', hex: '#0072B2', bg: '#EDF5FA' },
    { name: 'Vermilion', hex: '#D55E00', bg: '#FEF2EB' },
    { name: 'Reddish Purple', hex: '#CC79A7', bg: '#FAF0F6' },
    { name: 'Black', hex: '#000000', bg: '#F1F5F9' },
  ]);

  const IAST_CHARS = Object.freeze([
    'ā', 'ī', 'ū', 'ṛ', 'ṝ', 'ḷ', 'ḹ', 'ē', 'ō',
    'ṅ', 'ñ', 'ṭ', 'ḍ', 'ṇ', 'ś', 'ṣ', 'ḥ', 'ṃ', 'ṁ',
    'Ā', 'Ī', 'Ū', 'Ṛ', 'Ṅ', 'Ñ', 'Ṭ', 'Ḍ', 'Ṇ', 'Ś', 'Ṣ',
  ]);

  const INDIC_SYMBOLS = Object.freeze([
    '₹', 'ॐ', '॥', '।', '°', '±', '×', '÷', '≤', '≥', '≠', '≈', '∞', '→', '⇌', 'Δ', 'λ', 'μ', 'π', 'σ', 'Ω',
  ]);

  // ---------- 2. Slash Command Catalog & Filtering ----------
  const SLASH_COMMANDS = Object.freeze([
    { id: 'callout-tip', cmd: '/callout-tip', label: 'Callout: Tip', desc: 'Okabe-Ito green tip box' },
    { id: 'callout-warn', cmd: '/callout-warn', label: 'Callout: Warning', desc: 'Okabe-Ito vermilion warning box' },
    { id: 'callout-proof', cmd: '/callout-proof', label: 'Callout: Proof', desc: 'Mathematical proof box with QED' },
    { id: 'timeline', cmd: '/timeline', label: 'Timeline', desc: 'Vertical milestone timeline' },
    { id: 'pros-cons', cmd: '/pros-cons', label: 'Pros & Cons', desc: 'Side-by-side 2-column comparison' },
    { id: 'rubric', cmd: '/rubric', label: 'Grading Rubric', desc: 'Criteria × level rubric table' },
    { id: 'flashcard-pair', cmd: '/flashcard-pair', label: 'Flashcard Pair', desc: 'Editable Q/A card with reveal toggle' },
    { id: 'accordion-notes', cmd: '/accordion-notes', label: 'Accordion Notes', desc: 'Collapsible hint/derivation drawer' },
    { id: 'diff-box', cmd: '/diff-box', label: 'Diff Box', desc: 'Before/After line-level diff card' },
    { id: 'checklist-progress', cmd: '/checklist-progress', label: 'Checklist + Progress', desc: 'Task checklist with live % bar' },
    { id: 'mermaid-lite', cmd: '/mermaid-lite', label: 'Mermaid-Lite Diagram', desc: 'Pure-SVG offline flowchart' },
    { id: 'qr', cmd: '/qr', label: 'QR Code (Offline)', desc: 'Crisp SVG QR code for links/notes' },
    { id: 'math', cmd: '/math', label: 'Math Equation (MathML)', desc: 'Subset LaTeX → native MathML' },
    { id: 'cloze', cmd: '/cloze', label: 'Cloze Blank {{...}}', desc: 'Click-to-reveal active recall blank' },
    { id: 'iast', cmd: '/iast', label: 'IAST / Indic Picker', desc: 'Insert Sanskrit/Indic diacritics' },
    { id: 'clean-paste', cmd: '/clean-paste', label: 'Clean PDF Paste', desc: 'Join broken hyphens & strip line breaks' },
  ]);

  function filterSlashCommands(query) {
    const q = String(query || '').trim().replace(/^\//, '').toLowerCase();
    if (!q) return SLASH_COMMANDS.slice();
    return SLASH_COMMANDS.filter((c) =>
      c.id.includes(q) || c.label.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q)
    );
  }

  // ---------- 3. Line Diff & Rich Study Block HTML Builders ----------
  function computeLineDiff(beforeText, afterText) {
    const a = String(beforeText || '').split(/\r?\n/);
    const b = String(afterText || '').split(/\r?\n/);
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const ops = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) { ops.push({ type: 'eq', line: a[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ type: 'del', line: a[i] }); i++; }
      else { ops.push({ type: 'add', line: b[j] }); j++; }
    }
    while (i < m) ops.push({ type: 'del', line: a[i++] });
    while (j < n) ops.push({ type: 'add', line: b[j++] });
    return ops;
  }

  function buildSlashBlockHtml(cmdId, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    if (cmdId === 'callout-tip') {
      return `<div class="s13-block s13-callout" data-s13-block="callout-tip" style="border-left:4px solid #009E73;background:#EBFAF5;padding:10px 14px;border-radius:6px;margin:10px 0;"><div style="font-weight:700;color:#007354;margin-bottom:4px;">💡 Tip</div><div>${escHtml(o.text || 'Key insight or exam shortcut goes here.')}</div></div><p><br></p>`;
    }
    if (cmdId === 'callout-warn') {
      return `<div class="s13-block s13-callout" data-s13-block="callout-warn" style="border-left:4px solid #D55E00;background:#FEF2EB;padding:10px 14px;border-radius:6px;margin:10px 0;"><div style="font-weight:700;color:#9A4200;margin-bottom:4px;">⚠️ Common Trap / Warning</div><div>${escHtml(o.text || 'Watch out for boundary conditions or sign errors.')}</div></div><p><br></p>`;
    }
    if (cmdId === 'callout-proof') {
      return `<div class="s13-block s13-callout" data-s13-block="callout-proof" style="border-left:4px solid #0072B2;background:#EDF5FA;padding:10px 14px;border-radius:6px;margin:10px 0;"><div style="font-weight:700;color:#004E7A;margin-bottom:4px;">📐 Proof</div><div>${escHtml(o.text || 'Assume the premise holds. By conservation/symmetry, the identity follows directly.')}</div><div style="text-align:right;font-weight:700;color:#004E7A;">∎</div></div><p><br></p>`;
    }
    if (cmdId === 'timeline') {
      const items = Array.isArray(o.items) && o.items.length ? o.items : [
        { date: 'Phase 1', title: 'Foundation', desc: 'Establish core definitions and constraints.' },
        { date: 'Phase 2', title: 'Execution', desc: 'Verify key milestones and edge cases.' },
        { date: 'Phase 3', title: 'Review', desc: 'Finalize deliverables and archive.' },
      ];
      const rows = items.map((it) => `
        <div style="position:relative;padding-left:18px;margin-bottom:10px;border-left:2px solid #0072B2;">
          <div style="font-size:11px;font-weight:700;color:#0072B2;">${escHtml(it.date)}</div>
          <div style="font-weight:700;color:#0f172a;">${escHtml(it.title)}</div>
          <div style="font-size:13px;color:#334155;">${escHtml(it.desc)}</div>
        </div>`).join('');
      return `<div class="s13-block s13-timeline" data-s13-block="timeline" style="margin:12px 0;padding:8px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">${rows}</div><p><br></p>`;
    }
    if (cmdId === 'pros-cons') {
      return `<div class="s13-block s13-pros-cons" data-s13-block="pros-cons" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0;">
        <div style="border:1px solid #a7f3d0;background:#EBFAF5;border-radius:8px;padding:10px;">
          <div style="font-weight:700;color:#007354;margin-bottom:6px;">✓ Pros</div>
          <ul style="margin:0;padding-left:18px;"><li>Advantage 1</li><li>Advantage 2</li></ul>
        </div>
        <div style="border:1px solid #fed7aa;background:#FEF2EB;border-radius:8px;padding:10px;">
          <div style="font-weight:700;color:#9A4200;margin-bottom:6px;">✕ Cons</div>
          <ul style="margin:0;padding-left:18px;"><li>Trade-off 1</li><li>Trade-off 2</li></ul>
        </div>
      </div><p><br></p>`;
    }
    if (cmdId === 'rubric') {
      return `<div class="s13-block s13-rubric" data-s13-block="rubric" style="margin:12px 0;overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead><tr style="background:#0f172a;color:#ffffff;">
            <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;">Criterion</th>
            <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;">Exemplary (4)</th>
            <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;">Proficient (3)</th>
            <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;">Developing (2)</th>
          </tr></thead>
          <tbody>
            <tr><td style="padding:6px 8px;border:1px solid #cbd5e1;font-weight:600;">Conceptual Accuracy</td><td style="padding:6px 8px;border:1px solid #cbd5e1;">Zero errors; rigorous derivation</td><td style="padding:6px 8px;border:1px solid #cbd5e1;">Minor arithmetic slip</td><td style="padding:6px 8px;border:1px solid #cbd5e1;">Key law misapplied</td></tr>
            <tr><td style="padding:6px 8px;border:1px solid #cbd5e1;font-weight:600;">Clarity &amp; Structure</td><td style="padding:6px 8px;border:1px solid #cbd5e1;">Concise, well-labeled steps</td><td style="padding:6px 8px;border:1px solid #cbd5e1;">Readable with small gaps</td><td style="padding:6px 8px;border:1px solid #cbd5e1;">Disorganized steps</td></tr>
          </tbody>
        </table>
      </div><p><br></p>`;
    }
    if (cmdId === 'flashcard-pair') {
      const q = escHtml(o.front || 'Question / Prompt: State the key condition...');
      const a = escHtml(o.back || 'Answer: Explain the exact mechanism or formula.');
      return `<div class="s13-block s13-flashcard" data-s13-block="flashcard-pair" style="border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin:10px 0;background:#ffffff;">
        <div style="font-size:11px;font-weight:700;color:#0072B2;text-transform:uppercase;">Flashcard</div>
        <div class="s13-fc-front" style="font-weight:600;margin:4px 0 8px 0;">${q}</div>
        <details style="background:#f8fafc;border-radius:6px;padding:6px 10px;">
          <summary style="cursor:pointer;font-size:12px;font-weight:600;color:#009E73;">Reveal Answer</summary>
          <div class="s13-fc-back" style="margin-top:6px;">${a}</div>
        </details>
      </div><p><br></p>`;
    }
    if (cmdId === 'accordion-notes') {
      const title = escHtml(o.title || 'Collapsible Derivation / Deep-Dive Notes');
      const body = escHtml(o.body || 'Write detailed notes, hints, or edge-case proofs inside this drawer.');
      return `<details class="s13-block s13-accordion" data-s13-block="accordion-notes" open style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin:10px 0;background:#f8fafc;">
        <summary style="cursor:pointer;font-weight:700;color:#0f172a;">${title}</summary>
        <div style="margin-top:8px;color:#334155;">${body}</div>
      </details><p><br></p>`;
    }
    if (cmdId === 'diff-box') {
      const ops = computeLineDiff(o.before || 'Old assumption: frictionless\nSpeed = v0', o.after || 'Updated assumption: kinetic friction μ\nSpeed = v0 - μgt');
      const rows = ops.map((op) => {
        const bg = op.type === 'add' ? '#dcfce7' : (op.type === 'del' ? '#fee2e2' : 'transparent');
        const col = op.type === 'add' ? '#166534' : (op.type === 'del' ? '#991b1b' : '#334155');
        const pfx = op.type === 'add' ? '+ ' : (op.type === 'del' ? '- ' : '  ');
        return `<div style="background:${bg};color:${col};font-family:monospace;font-size:12px;padding:2px 6px;white-space:pre-wrap;">${pfx}${escHtml(op.line)}</div>`;
      }).join('');
      return `<div class="s13-block s13-diff-box" data-s13-block="diff-box" style="border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;margin:10px 0;background:#ffffff;">
        <div style="background:#f1f5f9;padding:4px 8px;font-size:11px;font-weight:700;color:#475569;">Diff Comparison</div>
        <div style="padding:6px;">${rows}</div>
      </div><p><br></p>`;
    }
    if (cmdId === 'checklist-progress') {
      const items = Array.isArray(o.items) && o.items.length ? o.items : ['Review core notes', 'Solve 5 timed problems', 'Log mistakes in error book'];
      const rows = items.map((t) => `<label style="display:flex;align-items:center;gap:8px;padding:3px 0;cursor:pointer;"><input type="checkbox" class="s13-chk-item"><span>${escHtml(t)}</span></label>`).join('');
      return `<div class="s13-block s13-checklist" data-s13-block="checklist-progress" data-s13-checklist="1" style="border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin:10px 0;background:#ffffff;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:13px;">Checklist</strong>
          <span class="s13-chk-label" style="font-size:11px;font-weight:700;color:#0072B2;">0 / ${items.length} (0%)</span>
        </div>
        <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:8px;">
          <div class="s13-chk-bar" style="height:100%;width:0%;background:#009E73;transition:width 0.2s;"></div>
        </div>
        <div class="s13-chk-list">${rows}</div>
      </div><p><br></p>`;
    }
    return '';
  }

  // ---------- 4. /mermaid-lite Pure-SVG Flowchart Engine ----------
  function parseMermaidNode(token) {
    const t = String(token || '').trim();
    let m;
    if ((m = t.match(/^([A-Za-z0-9_]+)\(\((.+)\)\)$/))) return { id: m[1], label: m[2].trim(), shape: 'circle' };
    if ((m = t.match(/^([A-Za-z0-9_]+)\[(.+)\]$/))) return { id: m[1], label: m[2].trim(), shape: 'rect' };
    if ((m = t.match(/^([A-Za-z0-9_]+)\((.+)\)$/))) return { id: m[1], label: m[2].trim(), shape: 'round' };
    if ((m = t.match(/^([A-Za-z0-9_]+)\{(.+)\}$/))) return { id: m[1], label: m[2].trim(), shape: 'diamond' };
    if ((m = t.match(/^([A-Za-z0-9_]+)$/))) return { id: m[1], label: m[1], shape: 'rect' };
    return null;
  }

  function renderMermaidLiteSvg(code) {
    const lines = String(code || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('%%'));
    let dir = 'LR';
    const nodes = new Map();
    const edges = [];

    lines.forEach((ln) => {
      const hdr = ln.match(/^(?:graph|flowchart)\s+(LR|RL|TD|TB)\b/i);
      if (hdr) {
        const d = hdr[1].toUpperCase();
        dir = (d === 'TD' || d === 'TB') ? 'TD' : 'LR';
        return;
      }
      // Support chained multi-edges: A[Start] -->|ok| B(Mid) --> C[End]
      const arrowSplitRe = /\s*(-->|-\.->|==>)\s*(?:\|([^|]+)\|\s*)?/g;
      const parts = [];
      let lastIdx = 0;
      let am;
      while ((am = arrowSplitRe.exec(ln))) {
        parts.push({ nodeStr: ln.slice(lastIdx, am.index).trim(), arrow: am[1], label: (am[2] || '').trim() });
        lastIdx = arrowSplitRe.lastIndex;
      }
      if (parts.length > 0) {
        parts.push({ nodeStr: ln.slice(lastIdx).trim(), arrow: null, label: '' });
        for (let i = 0; i < parts.length - 1; i++) {
          const src = parseMermaidNode(parts[i].nodeStr);
          const dst = parseMermaidNode(parts[i + 1].nodeStr);
          if (src && dst) {
            if (!nodes.has(src.id) || src.label !== src.id) nodes.set(src.id, src);
            if (!nodes.has(dst.id) || dst.label !== dst.id) nodes.set(dst.id, dst);
            edges.push({ from: src.id, to: dst.id, label: parts[i].label, dashed: parts[i].arrow === '-.->' });
          }
        }
      } else {
        const single = parseMermaidNode(ln);
        if (single && (!nodes.has(single.id) || single.label !== single.id)) nodes.set(single.id, single);
      }
    });

    if (!nodes.size) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" width="360" height="80"><text x="16" y="44" font-size="13" fill="#64748b">Empty diagram (try: graph LR; A[Start] --&gt; B[End])</text></svg>';
    }

    // Topological layer assignment with cycle guard
    const inDeg = new Map();
    const adj = new Map();
    nodes.forEach((_, id) => { inDeg.set(id, 0); adj.set(id, []); });
    edges.forEach((e) => {
      adj.get(e.from).push(e.to);
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    });

    const rank = new Map();
    const queue = [];
    inDeg.forEach((d, id) => { if (d === 0) { queue.push(id); rank.set(id, 0); } });
    if (!queue.length) {
      const firstId = nodes.keys().next().value;
      queue.push(firstId);
      rank.set(firstId, 0);
    }

    let safety = 0;
    while (queue.length && safety++ < 500) {
      const u = queue.shift();
      const ru = rank.get(u) || 0;
      (adj.get(u) || []).forEach((v) => {
        if (!rank.has(v)) {
          rank.set(v, ru + 1);
          queue.push(v);
        }
      });
    }
    nodes.forEach((_, id) => { if (!rank.has(id)) rank.set(id, 0); });

    const layers = new Map();
    rank.forEach((r, id) => {
      if (!layers.has(r)) layers.set(r, []);
      layers.get(r).push(id);
    });

    const NW = 136, NH = 48, GAP_X = 64, GAP_Y = 52, PAD = 24;
    const pos = new Map();
    let maxX = 0, maxY = 0;
    const sortedRanks = Array.from(layers.keys()).sort((a, b) => a - b);

    sortedRanks.forEach((r, lIdx) => {
      const ids = layers.get(r);
      ids.forEach((id, iIdx) => {
        const x = dir === 'LR' ? PAD + lIdx * (NW + GAP_X) : PAD + iIdx * (NW + GAP_X);
        const y = dir === 'LR' ? PAD + iIdx * (NH + GAP_Y) : PAD + lIdx * (NH + GAP_Y);
        pos.set(id, { x, y, cx: x + NW / 2, cy: y + NH / 2 });
        maxX = Math.max(maxX, x + NW + PAD);
        maxY = Math.max(maxY, y + NH + PAD);
      });
    });

    const markerId = 's13Arrow_' + Math.random().toString(36).slice(2, 9);
    let edgesSvg = '';
    edges.forEach((e) => {
      const a = pos.get(e.from), b = pos.get(e.to);
      if (!a || !b) return;
      const dash = e.dashed ? ' stroke-dasharray="5,4"' : '';
      let mx, my;
      if (e.from === e.to) {
        // Self-loop curved arc above node
        const d = `M ${a.cx - 18} ${a.y} C ${a.cx - 34} ${a.y - 36}, ${a.cx + 34} ${a.y - 36}, ${a.cx + 18} ${a.y}`;
        edgesSvg += `<path d="${d}" fill="none" stroke="#475569" stroke-width="2"${dash} marker-end="url(#${markerId})"/>`;
        mx = a.cx; my = a.y - 26;
      } else if ((dir === 'LR' && b.x < a.x) || (dir === 'TD' && b.y < a.y)) {
        // Back-edge curved arc routed cleanly outside node boxes
        const x1 = a.cx, y1 = a.y + NH;
        const x2 = b.cx, y2 = b.y + NH;
        const arcY = Math.max(y1, y2) + 34;
        maxY = Math.max(maxY, arcY + 18);
        const d = `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${arcY}, ${x2} ${y2}`;
        edgesSvg += `<path d="${d}" fill="none" stroke="#475569" stroke-width="2"${dash} marker-end="url(#${markerId})"/>`;
        mx = (x1 + x2) / 2; my = arcY - 6;
      } else {
        const x1 = dir === 'LR' ? a.x + NW : a.cx;
        const y1 = dir === 'LR' ? a.cy : a.y + NH;
        const x2 = dir === 'LR' ? b.x : b.cx;
        const y2 = dir === 'LR' ? b.cy : b.y;
        edgesSvg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#475569" stroke-width="2"${dash} marker-end="url(#${markerId})"/>`;
        mx = (x1 + x2) / 2; my = (y1 + y2) / 2 - 6;
      }
      if (e.label) {
        edgesSvg += `<rect x="${mx - 28}" y="${my - 10}" width="56" height="16" rx="4" fill="#ffffff" stroke="#cbd5e1"/>`;
        edgesSvg += `<text x="${mx}" y="${my + 2}" text-anchor="middle" font-size="10" fill="#0f172a">${escXml(e.label.slice(0, 12))}</text>`;
      }
    });

    let nodesSvg = '';
    let colorIdx = 0;
    nodes.forEach((nd, id) => {
      const p = pos.get(id);
      const pal = OKABE_ITO_PALETTE[colorIdx++ % (OKABE_ITO_PALETTE.length - 1)];
      if (nd.shape === 'diamond') {
        const pts = `${p.cx},${p.y} ${p.x + NW},${p.cy} ${p.cx},${p.y + NH} ${p.x},${p.cy}`;
        nodesSvg += `<polygon points="${pts}" fill="${pal.bg}" stroke="${pal.hex}" stroke-width="2"/>`;
      } else if (nd.shape === 'circle') {
        nodesSvg += `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${NW / 2}" ry="${NH / 2}" fill="${pal.bg}" stroke="${pal.hex}" stroke-width="2"/>`;
      } else {
        const rx = nd.shape === 'round' ? 20 : 6;
        nodesSvg += `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="${rx}" fill="${pal.bg}" stroke="${pal.hex}" stroke-width="2"/>`;
      }
      nodesSvg += `<text x="${p.cx}" y="${p.cy + 4}" text-anchor="middle" font-size="12" font-weight="600" fill="#0f172a">${escXml(nd.label.slice(0, 20))}</text>`;
    });

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${maxX} ${maxY}" style="max-width:100%;height:auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;">
      <defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/></marker></defs>
      ${edgesSvg}
      ${nodesSvg}
    </svg>`;
  }

  // ---------- 5. Pure-JS Offline QR Code Encoder (Version 1-4, Byte Mode, ECC-L) ----------
  const QR_GF_EXP = new Uint8Array(512);
  const QR_GF_LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      QR_GF_EXP[i] = x;
      QR_GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
  }

  function rsEncode(data, ecLen) {
    let gen = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(gen.length + 1).fill(0);
      const factor = QR_GF_EXP[i];
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], factor);
      }
      gen = next;
    }
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const coef = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecLen - 1] = 0;
      for (let j = 0; j < ecLen; j++) res[j] ^= gfMul(gen[j + 1], coef);
    }
    return res;
  }

  // Version table for ECC-L single-block versions 1..4
  const QR_VERSIONS_L = [
    { ver: 1, size: 21, dataBytes: 19, ecBytes: 7, maxChars: 17, align: [] },
    { ver: 2, size: 25, dataBytes: 34, ecBytes: 10, maxChars: 32, align: [6, 18] },
    { ver: 3, size: 29, dataBytes: 55, ecBytes: 15, maxChars: 53, align: [6, 22] },
    { ver: 4, size: 33, dataBytes: 80, ecBytes: 20, maxChars: 78, align: [6, 26] },
  ];

  function encodeQrMatrix(text) {
    const str = String(text || '');
    const bytes = typeof TextEncoder !== 'undefined'
      ? Array.from(new TextEncoder().encode(str))
      : Array.from(str, (c) => c.charCodeAt(0) & 0xff);
    if (!bytes.length) throw new Error('QR text cannot be empty');
    const cfg = QR_VERSIONS_L.find((v) => bytes.length <= v.maxChars);
    if (!cfg) throw new Error('Offline QR supports up to 78 bytes');

    // Build bit stream: 0100 (byte mode) + 8-bit length + bytes + terminator + pad
    const bits = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    bytes.forEach((b) => pushBits(b, 8));
    const maxBits = cfg.dataBytes * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (bits.length < maxBits) { pushBits(padBytes[pIdx++ % 2], 8); }

    const dataCodewords = new Uint8Array(cfg.dataBytes);
    for (let i = 0; i < cfg.dataBytes; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      dataCodewords[i] = b;
    }
    const ecCodewords = rsEncode(dataCodewords, cfg.ecBytes);
    const allBits = [];
    dataCodewords.forEach((b) => { for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1); });
    ecCodewords.forEach((b) => { for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1); });

    const N = cfg.size;
    const mat = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
    const isFunc = Array.from({ length: N }, () => new Uint8Array(N));

    const setMod = (r, c, v, fn) => {
      if (r >= 0 && r < N && c >= 0 && c < N) {
        mat[r][c] = v ? 1 : 0;
        if (fn) isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const on = (r >= 0 && r <= 6 && c >= 0 && c <= 6) &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setMod(r0 + r, c0 + c, on, true);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    // Alignment pattern for v2..v4
    if (cfg.align.length) {
      const a = cfg.align[cfg.align.length - 1];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setMod(a + dr, a + dc, on, true);
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Reserve format info + dark module
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setMod(8, i, 0, true);
      if (!isFunc[i][8]) setMod(i, 8, 0, true);
    }
    for (let i = N - 8; i < N; i++) {
      setMod(8, i, 0, true);
      setMod(i, 8, 0, true);
    }
    setMod(N - 8, 8, 1, true);

    // Place data bits in zig-zag columns with mask 0: (r + c) % 2 === 0
    let bitIdx = 0;
    let upward = true;
    for (let right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < N; step++) {
        const r = upward ? (N - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (!isFunc[r][c]) {
            const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
            const masked = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
            mat[r][c] = masked;
          }
        }
      }
      upward = !upward;
    }

    // Format info bits for ECC-L (01) + Mask 0 (000) -> 15-bit BCH + XOR 0x5412 = 0x77c4 (111011111000100)
    const fmt = 0x77c4;
    for (let i = 0; i < 6; i++) setMod(8, i, (fmt >> (14 - i)) & 1, true);
    setMod(8, 7, (fmt >> 8) & 1, true);
    setMod(8, 8, (fmt >> 7) & 1, true);
    setMod(7, 8, (fmt >> 6) & 1, true);
    for (let i = 0; i < 6; i++) setMod(5 - i, 8, (fmt >> (5 - i)) & 1, true);
    for (let i = 0; i < 7; i++) setMod(N - 1 - i, 8, (fmt >> (14 - i)) & 1, true);
    for (let i = 0; i < 8; i++) setMod(8, N - 8 + i, (fmt >> (7 - i)) & 1, true);

    return mat;
  }

  function renderQrSvg(text, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const mat = encodeQrMatrix(text);
    const N = mat.length;
    const quiet = 4;
    const cell = Math.max(2, Number(o.cellSize) || 5);
    const dim = (N + quiet * 2) * cell;
    let rects = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c] === 1) {
          rects += `<rect x="${(c + quiet) * cell}" y="${(r + quiet) * cell}" width="${cell}" height="${cell}" fill="#0f172a"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${dim}" height="${dim}" role="img" aria-label="QR Code for ${escXml(String(text).slice(0, 60))}" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;">${rects}</svg>`;
  }

  // ---------- 6. Subset LaTeX -> MathML Renderer ----------
  const LATEX_SYMBOLS = Object.freeze({
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ',
    iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
    sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    pm: '±', mp: '∓', times: '×', div: '÷', cdot: '·', leq: '≤', le: '≤', geq: '≥', ge: '≥',
    neq: '≠', ne: '≠', approx: '≈', equiv: '≡', infty: '∞', to: '→', rightarrow: '→', Rightarrow: '⇒',
    leftarrow: '←', leftrightarrow: '↔', sum: '∑', int: '∫', prod: '∏', partial: '∂', nabla: '∇',
    in: '∈', notin: '∉', subset: '⊂', forall: '∀', exists: '∃', propto: '∝', deg: '°',
  });

  function readBracedGroup(src, idx) {
    while (idx < src.length && /\s/.test(src[idx])) idx++;
    if (idx >= src.length) return { content: '', next: idx };
    if (src[idx] !== '{') {
      // Single command or single char
      if (src[idx] === '\\') {
        const m = src.slice(idx).match(/^\\([A-Za-z]+|.)/);
        if (m) return { content: m[0], next: idx + m[0].length };
      }
      return { content: src[idx], next: idx + 1 };
    }
    let depth = 0;
    const start = idx + 1;
    for (let i = idx; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) return { content: src.slice(start, i), next: i + 1 };
      }
    }
    return { content: src.slice(start), next: src.length };
  }

  function convertLatexBody(src, depth) {
    const d = depth || 0;
    if (d > 40) return `<mtext>${escXml(String(src || '').slice(0, 80))}</mtext>`;
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      if (/\s/.test(src[i])) { i++; continue; }
      if (src[i] === '\\') {
        const m = src.slice(i).match(/^\\([A-Za-z]+|[^A-Za-z])/);
        if (!m) { i++; continue; }
        const cmd = m[1];
        i += m[0].length;
        if (cmd === 'frac') {
          const g1 = readBracedGroup(src, i);
          const g2 = readBracedGroup(src, g1.next);
          i = g2.next;
          tokens.push(`<mfrac><mrow>${convertLatexBody(g1.content, d + 1)}</mrow><mrow>${convertLatexBody(g2.content, d + 1)}</mrow></mfrac>`);
        } else if (cmd === 'sqrt') {
          let rootIdx = null;
          if (src[i] === '[') {
            const close = src.indexOf(']', i);
            if (close !== -1) { rootIdx = src.slice(i + 1, close); i = close + 1; }
          }
          const g = readBracedGroup(src, i);
          i = g.next;
          if (rootIdx !== null) {
            tokens.push(`<mroot><mrow>${convertLatexBody(g.content, d + 1)}</mrow><mrow>${convertLatexBody(rootIdx, d + 1)}</mrow></mroot>`);
          } else {
            tokens.push(`<msqrt><mrow>${convertLatexBody(g.content, d + 1)}</mrow></msqrt>`);
          }
        } else if (cmd === 'vec' || cmd === 'hat' || cmd === 'bar') {
          const g = readBracedGroup(src, i);
          i = g.next;
          const accent = cmd === 'vec' ? '→' : (cmd === 'hat' ? '^' : '¯');
          tokens.push(`<mover accent="true"><mrow>${convertLatexBody(g.content, d + 1)}</mrow><mo>${accent}</mo></mover>`);
        } else if (cmd === 'text' || cmd === 'mathrm') {
          const g = readBracedGroup(src, i);
          i = g.next;
          tokens.push(`<mtext>${escXml(g.content)}</mtext>`);
        } else if (LATEX_SYMBOLS[cmd]) {
          tokens.push(`<mo>${escXml(LATEX_SYMBOLS[cmd])}</mo>`);
        } else {
          tokens.push(`<mi>${escXml(cmd)}</mi>`);
        }
      } else if (src[i] === '{') {
        const g = readBracedGroup(src, i);
        i = g.next;
        tokens.push(`<mrow>${convertLatexBody(g.content, d + 1)}</mrow>`);
      } else if (src[i] === '^' || src[i] === '_') {
        const op = src[i];
        i++;
        const g = readBracedGroup(src, i);
        i = g.next;
        const base = tokens.length ? tokens.pop() : '<mrow></mrow>';
        const script = `<mrow>${convertLatexBody(g.content, d + 1)}</mrow>`;
        // Check if immediately followed by the complementary script for msubsup
        while (i < src.length && /\s/.test(src[i])) i++;
        if ((op === '_' && src[i] === '^') || (op === '^' && src[i] === '_')) {
          const op2 = src[i];
          i++;
          const g2 = readBracedGroup(src, i);
          i = g2.next;
          const script2 = `<mrow>${convertLatexBody(g2.content, d + 1)}</mrow>`;
          const sub = op === '_' ? script : script2;
          const sup = op === '^' ? script : script2;
          tokens.push(`<msubsup>${base}${sub}${sup}</msubsup>`);
        } else {
          tokens.push(op === '^' ? `<msup>${base}${script}</msup>` : `<msub>${base}${script}</msub>`);
        }
      } else if (/[0-9]/.test(src[i])) {
        const m = src.slice(i).match(/^[0-9]+(?:\.[0-9]+)?/);
        tokens.push(`<mn>${m[0]}</mn>`);
        i += m[0].length;
      } else if (/[A-Za-z]/.test(src[i])) {
        tokens.push(`<mi>${src[i]}</mi>`);
        i++;
      } else {
        tokens.push(`<mo>${escXml(src[i])}</mo>`);
        i++;
      }
    }
    return tokens.join('');
  }

  function latexToMathMl(tex, displayBlock) {
    const clean = String(tex || '').trim().replace(/^\$\$|\$\$$/g, '').replace(/^\$|\$$/g, '');
    const mode = displayBlock ? 'block' : 'inline';
    return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${mode}"><mrow>${convertLatexBody(clean)}</mrow></math>`;
  }

  // ---------- 7. Cloze {{blank}} Converter ----------
  function convertClozeTextToHtml(text) {
    const raw = String(text || '');
    const re = /\{\{([^{}]+)\}\}/g;
    let out = '';
    let lastIdx = 0;
    let m;
    while ((m = re.exec(raw))) {
      out += escHtml(raw.slice(lastIdx, m.index));
      out += `<span class="s13-cloze" data-s13-cloze="1" tabindex="0" role="button" title="Click to toggle reveal">${escHtml(m[1].trim())}</span>`;
      lastIdx = re.lastIndex;
    }
    out += escHtml(raw.slice(lastIdx));
    return out;
  }

  // ---------- 8. PDF Paste Cleaners & Glossary Dedupe/Sort ----------
  function joinBrokenHyphens(text) {
    // Rejoin word split across newline with trailing hyphen when continuation starts with lowercase letter
    return String(text || '').replace(/([A-Za-z]+)-\r?\n([a-z]{2,})/g, '$1$2');
  }

  function stripPdfLineBreaks(text) {
    const normalized = String(text || '').replace(/\r\n/g, '\n');
    const paragraphs = normalized.split(/\n{2,}/);
    return paragraphs.map((para) => {
      const rawLines = para.split('\n').filter((l) => l.trim().length > 0);
      const out = [];
      let prevWasHeading = false;
      let prevWasCode = false;
      for (let i = 0; i < rawLines.length; i++) {
        const raw = rawLines[i];
        const isIndentedCode = /^(\s{2,}|\t)/.test(raw) || /^\s*[{}()\[\];]+\s*$/.test(raw) || /^\s*(if|for|while|function|const|let|var|return|def|class)\b/.test(raw);
        const cur = isIndentedCode ? raw.replace(/\s+$/, '') : raw.trim();
        const isList = /^([-*•◦]|\d+[.)]|[a-zA-Z][.)])\s+/.test(cur);
        const isHeading = !isIndentedCode && cur.length <= 54 && !/[.,;:]$/.test(cur) && /^[A-Z0-9\s\-:()]+$/.test(cur);
        if (i === 0 || isList || isHeading || prevWasHeading || isIndentedCode || prevWasCode) {
          out.push(cur);
        } else {
          out[out.length - 1] += ' ' + cur;
        }
        prevWasHeading = isHeading;
        prevWasCode = isIndentedCode;
      }
      return out.join('\n');
    }).join('\n\n');
  }

  function cleanPdfPaste(text) {
    return stripPdfLineBreaks(joinBrokenHyphens(text))
      .split('\n')
      .map((ln) => /^(\s{2,}|\t)/.test(ln) ? ln : ln.replace(/[ \t]{2,}/g, ' '))
      .join('\n')
      .trim();
  }

  function dedupeAndSortGlossary(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const map = new Map();
    lines.forEach((ln) => {
      const m = ln.match(/^([^:—–]+?)\s*([:—–])\s*(.+)$/) || ln.match(/^(.+?)\s+(-)\s+(.+)$/);
      const term = m ? m[1].trim() : ln;
      const def = m ? m[3].trim() : '';
      const key = term.toLowerCase();
      const prev = map.get(key);
      if (!prev || def.length > prev.def.length) {
        map.set(key, { term, def });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => a.term.localeCompare(b.term, undefined, { sensitivity: 'base' }))
      .map((it) => it.def ? `${it.term}: ${it.def}` : it.term)
      .join('\n');
  }

  // ---------- 9. Print Bleed/Crop Marks & PDF/A Archival Metadata Export ----------
  function toWinAnsiSafe(str) {
    return String(str == null ? '' : str)
      .replace(/₹/g, 'Rs.')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2022/g, '*')
      .replace(/\u2026/g, '...')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
  }

  async function buildArchivalWordPdfBytes(plainText, opts, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    const o = opts && typeof opts === 'object' ? opts : {};
    const bleedMm = Math.max(0, Math.min(10, Number(o.bleedMm) || 0));
    const bleedPt = bleedMm * 2.83465;
    const cropMarks = !!o.cropMarks && bleedPt > 0;
    const pdfA = !!o.pdfA;

    const TRIM_W = 595.28; // A4
    const TRIM_H = 841.89;
    const PAGE_W = TRIM_W + bleedPt * 2;
    const PAGE_H = TRIM_H + bleedPt * 2;
    const MARGIN = 54;

    const pdfDoc = await PDFLib.PDFDocument.create();
    pdfDoc.setTitle(String(o.title || 'SDS Word Document'));
    pdfDoc.setAuthor(String(o.author || 'SDS PDF Studio'));
    pdfDoc.setSubject(String(o.subject || (pdfA ? 'PDF/A-1b Archival Document' : 'Document Export')));
    pdfDoc.setKeywords(Array.isArray(o.keywords) ? o.keywords : (pdfA ? ['PDF/A-1b', 'Archival', 'SDS PDF Studio'] : ['SDS PDF Studio']));
    pdfDoc.setCreator('SDS PDF Studio v6 (S13)');
    pdfDoc.setProducer(pdfA ? 'SDS PDF Studio PDF/A-1b Archival Engine' : 'SDS PDF Studio');
    pdfDoc.setCreationDate(new Date());

    const fontReg = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const { rgb } = PDFLib;

    const maxLineW = TRIM_W - MARGIN * 2;
    const rawParas = toWinAnsiSafe(plainText || '').split(/\r?\n/);
    const wrapped = [];
    rawParas.forEach((p) => {
      if (!p.trim()) { wrapped.push(''); return; }
      const words = p.trim().split(/\s+/);
      let line = '';
      for (const w of words) {
        const cand = line ? line + ' ' + w : w;
        if (fontReg.widthOfTextAtSize(cand, 11) <= maxLineW) line = cand;
        else { if (line) wrapped.push(line); line = w; }
      }
      if (line) wrapped.push(line);
    });
    if (!wrapped.length) wrapped.push(' ');

    const LINE_H = 16;
    const linesPerPage = Math.max(10, Math.floor((TRIM_H - MARGIN * 2 - 28) / LINE_H));

    function drawCropMarks(page) {
      if (!cropMarks) return;
      const len = Math.min(bleedPt - 2, 12);
      if (len < 3) return;
      const col = rgb(0.1, 0.1, 0.1);
      const corners = [
        [bleedPt, bleedPt, -1, -1],
        [bleedPt + TRIM_W, bleedPt, 1, -1],
        [bleedPt, bleedPt + TRIM_H, -1, 1],
        [bleedPt + TRIM_W, bleedPt + TRIM_H, 1, 1],
      ];
      corners.forEach(([x, y, dx, dy]) => {
        page.drawLine({ start: { x: x + dx * 2, y }, end: { x: x + dx * (2 + len), y }, thickness: 0.5, color: col });
        page.drawLine({ start: { x, y: y + dy * 2 }, end: { x, y: y + dy * (2 + len) }, thickness: 0.5, color: col });
      });
    }

    for (let start = 0; start < wrapped.length; start += linesPerPage) {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      drawCropMarks(page);
      if (start === 0 && o.title) {
        page.drawText(toWinAnsiSafe(o.title).slice(0, 72), {
          x: bleedPt + MARGIN, y: bleedPt + TRIM_H - MARGIN, size: 15, font: fontBold, color: rgb(0.06, 0.09, 0.16),
        });
      }
      const slice = wrapped.slice(start, start + linesPerPage);
      slice.forEach((ln, idx) => {
        if (!ln) return;
        const y = bleedPt + TRIM_H - MARGIN - (start === 0 && o.title ? 26 : 0) - idx * LINE_H;
        if (y >= bleedPt + MARGIN) {
          page.drawText(ln, { x: bleedPt + MARGIN, y, size: 11, font: fontReg, color: rgb(0.1, 0.14, 0.2) });
        }
      });
      if (pdfA) {
        page.drawText('Archival PDF Metadata Embedded (Info Dict)', {
          x: bleedPt + MARGIN, y: bleedPt + 24, size: 7.5, font: fontReg, color: rgb(0.45, 0.5, 0.58),
        });
      }
    }

    return await pdfDoc.save();
  }

  const api = {
    escHtml,
    escXml,
    OKABE_ITO_PALETTE,
    IAST_CHARS,
    INDIC_SYMBOLS,
    SLASH_COMMANDS,
    filterSlashCommands,
    computeLineDiff,
    buildSlashBlockHtml,
    renderMermaidLiteSvg,
    encodeQrMatrix,
    renderQrSvg,
    latexToMathMl,
    convertClozeTextToHtml,
    joinBrokenHyphens,
    stripPdfLineBreaks,
    cleanPdfPaste,
    dedupeAndSortGlossary,
    toWinAnsiSafe,
    buildArchivalWordPdfBytes,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsV6S13Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6 — Sprint S13: Word Slash Blocks & Study/Paste UI
 * Zero Layer-1 top-bar bloat: inline / menu + #s3WordRibbon + Ctrl+K
 * ========================================================================= */
(function () {
  'use strict';

  const E = window.__sdsV6S13Engine;
  if (!E) return;

  const byId = (id) => document.getElementById(id);

  function toast(msg) {
    const el = byId('toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove('show'), 2600);
    }
  }

  function wordEditor() { return byId('s3WordEditor'); }
  function triggerWordInput() {
    const ed = wordEditor();
    if (ed) ed.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // ---------- Modal Host ----------
  function ensureS13Modal() {
    let host = byId('s13ModalHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 's13ModalHost';
      host.className = 's7-modal-backdrop hidden';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (ev) => { if (ev.target === host) closeS13Modal(); });
      document.body.appendChild(host);
    }
    return host;
  }

  function openS13Modal(title, bodyHtml, onMount) {
    captureEditorRange();
    const host = ensureS13Modal();
    host.innerHTML = `
      <div class="s7-modal-card" style="max-width:640px;width:94vw;max-height:86vh;display:flex;flex-direction:column;">
        <div class="s7-modal-hdr">
          <span style="font-weight:700;">${E.escHtml(title)}</span>
          <button id="s13ModalCloseBtn" type="button" class="s7-btn">✕</button>
        </div>
        <div id="s13ModalBody" class="s7-modal-body" style="overflow-y:auto;max-height:74vh;">${bodyHtml}</div>
      </div>`;
    host.classList.remove('hidden');
    byId('s13ModalCloseBtn')?.addEventListener('click', closeS13Modal);
    if (typeof onMount === 'function') onMount(byId('s13ModalBody'));
  }

  function closeS13Modal() {
    const host = byId('s13ModalHost');
    if (host) { host.classList.add('hidden'); host.innerHTML = ''; }
  }

  let savedEditorRange = null;

  function captureEditorRange() {
    const ed = wordEditor();
    const sel = window.getSelection();
    if (ed && sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      savedEditorRange = sel.getRangeAt(0).cloneRange();
    }
  }

  function insertHtmlAtCaret(htmlStr) {
    const ed = wordEditor();
    if (!ed) return;
    ed.focus();
    const sel = window.getSelection();
    let range = null;
    if (savedEditorRange && ed.contains(savedEditorRange.startContainer)) {
      range = savedEditorRange.cloneRange();
      savedEditorRange = null;
    } else if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      range = sel.getRangeAt(0);
    }
    if (range && sel) {
      range.deleteContents();
      const tpl = document.createElement('template');
      tpl.innerHTML = htmlStr;
      const frag = tpl.content;
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        const nextRange = document.createRange();
        nextRange.setStartAfter(last);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    } else {
      ed.insertAdjacentHTML('beforeend', htmlStr);
    }
    triggerWordInput();
  }

  // ---------- 1. Inline / Slash Command Menu Engine ----------
  let slashMenuEl = null;
  let slashItems = [];
  let slashActiveIdx = 0;
  let slashAnchor = null; // { node, startOffset, endOffset }

  function closeSlashMenu() {
    if (slashMenuEl) slashMenuEl.classList.add('hidden');
    slashAnchor = null;
  }

  function ensureSlashMenu() {
    if (!slashMenuEl) {
      slashMenuEl = document.createElement('div');
      slashMenuEl.id = 's13SlashMenu';
      slashMenuEl.className = 'hidden';
      slashMenuEl.setAttribute('role', 'listbox');
      slashMenuEl.style.cssText = 'position:fixed;z-index:10040;width:290px;max-height:280px;overflow-y:auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,0.18);padding:4px;font-size:12px;';
      document.body.appendChild(slashMenuEl);
      document.addEventListener('pointerdown', (ev) => {
        if (!slashMenuEl || slashMenuEl.classList.contains('hidden')) return;
        if (!slashMenuEl.contains(ev.target) && ev.target?.id !== 's13BlocksBtn') closeSlashMenu();
      });
    }
    return slashMenuEl;
  }

  function renderSlashMenu(query, rect) {
    const menu = ensureSlashMenu();
    slashItems = E.filterSlashCommands(query);
    if (!slashItems.length) { closeSlashMenu(); return; }
    slashActiveIdx = Math.max(0, Math.min(slashActiveIdx, slashItems.length - 1));
    menu.innerHTML = slashItems.map((it, i) => `
      <button type="button" class="s13-slash-item" data-idx="${i}" style="display:flex;flex-direction:column;width:100%;text-align:left;padding:6px 8px;border:none;border-radius:6px;cursor:pointer;background:${i === slashActiveIdx ? '#eff6ff' : 'transparent'};">
        <span style="font-weight:700;color:#0f172a;">${E.escHtml(it.cmd)} <span style="font-weight:500;color:#2563eb;">${E.escHtml(it.label)}</span></span>
        <span style="font-size:11px;color:#64748b;">${E.escHtml(it.desc)}</span>
      </button>`).join('');
    menu.querySelectorAll('.s13-slash-item').forEach((btn) => {
      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        executeSlashCommand(slashItems[parseInt(btn.dataset.idx, 10)]);
      });
    });
    const left = Math.max(12, Math.min((rect ? rect.left : 80), window.innerWidth - 310));
    const top = Math.max(12, Math.min((rect ? rect.bottom + 6 : 140), window.innerHeight - 290));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.classList.remove('hidden');
  }

  function removeSlashTriggerToken() {
    if (!slashAnchor || !slashAnchor.node || !slashAnchor.node.parentNode) return;
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.setStart(slashAnchor.node, slashAnchor.startOffset);
      range.setEnd(slashAnchor.node, slashAnchor.endOffset);
      range.deleteContents();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (_) {}
  }

  function executeSlashCommand(item) {
    if (!item) return;
    removeSlashTriggerToken();
    captureEditorRange();
    closeSlashMenu();
    if (item.id === 'mermaid-lite') { openMermaidModal(); return; }
    if (item.id === 'qr') { openQrModal(); return; }
    if (item.id === 'math') { openMathModal(); return; }
    if (item.id === 'diff-box') { openDiffBoxModal(); return; }
    if (item.id === 'cloze') { openClozeModal(); return; }
    if (item.id === 'iast') { openIastPaletteModal(); return; }
    if (item.id === 'clean-paste') { openCleanPasteModal(); return; }
    const html = E.buildSlashBlockHtml(item.id);
    if (html) {
      insertHtmlAtCaret(html);
      toast('Inserted ' + item.label);
    }
  }

  // ---------- 2. Dedicated Modals (Mermaid-Lite, QR, MathML, Diff, Cloze, IAST/Okabe-Ito, Clean Paste, Archival PDF) ----------
  function openMermaidModal() {
    openS13Modal('Insert /mermaid-lite Pure-SVG Diagram', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <textarea id="s13MermaidIn" rows="5" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:8px;font-family:monospace;">graph LR
A[Input Force] -->|F = ma| B{Friction?}
B -->|Yes| C(Subtract μN)
B -->|No| D((Accelerate))</textarea>
        <div id="s13MermaidPrev" style="border:1px solid #e2e8f0;border-radius:8px;padding:8px;background:#f8fafc;overflow:auto;"></div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="s13InsertMermaidBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Insert SVG Diagram</button>
        </div>
      </div>
    `, () => {
      const inp = byId('s13MermaidIn'), prev = byId('s13MermaidPrev');
      const refresh = () => { if (prev && inp) prev.innerHTML = E.renderMermaidLiteSvg(inp.value); };
      inp?.addEventListener('input', refresh);
      refresh();
      byId('s13InsertMermaidBtn')?.addEventListener('click', () => {
        const svg = E.renderMermaidLiteSvg(inp.value);
        insertHtmlAtCaret(`<div class="s13-block s13-mermaid" data-s13-block="mermaid-lite" contenteditable="false" style="margin:12px 0;text-align:center;">${svg}</div><p><br></p>`);
        closeS13Modal();
        toast('Inserted Mermaid-Lite SVG diagram');
      });
    });
  }

  function openQrModal() {
    openS13Modal('Insert Offline QR Code (/qr)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <label>URL or Text (up to 78 UTF-8 bytes):
          <input id="s13QrIn" type="text" value="https://durgacharan1720-cmd.github.io/Sds-pdf-studio/" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;margin-top:4px;">
        </label>
        <div id="s13QrPrev" style="text-align:center;padding:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="s13InsertQrBtn" type="button" class="s7-btn" style="background:#0f172a;color:#fff;font-weight:600;">Insert QR Code</button>
        </div>
      </div>
    `, () => {
      const inp = byId('s13QrIn'), prev = byId('s13QrPrev');
      const refresh = () => {
        try { prev.innerHTML = E.renderQrSvg(inp.value, { cellSize: 5 }); }
        catch (err) { prev.innerHTML = `<span style="color:#dc2626;">${E.escHtml(err.message)}</span>`; }
      };
      inp?.addEventListener('input', refresh);
      refresh();
      byId('s13InsertQrBtn')?.addEventListener('click', () => {
        try {
          const svg = E.renderQrSvg(inp.value, { cellSize: 4 });
          insertHtmlAtCaret(`<figure class="s13-block s13-qr" data-s13-block="qr" contenteditable="false" style="display:inline-block;text-align:center;margin:8px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;">${svg}<figcaption style="font-size:10px;color:#475569;margin-top:4px;max-width:160px;word-break:break-all;">${E.escHtml(inp.value)}</figcaption></figure><p><br></p>`);
          closeS13Modal();
          toast('Inserted Offline QR Code');
        } catch (err) { toast(err.message); }
      });
    });
  }

  function openMathModal() {
    openS13Modal('Insert Equation — Subset LaTeX → Native MathML', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <label>LaTeX Expression:
          <input id="s13MathIn" type="text" value="x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-family:monospace;margin-top:4px;">
        </label>
        <label style="display:flex;align-items:center;gap:6px;"><input id="s13MathBlockChk" type="checkbox" checked> Display (centered block equation)</label>
        <div id="s13MathPrev" style="padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:20px;text-align:center;"></div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="s13InsertMathBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Insert MathML</button>
        </div>
      </div>
    `, () => {
      const inp = byId('s13MathIn'), blk = byId('s13MathBlockChk'), prev = byId('s13MathPrev');
      const refresh = () => { if (prev && inp) prev.innerHTML = E.latexToMathMl(inp.value, !!blk?.checked); };
      inp?.addEventListener('input', refresh);
      blk?.addEventListener('change', refresh);
      refresh();
      byId('s13InsertMathBtn')?.addEventListener('click', () => {
        const mml = E.latexToMathMl(inp.value, !!blk?.checked);
        const wrap = blk?.checked
          ? `<div class="s13-block s13-math" data-s13-block="math" style="text-align:center;margin:10px 0;font-size:1.15em;">${mml}</div><p><br></p>`
          : `<span class="s13-math-inline" data-s13-block="math">${mml}</span>&nbsp;`;
        insertHtmlAtCaret(wrap);
        closeS13Modal();
        toast('Inserted MathML equation');
      });
    });
  }

  function openDiffBoxModal() {
    openS13Modal('Insert /diff-box Comparison', `
      <div style="font-size:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <label>Before:<textarea id="s13DiffA" rows="5" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-family:monospace;">PV = nRT
Ideal gas law</textarea></label>
        <label>After:<textarea id="s13DiffB" rows="5" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-family:monospace;">(P + an^2/V^2)(V - nb) = nRT
Van der Waals real gas</textarea></label>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:10px;">
        <button id="s13InsertDiffBtn" type="button" class="s7-btn" style="background:#0f172a;color:#fff;">Insert Diff Box</button>
      </div>
    `, () => {
      byId('s13InsertDiffBtn')?.addEventListener('click', () => {
        insertHtmlAtCaret(E.buildSlashBlockHtml('diff-box', { before: byId('s13DiffA').value, after: byId('s13DiffB').value }));
        closeS13Modal();
        toast('Inserted Diff Box');
      });
    });
  }

  function openClozeModal() {
    openS13Modal('Cloze {{blank}} Active Recall', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <label>Wrap answers in <code>{{double braces}}</code>:
          <textarea id="s13ClozeIn" rows="3" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;margin-top:4px;">The SI unit of magnetic flux is the {{Weber (Wb)}} and flux density is {{Tesla (T)}}.</textarea>
        </label>
        <div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;">
            <button id="s13HideAllClozeBtn" type="button" class="s7-btn">Hide All Clozes in Doc</button>
            <button id="s13ShowAllClozeBtn" type="button" class="s7-btn">Reveal All Clozes</button>
          </div>
          <button id="s13InsertClozeBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Insert Cloze Sentence</button>
        </div>
      </div>
    `, () => {
      byId('s13InsertClozeBtn')?.addEventListener('click', () => {
        insertHtmlAtCaret(`<p>${E.convertClozeTextToHtml(byId('s13ClozeIn').value)}</p>`);
        closeS13Modal();
        toast('Inserted Cloze blanks (click any blank to reveal)');
      });
      byId('s13HideAllClozeBtn')?.addEventListener('click', () => {
        wordEditor()?.querySelectorAll('.s13-cloze').forEach((n) => n.classList.remove('is-revealed'));
        toast('All cloze blanks hidden');
      });
      byId('s13ShowAllClozeBtn')?.addEventListener('click', () => {
        wordEditor()?.querySelectorAll('.s13-cloze').forEach((n) => n.classList.add('is-revealed'));
        toast('All cloze blanks revealed');
      });
    });
  }

  function openIastPaletteModal() {
    const iastBtns = E.IAST_CHARS.map((c) => `<button type="button" class="s7-btn s13-sym-btn" data-sym="${E.escHtml(c)}" style="min-width:32px;font-size:15px;">${E.escHtml(c)}</button>`).join('');
    const indBtns = E.INDIC_SYMBOLS.map((c) => `<button type="button" class="s7-btn s13-sym-btn" data-sym="${E.escHtml(c)}" style="min-width:32px;font-size:15px;">${E.escHtml(c)}</button>`).join('');
    const palBtns = E.OKABE_ITO_PALETTE.map((p) => `<button type="button" class="s7-btn s13-pal-btn" data-hex="${p.hex}" data-bg="${p.bg}" style="border-left:6px solid ${p.hex};background:${p.bg};color:#0f172a;">${E.escHtml(p.name)}</button>`).join('');

    openS13Modal('IAST / Indic Picker & Okabe-Ito Color-Blind-Safe Palette', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div><div style="font-weight:700;margin-bottom:6px;">IAST Diacritics (Click to insert at cursor)</div><div style="display:flex;flex-wrap:wrap;gap:4px;">${iastBtns}</div></div>
        <div><div style="font-weight:700;margin-bottom:6px;">Indic &amp; Scientific Symbols</div><div style="display:flex;flex-wrap:wrap;gap:4px;">${indBtns}</div></div>
        <div><div style="font-weight:700;margin-bottom:6px;">Okabe-Ito Accessible Highlight Swatches (applies to selection)</div><div style="display:flex;flex-wrap:wrap;gap:6px;">${palBtns}</div></div>
      </div>
    `, (body) => {
      body.querySelectorAll('.s13-sym-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          insertHtmlAtCaret(E.escHtml(btn.dataset.sym));
          toast('Inserted ' + btn.dataset.sym);
        });
      });
      body.querySelectorAll('.s13-pal-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ed = wordEditor();
          if (ed) {
            ed.focus();
            document.execCommand('hiliteColor', false, btn.dataset.bg);
            document.execCommand('foreColor', false, btn.dataset.hex === '#F0E442' ? '#0f172a' : btn.dataset.hex);
            triggerWordInput();
          }
          toast('Applied Okabe-Ito swatch');
        });
      });
    });
  }

  function openCleanPasteModal() {
    openS13Modal('PDF Paste Cleaners & Glossary Dedupe/Sort', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <label>Paste raw PDF text or glossary lines:
          <textarea id="s13CleanIn" rows="7" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:8px;margin-top:4px;" placeholder="Paste messy PDF text with broken hy-&#10;phens or hard line breaks..."></textarea>
        </label>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button id="s13ActCleanAll" type="button" class="s7-btn" style="background:#0072B2;color:#fff;">Clean PDF Paste (All)</button>
          <button id="s13ActHyphens" type="button" class="s7-btn">Join Broken Hyphens</button>
          <button id="s13ActBreaks" type="button" class="s7-btn">Strip PDF Line Breaks</button>
          <button id="s13ActGlossary" type="button" class="s7-btn">Dedupe &amp; Sort Glossary (A→Z)</button>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="s13CleanInsertBtn" type="button" class="s7-btn" style="background:#009E73;color:#fff;font-weight:600;">Insert Cleaned Text into Doc</button>
        </div>
      </div>
    `, () => {
      const inp = byId('s13CleanIn');
      byId('s13ActCleanAll')?.addEventListener('click', () => { inp.value = E.cleanPdfPaste(inp.value); toast('Cleaned PDF paste'); });
      byId('s13ActHyphens')?.addEventListener('click', () => { inp.value = E.joinBrokenHyphens(inp.value); toast('Joined broken hyphens'); });
      byId('s13ActBreaks')?.addEventListener('click', () => { inp.value = E.stripPdfLineBreaks(inp.value); toast('Stripped single PDF line breaks'); });
      byId('s13ActGlossary')?.addEventListener('click', () => { inp.value = E.dedupeAndSortGlossary(inp.value); toast('Deduplicated & sorted glossary A→Z'); });
      byId('s13CleanInsertBtn')?.addEventListener('click', () => {
        const paras = String(inp.value || '').split(/\n{2,}/).filter(Boolean)
          .map((p) => `<p>${E.escHtml(p).replace(/\n/g, '<br>')}</p>`).join('');
        if (paras) insertHtmlAtCaret(paras);
        closeS13Modal();
        toast('Inserted cleaned text');
      });
    });
  }

  function openArchivalPdfModal() {
    openS13Modal('Print Bleed, Crop Marks & PDF/A-1b Archival Export', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <label>Document Title:<input id="s13PdfTitle" type="text" value="SDS Word Document" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:5px;margin-top:3px;"></label>
          <label>Author:<input id="s13PdfAuthor" type="text" value="SDS PDF Studio" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:5px;margin-top:3px;"></label>
          <label>Print Bleed (mm):
            <select id="s13PdfBleed" class="s7-select" style="width:100%;margin-top:3px;">
              <option value="0">0 mm (Standard A4)</option>
              <option value="3" selected>3 mm (Standard Print Bleed)</option>
              <option value="5">5 mm (Wide Print Bleed)</option>
            </select>
          </label>
          <div style="display:flex;flex-direction:column;justify-content:center;gap:6px;padding-top:14px;">
            <label style="display:flex;align-items:center;gap:6px;"><input id="s13PdfCropChk" type="checkbox" checked> Draw Corner Crop Marks</label>
            <label style="display:flex;align-items:center;gap:6px;"><input id="s13PdfAChk" type="checkbox" checked> Embed PDF/A-1b Archival Metadata</label>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="s13ExportArchivalBtn" type="button" class="s7-btn" style="background:#0f172a;color:#fff;font-weight:600;">Export Print / PDF-A File</button>
        </div>
      </div>
    `, () => {
      byId('s13ExportArchivalBtn')?.addEventListener('click', async () => {
        try {
          const ed = wordEditor();
          const plain = ed ? ed.innerText : '';
          const title = byId('s13PdfTitle')?.value || 'SDS Word Document';
          const bytes = await E.buildArchivalWordPdfBytes(plain, {
            title,
            author: byId('s13PdfAuthor')?.value || 'SDS PDF Studio',
            bleedMm: Number(byId('s13PdfBleed')?.value || 0),
            cropMarks: !!byId('s13PdfCropChk')?.checked,
            pdfA: !!byId('s13PdfAChk')?.checked,
          }, window.PDFLib);
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = title.replace(/[^\w.-]+/g, '_') + '_archival.pdf';
          window.__sdsClickAnchor(a);
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          closeS13Modal();
          toast('Exported Bleed/Crop PDF/A-1b document');
        } catch (err) {
          toast('Export failed: ' + (err.message || err));
        }
      });
    });
  }

  // ---------- 3. Track Changes Mode & Typewriter Scroll ----------
  let trackChangesActive = false;
  let typewriterActive = false;

  function openTrackChangesModal() {
    const ed = wordEditor();
    const insCount = ed ? ed.querySelectorAll('ins.s13-tc-ins').length : 0;
    const delCount = ed ? ed.querySelectorAll('del.s13-tc-del').length : 0;
    openS13Modal('Track Changes (Insertions & Deletions)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <div>Status: <strong>${trackChangesActive ? 'ACTIVE (recording edits)' : 'OFF'}</strong> · Pending: <strong>${insCount}</strong> insertion(s), <strong>${delCount}</strong> deletion(s)</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button id="s13TcToggleBtn" type="button" class="s7-btn" style="background:${trackChangesActive ? '#D55E00' : '#0072B2'};color:#fff;">${trackChangesActive ? 'Turn OFF Track Changes' : 'Turn ON Track Changes'}</button>
          <button id="s13TcAcceptAll" type="button" class="s7-btn" style="background:#009E73;color:#fff;">Accept All Changes</button>
          <button id="s13TcRejectAll" type="button" class="s7-btn" style="background:#dc2626;color:#fff;">Reject All Changes</button>
        </div>
      </div>
    `, () => {
      byId('s13TcToggleBtn')?.addEventListener('click', () => {
        trackChangesActive = !trackChangesActive;
        byId('s13TrackBtn')?.classList.toggle('is-active', trackChangesActive);
        toast('Track Changes ' + (trackChangesActive ? 'ON' : 'OFF'));
        openTrackChangesModal();
      });
      byId('s13TcAcceptAll')?.addEventListener('click', () => {
        if (!ed) return;
        ed.querySelectorAll('del.s13-tc-del').forEach((n) => n.remove());
        ed.querySelectorAll('ins.s13-tc-ins').forEach((n) => { n.replaceWith(...Array.from(n.childNodes)); });
        triggerWordInput();
        closeS13Modal();
        toast('Accepted all tracked changes');
      });
      byId('s13TcRejectAll')?.addEventListener('click', () => {
        if (!ed) return;
        ed.querySelectorAll('ins.s13-tc-ins').forEach((n) => n.remove());
        ed.querySelectorAll('del.s13-tc-del').forEach((n) => { n.replaceWith(...Array.from(n.childNodes)); });
        triggerWordInput();
        closeS13Modal();
        toast('Rejected all tracked changes');
      });
    });
  }

  function toggleTypewriterScroll() {
    typewriterActive = !typewriterActive;
    byId('s13TypewriterBtn')?.classList.toggle('is-active', typewriterActive);
    toast('Typewriter Scroll ' + (typewriterActive ? 'ON (caret stays centered)' : 'OFF'));
  }

  // ---------- 4. Editor Event Bindings (Slash Menu, Checklist Progress, Cloze Click, Track Changes, Typewriter) ----------
  function bindWordEditorS13() {
    const ed = wordEditor();
    if (!ed || ed.dataset.s13Bound) return;
    ed.dataset.s13Bound = '1';

    // Interactive Checklist Progress & Cloze click-to-reveal
    ed.addEventListener('change', (ev) => {
      if (!ev.target || !ev.target.classList?.contains('s13-chk-item')) return;
      const box = ev.target.closest('[data-s13-checklist]');
      if (!box) return;
      const items = Array.from(box.querySelectorAll('.s13-chk-item'));
      const done = items.filter((c) => c.checked).length;
      const pct = items.length ? Math.round((done / items.length) * 100) : 0;
      const lbl = box.querySelector('.s13-chk-label');
      const bar = box.querySelector('.s13-chk-bar');
      if (lbl) lbl.textContent = `${done} / ${items.length} (${pct}%)`;
      if (bar) bar.style.width = pct + '%';
      triggerWordInput();
    });

    ed.addEventListener('click', (ev) => {
      const cloze = ev.target?.closest?.('.s13-cloze');
      if (cloze) {
        cloze.classList.toggle('is-revealed');
      }
    });

    ed.addEventListener('keydown', (ev) => {
      const cloze = ev.target?.closest?.('.s13-cloze');
      if (cloze && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        cloze.classList.toggle('is-revealed');
      }
    });

    // Track Changes beforeinput interception (coalesces adjacent <ins> & tracks single-char Backspace)
    ed.addEventListener('beforeinput', (ev) => {
      if (!trackChangesActive || ev.isComposing) return;
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      if (ev.inputType === 'insertText' && ev.data) {
        ev.preventDefault();
        const anchorEl = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
        const existingIns = anchorEl?.closest?.('ins.s13-tc-ins');
        if (existingIns && sel.isCollapsed && sel.anchorNode.nodeType === 3) {
          const off = sel.anchorOffset;
          const t = sel.anchorNode.textContent || '';
          sel.anchorNode.textContent = t.slice(0, off) + ev.data + t.slice(off);
          const r = document.createRange();
          r.setStart(sel.anchorNode, off + ev.data.length);
          r.collapse(true);
          sel.removeAllRanges();
          sel.addRange(r);
          triggerWordInput();
        } else {
          insertHtmlAtCaret(`<ins class="s13-tc-ins" style="background:#dcfce7;color:#166534;text-decoration:underline;">${E.escHtml(ev.data)}</ins>`);
        }
      } else if (ev.inputType === 'deleteContentBackward') {
        if (!sel.isCollapsed) {
          ev.preventDefault();
          const txt = sel.toString();
          insertHtmlAtCaret(`<del class="s13-tc-del" style="background:#fee2e2;color:#991b1b;text-decoration:line-through;">${E.escHtml(txt)}</del>`);
        } else if (sel.anchorNode && sel.anchorNode.nodeType === 3 && sel.anchorOffset > 0) {
          ev.preventDefault();
          const node = sel.anchorNode;
          const off = sel.anchorOffset;
          const range = document.createRange();
          range.setStart(node, off - 1);
          range.setEnd(node, off);
          const ch = range.toString();
          range.deleteContents();
          const del = document.createElement('del');
          del.className = 's13-tc-del';
          del.style.cssText = 'background:#fee2e2;color:#991b1b;text-decoration:line-through;';
          del.textContent = ch;
          range.insertNode(del);
          const nextR = document.createRange();
          nextR.setStartBefore(del);
          nextR.collapse(true);
          sel.removeAllRanges();
          sel.addRange(nextR);
          triggerWordInput();
        }
      }
    });

    // Slash menu key navigation & trigger detection
    ed.addEventListener('keydown', (ev) => {
      if (ev.isComposing || ev.keyCode === 229) return;
      if (slashMenuEl && !slashMenuEl.classList.contains('hidden')) {
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          slashActiveIdx = (slashActiveIdx + 1) % Math.max(1, slashItems.length);
          renderSlashMenu(slashAnchor?.query || '', slashAnchor?.rect);
          return;
        }
        if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          slashActiveIdx = (slashActiveIdx - 1 + slashItems.length) % Math.max(1, slashItems.length);
          renderSlashMenu(slashAnchor?.query || '', slashAnchor?.rect);
          return;
        }
        if (ev.key === 'Enter' || ev.key === 'Tab') {
          ev.preventDefault();
          executeSlashCommand(slashItems[slashActiveIdx]);
          return;
        }
        if (ev.key === 'Escape') {
          ev.preventDefault();
          closeSlashMenu();
          return;
        }
      }
    });

    ed.addEventListener('keyup', (ev) => {
      if (ev.isComposing || ev.keyCode === 229) return;
      if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab'].includes(ev.key)) return;

      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !sel.isCollapsed) { closeSlashMenu(); return; }
      const range = sel.getRangeAt(0);
      const node = range.startContainer;
      if (node && node.nodeType === 3) {
        const before = node.textContent.slice(0, range.startOffset);
        const m = before.match(/(?:^|\s)(\/[a-z0-9-]*)$/i);
        if (m) {
          const token = m[1];
          const rect = range.getBoundingClientRect();
          slashAnchor = { node, startOffset: range.startOffset - token.length, endOffset: range.startOffset, query: token, rect };
          slashActiveIdx = 0;
          renderSlashMenu(token, rect);
        } else {
          closeSlashMenu();
        }
      } else {
        closeSlashMenu();
      }

      // Typewriter scroll centering
      if (typewriterActive) {
        const stage = byId('s3WordStage');
        const rect = range.getBoundingClientRect();
        if (stage && rect && rect.height) {
          const stageRect = stage.getBoundingClientRect();
          const delta = (rect.top - stageRect.top) - (stageRect.height * 0.45);
          const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
          stage.scrollBy({ top: delta, behavior: reduced ? 'auto' : 'smooth' });
        }
      }
    });
  }

  // ---------- 5. Mount Contextual Controls inside #s3WordRibbon (Zero Layer-1 Bloat) ----------
  function mountS13WordRibbon() {
    const ribbon = byId('s3WordRibbon');
    if (!ribbon || byId('s13BlocksBtn')) return;

    const btns = [
      { id: 's13BlocksBtn', text: '/Blocks', title: 'Open / Slash Blocks Menu', fn: () => { const ed = wordEditor(); if (ed) { ed.focus(); const r = ed.getBoundingClientRect(); slashAnchor = null; slashActiveIdx = 0; renderSlashMenu('', { left: r.left + 40, bottom: r.top + 48 }); } } },
      { id: 's13IastBtn', text: 'IAST/Pal', title: 'IAST/Indic Picker & Okabe-Ito Palette', fn: openIastPaletteModal },
      { id: 's13ClozeBtn', text: 'Cloze', title: 'Cloze {{blank}} Active Recall', fn: openClozeModal },
      { id: 's13CleanBtn', text: 'Clean Paste', title: 'Strip PDF Line Breaks, Join Hyphens & Sort Glossary', fn: openCleanPasteModal },
      { id: 's13TrackBtn', text: 'Track', title: 'Track Changes (Insertions/Deletions)', fn: openTrackChangesModal },
      { id: 's13TypewriterBtn', text: 'Typewriter', title: 'Toggle Typewriter Scroll Mode', fn: toggleTypewriterScroll },
      { id: 's13ArchivalBtn', text: 'Bleed/PDF-A', title: 'Print Bleed, Crop Marks & PDF/A-1b Export', fn: openArchivalPdfModal },
    ];

    btns.forEach((cfg) => {
      const b = document.createElement('button');
      b.id = cfg.id;
      b.type = 'button';
      b.className = 's3-rbtn';
      b.textContent = cfg.text;
      b.title = cfg.title;
      b.addEventListener('click', cfg.fn);
      ribbon.appendChild(b);
    });
  }

  // Register Ctrl+K Command Palette commands
  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Word: Insert / Slash Block (Callout, Timeline, Rubric, Flashcard, Checklist)', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); byId('s13BlocksBtn')?.click(); } },
    { label: 'Word: Insert /mermaid-lite Pure-SVG Flowchart', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openMermaidModal(); } },
    { label: 'Word: Insert Offline QR Code (/qr)', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openQrModal(); } },
    { label: 'Word: Insert MathML Equation (/math)', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openMathModal(); } },
    { label: 'Word: Cloze {{blank}} Active Recall', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openClozeModal(); } },
    { label: 'Word: IAST/Indic Picker & Okabe-Ito Palette', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openIastPaletteModal(); } },
    { label: 'Word: Clean PDF Paste & Dedupe/Sort Glossary', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openCleanPasteModal(); } },
    { label: 'Word: Track Changes & Accept/Reject', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openTrackChangesModal(); } },
    { label: 'Word: Toggle Typewriter Scroll Mode', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); toggleTypewriterScroll(); } },
    { label: 'Word: Export Print Bleed/Crop & PDF/A-1b', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openArchivalPdfModal(); } },
  ]);

  window.__sdsV6S13 = {
    version: 'v6.0-S13',
    engine: E,
    openMermaidModal,
    openQrModal,
    openMathModal,
    openDiffBoxModal,
    openClozeModal,
    openIastPaletteModal,
    openCleanPasteModal,
    openTrackChangesModal,
    openArchivalPdfModal,
    toggleTypewriterScroll,
  };

  function bootS13() {
    mountS13WordRibbon();
    bindWordEditorS13();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootS13);
  } else {
    bootS13();
  }
})();
;

/* --- [block 23] id="s14WordAiPdfScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6 — Sprint S14 (B14 Hardened): Word AI Intents & Ctrl+K PDF Power Engine
 * Pure logic + PDFLib module (DOM-independent, 100% Node V8 testable)
 * ========================================================================= */
(function (root) {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- 1. Word Text Transforms ----------
  function removeDuplicateLines(text, caseInsensitive) {
    const lines = String(text || '').split(/\r?\n/);
    const seen = new Set();
    const out = [];
    for (const ln of lines) {
      const trimmed = ln.trim();
      if (!trimmed) { out.push(ln); continue; }
      const key = caseInsensitive ? trimmed.toLowerCase() : trimmed;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(ln);
      }
    }
    return out.join('\n');
  }

  function wrapDelimiters(text, prefix, suffix) {
    const pre = String(prefix == null ? '"' : prefix);
    const suf = String(suffix == null ? pre : suffix);
    return String(text || '').split(/\r?\n/).map((ln) => {
      if (!ln.trim()) return ln;
      return pre + ln + suf;
    }).join('\n');
  }

  function reverseLines(text) {
    return String(text || '').split(/\r?\n/).reverse().join('\n');
  }

  function findColonOutsideUrl(ln) {
    const m = /:(?!\/\/)/.exec(ln);
    return m ? m.index : -1;
  }

  function listToTableHtml(text, delimiter) {
    const delim = delimiter || ':';
    const lines = String(text || '').split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-*•◦]|\d+[.)])\s+/, '').trim()).filter(Boolean);
    if (!lines.length) return '';
    const rows = lines.map((ln) => {
      if (delim === '\\t' || delim === '\t') return ln.split('\t').map((c) => c.trim());
      if (delim === '|') return ln.split('|').map((c) => c.trim()).filter((c, i, arr) => !(c === '' && (i === 0 || i === arr.length - 1)));
      const idx = delim === ':' ? findColonOutsideUrl(ln) : ln.indexOf(delim);
      if (idx === -1) return [ln, ''];
      return [ln.slice(0, idx).trim(), ln.slice(idx + delim.length).trim()];
    });
    const maxCols = Math.max(1, ...rows.map((r) => r.length));
    const trHtml = rows.map((r, rIdx) => {
      const tag = rIdx === 0 ? 'th' : 'td';
      const cells = Array.from({ length: maxCols }, (_, c) => `<${tag} style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">${escHtml(r[c] || '')}</${tag}>`).join('');
      return `<tr${rIdx === 0 ? ' style="background:#f1f5f9;"' : ''}>${cells}</tr>`;
    }).join('');
    return `<table class="s14-converted-table" style="width:100%;border-collapse:collapse;margin:10px 0;font-size:13px;"><tbody>${trHtml}</tbody></table><p><br></p>`;
  }

  function tableRowsToListText(rows, bullet) {
    const b = bullet || '- ';
    if (!Array.isArray(rows) || !rows.length) return '';
    return rows.map((r) => b + r.map((c) => String(c == null ? '' : c).trim()).filter(Boolean).join(': ')).join('\n');
  }

  function paragraphsToQaHtml(text) {
    const blocks = String(text || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    if (!blocks.length) return '';
    const pairs = [];
    for (let i = 0; i < blocks.length; i += 2) {
      const q = blocks[i].replace(/^Q\d*[:.)]\s*/i, '').trim();
      const a = (blocks[i + 1] || '(Add answer)').replace(/^A\d*[:.)]\s*/i, '').trim();
      pairs.push({ q, a });
    }
    return pairs.map((p, idx) => `
      <div class="s14-qa-card" data-s14-qa="1" style="border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin:8px 0;background:#ffffff;">
        <div style="font-weight:700;color:#0f172a;">Q${idx + 1}: ${escHtml(p.q)}</div>
        <div style="margin-top:4px;color:#334155;"><strong>A:</strong> ${escHtml(p.a)}</div>
      </div>`).join('') + '<p><br></p>';
  }

  function qaTextToParagraphs(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^(?:Q\d*|A\d*)\s*[:.)]\s*/i, '').trim())
      .filter(Boolean)
      .join('\n\n');
  }

  // ---------- 2. Readability (Flesch-Kincaid), Heatmap, Passive Voice & Word Frequency ----------
  const ABBREV_SENTINEL = '\uE000';
  const ABBREV_RE = /\b(Dr|Prof|Mr|Mrs|Ms|Sr|Jr|St|vs|etc|Fig|No|Eq|Vol|al)\./gi;
  const MULTI_ABBREV_RE = /\b(e\.g|i\.e|p\.m|a\.m|U\.S|U\.K)\./gi;

  function splitSentences(text) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const protectedText = raw
      .replace(MULTI_ABBREV_RE, (m) => m.replace(/\./g, ABBREV_SENTINEL))
      .replace(ABBREV_RE, (_, w) => w + ABBREV_SENTINEL);
    return protectedText
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.replace(/\uE000/g, '.').trim())
      .filter(Boolean);
  }

  function countSyllables(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = cleaned.match(/[aeiouy]{1,2}/g);
    return Math.max(1, m ? m.length : 1);
  }

  function computeReadability(text) {
    const raw = String(text || '').trim();
    if (!raw) {
      return { words: 0, sentences: 0, syllables: 0, fleschEase: 0, fkGrade: 0, sentenceBuckets: [] };
    }
    const sentences = splitSentences(raw);
    const sentenceBuckets = [];
    let totalWords = 0;
    let totalSyllables = 0;

    sentences.forEach((s) => {
      const ws = s.match(/[A-Za-z0-9'-]+/g) || [];
      if (!ws.length) return;
      totalWords += ws.length;
      ws.forEach((w) => { totalSyllables += countSyllables(w); });
      const level = ws.length <= 12 ? 'short' : (ws.length <= 24 ? 'medium' : 'dense');
      sentenceBuckets.push({ text: s, words: ws.length, level });
    });

    const sCount = Math.max(1, sentenceBuckets.length);
    const wCount = Math.max(1, totalWords);
    const fleschEase = Number((206.835 - 1.015 * (wCount / sCount) - 84.6 * (totalSyllables / wCount)).toFixed(1));
    const fkGrade = Number((0.39 * (wCount / sCount) + 11.8 * (totalSyllables / wCount) - 15.59).toFixed(1));

    return {
      words: totalWords,
      sentences: sentenceBuckets.length,
      syllables: totalSyllables,
      fleschEase: Math.max(0, Math.min(100, fleschEase)),
      fkGrade: Math.max(0, fkGrade),
      sentenceBuckets,
    };
  }

  const STOP_WORDS = new Set([
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
    'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
    'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
    'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'is', 'are', 'was', 'were', 'been',
    'has', 'had', 'can', 'into', 'than', 'then', 'its', 'also', 'our', 'your', 'more', 'very',
  ]);

  const NON_PASSIVE_ED = new Set([
    'red', 'bed', 'speed', 'seed', 'need', 'feed', 'bleed', 'breed', 'weed', 'creed', 'greed', 'steed', 'tweed',
    'tired', 'bored', 'excited', 'worried', 'interested', 'scared', 'pleased', 'surprised', 'confused', 'amazed',
    'annoyed', 'disappointed', 'exhausted', 'frustrated', 'satisfied', 'married', 'naked', 'wicked', 'sacred',
    'crooked', 'hundred',
  ]);

  const PASSIVE_RE = /\b(am|is|are|was|were|be|been|being)\s+([a-z]{3,}ed|built|done|made|seen|shown|taken|given|written|driven|broken|chosen|known|drawn|found|held|kept|left|paid|put|read|run|said|sent|set|sold|spent|told|thought|understood|won|sung|eaten|rung|drunk|begun|spoken|forgotten|hidden|lost|caught|taught|brought|bought|fought|cut|hit|hurt|shut|spread|fallen|frozen|grown|thrown|blown|flown|worn|torn|sworn|stolen|woken|beaten|bitten|lent|meant|met|felt|dealt|slept|swept|dug|hung|struck|stuck|swung|led|fed|fled|spun|shaken|mistaken)\b/gi;

  function auditPassiveAndFrequency(text) {
    const raw = String(text || '');
    const sentences = splitSentences(raw);
    const passiveMatches = [];
    sentences.forEach((s) => {
      PASSIVE_RE.lastIndex = 0;
      let m;
      while ((m = PASSIVE_RE.exec(s)) !== null) {
        if (NON_PASSIVE_ED.has(m[2].toLowerCase())) continue;
        passiveMatches.push({ sentence: s.slice(0, 120), match: m[0] });
        break;
      }
    });

    const freq = new Map();
    const words = raw.toLowerCase().match(/[a-z]{3,}/g) || [];
    words.forEach((w) => {
      if (STOP_WORDS.has(w)) return;
      freq.set(w, (freq.get(w) || 0) + 1);
    });
    const topWords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 25)
      .map(([word, count]) => ({ word, count }));

    return { passiveMatches, topWords };
  }

  // ---------- 3. 7 Offline Word AI Intents ----------
  function matchWordAiIntent(prompt) {
    const q = String(prompt || '').trim().toLowerCase();
    if (!q) return null;
    if (/clean\s*pdf|pdf\s*paste|fix\s*line\s*breaks|broken\s*hyphens/.test(q)) return 'clean_pdf_paste';
    if (/heading.*flashcard|flashcard.*table|h1.*flashcard/.test(q)) return 'headings_to_flashcards';
    if (/2[\s-]*col|two[\s-]*col|compact\s*exam|exam\s*sheet/.test(q)) return 'exam_2col';
    if (/extract.*(url|email|link)|find\s*(url|email)/.test(q)) return 'extract_urls_emails';
    if (/split.*h1|h1.*zip|split\s*doc/.test(q)) return 'split_h1_zip';
    if (/anonymi[sz]e|redact\s*pii|mask\s*pii|strip\s*pii/.test(q)) return 'anonymize_pii';
    if (/readab|flesch|passive|heatmap|word\s*freq/.test(q)) return 'readability_audit';
    return null;
  }

  function extractUrlsAndEmails(text) {
    const raw = String(text || '');
    const emailRe = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
    const urlRe = /\bhttps?:\/\/[^\s<>()[\]"']+/gi;
    const emails = Array.from(new Set(raw.match(emailRe) || []));
    const urls = Array.from(new Set((raw.match(urlRe) || []).map((u) => u.replace(/[.,;:!?]+$/, ''))));
    return { urls, emails };
  }

  function anonymizePii(text) {
    let out = String(text || '');
    const counts = { email: 0, phone: 0, id: 0, ip: 0 };

    // 1. Emails
    out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => {
      counts.email++;
      return '[REDACTED_EMAIL]';
    });

    // 2. IPv4 addresses
    out = out.replace(/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g, () => {
      counts.ip++;
      return '[REDACTED_IP]';
    });

    // 3. SSN (XXX-XX-XXXX) or Aadhaar-like 12-digit grouped (XXXX XXXX XXXX), skipping year-prefixed invoice numbers (19xx-/20xx-)
    out = out.replace(/\b\d{3}-\d{2}-\d{4}\b|\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g, (m) => {
      if (/^(?:19|20)\d{2}-/.test(m)) return m;
      counts.id++;
      return '[REDACTED_ID]';
    });

    // 4a. International phone numbers with explicit + prefix (consumes + cleanly: +919876543210, +1 (555) 123-4567, +44 20 7946 0958)
    out = out.replace(/(?<!\w)\+\d{1,3}(?:[\s.-]?\(?\d{2,5}\)?){2,4}\b|(?<!\w)\+\d{10,13}\b/g, (m) => {
      const digits = m.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 13) {
        counts.phone++;
        return '[REDACTED_PHONE]';
      }
      return m;
    });

    // 4b. Parenthesized area-code phones: (555) 123-4567, (022) 2345 6789
    out = out.replace(/(?<!\w)\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, (m) => {
      const digits = m.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 13) {
        counts.phone++;
        return '[REDACTED_PHONE]';
      }
      return m;
    });

    // 4c. Standard separated phones: 555-123-4567, 555.123.4567, 98765 43210, 98765-43210
    out = out.replace(/\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b|\b\d{5}[\s.-]\d{5}\b/g, () => {
      counts.phone++;
      return '[REDACTED_PHONE]';
    });

    // 4d. Bare 10-digit phones ONLY when explicitly cued by phone/tel/mob/call/fax
    out = out.replace(/(\b(?:phone|tel|telephone|mob|mobile|cell|call|fax)\s*[:#-]?\s*)(\d{10})\b/gi, (_, cue) => {
      counts.phone++;
      return cue + '[REDACTED_PHONE]';
    });

    return { text: out, counts };
  }

  function anonymizeTextSegments(segments) {
    // Pure helper for block-level DOM redaction across split inline nodes (e.g. <b>user</b>@example.com)
    if (!Array.isArray(segments) || !segments.length) {
      return { segments: [], counts: { email: 0, phone: 0, id: 0, ip: 0 } };
    }
    const full = segments.join('');
    const res = anonymizePii(full);
    if (res.text === full) return { segments: segments.slice(), counts: res.counts };

    // Recompute exact replacement spans by finding diff chunks between full and res.text
    // Safe & deterministic: locate all PII token matches via the same rules by diffing token markers
    const out = segments.slice();
    // Map each segment's [start, end) in full
    const bounds = [];
    let pos = 0;
    for (let i = 0; i < segments.length; i++) {
      bounds.push({ start: pos, end: pos + segments[i].length });
      pos += segments[i].length;
    }

    // Collect replacement edits [{ start, end, replacement }] on `full`
    const edits = [];
    const record = (re, replFn) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(full)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        // Skip overlaps with already-recorded edits
        if (edits.some((e) => start < e.end && end > e.start)) continue;
        const repl = replFn(m);
        if (repl != null && repl !== m[0]) {
          edits.push({ start, end, replacement: repl });
        }
      }
    };

    record(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => '[REDACTED_EMAIL]');
    record(/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g, () => '[REDACTED_IP]');
    record(/\b\d{3}-\d{2}-\d{4}\b|\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g, (m) => (/^(?:19|20)\d{2}-/.test(m[0]) ? null : '[REDACTED_ID]'));
    record(/(?<!\w)\+\d{1,3}(?:[\s.-]?\(?\d{2,5}\)?){2,4}\b|(?<!\w)\+\d{10,13}\b/g, (m) => {
      const d = m[0].replace(/\D/g, '');
      return (d.length >= 10 && d.length <= 13) ? '[REDACTED_PHONE]' : null;
    });
    record(/(?<!\w)\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, (m) => {
      const d = m[0].replace(/\D/g, '');
      return (d.length >= 10 && d.length <= 13) ? '[REDACTED_PHONE]' : null;
    });
    record(/\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b|\b\d{5}[\s.-]\d{5}\b/g, () => '[REDACTED_PHONE]');
    record(/(\b(?:phone|tel|telephone|mob|mobile|cell|call|fax)\s*[:#-]?\s*)(\d{10})\b/gi, (m) => m[1] + '[REDACTED_PHONE]');

    // Apply edits from right to left so offsets stay valid
    edits.sort((a, b) => b.start - a.start);
    for (const ed of edits) {
      let placed = false;
      for (let i = 0; i < bounds.length; i++) {
        const b = bounds[i];
        if (ed.end <= b.start || ed.start >= b.end) continue;
        const localStart = Math.max(0, ed.start - b.start);
        const localEnd = Math.min(b.end - b.start, ed.end - b.start);
        const cur = out[i];
        if (!placed) {
          out[i] = cur.slice(0, localStart) + ed.replacement + cur.slice(localEnd);
          placed = true;
        } else {
          out[i] = cur.slice(0, localStart) + cur.slice(localEnd);
        }
      }
    }
    return { segments: out, counts: res.counts };
  }

  function headingsToFlashcardTableHtml(sections) {
    if (!Array.isArray(sections) || !sections.length) return '';
    const rows = sections.map((s) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;font-weight:700;width:36%;">${escHtml(s.heading)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;">${escHtml(s.body || '(No details)')}</td>
      </tr>`).join('');
    return `<table class="s14-flashcard-table" style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">
      <thead><tr style="background:#0f172a;color:#fff;"><th style="padding:6px 8px;text-align:left;">Prompt / Heading</th><th style="padding:6px 8px;text-align:left;">Answer / Key Notes</th></tr></thead>
      <tbody>${rows}</tbody>
    </table><p><br></p>`;
  }

  function buildH1SplitFiles(sections) {
    if (!Array.isArray(sections) || !sections.length) return [];
    let h1Counter = 0;
    return sections.map((s) => {
      if (s.isPreamble) {
        const md = `# ${s.heading || 'Preamble'}\n\n${s.body || ''}\n`;
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(s.heading || 'Preamble')}</title></head><body><h1>${escHtml(s.heading || 'Preamble')}</h1><div>${s.html || `<p>${escHtml(s.body || '')}</p>`}</div></body></html>`;
        return { baseName: '00_preamble', md, html };
      }
      h1Counter++;
      const slug = String(s.heading || `section_${h1Counter}`)
        .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 36) || `section_${h1Counter}`;
      const num = String(h1Counter).padStart(2, '0');
      const md = `# ${s.heading}\n\n${s.body || ''}\n`;
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(s.heading)}</title></head><body><h1>${escHtml(s.heading)}</h1><div>${s.html || `<p>${escHtml(s.body || '')}</p>`}</div></body></html>`;
      return { baseName: `${num}_${slug}`, md, html };
    });
  }

  // ---------- 4. 8 Ctrl+K PDF Power Utilities ----------
  function isBlankImageData(rgbaData, inkThresholdRatio) {
    if (!rgbaData || !rgbaData.length) return true;
    const thresh = Number.isFinite(Number(inkThresholdRatio)) ? Number(inkThresholdRatio) : 0.003;
    const totalPixels = Math.floor(rgbaData.length / 4);
    if (!totalPixels) return true;
    let inkPixels = 0;
    for (let i = 0; i < rgbaData.length; i += 4) {
      const a = rgbaData[i + 3];
      if (a > 10 && (rgbaData[i] < 240 || rgbaData[i + 1] < 240 || rgbaData[i + 2] < 240)) {
        inkPixels++;
      }
    }
    return (inkPixels / totalPixels) < thresh;
  }

  function computeTrailingBlankTrimIndices(blankFlags) {
    if (!Array.isArray(blankFlags) || !blankFlags.length) return [];
    let end = blankFlags.length - 1;
    while (end > 0 && blankFlags[end]) end--;
    const keep = [];
    for (let i = 0; i <= end; i++) keep.push(i);
    return keep;
  }

  function summarizeFontBreakdown(pageFontEntries) {
    const map = new Map();
    (pageFontEntries || []).forEach((entry) => {
      const name = String(entry.fontName || 'Unknown').trim();
      const rec = map.get(name) || { fontName: name, spans: 0, pages: new Set() };
      rec.spans += Number(entry.spans) || 1;
      if (entry.pageNum != null) rec.pages.add(entry.pageNum);
      map.set(name, rec);
    });
    return Array.from(map.values())
      .map((r) => ({ fontName: r.fontName, spans: r.spans, pages: Array.from(r.pages).sort((a, b) => a - b) }))
      .sort((a, b) => b.spans - a.spans);
  }

  async function reversePdfPages(pdfBytes, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    const src = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const count = src.getPageCount();
    if (!count) throw new Error('PDF has no pages to reverse.');
    const dst = await PDFLib.PDFDocument.create();
    const revIndices = Array.from({ length: count }, (_, i) => count - 1 - i);
    const copied = await dst.copyPages(src, revIndices);
    copied.forEach((p) => dst.addPage(p));
    return await dst.save();
  }

  async function interleaveDuplexPdfs(oddBytes, evenBytes, reverseEven, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    const oddDoc = await PDFLib.PDFDocument.load(oddBytes, { ignoreEncryption: true });
    const evenDoc = await PDFLib.PDFDocument.load(evenBytes, { ignoreEncryption: true });
    const outDoc = await PDFLib.PDFDocument.create();

    const oddCount = oddDoc.getPageCount();
    const evenCount = evenDoc.getPageCount();
    const oddIndices = Array.from({ length: oddCount }, (_, i) => i);
    const evenIndices = Array.from({ length: evenCount }, (_, i) => reverseEven ? (evenCount - 1 - i) : i);

    const oddPages = oddIndices.length ? await outDoc.copyPages(oddDoc, oddIndices) : [];
    const evenPages = evenIndices.length ? await outDoc.copyPages(evenDoc, evenIndices) : [];

    const maxLen = Math.max(oddPages.length, evenPages.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < oddPages.length) outDoc.addPage(oddPages[i]);
      if (i < evenPages.length) outDoc.addPage(evenPages[i]);
    }
    return await outDoc.save();
  }

  async function filterPdfPagesByKeepIndices(pdfBytes, keepIndices, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    const src = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const count = src.getPageCount();
    const valid = (keepIndices || []).filter((i) => Number.isInteger(i) && i >= 0 && i < count);
    if (!valid.length) throw new Error('Cannot remove every page from the PDF');
    const dst = await PDFLib.PDFDocument.create();
    const copied = await dst.copyPages(src, valid);
    copied.forEach((p) => dst.addPage(p));
    return await dst.save();
  }

  async function normalizePdfPageSize(pdfBytes, preset, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    const baseW = preset === 'letter' ? 612 : 595.28;
    const baseH = preset === 'letter' ? 792 : 841.89;

    const src = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const pages = src.getPages();
    if (!pages.length) throw new Error('PDF has no pages to normalize.');
    const dst = await PDFLib.PDFDocument.create();

    for (let i = 0; i < pages.length; i++) {
      const sp = pages[i];
      const { width: sw, height: sh } = sp.getSize();
      const rot = typeof sp.getRotation === 'function' ? (((sp.getRotation().angle || 0) % 360) + 360) % 360 : 0;
      const isUnrotatedLandscape = sw > sh;
      const targetW = isUnrotatedLandscape ? baseH : baseW;
      const targetH = isUnrotatedLandscape ? baseW : baseH;
      const embedded = await dst.embedPage(sp);
      const scale = Math.min(targetW / Math.max(1, sw), targetH / Math.max(1, sh));
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (targetW - dw) / 2;
      const dy = (targetH - dh) / 2;
      const outPage = dst.addPage([targetW, targetH]);
      outPage.drawPage(embedded, { x: dx, y: dy, width: dw, height: dh });
      if (rot && typeof PDFLib.degrees === 'function') {
        outPage.setRotation(PDFLib.degrees(rot));
      }
    }
    return await dst.save();
  }

  async function tilePdf2x2Poster(pdfBytes, overlapPt, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    const reqOv = Math.max(0, Math.min(36, Number.isFinite(Number(overlapPt)) ? Number(overlapPt) : 12));
    const src = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const pages = src.getPages();
    if (!pages.length) throw new Error('PDF has no pages to tile.');
    const dst = await PDFLib.PDFDocument.create();

    for (let i = 0; i < pages.length; i++) {
      const sp = pages[i];
      const box = (typeof sp.getCropBox === 'function' ? sp.getCropBox() : null)
        || (typeof sp.getMediaBox === 'function' ? sp.getMediaBox() : null)
        || { x: 0, y: 0, width: sp.getSize().width, height: sp.getSize().height };
      const bx = Number(box.x) || 0;
      const by = Number(box.y) || 0;
      const sw = Math.max(2, Number(box.width) || sp.getSize().width);
      const sh = Math.max(2, Number(box.height) || sp.getSize().height);
      const ov = Math.min(reqOv, sw / 4, sh / 4);
      const rot = typeof sp.getRotation === 'function' ? (((sp.getRotation().angle || 0) % 360) + 360) % 360 : 0;

      // 4 quadrants relative to CropBox/MediaBox origin: Top-Left, Top-Right, Bottom-Left, Bottom-Right
      const quadrants = [
        { left: bx, bottom: by + sh / 2 - ov, right: bx + sw / 2 + ov, top: by + sh },
        { left: bx + sw / 2 - ov, bottom: by + sh / 2 - ov, right: bx + sw, top: by + sh },
        { left: bx, bottom: by, right: bx + sw / 2 + ov, top: by + sh / 2 + ov },
        { left: bx + sw / 2 - ov, bottom: by, right: bx + sw, top: by + sh / 2 + ov },
      ];
      for (const q of quadrants) {
        const left = Math.max(bx, q.left);
        const bottom = Math.max(by, q.bottom);
        const right = Math.min(bx + sw, q.right);
        const top = Math.min(by + sh, q.top);
        const qw = Math.max(1, right - left);
        const qh = Math.max(1, top - bottom);
        const embedded = await dst.embedPage(sp, { left, bottom, right, top });
        const outPage = dst.addPage([qw, qh]);
        outPage.drawPage(embedded, { x: 0, y: 0, width: qw, height: qh });
        if (rot && typeof PDFLib.degrees === 'function') {
          outPage.setRotation(PDFLib.degrees(rot));
        }
      }
    }
    return await dst.save();
  }

  const api = {
    escHtml,
    removeDuplicateLines,
    wrapDelimiters,
    reverseLines,
    listToTableHtml,
    tableRowsToListText,
    paragraphsToQaHtml,
    qaTextToParagraphs,
    splitSentences,
    countSyllables,
    computeReadability,
    auditPassiveAndFrequency,
    matchWordAiIntent,
    extractUrlsAndEmails,
    anonymizePii,
    anonymizeTextSegments,
    headingsToFlashcardTableHtml,
    buildH1SplitFiles,
    isBlankImageData,
    computeTrailingBlankTrimIndices,
    summarizeFontBreakdown,
    reversePdfPages,
    interleaveDuplexPdfs,
    filterPdfPagesByKeepIndices,
    normalizePdfPageSize,
    tilePdf2x2Poster,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsV6S14Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6 — Sprint S14 (B14 Hardened): Word AI Intents & Ctrl+K PDF Power UI
 * Zero Layer-1 top-bar bloat: #s3WordRibbon button + Ctrl+K Command Palette
 * ========================================================================= */
(function () {
  'use strict';

  const E = window.__sdsV6S14Engine;
  if (!E) return;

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

  function wordEditor() { return byId('s3WordEditor'); }
  function triggerWordInput() {
    const ed = wordEditor();
    if (ed) ed.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function ensureS14Modal() {
    let host = byId('s14ModalHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 's14ModalHost';
      host.className = 's7-modal-backdrop hidden';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (ev) => { if (ev.target === host) closeS14Modal(); });
      document.body.appendChild(host);
    }
    return host;
  }

  function openS14Modal(title, bodyHtml, onMount) {
    const host = ensureS14Modal();
    host.innerHTML = `
      <div class="s7-modal-card" style="max-width:700px;width:94vw;max-height:86vh;display:flex;flex-direction:column;">
        <div class="s7-modal-hdr">
          <span style="font-weight:700;">${E.escHtml(title)}</span>
          <button id="s14ModalCloseBtn" type="button" class="s7-btn">✕</button>
        </div>
        <div id="s14ModalBody" class="s7-modal-body" style="overflow-y:auto;max-height:74vh;">${bodyHtml}</div>
      </div>`;
    host.classList.remove('hidden');
    byId('s14ModalCloseBtn')?.addEventListener('click', closeS14Modal);
    if (typeof onMount === 'function') onMount(byId('s14ModalBody'));
  }

  function closeS14Modal() {
    const host = byId('s14ModalHost');
    if (host) { host.classList.add('hidden'); host.innerHTML = ''; }
  }

  // ---------- Helper: Extract Heading Sections from #s3WordEditor (preserving preamble) ----------
  function extractHeadingSections(ed, h1Only) {
    if (!ed) return [];
    const tagTest = h1Only ? /^H1$/ : /^H[1-4]$/;
    const sections = [];
    const preambleBody = [];
    const preambleHtml = [];
    let cur = null;
    Array.from(ed.children).forEach((child) => {
      if (tagTest.test(child.tagName)) {
        if (cur) sections.push(cur);
        cur = { heading: (child.textContent || '').trim() || 'Untitled Section', bodyParts: [], htmlParts: [] };
      } else {
        const txt = (child.innerText || child.textContent || '').trim();
        if (cur) {
          if (txt) cur.bodyParts.push(txt);
          cur.htmlParts.push(child.outerHTML || '');
        } else {
          if (txt) preambleBody.push(txt);
          if (txt || child.querySelector?.('img,table')) preambleHtml.push(child.outerHTML || '');
        }
      }
    });
    if (cur) sections.push(cur);
    if (h1Only && sections.length && (preambleBody.length || preambleHtml.length)) {
      sections.unshift({
        heading: 'Preamble',
        isPreamble: true,
        bodyParts: preambleBody,
        htmlParts: preambleHtml,
      });
    }
    return sections.map((s) => ({
      heading: s.heading,
      isPreamble: !!s.isPreamble,
      body: s.bodyParts.join('\n'),
      html: s.htmlParts.join('\n'),
    }));
  }

  // ---------- Helper: Block-level PII redaction across split inline nodes ----------
  function anonymizeDomElement(rootEl) {
    const totals = { email: 0, phone: 0, id: 0, ip: 0 };
    const blockSel = 'p, li, td, th, h1, h2, h3, h4, h5, h6, blockquote, pre';
    const blocks = Array.from(rootEl.querySelectorAll(blockSel));
    const visitedNodes = new Set();

    function processContainer(container) {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (!visitedNodes.has(n)) {
          visitedNodes.add(n);
          nodes.push(n);
        }
      }
      if (!nodes.length) return;
      const segs = nodes.map((tn) => tn.nodeValue || '');
      const res = E.anonymizeTextSegments(segs);
      let changed = false;
      for (let i = 0; i < nodes.length; i++) {
        if (res.segments[i] !== nodes[i].nodeValue) {
          nodes[i].nodeValue = res.segments[i];
          changed = true;
        }
      }
      if (changed) {
        totals.email += res.counts.email;
        totals.phone += res.counts.phone;
        totals.id += res.counts.id;
        totals.ip += res.counts.ip;
      }
    }

    blocks.forEach(processContainer);
    // Catch any direct text nodes or divs outside standard blocks
    processContainer(rootEl);
    return totals;
  }

  // ---------- 1. Execute any of the 7 Offline Word AI Intents ----------
  async function runWordAiIntent(intentId) {
    const ed = wordEditor();
    if (!ed) { toast('Open Word Studio first.'); return; }

    if (intentId === 'clean_pdf_paste') {
      const s13 = window.__sdsV6S13Engine;
      if (!s13) { toast('S13 Paste Cleaner engine unavailable.'); return; }
      const sel = window.getSelection ? window.getSelection() : null;
      if (sel && !sel.isCollapsed && sel.rangeCount && ed.contains(sel.anchorNode) && ed.contains(sel.focusNode)) {
        const cleanedSel = s13.cleanPdfPaste(sel.toString());
        if (typeof document.execCommand === 'function') {
          document.execCommand('insertText', false, cleanedSel);
        } else {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          range.insertNode(document.createTextNode(cleanedSel));
        }
        triggerWordInput();
        toast('Cleaned PDF paste in selected text');
        return;
      }
      // Structure-preserving paragraph clean (keeps headings, tables, lists, images intact)
      const paragraphs = Array.from(ed.querySelectorAll('p'));
      if (paragraphs.length) {
        let cleanedCount = 0;
        paragraphs.forEach((p) => {
          if (p.querySelector('img, table, svg, input, iframe')) return;
          const orig = p.innerText || p.textContent || '';
          const cleaned = s13.cleanPdfPaste(orig);
          if (cleaned !== orig) {
            p.textContent = cleaned;
            cleanedCount++;
          }
        });
        triggerWordInput();
        toast(cleanedCount ? `Cleaned PDF paste in ${cleanedCount} paragraph(s) (headings/tables preserved)` : 'Paragraphs already clean');
        return;
      }
      const cleaned = s13.cleanPdfPaste(ed.innerText || '');
      ed.innerHTML = cleaned.split(/\n{2,}/).filter(Boolean).map((p) => `<p>${E.escHtml(p).replace(/\n/g, '<br>')}</p>`).join('');
      triggerWordInput();
      toast('Cleaned PDF paste across active document');
      return;
    }

    if (intentId === 'headings_to_flashcards') {
      const secs = extractHeadingSections(ed, false);
      if (!secs.length) { toast('Add at least one H1–H4 heading first.'); return; }
      ed.insertAdjacentHTML('beforeend', E.headingsToFlashcardTableHtml(secs));
      triggerWordInput();
      toast(`Appended flashcard table (${secs.length} headings)`);
      return;
    }

    if (intentId === 'exam_2col') {
      const on = ed.classList.toggle('s14-exam-2col');
      toast('Exam 2-Column Compact layout ' + (on ? 'ON' : 'OFF'));
      return;
    }

    if (intentId === 'extract_urls_emails') {
      const res = E.extractUrlsAndEmails(ed.innerText || '');
      const html = `
        <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
          <div><strong>URLs (${res.urls.length}):</strong><pre style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:6px;white-space:pre-wrap;">${E.escHtml(res.urls.join('\n') || '(None found)')}</pre></div>
          <div><strong>Emails (${res.emails.length}):</strong><pre style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:6px;white-space:pre-wrap;">${E.escHtml(res.emails.join('\n') || '(None found)')}</pre></div>
        </div>`;
      openS14Modal('Extracted URLs & Emails', html);
      return;
    }

    if (intentId === 'split_h1_zip') {
      if (typeof JSZip === 'undefined') { toast('JSZip unavailable.'); return; }
      const secs = extractHeadingSections(ed, true);
      if (!secs.length) { toast('Add H1 headings to split the document into ZIP.'); return; }
      const files = E.buildH1SplitFiles(secs);
      const zip = new JSZip();
      files.forEach((f) => {
        zip.file(f.baseName + '.md', f.md);
        zip.file(f.baseName + '.html', f.html);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'word_h1_sections.zip';
      window.__sdsClickAnchor(a);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast(`Exported ${files.length} H1 section file pair(s) to ZIP`);
      return;
    }

    if (intentId === 'anonymize_pii') {
      const totals = anonymizeDomElement(ed);
      triggerWordInput();
      const total = totals.email + totals.phone + totals.id + totals.ip;
      toast(total ? `Anonymized ${total} PII items (${totals.email} email, ${totals.phone} phone, ${totals.id} ID, ${totals.ip} IP)` : 'No PII patterns detected');
      return;
    }

    if (intentId === 'readability_audit') {
      openReadabilityAuditModal();
      return;
    }

    toast('Unrecognized Word AI intent. Try one of the 7 offline intent chips.');
  }

  // ---------- 2. Readability Heatmap & Passive/Frequency Audit Modal ----------
  function openReadabilityAuditModal() {
    const ed = wordEditor();
    const txt = ed ? (ed.innerText || '') : '';
    const rd = E.computeReadability(txt);
    const au = E.auditPassiveAndFrequency(txt);

    const heatmapHtml = rd.sentenceBuckets.length
      ? rd.sentenceBuckets.map((b) => {
        const bg = b.level === 'short' ? '#dcfce7' : (b.level === 'medium' ? '#fef9c3' : '#fee2e2');
        return `<span title="${b.words} words (${b.level})" style="background:${bg};padding:1px 3px;border-radius:3px;margin-right:4px;line-height:1.8;">${E.escHtml(b.text)}</span>`;
      }).join(' ')
      : '<span style="color:#64748b;">Document is empty.</span>';

    const passiveHtml = au.passiveMatches.length
      ? au.passiveMatches.slice(0, 20).map((p) => `<div style="padding:3px 0;border-bottom:1px solid #f1f5f9;"><strong>${E.escHtml(p.match)}</strong> — ${E.escHtml(p.sentence)}</div>`).join('')
      : '<div style="color:#059669;">No passive-voice flags detected!</div>';

    const freqHtml = au.topWords.length
      ? au.topWords.map((w) => `<span style="display:inline-block;background:#f1f5f9;border-radius:999px;padding:2px 8px;margin:2px;font-size:11px;"><strong>${E.escHtml(w.word)}</strong> (${w.count})</span>`).join('')
      : '<span style="color:#64748b;">Not enough words yet.</span>';

    openS14Modal('Readability Heatmap, Passive Voice & Word Frequency Audit', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;">
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;"><div style="font-size:18px;font-weight:700;color:#0072B2;">${rd.fleschEase}</div><div>Flesch Ease</div></div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;"><div style="font-size:18px;font-weight:700;color:#0f172a;">${rd.fkGrade}</div><div>Grade Level</div></div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;"><div style="font-size:18px;font-weight:700;color:#0f172a;">${rd.words}</div><div>Words</div></div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;"><div style="font-size:18px;font-weight:700;color:#D55E00;">${au.passiveMatches.length}</div><div>Passive Flags</div></div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Sentence-Length Heatmap (<span style="background:#dcfce7;padding:0 4px;">≤12w</span> <span style="background:#fef9c3;padding:0 4px;">13–24w</span> <span style="background:#fee2e2;padding:0 4px;">≥25w</span>)</div>
          <div style="max-height:150px;overflow-y:auto;">${heatmapHtml}</div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Passive-Voice Audit</div>
          <div style="max-height:110px;overflow-y:auto;">${passiveHtml}</div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Top Content Words</div>
          <div>${freqHtml}</div>
        </div>
      </div>
    `);
  }

  // ---------- 3. Word AI & Text Transforms Modal ----------
  function openWordAiToolsModal() {
    openS14Modal('Word Offline AI Intents & Text Transforms', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <div style="font-weight:700;margin-bottom:6px;">Offline Word AI Command</div>
          <div style="display:flex;gap:6px;">
            <input id="s14AiPromptIn" type="text" placeholder='e.g. "clean pdf paste", "headings to flashcard table", "anonymize PII"...' style="flex:1;border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;">
            <button id="s14AiRunBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Run</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">
            <button type="button" class="s7-btn s14-intent-chip" data-intent="clean_pdf_paste">Clean PDF Paste</button>
            <button type="button" class="s7-btn s14-intent-chip" data-intent="headings_to_flashcards">Headings → Flashcard Table</button>
            <button type="button" class="s7-btn s14-intent-chip" data-intent="exam_2col">Toggle 2-Col Compact Exam</button>
            <button type="button" class="s7-btn s14-intent-chip" data-intent="extract_urls_emails">Extract URLs/Emails</button>
            <button type="button" class="s7-btn s14-intent-chip" data-intent="split_h1_zip">Split by H1 → ZIP</button>
            <button type="button" class="s7-btn s14-intent-chip" data-intent="anonymize_pii">Anonymize PII</button>
            <button type="button" class="s7-btn s14-intent-chip" data-intent="readability_audit">Readability &amp; Passive Audit</button>
          </div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Line &amp; Structure Transforms (Operates on Workspace Box Below or Doc)</div>
          <textarea id="s14TxBox" rows="5" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-family:monospace;" placeholder="Leave blank to pull text from active Word document, or paste lines here..."></textarea>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;">
            <button id="s14TxDedupe" type="button" class="s7-btn">Remove Duplicate Lines</button>
            <button id="s14TxReverse" type="button" class="s7-btn">Reverse List Order</button>
            <button id="s14TxWrap" type="button" class="s7-btn">Wrap Delimiters</button>
            <input id="s14WrapPre" type="text" value='"' style="width:36px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;" title="Prefix">
            <input id="s14WrapSuf" type="text" value='"' style="width:36px;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;" title="Suffix">
            <button id="s14TxListToTbl" type="button" class="s7-btn">List → Table</button>
            <button id="s14TxTblToList" type="button" class="s7-btn">Doc Table → List</button>
            <button id="s14TxParaToQa" type="button" class="s7-btn">Paragraphs → Q&amp;A</button>
            <button id="s14TxQaToPara" type="button" class="s7-btn">Q&amp;A → Paragraphs</button>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button id="s14TxApplyBtn" type="button" class="s7-btn" style="background:#009E73;color:#fff;font-weight:600;">Append Box Text to Doc</button>
          </div>
        </div>
      </div>
    `, (body) => {
      const ed = wordEditor();
      const tx = byId('s14TxBox');
      const getSrcText = () => (tx.value.trim() ? tx.value : (ed ? ed.innerText : ''));

      byId('s14AiRunBtn')?.addEventListener('click', () => {
        const intent = E.matchWordAiIntent(byId('s14AiPromptIn')?.value || '');
        if (!intent) { toast('Try: "clean pdf paste", "anonymize PII", or click a chip'); return; }
        closeS14Modal();
        runWordAiIntent(intent);
      });
      body.querySelectorAll('.s14-intent-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeS14Modal();
          runWordAiIntent(btn.dataset.intent);
        });
      });

      byId('s14TxDedupe')?.addEventListener('click', () => { tx.value = E.removeDuplicateLines(getSrcText(), true); toast('Removed duplicate lines'); });
      byId('s14TxReverse')?.addEventListener('click', () => { tx.value = E.reverseLines(getSrcText()); toast('Reversed line order'); });
      byId('s14TxWrap')?.addEventListener('click', () => { tx.value = E.wrapDelimiters(getSrcText(), byId('s14WrapPre').value, byId('s14WrapSuf').value); toast('Wrapped lines'); });
      byId('s14TxListToTbl')?.addEventListener('click', () => {
        const tbl = E.listToTableHtml(getSrcText(), ':');
        if (ed && tbl) { ed.insertAdjacentHTML('beforeend', tbl); triggerWordInput(); closeS14Modal(); toast('Converted list to table'); }
      });
      byId('s14TxTblToList')?.addEventListener('click', () => {
        const tbl = ed?.querySelector('table');
        if (!tbl) { toast('No table found in Word document'); return; }
        const rows = Array.from(tbl.querySelectorAll('tr')).map((tr) => Array.from(tr.children).map((c) => c.innerText || c.textContent || ''));
        tx.value = E.tableRowsToListText(rows, '- ');
        toast('Converted first document table to list');
      });
      byId('s14TxParaToQa')?.addEventListener('click', () => {
        const src = getSrcText();
        const blocks = String(src || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
        const qa = E.paragraphsToQaHtml(src);
        if (ed && qa) {
          ed.insertAdjacentHTML('beforeend', qa);
          triggerWordInput();
          closeS14Modal();
          toast(blocks.length % 2 === 1
            ? 'Converted paragraphs to Q&A cards (odd paragraph count — added "(Add answer)" to the last card)'
            : 'Converted paragraphs to Q&A cards');
        }
      });
      byId('s14TxQaToPara')?.addEventListener('click', () => { tx.value = E.qaTextToParagraphs(getSrcText()); toast('Converted Q&A to paragraphs'); });
      byId('s14TxApplyBtn')?.addEventListener('click', () => {
        if (!ed || !tx.value.trim()) return;
        ed.insertAdjacentHTML('beforeend', tx.value.split(/\n{2,}/).map((p) => `<p>${E.escHtml(p).replace(/\n/g, '<br>')}</p>`).join(''));
        triggerWordInput();
        closeS14Modal();
        toast('Appended transformed text to document');
      });
    });
  }

  // ---------- 4. 8 Offline Ctrl+K PDF Power Utilities ----------
  async function getActivePdfBytes() {
    const bridge = window.__studioBridge;
    if (!bridge || !bridge.state || !bridge.state.pdfBytes) {
      throw new Error('Open a PDF in PDF Studio first.');
    }
    return new Uint8Array(bridge.state.pdfBytes);
  }

  async function applyNewPdfBytes(bytes, snapshotLabel, toastLabel, downloadName) {
    const bridge = window.__studioBridge;
    if (bridge && typeof bridge.replaceActiveFileBytesInPlace === 'function') {
      await bridge.replaceActiveFileBytesInPlace(bytes, snapshotLabel);
      toast(toastLabel);
    } else {
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName || 'output.pdf';
      window.__sdsClickAnchor(a);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast(toastLabel + ' (downloaded)');
    }
  }

  async function detectBlankPageFlags(pdfBytes, threshold) {
    if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js unavailable');
    let doc = null;
    let canvas = null;
    try {
      doc = await pdfjsLib.getDocument({ data: pdfBytes.slice(0) }).promise;
      const flags = [];
      canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const vp = page.getViewport({ scale: 0.35 });
        canvas.width = Math.max(16, Math.round(vp.width));
        canvas.height = Math.max(16, Math.round(vp.height));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        flags.push(E.isBlankImageData(rgba, threshold));
      }
      return flags;
    } finally {
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      if (doc && typeof doc.destroy === 'function') await doc.destroy();
    }
  }

  async function runPdfFontBreakdown() {
    let doc = null;
    try {
      const bytes = await getActivePdfBytes();
      if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js unavailable');
      doc = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
      const numPages = doc.numPages;
      const entries = [];
      for (let p = 1; p <= numPages; p++) {
        const page = await doc.getPage(p);
        const tc = await page.getTextContent();
        const styles = tc.styles || {};
        const counts = new Map();
        (tc.items || []).forEach((it) => {
          const st = styles[it.fontName];
          const fam = (st && st.fontFamily) ? `${it.fontName} (${st.fontFamily})` : (it.fontName || 'Unknown');
          counts.set(fam, (counts.get(fam) || 0) + 1);
        });
        counts.forEach((spans, fontName) => entries.push({ fontName, spans, pageNum: p }));
      }
      const summary = E.summarizeFontBreakdown(entries);
      const rows = summary.length
        ? summary.map((f) => `<tr><td style="padding:6px;border-bottom:1px solid #f1f5f9;font-family:monospace;">${E.escHtml(f.fontName)}</td><td style="padding:6px;border-bottom:1px solid #f1f5f9;">${f.spans}</td><td style="padding:6px;border-bottom:1px solid #f1f5f9;">${E.escHtml(f.pages.slice(0, 12).join(', '))}${f.pages.length > 12 ? '…' : ''}</td></tr>`).join('')
        : '<tr><td colspan="3" style="padding:8px;color:#64748b;">No embedded text fonts found (scanned image PDF).</td></tr>';
      openS14Modal(`PDF Font Breakdown (${numPages} pages)`, `
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead><tr style="background:#f1f5f9;text-align:left;"><th style="padding:6px;">Font</th><th style="padding:6px;">Spans</th><th style="padding:6px;">Pages</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`);
    } catch (err) { toast(err.message || String(err)); }
    finally {
      if (doc && typeof doc.destroy === 'function') await doc.destroy();
    }
  }

  async function runExtractImagesZip() {
    let doc = null;
    try {
      const bytes = await getActivePdfBytes();
      if (typeof pdfjsLib === 'undefined' || typeof JSZip === 'undefined') throw new Error('pdf.js or JSZip unavailable');
      toast('Extracting PDF visuals to ZIP...');
      doc = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
      const zip = new JSZip();
      var _zipCanvas = document.createElement('canvas');
      const canvas = _zipCanvas;
      const ctx = canvas.getContext('2d');
      const maxPages = Math.min(doc.numPages, 40);
      for (let p = 1; p <= maxPages; p++) {
        const page = await doc.getPage(p);
        const rawVp = page.getViewport({ scale: 1.5 });
        const capRatio = Math.min(1, 2400 / Math.max(1, rawVp.width, rawVp.height));
        const vp = capRatio < 1 ? page.getViewport({ scale: 1.5 * capRatio }) : rawVp;
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const b64 = canvas.toDataURL('image/png').split(',')[1];
        zip.file(`page_${String(p).padStart(3, '0')}.png`, b64, { base64: true });
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'extracted_pdf_images.zip';
      window.__sdsClickAnchor(a);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast(`Extracted ${maxPages} page image(s) to ZIP`);
    } catch (err) { toast(err.message || String(err)); }
    finally {
      if (typeof _zipCanvas !== 'undefined' && _zipCanvas) { _zipCanvas.width = 0; _zipCanvas.height = 0; }
      if (doc && typeof doc.destroy === 'function') await doc.destroy();
    }
  }

  function openPdfPowerModal() {
    openS14Modal('Ctrl+K Offline PDF Power Utilities (8 Tools)', `
      <div style="font-size:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button id="s14PdfRevBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>1. Reverse Pages</strong><br><span style="color:#64748b;">Flip page order (N → 1)</span></button>
        <button id="s14PdfNormA4Btn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>2a. Normalize Uniform A4</strong><br><span style="color:#64748b;">Center-scale all pages to A4 (auto-orient)</span></button>
        <button id="s14PdfNormLetBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>2b. Normalize Uniform Letter</strong><br><span style="color:#64748b;">Center-scale all pages to Letter (auto-orient)</span></button>
        <button id="s14PdfRmBlankBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>3. Remove All Blank Pages</strong><br><span style="color:#64748b;">Ink-density blank page detector</span></button>
        <button id="s14PdfTrimTailBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>4. Strip Trailing Blanks</strong><br><span style="color:#64748b;">Trim trailing blank scan pages only</span></button>
        <button id="s14PdfTileBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>5. 2×2 Tile Poster Print</strong><br><span style="color:#64748b;">Split each page into 4 poster tiles</span></button>
        <button id="s14PdfFontsBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>6. Font Breakdown Inspector</strong><br><span style="color:#64748b;">Audit all fonts &amp; page coverage</span></button>
        <button id="s14PdfImgZipBtn" type="button" class="s7-btn" style="padding:10px;text-align:left;"><strong>7. Extract Page Images ZIP</strong><br><span style="color:#64748b;">Export high-res PNGs to ZIP</span></button>
        <div style="grid-column:1 / -1;border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <div style="font-weight:700;margin-bottom:6px;">8. Interleave Odd / Even Duplex Scans</div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input id="s14EvenPdfInput" type="file" accept=".pdf,application/pdf">
            <label style="display:flex;align-items:center;gap:4px;"><input id="s14RevEvenChk" type="checkbox" checked> Reverse Even Stack</label>
            <button id="s14PdfInterleaveBtn" type="button" class="s7-btn" style="background:#0f172a;color:#fff;">Interleave with Active PDF</button>
          </div>
        </div>
      </div>
    `, () => {
      byId('s14PdfRevBtn')?.addEventListener('click', async () => {
        try { const b = await getActivePdfBytes(); const out = await E.reversePdfPages(b, window.PDFLib); await applyNewPdfBytes(out, 'Before Reverse Pages', 'Reversed PDF pages', 'reversed.pdf'); closeS14Modal(); }
        catch (err) { toast(err.message); }
      });
      byId('s14PdfNormA4Btn')?.addEventListener('click', async () => {
        try { const b = await getActivePdfBytes(); const out = await E.normalizePdfPageSize(b, 'a4', window.PDFLib); await applyNewPdfBytes(out, 'Before Normalize A4', 'Normalized PDF to uniform A4', 'uniform_a4.pdf'); closeS14Modal(); }
        catch (err) { toast(err.message); }
      });
      byId('s14PdfNormLetBtn')?.addEventListener('click', async () => {
        try { const b = await getActivePdfBytes(); const out = await E.normalizePdfPageSize(b, 'letter', window.PDFLib); await applyNewPdfBytes(out, 'Before Normalize Letter', 'Normalized PDF to uniform Letter', 'uniform_letter.pdf'); closeS14Modal(); }
        catch (err) { toast(err.message); }
      });
      byId('s14PdfRmBlankBtn')?.addEventListener('click', async () => {
        try {
          const b = await getActivePdfBytes();
          toast('Scanning for blank pages...');
          const flags = await detectBlankPageFlags(b, 0.003);
          const keep = flags.map((isB, i) => isB ? -1 : i).filter((i) => i >= 0);
          if (keep.length === flags.length) { toast('No blank pages found'); return; }
          const out = await E.filterPdfPagesByKeepIndices(b, keep, window.PDFLib);
          await applyNewPdfBytes(out, 'Before Remove Blank Pages', `Removed ${flags.length - keep.length} blank page(s)`, 'no_blanks.pdf');
          closeS14Modal();
        } catch (err) { toast(err.message); }
      });
      byId('s14PdfTrimTailBtn')?.addEventListener('click', async () => {
        try {
          const b = await getActivePdfBytes();
          toast('Checking trailing blank pages...');
          const flags = await detectBlankPageFlags(b, 0.003);
          const keep = E.computeTrailingBlankTrimIndices(flags);
          if (keep.length === flags.length) { toast('No trailing blank pages found'); return; }
          const out = await E.filterPdfPagesByKeepIndices(b, keep, window.PDFLib);
          await applyNewPdfBytes(out, 'Before Strip Trailing Blanks', `Stripped ${flags.length - keep.length} trailing blank page(s)`, 'trimmed_tail.pdf');
          closeS14Modal();
        } catch (err) { toast(err.message); }
      });
      byId('s14PdfTileBtn')?.addEventListener('click', async () => {
        try {
          const b = await getActivePdfBytes();
          const out = await E.tilePdf2x2Poster(b, 12, window.PDFLib);
          await applyNewPdfBytes(out, 'Before 2×2 Tile Poster', 'Generated 2×2 Tile Poster PDF', 'poster_2x2.pdf');
          closeS14Modal();
        } catch (err) { toast(err.message); }
      });
      byId('s14PdfFontsBtn')?.addEventListener('click', () => { closeS14Modal(); runPdfFontBreakdown(); });
      byId('s14PdfImgZipBtn')?.addEventListener('click', () => { closeS14Modal(); runExtractImagesZip(); });
      byId('s14PdfInterleaveBtn')?.addEventListener('click', async () => {
        try {
          const f = byId('s14EvenPdfInput')?.files?.[0];
          if (!f) { toast('Choose the even-pages PDF file first.'); return; }
          const oddBytes = await getActivePdfBytes();
          const evenBytes = new Uint8Array(await f.arrayBuffer());
          const revEven = !!byId('s14RevEvenChk')?.checked;
          const out = await E.interleaveDuplexPdfs(oddBytes, evenBytes, revEven, window.PDFLib);
          await applyNewPdfBytes(out, 'Before Interleave Duplex', 'Interleaved Odd/Even Duplex PDF', 'duplex_interleaved.pdf');
          closeS14Modal();
        } catch (err) { toast(err.message); }
        finally { const _evInp = byId('s14EvenPdfInput'); if (_evInp) _evInp.value = ''; }
      });
    });
  }

  // ---------- 5. Mount Contextual Button in #s3WordRibbon + Ctrl+K Commands ----------
  function mountS14WordButton() {
    const ribbon = byId('s3WordRibbon');
    if (!ribbon || byId('s14WordAiBtn')) return;
    const b = document.createElement('button');
    b.id = 's14WordAiBtn';
    b.type = 'button';
    b.className = 's3-rbtn';
    b.textContent = 'AI/Text';
    b.title = 'Offline Word AI Intents, Text Transforms & Readability Heatmap';
    b.addEventListener('click', openWordAiToolsModal);
    ribbon.appendChild(b);
  }

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Word AI: Offline Intents & Text Transforms', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openWordAiToolsModal(); } },
    { label: 'Word AI: Readability Heatmap & Passive-Voice Audit', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); openReadabilityAuditModal(); } },
    { label: 'Word AI: Anonymize PII in Active Document', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); runWordAiIntent('anonymize_pii'); } },
    { label: 'Word AI: Split Document by H1 into ZIP', run: () => { window.__sdsV6S3?.setWorkspaceMode('word'); runWordAiIntent('split_h1_zip'); } },
    { label: 'PDF Power: Open 8 Offline PDF Utilities (Reverse, Duplex, Blanks, A4, Poster)', run: () => { window.__sdsV6S3?.setWorkspaceMode('pdf'); openPdfPowerModal(); } },
    { label: 'PDF Power: Font Breakdown Inspector', run: () => { window.__sdsV6S3?.setWorkspaceMode('pdf'); runPdfFontBreakdown(); } },
    { label: 'PDF Power: Extract Page Images to ZIP', run: () => { window.__sdsV6S3?.setWorkspaceMode('pdf'); runExtractImagesZip(); } },
  ]);

  window.__sdsV6S14 = {
    version: 'v6.0-S14-B14',
    engine: E,
    runWordAiIntent,
    openWordAiToolsModal,
    openReadabilityAuditModal,
    openPdfPowerModal,
    runPdfFontBreakdown,
    runExtractImagesZip,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountS14WordButton);
  else mountS14WordButton();
})();
;

/* --- [block 34] id="sdsV73WordProScript" --- */
;
/* SDS PDF Studio v7.3 — On-Demand Lazy Module Gate (iPadOS / Android Safe)
 * Ensures heavy V7 engines & UI drawers stay dormant until their studio is opened.
 * Zero boot-time DOM creation, zero global MutationObservers, zero polling timers.
 */
(function (root) {
  'use strict';

  function detectMobileProfile(nav) {
    nav = nav || (typeof navigator !== 'undefined' ? navigator : {});
    var ua = String(nav.userAgent || '');
    var platform = String(nav.platform || '');
    var touchPoints = Number(nav.maxTouchPoints || 0);
    var isIPad = /iPad/i.test(ua) || (platform === 'MacIntel' && touchPoints > 1);
    var isIOS = isIPad || /iPhone|iPod/i.test(ua);
    var isAndroid = /Android/i.test(ua);
    var memGb = Number(nav.deviceMemory || 0);
    var lowMemory = memGb > 0 && memGb <= 4;
    return {
      isIPad: isIPad,
      isIOS: isIOS,
      isAndroid: isAndroid,
      isTouchMobile: isIOS || isAndroid,
      lowMemory: lowMemory,
      autoSuspendInactive: isIOS || isAndroid || lowMemory
    };
  }

  function createLazyGate(options) {
    options = options || {};
    var profile = options.profile || detectMobileProfile(options.navigator);
    var modules = Object.create(null);
    var activeStudio = null;
    var listeners = [];

    function emit(event, name, mod) {
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](event, name, mod); } catch (_) {}
      }
    }

    function register(name, spec) {
      if (!name || !spec) throw new Error('Lazy module requires name and spec');
      if (modules[name] && modules[name].state === 'active') {
        try { modules[name].suspendFn(modules[name].instance); } catch (_) {}
      }
      modules[name] = {
        name: name,
        studio: spec.studio || name,
        label: spec.label || name,
        state: 'dormant', // dormant | active | suspended
        activations: 0,
        lastActiveAt: 0,
        activateFn: typeof spec.activate === 'function' ? spec.activate : function () {},
        suspendFn: typeof spec.suspend === 'function' ? spec.suspend : function () {},
        instance: null
      };
      return modules[name];
    }

    function activate(name, ctx) {
      var mod = modules[name];
      if (!mod) return null;

      if (mod.state !== 'active') {
        mod.instance = mod.activateFn(ctx, mod.instance) || mod.instance;
        mod.state = 'active';
        mod.activations += 1;
        emit('activate', name, mod);
      }
      // On iPadOS / Android / low-memory devices, auto-suspend other active studios after new activation succeeds
      if (profile.autoSuspendInactive) {
        var keys = Object.keys(modules);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (k !== name && modules[k].state === 'active') {
            suspend(k);
          }
        }
      }
      mod.lastActiveAt = Date.now();
      activeStudio = name;
      return mod.instance;
    }

    function suspend(name) {
      var mod = modules[name];
      if (!mod || mod.state !== 'active') return false;
      try { mod.suspendFn(mod.instance); } catch (_) {}
      mod.state = 'suspended';
      if (activeStudio === name) activeStudio = null;
      emit('suspend', name, mod);
      return true;
    }

    function suspendOthers(keepName) {
      var count = 0;
      var keys = Object.keys(modules);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k !== keepName && modules[k].state === 'active') {
          if (suspend(k)) count += 1;
        }
      }
      return count;
    }

    function suspendAll() {
      return suspendOthers(null);
    }

    function status() {
      var out = [];
      var activeCount = 0;
      var dormantCount = 0;
      var suspendedCount = 0;
      var keys = Object.keys(modules);
      for (var i = 0; i < keys.length; i++) {
        var m = modules[keys[i]];
        if (m.state === 'active') activeCount += 1;
        else if (m.state === 'suspended') suspendedCount += 1;
        else dormantCount += 1;
        out.push({
          name: m.name,
          studio: m.studio,
          label: m.label,
          state: m.state,
          activations: m.activations
        });
      }
      return {
        profile: profile,
        activeStudio: activeStudio,
        activeCount: activeCount,
        dormantCount: dormantCount,
        suspendedCount: suspendedCount,
        total: out.length,
        modules: out
      };
    }

    function onChange(fn) {
      if (typeof fn === 'function') listeners.push(fn);
    }

    return {
      profile: profile,
      register: register,
      activate: activate,
      suspend: suspend,
      suspendOthers: suspendOthers,
      suspendAll: suspendAll,
      status: status,
      onChange: onChange
    };
  }

  var api = root.__sdsV7Lazy || createLazyGate();
  api.createLazyGate = createLazyGate;
  api.detectMobileProfile = detectMobileProfile;

  // Hook into existing Free RAM helper if present
  if (root.__sdsR4 && typeof root.__sdsR4.freeRamNow === 'function' && !root.__sdsR4.__v7LazyWrapped) {
    var origFree = root.__sdsR4.freeRamNow;
    root.__sdsR4.freeRamNow = function () {
      var res = origFree.apply(this, arguments) || {};
      res.suspendedStudios = api.suspendAll();
      return res;
    };
    root.__sdsR4.__v7LazyWrapped = true;
  }

  // Register lightweight descriptors for existing V7 studios without activating them
  var defaultSpecs = [
    { name: 'v71-zip-patch', studio: 'zip', label: 'ZIP Round-Trip' },
    { name: 'v72-sheet-pro', studio: 'sheets', label: 'Sheet Studio Pro' },
    { name: 'v73-word-pro', studio: 'word', label: 'Word Studio Pro' }
  ];
  for (var i = 0; i < defaultSpecs.length; i++) {
    var s = defaultSpecs[i];
    if (!api.status().modules.some(function (m) { return m.name === s.name; })) {
      api.register(s.name, s);
    }
  }

  root.__sdsV7Lazy = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v7.3 — Word Studio Pro Engine
 * True Track Changes (<w:ins>/<w:del>), Global Style Sheet Cascade, and Live TOC.
 * Pure headless JS: zero DOM side effects, zero native blocking dialogs, bounded history.
 */
(function (root) {
  'use strict';

  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  }

  // ===== 1. True Track Changes Engine =====
  function createTrackChangesStore(options) {
    options = options || {};
    var maxRevisions = Math.max(10, Number(options.maxRevisions || 500));
    var nextId = 1;
    var revisions = [];
    var prunedCount = 0;

    function addRevision(entry) {
      entry = entry || {};
      var type = entry.type === 'del' || entry.type === 'rep' ? entry.type : 'ins';
      var rev = {
        id: entry.id || ('rev-' + nextId++),
        type: type,
        author: String(entry.author || 'Author').trim() || 'Author',
        timestamp: entry.timestamp || new Date().toISOString(),
        paragraphIndex: Number.isFinite(entry.paragraphIndex) ? entry.paragraphIndex : 0,
        beforeText: String(entry.beforeText == null ? '' : entry.beforeText),
        afterText: String(entry.afterText == null ? '' : entry.afterText),
        comment: String(entry.comment || ''),
        status: 'pending' // pending | accepted | rejected
      };
      revisions.push(rev);
      if (revisions.length > maxRevisions) {
        // Prune oldest resolved revisions first, then oldest overall
        var resolvedIdx = revisions.findIndex(function (r) { return r.status !== 'pending'; });
        revisions.splice(resolvedIdx >= 0 ? resolvedIdx : 0, 1);
        prunedCount += 1;
      }
      return rev;
    }

    function setStatus(id, status) {
      var r = revisions.find(function (x) { return x.id === id; });
      if (!r) return null;
      r.status = status;
      return r;
    }

    function accept(id) { return setStatus(id, 'accepted'); }
    function reject(id) { return setStatus(id, 'rejected'); }

    function acceptAll(filter) {
      var count = 0;
      list(filter).forEach(function (r) {
        if (r.status === 'pending') { r.status = 'accepted'; count += 1; }
      });
      return count;
    }

    function rejectAll(filter) {
      var count = 0;
      list(filter).forEach(function (r) {
        if (r.status === 'pending') { r.status = 'rejected'; count += 1; }
      });
      return count;
    }

    function list(filter) {
      filter = filter || {};
      return revisions.filter(function (r) {
        if (filter.status && r.status !== filter.status) return false;
        if (filter.type && r.type !== filter.type) return false;
        if (filter.author && r.author.toLowerCase() !== String(filter.author).toLowerCase()) return false;
        return true;
      });
    }

    function applyToParagraphs(paragraphs) {
      var out = Array.prototype.slice.call(paragraphs || []);
      // Sort descending so edits on the same paragraph behave deterministically
      var sorted = revisions.slice().sort(function (a, b) {
        if (a.paragraphIndex !== b.paragraphIndex) return a.paragraphIndex - b.paragraphIndex;
        return a.id.localeCompare(b.id);
      });
      for (var i = 0; i < sorted.length; i++) {
        var r = sorted[i];
        var idx = r.paragraphIndex;
        if (idx < 0 || idx >= out.length) continue;
        var text = String(out[idx] || '');
        if (r.status === 'accepted') {
          if (r.type === 'ins') {
            if (r.afterText && text.indexOf(r.afterText) === -1) out[idx] = text + r.afterText;
          } else if (r.type === 'del') {
            if (r.beforeText) out[idx] = text.replace(r.beforeText, '');
          } else if (r.type === 'rep') {
            out[idx] = r.beforeText ? text.replace(r.beforeText, r.afterText) : r.afterText;
          }
        }
        // rejected keeps original paragraph untouched
      }
      return out;
    }

    function toOpenXmlFragment(filter) {
      var items = list(filter || { status: 'pending' });
      var lines = [];
      for (var i = 0; i < items.length; i++) {
        var r = items[i];
        var attr = 'w:id="' + escXml(i + 1) + '" w:author="' + escXml(r.author) + '" w:date="' + escXml(r.timestamp) + '"';
        if (r.type === 'ins') {
          lines.push('<w:ins ' + attr + '><w:r><w:t xml:space="preserve">' + escXml(r.afterText) + '</w:t></w:r></w:ins>');
        } else if (r.type === 'del') {
          lines.push('<w:del ' + attr + '><w:r><w:delText xml:space="preserve">' + escXml(r.beforeText) + '</w:delText></w:r></w:del>');
        } else {
          lines.push('<w:del ' + attr + '><w:r><w:delText xml:space="preserve">' + escXml(r.beforeText) + '</w:delText></w:r></w:del>');
          lines.push('<w:ins ' + attr + '><w:r><w:t xml:space="preserve">' + escXml(r.afterText) + '</w:t></w:r></w:ins>');
        }
      }
      return lines.join('\n');
    }

    function stats() {
      var pending = 0, accepted = 0, rejected = 0;
      for (var i = 0; i < revisions.length; i++) {
        if (revisions[i].status === 'pending') pending += 1;
        else if (revisions[i].status === 'accepted') accepted += 1;
        else rejected += 1;
      }
      return {
        total: revisions.length,
        pending: pending,
        accepted: accepted,
        rejected: rejected,
        pruned: prunedCount,
        maxRevisions: maxRevisions
      };
    }

    function clear() {
      revisions = [];
      prunedCount = 0;
    }

    return {
      addRevision: addRevision,
      accept: accept,
      reject: reject,
      acceptAll: acceptAll,
      rejectAll: rejectAll,
      list: list,
      applyToParagraphs: applyToParagraphs,
      toOpenXmlFragment: toOpenXmlFragment,
      stats: stats,
      clear: clear
    };
  }

  // ===== 2. Global Style Sheet Cascade Engine =====
  var DEFAULT_STYLES = {
    Normal: {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSizePt: 11,
      color: '#1e293b',
      lineHeight: 1.5,
      spaceBeforePt: 0,
      spaceAfterPt: 6,
      fontWeight: 400
    },
    Title: {
      basedOn: 'Normal',
      fontSizePt: 26,
      color: '#0f172a',
      fontWeight: 800,
      lineHeight: 1.2,
      spaceAfterPt: 10
    },
    Subtitle: {
      basedOn: 'Normal',
      fontSizePt: 14,
      color: '#475569',
      fontWeight: 500,
      spaceAfterPt: 12
    },
    'Heading 1': {
      basedOn: 'Normal',
      fontSizePt: 18,
      color: '#0f172a',
      fontWeight: 700,
      spaceBeforePt: 14,
      spaceAfterPt: 6
    },
    'Heading 2': {
      basedOn: 'Heading 1',
      fontSizePt: 14,
      fontWeight: 700,
      spaceBeforePt: 10,
      spaceAfterPt: 4
    },
    'Heading 3': {
      basedOn: 'Heading 2',
      fontSizePt: 12,
      fontWeight: 600,
      spaceBeforePt: 8,
      spaceAfterPt: 3
    },
    Quote: {
      basedOn: 'Normal',
      color: '#334155',
      spaceBeforePt: 6,
      spaceAfterPt: 8
    }
  };

  function createStyleSheet(initial) {
    var styles = {};
    var base = initial || DEFAULT_STYLES;
    Object.keys(base).forEach(function (k) {
      styles[k] = Object.assign({}, base[k]);
    });

    function resolve(styleName, _seen) {
      var def = styles[styleName];
      if (!def) return resolve('Normal', _seen);
      _seen = _seen || {};
      if (_seen[styleName]) return Object.assign({}, def); // guard circular basedOn
      _seen[styleName] = true;
      if (def.basedOn && styles[def.basedOn]) {
        return Object.assign({}, resolve(def.basedOn, _seen), def);
      }
      return Object.assign({}, def);
    }

    function updateStyle(styleName, patch) {
      if (!styleName || !patch) return null;
      styles[styleName] = Object.assign({}, styles[styleName] || { basedOn: 'Normal' }, patch);
      return resolve(styleName);
    }

    function listNames() {
      return Object.keys(styles);
    }

    function resolveAll() {
      var out = {};
      Object.keys(styles).forEach(function (k) {
        out[k] = resolve(k);
      });
      return out;
    }

    function toScopedCss(scopeSelector) {
      scopeSelector = scopeSelector || '#s3WordWorkspace';
      var map = {
        Normal: 'p, .sds-doc-normal',
        Title: 'h1.sds-doc-title, .sds-doc-title',
        'Heading 1': 'h1, .sds-doc-h1',
        'Heading 2': 'h2, .sds-doc-h2',
        'Heading 3': 'h3, .sds-doc-h3',
        Quote: 'blockquote, .sds-doc-quote'
      };
      var rules = [];
      Object.keys(map).forEach(function (name) {
        var r = resolve(name);
        var sel = map[name].split(',').map(function (s) { return scopeSelector + ' ' + s.trim(); }).join(', ');
        rules.push(
          sel + ' {' +
          'font-family:' + r.fontFamily + ';' +
          'font-size:' + r.fontSizePt + 'pt;' +
          'color:' + r.color + ';' +
          'line-height:' + r.lineHeight + ';' +
          'font-weight:' + r.fontWeight + ';' +
          'margin-top:' + r.spaceBeforePt + 'pt;' +
          'margin-bottom:' + r.spaceAfterPt + 'pt;' +
          '}'
        );
      });
      return rules.join('\n');
    }

    return {
      resolve: resolve,
      updateStyle: updateStyle,
      listNames: listNames,
      resolveAll: resolveAll,
      toScopedCss: toScopedCss
    };
  }

  // ===== 3. Live Table of Contents (TOC) Generator =====
  function buildLiveToc(headings, options) {
    options = options || {};
    var maxLevel = Math.min(6, Math.max(1, Number(options.maxLevel || 3)));
    var linesPerPage = Math.max(10, Number(options.linesPerPage || 42));
    var counters = [0, 0, 0, 0, 0, 0];
    var slugCounts = Object.create(null);
    var entries = [];

    for (var i = 0; i < (headings || []).length; i++) {
      var h = headings[i] || {};
      var level = Math.min(6, Math.max(1, Number(h.level || 1)));
      if (level > maxLevel) continue;
      var text = String(h.text || '').trim();
      if (!text) continue;

      counters[level - 1] += 1;
      for (var d = level; d < 6; d++) counters[d] = 0;
      var number = counters.slice(0, level).filter(function (n) { return n > 0; }).join('.');

      var baseSlug = slugify(text);
      slugCounts[baseSlug] = (slugCounts[baseSlug] || 0) + 1;
      var anchor = slugCounts[baseSlug] > 1 ? baseSlug + '-' + slugCounts[baseSlug] : baseSlug;

      var lineNum = Number.isFinite(h.lineIndex) ? Math.max(0, h.lineIndex) : i * 6;
      var page = Number.isFinite(h.page) ? h.page : (Math.floor(lineNum / linesPerPage) + 1);

      entries.push({
        level: level,
        number: number,
        text: text,
        anchor: anchor,
        page: page,
        indentPx: (level - 1) * 14
      });
    }

    function toMarkdown() {
      return entries.map(function (e) {
        var pad = new Array(e.level).join('  ');
        return pad + '- ' + e.number + ' [' + e.text + '](#' + e.anchor + ') _(p. ' + e.page + ')_';
      }).join('\n');
    }

    function toHtml() {
      return '<nav class="sds-live-toc" aria-label="Table of Contents">' +
        entries.map(function (e) {
          return '<div style="padding-left:' + e.indentPx + 'px;display:flex;justify-content:space-between;gap:8px;font-size:13px;padding-top:3px;padding-bottom:3px;">' +
            '<a href="#' + escHtml(e.anchor) + '" style="color:#0f172a;text-decoration:none;">' +
            '<span style="color:#64748b;margin-right:6px;">' + escHtml(e.number) + '</span>' +
            escHtml(e.text) + '</a>' +
            '<span style="color:#64748b;font-variant-numeric:tabular-nums;">p. ' + e.page + '</span></div>';
        }).join('') +
        '</nav>';
    }

    return {
      entries: entries,
      toMarkdown: toMarkdown,
      toHtml: toHtml
    };
  }

  function extractHeadingsFromElement(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return [];
    var nodes = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var tag = String(nodes[i].tagName || 'H1').toUpperCase();
      var level = Number(tag.charAt(1)) || 1;
      out.push({
        level: level,
        text: String(nodes[i].textContent || '').trim(),
        lineIndex: i * 10
      });
    }
    return out;
  }

  var api = {
    createTrackChangesStore: createTrackChangesStore,
    createStyleSheet: createStyleSheet,
    buildLiveToc: buildLiveToc,
    extractHeadingsFromElement: extractHeadingsFromElement,
    DEFAULT_STYLES: DEFAULT_STYLES,
    escXml: escXml,
    escHtml: escHtml,
    slugify: slugify
  };

  root.__sdsV73 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v7.3 — Lazy-Mounted Word Studio Pro UI
 * Zero boot-time modal DOM construction: drawer builds only on first tap.
 * iPadOS WebKit & Android Chrome safe: 100dvh, 16px+ inputs, touch-action:none, 0 native dialogs.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV73) return;
  var V73 = window.__sdsV73;
  var lazy = window.__sdsV7Lazy || null;

  var store = null;
  var sheet = null;
  var modalEl = null;
  var styleTagEl = null;
  var activeTab = 'track';

  function ensureStores() {
    if (!store) store = V73.createTrackChangesStore({ maxRevisions: 500 });
    if (!sheet) sheet = V73.createStyleSheet();
  }

  function applyScopedStyles() {
    ensureStores();
    if (!styleTagEl) {
      styleTagEl = document.createElement('style');
      styleTagEl.id = 'v73ScopedWordStyles';
      document.head.appendChild(styleTagEl);
    }
    styleTagEl.textContent = sheet.toScopedCss('#s3WordWorkspace');
  }

  function renderStatusBadge(el) {
    if (!el || !lazy) return;
    var st = lazy.status();
    el.textContent = st.activeCount + ' active · ' + st.dormantCount + ' dormant' + (st.suspendedCount ? ' · ' + st.suspendedCount + ' paused' : '');
  }

  function renderTabBody() {
    if (!modalEl) return;
    ensureStores();
    var body = document.getElementById('v73WordTabBody');
    if (!body) return;
    var badge = document.getElementById('v73LazyBadge');
    renderStatusBadge(badge);

    if (activeTab === 'track') {
      var stats = store.stats();
      var rows = store.list().map(function (r) {
        var color = r.status === 'accepted' ? '#047857' : (r.status === 'rejected' ? '#b91c1c' : '#1d4ed8');
        return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:#475569;">' +
          '<strong>' + V73.escHtml(r.type.toUpperCase()) + ' · ' + V73.escHtml(r.author) + '</strong>' +
          '<span style="color:' + color + ';font-weight:600;">' + V73.escHtml(r.status) + '</span></div>' +
          (r.beforeText ? '<div style="font-size:13px;color:#b91c1c;text-decoration:line-through;">' + V73.escHtml(r.beforeText) + '</div>' : '') +
          (r.afterText ? '<div style="font-size:13px;color:#047857;">' + V73.escHtml(r.afterText) + '</div>' : '') +
          (r.status === 'pending'
            ? '<div style="display:flex;gap:8px;">' +
              '<button type="button" data-v73-act="accept" data-v73-id="' + V73.escHtml(r.id) + '" style="flex:1;padding:6px 10px;border-radius:8px;border:1px solid #047857;background:#ecfdf5;color:#047857;font-size:12px;font-weight:600;cursor:pointer;">Accept</button>' +
              '<button type="button" data-v73-act="reject" data-v73-id="' + V73.escHtml(r.id) + '" style="flex:1;padding:6px 10px;border-radius:8px;border:1px solid #b91c1c;background:#fef2f2;color:#b91c1c;font-size:12px;font-weight:600;cursor:pointer;">Reject</button>' +
              '</div>'
            : '') +
          '</div>';
      }).join('');

      body.innerHTML =
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:#475569;">' +
        '<span>Pending: <b>' + stats.pending + '</b> · Accepted: <b>' + stats.accepted + '</b> · Rejected: <b>' + stats.rejected + '</b></span>' +
        '<button type="button" id="v73AcceptAllBtn" style="margin-left:auto;padding:5px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;font-size:12px;">Accept All</button>' +
        '<button type="button" id="v73RejectAllBtn" style="padding:5px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;font-size:12px;">Reject All</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<input id="v73RevBefore" type="text" placeholder="Original text (optional)" style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '<input id="v73RevAfter" type="text" placeholder="New text" style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '</div>' +
        '<button type="button" id="v73AddRevBtn" style="padding:9px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Add Tracked Change</button>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' + (rows || '<div style="font-size:13px;color:#64748b;padding:8px 0;">No tracked changes yet. Add one above to preview redlines.</div>') + '</div>';
    } else if (activeTab === 'styles') {
      var h1 = sheet.resolve('Heading 1');
      var norm = sheet.resolve('Normal');
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">Edit once to cascade across every inheriting paragraph &amp; heading inside Word Studio.</div>' +
        '<label style="font-size:12px;font-weight:600;">Heading 1 Size (pt)<input id="v73H1Size" type="number" min="12" max="48" value="' + h1.fontSizePt + '" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" /></label>' +
        '<label style="font-size:12px;font-weight:600;">Heading 1 Color<input id="v73H1Color" type="color" value="' + h1.color + '" style="display:block;width:100%;height:40px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;" /></label>' +
        '<label style="font-size:12px;font-weight:600;">Normal Body Size (pt)<input id="v73NormSize" type="number" min="8" max="24" value="' + norm.fontSizePt + '" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" /></label>' +
        '<button type="button" id="v73ApplyStylesBtn" style="padding:9px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Apply Global Style Cascade</button>';
    } else {
      var host = document.getElementById('s3WordWorkspace');
      var headings = V73.extractHeadingsFromElement(host);
      var toc = V73.buildLiveToc(headings, { maxLevel: 3 });
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">Live outline generated from headings inside your open Word document (' + toc.entries.length + ' found).</div>' +
        (toc.entries.length
          ? '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;">' + toc.toHtml() + '</div>'
          : '<div style="font-size:13px;color:#64748b;padding:8px 0;">Add H1–H3 headings in Word Studio to populate the live Table of Contents.</div>');
    }
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'v73WordProModal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'z-index:99991;background:rgba(15,23,42,0.55);height:100dvh;';
    modalEl.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;touch-action:none;">' +
      '<div><div style="font-weight:700;font-size:14px;">Word Studio Pro</div><div id="v73LazyBadge" style="font-size:11px;color:#64748b;">Lazy Ready</div></div>' +
      '<button type="button" id="v73CloseBtn" style="border:none;background:transparent;font-size:20px;cursor:pointer;padding:2px 8px;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;padding:10px 16px 0;border-bottom:1px solid #f1f5f9;">' +
      '<button type="button" data-v73-tab="track" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;">Track Changes</button>' +
      '<button type="button" data-v73-tab="styles" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Global Styles</button>' +
      '<button type="button" data-v73-tab="toc" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Live TOC</button>' +
      '</div>' +
      '<div id="v73WordTabBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'v73CloseBtn') {
        modalEl.classList.add('hidden');
        if (lazy && lazy.profile.autoSuspendInactive) lazy.suspend('v73-word-pro');
        return;
      }
      var tabBtn = e.target.closest('[data-v73-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-v73-tab');
        modalEl.querySelectorAll('[data-v73-tab]').forEach(function (b) {
          b.style.background = b === tabBtn ? '#f1f5f9' : 'transparent';
        });
        renderTabBody();
        return;
      }
      var actBtn = e.target.closest('[data-v73-act]');
      if (actBtn) {
        var id = actBtn.getAttribute('data-v73-id');
        if (actBtn.getAttribute('data-v73-act') === 'accept') store.accept(id);
        else store.reject(id);
        renderTabBody();
        return;
      }
      if (e.target.id === 'v73AcceptAllBtn') { store.acceptAll(); renderTabBody(); }
      else if (e.target.id === 'v73RejectAllBtn') { store.rejectAll(); renderTabBody(); }
      else if (e.target.id === 'v73AddRevBtn') {
        var beforeEl = document.getElementById('v73RevBefore');
        var afterEl = document.getElementById('v73RevAfter');
        var b = beforeEl ? beforeEl.value.trim() : '';
        var a = afterEl ? afterEl.value.trim() : '';
        if (b || a) {
          store.addRevision({ type: b && a ? 'rep' : (a ? 'ins' : 'del'), beforeText: b, afterText: a });
          renderTabBody();
        } else {
          var tEl = document.getElementById('toast');
          if (tEl) { tEl.textContent = 'Enter before or after text to add a tracked change.'; tEl.classList.remove('hidden'); tEl.style.opacity = '1'; setTimeout(function(){ tEl.style.opacity = '0'; }, 2400); }
        }
      } else if (e.target.id === 'v73ApplyStylesBtn') {
        var h1s = Number((document.getElementById('v73H1Size') || {}).value || 18);
        var h1c = String((document.getElementById('v73H1Color') || {}).value || '#0f172a');
        var ns = Number((document.getElementById('v73NormSize') || {}).value || 11);
        sheet.updateStyle('Heading 1', { fontSizePt: h1s, color: h1c });
        sheet.updateStyle('Normal', { fontSizePt: ns });
        applyScopedStyles();
        renderTabBody();
      }
    });

    return modalEl;
  }

  function openWordPro() {
    var m = ensureModal();
    m.classList.remove('hidden');
    renderTabBody();
  }

  // Register lazily — NOTHING activates at page load!
  if (lazy) {
    lazy.register('v73-word-pro', {
      studio: 'word',
      label: 'Word Studio Pro',
      activate: function () {
        ensureStores();
        return { store: store, sheet: sheet, open: openWordPro };
      },
      suspend: function () {
        if (modalEl) modalEl.classList.add('hidden');
      }
    });
  }

  // Add a single lightweight trigger button inside #s3WordStatusBar (zero modal DOM until tapped)
  function mountTrigger() {
    var bar = document.getElementById('s3WordStatusBar');
    if (!bar || document.getElementById('v73WordProOpenBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v73WordProOpenBtn';
    btn.textContent = 'Word Pro';
    btn.title = 'Open Track Changes, Global Styles & Live TOC (Lazy Loaded)';
    btn.style.cssText = 'margin-left:8px;padding:2px 8px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:11px;font-weight:600;cursor:pointer;';
    btn.addEventListener('click', function () {
      if (lazy) lazy.activate('v73-word-pro');
      openWordPro();
    });
    bar.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger, { once: true });
  } else {
    mountTrigger();
  }

  window.__sdsV73Open = function () {
    if (lazy) lazy.activate('v73-word-pro');
    openWordPro();
  };
})();
;

/* --- [block 38] id="sdsV76WordDocsProScript" --- */
;
/* SDS PDF Studio v7.1 — Word & Google Docs Pro Parity Engine
 * 1. Live Inline Suggesting Mode (<ins>/<del> redlines + Accept/Reject DOM & OpenXML sync)
 * 2. Google Docs Smart Chips & @ / Slash Commands (@today, @todo, /callout, /footnote, /pagebreak, /table)
 * 3. Pageless <-> Paginated (A4/Letter) mode state
 * 4. Auto-renumbering Footnotes engine (1, 2, 3...)
 * 5. Named Version History Snapshots (bounded LRU 20) + line diff & restore
 * 6. Live Word / Character / Reading-Time counter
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

  // ===== 1. Smart Chips & Slash Commands =====
  function renderSmartChipHtml(command, options) {
    options = options || {};
    var cmd = String(command || '').trim().toLowerCase();
    var todayStr = options.dateStr || new Date().toISOString().slice(0, 10);

    if (cmd === '@today' || cmd === '@date') {
      return '<span class="sds-smart-chip sds-chip-date" contenteditable="false" style="display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:999px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-size:0.9em;font-weight:600;">&#128197; ' + escHtml(todayStr) + '</span>&#8203;';
    }
    if (cmd === '@todo' || cmd === '/checklist') {
      var label = escHtml(options.label || 'Action item');
      return '<div class="sds-docs-checklist" style="display:flex;align-items:center;gap:8px;margin:4px 0;"><input type="checkbox" style="width:16px;height:16px;accent-color:#2563eb;" /><span>' + label + '</span></div>';
    }
    if (cmd === '/callout' || cmd === '@note') {
      var note = escHtml(options.text || 'Key note or callout...');
      return '<div class="sds-docs-callout" style="margin:8px 0;padding:10px 14px;border-radius:10px;background:#f8fafc;border-left:4px solid #2563eb;color:#0f172a;">&#128161; ' + note + '</div>';
    }
    if (cmd === '/pagebreak') {
      return '<hr class="sds-docs-pagebreak" data-pagebreak="true" style="border:none;border-top:2px dashed #94a3b8;margin:18px 0;page-break-after:always;" />';
    }
    if (cmd === '/table') {
      return '<table class="sds-docs-table" style="width:100%;border-collapse:collapse;margin:10px 0;"><thead><tr><th style="border:1px solid #cbd5e1;padding:6px 8px;background:#f1f5f9;text-align:left;">Column 1</th><th style="border:1px solid #cbd5e1;padding:6px 8px;background:#f1f5f9;text-align:left;">Column 2</th></tr></thead><tbody><tr><td style="border:1px solid #cbd5e1;padding:6px 8px;">Item A</td><td style="border:1px solid #cbd5e1;padding:6px 8px;">Value</td></tr></tbody></table>';
    }
    if (cmd === '@person' || cmd === '@mention') {
      var person = escHtml(options.name || 'Collaborator');
      return '<span class="sds-smart-chip sds-chip-person" contenteditable="false" style="display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:999px;background:#f5f3ff;color:#6d28d9;border:1px solid #ddd6fe;font-size:0.9em;font-weight:600;">@' + person + '</span>&#8203;';
    }
    return '';
  }

  // ===== 2. Inline Redline Markup Helpers =====
  function createInlineRedlineHtml(type, text, revId, author) {
    var safeText = escHtml(text || '');
    var safeId = escHtml(revId || ('irev-' + Date.now()));
    var safeAuthor = escHtml(author || 'Author');
    if (type === 'del') {
      return '<del class="sds-inline-del" data-rev-id="' + safeId + '" data-author="' + safeAuthor + '" style="background:#fee2e2;color:#991b1b;text-decoration:line-through;padding:0 2px;border-radius:3px;cursor:pointer;">' + safeText + '</del>';
    }
    return '<ins class="sds-inline-ins" data-rev-id="' + safeId + '" data-author="' + safeAuthor + '" style="background:#dcfce7;color:#166534;text-decoration:underline;padding:0 2px;border-radius:3px;cursor:pointer;">' + safeText + '</ins>';
  }

  function resolveInlineHtml(html, revId, action) {
    if (typeof DOMParser === 'function') {
      var doc = new DOMParser().parseFromString('<div id="__sds_r">' + String(html || '') + '</div>', 'text/html');
      var wrap = doc.getElementById('__sds_r');
      if (wrap) {
        var isAccept = action === 'accept';
        Array.prototype.slice.call(wrap.querySelectorAll('ins[data-rev-id], del[data-rev-id]')).reverse().forEach(function (el) {
          if (el.getAttribute('data-rev-id') !== String(revId || '')) return;
          var isIns = el.tagName === 'INS';
          if ((isAccept && isIns) || (!isAccept && !isIns)) {
            while (el.firstChild) el.parentNode.insertBefore(el.firstChild, el);
          }
          if (el.parentNode) el.parentNode.removeChild(el);
        });
        return wrap.innerHTML;
      }
    }
    var safeId = String(revId || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var insRe = new RegExp('<ins\\b[^>]*data-rev-id=["\']?' + safeId + '["\']?[^>]*>([\\s\\S]*?)<\\/ins>', 'gi');
    var delRe = new RegExp('<del\\b[^>]*data-rev-id=["\']?' + safeId + '["\']?[^>]*>([\\s\\S]*?)<\\/del>', 'gi');
    return action === 'accept'
      ? String(html || '').replace(insRe, '$1').replace(delRe, '')
      : String(html || '').replace(insRe, '').replace(delRe, '$1');
  }

  // ===== 3. Auto-Renumbering Footnotes Engine =====
  function createFootnoteStore() {
    var notes = []; // { id, text }
    var nextSeq = 1;

    function add(text) {
      var note = { id: 'fn-' + nextSeq++, text: String(text || '').trim() || 'Footnote text' };
      notes.push(note);
      return { id: note.id, number: notes.length, text: note.text };
    }

    function remove(id) {
      var idx = notes.findIndex(function (n) { return n.id === id; });
      if (idx === -1) return false;
      notes.splice(idx, 1);
      return true;
    }

    function list() {
      return notes.map(function (n, idx) {
        return { id: n.id, number: idx + 1, text: n.text };
      });
    }

    function renderFooterHtml() {
      if (!notes.length) return '';
      var items = list().map(function (n) {
        return '<li data-fn-id="' + escHtml(n.id) + '" style="margin:3px 0;font-size:12px;color:#334155;"><sup>[' + n.number + ']</sup> ' + escHtml(n.text) + '</li>';
      }).join('');
      return '<section class="sds-footnotes-block" style="margin-top:24px;padding-top:10px;border-top:1px solid #cbd5e1;"><ol style="margin:0;padding-left:18px;">' + items + '</ol></section>';
    }

    function snapshot() { return { nextSeq: nextSeq, notes: notes.map(function (n) { return { id: n.id, text: n.text }; }) }; }
    function restore(st) {
      if (!st || !Array.isArray(st.notes)) return;
      notes = st.notes.map(function (n) { return { id: n.id, text: n.text }; });
      nextSeq = Math.max(1, Number(st.nextSeq) || (notes.length + 1));
    }
    return { add: add, remove: remove, list: list, renderFooterHtml: renderFooterHtml, snapshot: snapshot, restore: restore };
  }

  // ===== 4. Named Version History (Bounded LRU 20) + Line Diff =====
  function diffLines(oldText, newText) {
    var a = String(oldText || '').split('\n');
    var b = String(newText || '').split('\n');
    var aSet = new Set(a);
    var bSet = new Set(b);
    var added = b.filter(function (line) { return line.trim() && !aSet.has(line); });
    var removed = a.filter(function (line) { return line.trim() && !bSet.has(line); });
    return { added: added, removed: removed, addedCount: added.length, removedCount: removed.length };
  }

  function createVersionHistory(options) {
    options = options || {};
    var maxSnapshots = Math.max(3, Number(options.maxSnapshots || 20));
    var snapshots = [];
    var seq = 1;

    function save(name, htmlContent, plainText) {
      var snap = {
        id: 'ver-' + seq++,
        name: String(name || ('Version ' + (seq - 1))).trim(),
        timestamp: new Date().toISOString(),
        html: String(htmlContent || ''),
        text: String(plainText || ''),
        words: computeDocumentStats(plainText || '').words
      };
      snapshots.unshift(snap);
      if (snapshots.length > maxSnapshots) snapshots.length = maxSnapshots;
      return snap;
    }

    function list() {
      return snapshots.slice();
    }

    function get(id) {
      return snapshots.find(function (s) { return s.id === id; }) || null;
    }

    function compareToCurrent(id, currentText) {
      var snap = get(id);
      if (!snap) return null;
      return diffLines(snap.text, currentText || '');
    }

    return { save: save, list: list, get: get, compareToCurrent: compareToCurrent, maxSnapshots: maxSnapshots };
  }

  // ===== 5. Word / Character / Reading-Time Counter =====
  function computeDocumentStats(plainText) {
    var text = String(plainText || '').trim();
    var words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    var charsWithSpaces = text.length;
    var charsNoSpaces = text.replace(/\s+/g, '').length;
    var readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));
    return {
      words: words,
      charsWithSpaces: charsWithSpaces,
      charsNoSpaces: charsNoSpaces,
      readingMinutes: readingMinutes
    };
  }

  var api = {
    renderSmartChipHtml: renderSmartChipHtml,
    createInlineRedlineHtml: createInlineRedlineHtml,
    resolveInlineHtml: resolveInlineHtml,
    createFootnoteStore: createFootnoteStore,
    createVersionHistory: createVersionHistory,
    diffLines: diffLines,
    computeDocumentStats: computeDocumentStats,
    escHtml: escHtml
  };

  root.__sdsV76 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v7.1 — Lazy-Mounted Inline Suggesting Mode & Google Docs Features UI
 * Zero boot-time modal DOM, zero boot-time keydown listeners on #s3WordEditor until Suggesting Mode is toggled on.
 * Registered dormant in window.__sdsV7Lazy; iPadOS/Android safe (40px+ modal buttons, 100dvh, 0 native dialogs).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV76) return;
  var V76 = window.__sdsV76;
  var lazy = window.__sdsV7Lazy || null;

  var suggestingOn = false;
  var pagelessOn = false;
  var footnotes = null;
  var versions = null;
  var modalEl = null;
  var activeTab = 'suggest';
  var editorHooked = false;
  var revCounter = 1;

  function ensureStores() {
    if (!footnotes) footnotes = V76.createFootnoteStore();
    if (!versions) versions = V76.createVersionHistory({ maxSnapshots: 20 });
  }

  function getEditor() {
    return document.getElementById('s3WordEditor');
  }

  function insertHtmlAtCaret(html) {
    var ed = getEditor();
    if (!ed) return;
    ed.focus();
    var sel = window.getSelection && window.getSelection();
    if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      var range = sel.getRangeAt(0);
      range.deleteContents();
      var frag = range.createContextualFragment(html);
      var lastNode = frag.lastChild;
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else {
      ed.insertAdjacentHTML('beforeend', html);
    }
  }

  function onEditorKeydown(e) {
    if (!suggestingOn) return;
    if (e.isComposing || e.keyCode === 229) return;
    var ed = getEditor();
    if (!ed) return;
    // Intercept printable single-char insertions in Suggesting Mode
    if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      var revId = 'irev-' + (revCounter++);
      insertHtmlAtCaret(V76.createInlineRedlineHtml('ins', e.key, revId, 'You'));
      return;
    }
    // Intercept Backspace on selected text in Suggesting Mode -> wrap in <del>
    if (e.key === 'Backspace' || e.key === 'Delete') {
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && ed.contains(sel.anchorNode)) {
        e.preventDefault();
        var delText = sel.toString();
        var delId = 'irev-' + (revCounter++);
        insertHtmlAtCaret(V76.createInlineRedlineHtml('del', delText, delId, 'You'));
      }
    }
  }

  function hookEditorOnce() {
    if (editorHooked) return;
    var ed = getEditor();
    if (!ed) return;
    ed.addEventListener('keydown', onEditorKeydown);
    editorHooked = true;
  }

  function applyPagelessMode() {
    var ed = getEditor();
    if (!ed) return;
    if (pagelessOn) {
      ed.style.maxWidth = '100%';
      ed.style.boxShadow = 'none';
      ed.style.borderRadius = '0';
      ed.setAttribute('data-docs-layout', 'pageless');
    } else {
      ed.style.maxWidth = '';
      ed.style.boxShadow = '';
      ed.style.borderRadius = '';
      ed.setAttribute('data-docs-layout', 'paginated');
    }
  }

  function syncFootnotesFooter() {
    var ed = getEditor();
    if (!ed || !footnotes) return;
    var old = ed.querySelector('.sds-footnotes-block');
    if (old) old.remove();
    var html = footnotes.renderFooterHtml();
    if (html) ed.insertAdjacentHTML('beforeend', html);
  }

  function renderTabBody() {
    if (!modalEl) return;
    ensureStores();
    var body = document.getElementById('v76DocsTabBody');
    if (!body) return;
    var ed = getEditor();
    var stats = V76.computeDocumentStats(ed ? ed.innerText || ed.textContent || '' : '');

    if (activeTab === 'suggest') {
      var insCount = ed ? ed.querySelectorAll('ins.sds-inline-ins').length : 0;
      var delCount = ed ? ed.querySelectorAll('del.sds-inline-del').length : 0;
      body.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12px;">' +
        '<div><strong>Mode:</strong> ' + (suggestingOn ? '<span style="color:#047857;">Suggesting (Live Inline Redlines ON)</span>' : '<span style="color:#334155;">Direct Editing</span>') + '<br><span style="color:#64748b;">' + stats.words + ' words · ' + stats.charsNoSpaces + ' chars · ~' + stats.readingMinutes + ' min read</span></div>' +
        '<button type="button" id="v76ToggleSuggestBtn" style="padding:8px 12px;border-radius:8px;border:none;background:' + (suggestingOn ? '#047857' : '#0f172a') + ';color:#fff;font-weight:600;font-size:12px;cursor:pointer;">' + (suggestingOn ? 'Switch to Editing' : 'Enable Suggesting') + '</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;font-size:12px;color:#475569;">' +
        '<span>Inline redlines in doc: <b>' + insCount + '</b> ins · <b>' + delCount + '</b> del</span>' +
        '<button type="button" id="v76AcceptAllInlineBtn" style="margin-left:auto;padding:6px 10px;border-radius:8px;border:1px solid #047857;background:#ecfdf5;color:#047857;font-size:12px;font-weight:600;cursor:pointer;">Accept All</button>' +
        '<button type="button" id="v76RejectAllInlineBtn" style="padding:6px 10px;border-radius:8px;border:1px solid #b91c1c;background:#fef2f2;color:#b91c1c;font-size:12px;font-weight:600;cursor:pointer;">Reject All</button>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-radius:10px;border:1px solid #e2e8f0;font-size:12px;">' +
        '<span><strong>Layout:</strong> ' + (pagelessOn ? 'Pageless (Wide iPad Canvas)' : 'Paginated (A4 / Print Page)') + '</span>' +
        '<button type="button" id="v76TogglePagelessBtn" style="padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">' + (pagelessOn ? 'Switch to Paginated' : 'Switch to Pageless') + '</button>' +
        '</div>';
    } else if (activeTab === 'chips') {
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">Insert Google Docs–style Smart Chips, blocks, and auto-renumbering footnotes into your Word document:</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<button type="button" data-v76-chip="@today" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">&#128197; @today Date Chip</button>' +
        '<button type="button" data-v76-chip="@todo" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">&#9745; @todo Checklist</button>' +
        '<button type="button" data-v76-chip="/callout" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">&#128161; /callout Box</button>' +
        '<button type="button" data-v76-chip="/table" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">&#128202; /table 2x2</button>' +
        '<button type="button" data-v76-chip="/pagebreak" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">&#9986; /pagebreak</button>' +
        '<button type="button" data-v76-chip="@person" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">@person Mention</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-top:4px;">' +
        '<input id="v76FootnoteInput" type="text" placeholder="Footnote citation or note..." style="flex:1;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
        '<button type="button" id="v76AddFootnoteBtn" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">+ Footnote</button>' +
        '</div>';
    } else {
      var list = versions.list();
      var rows = list.map(function (s) {
        return '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">' +
          '<div><strong>' + V76.escHtml(s.name) + '</strong><div style="color:#64748b;font-size:11px;">' + s.words + ' words · ' + V76.escHtml(s.timestamp.slice(11, 19)) + '</div></div>' +
          '<button type="button" data-v76-restore="' + V76.escHtml(s.id) + '" style="padding:6px 10px;border-radius:8px;border:1px solid #0f172a;background:#f8fafc;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Restore</button>' +
          '</div>';
      }).join('');
      body.innerHTML =
        '<div style="display:flex;gap:8px;">' +
        '<input id="v76SnapName" type="text" placeholder="Checkpoint name (e.g. Draft v2)" style="flex:1;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
        '<button type="button" id="v76SaveSnapBtn" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Save Version</button>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' + (rows || '<div style="font-size:12px;color:#64748b;">No saved versions yet (max 20 local snapshots).</div>') + '</div>';
    }
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'v76DocsProModal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'z-index:99994;background:rgba(15,23,42,0.55);height:100dvh;';
    modalEl.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;touch-action:none;">' +
      '<div><div style="font-weight:700;font-size:14px;">Docs &amp; Suggesting Pro</div><div style="font-size:11px;color:#64748b;">Inline Redlines · Smart Chips · Versions</div></div>' +
      '<button type="button" id="v76CloseBtn" style="min-height:40px;min-width:40px;border:none;background:transparent;font-size:20px;cursor:pointer;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;padding:10px 16px 0;border-bottom:1px solid #f1f5f9;">' +
      '<button type="button" data-v76-tab="suggest" style="min-height:40px;padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;">Suggesting</button>' +
      '<button type="button" data-v76-tab="chips" style="min-height:40px;padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Smart Chips</button>' +
      '<button type="button" data-v76-tab="versions" style="min-height:40px;padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Versions</button>' +
      '</div>' +
      '<div id="v76DocsTabBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'v76CloseBtn') {
        modalEl.classList.add('hidden');
        if (lazy && lazy.profile.autoSuspendInactive) lazy.suspend('v76-word-docs-pro');
        return;
      }
      var tabBtn = e.target.closest('[data-v76-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-v76-tab');
        modalEl.querySelectorAll('[data-v76-tab]').forEach(function (b) {
          b.style.background = b === tabBtn ? '#f1f5f9' : 'transparent';
        });
        renderTabBody();
        return;
      }
      if (e.target.id === 'v76ToggleSuggestBtn') {
        suggestingOn = !suggestingOn;
        if (suggestingOn) hookEditorOnce();
        renderTabBody();
      } else if (e.target.id === 'v76TogglePagelessBtn') {
        pagelessOn = !pagelessOn;
        applyPagelessMode();
        renderTabBody();
      } else if (e.target.id === 'v76AcceptAllInlineBtn' || e.target.id === 'v76RejectAllInlineBtn') {
        var ed = getEditor();
        if (ed) {
          var accept = e.target.id === 'v76AcceptAllInlineBtn';
          Array.prototype.slice.call(ed.querySelectorAll('ins.sds-inline-ins, del.sds-inline-del')).reverse().forEach(function (n) {
            if (!n.parentNode) return;
            var isIns = n.tagName === 'INS';
            if ((accept && isIns) || (!accept && !isIns)) {
              while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n);
            }
            n.parentNode.removeChild(n);
          });
          ed.dispatchEvent(new Event('input', { bubbles: true }));
        }
        renderTabBody();
      } else if (e.target.closest('[data-v76-chip]')) {
        var cmd = e.target.closest('[data-v76-chip]').getAttribute('data-v76-chip');
        insertHtmlAtCaret(V76.renderSmartChipHtml(cmd));
      } else if (e.target.id === 'v76AddFootnoteBtn') {
        var fnTxt = String((document.getElementById('v76FootnoteInput') || {}).value || '').trim();
        var added = footnotes.add(fnTxt || 'Reference note');
        insertHtmlAtCaret('<sup class="sds-fn-ref" data-fn-id="' + V76.escHtml(added.id) + '" style="color:#2563eb;font-weight:700;">[' + added.number + ']</sup>');
        syncFootnotesFooter();
        renderTabBody();
      } else if (e.target.id === 'v76SaveSnapBtn') {
        var ed2 = getEditor();
        var name = String((document.getElementById('v76SnapName') || {}).value || '').trim() || ('Checkpoint ' + (versions.list().length + 1));
        var snapSaved = versions.save(name, ed2 ? ed2.innerHTML : '', ed2 ? (ed2.innerText || ed2.textContent || '') : '');
        if (snapSaved && footnotes && typeof footnotes.snapshot === 'function') snapSaved.footnotesState = footnotes.snapshot();
        renderTabBody();
      } else if (e.target.closest('[data-v76-restore]')) {
        var sid = e.target.closest('[data-v76-restore]').getAttribute('data-v76-restore');
        var snap = versions.get(sid);
        var ed3 = getEditor();
        if (snap && ed3) {
          var backup = versions.save('Auto-backup before restore', ed3.innerHTML, ed3.innerText || ed3.textContent || '');
          if (backup && footnotes && typeof footnotes.snapshot === 'function') backup.footnotesState = footnotes.snapshot();
          ed3.innerHTML = snap.html;
          if (footnotes && snap.footnotesState && typeof footnotes.restore === 'function') footnotes.restore(snap.footnotesState);
          syncFootnotesFooter();
          ed3.dispatchEvent(new Event('input', { bubbles: true }));
        }
        renderTabBody();
      }
    });

    return modalEl;
  }

  function openDocsPro() {
    var m = ensureModal();
    m.classList.remove('hidden');
    renderTabBody();
  }

  if (lazy) {
    lazy.register('v76-word-docs-pro', {
      studio: 'word-docs',
      label: 'Docs & Suggesting Pro',
      activate: function () {
        ensureStores();
        return { open: openDocsPro, footnotes: footnotes, versions: versions };
      },
      suspend: function () {
        if (modalEl) modalEl.classList.add('hidden');
      }
    });
  }

  function mountTrigger() {
    var bar = document.getElementById('s3WordStatusBar');
    if (!bar || document.getElementById('v76DocsProOpenBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v76DocsProOpenBtn';
    btn.textContent = 'Suggest / Chips';
    btn.title = 'Live Suggesting Mode, Smart Chips, Footnotes, Pageless & Version History';
    btn.style.cssText = 'margin-left:6px;padding:2px 8px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:11px;font-weight:600;cursor:pointer;min-height:32px;';
    btn.addEventListener('click', function () {
      if (lazy) lazy.activate('v76-word-docs-pro');
      openDocsPro();
    });
    bar.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger, { once: true });
  } else {
    mountTrigger();
  }

  window.__sdsV76Open = function () {
    if (lazy) lazy.activate('v76-word-docs-pro');
    openDocsPro();
  };
})();
;

/* --- [block 40] id="sdsV81WordDeepScript" --- */
;
/* SDS PDF Studio v8.0 Part V8-1 — Word & Docs Deep Editing Engine
 * 1. Find & Replace (Regex, Match Case, Whole Word, tag-safe HTML replace)
 * 2. Format Painter state (capture & apply computed text styles)
 * 3. Bookmarks & Cross-References
 * 4. Offline Word Mail Merge ({{Field}} CSV/JSON batch generator)
 * 5. Offline Math Equation Builder (fractions, roots, integrals, Greek, matrices — zero CDN)
 * 6. Multi-Column Layout, Drop Cap & Page Watermark CSS generator
 * 7. Readability & Writing Coach (Flesch-Kincaid Grade, Passive Voice, Long Sentences)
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

  function escRegex(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ===== 1. Find & Replace Engine (Tag-Safe) =====
  function buildFindRegex(query, options) {
    options = options || {};
    if (!query) return null;
    var pattern = options.regex ? String(query) : escRegex(String(query));
    if (options.wholeWord) pattern = '\\b' + pattern + '\\b';
    var flags = options.matchCase ? 'g' : 'gi';
    return new RegExp(pattern, flags);
  }

  function countMatches(text, query, options) {
    var re = buildFindRegex(query, options);
    if (!re) return 0;
    var m = String(text || '').match(re);
    return m ? m.length : 0;
  }

  // Replaces only in text segments outside HTML tags (<...>)
  function replaceInHtmlSafe(html, query, replacement, options) {
    options = options || {};
    var re = buildFindRegex(query, options);
    if (!re) return { html: String(html || ''), count: 0 };
    var parts = String(html || '').split(/(<[^>]+>)/g);
    var replaced = 0;
    var singleOnly = Boolean(options.singleOnly);

    for (var i = 0; i < parts.length; i++) {
      if (!parts[i] || parts[i].charAt(0) === '<') continue;
      if (singleOnly && replaced > 0) continue;
      parts[i] = parts[i].replace(re, function (match) {
        if (singleOnly && replaced > 0) return match;
        replaced += 1;
        return escHtml(replacement == null ? '' : replacement);
      });
    }
    return { html: parts.join(''), count: replaced };
  }

  // ===== 2. Format Painter =====
  function createFormatPainter() {
    var captured = null;
    var locked = false;

    function capture(styleObj) {
      if (!styleObj) return null;
      captured = {
        fontFamily: styleObj.fontFamily || '',
        fontSize: styleObj.fontSize || '',
        color: styleObj.color || '',
        fontWeight: styleObj.fontWeight || '',
        fontStyle: styleObj.fontStyle || '',
        textDecoration: styleObj.textDecoration || '',
        backgroundColor: styleObj.backgroundColor || ''
      };
      return Object.assign({}, captured);
    }

    function applyToInlineStyle() {
      if (!captured) return '';
      var css = [];
      if (captured.fontFamily) css.push('font-family:' + captured.fontFamily);
      if (captured.fontSize) css.push('font-size:' + captured.fontSize);
      if (captured.color) css.push('color:' + captured.color);
      if (captured.fontWeight) css.push('font-weight:' + captured.fontWeight);
      if (captured.fontStyle) css.push('font-style:' + captured.fontStyle);
      if (captured.textDecoration && captured.textDecoration !== 'none') css.push('text-decoration:' + captured.textDecoration);
      if (captured.backgroundColor && captured.backgroundColor !== 'rgba(0, 0, 0, 0)' && captured.backgroundColor !== 'transparent') {
        css.push('background-color:' + captured.backgroundColor);
      }
      if (!locked) captured = null;
      return css.join(';');
    }

    function setLocked(v) { locked = Boolean(v); }
    function getState() { return { active: Boolean(captured), locked: locked, style: captured ? Object.assign({}, captured) : null }; }
    function clear() { captured = null; locked = false; }

    return { capture: capture, applyToInlineStyle: applyToInlineStyle, setLocked: setLocked, getState: getState, clear: clear };
  }

  // ===== 3. Bookmarks & Cross-References =====
  function createBookmarkStore() {
    var items = []; // { id, name, label }
    function add(name, label) {
      var clean = String(name || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || ('bm-' + (items.length + 1));
      var id = 'bm-' + clean;
      if (!items.some(function (x) { return x.id === id; })) {
        items.push({ id: id, name: clean, label: String(label || name || clean) });
      }
      return {
        id: id,
        anchorHtml: '<span id="' + escHtml(id) + '" class="sds-bookmark-anchor" data-bookmark="' + escHtml(clean) + '" style="border-bottom:2px dotted #2563eb;">' + escHtml(label || clean) + '</span>',
        refHtml: '<a href="#' + escHtml(id) + '" class="sds-xref-link" style="color:#2563eb;text-decoration:underline;">' + escHtml(label || clean) + '</a>'
      };
    }
    function list() { return items.slice(); }
    return { add: add, list: list };
  }

  // ===== 4. Offline Word Mail Merge (CSV / JSON) =====
  function parseSimpleCsv(csvText) {
    var srcText = String(csvText || '');
    var records = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < srcText.length; i++) {
      var ch = srcText[i];
      if (inQ) {
        if (ch === '"') {
          if (srcText[i + 1] === '"') { cur += '"'; i++; }
          else { inQ = false; }
        } else { cur += ch; }
      } else if (ch === '"') {
        inQ = true;
      } else if (ch === ',') {
        row.push(cur.trim()); cur = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && srcText[i + 1] === '\n') i++;
        row.push(cur.trim()); cur = '';
        if (row.some(function (v) { return v !== ''; })) records.push(row);
        row = [];
      } else {
        cur += ch;
      }
    }
    row.push(cur.trim());
    if (row.some(function (v) { return v !== ''; })) records.push(row);
    if (records.length < 2) return [];
    var headers = records[0];
    var rows = [];
    for (var r = 1; r < records.length; r++) {
      var vals = records[r], obj = {};
      for (var c = 0; c < headers.length; c++) {
        if (headers[c]) obj[headers[c]] = vals[c] != null ? vals[c] : '';
      }
      rows.push(obj);
    }
    return rows;
  }

  function runMailMerge(templateHtml, records) {
    var list = Array.isArray(records) ? records : parseSimpleCsv(records);
    return list.map(function (row, idx) {
      var rendered = String(templateHtml || '').replace(/\{\{\s*([a-zA-Z0-9_ .-]+?)\s*\}\}/g, function (_, key) {
        var val = row[key];
        return val != null ? escHtml(val) : '';
      });
      return { index: idx, record: row, html: rendered };
    });
  }

  // ===== 5. Offline Math Equation Builder (Zero CDN) =====
  var GREEK = {
    '\\alpha': '&alpha;', '\\beta': '&beta;', '\\gamma': '&gamma;', '\\delta': '&delta;',
    '\\theta': '&theta;', '\\lambda': '&lambda;', '\\mu': '&mu;', '\\pi': '&pi;',
    '\\sigma': '&sigma;', '\\omega': '&omega;', '\\Sigma': '&Sigma;', '\\Delta': '&Delta;',
    '\\Omega': '&Omega;', '\\infty': '&infin;', '\\pm': '&plusmn;', '\\times': '&times;',
    '\\neq': '&ne;', '\\leq': '&le;', '\\geq': '&ge;', '\\approx': '&approx;', '\\int': '&int;'
  };

  function renderOfflineEquation(expr) {
    var s = escHtml(String(expr || '').trim());
    // Replace \sqrt{x} first so nested roots inside \frac{...}{...} parse cleanly
    s = s.replace(/\\sqrt\{([^{}]+)\}/g,
      '<span style="display:inline-flex;align-items:center;margin:0 2px;">&radic;<span style="border-top:1px solid currentColor;padding:0 2px;">$1</span></span>');
    // Replace \frac{a}{b}
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
      '<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 3px;font-size:0.9em;line-height:1.1;">' +
      '<span style="border-bottom:1px solid currentColor;padding:0 3px;">$1</span>' +
      '<span style="padding:0 3px;">$2</span></span>');
    // Replace superscripts ^{...} or ^x and subscripts _{...} or _x
    s = s.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>').replace(/\^([a-zA-Z0-9+-])/g, '<sup>$1</sup>');
    s = s.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>').replace(/_([a-zA-Z0-9+-])/g, '<sub>$1</sub>');
    // Replace Greek & math operators
    Object.keys(GREEK).forEach(function (k) {
      s = s.split(k).join(GREEK[k]);
    });
    return '<span class="sds-math-eq" contenteditable="false" style="display:inline-flex;align-items:center;padding:2px 8px;margin:0 2px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;font-family:Georgia,serif;font-style:italic;color:#0f172a;">' + s + '</span>&#8203;';
  }

  // ===== 6. Multi-Column, Drop Cap & Watermark CSS =====
  function buildLayoutExtrasCss(options) {
    options = options || {};
    var cols = Math.min(3, Math.max(1, Number(options.columns || 1)));
    var gap = Math.max(12, Math.min(48, Number(options.columnGapPx || 24)));
    var dropCap = Boolean(options.dropCap);
    var wm = String(options.watermark || '').replace(/["\\\n\r]/g, '').trim();

    var css = '#s3WordEditor { column-count: ' + cols + '; column-gap: ' + gap + 'px; position: relative; }\n';
    if (dropCap) {
      css += '#s3WordEditor p:first-of-type::first-letter { float:left; font-size:3.1em; line-height:0.85; padding-right:8px; font-weight:700; color:#0f172a; }\n';
    }
    if (wm) {
      css += '#s3WordEditor::before { content:"' + wm + '"; position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:64px; font-weight:800; letter-spacing:0.18em; color:rgba(100,116,139,0.12); transform:rotate(-30deg); pointer-events:none; z-index:0; }\n';
    }
    return css;
  }

  // ===== 7. Readability & Writing Coach =====
  function countSyllables(word) {
    var w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    var m = w.match(/[aeiouy]{1,2}/g);
    return m ? Math.max(1, m.length) : 1;
  }

  function analyzeReadability(plainText) {
    var text = String(plainText || '').trim();
    if (!text) {
      return { words: 0, sentences: 0, fkGrade: 0, avgWordsPerSentence: 0, passiveCount: 0, longSentences: [] };
    }
    var sentences = text.split(/[.!?]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var words = text.split(/\s+/).filter(Boolean);
    var syllables = words.reduce(function (acc, w) { return acc + countSyllables(w); }, 0);
    var sCount = Math.max(1, sentences.length);
    var wCount = Math.max(1, words.length);
    var avgWps = wCount / sCount;
    var fkGrade = Math.max(0, Number((0.39 * avgWps + 11.8 * (syllables / wCount) - 15.59).toFixed(1)));

    var passiveRe = /\b(?:am|is|are|was|were|be|been|being)\s+[a-z]+(?:ed|en)\b/gi;
    var passiveMatches = text.match(passiveRe) || [];
    var longSentences = sentences.filter(function (s) { return s.split(/\s+/).filter(Boolean).length > 25; });

    return {
      words: words.length,
      sentences: sentences.length,
      fkGrade: fkGrade,
      avgWordsPerSentence: Number(avgWps.toFixed(1)),
      passiveCount: passiveMatches.length,
      longSentences: longSentences
    };
  }

  var api = {
    countMatches: countMatches,
    replaceInHtmlSafe: replaceInHtmlSafe,
    createFormatPainter: createFormatPainter,
    createBookmarkStore: createBookmarkStore,
    parseSimpleCsv: parseSimpleCsv,
    runMailMerge: runMailMerge,
    renderOfflineEquation: renderOfflineEquation,
    buildLayoutExtrasCss: buildLayoutExtrasCss,
    analyzeReadability: analyzeReadability,
    escHtml: escHtml
  };

  root.__sdsV81 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v8.0 Part V8-1 — Lazy-Mounted Word & Docs Deep Editing UI
 * Zero boot-time modal DOM; registered dormant in window.__sdsV7Lazy as 'v81-word-deep'.
 * 32px sleek trigger pill in #s3WordStatusBar, 40px+ modal tap targets, 100dvh, 0 native dialogs.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV81) return;
  var V81 = window.__sdsV81;
  var lazy = window.__sdsV7Lazy || null;

  var modalEl = null;
  var layoutStyleEl = null;
  var activeTab = 'find';
  var painter = null;
  var bookmarks = null;
  var mergeResults = [];
  var mergeIndex = 0;
  var statusMsg = '';

  function ensureStores() {
    if (!painter) painter = V81.createFormatPainter();
    if (!bookmarks) bookmarks = V81.createBookmarkStore();
  }

  function getEditor() { return document.getElementById('s3WordEditor'); }

  function applyLayoutExtras(opts) {
    if (!layoutStyleEl) {
      layoutStyleEl = document.createElement('style');
      layoutStyleEl.id = 'sdsV81LayoutExtrasCss';
      document.head.appendChild(layoutStyleEl);
    }
    layoutStyleEl.textContent = V81.buildLayoutExtrasCss(opts);
  }

  function renderTabBody() {
    if (!modalEl) return;
    ensureStores();
    var body = document.getElementById('v81DeepTabBody');
    if (!body) return;
    var ed = getEditor();
    var noteBanner = statusMsg ? '<div style="font-size:12px;color:#047857;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:8px 10px;">' + V81.escHtml(statusMsg) + '</div>' : '';

    if (activeTab === 'find') {
      var pState = painter.getState();
      body.innerHTML = noteBanner +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<input id="v81FindInput" type="text" placeholder="Find text or regex..." style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '<input id="v81ReplaceInput" type="text" placeholder="Replace with..." style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;" />' +
        '</div>' +
        '<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:#334155;">' +
        '<label><input id="v81OptCase" type="checkbox" /> Match Case</label>' +
        '<label><input id="v81OptWord" type="checkbox" /> Whole Word</label>' +
        '<label><input id="v81OptRegex" type="checkbox" /> Regex</label>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
        '<button type="button" id="v81ReplaceOneBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #0f172a;background:#fff;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Replace Next</button>' +
        '<button type="button" id="v81ReplaceAllBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Replace All</button>' +
        '</div>' +
        '<div style="border-top:1px solid #e2e8f0;padding-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">' +
        '<span><strong>Format Painter:</strong> ' + (pState.active ? 'Style Captured' : 'Ready') + '</span>' +
        '<div style="display:flex;gap:6px;">' +
        '<button type="button" id="v81CaptureFmtBtn" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;font-weight:600;cursor:pointer;">Copy Format</button>' +
        '<button type="button" id="v81ApplyFmtBtn" style="padding:8px 10px;border-radius:8px;border:none;background:#2563eb;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Apply</button>' +
        '</div></div>';
    } else if (activeTab === 'math') {
      body.innerHTML = noteBanner +
        '<div style="font-size:12px;color:#475569;">Offline Math Equation Builder (supports <code>\\frac{a}{b}</code>, <code>\\sqrt{x}</code>, <code>x^2</code>, <code>H_2O</code>, Greek <code>\\alpha \\pi \\theta \\int</code>):</div>' +
        '<input id="v81MathInput" type="text" value="\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" style="font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box;font-family:ui-monospace,monospace;" />' +
        '<div id="v81MathPreview" style="padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;min-height:40px;">' + V81.renderOfflineEquation('\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}') + '</div>' +
        '<div style="display:flex;gap:8px;">' +
        '<button type="button" id="v81PreviewMathBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;font-weight:600;cursor:pointer;">Preview</button>' +
        '<button type="button" id="v81InsertMathBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Insert into Doc</button>' +
        '</div>' +
        '<div style="border-top:1px solid #e2e8f0;padding-top:10px;display:flex;gap:8px;">' +
        '<input id="v81BmInput" type="text" placeholder="Bookmark name (e.g. summary)" style="flex:1;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
        '<button type="button" id="v81AddBmBtn" style="padding:8px 12px;border-radius:8px;border:1px solid #0f172a;background:#fff;font-size:12px;font-weight:600;cursor:pointer;">+ Bookmark</button>' +
        '</div>';
    } else if (activeTab === 'merge') {
      var curPreview = mergeResults.length ? mergeResults[mergeIndex].html : 'Enter CSV rows above and tap Generate Merge.';
      body.innerHTML = noteBanner +
        '<div style="font-size:12px;color:#475569;">Mail Merge replaces <code>{{Field}}</code> placeholders in your open Word doc with CSV rows:</div>' +
        '<textarea id="v81CsvInput" rows="3" style="width:100%;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;font-family:ui-monospace,monospace;">Name,Role\nAarav,Engineer\nPriya,Designer</textarea>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
        '<button type="button" id="v81RunMergeBtn" style="flex:1;padding:8px 10px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Run Mail Merge</button>' +
        (mergeResults.length ? '<button type="button" id="v81PrevMergeBtn" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;cursor:pointer;">&larr;</button><span style="font-size:12px;">' + (mergeIndex + 1) + '/' + mergeResults.length + '</span><button type="button" id="v81NextMergeBtn" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;cursor:pointer;">&rarr;</button>' : '') +
        '</div>' +
        '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;font-size:12px;max-height:140px;overflow-y:auto;background:#f8fafc;">' + ((window.__sdsV82 && typeof window.__sdsV82.sanitizeExportHtml === 'function') ? window.__sdsV82.sanitizeExportHtml(curPreview) : String(curPreview || '').replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')) + '</div>';
    } else {
      var analysis = V81.analyzeReadability(ed ? (ed.innerText || ed.textContent || '') : '');
      body.innerHTML = noteBanner +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<label style="font-size:12px;font-weight:600;">Columns<select id="v81ColSelect" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"><option value="1">1 Column</option><option value="2">2 Columns</option><option value="3">3 Columns</option></select></label>' +
        '<label style="font-size:12px;font-weight:600;">Watermark<input id="v81WatermarkInput" type="text" placeholder="e.g. DRAFT" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" /></label>' +
        '</div>' +
        '<label style="font-size:12px;color:#334155;"><input id="v81DropCapChk" type="checkbox" /> Enable Drop Cap on opening paragraph</label>' +
        '<button type="button" id="v81ApplyLayoutBtn" style="padding:8px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Apply Columns / Watermark</button>' +
        '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;font-size:12px;color:#334155;">' +
        '<strong>Writing Coach:</strong> FK Grade <b>' + analysis.fkGrade + '</b> · Avg <b>' + analysis.avgWordsPerSentence + '</b> words/sentence · Passive voice hits: <b>' + analysis.passiveCount + '</b> · Long sentences (&gt;25w): <b>' + analysis.longSentences.length + '</b>' +
        '</div>';
    }
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'v81WordDeepModal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'z-index:99996;background:rgba(15,23,42,0.55);height:100dvh;';
    modalEl.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;touch-action:none;">' +
      '<div><div style="font-weight:700;font-size:14px;">Word Deep Edit (v8.0)</div><div style="font-size:11px;color:#64748b;">Regex · Math · Mail Merge · Columns &amp; Coach</div></div>' +
      '<button type="button" id="v81CloseBtn" style="min-height:40px;min-width:40px;border:none;background:transparent;font-size:20px;cursor:pointer;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:4px;padding:10px 16px 0;border-bottom:1px solid #f1f5f9;overflow-x:auto;">' +
      '<button type="button" data-v81-tab="find" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Find &amp; Paint</button>' +
      '<button type="button" data-v81-tab="math" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Equations</button>' +
      '<button type="button" data-v81-tab="merge" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Mail Merge</button>' +
      '<button type="button" data-v81-tab="layout" style="min-height:40px;padding:7px 10px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Layout &amp; Coach</button>' +
      '</div>' +
      '<div id="v81DeepTabBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'v81CloseBtn') {
        modalEl.classList.add('hidden');
        if (lazy && lazy.profile.autoSuspendInactive) lazy.suspend('v81-word-deep');
        return;
      }
      var tabBtn = e.target.closest('[data-v81-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-v81-tab');
        statusMsg = '';
        modalEl.querySelectorAll('[data-v81-tab]').forEach(function (b) {
          b.style.background = b === tabBtn ? '#f1f5f9' : 'transparent';
        });
        renderTabBody();
        return;
      }
      var ed = getEditor();
      if (e.target.id === 'v81ReplaceOneBtn' || e.target.id === 'v81ReplaceAllBtn') {
        var q = String((document.getElementById('v81FindInput') || {}).value || '');
        var r = String((document.getElementById('v81ReplaceInput') || {}).value || '');
        var opts = {
          matchCase: Boolean((document.getElementById('v81OptCase') || {}).checked),
          wholeWord: Boolean((document.getElementById('v81OptWord') || {}).checked),
          regex: Boolean((document.getElementById('v81OptRegex') || {}).checked),
          singleOnly: e.target.id === 'v81ReplaceOneBtn'
        };
        if (ed && q) {
          try {
            var res = V81.replaceInHtmlSafe(ed.innerHTML, q, r, opts);
            ed.innerHTML = res.html;
            statusMsg = 'Replaced ' + res.count + ' match(es).';
          } catch (err) {
            statusMsg = 'Invalid regex: ' + err.message;
          }
          renderTabBody();
        }
      } else if (e.target.id === 'v81CaptureFmtBtn') {
        var sel = window.getSelection && window.getSelection();
        var node = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : ed;
        if (node) {
          painter.capture(getComputedStyle(node));
          statusMsg = 'Format captured! Select target text and tap Apply.';
          renderTabBody();
        }
      } else if (e.target.id === 'v81ApplyFmtBtn') {
        var styleStr = painter.applyToInlineStyle();
        var sel2 = window.getSelection && window.getSelection();
        if (styleStr && sel2 && !sel2.isCollapsed && ed && ed.contains(sel2.anchorNode)) {
          var range = sel2.getRangeAt(0);
          var span = document.createElement('span');
          span.setAttribute('style', styleStr);
          span.textContent = sel2.toString();
          range.deleteContents();
          range.insertNode(span);
          statusMsg = 'Format applied!';
        } else {
          statusMsg = styleStr ? 'Select text inside Word Studio first.' : 'Tap Copy Format first.';
        }
        renderTabBody();
      } else if (e.target.id === 'v81PreviewMathBtn') {
        var expr = String((document.getElementById('v81MathInput') || {}).value || '');
        var prev = document.getElementById('v81MathPreview');
        if (prev) prev.innerHTML = V81.renderOfflineEquation(expr);
      } else if (e.target.id === 'v81InsertMathBtn') {
        var expr2 = String((document.getElementById('v81MathInput') || {}).value || '');
        if (ed && expr2) {
          ed.insertAdjacentHTML('beforeend', V81.renderOfflineEquation(expr2));
          statusMsg = 'Equation inserted into Word Studio.';
          renderTabBody();
        }
      } else if (e.target.id === 'v81AddBmBtn') {
        var bmName = String((document.getElementById('v81BmInput') || {}).value || '').trim();
        if (ed && bmName) {
          var bm = bookmarks.add(bmName, bmName);
          ed.insertAdjacentHTML('beforeend', ' ' + bm.anchorHtml);
          statusMsg = 'Bookmark #' + bm.id + ' inserted.';
          renderTabBody();
        }
      } else if (e.target.id === 'v81RunMergeBtn') {
        var csv = String((document.getElementById('v81CsvInput') || {}).value || '');
        var tpl = (ed && ed.innerHTML.trim()) ? ed.innerHTML : '<p>Hello {{Name}}, welcome as {{Role}}!</p>';
        mergeResults = V81.runMailMerge(tpl, csv);
        mergeIndex = 0;
        statusMsg = 'Generated ' + mergeResults.length + ' merged record(s).';
        renderTabBody();
      } else if (e.target.id === 'v81PrevMergeBtn' && mergeResults.length) {
        mergeIndex = (mergeIndex - 1 + mergeResults.length) % mergeResults.length;
        renderTabBody();
      } else if (e.target.id === 'v81NextMergeBtn' && mergeResults.length) {
        mergeIndex = (mergeIndex + 1) % mergeResults.length;
        renderTabBody();
      } else if (e.target.id === 'v81ApplyLayoutBtn') {
        applyLayoutExtras({
          columns: Number((document.getElementById('v81ColSelect') || {}).value || 1),
          watermark: String((document.getElementById('v81WatermarkInput') || {}).value || ''),
          dropCap: Boolean((document.getElementById('v81DropCapChk') || {}).checked)
        });
        statusMsg = 'Columns / Watermark / Drop Cap applied.';
        renderTabBody();
      }
    });

    return modalEl;
  }

  function openDeep() {
    var m = ensureModal();
    m.classList.remove('hidden');
    renderTabBody();
  }

  if (lazy) {
    lazy.register('v81-word-deep', {
      studio: 'word-deep',
      label: 'Word Deep Edit (v8.0)',
      activate: function () {
        ensureStores();
        return { open: openDeep, painter: painter, bookmarks: bookmarks };
      },
      suspend: function () {
        mergeResults = [];
        if (modalEl) modalEl.classList.add('hidden');
      }
    });
  }

  function mountTrigger() {
    var bar = document.getElementById('s3WordStatusBar');
    if (!bar || document.getElementById('v81WordDeepOpenBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v81WordDeepOpenBtn';
    btn.textContent = 'Deep Edit';
    btn.title = 'Regex Find/Replace, Format Painter, Equations, Mail Merge, Columns & Coach';
    btn.style.cssText = 'margin-left:6px;padding:2px 8px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:11px;font-weight:600;cursor:pointer;min-height:32px;';
    btn.addEventListener('click', function () {
      if (lazy) lazy.activate('v81-word-deep');
      openDeep();
    });
    bar.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger, { once: true });
  } else {
    mountTrigger();
  }

  window.__sdsV81Open = function () {
    if (lazy) lazy.activate('v81-word-deep');
    openDeep();
  };
})();
;

/* === Round 1 Parity Upgrade (v9.0-r3 Hardened): r1_01_word_pro.js === */
;
/* === SDS PDF Studio v9.0-r2 — r1_features/r1_01_word_pro.js ===
 * Round 1 Word Pro Parity Module:
 *  - Styles & Headings Inspector (Normal, Title, Subtitle, H1-H4, Quote, Code Block) + Update Style to Match Selection
 *  - Auto-Generated Table of Contents (TOC) from H1-H3 with clickable jump links & Refresh
 *  - Headers, Footers & Page Numbers (Page X of Y, Different First Page toggle, print @page CSS)
 *  - Live Document Outline Drawer + Track Changes Accept/Reject All helper
 *  - Native .docx export via SDSCdn.load('docx') + SDSExport.download() with clean HTML-to-DOCX offline fallback
 *
 * Hard Rules: Zero alert/confirm/prompt, zero backdrop-blur, >=40px modal tap targets,
 * <=14px compact selects, unique element IDs prefixed r1Word_, readyState guard.
 */
(function () {
  'use strict';
  if (window.__sdsR1WordPro) return;

  var ID_PREFIX = 'r1Word_';
  var DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var HTML_DOC_MIME = 'application/msword;charset=utf-8';

  var DEFAULT_STYLES = {
    normal: {
      label: 'Normal',
      tag: 'P',
      selector: '#s3WordEditor p',
      preview: 'Body paragraph text',
      css: {
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        fontSize: '15px',
        fontWeight: '400',
        fontStyle: 'normal',
        color: '#1e293b',
        lineHeight: '1.65',
        marginBottom: '10px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    title: {
      label: 'Title',
      tag: 'DIV',
      className: 'w-title',
      selector: '#s3WordEditor .w-title',
      preview: 'Document Title',
      css: {
        fontFamily: 'Georgia, serif',
        fontSize: '30px',
        fontWeight: '700',
        fontStyle: 'normal',
        color: '#0f172a',
        lineHeight: '1.2',
        marginBottom: '8px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    subtitle: {
      label: 'Subtitle',
      tag: 'DIV',
      className: 'w-subtitle',
      selector: '#s3WordEditor .w-subtitle',
      preview: 'Concise document subtitle',
      css: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '17px',
        fontWeight: '400',
        fontStyle: 'italic',
        color: '#475569',
        lineHeight: '1.4',
        marginBottom: '16px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    h1: {
      label: 'Heading 1',
      tag: 'H1',
      selector: '#s3WordEditor h1',
      preview: 'Section Heading 1',
      css: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '24px',
        fontWeight: '700',
        fontStyle: 'normal',
        color: '#0f172a',
        lineHeight: '1.25',
        marginBottom: '10px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    h2: {
      label: 'Heading 2',
      tag: 'H2',
      selector: '#s3WordEditor h2',
      preview: 'Subsection Heading 2',
      css: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '19px',
        fontWeight: '700',
        fontStyle: 'normal',
        color: '#1e293b',
        lineHeight: '1.3',
        marginBottom: '8px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    h3: {
      label: 'Heading 3',
      tag: 'H3',
      selector: '#s3WordEditor h3',
      preview: 'Topic Heading 3',
      css: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '16px',
        fontWeight: '600',
        fontStyle: 'normal',
        color: '#334155',
        lineHeight: '1.35',
        marginBottom: '6px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    h4: {
      label: 'Heading 4',
      tag: 'H4',
      selector: '#s3WordEditor h4',
      preview: 'Minor Heading 4',
      css: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '14px',
        fontWeight: '700',
        fontStyle: 'normal',
        color: '#475569',
        lineHeight: '1.4',
        marginBottom: '4px',
        textAlign: 'left',
        backgroundColor: 'transparent'
      }
    },
    quote: {
      label: 'Quote',
      tag: 'BLOCKQUOTE',
      selector: '#s3WordEditor blockquote',
      preview: 'Quoted passage or callout',
      css: {
        fontFamily: 'Georgia, serif',
        fontSize: '15px',
        fontWeight: '400',
        fontStyle: 'italic',
        color: '#334155',
        lineHeight: '1.6',
        marginBottom: '12px',
        textAlign: 'left',
        backgroundColor: '#f8fafc'
      }
    },
    code: {
      label: 'Code Block',
      tag: 'PRE',
      selector: '#s3WordEditor pre',
      preview: 'const x = 42;',
      css: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: '13px',
        fontWeight: '400',
        fontStyle: 'normal',
        color: '#0f172a',
        lineHeight: '1.5',
        marginBottom: '12px',
        textAlign: 'left',
        backgroundColor: '#f1f5f9'
      }
    }
  };

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  var state = {
    styles: cloneObj(DEFAULT_STYLES),
    activeStyleKey: 'normal',
    headerText: '',
    footerText: 'Page {page} of {pages}',
    differentFirstPage: false,
    showPageNumbers: true,
    activeTab: 'styles',
    modalOpen: false,
    outlineOpen: false,
    resetArmed: false,
    toastTimer: null,
    outlineObserver: null,
    outlineDebounce: null
  };

  /* -------------------- Utilities -------------------- */
  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeCssStr(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/[\r\n]/g, ' ');
  }

  function slugify(s) {
    return String(s || 'section')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'section';
  }

  function getEditor() {
    return byId('s3WordEditor');
  }

  function getActiveDoc() {
    var ws = window.__sdsWordState;
    if (!ws || !Array.isArray(ws.docs)) return null;
    for (var i = 0; i < ws.docs.length; i++) {
      if (ws.docs[i] && ws.docs[i].id === ws.activeDocId) return ws.docs[i];
    }
    return ws.docs[0] || null;
  }

  function notifyEditorInput() {
    var ed = getEditor();
    if (!ed) return;
    try {
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {}
    if (window.SDSBus) {
      window.SDSBus.emit('word:changed', { source: 'r1-word-pro' });
    }
  }

  function showToast(msg, kind) {
    var existing = byId(ID_PREFIX + 'toast');
    if (existing) existing.remove();
    var t = document.createElement('div');
    t.id = ID_PREFIX + 'toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    var bg = kind === 'error' ? '#991b1b' : (kind === 'warn' ? '#92400e' : '#0f172a');
    t.style.cssText =
      'position:fixed;bottom:20px;right:20px;z-index:2147483000;max-width:340px;' +
      'padding:10px 14px;border-radius:10px;background:' + bg + ';color:#ffffff;' +
      'font-family:Inter,system-ui,sans-serif;font-size:13px;font-weight:500;' +
      'box-shadow:0 8px 24px rgba(15,23,42,0.28);line-height:1.35;';
    t.textContent = String(msg || '');
    document.body.appendChild(t);
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      if (t.parentNode) t.remove();
    }, 3200);
  }

  /* -------------------- Base UI Styles -------------------- */
  function injectBaseCss() {
    if (byId(ID_PREFIX + 'baseCss')) return;
    var s = document.createElement('style');
    s.id = ID_PREFIX + 'baseCss';
    s.textContent = [
      '.r1Word-btn{min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-family:Inter,system-ui,sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background .15s,border-color .15s;}',
      '.r1Word-btn:hover{background:#f1f5f9;border-color:#94a3b8;}',
      '.r1Word-btn-primary{background:#4f46e5;border-color:#4f46e5;color:#ffffff;}',
      '.r1Word-btn-primary:hover{background:#4338ca;border-color:#4338ca;}',
      '.r1Word-btn-danger{background:#fef2f2;border-color:#fecaca;color:#991b1b;}',
      '.r1Word-btn-danger:hover{background:#fee2e2;border-color:#fca5a5;}',
      '.r1Word-btn-success{background:#f0fdf4;border-color:#bbf7d0;color:#166534;}',
      '.r1Word-btn-success:hover{background:#dcfce7;border-color:#86efac;}',
      '.r1Word-select{font-size:13px;min-height:40px;padding:4px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;}',
      '.r1Word-input{font-size:13px;min-height:40px;padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;width:100%;box-sizing:border-box;}',
      '.r1Word-tab{min-height:40px;padding:0 12px;border:none;border-bottom:2px solid transparent;background:transparent;color:#475569;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;}',
      '.r1Word-tab.is-active{color:#4f46e5;border-bottom-color:#4f46e5;}',
      '.r1Word-toc{margin:12px 0 18px;padding:14px 16px;border:1px solid #cbd5e1;border-left:4px solid #4f46e5;border-radius:8px;background:#f8fafc;color:#0f172a;user-select:none;}',
      '.r1Word-toc-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-weight:700;font-size:14px;color:#0f172a;}',
      '.r1Word-toc-list{list-style:none;margin:0;padding:0;}',
      '.r1Word-toc-item{margin:3px 0;font-size:13px;line-height:1.4;}',
      '.r1Word-toc-link{color:#3730a3;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:2px 4px;border-radius:4px;}',
      '.r1Word-toc-link:hover{background:#e0e7ff;text-decoration:underline;}',
      '@keyframes r1WordFlash{0%{background:#fef08a;}100%{background:transparent;}}',
      '.r1Word-flash{animation:r1WordFlash 1.4s ease-out;}',
      '.r1Word-hide-first-band{visibility:hidden;opacity:0;}',
      '#' + ID_PREFIX + 'modalOverlay{position:fixed;inset:0;z-index:2147482500;background:rgba(15,23,42,0.52);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;}',
      '#' + ID_PREFIX + 'modalOverlay.hidden{display:none;}',
      '#' + ID_PREFIX + 'outlineDrawer{position:fixed;top:0;right:0;bottom:0;width:300px;max-width:92vw;z-index:2147482400;background:#ffffff;border-left:1px solid #cbd5e1;box-shadow:-8px 0 28px rgba(15,23,42,0.16);display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;}',
      '#' + ID_PREFIX + 'outlineDrawer.hidden{display:none;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* -------------------- 1. Styles & Headings Inspector -------------------- */
  function camelToKebab(k) {
    return k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); });
  }

  function applyStyleSheet() {
    var el = byId(ID_PREFIX + 'styleSheet');
    if (!el) {
      el = document.createElement('style');
      el.id = ID_PREFIX + 'styleSheet';
      document.head.appendChild(el);
    }
    var rules = [];
    Object.keys(state.styles).forEach(function (key) {
      var st = state.styles[key];
      if (!st || !st.selector || !st.css) return;
      var decls = Object.keys(st.css).map(function (prop) {
        return camelToKebab(prop) + ': ' + st.css[prop];
      }).join('; ');
      rules.push(st.selector + ' { ' + decls + '; }');
    });
    el.textContent = rules.join('\n');
  }

  function getSelectionBlockElement() {
    var ed = getEditor();
    if (!ed || !window.getSelection) return null;
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    var node = sel.anchorNode;
    if (!node || !ed.contains(node)) return null;
    var cur = node.nodeType === 1 ? node : node.parentElement;
    while (cur && cur !== ed) {
      var tag = cur.tagName;
      if (['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'PRE', 'LI'].indexOf(tag) !== -1) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return ed.contains(node) && node.nodeType === 1 ? node : null;
  }

  function applyStyleToSelection(styleKey) {
    var st = state.styles[styleKey];
    var ed = getEditor();
    if (!st || !ed) {
      showToast('Open a Word document first.', 'warn');
      return false;
    }
    state.activeStyleKey = styleKey;
    var sel = window.getSelection && window.getSelection();
    var target = getSelectionBlockElement();

    var newEl;
    if (styleKey === 'code') {
      newEl = document.createElement('pre');
      var codeEl = document.createElement('code');
      codeEl.textContent = (target && target.textContent) || (sel && sel.toString()) || 'code block';
      newEl.appendChild(codeEl);
    } else if (styleKey === 'title' || styleKey === 'subtitle') {
      newEl = document.createElement('div');
      newEl.className = st.className;
      newEl.innerHTML = (target && target.innerHTML) || escapeHtml((sel && sel.toString()) || st.preview);
    } else {
      newEl = document.createElement(st.tag.toLowerCase());
      newEl.innerHTML = (target && target.innerHTML) || escapeHtml((sel && sel.toString()) || st.preview);
    }

    if (target && target !== ed && target.parentNode) {
      target.parentNode.replaceChild(newEl, target);
    } else {
      ed.appendChild(newEl);
    }

    try {
      var range = document.createRange();
      range.selectNodeContents(newEl);
      range.collapse(false);
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (_) {}

    notifyEditorInput();
    refreshOutlineDrawer();
    showToast('Applied style: ' + st.label);
    return true;
  }

  function updateStyleFromSelection(styleKey) {
    var st = state.styles[styleKey || state.activeStyleKey];
    var ed = getEditor();
    if (!st || !ed) {
      showToast('Select text inside the document first.', 'warn');
      return false;
    }
    var sel = window.getSelection && window.getSelection();
    var node = null;
    if (sel && sel.anchorNode && ed.contains(sel.anchorNode)) {
      node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
    }
    if (!node) {
      showToast('Place cursor inside styled text in the editor first.', 'warn');
      return false;
    }
    var cs = window.getComputedStyle(node);
    st.css = {
      fontFamily: cs.fontFamily || st.css.fontFamily,
      fontSize: cs.fontSize || st.css.fontSize,
      fontWeight: cs.fontWeight || st.css.fontWeight,
      fontStyle: cs.fontStyle || st.css.fontStyle,
      color: cs.color || st.css.color,
      lineHeight: cs.lineHeight || st.css.lineHeight,
      marginBottom: cs.marginBottom || st.css.marginBottom,
      textAlign: cs.textAlign || st.css.textAlign,
      backgroundColor: cs.backgroundColor || st.css.backgroundColor
    };
    applyStyleSheet();
    showToast('Updated "' + st.label + '" to match selection.');
    if (state.modalOpen && state.activeTab === 'styles') renderModalBody();
    return true;
  }

  function resetAllStyles() {
    state.styles = cloneObj(DEFAULT_STYLES);
    state.resetArmed = false;
    applyStyleSheet();
    showToast('Styles reset to defaults.');
    if (state.modalOpen && state.activeTab === 'styles') renderModalBody();
  }

  /* -------------------- 2. Auto-Generated Table of Contents -------------------- */
  function collectHeadings(maxLevel) {
    var ed = getEditor();
    if (!ed) return [];
    var sel = maxLevel === 4 ? 'h1, h2, h3, h4' : 'h1, h2, h3';
    var nodes = Array.prototype.slice.call(ed.querySelectorAll(sel));
    var items = [];
    nodes.forEach(function (h, idx) {
      if (h.closest && h.closest('#' + ID_PREFIX + 'tocBlock')) return;
      var text = (h.textContent || '').trim() || '(Untitled heading)';
      var level = parseInt(h.tagName.charAt(1), 10) || 1;
      if (!h.id) {
        h.id = ID_PREFIX + 'h_' + (idx + 1) + '_' + slugify(text);
      }
      items.push({ el: h, id: h.id, text: text, level: level });
    });
    return items;
  }

  function jumpToHeading(headingId) {
    var ed = getEditor();
    var target = byId(headingId) || (ed && ed.querySelector('#' + headingId));
    if (!target) return false;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    target.classList.remove('r1Word-flash');
    void target.offsetWidth;
    target.classList.add('r1Word-flash');
    return true;
  }

  function buildTocElement() {
    var headings = collectHeadings(3);
    var box = document.createElement('div');
    box.id = ID_PREFIX + 'tocBlock';
    box.className = 'r1Word-toc';
    box.setAttribute('contenteditable', 'false');

    var head = document.createElement('div');
    head.className = 'r1Word-toc-head';
    var title = document.createElement('span');
    title.textContent = 'Table of Contents';
    var refBtn = document.createElement('button');
    refBtn.type = 'button';
    refBtn.id = ID_PREFIX + 'tocInlineRefresh';
    refBtn.className = 'r1Word-btn';
    refBtn.style.cssText = 'min-height:30px;padding:0 8px;font-size:11px;';
    refBtn.textContent = 'Refresh';
    refBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      refreshToc();
    });
    head.appendChild(title);
    head.appendChild(refBtn);
    box.appendChild(head);

    var ul = document.createElement('ul');
    ul.className = 'r1Word-toc-list';
    if (!headings.length) {
      var empty = document.createElement('li');
      empty.className = 'r1Word-toc-item';
      empty.style.color = '#64748b';
      empty.textContent = 'No H1–H3 headings found. Add headings and click Refresh.';
      ul.appendChild(empty);
    } else {
      headings.forEach(function (h) {
        var li = document.createElement('li');
        li.className = 'r1Word-toc-item';
        li.style.paddingLeft = ((h.level - 1) * 16) + 'px';
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.className = 'r1Word-toc-link';
        a.dataset.targetId = h.id;
        a.textContent = h.text;
        a.addEventListener('click', function (e) {
          e.preventDefault();
          jumpToHeading(h.id);
        });
        li.appendChild(a);
        ul.appendChild(li);
      });
    }
    box.appendChild(ul);
    return box;
  }

  function wireTocLinks(root) {
    if (!root) return;
    Array.prototype.slice.call(root.querySelectorAll('.r1Word-toc-link')).forEach(function (a) {
      a.onclick = function (e) {
        e.preventDefault();
        var tid = a.dataset.targetId || (a.getAttribute('href') || '').replace(/^#/, '');
        jumpToHeading(tid);
      };
    });
    var ref = root.querySelector('#' + ID_PREFIX + 'tocInlineRefresh');
    if (ref) {
      ref.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        refreshToc();
      };
    }
  }

  function insertOrRefreshToc(positionTop) {
    var ed = getEditor();
    if (!ed) {
      showToast('Open a Word document first.', 'warn');
      return false;
    }
    var existing = ed.querySelector('#' + ID_PREFIX + 'tocBlock');
    var fresh = buildTocElement();
    if (existing && existing.parentNode) {
      existing.parentNode.replaceChild(fresh, existing);
      notifyEditorInput();
      showToast('Table of Contents refreshed.');
    } else if (positionTop) {
      ed.insertBefore(fresh, ed.firstChild);
      notifyEditorInput();
      showToast('Table of Contents inserted at top.');
    } else {
      ed.insertBefore(fresh, ed.firstChild);
      notifyEditorInput();
      showToast('Table of Contents inserted.');
    }
    if (state.modalOpen && state.activeTab === 'toc') renderModalBody();
    return true;
  }

  function refreshToc() {
    var ed = getEditor();
    if (!ed) return false;
    var existing = ed.querySelector('#' + ID_PREFIX + 'tocBlock');
    if (!existing) return insertOrRefreshToc(true);
    var fresh = buildTocElement();
    existing.parentNode.replaceChild(fresh, existing);
    notifyEditorInput();
    showToast('Table of Contents refreshed (' + collectHeadings(3).length + ' headings).');
    if (state.modalOpen && state.activeTab === 'toc') renderModalBody();
    return true;
  }

  /* -------------------- 3. Headers, Footers & Page Numbers -------------------- */
  function syncHeaderFooterFromDoc() {
    var doc = getActiveDoc();
    if (!doc) return;
    if (state._lastDocId !== doc.id) { state._lastDocId = doc.id; state.headerText = typeof doc.headerText === 'string' ? doc.headerText : ''; state.footerText = typeof doc.footerText === 'string' ? doc.footerText : 'Page {page} of {pages}'; }
    if (typeof doc.footerText === 'string' && doc.footerText.trim()) state.footerText = doc.footerText;
    if (typeof doc.differentFirstPage === 'boolean') state.differentFirstPage = doc.differentFirstPage;
  }

  function applyHeaderFooter() {
    var doc = getActiveDoc();
    if (doc) {
      doc.headerText = state.headerText;
      doc.footerText = state.footerText;
      doc.differentFirstPage = !!state.differentFirstPage;
    }

    var renderedFooter = state.footerText;
    if (state.showPageNumbers && !/\{page\}/i.test(renderedFooter)) {
      renderedFooter = (renderedFooter ? renderedFooter + '  —  ' : '') + 'Page {page} of {pages}';
    }

    var hb = byId('s3WordHeaderBand');
    if (hb) {
      hb.textContent = state.headerText || '';
      hb.classList.toggle('r1Word-hide-first-band', !!state.differentFirstPage);
    }
    var fb = byId('s3WordFooterBand');
    if (fb) {
      fb.dataset.hasPageToken = /\{pages?\}/i.test(renderedFooter) ? '1' : '0';
      fb.textContent = renderedFooter.replace(/\{page\}/gi, '1').replace(/\{pages\}/gi, '1');
      fb.classList.toggle('r1Word-hide-first-band', !!state.differentFirstPage);
    }

    // Dynamic print @page CSS
    var printEl = byId(ID_PREFIX + 'printCss');
    if (!printEl) {
      printEl = document.createElement('style');
      printEl.id = ID_PREFIX + 'printCss';
      document.head.appendChild(printEl);
    }

    var cssFooter = escapeCssStr(renderedFooter)
      .replace(/\{page\}/gi, '" counter(page) "')
      .replace(/\{pages\}/gi, '" counter(pages) "');
    var cssHeader = escapeCssStr(state.headerText || '');

    var firstPageRule = state.differentFirstPage
      ? '@page :first { @top-center { content: none; } @bottom-center { content: none; } }'
      : '';

    printEl.textContent = [
      '@media print {',
      '  @page {',
      '    margin: 20mm;',
      '    @top-center { content: "' + cssHeader + '"; font-size: 9pt; color: #64748b; }',
      '    @bottom-center { content: "' + cssFooter + '"; font-size: 9pt; color: #64748b; }',
      '  }',
      '  ' + firstPageRule,
      '  #' + ID_PREFIX + 'tocInlineRefresh, #' + ID_PREFIX + 'modalOverlay, #' + ID_PREFIX + 'outlineDrawer, #' + ID_PREFIX + 'toast { display: none !important; }',
      '}'
    ].join('\n');

    notifyEditorInput();
  }

  /* -------------------- 4. Track Changes Accept/Reject All -------------------- */
  function countTrackChanges() {
    var ed = getEditor();
    if (!ed) return { ins: 0, del: 0, total: 0 };
    var ins = ed.querySelectorAll('ins').length;
    var del = ed.querySelectorAll('del').length;
    return { ins: ins, del: del, total: ins + del };
  }

  function unwrapNode(el) {
    var parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
  }

  function acceptAllChanges() {
    var ed = getEditor();
    if (!ed) {
      showToast('Open a Word document first.', 'warn');
      return 0;
    }
    var insNodes = Array.prototype.slice.call(ed.querySelectorAll('ins'));
    var delNodes = Array.prototype.slice.call(ed.querySelectorAll('del'));
    var count = insNodes.length + delNodes.length;

    insNodes.forEach(unwrapNode);
    delNodes.forEach(function (el) { el.remove(); });

    // Also sync legacy v7.3 revision store if present
    try {
      if (window.__sdsV73Revs && typeof window.__sdsV73Revs.acceptAll === 'function') {
        window.__sdsV73Revs.acceptAll();
      }
    } catch (_) {}

    if (count > 0) {
      notifyEditorInput();
      showToast('Accepted ' + count + ' tracked change(s).');
    } else {
      showToast('No inline tracked changes found.');
    }
    refreshOutlineDrawer();
    if (state.modalOpen && state.activeTab === 'review') renderModalBody();
    return count;
  }

  function rejectAllChanges() {
    var ed = getEditor();
    if (!ed) {
      showToast('Open a Word document first.', 'warn');
      return 0;
    }
    var insNodes = Array.prototype.slice.call(ed.querySelectorAll('ins'));
    var delNodes = Array.prototype.slice.call(ed.querySelectorAll('del'));
    var count = insNodes.length + delNodes.length;

    insNodes.forEach(function (el) { el.remove(); });
    delNodes.forEach(unwrapNode);

    try {
      if (window.__sdsV73Revs && typeof window.__sdsV73Revs.rejectAll === 'function') {
        window.__sdsV73Revs.rejectAll();
      }
    } catch (_) {}

    if (count > 0) {
      notifyEditorInput();
      showToast('Rejected ' + count + ' tracked change(s).');
    } else {
      showToast('No inline tracked changes found.');
    }
    refreshOutlineDrawer();
    if (state.modalOpen && state.activeTab === 'review') renderModalBody();
    return count;
  }

  /* -------------------- 5. Live Document Outline Drawer -------------------- */
  function ensureOutlineDrawer() {
    var d = byId(ID_PREFIX + 'outlineDrawer');
    if (d) return d;
    d = document.createElement('aside');
    d.id = ID_PREFIX + 'outlineDrawer';
    d.className = 'hidden';
    d.setAttribute('aria-label', 'Document Outline');
    d.innerHTML = [
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">',
      '  <div style="font-size:14px;font-weight:700;color:#0f172a;">Document Outline</div>',
      '  <button type="button" id="' + ID_PREFIX + 'outlineCloseBtn" class="r1Word-btn" style="min-width:40px;padding:0 10px;" aria-label="Close outline">✕</button>',
      '</div>',
      '<div id="' + ID_PREFIX + 'outlineMeta" style="padding:8px 14px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#475569;display:flex;justify-content:space-between;"></div>',
      '<div id="' + ID_PREFIX + 'outlineBody" style="flex:1;overflow-y:auto;padding:10px 10px;"></div>',
      '<div style="padding:10px;border-top:1px solid #e2e8f0;background:#f8fafc;display:grid;grid-template-columns:1fr 1fr;gap:8px;">',
      '  <button type="button" id="' + ID_PREFIX + 'outlineAcceptBtn" class="r1Word-btn r1Word-btn-success" style="font-size:12px;">Accept All</button>',
      '  <button type="button" id="' + ID_PREFIX + 'outlineRejectBtn" class="r1Word-btn r1Word-btn-danger" style="font-size:12px;">Reject All</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);

    byId(ID_PREFIX + 'outlineCloseBtn').addEventListener('click', function () {
      toggleOutlineDrawer(false);
    });
    byId(ID_PREFIX + 'outlineAcceptBtn').addEventListener('click', acceptAllChanges);
    byId(ID_PREFIX + 'outlineRejectBtn').addEventListener('click', rejectAllChanges);
    return d;
  }

  function refreshOutlineDrawer() {
    var d = byId(ID_PREFIX + 'outlineDrawer');
    if (!d) return;
    var body = byId(ID_PREFIX + 'outlineBody');
    var meta = byId(ID_PREFIX + 'outlineMeta');
    var ed = getEditor();
    var headings = collectHeadings(4);
    var tc = countTrackChanges();
    var words = ed ? ((ed.innerText || '').trim().split(/\s+/).filter(Boolean).length) : 0;

    if (meta) {
      meta.innerHTML =
        '<span>' + headings.length + ' headings · ' + words + ' words</span>' +
        '<span style="color:' + (tc.total ? '#b45309' : '#64748b') + ';font-weight:600;">' +
        (tc.total ? tc.total + ' tracked' : '0 tracked') + '</span>';
    }
    if (!body) return;
    body.innerHTML = '';
    if (!headings.length) {
      var p = document.createElement('p');
      p.style.cssText = 'font-size:12px;color:#64748b;padding:8px 6px;margin:0;';
      p.textContent = 'Add Heading 1–4 blocks to see your live document structure.';
      body.appendChild(p);
      return;
    }
    headings.forEach(function (h) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'r1Word-btn';
      btn.style.cssText =
        'width:100%;justify-content:flex-start;text-align:left;border:none;background:transparent;' +
        'margin-bottom:2px;padding:6px 8px 6px ' + (8 + (h.level - 1) * 14) + 'px;' +
        'font-size:' + (h.level === 1 ? 13 : 12) + 'px;' +
        'font-weight:' + (h.level <= 2 ? 700 : 500) + ';color:' + (h.level === 1 ? '#0f172a' : '#334155') + ';';
      btn.innerHTML =
        '<span style="font-size:10px;color:#6366f1;font-weight:700;min-width:18px;">H' + h.level + '</span>' +
        '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(h.text) + '</span>';
      btn.addEventListener('click', function () { jumpToHeading(h.id); });
      body.appendChild(btn);
    });
  }

  function observeEditorForOutline() {
    var ed = getEditor();
    if (!ed || state.outlineObserver || typeof MutationObserver !== 'function') return;
    state.outlineObserver = new MutationObserver(function () {
      clearTimeout(state.outlineDebounce);
      state.outlineDebounce = setTimeout(function () {
        if (state.outlineOpen) refreshOutlineDrawer();
      }, 220);
    });
    state.outlineObserver.observe(ed, { childList: true, subtree: true, characterData: true });
  }

  function toggleOutlineDrawer(force) {
    var d = ensureOutlineDrawer();
    var next = typeof force === 'boolean' ? force : d.classList.contains('hidden');
    state.outlineOpen = next;
    d.classList.toggle('hidden', !next);
    if (next) {
      observeEditorForOutline();
      refreshOutlineDrawer();
    }
  }

  /* -------------------- 6. Native .docx Export + Offline Fallback -------------------- */
  function safeExportFilename(ext) {
    var doc = getActiveDoc();
    var base = (doc && doc.title ? doc.title : 'document')
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')
      .trim() || 'document';
    return base.replace(/\.(docx?|html?)$/i, '') + ext;
  }

  function downloadViaPipe(blob, filename, mime) {
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      return window.SDSExport.download(blob, filename, mime);
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 1500);
    setTimeout(function () { URL.revokeObjectURL(url); }, 45000);
    return true;
  }

  function buildDocxRuns(docxLib, node, fmt) {
    var runs = [];
    var f = Object.assign({ bold: false, italics: false, underline: false, strike: false, code: false }, fmt || {});
    if (node.nodeType === 3) {
      var txt = node.nodeValue || '';
      if (txt) {
        var opts = {
          text: txt,
          bold: f.bold || undefined,
          italics: f.italics || undefined,
          strike: f.strike || undefined,
          underline: f.underline ? {} : undefined,
          font: f.code ? 'Consolas' : undefined
        };
        runs.push(new docxLib.TextRun(opts));
      }
      return runs;
    }
    if (node.nodeType !== 1) return runs;
    var tag = node.tagName.toUpperCase();
    if (tag === 'BR') {
      runs.push(new docxLib.TextRun({ text: '', break: 1 }));
      return runs;
    }
    if (tag === 'DEL') return runs; // omit deleted tracked changes on export
    var nf = Object.assign({}, f);
    if (tag === 'STRONG' || tag === 'B') nf.bold = true;
    if (tag === 'EM' || tag === 'I') nf.italics = true;
    if (tag === 'U') nf.underline = true;
    if (tag === 'S' || tag === 'STRIKE') nf.strike = true;
    if (tag === 'CODE') nf.code = true;
    Array.prototype.forEach.call(node.childNodes, function (c) {
      runs = runs.concat(buildDocxRuns(docxLib, c, nf));
    });
    return runs;
  }

  function buildHeaderFooterChildren(docxLib, rawText) {
    var text = String(rawText || '');
    var parts = text.split(/(\{page\}|\{pages\})/gi);
    var children = [];
    parts.forEach(function (part) {
      if (!part) return;
      var low = part.toLowerCase();
      if (low === '{page}') {
        children.push(new docxLib.TextRun({ children: [docxLib.PageNumber.CURRENT] }));
      } else if (low === '{pages}') {
        children.push(new docxLib.TextRun({ children: [docxLib.PageNumber.TOTAL_PAGES] }));
      } else {
        children.push(new docxLib.TextRun({ text: part }));
      }
    });
    if (!children.length) children.push(new docxLib.TextRun({ text: '' }));
    return [new docxLib.Paragraph({ alignment: docxLib.AlignmentType.CENTER, children: children })];
  }

  function exportHtmlDocxFallback() {
    var ed = getEditor();
    var bodyHtml = ed ? ed.innerHTML : '';
    var footer = state.footerText || '';
    if (state.showPageNumbers && !/\{page\}/i.test(footer)) {
      footer = (footer ? footer + ' — ' : '') + 'Page 1 of 1';
    }
    var wrapped =
      '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + escapeHtml(safeExportFilename('')) + '</title>' +
      '<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#0f172a;line-height:1.5;}' +
      'h1{font-size:18pt;}h2{font-size:14pt;}h3{font-size:12pt;}' +
      'blockquote{border-left:3pt solid #94a3b8;padding-left:10pt;color:#334155;font-style:italic;}' +
      'pre{background:#f1f5f9;padding:8pt;font-family:Consolas,monospace;font-size:9.5pt;}' +
      'table{border-collapse:collapse;width:100%;}td,th{border:1px solid #cbd5e1;padding:4pt 6pt;}</style>' +
      '</head><body>' +
      (state.headerText ? '<div style="font-size:9pt;color:#64748b;text-align:center;margin-bottom:12pt;">' + escapeHtml(state.headerText) + '</div>' : '') +
      bodyHtml +
      (footer ? '<div style="font-size:9pt;color:#64748b;text-align:center;margin-top:16pt;">' + escapeHtml(footer.replace(/\{page\}/gi, '1').replace(/\{pages\}/gi, '1')) + '</div>' : '') +
      '</body></html>';
    var blob = new Blob(['\ufeff', wrapped], { type: HTML_DOC_MIME });
    var filename = safeExportFilename('.doc');
    downloadViaPipe(blob, filename, HTML_DOC_MIME);
    showToast('Offline fallback: exported ' + filename + ' (Word-compatible HTML).', 'warn');
    return { mode: 'fallback', filename: filename };
  }

  async function exportDocx() {
    var ed = getEditor();
    if (!ed) {
      showToast('Open a Word document before exporting.', 'warn');
      return { mode: 'aborted' };
    }
    var docxLib = null;
    try {
      if (window.SDSCdn && typeof window.SDSCdn.load === 'function') {
        showToast('Loading DOCX engine…');
        docxLib = await window.SDSCdn.load('docx');
      }
    } catch (err) {
      console.warn('[r1WordPro] CDN docx load failed, using HTML fallback:', err);
      return exportHtmlDocxFallback();
    }
    if (!docxLib || !docxLib.Document || !docxLib.Packer) {
      return exportHtmlDocxFallback();
    }

    try {
      var children = [];
      Array.prototype.forEach.call(ed.childNodes, function (node) {
        if (node.nodeType === 3) {
          var t = (node.nodeValue || '').trim();
          if (t) children.push(new docxLib.Paragraph({ children: [new docxLib.TextRun(t)] }));
          return;
        }
        if (node.nodeType !== 1) return;
        var tag = node.tagName.toUpperCase();
        if (node.id === ID_PREFIX + 'tocBlock') {
          var tocItems = collectHeadings(3);
          children.push(new docxLib.Paragraph({
            heading: docxLib.HeadingLevel.HEADING_2,
            children: [new docxLib.TextRun({ text: 'Table of Contents', bold: true })]
          }));
          tocItems.forEach(function (h) {
            children.push(new docxLib.Paragraph({
              indent: { left: (h.level - 1) * 360 },
              children: [new docxLib.TextRun({ text: h.text })]
            }));
          });
          return;
        }
        if (tag === 'H1' || (node.classList && node.classList.contains('w-title'))) {
          children.push(new docxLib.Paragraph({
            heading: tag === 'H1' ? docxLib.HeadingLevel.HEADING_1 : docxLib.HeadingLevel.TITLE,
            children: buildDocxRuns(docxLib, node)
          }));
        } else if (tag === 'H2') {
          children.push(new docxLib.Paragraph({ heading: docxLib.HeadingLevel.HEADING_2, children: buildDocxRuns(docxLib, node) }));
        } else if (tag === 'H3') {
          children.push(new docxLib.Paragraph({ heading: docxLib.HeadingLevel.HEADING_3, children: buildDocxRuns(docxLib, node) }));
        } else if (tag === 'H4') {
          children.push(new docxLib.Paragraph({ heading: docxLib.HeadingLevel.HEADING_4, children: buildDocxRuns(docxLib, node) }));
        } else if (tag === 'UL' || tag === 'OL') {
          Array.prototype.forEach.call(node.querySelectorAll('li'), function (li, idx) {
            var prefix = tag === 'OL' ? (idx + 1) + '. ' : '• ';
            children.push(new docxLib.Paragraph({
              indent: { left: 360 },
              children: [new docxLib.TextRun(prefix)].concat(buildDocxRuns(docxLib, li))
            }));
          });
        } else if (tag === 'PRE') {
          children.push(new docxLib.Paragraph({
            shading: { fill: 'F1F5F9' },
            children: [new docxLib.TextRun({ text: node.textContent || '', font: 'Consolas', size: 20 })]
          }));
        } else if (tag === 'BLOCKQUOTE') {
          children.push(new docxLib.Paragraph({
            indent: { left: 480 },
            children: buildDocxRuns(docxLib, node, { italics: true })
          }));
        } else if (tag === 'TABLE') {
          var trs = Array.prototype.slice.call(node.querySelectorAll('tr'));
          var rows = trs.map(function (tr) {
            var cells = Array.prototype.slice.call(tr.querySelectorAll('th, td')).map(function (td) {
              return new docxLib.TableCell({
                children: [new docxLib.Paragraph({ children: buildDocxRuns(docxLib, td) })]
              });
            });
            return new docxLib.TableRow({ children: cells });
          });
          if (rows.length) children.push(new docxLib.Table({ rows: rows }));
        } else if (tag === 'HR') {
          children.push(new docxLib.Paragraph({
            border: { bottom: { color: 'CBD5E1', space: 1, style: 'single', size: 6 } },
            children: [new docxLib.TextRun('')]
          }));
        } else {
          children.push(new docxLib.Paragraph({ children: buildDocxRuns(docxLib, node) }));
        }
      });

      if (!children.length) {
        children.push(new docxLib.Paragraph({ children: [new docxLib.TextRun('')] }));
      }

      var footerTpl = state.footerText || '';
      if (state.showPageNumbers && !/\{page\}/i.test(footerTpl)) {
        footerTpl = (footerTpl ? footerTpl + ' — ' : '') + 'Page {page} of {pages}';
      }

      var sectionProps = { titlePage: !!state.differentFirstPage };
      var section = {
        properties: sectionProps,
        headers: {
          default: new docxLib.Header({ children: buildHeaderFooterChildren(docxLib, state.headerText) }),
          first: new docxLib.Header({ children: buildHeaderFooterChildren(docxLib, state.differentFirstPage ? '' : state.headerText) })
        },
        footers: {
          default: new docxLib.Footer({ children: buildHeaderFooterChildren(docxLib, footerTpl) }),
          first: new docxLib.Footer({ children: buildHeaderFooterChildren(docxLib, state.differentFirstPage ? '' : footerTpl) })
        },
        children: children
      };

      var doc = new docxLib.Document({ sections: [section] });
      var blob = await docxLib.Packer.toBlob(doc);
      var filename = safeExportFilename('.docx');
      downloadViaPipe(blob, filename, DOCX_MIME);
      showToast('Exported native ' + filename + '!');
      return { mode: 'docx', filename: filename, size: blob.size };
    } catch (err) {
      console.warn('[r1WordPro] Native docx build failed, using HTML fallback:', err);
      return exportHtmlDocxFallback();
    }
  }

  /* -------------------- 7. Word Pro Modal UI -------------------- */
  function ensureModal() {
    var ov = byId(ID_PREFIX + 'modalOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = ID_PREFIX + 'modalOverlay';
    ov.className = 'hidden';
    ov.innerHTML = [
      '<div id="' + ID_PREFIX + 'modalCard" role="dialog" aria-modal="true" aria-label="Word Pro Tools" style="width:100%;max-width:620px;max-height:90dvh;background:#ffffff;border-radius:14px;border:1px solid #cbd5e1;box-shadow:0 20px 50px rgba(15,23,42,0.28);display:flex;flex-direction:column;overflow:hidden;font-family:Inter,system-ui,sans-serif;">',
      '  <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">',
      '    <div>',
      '      <div style="font-size:15px;font-weight:700;color:#0f172a;">Word Pro Studio</div>',
      '      <div style="font-size:11px;color:#64748b;">Styles, TOC, Headers/Footers, Outline, Review &amp; .docx Export</div>',
      '    </div>',
      '    <button type="button" id="' + ID_PREFIX + 'closeModalBtn" class="r1Word-btn" style="min-width:40px;padding:0 10px;" aria-label="Close">✕</button>',
      '  </div>',
      '  <div id="' + ID_PREFIX + 'tabsBar" style="display:flex;overflow-x:auto;border-bottom:1px solid #e2e8f0;padding:0 12px;gap:4px;background:#ffffff;">',
      '    <button type="button" class="r1Word-tab" data-r1tab="styles">Styles</button>',
      '    <button type="button" class="r1Word-tab" data-r1tab="toc">TOC</button>',
      '    <button type="button" class="r1Word-tab" data-r1tab="headers">Headers &amp; Pages</button>',
      '    <button type="button" class="r1Word-tab" data-r1tab="review">Outline &amp; Review</button>',
      '    <button type="button" class="r1Word-tab" data-r1tab="export">Export .docx</button>',
      '  </div>',
      '  <div id="' + ID_PREFIX + 'modalBody" style="flex:1;overflow-y:auto;padding:16px;"></div>',
      '</div>'
    ].join('');
    document.body.appendChild(ov);

    ov.addEventListener('click', function (e) {
      if (e.target === ov) closeModal();
    });
    byId(ID_PREFIX + 'closeModalBtn').addEventListener('click', closeModal);
    Array.prototype.slice.call(ov.querySelectorAll('[data-r1tab]')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeTab = btn.dataset.r1tab;
        state.resetArmed = false;
        renderModalBody();
      });
    });
    return ov;
  }

  function renderModalBody() {
    var ov = ensureModal();
    Array.prototype.slice.call(ov.querySelectorAll('[data-r1tab]')).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.r1tab === state.activeTab);
    });
    var body = byId(ID_PREFIX + 'modalBody');
    if (!body) return;

    if (state.activeTab === 'styles') {
      var cards = Object.keys(state.styles).map(function (key) {
        var st = state.styles[key];
        var active = key === state.activeStyleKey;
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid ' +
          (active ? '#4f46e5' : '#e2e8f0') + ';border-radius:10px;background:' + (active ? '#eef2ff' : '#ffffff') + ';margin-bottom:8px;">' +
          '  <div style="min-width:0;flex:1;">' +
          '    <div style="font-size:13px;font-weight:700;color:#0f172a;">' + escapeHtml(st.label) +
          '      <span style="font-size:11px;font-weight:500;color:#64748b;">(' + escapeHtml(st.css.fontSize) + ')</span></div>' +
          '    <div style="font-size:12px;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(st.preview) + '</div>' +
          '  </div>' +
          '  <button type="button" class="r1Word-btn r1Word-btn-primary" data-r1-apply-style="' + key + '">Apply</button>' +
          '  <button type="button" class="r1Word-btn" data-r1-update-style="' + key + '" title="Update this style from current editor selection">Match Sel</button>' +
          '</div>'
        );
      }).join('');

      body.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
        '  <select id="' + ID_PREFIX + 'styleSelect" class="r1Word-select">' +
        Object.keys(state.styles).map(function (k) {
          return '<option value="' + k + '"' + (k === state.activeStyleKey ? ' selected' : '') + '>' + escapeHtml(state.styles[k].label) + '</option>';
        }).join('') +
        '  </select>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '    <button type="button" id="' + ID_PREFIX + 'matchSelBtn" class="r1Word-btn">Update Style to Match Selection</button>' +
        '    <button type="button" id="' + ID_PREFIX + 'resetStylesBtn" class="r1Word-btn ' + (state.resetArmed ? 'r1Word-btn-danger' : '') + '">' +
        (state.resetArmed ? 'Tap Again to Reset' : 'Reset') + '</button>' +
        '  </div>' +
        '</div>' + cards;

      byId(ID_PREFIX + 'styleSelect').addEventListener('change', function (e) {
        state.activeStyleKey = e.target.value;
        renderModalBody();
      });
      byId(ID_PREFIX + 'matchSelBtn').addEventListener('click', function () {
        updateStyleFromSelection(state.activeStyleKey);
      });
      byId(ID_PREFIX + 'resetStylesBtn').addEventListener('click', function () {
        if (!state.resetArmed) {
          state.resetArmed = true;
          renderModalBody();
          return;
        }
        resetAllStyles();
      });
      Array.prototype.slice.call(body.querySelectorAll('[data-r1-apply-style]')).forEach(function (b) {
        b.addEventListener('click', function () { applyStyleToSelection(b.dataset.r1ApplyStyle); renderModalBody(); });
      });
      Array.prototype.slice.call(body.querySelectorAll('[data-r1-update-style]')).forEach(function (b) {
        b.addEventListener('click', function () { updateStyleFromSelection(b.dataset.r1UpdateStyle); });
      });
      return;
    }

    if (state.activeTab === 'toc') {
      var headings = collectHeadings(3);
      var listHtml = headings.length
        ? headings.map(function (h) {
            return '<button type="button" class="r1Word-btn" data-r1-jump="' + escapeHtml(h.id) + '" style="width:100%;justify-content:flex-start;margin-bottom:6px;padding-left:' + (10 + (h.level - 1) * 16) + 'px;">' +
              '<span style="font-size:11px;color:#4f46e5;">H' + h.level + '</span> ' + escapeHtml(h.text) + '</button>';
          }).join('')
        : '<p style="font-size:13px;color:#64748b;">No H1–H3 headings detected yet. Apply headings in the Styles tab first.</p>';

      body.innerHTML =
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">' +
        '  <button type="button" id="' + ID_PREFIX + 'insertTocBtn" class="r1Word-btn r1Word-btn-primary">Insert TOC at Top</button>' +
        '  <button type="button" id="' + ID_PREFIX + 'refreshTocBtn" class="r1Word-btn">Refresh TOC</button>' +
        '</div>' +
        '<div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:8px;">Detected Headings (' + headings.length + ')</div>' +
        listHtml;

      byId(ID_PREFIX + 'insertTocBtn').addEventListener('click', function () { insertOrRefreshToc(true); });
      byId(ID_PREFIX + 'refreshTocBtn').addEventListener('click', function () { refreshToc(); });
      Array.prototype.slice.call(body.querySelectorAll('[data-r1-jump]')).forEach(function (b) {
        b.addEventListener('click', function () {
          jumpToHeading(b.dataset.r1Jump);
          closeModal();
        });
      });
      return;
    }

    if (state.activeTab === 'headers') {
      syncHeaderFooterFromDoc();
      body.innerHTML =
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '  <div>' +
        '    <label for="' + ID_PREFIX + 'headerInput" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Header Text</label>' +
        '    <input id="' + ID_PREFIX + 'headerInput" class="r1Word-input" type="text" placeholder="e.g. Project Brief — Confidential" value="' + escapeHtml(state.headerText) + '" />' +
        '  </div>' +
        '  <div>' +
        '    <label for="' + ID_PREFIX + 'footerInput" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">Footer Text (supports {page} and {pages})</label>' +
        '    <input id="' + ID_PREFIX + 'footerInput" class="r1Word-input" type="text" placeholder="Page {page} of {pages}" value="' + escapeHtml(state.footerText) + '" />' +
        '  </div>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '    <button type="button" id="' + ID_PREFIX + 'presetPageXY" class="r1Word-btn">Preset: Page X of Y</button>' +
        '    <button type="button" id="' + ID_PREFIX + 'presetClearHF" class="r1Word-btn">Clear</button>' +
        '  </div>' +
        '  <label style="display:flex;align-items:center;gap:10px;font-size:13px;color:#0f172a;min-height:40px;cursor:pointer;">' +
        '    <input id="' + ID_PREFIX + 'showPageNumsChk" type="checkbox" style="width:18px;height:18px;"' + (state.showPageNumbers ? ' checked' : '') + ' />' +
        '    Include Page Numbers (Page X of Y)' +
        '  </label>' +
        '  <label style="display:flex;align-items:center;gap:10px;font-size:13px;color:#0f172a;min-height:40px;cursor:pointer;">' +
        '    <input id="' + ID_PREFIX + 'diffFirstPageChk" type="checkbox" style="width:18px;height:18px;"' + (state.differentFirstPage ? ' checked' : '') + ' />' +
        '    Different First Page (hide header &amp; footer on page 1)' +
        '  </label>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px;">' +
        '    <button type="button" id="' + ID_PREFIX + 'applyHFBtn" class="r1Word-btn r1Word-btn-primary">Apply Header &amp; Footer</button>' +
        '    <button type="button" id="' + ID_PREFIX + 'printPreviewBtn" class="r1Word-btn">Print / PDF Preview</button>' +
        '  </div>' +
        '</div>';

      byId(ID_PREFIX + 'presetPageXY').addEventListener('click', function () {
        state.footerText = 'Page {page} of {pages}';
        state.showPageNumbers = true;
        renderModalBody();
      });
      byId(ID_PREFIX + 'presetClearHF').addEventListener('click', function () {
        state.headerText = '';
        state.footerText = '';
        state.showPageNumbers = false;
        renderModalBody();
      });
      byId(ID_PREFIX + 'applyHFBtn').addEventListener('click', function () {
        state.headerText = (byId(ID_PREFIX + 'headerInput') || {}).value || '';
        state.footerText = (byId(ID_PREFIX + 'footerInput') || {}).value || '';
        state.showPageNumbers = !!(byId(ID_PREFIX + 'showPageNumsChk') || {}).checked;
        state.differentFirstPage = !!(byId(ID_PREFIX + 'diffFirstPageChk') || {}).checked;
        applyHeaderFooter();
        showToast('Header, footer & print @page CSS updated.');
      });
      byId(ID_PREFIX + 'printPreviewBtn').addEventListener('click', function () {
        applyHeaderFooter();
        try { window.print(); } catch (_) {}
      });
      return;
    }

    if (state.activeTab === 'review') {
      var tc = countTrackChanges();
      var hs = collectHeadings(4);
      body.innerHTML =
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '  <div style="padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">' +
        '    <div>' +
        '      <div style="font-size:13px;font-weight:700;color:#0f172a;">Live Document Outline Drawer</div>' +
        '      <div style="font-size:12px;color:#64748b;">' + hs.length + ' H1–H4 headings live-tracked</div>' +
        '    </div>' +
        '    <button type="button" id="' + ID_PREFIX + 'openOutlineBtn" class="r1Word-btn r1Word-btn-primary">' +
        (state.outlineOpen ? 'Hide Outline Drawer' : 'Open Outline Drawer') + '</button>' +
        '  </div>' +
        '  <div style="padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;">' +
        '    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">Track Changes Helper</div>' +
        '    <div style="font-size:12px;color:#475569;margin-bottom:10px;">' +
        '      Found <strong>' + tc.ins + '</strong> insertion(s) and <strong>' + tc.del + '</strong> deletion(s) in the document.' +
        '    </div>' +
        '    <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '      <button type="button" id="' + ID_PREFIX + 'acceptAllBtn" class="r1Word-btn r1Word-btn-success">Accept All Changes</button>' +
        '      <button type="button" id="' + ID_PREFIX + 'rejectAllBtn" class="r1Word-btn r1Word-btn-danger">Reject All Changes</button>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      byId(ID_PREFIX + 'openOutlineBtn').addEventListener('click', function () {
        toggleOutlineDrawer();
        renderModalBody();
      });
      byId(ID_PREFIX + 'acceptAllBtn').addEventListener('click', acceptAllChanges);
      byId(ID_PREFIX + 'rejectAllBtn').addEventListener('click', rejectAllChanges);
      return;
    }

    if (state.activeTab === 'export') {
      var doc = getActiveDoc();
      body.innerHTML =
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '  <div style="padding:14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">' +
        '    <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:4px;">Native Microsoft Word (.docx) Export</div>' +
        '    <div style="font-size:12px;color:#475569;line-height:1.5;">' +
        '      Exports <strong>' + escapeHtml((doc && doc.title) || 'document') + '</strong> using <code>docx@9.2.0</code> via <code>SDSCdn</code> with headings, lists, tables, blockquotes, code blocks, headers, footers &amp; page numbers. ' +
        '      Automatically falls back to a Word-compatible HTML document if offline.' +
        '    </div>' +
        '  </div>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '    <button type="button" id="' + ID_PREFIX + 'exportDocxBtn" class="r1Word-btn r1Word-btn-primary">Export Native .docx</button>' +
        '    <button type="button" id="' + ID_PREFIX + 'exportFallbackBtn" class="r1Word-btn">Export Offline .doc</button>' +
        '  </div>' +
        '</div>';

      byId(ID_PREFIX + 'exportDocxBtn').addEventListener('click', function () { exportDocx(); });
      byId(ID_PREFIX + 'exportFallbackBtn').addEventListener('click', function () { exportHtmlDocxFallback(); });
    }
  }

  function openModal(tab) {
    if (tab) state.activeTab = tab;
    injectBaseCss();
    applyStyleSheet();
    var ov = ensureModal();
    state.modalOpen = true;
    ov.classList.remove('hidden');
    renderModalBody();
  }

  function closeModal() {
    var ov = byId(ID_PREFIX + 'modalOverlay');
    if (ov) ov.classList.add('hidden');
    state.modalOpen = false;
  }

  /* -------------------- 8. Trigger Mount & Command Registration -------------------- */
  function mountTrigger() {
    injectBaseCss();
    applyStyleSheet();
    syncHeaderFooterFromDoc();
    if (byId(ID_PREFIX + 'openBtn')) return;
    var host = byId('s3WordStatusBar') || byId('s3WordRibbon');
    if (!host) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = ID_PREFIX + 'openBtn';
    btn.textContent = 'Word Pro';
    btn.title = 'Styles, TOC, Headers/Footers, Outline, Track Changes & .docx Export';
    btn.style.cssText =
      'margin-left:6px;padding:2px 10px;border-radius:999px;border:1px solid #c7d2fe;' +
      'background:#eef2ff;color:#3730a3;font-size:11px;font-weight:700;cursor:pointer;min-height:32px;white-space:nowrap;';
    btn.addEventListener('click', function () { openModal(); });
    host.appendChild(btn);

    var ed = getEditor();
    if (ed) wireTocLinks(ed);
  }

  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return;
    window.SDSCmd.registerMany([
      {
        id: 'word.r1.open',
        label: 'Word Pro: Open Tools',
        category: 'Word Pro',
        keywords: 'word pro styles toc header footer outline docx',
        module: 'word',
        run: function () { openModal('styles'); }
      },
      {
        id: 'word.r1.styles',
        label: 'Word Pro: Styles & Headings Inspector',
        category: 'Word Pro',
        keywords: 'styles headings normal title subtitle h1 h2 h3 h4 quote code match selection',
        module: 'word',
        run: function () { openModal('styles'); }
      },
      {
        id: 'word.r1.styleMatchSelection',
        label: 'Word Pro: Update Style to Match Selection',
        category: 'Word Pro',
        keywords: 'update style match selection inspector',
        module: 'word',
        run: function () { return updateStyleFromSelection(state.activeStyleKey); }
      },
      {
        id: 'word.r1.tocInsert',
        label: 'Word Pro: Insert Table of Contents',
        category: 'Word Pro',
        keywords: 'toc table of contents headings insert',
        module: 'word',
        run: function () { return insertOrRefreshToc(true); }
      },
      {
        id: 'word.r1.tocRefresh',
        label: 'Word Pro: Refresh Table of Contents',
        category: 'Word Pro',
        keywords: 'toc table of contents refresh update',
        module: 'word',
        run: function () { return refreshToc(); }
      },
      {
        id: 'word.r1.headersFooters',
        label: 'Word Pro: Headers, Footers & Page Numbers',
        category: 'Word Pro',
        keywords: 'header footer page numbers first page print',
        module: 'word',
        run: function () { openModal('headers'); }
      },
      {
        id: 'word.r1.outlineToggle',
        label: 'Word Pro: Toggle Live Document Outline',
        category: 'Word Pro',
        keywords: 'outline drawer headings navigation',
        module: 'word',
        run: function () { toggleOutlineDrawer(); }
      },
      {
        id: 'word.r1.acceptAllChanges',
        label: 'Word Pro: Track Changes — Accept All',
        category: 'Word Pro',
        keywords: 'track changes accept all revisions ins del',
        module: 'word',
        run: function () { return acceptAllChanges(); }
      },
      {
        id: 'word.r1.rejectAllChanges',
        label: 'Word Pro: Track Changes — Reject All',
        category: 'Word Pro',
        keywords: 'track changes reject all revisions ins del',
        module: 'word',
        run: function () { return rejectAllChanges(); }
      },
      {
        id: 'word.r1.exportDocx',
        label: 'Word Pro: Export Native .docx',
        category: 'Word Pro',
        keywords: 'export docx word microsoft download',
        module: 'word',
        run: function () { return exportDocx(); }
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

  window.__sdsR1WordPro = {
    version: '9.0-r2',
    open: openModal,
    close: closeModal,
    styles: state.styles,
    applyStyle: applyStyleToSelection,
    updateStyleFromSelection: updateStyleFromSelection,
    resetStyles: resetAllStyles,
    insertToc: insertOrRefreshToc,
    refreshToc: refreshToc,
    applyHeaderFooter: applyHeaderFooter,
    toggleOutline: toggleOutlineDrawer,
    acceptAllChanges: acceptAllChanges,
    rejectAllChanges: rejectAllChanges,
    exportDocx: exportDocx,
    exportOfflineDoc: exportHtmlDocxFallback,
    mountTrigger: mountTrigger
  };
})();
;

/* === Wave 2 Parity Upgrade (v9.0-r4): r2_01_word_mailmerge_citations.js === */
;
/* === SDS PDF Studio v9.0-r4 — r2_01_word_mailmerge_citations.js ===
 * Wave 2 Word Pro Features:
 *   1. Mail Merge Engine (CSV paste/upload + Sheet Studio window.__sdsV6S5 pull,
 *      {{Field}} placeholder buttons, record-by-record preview, HTML/ZIP export via JSZip + SDSExport)
 *   2. Footnotes & Endnotes Manager (auto-numbered superscript [1] + synced footer/endnotes block with back-links)
 *   3. Citations & Bibliography Builder (APA 7th, MLA 9th, IEEE, Chicago; Book/Journal/Web;
 *      inline citation insertion + sorted Bibliography generation)
 *   4. Page Setup & Columns (1/2/3 cols, Portrait/Landscape, Normal/Narrow/Wide margins, subtle watermark)
 *
 * Exposes: window.__sdsR2WordAdvanced
 * Commands: window.SDSCmd.registerMany(...) with module: 'word'
 */
(function () {
  'use strict';

  if (window.__sdsR2WordAdvanced) return;

  const LS_CITATIONS_KEY = 'r2Word_citations_v1';
  const LS_PAGESETUP_KEY = 'r2Word_page_setup_v1';
  const MODAL_ID = 'r2Word_modal';
  const STYLE_ID = 'r2Word_styles';
  const PAGE_STYLE_ID = 'r2Word_page_style';
  const TOAST_ID = 'r2Word_toast';
  const FOOTNOTES_BLOCK_ID = 'r2Word_footnotes_block';
  const ENDNOTES_BLOCK_ID = 'r2Word_endnotes_block';
  const BIB_BLOCK_ID = 'r2Word_bibliography_block';

  const DEFAULT_PAGE_SETUP = {
    columns: 1,
    orientation: 'portrait',
    margins: 'normal',
    watermarkText: '',
    watermarkOpacity: 0.08,
    watermarkAngle: -35
  };

  const state = {
    activeTab: 'mailmerge',
    mergeHeaders: [],
    mergeRows: [],
    mergeIdx: 0,
    mergeSourceLabel: 'None loaded',
    citations: loadJson(LS_CITATIONS_KEY, []),
    citationStyle: 'apa',
    pageSetup: Object.assign({}, DEFAULT_PAGE_SETUP, loadJson(LS_PAGESETUP_KEY, {})),
    editingCitationId: null,
    pendingDeleteCitId: null,
    toastTimer: null,
    savedRange: null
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

  function sanitizeFilename(name, fallback) {
    const clean = String(name || fallback || 'document')
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')
      .trim()
      .slice(0, 80);
    return clean || (fallback || 'document');
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function getEditor() {
    return byId('s3WordEditor');
  }

  function notifyEditorChanged(ed) {
    if (!ed) return;
    try {
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {}
  }

  function downloadBlob(data, filename, mime) {
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      return window.SDSExport.download(data, filename, mime);
    }
    const blob = data instanceof Blob ? data : new Blob([String(data || '')], { type: mime || 'text/plain;charset=utf-8' });
    if (!blob.size) return false;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sanitizeFilename(filename, 'export.bin');
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { a.remove(); } catch (_) {} }, 1500);
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 45000);
    return true;
  }

  function showToast(msg, isError) {
    ensureStyles();
    let el = byId(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.className = 'r2Word_toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = String(msg || '');
    el.classList.toggle('r2Word_toast_err', !!isError);
    el.classList.add('r2Word_show');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.classList.remove('r2Word_show');
    }, 3200);
  }

  function captureSelection() {
    const ed = getEditor();
    if (!ed) return;
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (ed.contains(range.commonAncestorContainer)) {
          state.savedRange = range.cloneRange();
        }
      }
    } catch (_) {}
  }

  function insertHtmlAtCursor(html) {
    const ed = getEditor();
    if (!ed) {
      showToast('Word editor (#s3WordEditor) not found in view.', true);
      return false;
    }
    ed.focus();
    let inserted = false;
    try {
      const sel = window.getSelection();
      if (state.savedRange && ed.contains(state.savedRange.commonAncestorContainer)) {
        sel.removeAllRanges();
        sel.addRange(state.savedRange);
      }
      if (sel && sel.rangeCount > 0 && ed.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const tpl = document.createElement('template');
        tpl.innerHTML = html;
        const frag = tpl.content;
        const lastNode = frag.lastChild;
        range.insertNode(frag);
        if (lastNode) {
          const next = document.createRange();
          next.setStartAfter(lastNode);
          next.collapse(true);
          sel.removeAllRanges();
          sel.addRange(next);
          state.savedRange = next.cloneRange();
        }
        inserted = true;
      }
    } catch (_) {}
    if (!inserted) {
      ed.insertAdjacentHTML('beforeend', html);
    }
    notifyEditorChanged(ed);
    return true;
  }

  function insertTextAtCursor(text) {
    return insertHtmlAtCursor(escHtml(text));
  }

  function uid(prefix) {
    return (prefix || 'r2w') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  /* -------------------- Styles -------------------- */

  function ensureStyles() {
    if (byId(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 98000;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 12px;
        background: rgba(15, 23, 42, 0.72);
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      #${MODAL_ID}.r2Word_open {
        display: flex;
      }
      #${MODAL_ID} * {
        box-sizing: border-box;
      }
      .r2Word_dialog {
        width: min(920px, 100%);
        max-height: calc(100dvh - 24px);
        background: #ffffff;
        color: #0f172a;
        border-radius: 14px;
        border: 1px solid #cbd5e1;
        box-shadow: 0 24px 60px rgba(2, 6, 23, 0.35);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .r2Word_header {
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
      .r2Word_title {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .r2Word_subtitle {
        margin: 2px 0 0;
        font-size: 12px;
        color: #94a3b8;
      }
      .r2Word_close {
        min-width: 40px;
        min-height: 40px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #f8fafc;
        border-radius: 8px;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .r2Word_close:hover { background: #334155; }
      .r2Word_tabs {
        display: flex;
        gap: 6px;
        padding: 8px 12px;
        background: #f1f5f9;
        border-bottom: 1px solid #e2e8f0;
        overflow-x: auto;
        flex-shrink: 0;
      }
      .r2Word_tab {
        min-height: 40px;
        padding: 0 14px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: #334155;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .r2Word_tab:hover { background: #e2e8f0; }
      .r2Word_tab.r2Word_active {
        background: #ffffff;
        color: #1d4ed8;
        border-color: #cbd5e1;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }
      .r2Word_body {
        padding: 16px;
        overflow-y: auto;
        flex: 1 1 auto;
      }
      .r2Word_panel { display: none; }
      .r2Word_panel.r2Word_active { display: block; }
      .r2Word_section {
        margin-bottom: 14px;
        padding: 12px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #f8fafc;
      }
      .r2Word_section_title {
        margin: 0 0 8px;
        font-size: 13px;
        font-weight: 700;
        color: #1e293b;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .r2Word_row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .r2Word_grid2 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px;
      }
      .r2Word_field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .r2Word_label {
        font-size: 12px;
        font-weight: 600;
        color: #334155;
      }
      .r2Word_input,
      .r2Word_textarea,
      .r2Word_select {
        width: 100%;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        padding: 8px 10px;
        font-family: inherit;
      }
      .r2Word_input,
      .r2Word_textarea {
        font-size: 14px;
        min-height: 40px;
      }
      .r2Word_select {
        font-size: 13px;
        min-height: 40px;
        max-height: 44px;
      }
      .r2Word_textarea {
        min-height: 88px;
        resize: vertical;
        line-height: 1.45;
      }
      .r2Word_btn {
        min-height: 40px;
        padding: 0 14px;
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
        white-space: nowrap;
      }
      .r2Word_btn:hover { background: #f1f5f9; }
      .r2Word_btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .r2Word_btn_primary {
        background: #1d4ed8;
        border-color: #1d4ed8;
        color: #ffffff;
      }
      .r2Word_btn_primary:hover { background: #1e40af; }
      .r2Word_btn_success {
        background: #047857;
        border-color: #047857;
        color: #ffffff;
      }
      .r2Word_btn_success:hover { background: #065f46; }
      .r2Word_btn_danger {
        background: #ffffff;
        border-color: #fca5a5;
        color: #b91c1c;
      }
      .r2Word_btn_danger:hover { background: #fef2f2; }
      .r2Word_chip {
        min-height: 40px;
        padding: 0 12px;
        border: 1px solid #bfdbfe;
        background: #eff6ff;
        color: #1e40af;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        cursor: pointer;
      }
      .r2Word_chip:hover { background: #dbeafe; }
      .r2Word_preview {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        padding: 12px 14px;
        max-height: 240px;
        overflow-y: auto;
        font-size: 13px;
        line-height: 1.5;
        color: #0f172a;
      }
      .r2Word_list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: 260px;
        overflow-y: auto;
      }
      .r2Word_item {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #ffffff;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .r2Word_item_head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }
      .r2Word_muted {
        font-size: 12px;
        color: #64748b;
      }
      .r2Word_badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: #e2e8f0;
        color: #1e293b;
        text-transform: uppercase;
      }
      .r2Word_file_input {
        position: absolute;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
      }
      .r2Word_toast {
        position: fixed;
        bottom: 18px;
        left: 50%;
        transform: translateX(-50%) translateY(16px);
        z-index: 98500;
        background: #0f172a;
        color: #f8fafc;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        box-shadow: 0 12px 30px rgba(2, 6, 23, 0.35);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
        max-width: min(92vw, 480px);
        text-align: center;
      }
      .r2Word_toast.r2Word_toast_err { background: #991b1b; }
      .r2Word_toast.r2Word_show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .r2Word_seg {
        display: inline-flex;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        overflow: hidden;
        background: #ffffff;
      }
      .r2Word_seg button {
        min-height: 40px;
        min-width: 56px;
        padding: 0 12px;
        border: none;
        border-right: 1px solid #cbd5e1;
        background: transparent;
        color: #334155;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .r2Word_seg button:last-child { border-right: none; }
      .r2Word_seg button.r2Word_active {
        background: #1d4ed8;
        color: #ffffff;
      }
      .r2Word_footer_bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 16px;
        border-top: 1px solid #e2e8f0;
        background: #f8fafc;
        flex-shrink: 0;
        flex-wrap: wrap;
      }
      .r2Word_note_sup a {
        color: #1d4ed8;
        text-decoration: none;
        font-weight: 700;
        padding: 0 1px;
      }
      .r2Word_notes_block,
      .r2Word_bib_block {
        margin-top: 24px;
        padding-top: 10px;
        border-top: 1px solid #cbd5e1;
        font-size: 0.92em;
        line-height: 1.5;
      }
      .r2Word_notes_block h4,
      .r2Word_bib_block h3 {
        margin: 0 0 8px;
        font-size: 1em;
      }
      .r2Word_notes_block ol {
        margin: 0;
        padding-left: 20px;
      }
      .r2Word_bib_entry {
        padding-left: 24px;
        text-indent: -24px;
        margin: 0 0 8px;
      }
      @media (max-width: 600px) {
        .r2Word_dialog { max-height: calc(100dvh - 12px); border-radius: 10px; }
        .r2Word_body { padding: 12px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* -------------------- 1. Mail Merge Engine -------------------- */

  function parseCsv(text) {
    const src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    if (field !== '' || row.length > 0) {
      row.push(field);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
    }
    if (!rows.length) return { headers: [], records: [] };

    const headers = rows[0].map((h, i) => String(h || '').trim() || ('Column' + (i + 1)));
    const records = rows.slice(1).map((r) => {
      const rec = {};
      headers.forEach((h, i) => { rec[h] = r[i] != null ? String(r[i]) : ''; });
      return rec;
    });
    return { headers, records };
  }

  function loadSheetData() {
    const s5 = window.__sdsV6S5;
    const sh = s5 && typeof s5.activeSheet === 'function' ? s5.activeSheet() : null;
    if (!sh || !sh.cells || !Object.keys(sh.cells).length) {
      showToast('Sheet Studio is empty or not loaded yet.', true);
      return false;
    }
    try {
      if (typeof s5.recalcAndRender === 'function') s5.recalcAndRender(); else if (typeof s5.evaluateWorkbook === 'function') s5.evaluateWorkbook();
    } catch (_) {}
    const st = typeof s5.getState === 'function' ? s5.getState() : {};
    const comp = (st.computed && st.computed[sh.id]) || {};
    const fmtVal = (k) => {
      const raw = Object.prototype.hasOwnProperty.call(comp, k) ? comp[k] : sh.cells[k];
      if (raw == null) return '';
      if (typeof s5.formatDisplayVal === 'function' && sh.formats && sh.formats[k]) {
        try { return String(s5.formatDisplayVal(raw, sh.formats[k])); } catch (_) {}
      }
      return String(raw);
    };
    let maxR = 0;
    let maxC = 0;
    Object.keys(sh.cells).forEach((k) => {
      const parts = k.split(',');
      const r = Number(parts[0]);
      const c = Number(parts[1]);
      if (Number.isFinite(r) && r > maxR) maxR = r;
      if (Number.isFinite(c) && c > maxC) maxC = c;
    });
    const headers = [];
    for (let c = 0; c <= maxC; c++) {
      headers.push(fmtVal('0,' + c).trim() || ('Col' + (c + 1)));
    }
    const rows = [];
    for (let r = 1; r <= maxR; r++) {
      if (window.__sdsV6S6 && typeof window.__sdsV6S6.isRowHidden === 'function') {
        try { if (window.__sdsV6S6.isRowHidden(sh, r)) continue; } catch (_) {}
      }
      const rec = {};
      let nonEmpty = false;
      for (let c = 0; c <= maxC; c++) {
        const val = fmtVal(r + ',' + c);
        if (val !== '') nonEmpty = true;
        rec[headers[c]] = val;
      }
      if (nonEmpty) rows.push(rec);
    }
    if (!rows.length) {
      showToast('No data rows found below header row in Sheet Studio.', true);
      return false;
    }
    state.mergeHeaders = headers;
    state.mergeRows = rows;
    state.mergeIdx = 0;
    state.mergeSourceLabel = 'Sheet Studio (' + (sh.name || 'Active Sheet') + ', ' + rows.length + ' rows)';
    renderMergeUI();
    showToast('Pulled ' + rows.length + ' records from Sheet Studio.');
    return true;
  }

  function renderMergeTemplateHtml(rawHtml, record) {
    if (!record) return rawHtml;
    const lookup = {};
    Object.keys(record).forEach((k) => {
      lookup[k.trim().toLowerCase()] = record[k];
    });
    return String(rawHtml || '').replace(/\{\{\s*([^}]+?)\s*\}\}/g, (match, field) => {
      const key = String(field || '').trim();
      if (Object.prototype.hasOwnProperty.call(record, key)) {
        return escHtml(record[key]);
      }
      const low = key.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(lookup, low)) {
        return escHtml(lookup[low]);
      }
      return match;
    });
  }

  function buildExportDocumentHtml(bodyHtml, title) {
    const cfg = state.pageSetup;
    const marginMap = { narrow: '0.5in', normal: '1in', wide: '1.25in' };
    const pad = marginMap[cfg.margins] || '1in';
    const orient = cfg.orientation === 'landscape' ? 'landscape' : 'portrait';
    const wm = cfg.watermarkText
      ? 'body::before{content:"' + escHtml(cfg.watermarkText).replace(/"/g, '\\"') + '";position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:700;color:rgba(15,23,42,' + Number(cfg.watermarkOpacity || 0.08).toFixed(2) + ');transform:rotate(' + Number(cfg.watermarkAngle || -35) + 'deg);pointer-events:none;z-index:0;}'
      : '';
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>' + escHtml(title || 'Merged Document') + '</title>\n<style>\n@page{size:' + orient + ';margin:' + pad + ';}\nbody{font-family:Georgia,"Times New Roman",serif;color:#0f172a;line-height:1.55;margin:0;padding:' + pad + ';}\n.r2w_doc{position:relative;z-index:1;column-count:' + Number(cfg.columns || 1) + ';column-gap:28px;}\n.r2Word_notes_block,.r2Word_bib_block{margin-top:24px;padding-top:10px;border-top:1px solid #cbd5e1;font-size:0.92em;}\n.r2Word_bib_entry{padding-left:24px;text-indent:-24px;margin:0 0 8px;}\n' + wm + '\n</style>\n</head>\n<body>\n<div class="r2w_doc">\n' + bodyHtml + '\n</div>\n</body>\n</html>';
  }

  function insertPlaceholder(field) {
    const token = '{{' + String(field || '').trim() + '}}';
    if (!token || token === '{{}}') return;
    if (insertTextAtCursor(token)) {
      showToast('Inserted ' + token);
    }
  }

  function exportSingleMergedHtml() {
    if (!state.mergeRows.length) {
      showToast('Load CSV or Sheet Studio records first.', true);
      return;
    }
    const ed = getEditor();
    const tpl = ed ? ed.innerHTML : '';
    const idx = Math.max(0, Math.min(state.mergeIdx, state.mergeRows.length - 1));
    const rec = state.mergeRows[idx];
    const merged = renderMergeTemplateHtml(tpl, rec);
    const fname = sanitizeFilename('merged_record_' + (idx + 1), 'merged_record') + '.html';
    downloadBlob(buildExportDocumentHtml(merged, 'Merged Record ' + (idx + 1)), fname, 'text/html;charset=utf-8');
    showToast('Downloaded ' + fname);
  }

  async function exportAllMergedZip() {
    if (!state.mergeRows.length) {
      showToast('Load CSV or Sheet Studio records first.', true);
      return;
    }
    const ed = getEditor();
    const tpl = ed ? ed.innerHTML : '';
    const firstCol = state.mergeHeaders[0];

    if (typeof window.JSZip === 'function') {
      try {
        const zip = new window.JSZip();
        state.mergeRows.forEach((rec, i) => {
          const merged = renderMergeTemplateHtml(tpl, rec);
          const hint = firstCol && rec[firstCol] ? '_' + sanitizeFilename(rec[firstCol], 'row') : '';
          const fname = String(i + 1).padStart(3, '0') + hint + '.html';
          zip.file(fname, buildExportDocumentHtml(merged, 'Merged Record ' + (i + 1)));
        });
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, 'mail_merge_batch.zip', 'application/zip');
        showToast('Exported ' + state.mergeRows.length + ' HTML files in mail_merge_batch.zip');
        return;
      } catch (err) {
        showToast('ZIP export failed: ' + (err && err.message ? err.message : 'error'), true);
        return;
      }
    }

    // Fallback when JSZip is unavailable: single combined HTML with print page breaks
    const sections = state.mergeRows.map((rec, i) => {
      const merged = renderMergeTemplateHtml(tpl, rec);
      const brk = i > 0 ? ' style="page-break-before:always;break-before:page;border-top:2px dashed #cbd5e1;padding-top:24px;margin-top:24px;"' : '';
      return '<section' + brk + '>' + merged + '</section>';
    }).join('\n');
    downloadBlob(buildExportDocumentHtml(sections, 'Mail Merge Combined'), 'mail_merge_combined.html', 'text/html;charset=utf-8');
    showToast('JSZip unavailable — exported combined HTML file instead.');
  }

  function renderMergeUI() {
    const statusEl = byId('r2Word_merge_status');
    const chipsEl = byId('r2Word_merge_chips');
    const selectEl = byId('r2Word_merge_record_sel');
    const previewEl = byId('r2Word_merge_preview');
    const prevBtn = byId('r2Word_merge_prev');
    const nextBtn = byId('r2Word_merge_next');
    const singleBtn = byId('r2Word_merge_export_one');
    const zipBtn = byId('r2Word_merge_export_zip');
    if (!statusEl || !chipsEl || !selectEl || !previewEl) return;

    statusEl.textContent = state.mergeRows.length
      ? state.mergeSourceLabel + ' — ' + state.mergeHeaders.length + ' fields'
      : 'No records loaded yet.';

    chipsEl.innerHTML = state.mergeHeaders.length
      ? state.mergeHeaders.map((h) => '<button type="button" class="r2Word_chip" data-r2w-ph="' + escHtml(h) + '">{{' + escHtml(h) + '}}</button>').join('')
      : '<span class="r2Word_muted">Placeholder buttons will appear here after loading data.</span>';

    if (!state.mergeRows.length) {
      selectEl.innerHTML = '<option value="0">No records</option>';
      selectEl.disabled = true;
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (singleBtn) singleBtn.disabled = true;
      if (zipBtn) zipBtn.disabled = true;
      previewEl.innerHTML = '<span class="r2Word_muted">Paste CSV, upload a .csv file, or pull from Sheet Studio to preview merged output.</span>';
      return;
    }

    state.mergeIdx = Math.max(0, Math.min(state.mergeIdx, state.mergeRows.length - 1));
    selectEl.disabled = false;
    selectEl.innerHTML = state.mergeRows.map((rec, i) => {
      const labelKey = state.mergeHeaders[0];
      const labelVal = labelKey && rec[labelKey] ? ' — ' + rec[labelKey].slice(0, 32) : '';
      return '<option value="' + i + '"' + (i === state.mergeIdx ? ' selected' : '') + '>Record ' + (i + 1) + ' / ' + state.mergeRows.length + escHtml(labelVal) + '</option>';
    }).join('');
    if (prevBtn) prevBtn.disabled = state.mergeIdx <= 0;
    if (nextBtn) nextBtn.disabled = state.mergeIdx >= state.mergeRows.length - 1;
    if (singleBtn) singleBtn.disabled = false;
    if (zipBtn) zipBtn.disabled = false;

    const ed = getEditor();
    const tpl = ed ? ed.innerHTML : '<p><em>Open Word editor to preview template fields.</em></p>';
    const mergedRaw = renderMergeTemplateHtml(tpl, state.mergeRows[state.mergeIdx]);
    const mergedClean = (window.__sdsSanitizeWordHtml ? window.__sdsSanitizeWordHtml(mergedRaw) : mergedRaw).replace(/\sid="[^"]*"/gi, '');
    previewEl.innerHTML = mergedClean;
  }

  /* -------------------- 2. Footnotes & Endnotes Manager -------------------- */

  function getNotesData(kind) {
    const ed = getEditor();
    if (!ed) return [];
    const selector = kind === 'endnote' ? 'sup.r2Word_note_sup[data-r2w-note-kind="endnote"]' : 'sup.r2Word_note_sup[data-r2w-note-kind="footnote"]';
    const refs = Array.from(ed.querySelectorAll(selector));
    const blockId = kind === 'endnote' ? ENDNOTES_BLOCK_ID : FOOTNOTES_BLOCK_ID;
    const block = byId(blockId);
    return refs.map((sup, i) => {
      const noteId = sup.getAttribute('data-r2w-note-id') || uid('n');
      let text = sup.getAttribute('data-r2w-note-text') || '';
      if (!text && block) {
        const li = block.querySelector('li[data-r2w-note-id="' + noteId + '"]');
        if (li) {
          const span = li.querySelector('.r2Word_note_text');
          text = span ? span.textContent : '';
        }
      }
      return { index: i + 1, id: noteId, kind: kind, text: text, el: sup };
    });
  }

  function syncNotes() {
    const ed = getEditor();
    if (!ed) return { footnotes: 0, endnotes: 0 };
    const counts = { footnotes: 0, endnotes: 0 };

    ['footnote', 'endnote'].forEach((kind) => {
      const notes = getNotesData(kind);
      const blockId = kind === 'endnote' ? ENDNOTES_BLOCK_ID : FOOTNOTES_BLOCK_ID;
      const existing = byId(blockId);
      if (notes.length === 0) {
        if (existing) existing.remove();
        return;
      }
      counts[kind === 'endnote' ? 'endnotes' : 'footnotes'] = notes.length;
      const prefix = kind === 'endnote' ? 'en' : 'fn';

      notes.forEach((n, idx) => {
        const num = idx + 1;
        n.el.setAttribute('data-r2w-note-id', n.id);
        n.el.setAttribute('data-r2w-note-text', n.text);
        n.el.id = 'r2Word_ref_' + prefix + '_' + n.id;
        n.el.innerHTML = '<a href="#r2Word_note_' + prefix + '_' + n.id + '" title="' + escHtml(n.text) + '">[' + num + ']</a>';
      });

      const heading = kind === 'endnote' ? 'Endnotes' : 'Footnotes';
      const listHtml = notes.map((n, idx) => {
        const num = idx + 1;
        return '<li id="r2Word_note_' + prefix + '_' + n.id + '" data-r2w-note-id="' + escHtml(n.id) + '">' +
          '<span class="r2Word_note_text">' + escHtml(n.text) + '</span> ' +
          '<a href="#r2Word_ref_' + prefix + '_' + n.id + '" class="r2Word_backlink" title="Back to reference ' + num + '" style="text-decoration:none;color:#1d4ed8;">&#8617;</a>' +
          '</li>';
      }).join('');

      let block = existing;
      if (!block) {
        block = document.createElement('section');
        block.id = blockId;
        block.className = 'r2Word_notes_block';
        block.setAttribute('contenteditable', 'false');
        ed.appendChild(block);
      }
      block.innerHTML = '<h4>' + heading + '</h4><ol>' + listHtml + '</ol>';
    });

    notifyEditorChanged(ed);
    renderNotesUI();
    return counts;
  }

  function insertFootnote(text, kind) {
    const clean = String(text || '').trim();
    if (!clean) {
      showToast('Enter note text first.', true);
      return false;
    }
    const k = kind === 'endnote' ? 'endnote' : 'footnote';
    const prefix = k === 'endnote' ? 'en' : 'fn';
    const noteId = uid(prefix);
    const existingCount = getNotesData(k).length;
    const html = '<sup class="r2Word_note_sup" contenteditable="false" id="r2Word_ref_' + prefix + '_' + noteId + '" data-r2w-note-id="' + escHtml(noteId) + '" data-r2w-note-kind="' + k + '" data-r2w-note-text="' + escHtml(clean) + '"><a href="#r2Word_note_' + prefix + '_' + noteId + '">[' + (existingCount + 1) + ']</a></sup>';
    if (!insertHtmlAtCursor(html)) return false;
    syncNotes();
    showToast('Inserted ' + k + ' [' + (existingCount + 1) + '] and synced block.');
    return true;
  }

  function deleteNote(noteId, kind) {
    const ed = getEditor();
    if (!ed) return;
    const sup = ed.querySelector('sup.r2Word_note_sup[data-r2w-note-id="' + noteId + '"][data-r2w-note-kind="' + kind + '"]');
    if (sup) sup.remove();
    syncNotes();
    showToast('Removed ' + kind + ' and re-numbered remaining notes.');
  }

  function renderNotesUI() {
    const listEl = byId('r2Word_notes_list');
    if (!listEl) return;
    const fns = getNotesData('footnote');
    const ens = getNotesData('endnote');
    const all = fns.concat(ens);
    if (!all.length) {
      listEl.innerHTML = '<div class="r2Word_muted">No footnotes or endnotes in the current document yet.</div>';
      return;
    }
    listEl.innerHTML = all.map((n) => {
      return '<div class="r2Word_item">' +
        '<div class="r2Word_item_head">' +
        '<div><span class="r2Word_badge">' + escHtml(n.kind) + ' [' + n.index + ']</span></div>' +
        '<div class="r2Word_row">' +
        '<button type="button" class="r2Word_btn r2Word_btn_danger" data-r2w-del-note="' + escHtml(n.id) + '" data-r2w-del-kind="' + escHtml(n.kind) + '">Remove</button>' +
        '</div>' +
        '</div>' +
        '<div style="font-size:13px;line-height:1.45;">' + escHtml(n.text) + '</div>' +
        '</div>';
    }).join('');
  }

  /* -------------------- 3. Citations & Bibliography Builder -------------------- */

  function splitAuthors(raw) {
    return String(raw || '')
      .split(/\s*;\s*|\s+and\s+/i)
      .map((a) => a.trim())
      .filter(Boolean);
  }

  function parseAuthorParts(name) {
    const clean = String(name || '').trim();
    if (!clean) return { last: '', first: '' };
    if (clean.includes(',')) {
      const idx = clean.indexOf(',');
      return { last: clean.slice(0, idx).trim(), first: clean.slice(idx + 1).trim() };
    }
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return { last: parts[0], first: '' };
    return { last: parts[parts.length - 1], first: parts.slice(0, -1).join(' ') };
  }

  function initials(first) {
    return String(first || '')
      .split(/[\s.-]+/)
      .filter(Boolean)
      .map((p) => p[0].toUpperCase() + '.')
      .join(' ');
  }

  function formatAuthorsForStyle(raw, style) {
    const list = splitAuthors(raw).map(parseAuthorParts);
    if (!list.length) return '';
    if (style === 'apa') {
      const formatted = list.map((a) => a.first ? a.last + ', ' + initials(a.first) : a.last);
      if (formatted.length === 1) return formatted[0];
      if (formatted.length === 2) return formatted[0] + ', & ' + formatted[1];
      return formatted.slice(0, -1).join(', ') + ', & ' + formatted[formatted.length - 1];
    }
    if (style === 'mla') {
      const first = list[0].first ? list[0].last + ', ' + list[0].first : list[0].last;
      if (list.length === 1) return first + '.';
      if (list.length === 2) {
        const second = list[1].first ? list[1].first + ' ' + list[1].last : list[1].last;
        return first + ', and ' + second + '.';
      }
      return first + ', et al.';
    }
    if (style === 'ieee') {
      const formatted = list.map((a) => a.first ? initials(a.first) + ' ' + a.last : a.last);
      if (formatted.length === 1) return formatted[0];
      if (formatted.length === 2) return formatted[0] + ' and ' + formatted[1];
      return formatted.slice(0, -1).join(', ') + ', and ' + formatted[formatted.length - 1];
    }
    // Chicago
    const firstC = list[0].first ? list[0].last + ', ' + list[0].first : list[0].last;
    if (list.length === 1) return firstC + '.';
    if (list.length === 2) {
      const secondC = list[1].first ? list[1].first + ' ' + list[1].last : list[1].last;
      return firstC + ', and ' + secondC + '.';
    }
    const rest = list.slice(1, -1).map((a) => (a.first ? a.first + ' ' : '') + a.last);
    const lastC = list[list.length - 1];
    const lastStr = (lastC.first ? lastC.first + ' ' : '') + lastC.last;
    return [firstC].concat(rest).join(', ') + ', and ' + lastStr + '.';
  }

  function formatCitation(src, style) {
    const s = style || state.citationStyle || 'apa';
    const type = src.type || 'book';
    const auth = formatAuthorsForStyle(src.authors, s);
    const year = String(src.year || 'n.d.').trim();
    const title = String(src.title || 'Untitled').trim();
    const cont = String(src.container || '').trim();
    const vol = String(src.volume || '').trim();
    const iss = String(src.issue || '').trim();
    const pages = String(src.pages || '').trim();
    const url = String(src.url || '').trim();
    const acc = String(src.accessDate || '').trim();

    if (s === 'apa') {
      const a = auth ? auth + ' ' : '';
      if (type === 'journal') {
        const vi = vol ? '<em>' + escHtml(vol) + '</em>' + (iss ? '(' + escHtml(iss) + ')' : '') : '';
        return a + '(' + escHtml(year) + '). ' + escHtml(title) + '. ' +
          (cont ? '<em>' + escHtml(cont) + '</em>' : '') +
          (vi ? ', ' + vi : '') +
          (pages ? ', ' + escHtml(pages) : '') + '.' +
          (url ? ' ' + escHtml(url) : '');
      }
      if (type === 'web') {
        return a + '(' + escHtml(year) + '). <em>' + escHtml(title) + '</em>. ' +
          (cont ? escHtml(cont) + '. ' : '') +
          (url ? escHtml(url) : '');
      }
      return a + '(' + escHtml(year) + '). <em>' + escHtml(title) + '</em>.' +
        (cont ? ' ' + escHtml(cont) + '.' : '') +
        (url ? ' ' + escHtml(url) : '');
    }

    if (s === 'mla') {
      const a = auth ? auth + ' ' : '';
      if (type === 'journal') {
        return a + '&ldquo;' + escHtml(title) + '.&rdquo; ' +
          (cont ? '<em>' + escHtml(cont) + '</em>, ' : '') +
          (vol ? 'vol. ' + escHtml(vol) + ', ' : '') +
          (iss ? 'no. ' + escHtml(iss) + ', ' : '') +
          escHtml(year) +
          (pages ? ', pp. ' + escHtml(pages) : '') + '.' +
          (url ? ' ' + escHtml(url) + '.' : '');
      }
      if (type === 'web') {
        return a + '&ldquo;' + escHtml(title) + '.&rdquo; ' +
          (cont ? '<em>' + escHtml(cont) + '</em>, ' : '') +
          escHtml(year) +
          (url ? ', ' + escHtml(url) : '') +
          (acc ? '. Accessed ' + escHtml(acc) : '') + '.';
      }
      return a + '<em>' + escHtml(title) + '</em>. ' +
        (cont ? escHtml(cont) + ', ' : '') + escHtml(year) + '.';
    }

    if (s === 'ieee') {
      const a = auth ? auth + ', ' : '';
      if (type === 'journal') {
        return a + '&ldquo;' + escHtml(title) + ',&rdquo; ' +
          (cont ? '<em>' + escHtml(cont) + '</em>, ' : '') +
          (vol ? 'vol. ' + escHtml(vol) + ', ' : '') +
          (iss ? 'no. ' + escHtml(iss) + ', ' : '') +
          (pages ? 'pp. ' + escHtml(pages) + ', ' : '') +
          escHtml(year) + '.' +
          (url ? ' [Online]. Available: ' + escHtml(url) : '');
      }
      if (type === 'web') {
        return a + '&ldquo;' + escHtml(title) + ',&rdquo; ' +
          (cont ? '<em>' + escHtml(cont) + '</em>, ' : '') +
          escHtml(year) + '.' +
          (url ? ' [Online]. Available: ' + escHtml(url) + '.' : '') +
          (acc ? ' [Accessed: ' + escHtml(acc) + '].' : '');
      }
      return a + '<em>' + escHtml(title) + '</em>. ' +
        (cont ? escHtml(cont) + ', ' : '') + escHtml(year) + '.';
    }

    // Chicago (Notes & Bibliography style)
    const a = auth ? auth + ' ' : '';
    if (type === 'journal') {
      return a + '&ldquo;' + escHtml(title) + '.&rdquo; ' +
        (cont ? '<em>' + escHtml(cont) + '</em> ' : '') +
        (vol ? escHtml(vol) : '') +
        (iss ? ', no. ' + escHtml(iss) : '') +
        ' (' + escHtml(year) + ')' +
        (pages ? ': ' + escHtml(pages) : '') + '.' +
        (url ? ' ' + escHtml(url) + '.' : '');
    }
    if (type === 'web') {
      return a + '&ldquo;' + escHtml(title) + '.&rdquo; ' +
        (cont ? escHtml(cont) + '. ' : '') +
        (acc ? 'Accessed ' + escHtml(acc) + '. ' : '') +
        (url ? escHtml(url) + '.' : '');
    }
    return a + '<em>' + escHtml(title) + '</em>. ' +
      (cont ? escHtml(cont) + ', ' : '') + escHtml(year) + '.';
  }

  function formatInlineCitation(src, style, index) {
    const s = style || state.citationStyle || 'apa';
    if (s === 'ieee') return '[' + (index || 1) + ']';
    const list = splitAuthors(src.authors).map(parseAuthorParts);
    let authorLabel = src.title ? String(src.title).slice(0, 20) : 'Anon';
    if (list.length === 1) authorLabel = list[0].last;
    else if (list.length === 2) authorLabel = list[0].last + (s === 'apa' ? ' & ' : ' and ') + list[1].last;
    else if (list.length > 2) authorLabel = list[0].last + ' et al.';
    const year = String(src.year || 'n.d.').trim();
    if (s === 'mla') return '(' + authorLabel + (src.pages ? ' ' + src.pages : '') + ')';
    if (s === 'chicago') return '(' + authorLabel + ' ' + year + (src.pages ? ', ' + src.pages : '') + ')';
    return '(' + authorLabel + ', ' + year + ')';
  }

  function getSortedCitations(style) {
    const copy = state.citations.slice();
    if (style === 'ieee') return copy;
    return copy.sort((a, b) => {
      const ka = (a.authors || a.title || '').toLowerCase();
      const kb = (b.authors || b.title || '').toLowerCase();
      if (ka < kb) return -1;
      if (ka > kb) return 1;
      return String(a.year || '').localeCompare(String(b.year || ''));
    });
  }

  function insertBibliography(style) {
    const ed = getEditor();
    if (!ed) {
      showToast('Word editor (#s3WordEditor) not found.', true);
      return false;
    }
    const s = style || state.citationStyle || 'apa';
    const sorted = getSortedCitations(s);
    if (!sorted.length) {
      showToast('Add at least one citation source first.', true);
      return false;
    }
    const labelMap = { apa: 'References', mla: 'Works Cited', ieee: 'References', chicago: 'Bibliography' };
    const entriesHtml = sorted.map((src, i) => {
      const prefix = s === 'ieee' ? '[' + (i + 1) + '] ' : '';
      return '<p class="r2Word_bib_entry">' + prefix + formatCitation(src, s) + '</p>';
    }).join('');
    let block = byId(BIB_BLOCK_ID);
    if (!block) {
      block = document.createElement('section');
      block.id = BIB_BLOCK_ID;
      block.className = 'r2Word_bib_block';
      ed.appendChild(block);
    }
    block.innerHTML = '<h3>' + (labelMap[s] || 'Bibliography') + '</h3>' + entriesHtml;
    notifyEditorChanged(ed);
    showToast('Generated sorted ' + s.toUpperCase() + ' bibliography (' + sorted.length + ' entries).');
    return true;
  }

  function exportBibliographyHtml() {
    const s = state.citationStyle || 'apa';
    const sorted = getSortedCitations(s);
    if (!sorted.length) {
      showToast('No citations to export.', true);
      return;
    }
    const entriesHtml = sorted.map((src, i) => {
      const prefix = s === 'ieee' ? '[' + (i + 1) + '] ' : '';
      return '<p class="r2Word_bib_entry">' + prefix + formatCitation(src, s) + '</p>';
    }).join('\n');
    const html = buildExportDocumentHtml('<section class="r2Word_bib_block"><h3>Bibliography (' + s.toUpperCase() + ')</h3>' + entriesHtml + '</section>', 'Bibliography');
    downloadBlob(html, 'bibliography_' + s + '.html', 'text/html;charset=utf-8');
    showToast('Exported bibliography_' + s + '.html');
  }

  function readCitationForm() {
    return {
      id: state.editingCitationId || uid('cit'),
      type: (byId('r2Word_cit_type')?.value || 'book'),
      authors: (byId('r2Word_cit_authors')?.value || '').trim(),
      year: (byId('r2Word_cit_year')?.value || '').trim(),
      title: (byId('r2Word_cit_title')?.value || '').trim(),
      container: (byId('r2Word_cit_container')?.value || '').trim(),
      volume: (byId('r2Word_cit_volume')?.value || '').trim(),
      issue: (byId('r2Word_cit_issue')?.value || '').trim(),
      pages: (byId('r2Word_cit_pages')?.value || '').trim(),
      url: (byId('r2Word_cit_url')?.value || '').trim(),
      accessDate: (byId('r2Word_cit_access')?.value || '').trim()
    };
  }

  function fillCitationForm(src) {
    const set = (id, v) => { const el = byId(id); if (el) el.value = v || ''; };
    set('r2Word_cit_type', src ? src.type : 'book');
    set('r2Word_cit_authors', src ? src.authors : '');
    set('r2Word_cit_year', src ? src.year : '');
    set('r2Word_cit_title', src ? src.title : '');
    set('r2Word_cit_container', src ? src.container : '');
    set('r2Word_cit_volume', src ? src.volume : '');
    set('r2Word_cit_issue', src ? src.issue : '');
    set('r2Word_cit_pages', src ? src.pages : '');
    set('r2Word_cit_url', src ? src.url : '');
    set('r2Word_cit_access', src ? src.accessDate : '');
    const saveBtn = byId('r2Word_cit_save');
    if (saveBtn) saveBtn.textContent = src ? 'Update Source' : 'Add Source';
  }

  function renderCitationsUI() {
    const listEl = byId('r2Word_cit_list');
    const styleSel = byId('r2Word_cit_style');
    if (styleSel) styleSel.value = state.citationStyle;
    if (!listEl) return;

    const sorted = getSortedCitations(state.citationStyle);
    if (!sorted.length) {
      listEl.innerHTML = '<div class="r2Word_muted">No sources saved yet. Add a Book, Journal, or Web source above.</div>';
      return;
    }

    listEl.innerHTML = sorted.map((src, i) => {
      const idx = i + 1;
      const inlineText = formatInlineCitation(src, state.citationStyle, idx);
      const isPendingDel = state.pendingDeleteCitId === src.id;
      return '<div class="r2Word_item">' +
        '<div class="r2Word_item_head">' +
        '<div><span class="r2Word_badge">' + escHtml(src.type) + '</span> <span class="r2Word_muted">' + escHtml(inlineText) + '</span></div>' +
        '<div class="r2Word_row">' +
        '<button type="button" class="r2Word_btn r2Word_btn_primary" data-r2w-cit-inline="' + escHtml(src.id) + '" data-r2w-cit-idx="' + idx + '">Cite</button>' +
        '<button type="button" class="r2Word_btn" data-r2w-cit-edit="' + escHtml(src.id) + '">Edit</button>' +
        '<button type="button" class="r2Word_btn r2Word_btn_danger" data-r2w-cit-del="' + escHtml(src.id) + '">' + (isPendingDel ? 'Confirm?' : 'Delete') + '</button>' +
        '</div>' +
        '</div>' +
        '<div style="font-size:13px;line-height:1.45;">' + formatCitation(src, state.citationStyle) + '</div>' +
        '</div>';
    }).join('');
  }

  /* -------------------- 4. Page Setup & Columns -------------------- */

  function buildWatermarkSvgDataUri(text, opacity, angle) {
    const clean = String(text || '').trim();
    if (!clean) return 'none';
    const op = Math.max(0.02, Math.min(0.35, Number(opacity) || 0.08));
    const ang = Number.isFinite(Number(angle)) ? Number(angle) : -35;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="320" viewBox="0 0 420 320">' +
      '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ' +
      'transform="rotate(' + ang + ' 210 160)" ' +
      'font-family="Arial,Helvetica,sans-serif" font-size="38" font-weight="700" ' +
      'fill="#0f172a" fill-opacity="' + op.toFixed(2) + '">' +
      escHtml(clean) +
      '</text></svg>';
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
  }

  function applyPageSetup(partial) {
    if (partial && typeof partial === 'object') {
      state.pageSetup = Object.assign({}, state.pageSetup, partial);
      saveJson(LS_PAGESETUP_KEY, state.pageSetup);
    }
    const cfg = state.pageSetup;
    const cols = Math.max(1, Math.min(3, Number(cfg.columns) || 1));
    const orient = cfg.orientation === 'landscape' ? 'landscape' : 'portrait';
    const marginPx = { narrow: '24px 28px', normal: '44px 52px', wide: '60px 80px' };
    const marginPrint = { narrow: '0.5in', normal: '1in', wide: '1.25in' };
    const pad = marginPx[cfg.margins] || marginPx.normal;
    const pPad = marginPrint[cfg.margins] || marginPrint.normal;
    const maxW = orient === 'landscape' ? '1060px' : '816px';
    const wmBg = buildWatermarkSvgDataUri(cfg.watermarkText, cfg.watermarkOpacity, cfg.watermarkAngle);

    let styleEl = byId(PAGE_STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = PAGE_STYLE_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      #s3WordEditor {
        column-count: ${cols};
        column-gap: ${cols > 1 ? '28px' : '0'};
        column-rule: ${cols > 1 ? '1px solid #e2e8f0' : 'none'};
        padding: ${pad} !important;
        max-width: ${maxW};
        margin-left: auto;
        margin-right: auto;
        background-image: ${wmBg};
        background-repeat: repeat;
        background-position: center;
      }
      @media print {
        @page r2WordPage { size: ${orient}; margin: ${pPad}; }
        #s3WordEditor { page: r2WordPage; }
      }
    `;
    renderPageSetupUI();
    return Object.assign({}, state.pageSetup);
  }

  function renderPageSetupUI() {
    const cfg = state.pageSetup;
    document.querySelectorAll('[data-r2w-cols]').forEach((btn) => {
      btn.classList.toggle('r2Word_active', Number(btn.getAttribute('data-r2w-cols')) === Number(cfg.columns));
    });
    document.querySelectorAll('[data-r2w-orient]').forEach((btn) => {
      btn.classList.toggle('r2Word_active', btn.getAttribute('data-r2w-orient') === cfg.orientation);
    });
    document.querySelectorAll('[data-r2w-margin]').forEach((btn) => {
      btn.classList.toggle('r2Word_active', btn.getAttribute('data-r2w-margin') === cfg.margins);
    });
    const wmText = byId('r2Word_ps_wm_text');
    const wmOp = byId('r2Word_ps_wm_opacity');
    const wmOpVal = byId('r2Word_ps_wm_opacity_val');
    const wmAng = byId('r2Word_ps_wm_angle');
    if (wmText && wmText.value !== cfg.watermarkText) wmText.value = cfg.watermarkText || '';
    if (wmOp) wmOp.value = String(cfg.watermarkOpacity);
    if (wmOpVal) wmOpVal.textContent = Math.round((Number(cfg.watermarkOpacity) || 0.08) * 100) + '%';
    if (wmAng) wmAng.value = String(cfg.watermarkAngle);
  }

  /* -------------------- Modal Construction -------------------- */

  function buildModal() {
    if (byId(MODAL_ID)) return byId(MODAL_ID);
    ensureStyles();

    const wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'r2Word_dialog_title');

    wrap.innerHTML = `
      <div class="r2Word_dialog">
        <div class="r2Word_header">
          <div>
            <h2 class="r2Word_title" id="r2Word_dialog_title">Word Pro — Mail Merge, Notes &amp; Citations</h2>
            <p class="r2Word_subtitle">Connected to #s3WordEditor &bull; Sheet Studio (window.__sdsV6S5)</p>
          </div>
          <button type="button" class="r2Word_close" id="r2Word_close_btn" aria-label="Close">&times;</button>
        </div>

        <div class="r2Word_tabs" role="tablist">
          <button type="button" class="r2Word_tab" role="tab" data-r2w-tab="mailmerge">Mail Merge</button>
          <button type="button" class="r2Word_tab" role="tab" data-r2w-tab="footnotes">Footnotes &amp; Endnotes</button>
          <button type="button" class="r2Word_tab" role="tab" data-r2w-tab="citations">Citations &amp; Bibliography</button>
          <button type="button" class="r2Word_tab" role="tab" data-r2w-tab="pagesetup">Page Setup &amp; Columns</button>
        </div>

        <div class="r2Word_body">
          <!-- TAB 1: Mail Merge -->
          <div class="r2Word_panel" id="r2Word_panel_mailmerge">
            <div class="r2Word_section">
              <div class="r2Word_section_title">
                <span>1. Data Source</span>
                <span class="r2Word_muted" id="r2Word_merge_status">No records loaded yet.</span>
              </div>
              <div class="r2Word_row" style="margin-bottom:8px;">
                <button type="button" class="r2Word_btn r2Word_btn_primary" id="r2Word_merge_pull_sheet">Pull from Sheet Studio</button>
                <label class="r2Word_btn" for="r2Word_merge_csv_file">Upload CSV File</label>
                <input type="file" id="r2Word_merge_csv_file" class="r2Word_file_input" accept=".csv,text/csv">
                <button type="button" class="r2Word_btn" id="r2Word_merge_parse_btn">Parse Pasted CSV</button>
              </div>
              <textarea class="r2Word_textarea" id="r2Word_merge_csv_input" placeholder="Name,Email,Company&#10;Ada Lovelace,ada@example.com,Analytical Engine&#10;Grace Hopper,grace@example.com,COBOL Labs"></textarea>
            </div>

            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>2. Insert Placeholders into Editor</span></div>
              <div class="r2Word_row" id="r2Word_merge_chips"></div>
            </div>

            <div class="r2Word_section">
              <div class="r2Word_section_title">
                <span>3. Record-by-Record Preview</span>
                <div class="r2Word_row">
                  <button type="button" class="r2Word_btn" id="r2Word_merge_prev" disabled>&larr; Prev</button>
                  <select class="r2Word_select" id="r2Word_merge_record_sel" style="width:auto;min-width:160px;" disabled></select>
                  <button type="button" class="r2Word_btn" id="r2Word_merge_next" disabled>Next &rarr;</button>
                </div>
              </div>
              <div class="r2Word_preview" id="r2Word_merge_preview"></div>
              <div class="r2Word_row" style="margin-top:10px;">
                <button type="button" class="r2Word_btn" id="r2Word_merge_export_one" disabled>Export Current HTML</button>
                <button type="button" class="r2Word_btn r2Word_btn_success" id="r2Word_merge_export_zip" disabled>Batch Export All (ZIP / HTML)</button>
              </div>
            </div>
          </div>

          <!-- TAB 2: Footnotes & Endnotes -->
          <div class="r2Word_panel" id="r2Word_panel_footnotes">
            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>Insert New Note at Cursor</span></div>
              <div class="r2Word_grid2" style="margin-bottom:8px;">
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_note_kind">Note Type</label>
                  <select class="r2Word_select" id="r2Word_note_kind">
                    <option value="footnote">Footnote (bottom block)</option>
                    <option value="endnote">Endnote (end block)</option>
                  </select>
                </div>
              </div>
              <div class="r2Word_field" style="margin-bottom:10px;">
                <label class="r2Word_label" for="r2Word_note_text">Note Content</label>
                <textarea class="r2Word_textarea" id="r2Word_note_text" placeholder="Enter footnote or endnote text..."></textarea>
              </div>
              <div class="r2Word_row">
                <button type="button" class="r2Word_btn r2Word_btn_primary" id="r2Word_note_insert">Insert Auto-Numbered Note [n]</button>
                <button type="button" class="r2Word_btn" id="r2Word_note_sync">Re-number &amp; Sync All</button>
              </div>
            </div>

            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>Document Notes</span></div>
              <div class="r2Word_list" id="r2Word_notes_list"></div>
            </div>
          </div>

          <!-- TAB 3: Citations & Bibliography -->
          <div class="r2Word_panel" id="r2Word_panel_citations">
            <div class="r2Word_section">
              <div class="r2Word_section_title">
                <span>Citation Style</span>
                <div class="r2Word_row">
                  <select class="r2Word_select" id="r2Word_cit_style" style="width:auto;min-width:150px;">
                    <option value="apa">APA 7th</option>
                    <option value="mla">MLA 9th</option>
                    <option value="ieee">IEEE</option>
                    <option value="chicago">Chicago</option>
                  </select>
                  <button type="button" class="r2Word_btn r2Word_btn_success" id="r2Word_cit_gen_bib">Generate Sorted Bibliography</button>
                  <button type="button" class="r2Word_btn" id="r2Word_cit_export_bib">Export HTML</button>
                </div>
              </div>
            </div>

            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>Add / Edit Source</span></div>
              <div class="r2Word_grid2">
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_type">Source Type</label>
                  <select class="r2Word_select" id="r2Word_cit_type">
                    <option value="book">Book</option>
                    <option value="journal">Journal Article</option>
                    <option value="web">Web Page</option>
                  </select>
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_authors">Author(s) (separate with ;)</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_authors" placeholder="Smith, John; Doe, Jane">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_year">Year</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_year" placeholder="2025">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_title">Title</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_title" placeholder="Title of book, article, or page">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_container">Publisher / Journal / Website</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_container" placeholder="MIT Press / Nature / MDN">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_volume">Volume</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_volume" placeholder="12">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_issue">Issue</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_issue" placeholder="4">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_pages">Pages</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_pages" placeholder="112-128">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_url">URL / DOI</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_url" placeholder="https://doi.org/...">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_cit_access">Access Date (Web)</label>
                  <input type="text" class="r2Word_input" id="r2Word_cit_access" placeholder="Dec 27, 2026">
                </div>
              </div>
              <div class="r2Word_row" style="margin-top:10px;">
                <button type="button" class="r2Word_btn r2Word_btn_primary" id="r2Word_cit_save">Add Source</button>
                <button type="button" class="r2Word_btn" id="r2Word_cit_clear">Clear Form</button>
              </div>
            </div>

            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>Saved Sources</span></div>
              <div class="r2Word_list" id="r2Word_cit_list"></div>
            </div>
          </div>

          <!-- TAB 4: Page Setup & Columns -->
          <div class="r2Word_panel" id="r2Word_panel_pagesetup">
            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>Columns, Orientation &amp; Margins</span></div>
              <div class="r2Word_grid2">
                <div class="r2Word_field">
                  <span class="r2Word_label">Columns</span>
                  <div class="r2Word_seg">
                    <button type="button" data-r2w-cols="1">1 Col</button>
                    <button type="button" data-r2w-cols="2">2 Cols</button>
                    <button type="button" data-r2w-cols="3">3 Cols</button>
                  </div>
                </div>
                <div class="r2Word_field">
                  <span class="r2Word_label">Orientation</span>
                  <div class="r2Word_seg">
                    <button type="button" data-r2w-orient="portrait">Portrait</button>
                    <button type="button" data-r2w-orient="landscape">Landscape</button>
                  </div>
                </div>
                <div class="r2Word_field">
                  <span class="r2Word_label">Margins</span>
                  <div class="r2Word_seg">
                    <button type="button" data-r2w-margin="narrow">Narrow</button>
                    <button type="button" data-r2w-margin="normal">Normal</button>
                    <button type="button" data-r2w-margin="wide">Wide</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="r2Word_section">
              <div class="r2Word_section_title"><span>Subtle Page Watermark</span></div>
              <div class="r2Word_grid2">
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_ps_wm_text">Watermark Text (blank = none)</label>
                  <input type="text" class="r2Word_input" id="r2Word_ps_wm_text" placeholder="CONFIDENTIAL / DRAFT">
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_ps_wm_angle">Angle</label>
                  <select class="r2Word_select" id="r2Word_ps_wm_angle">
                    <option value="-35">Diagonal (-35&deg;)</option>
                    <option value="0">Horizontal (0&deg;)</option>
                  </select>
                </div>
                <div class="r2Word_field">
                  <label class="r2Word_label" for="r2Word_ps_wm_opacity">Opacity: <span id="r2Word_ps_wm_opacity_val">8%</span></label>
                  <input type="range" id="r2Word_ps_wm_opacity" min="0.03" max="0.22" step="0.01" style="min-height:40px;">
                </div>
              </div>
              <div class="r2Word_row" style="margin-top:10px;">
                <button type="button" class="r2Word_btn r2Word_btn_primary" id="r2Word_ps_apply">Apply Page Setup</button>
                <button type="button" class="r2Word_btn" id="r2Word_ps_reset">Reset to Default</button>
              </div>
            </div>
          </div>
        </div>

        <div class="r2Word_footer_bar">
          <span class="r2Word_muted">SDS PDF Studio v9.0-r4 &bull; Wave 2 Word Pro</span>
          <button type="button" class="r2Word_btn" id="r2Word_done_btn">Done</button>
        </div>
      </div>
    `;

    document.body.appendChild(wrap);
    bindModalEvents(wrap);
    return wrap;
  }

  function switchTab(tabName) {
    const valid = ['mailmerge', 'footnotes', 'citations', 'pagesetup'];
    const target = valid.indexOf(tabName) >= 0 ? tabName : 'mailmerge';
    state.activeTab = target;
    document.querySelectorAll('#' + MODAL_ID + ' .r2Word_tab').forEach((btn) => {
      const active = btn.getAttribute('data-r2w-tab') === target;
      btn.classList.toggle('r2Word_active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    valid.forEach((t) => {
      const panel = byId('r2Word_panel_' + t);
      if (panel) panel.classList.toggle('r2Word_active', t === target);
    });
    if (target === 'mailmerge') renderMergeUI();
    if (target === 'footnotes') renderNotesUI();
    if (target === 'citations') renderCitationsUI();
    if (target === 'pagesetup') renderPageSetupUI();
  }

  function bindModalEvents(wrap) {
    // Close actions
    byId('r2Word_close_btn').addEventListener('click', closeModal);
    byId('r2Word_done_btn').addEventListener('click', closeModal);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('r2Word_open')) closeModal();
    });

    // Tabs
    wrap.querySelectorAll('.r2Word_tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-r2w-tab')));
    });

    // Mail merge events
    byId('r2Word_merge_pull_sheet').addEventListener('click', loadSheetData);
    byId('r2Word_merge_parse_btn').addEventListener('click', () => {
      const raw = byId('r2Word_merge_csv_input').value || '';
      const parsed = parseCsv(raw);
      if (!parsed.records.length) {
        showToast('Paste CSV with a header row and at least one data row.', true);
        return;
      }
      state.mergeHeaders = parsed.headers;
      state.mergeRows = parsed.records;
      state.mergeIdx = 0;
      state.mergeSourceLabel = 'Pasted CSV (' + parsed.records.length + ' rows)';
      renderMergeUI();
      showToast('Parsed ' + parsed.records.length + ' CSV records.');
    });
    byId('r2Word_merge_csv_file').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        byId('r2Word_merge_csv_input').value = text;
        const parsed = parseCsv(text);
        if (!parsed.records.length) {
          showToast('CSV file contained no data rows.', true);
          return;
        }
        state.mergeHeaders = parsed.headers;
        state.mergeRows = parsed.records;
        state.mergeIdx = 0;
        state.mergeSourceLabel = file.name + ' (' + parsed.records.length + ' rows)';
        renderMergeUI();
        showToast('Loaded ' + parsed.records.length + ' records from ' + file.name);
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    byId('r2Word_merge_chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-r2w-ph]');
      if (!btn) return;
      insertPlaceholder(btn.getAttribute('data-r2w-ph'));
    });
    byId('r2Word_merge_prev').addEventListener('click', () => {
      if (state.mergeIdx > 0) { state.mergeIdx--; renderMergeUI(); }
    });
    byId('r2Word_merge_next').addEventListener('click', () => {
      if (state.mergeIdx < state.mergeRows.length - 1) { state.mergeIdx++; renderMergeUI(); }
    });
    byId('r2Word_merge_record_sel').addEventListener('change', (e) => {
      state.mergeIdx = Number(e.target.value) || 0;
      renderMergeUI();
    });
    byId('r2Word_merge_export_one').addEventListener('click', exportSingleMergedHtml);
    byId('r2Word_merge_export_zip').addEventListener('click', exportAllMergedZip);

    // Footnotes & Endnotes events
    byId('r2Word_note_insert').addEventListener('click', () => {
      const kind = byId('r2Word_note_kind').value;
      const textEl = byId('r2Word_note_text');
      if (insertFootnote(textEl.value, kind)) {
        textEl.value = '';
      }
    });
    byId('r2Word_note_sync').addEventListener('click', () => {
      const res = syncNotes();
      showToast('Synced ' + res.footnotes + ' footnote(s) & ' + res.endnotes + ' endnote(s).');
    });
    byId('r2Word_notes_list').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-r2w-del-note]');
      if (!delBtn) return;
      deleteNote(delBtn.getAttribute('data-r2w-del-note'), delBtn.getAttribute('data-r2w-del-kind'));
    });

    // Citations & Bibliography events
    byId('r2Word_cit_style').addEventListener('change', (e) => {
      state.citationStyle = e.target.value || 'apa';
      renderCitationsUI();
    });
    byId('r2Word_cit_save').addEventListener('click', () => {
      const entry = readCitationForm();
      if (!entry.title) {
        showToast('Title is required for a citation source.', true);
        return;
      }
      if (state.editingCitationId) {
        const idx = state.citations.findIndex((c) => c.id === state.editingCitationId);
        if (idx >= 0) state.citations[idx] = entry;
        state.editingCitationId = null;
        showToast('Updated citation source.');
      } else {
        state.citations.push(entry);
        showToast('Added citation source.');
      }
      saveJson(LS_CITATIONS_KEY, state.citations);
      fillCitationForm(null);
      renderCitationsUI();
    });
    byId('r2Word_cit_clear').addEventListener('click', () => {
      state.editingCitationId = null;
      fillCitationForm(null);
    });
    byId('r2Word_cit_gen_bib').addEventListener('click', () => insertBibliography(state.citationStyle));
    byId('r2Word_cit_export_bib').addEventListener('click', exportBibliographyHtml);
    byId('r2Word_cit_list').addEventListener('click', (e) => {
      const citeBtn = e.target.closest('[data-r2w-cit-inline]');
      if (citeBtn) {
        const id = citeBtn.getAttribute('data-r2w-cit-inline');
        const idx = Number(citeBtn.getAttribute('data-r2w-cit-idx')) || 1;
        const src = state.citations.find((c) => c.id === id);
        if (src) {
          const inline = formatInlineCitation(src, state.citationStyle, idx);
          if (insertTextAtCursor(inline)) showToast('Inserted citation ' + inline);
        }
        return;
      }
      const editBtn = e.target.closest('[data-r2w-cit-edit]');
      if (editBtn) {
        const id = editBtn.getAttribute('data-r2w-cit-edit');
        const src = state.citations.find((c) => c.id === id);
        if (src) {
          state.editingCitationId = src.id;
          fillCitationForm(src);
        }
        return;
      }
      const delBtn = e.target.closest('[data-r2w-cit-del]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-r2w-cit-del');
        if (state.pendingDeleteCitId !== id) {
          state.pendingDeleteCitId = id;
          renderCitationsUI();
          return;
        }
        state.pendingDeleteCitId = null;
        state.citations = state.citations.filter((c) => c.id !== id);
        saveJson(LS_CITATIONS_KEY, state.citations);
        if (state.editingCitationId === id) {
          state.editingCitationId = null;
          fillCitationForm(null);
        }
        renderCitationsUI();
        showToast('Deleted citation source.');
      }
    });

    // Page Setup events
    wrap.querySelectorAll('[data-r2w-cols]').forEach((btn) => {
      btn.addEventListener('click', () => applyPageSetup({ columns: Number(btn.getAttribute('data-r2w-cols')) || 1 }));
    });
    wrap.querySelectorAll('[data-r2w-orient]').forEach((btn) => {
      btn.addEventListener('click', () => applyPageSetup({ orientation: btn.getAttribute('data-r2w-orient') }));
    });
    wrap.querySelectorAll('[data-r2w-margin]').forEach((btn) => {
      btn.addEventListener('click', () => applyPageSetup({ margins: btn.getAttribute('data-r2w-margin') }));
    });
    byId('r2Word_ps_wm_opacity').addEventListener('input', (e) => {
      const val = Number(e.target.value) || 0.08;
      byId('r2Word_ps_wm_opacity_val').textContent = Math.round(val * 100) + '%';
    });
    byId('r2Word_ps_apply').addEventListener('click', () => {
      applyPageSetup({
        watermarkText: (byId('r2Word_ps_wm_text').value || '').trim(),
        watermarkAngle: Number(byId('r2Word_ps_wm_angle').value) || -35,
        watermarkOpacity: Number(byId('r2Word_ps_wm_opacity').value) || 0.08
      });
      showToast('Applied Page Setup & watermark to Word editor.');
    });
    byId('r2Word_ps_reset').addEventListener('click', () => {
      applyPageSetup(DEFAULT_PAGE_SETUP);
      showToast('Page Setup reset to defaults.');
    });
  }

  function openModal(tab) {
    captureSelection();
    const wrap = buildModal();
    wrap.classList.add('r2Word_open');
    switchTab(tab || state.activeTab || 'mailmerge');
  }

  function closeModal() {
    const wrap = byId(MODAL_ID);
    if (wrap) wrap.classList.remove('r2Word_open');
    state.pendingDeleteCitId = null;
  }

  /* -------------------- Command Bus Registration -------------------- */

  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return false;
    window.SDSCmd.registerMany([
      {
        id: 'r2word.mailmerge',
        label: 'Word Pro: Mail Merge Engine',
        category: 'Word',
        module: 'word',
        keywords: 'mail merge csv sheet studio placeholder zip batch html',
        run: () => openModal('mailmerge')
      },
      {
        id: 'r2word.footnotes',
        label: 'Word Pro: Footnotes & Endnotes',
        category: 'Word',
        module: 'word',
        keywords: 'footnote endnote superscript note backlink sync',
        run: () => openModal('footnotes')
      },
      {
        id: 'r2word.citations',
        label: 'Word Pro: Citations & Bibliography',
        category: 'Word',
        module: 'word',
        keywords: 'citation bibliography apa mla ieee chicago reference',
        run: () => openModal('citations')
      },
      {
        id: 'r2word.pagesetup',
        label: 'Word Pro: Page Setup & Columns',
        category: 'Word',
        module: 'word',
        keywords: 'columns portrait landscape margins watermark page setup',
        run: () => openModal('pagesetup')
      },
      {
        id: 'r2word.syncnotes',
        label: 'Word Pro: Re-number & Sync Notes',
        category: 'Word',
        module: 'word',
        keywords: 'renumber sync footnotes endnotes',
        run: () => {
          const res = syncNotes();
          showToast('Synced ' + res.footnotes + ' footnote(s) & ' + res.endnotes + ' endnote(s).');
          return res;
        }
      },
      {
        id: 'r2word.insertbib',
        label: 'Word Pro: Insert Sorted Bibliography',
        category: 'Word',
        module: 'word',
        keywords: 'insert update bibliography references sorted',
        run: () => insertBibliography(state.citationStyle)
      }
    ]);
    return true;
  }

  /* -------------------- Public API -------------------- */

  const api = {
    version: 'r2-01',
    open: openModal,
    close: closeModal,
    insertPlaceholder: insertPlaceholder,
    loadSheetData: loadSheetData,
    insertFootnote: insertFootnote,
    syncNotes: syncNotes,
    formatCitation: formatCitation,
    formatInlineCitation: formatInlineCitation,
    insertBibliography: insertBibliography,
    applyPageSetup: applyPageSetup,
    getPageSetup: function () { return Object.assign({}, state.pageSetup); }
  };

  window.__sdsR2WordAdvanced = api;

  function init() {
    ensureStyles();
    if (getEditor()) applyPageSetup();
    if (!registerCommands()) {
      setTimeout(registerCommands, 250);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
;

/* === Wave 3 Final-Mile Parity Upgrade (v9.0-r6): r3_01_word_styles_index_outline.js === */
;
/* === SDS PDF Studio v9.0-r6 — r3_01_word_styles_index_outline.js ===
 * Wave 3 Feature Pack #1 (Word Style Sets, Interactive Outline Reorder & Auto-Captions/Index):
 *   1. Style Sets & Live Document Theme Switcher (5 curated themes + Reset to Default)
 *   2. Interactive Navigation Pane & Section Outline Reorder (H1-H4 tree, Jump, Promote/Demote,
 *      Move Heading+Section Up/Down safely, 1-click Auto-TOC in <section data-r2w-toc="1">)
 *   3. Auto-Captioning (Figure 1 / Table 1), Cross-References & A-Z Back-of-Book Index
 *      (<figcaption>/<caption> with id="fig-N"/"tbl-N", clickable cross-refs, tagged terms,
 *      sorted A-Z <section data-r2w-index="1">)
 *
 * Exposes: window.__sdsR3WordOutline
 * Command: SDSCmd.register('r3-open-word-outline', ...)
 */
(function () {
  'use strict';

  if (window.__sdsR3WordOutline) return;

  const MODAL_ID = 'r3WOut_modal';
  const STYLE_ID = 'r3WOut_styles';
  const THEME_STYLE_ID = 'r3WOut_theme_style';
  const TOAST_ID = 'r3WOut_toast';
  const LS_THEME_KEY = 'r3WOut_style_set_v1';
  const LS_INDEX_KEY = 'r3WOut_index_terms_v1';
  const TOC_ATTR = 'data-r2w-toc';
  const INDEX_ATTR = 'data-r2w-index';

  const STYLE_SETS = [
    {
      id: 'classic-academic',
      name: 'Classic Academic',
      badge: 'Serif · Formal',
      desc: 'Georgia & Garamond pairing with generous line height, ruled H2s, and classic indented blockquotes.',
      previewBg: '#fdfcf8',
      previewFg: '#1f2937',
      previewAccent: '#7c2d12',
      previewFont: '"Georgia", "Times New Roman", serif',
      css: `
        #s3WordEditor[data-r3wout-theme="classic-academic"] {
          font-family: "Georgia", "Palatino Linotype", "Book Antiqua", serif;
          font-size: 16px;
          line-height: 1.72;
          color: #1f2421;
          background-color: #fdfcf8;
          padding: 28px 34px;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] h1 {
          font-family: "Georgia", "Times New Roman", serif;
          font-size: 2.05em;
          font-weight: 700;
          letter-spacing: -0.015em;
          color: #1c1917;
          margin: 0.9em 0 0.45em;
          padding-bottom: 0.25em;
          border-bottom: 2px solid #7c2d12;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] h2 {
          font-family: "Georgia", "Times New Roman", serif;
          font-size: 1.5em;
          font-weight: 700;
          color: #451a03;
          margin: 1.15em 0 0.4em;
          border-bottom: 1px solid #d6d3d1;
          padding-bottom: 0.15em;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] h3 {
          font-size: 1.2em;
          font-weight: 700;
          font-style: italic;
          color: #292524;
          margin: 1em 0 0.3em;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] h4 {
          font-size: 1.02em;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #57534e;
          margin: 0.9em 0 0.25em;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] p {
          margin: 0 0 0.95em;
          text-align: left;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] blockquote {
          margin: 1.1em 1.6em;
          padding: 0.55em 1.1em;
          border-left: 3px solid #7c2d12;
          background: #f5f2e9;
          color: #44403c;
          font-style: italic;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.1em 0;
          font-size: 0.94em;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] th {
          background: #f0ebe1;
          color: #1c1917;
          border-top: 2px solid #292524;
          border-bottom: 1.5px solid #292524;
          padding: 8px 10px;
          text-align: left;
          font-weight: 700;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] td {
          border-bottom: 1px solid #d6d3d1;
          padding: 7px 10px;
        }
        #s3WordEditor[data-r3wout-theme="classic-academic"] caption,
        #s3WordEditor[data-r3wout-theme="classic-academic"] figcaption {
          font-size: 0.88em;
          color: #57534e;
          font-style: italic;
          margin: 6px 0;
        }
      `
    },
    {
      id: 'modern-executive',
      name: 'Modern Executive',
      badge: 'Sans · Clean',
      desc: 'Crisp geometric sans-serif headings with slate-blue accents, airy spacing, and executive table styling.',
      previewBg: '#ffffff',
      previewFg: '#0f172a',
      previewAccent: '#1d4ed8',
      previewFont: '"Inter", "Segoe UI", system-ui, sans-serif',
      css: `
        #s3WordEditor[data-r3wout-theme="modern-executive"] {
          font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
          font-size: 15.5px;
          line-height: 1.62;
          color: #0f172a;
          background-color: #ffffff;
          padding: 28px 34px;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] h1 {
          font-size: 2.15em;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #0f172a;
          margin: 0.7em 0 0.4em;
          line-height: 1.18;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] h2 {
          font-size: 1.45em;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: #1d4ed8;
          margin: 1.25em 0 0.45em;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] h3 {
          font-size: 1.16em;
          font-weight: 600;
          color: #1e293b;
          margin: 1em 0 0.35em;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] h4 {
          font-size: 0.96em;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: #64748b;
          margin: 0.95em 0 0.3em;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] p {
          margin: 0 0 0.85em;
          color: #1e293b;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] blockquote {
          margin: 1.1em 0;
          padding: 12px 18px;
          border-left: 4px solid #1d4ed8;
          background: #eff6ff;
          border-radius: 0 8px 8px 0;
          color: #1e3a8a;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.15em 0;
          font-size: 0.92em;
          border: 1px solid #cbd5e1;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] th {
          background: #0f172a;
          color: #f8fafc;
          padding: 9px 12px;
          text-align: left;
          font-weight: 600;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] td {
          border-bottom: 1px solid #e2e8f0;
          padding: 8px 12px;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] tbody tr:nth-child(even) td {
          background: #f8fafc;
        }
        #s3WordEditor[data-r3wout-theme="modern-executive"] caption,
        #s3WordEditor[data-r3wout-theme="modern-executive"] figcaption {
          font-size: 0.86em;
          font-weight: 600;
          color: #475569;
          margin: 6px 0;
        }
      `
    },
    {
      id: 'minimalist-technical',
      name: 'Minimalist Technical',
      badge: 'Mono Accents',
      desc: 'Precision sans body with monospace labels, tight documentation spacing, crisp teal accents, and grid tables.',
      previewBg: '#f8fafc',
      previewFg: '#0f172a',
      previewAccent: '#0f766e',
      previewFont: '"SF Pro Text", "Segoe UI", system-ui, sans-serif',
      css: `
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] {
          font-family: "SF Pro Text", "Inter", "Segoe UI", system-ui, sans-serif;
          font-size: 14.5px;
          line-height: 1.56;
          color: #0f172a;
          background-color: #f8fafc;
          padding: 24px 28px;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] h1 {
          font-size: 1.85em;
          font-weight: 700;
          color: #0f172a;
          margin: 0.8em 0 0.35em;
          padding-left: 12px;
          border-left: 4px solid #0f766e;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] h2 {
          font-size: 1.32em;
          font-weight: 700;
          color: #0f766e;
          margin: 1.15em 0 0.35em;
          font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] h3 {
          font-size: 1.08em;
          font-weight: 700;
          color: #334155;
          margin: 0.95em 0 0.25em;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] h4 {
          font-size: 0.9em;
          font-weight: 600;
          font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
          color: #475569;
          margin: 0.85em 0 0.2em;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] p {
          margin: 0 0 0.7em;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] code,
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] pre {
          font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
          background: #e2e8f0;
          color: #0f172a;
          border-radius: 4px;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] blockquote {
          margin: 0.9em 0;
          padding: 10px 14px;
          border: 1px solid #cbd5e1;
          border-left: 3px solid #0f766e;
          background: #ffffff;
          color: #334155;
          font-size: 0.94em;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] table {
          width: 100%;
          border-collapse: collapse;
          margin: 1em 0;
          font-size: 0.88em;
          font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] th,
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] td {
          border: 1px solid #cbd5e1;
          padding: 6px 9px;
          text-align: left;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] th {
          background: #e2e8f0;
          color: #0f172a;
          font-weight: 700;
        }
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] caption,
        #s3WordEditor[data-r3wout-theme="minimalist-technical"] figcaption {
          font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
          font-size: 0.82em;
          color: #0f766e;
          margin: 5px 0;
        }
      `
    },
    {
      id: 'legal-brief',
      name: 'Legal Brief',
      badge: 'Courtroom Serif',
      desc: 'Traditional Times/Cambria typography, double-line header rule, structured clause hierarchy, and formal tables.',
      previewBg: '#ffffff',
      previewFg: '#111827',
      previewAccent: '#374151',
      previewFont: '"Times New Roman", "Liberation Serif", Georgia, serif',
      css: `
        #s3WordEditor[data-r3wout-theme="legal-brief"] {
          font-family: "Times New Roman", "Liberation Serif", Georgia, serif;
          font-size: 16px;
          line-height: 1.85;
          color: #111827;
          background-color: #ffffff;
          padding: 32px 38px;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] h1 {
          font-size: 1.55em;
          font-weight: 700;
          text-transform: uppercase;
          text-align: center;
          letter-spacing: 0.08em;
          color: #111827;
          margin: 0.8em 0 0.6em;
          padding: 0.3em 0;
          border-top: 2px solid #111827;
          border-bottom: 2px solid #111827;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] h2 {
          font-size: 1.22em;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #1f2937;
          margin: 1.2em 0 0.35em;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] h3 {
          font-size: 1.08em;
          font-weight: 700;
          text-decoration: underline;
          color: #111827;
          margin: 0.95em 0 0.3em;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] h4 {
          font-size: 1.02em;
          font-weight: 700;
          font-style: italic;
          color: #374151;
          margin: 0.8em 0 0.25em;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] p {
          margin: 0 0 0.85em;
          text-align: justify;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] blockquote {
          margin: 1em 2.2em;
          padding: 0.4em 0.9em;
          border-left: 2px solid #374151;
          font-size: 0.94em;
          line-height: 1.48;
          color: #1f2937;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.1em 0;
          font-size: 0.92em;
          line-height: 1.45;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] th,
        #s3WordEditor[data-r3wout-theme="legal-brief"] td {
          border: 1px solid #111827;
          padding: 7px 10px;
          text-align: left;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] th {
          background: #f3f4f6;
          font-weight: 700;
          text-transform: uppercase;
          font-size: 0.85em;
          letter-spacing: 0.04em;
        }
        #s3WordEditor[data-r3wout-theme="legal-brief"] caption,
        #s3WordEditor[data-r3wout-theme="legal-brief"] figcaption {
          font-size: 0.9em;
          font-weight: 700;
          color: #111827;
          margin: 6px 0;
        }
      `
    },
    {
      id: 'high-contrast-dark',
      name: 'High-Contrast Dark',
      badge: 'Dark · Accessible',
      desc: 'Deep charcoal canvas with crisp off-white text, luminous cyan headings, and high-visibility borders.',
      previewBg: '#0b1120',
      previewFg: '#f1f5f9',
      previewAccent: '#38bdf8',
      previewFont: '"Inter", "Segoe UI", system-ui, sans-serif',
      css: `
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] {
          font-family: "Inter", "Segoe UI", system-ui, sans-serif;
          font-size: 15.5px;
          line-height: 1.66;
          color: #f1f5f9;
          background-color: #0b1120;
          padding: 28px 34px;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] a {
          color: #7dd3fc;
          text-decoration: underline;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] h1 {
          font-size: 2.05em;
          font-weight: 800;
          color: #38bdf8;
          margin: 0.75em 0 0.4em;
          border-bottom: 2px solid #0284c7;
          padding-bottom: 0.2em;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] h2 {
          font-size: 1.45em;
          font-weight: 700;
          color: #e0f2fe;
          margin: 1.15em 0 0.35em;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] h3 {
          font-size: 1.16em;
          font-weight: 700;
          color: #bae6fd;
          margin: 0.95em 0 0.3em;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] h4 {
          font-size: 0.96em;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #94a3b8;
          margin: 0.85em 0 0.25em;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] p {
          margin: 0 0 0.9em;
          color: #f1f5f9;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] blockquote {
          margin: 1em 0;
          padding: 12px 16px;
          border-left: 4px solid #38bdf8;
          background: #172033;
          color: #e2e8f0;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.1em 0;
          font-size: 0.93em;
          border: 1px solid #475569;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] th {
          background: #1e293b;
          color: #38bdf8;
          border: 1px solid #475569;
          padding: 8px 10px;
          text-align: left;
          font-weight: 700;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] td {
          border: 1px solid #334155;
          padding: 7px 10px;
          color: #f1f5f9;
        }
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] caption,
        #s3WordEditor[data-r3wout-theme="high-contrast-dark"] figcaption {
          font-size: 0.86em;
          color: #94a3b8;
          margin: 6px 0;
        }
      `
    }
  ];

  const state = {
    activeTab: 'styles',
    activeTheme: loadStr(LS_THEME_KEY, 'default'),
    indexTerms: loadJson(LS_INDEX_KEY, []),
    savedRange: null,
    toastTimer: null,
    lastFlashEl: null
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

  function loadStr(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function saveStr(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function getEditor() {
    return byId('s3WordEditor');
  }

  function notifyEditorChanged(ed) {
    if (!ed) return;
    try {
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {}
  }

  function showToast(msg, kind) {
    ensureBaseStyles();
    let toast = byId(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.className = 'r3WOut_toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = String(msg || '');
    toast.dataset.kind = kind || 'info';
    toast.classList.add('r3WOut_toastShow');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      toast.classList.remove('r3WOut_toastShow');
    }, 2800);
  }

  function captureSelection() {
    const ed = getEditor();
    if (!ed || !window.getSelection) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (ed.contains(range.commonAncestorContainer)) {
        state.savedRange = range.cloneRange();
      }
    }
  }

  function flashElement(el) {
    if (!el) return;
    if (state.lastFlashEl && state.lastFlashEl !== el) {
      state.lastFlashEl.classList.remove('r3WOut_flash');
    }
    state.lastFlashEl = el;
    el.classList.remove('r3WOut_flash');
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_) {
      try { el.scrollIntoView(); } catch (__) {}
    }
    void el.offsetWidth;
    el.classList.add('r3WOut_flash');
    setTimeout(function () {
      el.classList.remove('r3WOut_flash');
    }, 1800);
  }

  function isReservedSection(node) {
    if (!node || node.nodeType !== 1) return false;
    return node.hasAttribute(TOC_ATTR) || node.hasAttribute(INDEX_ATTR);
  }

  function headingLevel(node) {
    if (!node || node.nodeType !== 1) return 0;
    const m = /^H([1-4])$/.exec(node.tagName);
    return m ? parseInt(m[1], 10) : 0;
  }

  function slugId(prefix, text, fallbackIdx) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    return prefix + (clean ? clean + '-' : '') + fallbackIdx;
  }

  /* -------------------- CSS Injection -------------------- */

  function ensureBaseStyles() {
    if (byId(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .r3WOut_overlay {
        position: fixed;
        inset: 0;
        z-index: 99980;
        background: rgba(15, 23, 42, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
        box-sizing: border-box;
      }
      .r3WOut_dialog {
        width: min(860px, 100%);
        max-height: calc(100dvh - 24px);
        height: min(760px, calc(100dvh - 24px));
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 14px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 24px 64px rgba(15, 23, 42, 0.36);
        font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
      }
      .r3WOut_header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 18px;
        background: #0f172a;
        color: #f8fafc;
        flex-shrink: 0;
      }
      .r3WOut_titleWrap {
        min-width: 0;
      }
      .r3WOut_title {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: #f8fafc;
      }
      .r3WOut_subtitle {
        margin: 2px 0 0;
        font-size: 12px;
        color: #cbd5e1;
      }
      .r3WOut_closeBtn {
        min-width: 40px;
        min-height: 40px;
        border: 1px solid #475569;
        background: #1e293b;
        color: #f8fafc;
        border-radius: 8px;
        font-size: 18px;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
      }
      .r3WOut_closeBtn:hover {
        background: #334155;
      }
      .r3WOut_tabs {
        display: flex;
        gap: 6px;
        padding: 10px 14px;
        background: #f1f5f9;
        border-bottom: 1px solid #cbd5e1;
        overflow-x: auto;
        flex-shrink: 0;
      }
      .r3WOut_tab {
        min-height: 40px;
        padding: 0 14px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .r3WOut_tab[aria-selected="true"] {
        background: #0f172a;
        color: #ffffff;
        border-color: #0f172a;
      }
      .r3WOut_body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 16px 18px;
        background: #f8fafc;
      }
      .r3WOut_panel {
        display: none;
      }
      .r3WOut_panel[data-active="true"] {
        display: block;
      }
      .r3WOut_bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
      }
      .r3WOut_btnGroup {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .r3WOut_btn {
        min-height: 40px;
        padding: 0 14px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .r3WOut_btn:hover {
        background: #f1f5f9;
        border-color: #94a3b8;
      }
      .r3WOut_btnPrimary {
        background: #1d4ed8;
        color: #ffffff;
        border-color: #1d4ed8;
      }
      .r3WOut_btnPrimary:hover {
        background: #1e40af;
        border-color: #1e40af;
      }
      .r3WOut_btnDanger {
        background: #fef2f2;
        color: #991b1b;
        border-color: #fecaca;
      }
      .r3WOut_btnDanger:hover {
        background: #fee2e2;
      }
      .r3WOut_btnSm {
        min-width: 40px;
        min-height: 40px;
        padding: 0 9px;
        font-size: 12px;
      }
      .r3WOut_btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .r3WOut_cardGrid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
        gap: 12px;
      }
      .r3WOut_themeCard {
        text-align: left;
        background: #ffffff;
        border: 2px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-height: 40px;
      }
      .r3WOut_themeCard:hover {
        border-color: #94a3b8;
      }
      .r3WOut_themeCard[data-selected="true"] {
        border-color: #1d4ed8;
        box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.16);
      }
      .r3WOut_themePreview {
        border-radius: 8px;
        padding: 10px 12px;
        border: 1px solid #e2e8f0;
      }
      .r3WOut_themePreviewH {
        font-size: 15px;
        font-weight: 700;
        margin-bottom: 3px;
      }
      .r3WOut_themePreviewP {
        font-size: 11px;
        line-height: 1.4;
        opacity: 0.85;
      }
      .r3WOut_themeMeta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .r3WOut_themeName {
        font-size: 14px;
        font-weight: 700;
        color: #0f172a;
      }
      .r3WOut_badge {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 999px;
        background: #e2e8f0;
        color: #334155;
        white-space: nowrap;
      }
      .r3WOut_themeDesc {
        font-size: 12px;
        color: #475569;
        line-height: 1.4;
      }
      .r3WOut_outlineList {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .r3WOut_outlineRow {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
      }
      .r3WOut_levelPill {
        font-size: 11px;
        font-weight: 700;
        min-width: 28px;
        text-align: center;
        padding: 3px 6px;
        border-radius: 6px;
        background: #eff6ff;
        color: #1d4ed8;
        border: 1px solid #bfdbfe;
        flex-shrink: 0;
      }
      .r3WOut_outlineJump {
        flex: 1;
        min-width: 140px;
        min-height: 40px;
        border: none;
        background: transparent;
        color: #0f172a;
        font-size: 13.5px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
        padding: 4px 6px;
        border-radius: 6px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .r3WOut_outlineJump:hover {
        background: #f1f5f9;
        color: #1d4ed8;
      }
      .r3WOut_rowActions {
        display: flex;
        gap: 4px;
        flex-shrink: 0;
      }
      .r3WOut_sectionBox {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 14px;
        margin-bottom: 14px;
      }
      .r3WOut_sectionTitle {
        margin: 0 0 8px;
        font-size: 14px;
        font-weight: 700;
        color: #0f172a;
      }
      .r3WOut_helper {
        margin: 0 0 10px;
        font-size: 12.5px;
        color: #475569;
        line-height: 1.45;
      }
      .r3WOut_formRow {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 10px;
      }
      .r3WOut_input,
      .r3WOut_select {
        min-height: 40px;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        box-sizing: border-box;
      }
      .r3WOut_input {
        flex: 1;
        min-width: 160px;
        font-size: 14px;
      }
      .r3WOut_select {
        font-size: 13px;
        max-width: 100%;
      }
      .r3WOut_list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 8px;
      }
      .r3WOut_listItem {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #f8fafc;
        font-size: 13px;
      }
      .r3WOut_listItemText {
        min-width: 0;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .r3WOut_empty {
        padding: 18px;
        text-align: center;
        background: #ffffff;
        border: 1px dashed #cbd5e1;
        border-radius: 10px;
        color: #64748b;
        font-size: 13px;
      }
      .r3WOut_footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 18px;
        border-top: 1px solid #cbd5e1;
        background: #ffffff;
        font-size: 12px;
        color: #475569;
        flex-shrink: 0;
      }
      .r3WOut_toast {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(16px);
        z-index: 99999;
        background: #0f172a;
        color: #f8fafc;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.35);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
        max-width: min(92vw, 460px);
        text-align: center;
      }
      .r3WOut_toast[data-kind="warn"] {
        background: #9a3412;
      }
      .r3WOut_toastShow {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      #s3WordEditor .r3WOut_flash {
        outline: 3px solid #2563eb;
        outline-offset: 3px;
        background-color: rgba(59, 130, 246, 0.14);
        transition: outline-color 0.4s ease, background-color 0.4s ease;
      }
      #s3WordEditor section[${TOC_ATTR}="1"] {
        margin: 14px 0 18px;
        padding: 14px 18px;
        border: 1px solid #cbd5e1;
        border-left: 4px solid #1d4ed8;
        border-radius: 8px;
        background: #f8fafc;
        color: #0f172a;
      }
      #s3WordEditor section[${TOC_ATTR}="1"] .r3WOut_tocTitle {
        margin: 0 0 8px;
        font-size: 1.05em;
        font-weight: 700;
        color: #0f172a;
      }
      #s3WordEditor section[${TOC_ATTR}="1"] ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      #s3WordEditor section[${TOC_ATTR}="1"] li {
        margin: 3px 0;
      }
      #s3WordEditor section[${TOC_ATTR}="1"] a {
        color: #1d4ed8;
        text-decoration: none;
      }
      #s3WordEditor section[${TOC_ATTR}="1"] a:hover {
        text-decoration: underline;
      }
      #s3WordEditor section[${INDEX_ATTR}="1"] {
        margin: 24px 0 10px;
        padding: 14px 18px;
        border: 1px solid #cbd5e1;
        border-top: 3px solid #0f172a;
        border-radius: 8px;
        background: #f8fafc;
        color: #0f172a;
      }
      #s3WordEditor section[${INDEX_ATTR}="1"] .r3WOut_idxTitle {
        margin: 0 0 10px;
        font-size: 1.1em;
        font-weight: 700;
      }
      #s3WordEditor section[${INDEX_ATTR}="1"] .r3WOut_idxGrid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
        gap: 10px 18px;
      }
      #s3WordEditor section[${INDEX_ATTR}="1"] .r3WOut_idxLetter {
        font-weight: 800;
        font-size: 0.95em;
        border-bottom: 1px solid #cbd5e1;
        margin: 8px 0 4px;
        color: #1d4ed8;
      }
      #s3WordEditor .r3WOut_idxMark {
        border-bottom: 1px dotted #1d4ed8;
        cursor: help;
      }
      #s3WordEditor .r3WOut_xref {
        color: #1d4ed8;
        font-weight: 600;
        text-decoration: none;
        border-bottom: 1px solid rgba(29, 78, 216, 0.35);
      }
      #s3WordEditor figure.r3WOut_figWrap {
        margin: 14px 0;
        padding: 8px;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        text-align: center;
      }
      #s3WordEditor figure.r3WOut_figWrap figcaption {
        margin-top: 6px;
        font-size: 0.9em;
        color: #475569;
      }
      @media (pointer: coarse) {
        .r3WOut_input {
          font-size: 16px;
        }
        .r3WOut_select {
          font-size: 14px;
        }
      }
      @media (max-width: 600px) {
        .r3WOut_overlay {
          padding: 6px;
        }
        .r3WOut_dialog {
          max-height: calc(100dvh - 12px);
          height: calc(100dvh - 12px);
          border-radius: 12px;
        }
        .r3WOut_cardGrid {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureThemeStyles() {
    let el = byId(THEME_STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = THEME_STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = STYLE_SETS.map(function (s) { return s.css; }).join('\n');
  }

  /* -------------------- 1. Style Sets -------------------- */

  function applyStyleSet(id) {
    ensureBaseStyles();
    ensureThemeStyles();
    const targetId = String(id || 'default').trim();
    const ed = getEditor();
    const found = STYLE_SETS.find(function (s) { return s.id === targetId; });

    if (targetId === 'default' || targetId === 'reset' || !found) {
      state.activeTheme = 'default';
      saveStr(LS_THEME_KEY, 'default');
      if (ed) {
        ed.removeAttribute('data-r3wout-theme');
      }
      refreshModalIfOpen();
      if (targetId === 'default' || targetId === 'reset') {
        showToast('Document style reset to default.');
        return { ok: true, id: 'default', name: 'Default' };
      }
      return { ok: false, id: state.activeTheme, error: 'Unknown style set: ' + targetId };
    }

    state.activeTheme = found.id;
    saveStr(LS_THEME_KEY, found.id);
    if (ed) {
      ed.setAttribute('data-r3wout-theme', found.id);
    }
    refreshModalIfOpen();
    showToast('Applied style set: ' + found.name);
    return { ok: true, id: found.id, name: found.name };
  }

  /* -------------------- 2. Outline, Section Reorder & Auto-TOC -------------------- */

  function getOutline() {
    const ed = getEditor();
    if (!ed) return [];
    const nodes = ed.querySelectorAll('h1, h2, h3, h4');
    const items = [];
    const usedIds = new Set();

    nodes.forEach(function (node) {
      if (node.closest('section[' + TOC_ATTR + '="1"]') || node.closest('section[' + INDEX_ATTR + '="1"]')) {
        return;
      }
      const level = headingLevel(node);
      if (!level) return;
      const text = (node.textContent || '').replace(/\s+/g, ' ').trim() || ('Untitled H' + level);
      let hid = node.id ? String(node.id).trim() : '';
      if (!hid || usedIds.has(hid)) {
        let candidate = slugId('r3WOut_h_', text, items.length + 1);
        let n = 2;
        while (usedIds.has(candidate) || (byId(candidate) && byId(candidate) !== node)) {
          candidate = slugId('r3WOut_h_', text, items.length + 1) + '_' + n;
          n++;
        }
        hid = candidate;
        node.id = hid;
      }
      usedIds.add(hid);
      items.push({
        index: items.length,
        id: hid,
        level: level,
        text: text,
        element: node
      });
    });

    return items;
  }

  function jumpToId(id) {
    const ed = getEditor();
    if (!ed || !id) return false;
    let target = byId(id);
    if (!target || !ed.contains(target)) {
      const esc = String(id).replace(/["\\]/g, '\\$&');
      target = ed.querySelector('[id="' + esc + '"]');
    }
    if (!target) {
      showToast('Target element not found in editor.', 'warn');
      return false;
    }
    flashElement(target);
    return true;
  }

  function changeHeadingLevel(index, delta) {
    const ed = getEditor();
    if (!ed) return false;
    const outline = getOutline();
    const item = outline[index];
    if (!item || !item.element || !item.element.parentNode) return false;
    const newLevel = Math.max(1, Math.min(4, item.level + delta));
    if (newLevel === item.level) return false;

    const oldEl = item.element;
    const newEl = document.createElement('h' + newLevel);
    for (let i = 0; i < oldEl.attributes.length; i++) {
      const attr = oldEl.attributes[i];
      newEl.setAttribute(attr.name, attr.value);
    }
    while (oldEl.firstChild) {
      newEl.appendChild(oldEl.firstChild);
    }
    oldEl.parentNode.replaceChild(newEl, oldEl);
    notifyEditorChanged(ed);
    refreshModalIfOpen();
    showToast('Changed to H' + newLevel + ': ' + item.text.slice(0, 32));
    return true;
  }

  function collectSectionSlice(headingEl, level) {
    const slice = [headingEl];
    let cur = headingEl.nextSibling;
    while (cur) {
      if (cur.nodeType === 1) {
        if (isReservedSection(cur)) break;
        const lv = headingLevel(cur);
        if (lv > 0 && lv <= level) break;
      }
      slice.push(cur);
      cur = cur.nextSibling;
    }
    return slice;
  }

  function moveSection(index, direction) {
    const ed = getEditor();
    if (!ed) return false;
    const outline = getOutline();
    const item = outline[index];
    if (!item || !item.element) return false;
    const hEl = item.element;
    const parent = hEl.parentNode;
    if (!parent) return false;

    // Collect siblings in the same parent container for safe structural reorder
    const level = item.level;
    const currentSlice = collectSectionSlice(hEl, level);
    const currentSet = new Set(currentSlice);

    if (direction < 0) {
      // Find the preceding heading in the same parent with level <= current level
      let prevHeading = null;
      let scan = hEl.previousSibling;
      while (scan) {
        if (scan.nodeType === 1) {
          if (isReservedSection(scan)) {
            scan = scan.previousSibling;
            continue;
          }
          const lv = headingLevel(scan);
          if (lv > 0 && lv <= level) {
            prevHeading = scan;
            break;
          }
        }
        scan = scan.previousSibling;
      }
      if (!prevHeading) return false;
      const frag = document.createDocumentFragment();
      currentSlice.forEach(function (n) { frag.appendChild(n); });
      parent.insertBefore(frag, prevHeading);
    } else {
      // Find the node right after the current section slice
      const lastNode = currentSlice[currentSlice.length - 1];
      let nextHeading = lastNode ? lastNode.nextSibling : null;
      while (nextHeading && (nextHeading.nodeType !== 1 || headingLevel(nextHeading) === 0 || isReservedSection(nextHeading))) {
        if (nextHeading.nodeType === 1 && isReservedSection(nextHeading)) {
          nextHeading = null;
          break;
        }
        nextHeading = nextHeading.nextSibling;
      }
      if (!nextHeading || currentSet.has(nextHeading)) return false;
      const nextLvl = headingLevel(nextHeading);
      if (nextLvl > 0 && nextLvl < level) return false;
      const nextSlice = collectSectionSlice(nextHeading, nextLvl);
      const anchorAfterNext = nextSlice[nextSlice.length - 1].nextSibling;
      const frag = document.createDocumentFragment();
      currentSlice.forEach(function (n) { frag.appendChild(n); });
      if (anchorAfterNext) {
        parent.insertBefore(frag, anchorAfterNext);
      } else {
        parent.appendChild(frag);
      }
    }

    notifyEditorChanged(ed);
    refreshModalIfOpen();
    showToast('Moved section ' + (direction < 0 ? 'up' : 'down') + ': ' + item.text.slice(0, 28));
    return true;
  }

  function insertAutoToc() {
    const ed = getEditor();
    if (!ed) {
      showToast('Word editor (#s3WordEditor) not found.', 'warn');
      return { ok: false, count: 0 };
    }
    const outline = getOutline();
    if (!outline.length) {
      showToast('No H1–H4 headings found to build TOC.', 'warn');
      return { ok: false, count: 0 };
    }

    let section = ed.querySelector('section[' + TOC_ATTR + '="1"]');
    const isUpdate = !!section;
    if (!section) {
      section = document.createElement('section');
      section.setAttribute(TOC_ATTR, '1');
      section.setAttribute('aria-label', 'Table of Contents');
    } else {
      while (section.firstChild) section.removeChild(section.firstChild);
    }

    const title = document.createElement('p');
    title.className = 'r3WOut_tocTitle';
    title.textContent = 'Table of Contents';
    section.appendChild(title);

    const ul = document.createElement('ul');
    outline.forEach(function (item) {
      const li = document.createElement('li');
      li.style.paddingLeft = ((item.level - 1) * 16) + 'px';
      const a = document.createElement('a');
      a.setAttribute('href', '#' + item.id);
      a.setAttribute('data-r3wout-ref', item.id);
      a.className = 'r3WOut_xref';
      a.textContent = item.text;
      li.appendChild(a);
      ul.appendChild(li);
    });
    section.appendChild(ul);

    if (!isUpdate) {
      const firstChild = ed.firstChild;
      if (firstChild) {
        ed.insertBefore(section, firstChild);
      } else {
        ed.appendChild(section);
      }
    }

    notifyEditorChanged(ed);
    refreshModalIfOpen();
    showToast((isUpdate ? 'Updated' : 'Inserted') + ' Table of Contents (' + outline.length + ' headings).');
    return { ok: true, updated: isUpdate, count: outline.length };
  }

  /* -------------------- 3. Auto-Captioning, Cross-Refs & A-Z Index -------------------- */

  function stripLeadingLabel(text, kind) {
    const re = kind === 'fig'
      ? /^\s*(?:Figure|Fig\.?)\s*\d+\s*[:.\-\u2014]?\s*/i
      : /^\s*(?:Table|Tbl\.?)\s*\d+\s*[:.\-\u2014]?\s*/i;
    return String(text || '').replace(re, '').trim();
  }

  function numberFiguresAndTables() {
    const ed = getEditor();
    if (!ed) {
      showToast('Word editor (#s3WordEditor) not found.', 'warn');
      return { ok: false, figures: 0, tables: 0, items: [] };
    }

    let figCount = 0;
    let tblCount = 0;
    const items = [];

    // 1. Existing <figure> blocks and standalone <img> elements
    const imgsAndFigs = Array.from(ed.querySelectorAll('figure, img')).filter(function (el) {
      if (el.closest('section[' + TOC_ATTR + '="1"]') || el.closest('section[' + INDEX_ATTR + '="1"]')) {
        return false;
      }
      if (el.tagName === 'IMG' && el.closest('figure')) {
        return false;
      }
      return true;
    });

    imgsAndFigs.forEach(function (node) {
      figCount++;
      const figId = 'fig-' + figCount;
      let fig = node;
      let customText = '';

      if (node.tagName === 'IMG') {
        fig = document.createElement('figure');
        fig.className = 'r3WOut_figWrap';
        fig.setAttribute('data-r3wout-fig', String(figCount));
        customText = stripLeadingLabel(node.getAttribute('alt') || node.getAttribute('title') || '', 'fig');
        if (node.parentNode) {
          node.parentNode.insertBefore(fig, node);
          fig.appendChild(node);
        }
      } else {
        fig.classList.add('r3WOut_figWrap');
        fig.setAttribute('data-r3wout-fig', String(figCount));
      }

      fig.id = figId;
      let cap = fig.querySelector('figcaption');
      if (cap) {
        customText = stripLeadingLabel(cap.textContent, 'fig') || customText;
      } else {
        cap = document.createElement('figcaption');
        fig.appendChild(cap);
      }
      const label = 'Figure ' + figCount + (customText ? ': ' + customText : '');
      cap.textContent = label;
      items.push({ kind: 'fig', number: figCount, id: figId, label: 'Figure ' + figCount, fullText: label });
    });

    // 2. <table> elements
    const tables = Array.from(ed.querySelectorAll('table')).filter(function (el) {
      return !el.closest('section[' + TOC_ATTR + '="1"]') && !el.closest('section[' + INDEX_ATTR + '="1"]');
    });

    tables.forEach(function (tbl) {
      tblCount++;
      const tblId = 'tbl-' + tblCount;
      tbl.id = tblId;
      tbl.setAttribute('data-r3wout-tbl', String(tblCount));
      let cap = tbl.querySelector(':scope > caption') || tbl.querySelector('caption');
      let customText = '';
      if (cap) {
        customText = stripLeadingLabel(cap.textContent, 'tbl');
      } else {
        cap = document.createElement('caption');
        tbl.insertBefore(cap, tbl.firstChild);
      }
      const label = 'Table ' + tblCount + (customText ? ': ' + customText : '');
      cap.textContent = label;
      items.push({ kind: 'tbl', number: tblCount, id: tblId, label: 'Table ' + tblCount, fullText: label });
    });

    notifyEditorChanged(ed);
    refreshModalIfOpen();
    showToast('Numbered ' + figCount + ' figure(s) and ' + tblCount + ' table(s).');
    return { ok: true, figures: figCount, tables: tblCount, items: items };
  }

  function getCrossRefTargets() {
    const ed = getEditor();
    if (!ed) return [];
    const targets = [];
    ed.querySelectorAll('figure[id^="fig-"]').forEach(function (fig) {
      const cap = fig.querySelector('figcaption');
      targets.push({
        id: fig.id,
        kind: 'Figure',
        label: fig.id.replace('fig-', 'Figure '),
        detail: cap ? cap.textContent.trim() : fig.id
      });
    });
    ed.querySelectorAll('table[id^="tbl-"]').forEach(function (tbl) {
      const cap = tbl.querySelector('caption');
      targets.push({
        id: tbl.id,
        kind: 'Table',
        label: tbl.id.replace('tbl-', 'Table '),
        detail: cap ? cap.textContent.trim() : tbl.id
      });
    });
    getOutline().forEach(function (h) {
      targets.push({
        id: h.id,
        kind: 'H' + h.level,
        label: h.text,
        detail: 'H' + h.level + ' · ' + h.text
      });
    });
    return targets;
  }

  function insertCrossRef(targetId, labelText) {
    const ed = getEditor();
    if (!ed || !targetId) return false;
    const a = document.createElement('a');
    a.setAttribute('href', '#' + targetId);
    a.setAttribute('data-r3wout-ref', targetId);
    a.className = 'r3WOut_xref';
    a.textContent = String(labelText || targetId);

    if (state.savedRange && ed.contains(state.savedRange.commonAncestorContainer)) {
      try {
        const range = state.savedRange;
        range.collapse(false);
        range.insertNode(a);
        range.setStartAfter(a);
        range.collapse(true);
        const space = document.createTextNode(' ');
        range.insertNode(space);
        range.setStartAfter(space);
        range.collapse(true);
        state.savedRange = range;
      } catch (_) {
        ed.appendChild(document.createTextNode(' '));
        ed.appendChild(a);
      }
    } else {
      const idxSec = ed.querySelector('section[' + INDEX_ATTR + '="1"]');
      const p = document.createElement('p');
      p.appendChild(a);
      if (idxSec) ed.insertBefore(p, idxSec);
      else ed.appendChild(p);
    }

    notifyEditorChanged(ed);
    showToast('Inserted cross-reference to ' + a.textContent);
    return true;
  }

  function wrapFirstOccurrence(ed, term, markerId, seeAlso) {
    const walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.parentElement) return NodeFilter.FILTER_REJECT;
        if (node.parentElement.closest('section[' + TOC_ATTR + '="1"]') ||
            node.parentElement.closest('section[' + INDEX_ATTR + '="1"]') ||
            node.parentElement.classList.contains('r3WOut_idxMark')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const lower = term.toLowerCase();
    let cur;
    while ((cur = walker.nextNode())) {
      const val = cur.nodeValue || '';
      const pos = val.toLowerCase().indexOf(lower);
      if (pos !== -1) {
        const before = document.createTextNode(val.slice(0, pos));
        const span = document.createElement('span');
        span.className = 'r3WOut_idxMark';
        span.id = markerId;
        span.setAttribute('data-r3wout-term', term);
        if (seeAlso) span.setAttribute('data-r3wout-see', seeAlso);
        span.textContent = val.slice(pos, pos + term.length);
        const after = document.createTextNode(val.slice(pos + term.length));
        const parent = cur.parentNode;
        parent.insertBefore(before, cur);
        parent.insertBefore(span, cur);
        parent.insertBefore(after, cur);
        parent.removeChild(cur);
        return true;
      }
    }
    return false;
  }

  function addIndexTerm(rawTerm, rawSeeAlso) {
    const ed = getEditor();
    const term = String(rawTerm || '').replace(/\s+/g, ' ').trim();
    const seeAlso = String(rawSeeAlso || '').replace(/\s+/g, ' ').trim();
    if (!term) {
      showToast('Enter an index term first.', 'warn');
      return false;
    }

    const markerId = slugId('r3WOut_idx_', term, Date.now().toString(36).slice(-4));
    let taggedInDoc = false;

    if (ed) {
      // First try wrapping the user's saved selection if it matches or is non-empty
      if (state.savedRange && !state.savedRange.collapsed && ed.contains(state.savedRange.commonAncestorContainer)) {
        try {
          const span = document.createElement('span');
          span.className = 'r3WOut_idxMark';
          span.id = markerId;
          span.setAttribute('data-r3wout-term', term);
          if (seeAlso) span.setAttribute('data-r3wout-see', seeAlso);
          span.appendChild(state.savedRange.extractContents());
          state.savedRange.insertNode(span);
          taggedInDoc = true;
        } catch (_) {
          taggedInDoc = false;
        }
      }
      if (!taggedInDoc) {
        taggedInDoc = wrapFirstOccurrence(ed, term, markerId, seeAlso);
      }
      if (taggedInDoc) notifyEditorChanged(ed);
    }

    const exists = state.indexTerms.find(function (t) {
      return t.term.toLowerCase() === term.toLowerCase();
    });
    if (exists) {
      if (seeAlso) exists.seeAlso = seeAlso;
      if (taggedInDoc) exists.markerId = markerId;
    } else {
      state.indexTerms.push({
        term: term,
        seeAlso: seeAlso,
        markerId: taggedInDoc ? markerId : ''
      });
    }
    saveJson(LS_INDEX_KEY, state.indexTerms);
    refreshModalIfOpen();
    showToast(taggedInDoc ? ('Tagged "' + term + '" in document.') : ('Added "' + term + '" to index list.'));
    return true;
  }

  function removeIndexTerm(term) {
    const lower = String(term || '').toLowerCase();
    state.indexTerms = state.indexTerms.filter(function (t) {
      return t.term.toLowerCase() !== lower;
    });
    saveJson(LS_INDEX_KEY, state.indexTerms);
    const ed = getEditor();
    if (ed) {
      ed.querySelectorAll('.r3WOut_idxMark').forEach(function (span) {
        if ((span.getAttribute('data-r3wout-term') || '').toLowerCase() === lower) {
          const parent = span.parentNode;
          while (span.firstChild) parent.insertBefore(span.firstChild, span);
          parent.removeChild(span);
        }
      });
      notifyEditorChanged(ed);
    }
    refreshModalIfOpen();
    showToast('Removed index term: ' + term);
  }

  function collectMergedIndexEntries(ed) {
    const map = new Map();
    state.indexTerms.forEach(function (entry) {
      if (!entry || !entry.term) return;
      const key = entry.term.toLowerCase();
      map.set(key, {
        term: entry.term,
        seeAlso: entry.seeAlso || '',
        markerIds: entry.markerId ? [entry.markerId] : []
      });
    });

    if (ed) {
      ed.querySelectorAll('.r3WOut_idxMark[data-r3wout-term]').forEach(function (span, i) {
        const term = String(span.getAttribute('data-r3wout-term') || '').trim();
        if (!term) return;
        if (!span.id) span.id = slugId('r3WOut_idx_', term, i + 1);
        const key = term.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            term: term,
            seeAlso: span.getAttribute('data-r3wout-see') || '',
            markerIds: [span.id]
          });
        } else {
          const rec = map.get(key);
          if (!rec.seeAlso && span.getAttribute('data-r3wout-see')) {
            rec.seeAlso = span.getAttribute('data-r3wout-see');
          }
          if (rec.markerIds.indexOf(span.id) === -1) {
            rec.markerIds.push(span.id);
          }
        }
      });
    }

    return Array.from(map.values()).sort(function (a, b) {
      return a.term.localeCompare(b.term, undefined, { sensitivity: 'base' });
    });
  }

  function buildIndex() {
    const ed = getEditor();
    if (!ed) {
      showToast('Word editor (#s3WordEditor) not found.', 'warn');
      return { ok: false, count: 0 };
    }
    const entries = collectMergedIndexEntries(ed);
    if (!entries.length) {
      showToast('Tag at least one index term before building the index.', 'warn');
      return { ok: false, count: 0 };
    }

    let section = ed.querySelector('section[' + INDEX_ATTR + '="1"]');
    const isUpdate = !!section;
    if (!section) {
      section = document.createElement('section');
      section.setAttribute(INDEX_ATTR, '1');
      section.setAttribute('aria-label', 'Index');
    } else {
      while (section.firstChild) section.removeChild(section.firstChild);
    }

    const title = document.createElement('p');
    title.className = 'r3WOut_idxTitle';
    title.textContent = 'Index (A–Z)';
    section.appendChild(title);

    const groups = new Map();
    entries.forEach(function (entry) {
      const ch = entry.term.charAt(0).toUpperCase();
      const letter = /[A-Z]/.test(ch) ? ch : '#';
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter).push(entry);
    });

    const letters = Array.from(groups.keys()).sort(function (a, b) {
      if (a === '#') return 1;
      if (b === '#') return -1;
      return a.localeCompare(b);
    });

    const grid = document.createElement('div');
    grid.className = 'r3WOut_idxGrid';

    letters.forEach(function (letter) {
      const groupDiv = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'r3WOut_idxLetter';
      head.textContent = letter;
      groupDiv.appendChild(head);

      groups.get(letter).forEach(function (entry) {
        const line = document.createElement('div');
        line.style.fontSize = '0.9em';
        line.style.margin = '3px 0';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = entry.term;
        line.appendChild(nameSpan);

        const validIds = entry.markerIds.filter(function (id) {
          return !!ed.querySelector('[id="' + String(id).replace(/["\\]/g, '\\$&') + '"]');
        });
        if (validIds.length) {
          line.appendChild(document.createTextNode(' '));
          validIds.forEach(function (id, idx) {
            if (idx > 0) line.appendChild(document.createTextNode(', '));
            const a = document.createElement('a');
            a.setAttribute('href', '#' + id);
            a.setAttribute('data-r3wout-ref', id);
            a.className = 'r3WOut_xref';
            a.textContent = '[' + (idx + 1) + ']';
            line.appendChild(a);
          });
        }
        if (entry.seeAlso) {
          const see = document.createElement('em');
          see.style.color = '#475569';
          see.textContent = ' — See also: ' + entry.seeAlso;
          line.appendChild(see);
        }
        groupDiv.appendChild(line);
      });

      grid.appendChild(groupDiv);
    });

    section.appendChild(grid);
    if (!isUpdate) {
      ed.appendChild(section);
    }

    notifyEditorChanged(ed);
    refreshModalIfOpen();
    showToast((isUpdate ? 'Updated' : 'Built') + ' A–Z Index (' + entries.length + ' terms).');
    return { ok: true, updated: isUpdate, count: entries.length };
  }

  /* -------------------- Modal UI -------------------- */

  function setPanelActive(modal, tabName) {
    state.activeTab = tabName;
    modal.querySelectorAll('.r3WOut_tab').forEach(function (btn) {
      btn.setAttribute('aria-selected', btn.dataset.tab === tabName ? 'true' : 'false');
    });
    modal.querySelectorAll('.r3WOut_panel').forEach(function (panel) {
      panel.setAttribute('data-active', panel.dataset.panel === tabName ? 'true' : 'false');
    });
    renderActiveTab(modal);
  }

  function renderStylesTab(panel) {
    while (panel.firstChild) panel.removeChild(panel.firstChild);

    const bar = document.createElement('div');
    bar.className = 'r3WOut_bar';
    const info = document.createElement('div');
    info.className = 'r3WOut_helper';
    info.style.margin = '0';
    const activeObj = STYLE_SETS.find(function (s) { return s.id === state.activeTheme; });
    info.textContent = 'Active theme: ' + (activeObj ? activeObj.name : 'Default Editor Styling');
    bar.appendChild(info);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'r3WOut_btn';
    resetBtn.textContent = 'Reset to Default';
    resetBtn.addEventListener('click', function () { applyStyleSet('default'); });
    bar.appendChild(resetBtn);
    panel.appendChild(bar);

    const grid = document.createElement('div');
    grid.className = 'r3WOut_cardGrid';

    STYLE_SETS.forEach(function (s) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'r3WOut_themeCard';
      card.setAttribute('data-selected', state.activeTheme === s.id ? 'true' : 'false');

      const preview = document.createElement('div');
      preview.className = 'r3WOut_themePreview';
      preview.style.background = s.previewBg;
      preview.style.color = s.previewFg;
      preview.style.fontFamily = s.previewFont;

      const ph = document.createElement('div');
      ph.className = 'r3WOut_themePreviewH';
      ph.style.color = s.previewAccent;
      ph.textContent = 'Heading Aa';
      preview.appendChild(ph);

      const pp = document.createElement('div');
      pp.className = 'r3WOut_themePreviewP';
      pp.textContent = 'Body copy, blockquotes, and structured tables adapt live inside Word Studio.';
      preview.appendChild(pp);
      card.appendChild(preview);

      const meta = document.createElement('div');
      meta.className = 'r3WOut_themeMeta';
      const nm = document.createElement('span');
      nm.className = 'r3WOut_themeName';
      nm.textContent = s.name;
      meta.appendChild(nm);
      const badge = document.createElement('span');
      badge.className = 'r3WOut_badge';
      badge.textContent = s.badge;
      meta.appendChild(badge);
      card.appendChild(meta);

      const desc = document.createElement('div');
      desc.className = 'r3WOut_themeDesc';
      desc.textContent = s.desc;
      card.appendChild(desc);

      card.addEventListener('click', function () { applyStyleSet(s.id); });
      grid.appendChild(card);
    });

    panel.appendChild(grid);
  }

  function renderOutlineTab(panel) {
    while (panel.firstChild) panel.removeChild(panel.firstChild);
    const outline = getOutline();

    const bar = document.createElement('div');
    bar.className = 'r3WOut_bar';
    const info = document.createElement('div');
    info.className = 'r3WOut_helper';
    info.style.margin = '0';
    info.textContent = outline.length + ' heading(s) detected (H1–H4). Move sections safely or insert an Auto-TOC.';
    bar.appendChild(info);

    const group = document.createElement('div');
    group.className = 'r3WOut_btnGroup';

    const tocBtn = document.createElement('button');
    tocBtn.type = 'button';
    tocBtn.className = 'r3WOut_btn r3WOut_btnPrimary';
    tocBtn.textContent = 'Insert / Update Auto-TOC';
    tocBtn.addEventListener('click', function () { insertAutoToc(); });
    group.appendChild(tocBtn);

    const refBtn = document.createElement('button');
    refBtn.type = 'button';
    refBtn.className = 'r3WOut_btn';
    refBtn.textContent = 'Refresh';
    refBtn.addEventListener('click', function () { renderOutlineTab(panel); });
    group.appendChild(refBtn);

    bar.appendChild(group);
    panel.appendChild(bar);

    if (!outline.length) {
      const empty = document.createElement('div');
      empty.className = 'r3WOut_empty';
      empty.textContent = 'No H1–H4 headings found in #s3WordEditor yet. Add headings to build and reorder your document outline.';
      panel.appendChild(empty);
      return;
    }

    const list = document.createElement('div');
    list.className = 'r3WOut_outlineList';

    outline.forEach(function (item, idx) {
      const row = document.createElement('div');
      row.className = 'r3WOut_outlineRow';
      row.style.marginLeft = Math.min(3, item.level - 1) * 18 + 'px';

      const pill = document.createElement('span');
      pill.className = 'r3WOut_levelPill';
      pill.textContent = 'H' + item.level;
      row.appendChild(pill);

      const jump = document.createElement('button');
      jump.type = 'button';
      jump.className = 'r3WOut_outlineJump';
      jump.textContent = item.text;
      jump.title = 'Jump to ' + item.text;
      jump.addEventListener('click', function () {
        jumpToId(item.id);
      });
      row.appendChild(jump);

      const actions = document.createElement('div');
      actions.className = 'r3WOut_rowActions';

      const promote = document.createElement('button');
      promote.type = 'button';
      promote.className = 'r3WOut_btn r3WOut_btnSm';
      promote.textContent = '← H' + Math.max(1, item.level - 1);
      promote.title = 'Promote heading level';
      promote.disabled = item.level <= 1;
      promote.addEventListener('click', function () { changeHeadingLevel(idx, -1); });
      actions.appendChild(promote);

      const demote = document.createElement('button');
      demote.type = 'button';
      demote.className = 'r3WOut_btn r3WOut_btnSm';
      demote.textContent = 'H' + Math.min(4, item.level + 1) + ' →';
      demote.title = 'Demote heading level';
      demote.disabled = item.level >= 4;
      demote.addEventListener('click', function () { changeHeadingLevel(idx, 1); });
      actions.appendChild(demote);

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'r3WOut_btn r3WOut_btnSm';
      up.textContent = '↑';
      up.title = 'Move section up';
      up.addEventListener('click', function () {
        if (!moveSection(idx, -1)) showToast('Cannot move section further up.', 'warn');
      });
      actions.appendChild(up);

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'r3WOut_btn r3WOut_btnSm';
      down.textContent = '↓';
      down.title = 'Move section down';
      down.addEventListener('click', function () {
        if (!moveSection(idx, 1)) showToast('Cannot move section further down.', 'warn');
      });
      actions.appendChild(down);

      row.appendChild(actions);
      list.appendChild(row);
    });

    panel.appendChild(list);
  }

  function renderCaptionsTab(panel) {
    while (panel.firstChild) panel.removeChild(panel.firstChild);

    // Captions box
    const capBox = document.createElement('div');
    capBox.className = 'r3WOut_sectionBox';
    const capTitle = document.createElement('h3');
    capTitle.className = 'r3WOut_sectionTitle';
    capTitle.textContent = 'Auto-Captioning (Figures & Tables)';
    capBox.appendChild(capTitle);

    const capHelp = document.createElement('p');
    capHelp.className = 'r3WOut_helper';
    capHelp.textContent = 'Automatically wraps images in <figure id="fig-N"> with <figcaption>, adds <caption id="tbl-N"> to tables, and preserves existing caption text.';
    capBox.appendChild(capHelp);

    const capBtn = document.createElement('button');
    capBtn.type = 'button';
    capBtn.className = 'r3WOut_btn r3WOut_btnPrimary';
    capBtn.textContent = 'Number Figures & Tables';
    capBtn.addEventListener('click', function () { numberFiguresAndTables(); });
    capBox.appendChild(capBtn);
    panel.appendChild(capBox);

    // Cross-references box
    const xrefBox = document.createElement('div');
    xrefBox.className = 'r3WOut_sectionBox';
    const xrefTitle = document.createElement('h3');
    xrefTitle.className = 'r3WOut_sectionTitle';
    xrefTitle.textContent = 'Insert Clickable Cross-Reference';
    xrefBox.appendChild(xrefTitle);

    const targets = getCrossRefTargets();
    if (!targets.length) {
      const none = document.createElement('div');
      none.className = 'r3WOut_empty';
      none.textContent = 'No numbered figures, tables, or headings yet. Click "Number Figures & Tables" above or add H1–H4 headings.';
      xrefBox.appendChild(none);
    } else {
      const row = document.createElement('div');
      row.className = 'r3WOut_formRow';

      const sel = document.createElement('select');
      sel.className = 'r3WOut_select';
      sel.id = 'r3WOut_xrefSelect';
      sel.style.flex = '1';
      targets.forEach(function (t) {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.dataset.label = t.label;
        opt.textContent = '[' + t.kind + '] ' + t.detail;
        sel.appendChild(opt);
      });
      row.appendChild(sel);

      const insBtn = document.createElement('button');
      insBtn.type = 'button';
      insBtn.className = 'r3WOut_btn r3WOut_btnPrimary';
      insBtn.textContent = 'Insert Link';
      insBtn.addEventListener('click', function () {
        const opt = sel.options[sel.selectedIndex];
        if (!opt) return;
        insertCrossRef(opt.value, opt.dataset.label || opt.textContent);
      });
      row.appendChild(insBtn);

      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'r3WOut_btn';
      jumpBtn.textContent = 'Jump';
      jumpBtn.addEventListener('click', function () {
        if (sel.value) jumpToId(sel.value);
      });
      row.appendChild(jumpBtn);

      xrefBox.appendChild(row);
    }
    panel.appendChild(xrefBox);

    // Index box
    const idxBox = document.createElement('div');
    idxBox.className = 'r3WOut_sectionBox';
    const idxTitle = document.createElement('h3');
    idxTitle.className = 'r3WOut_sectionTitle';
    idxTitle.textContent = 'A–Z Back-of-Book Index';
    idxBox.appendChild(idxTitle);

    const idxHelp = document.createElement('p');
    idxHelp.className = 'r3WOut_helper';
    idxHelp.textContent = 'Tag key terms inside the document (uses selected text or first match), then build a sorted A–Z index section at the end.';
    idxBox.appendChild(idxHelp);

    const form = document.createElement('div');
    form.className = 'r3WOut_formRow';

    const termInput = document.createElement('input');
    termInput.type = 'text';
    termInput.className = 'r3WOut_input';
    termInput.id = 'r3WOut_idxTermInput';
    termInput.placeholder = 'Index term (e.g., Thermodynamics)';
    if (state.savedRange && !state.savedRange.collapsed) {
      const selTxt = String(state.savedRange.toString() || '').trim();
      if (selTxt && selTxt.length <= 60) termInput.value = selTxt;
    }
    form.appendChild(termInput);

    const seeInput = document.createElement('input');
    seeInput.type = 'text';
    seeInput.className = 'r3WOut_input';
    seeInput.id = 'r3WOut_idxSeeInput';
    seeInput.placeholder = 'See also (optional)';
    form.appendChild(seeInput);

    const tagBtn = document.createElement('button');
    tagBtn.type = 'button';
    tagBtn.className = 'r3WOut_btn';
    tagBtn.textContent = '+ Tag Term';
    tagBtn.addEventListener('click', function () {
      if (addIndexTerm(termInput.value, seeInput.value)) {
        termInput.value = '';
        seeInput.value = '';
      }
    });
    form.appendChild(tagBtn);

    const buildBtn = document.createElement('button');
    buildBtn.type = 'button';
    buildBtn.className = 'r3WOut_btn r3WOut_btnPrimary';
    buildBtn.textContent = 'Build / Update A–Z Index';
    buildBtn.addEventListener('click', function () { buildIndex(); });
    form.appendChild(buildBtn);

    idxBox.appendChild(form);

    const entries = collectMergedIndexEntries(getEditor());
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'r3WOut_empty';
      empty.textContent = 'No index terms tagged yet.';
      idxBox.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'r3WOut_list';
      entries.forEach(function (entry) {
        const li = document.createElement('div');
        li.className = 'r3WOut_listItem';

        const txt = document.createElement('span');
        txt.className = 'r3WOut_listItemText';
        txt.textContent = entry.term +
          (entry.markerIds.length ? ' (' + entry.markerIds.length + ' ref)' : '') +
          (entry.seeAlso ? ' · See: ' + entry.seeAlso : '');
        li.appendChild(txt);

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'r3WOut_btn r3WOut_btnSm r3WOut_btnDanger';
        del.textContent = 'Remove';
        del.addEventListener('click', function () { removeIndexTerm(entry.term); });
        li.appendChild(del);

        list.appendChild(li);
      });
      idxBox.appendChild(list);
    }

    panel.appendChild(idxBox);
  }

  function renderActiveTab(modal) {
    if (!modal) return;
    if (state.activeTab === 'styles') {
      const p = modal.querySelector('[data-panel="styles"]');
      if (p) renderStylesTab(p);
    } else if (state.activeTab === 'outline') {
      const p = modal.querySelector('[data-panel="outline"]');
      if (p) renderOutlineTab(p);
    } else if (state.activeTab === 'captions') {
      const p = modal.querySelector('[data-panel="captions"]');
      if (p) renderCaptionsTab(p);
    }
  }

  function refreshModalIfOpen() {
    const modal = byId(MODAL_ID);
    if (modal) renderActiveTab(modal);
  }

  function buildModal() {
    const overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.className = 'r3WOut_overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Word Styles, Outline & Index');

    const dialog = document.createElement('div');
    dialog.className = 'r3WOut_dialog';

    const header = document.createElement('div');
    header.className = 'r3WOut_header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'r3WOut_titleWrap';
    const h2 = document.createElement('h2');
    h2.className = 'r3WOut_title';
    h2.textContent = 'Word Styles, Outline & Index';
    titleWrap.appendChild(h2);
    const sub = document.createElement('p');
    sub.className = 'r3WOut_subtitle';
    sub.textContent = 'Theme switcher, interactive section reorder, auto-TOC, captions & A–Z index';
    titleWrap.appendChild(sub);
    header.appendChild(titleWrap);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'r3WOut_closeBtn';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closeModal);
    header.appendChild(closeBtn);
    dialog.appendChild(header);

    const tabs = document.createElement('div');
    tabs.className = 'r3WOut_tabs';
    tabs.setAttribute('role', 'tablist');
    [
      { id: 'styles', label: 'Style Sets' },
      { id: 'outline', label: 'Outline & TOC' },
      { id: 'captions', label: 'Captions & Index' }
    ].forEach(function (t) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'r3WOut_tab';
      b.setAttribute('role', 'tab');
      b.dataset.tab = t.id;
      b.textContent = t.label;
      b.addEventListener('click', function () { setPanelActive(overlay, t.id); });
      tabs.appendChild(b);
    });
    dialog.appendChild(tabs);

    const body = document.createElement('div');
    body.className = 'r3WOut_body';
    ['styles', 'outline', 'captions'].forEach(function (id) {
      const p = document.createElement('div');
      p.className = 'r3WOut_panel';
      p.dataset.panel = id;
      body.appendChild(p);
    });
    dialog.appendChild(body);

    const footer = document.createElement('div');
    footer.className = 'r3WOut_footer';
    const status = document.createElement('span');
    status.textContent = getEditor() ? 'Connected to #s3WordEditor' : 'Open Word Studio to apply changes';
    footer.appendChild(status);

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'r3WOut_btn';
    doneBtn.textContent = 'Close';
    doneBtn.addEventListener('click', closeModal);
    footer.appendChild(doneBtn);
    dialog.appendChild(footer);

    overlay.appendChild(dialog);
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) closeModal();
    });

    return overlay;
  }

  function onKeyDown(ev) {
    if (ev.key === 'Escape' && byId(MODAL_ID)) {
      closeModal();
    }
  }

  function openModal(tab) {
    ensureBaseStyles();
    ensureThemeStyles();
    if (state.activeTheme && state.activeTheme !== 'default') {
      const edLazy = getEditor();
      if (edLazy) edLazy.setAttribute('data-r3wout-theme', state.activeTheme);
    }
    captureSelection();
    const targetTab = (tab === 'outline' || tab === 'captions' || tab === 'styles') ? tab : state.activeTab || 'styles';
    let modal = byId(MODAL_ID);
    if (!modal) {
      modal = buildModal();
      document.body.appendChild(modal);
      document.addEventListener('keydown', onKeyDown);
    }
    setPanelActive(modal, targetTab);
    return true;
  }

  function closeModal() {
    const modal = byId(MODAL_ID);
    if (modal && modal.parentNode) {
      modal.parentNode.removeChild(modal);
    }
    document.removeEventListener('keydown', onKeyDown);
    return true;
  }

  /* -------------------- Editor Link Delegation -------------------- */

  function bindEditorClicks() {
    document.addEventListener('click', function (ev) {
      const link = ev.target && ev.target.closest ? ev.target.closest('#s3WordEditor a[data-r3wout-ref]') : null;
      if (!link) return;
      const targetId = link.getAttribute('data-r3wout-ref');
      if (targetId) {
        ev.preventDefault();
        jumpToId(targetId);
      }
    });
  }

  /* -------------------- Command Registration -------------------- */

  function registerCommand() {
    if (!window.SDSCmd) return false;
    const cmdDef = {
      id: 'r3-open-word-outline',
      label: 'Word: Styles, Outline & Index',
      category: 'Word',
      module: 'word',
      keywords: 'style sets theme outline toc table of contents captions figures index cross reference',
      run: function () { return openModal('styles'); }
    };
    if (typeof window.SDSCmd.register === 'function') {
      try {
        window.SDSCmd.register(cmdDef);
        return true;
      } catch (_) {}
    }
    if (typeof window.SDSCmd.registerMany === 'function') {
      try {
        window.SDSCmd.registerMany([cmdDef]);
        return true;
      } catch (_) {}
    }
    return false;
  }

  /* -------------------- Public API -------------------- */

  const api = {
    open: openModal,
    close: closeModal,
    applyStyleSet: applyStyleSet,
    getOutline: getOutline,
    insertAutoToc: insertAutoToc,
    numberFiguresAndTables: numberFiguresAndTables,
    buildIndex: buildIndex
  };

  window.__sdsR3WordOutline = api;

  function init() {
    ensureBaseStyles();
    ensureThemeStyles();
    bindEditorClicks();
    if (state.activeTheme && state.activeTheme !== 'default') {
      const ed = getEditor();
      if (ed) ed.setAttribute('data-r3wout-theme', state.activeTheme);
    }
    if (!registerCommand()) {
      setTimeout(registerCommand, 300);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
;


/* === Wave 4 Pack: r4_01_word_bibliography_footnotes_equations.js === */
(function () {
  'use strict';

  if (window.__sdsR4WordScholar) return;

  var STORAGE_BIB_KEY = 'r4wsch_bib_v1';
  var STORAGE_LAYOUT_KEY = 'r4wsch_layout_v1';
  var STYLE_UI_ID = 'r4WSch_uiStyle';
  var STYLE_LAYOUT_ID = 'r4WSch_layoutStyle';
  var MODAL_ID = 'r4WSch_modal';

  var DEFAULT_LAYOUT = {
    columns: 1,
    columnGap: 28,
    columnRule: true,
    headerText: '',
    footerText: '',
    watermarkPreset: 'NONE',
    watermarkCustom: '',
    watermarkOpacity: 0.14
  };

  var state = {
    activeTab: 'bibtex',
    style: 'apa7',
    inlineFormat: 'auto', // 'auto' | 'numeric' | 'author-year'
    noteMode: 'footnotes', // 'footnotes' | 'endnotes'
    entries: [],
    layout: Object.assign({}, DEFAULT_LAYOUT),
    savedRange: null,
    isOpen: false,
    modalEl: null,
    statusTimer: null
  };

  /* -------------------- Utilities -------------------- */

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escCssString(val) {
    return String(val == null ? '' : val)
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/</g, '\\3c ')
      .replace(/\r/g, '')
      .replace(/\n/g, ' ');
  }

  function getEditor() {
    return document.getElementById('s3WordEditor');
  }

  function dispatchEditorInput(ed) {
    var target = ed || getEditor();
    if (!target) return;
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function cloneRangeInsideEditor() {
    var ed = getEditor();
    if (!ed) return null;
    var sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.rangeCount === 0) return null;
    var range = sel.getRangeAt(0);
    if (!ed.contains(range.commonAncestorContainer)) return null;
    return range.cloneRange();
  }

  function captureSelection() {
    var r = cloneRangeInsideEditor();
    if (r) state.savedRange = r;
  }

  function insertNodeAtEditorCaret(node) {
    var ed = getEditor();
    if (!ed) return false;
    var range = null;
    if (state.savedRange && ed.contains(state.savedRange.commonAncestorContainer)) {
      range = state.savedRange.cloneRange();
    } else {
      var current = cloneRangeInsideEditor();
      if (current) range = current;
    }

    if (range) {
      // Avoid inserting inside a references/footnote generated block
      var anc = range.commonAncestorContainer;
      var ancEl = anc.nodeType === 1 ? anc : anc.parentElement;
      if (ancEl && (ancEl.closest('[data-r4wsch-refs="1"]') || ancEl.closest('[data-r4wsch-fnlist="1"]'))) {
        range = null;
      }
    }

    if (range) {
      range.deleteContents();
      range.insertNode(node);
      range.setStartAfter(node);
      range.setEndAfter(node);
      var sel = window.getSelection ? window.getSelection() : null;
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      state.savedRange = range.cloneRange();
    } else {
      // Insert before any generated bottom blocks
      var anchor = ed.querySelector('[data-r4wsch-fnlist="1"], [data-r4wsch-refs="1"]');
      if (anchor && anchor.parentNode === ed) {
        ed.insertBefore(node, anchor);
      } else {
        ed.appendChild(node);
      }
    }
    dispatchEditorInput(ed);
    return true;
  }

  /* -------------------- Storage (SDSStore 'meta' -> localStorage) -------------------- */

  function storeGet(key) {
    try {
      if (window.SDSStore && typeof window.SDSStore.get === 'function') {
        var res = window.SDSStore.get('meta', key);
        if (res && typeof res.then === 'function') {
          return res.then(function (val) {
            if (val != null) {
              var unwrapped = (typeof val === 'object' && 'value' in val) ? val.value : val;
              if (unwrapped != null) return unwrapped;
            }
            return readLocal(key);
          }).catch(function () {
            return readLocal(key);
          });
        }
        if (res != null) {
          var direct = (typeof res === 'object' && 'value' in res) ? res.value : res;
          if (direct != null) return Promise.resolve(direct);
        }
      }
    } catch (_) {
      /* fallback below */
    }
    return Promise.resolve(readLocal(key));
  }

  function storeSet(key, value) {
    writeLocal(key, value);
    try {
      if (window.SDSStore && typeof window.SDSStore.put === 'function') {
        var res = window.SDSStore.put('meta', { key: key, value: value });
        if (res && typeof res.then === 'function') {
          res.catch(function () { /* localStorage already updated */ });
        }
      }
    } catch (_) {
      /* ignore store errors */
    }
  }

  function readLocal(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeLocal(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      /* quota or disabled */
    }
  }

  function saveEntries() {
    storeSet(STORAGE_BIB_KEY, state.entries);
  }

  function saveLayout() {
    storeSet(STORAGE_LAYOUT_KEY, state.layout);
  }

  function hydrateStorage() {
    storeGet(STORAGE_BIB_KEY).then(function (data) {
      if (Array.isArray(data) && data.length > 0 && state.entries.length === 0) {
        state.entries = data;
        if (state.isOpen && state.activeTab === 'bibtex') renderTabBody();
      }
    });
    storeGet(STORAGE_LAYOUT_KEY).then(function (data) {
      if (data && typeof data === 'object') {
        state.layout = Object.assign({}, DEFAULT_LAYOUT, data);
        applyPrintLayout(state.layout);
        if (state.isOpen && state.activeTab === 'layout') renderTabBody();
      }
    });
  }

  /* -------------------- BibTeX Parser -------------------- */

  function cleanBibValue(raw) {
    var s = String(raw == null ? '' : raw).trim();
    // Remove outer matching braces or quotes iteratively once
    if (s.length >= 2) {
      var first = s.charAt(0);
      var last = s.charAt(s.length - 1);
      if ((first === '{' && last === '}') || (first === '"' && last === '"')) {
        s = s.slice(1, -1);
      }
    }
    // Strip inner grouping braces used for capitalization preservation, while keeping escaped braces
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '\\' && i + 1 < s.length) {
        var next = s.charAt(i + 1);
        if (next === '{' || next === '}' || next === '"' || next === '&' || next === '%' || next === '_') {
          out += next;
          i++;
          continue;
        }
        if (next === '-') {
          i++;
          continue;
        }
        out += ch;
      } else if (ch === '{' || ch === '}') {
        continue;
      } else {
        out += ch;
      }
    }
    return out
      .replace(/~/g, ' ')
      .replace(/--+/g, '\u2013')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function skipWs(str, pos) {
    while (pos < str.length && /\s/.test(str.charAt(pos))) pos++;
    return pos;
  }

  function readBracedValue(str, startPos) {
    // Assumes str[startPos] === '{'
    var depth = 0;
    var i = startPos;
    while (i < str.length) {
      var ch = str.charAt(i);
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return { raw: str.slice(startPos, i + 1), end: i + 1 };
        }
      }
      i++;
    }
    return { raw: str.slice(startPos), end: str.length };
  }

  function readQuotedValue(str, startPos) {
    // Assumes str[startPos] === '"'
    var braceDepth = 0;
    var i = startPos + 1;
    while (i < str.length) {
      var ch = str.charAt(i);
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '{') braceDepth++;
      else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
      else if (ch === '"' && braceDepth === 0) {
        return { raw: str.slice(startPos, i + 1), end: i + 1 };
      }
      i++;
    }
    return { raw: str.slice(startPos), end: str.length };
  }

  function parseBibtex(input) {
    var text = String(input == null ? '' : input);
    var supported = { article: true, book: true, inproceedings: true, misc: true };
    var entries = [];
    var idx = 0;

    while (idx < text.length) {
      var at = text.indexOf('@', idx);
      if (at === -1) break;

      var tStart = at + 1;
      var tEnd = tStart;
      while (tEnd < text.length && /[A-Za-z]/.test(text.charAt(tEnd))) tEnd++;
      var rawType = text.slice(tStart, tEnd);
      var type = rawType.toLowerCase();

      var openPos = skipWs(text, tEnd);
      if (openPos >= text.length || (text.charAt(openPos) !== '{' && text.charAt(openPos) !== '(')) {
        idx = tEnd;
        continue;
      }
      var openChar = text.charAt(openPos);
      var closeChar = openChar === '{' ? '}' : ')';

      // Read balanced body of entry
      var depth = 0;
      var i = openPos;
      var inQuote = false;
      while (i < text.length) {
        var ch = text.charAt(i);
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === '"' && depth === 1 && type !== 'comment') {
          inQuote = !inQuote;
        } else if (!inQuote) {
          if (ch === openChar) depth++;
          else if (ch === closeChar) {
            depth--;
            if (depth === 0) break;
          }
        }
        i++;
      }

      var body = text.slice(openPos + 1, i);
      idx = i + 1;

      if (!supported[type]) continue;

      // Extract citation key before first comma
      var commaPos = body.indexOf(',');
      if (commaPos === -1) continue;
      var key = body.slice(0, commaPos).trim();
      var fieldsRaw = body.slice(commaPos + 1);
      var fields = {};

      var p = 0;
      while (p < fieldsRaw.length) {
        p = skipWs(fieldsRaw, p);
        while (p < fieldsRaw.length && fieldsRaw.charAt(p) === ',') {
          p++;
          p = skipWs(fieldsRaw, p);
        }
        if (p >= fieldsRaw.length) break;

        var fStart = p;
        while (p < fieldsRaw.length && /[A-Za-z0-9_\-]/.test(fieldsRaw.charAt(p))) p++;
        var fieldName = fieldsRaw.slice(fStart, p).trim().toLowerCase();
        if (!fieldName) {
          p++;
          continue;
        }
        p = skipWs(fieldsRaw, p);
        if (p >= fieldsRaw.length || fieldsRaw.charAt(p) !== '=') {
          // Skip malformed token
          while (p < fieldsRaw.length && fieldsRaw.charAt(p) !== ',') p++;
          continue;
        }
        p = skipWs(fieldsRaw, p + 1);
        if (p >= fieldsRaw.length) break;

        // Support concatenation with '#'
        var parts = [];
        while (p < fieldsRaw.length) {
          p = skipWs(fieldsRaw, p);
          var c = fieldsRaw.charAt(p);
          if (c === '{') {
            var bRes = readBracedValue(fieldsRaw, p);
            parts.push(cleanBibValue(bRes.raw));
            p = bRes.end;
          } else if (c === '"') {
            var qRes = readQuotedValue(fieldsRaw, p);
            parts.push(cleanBibValue(qRes.raw));
            p = qRes.end;
          } else {
            var uStart = p;
            while (p < fieldsRaw.length && fieldsRaw.charAt(p) !== ',' && fieldsRaw.charAt(p) !== '#') p++;
            parts.push(cleanBibValue(fieldsRaw.slice(uStart, p)));
          }
          p = skipWs(fieldsRaw, p);
          if (p < fieldsRaw.length && fieldsRaw.charAt(p) === '#') {
            p++;
            continue;
          }
          break;
        }

        fields[fieldName] = parts.join(' ').trim();
      }

      if (!key) {
        key = 'ref' + (entries.length + 1);
      }

      entries.push({
        id: key,
        type: type,
        rawType: rawType,
        fields: fields,
        author: fields.author || '',
        title: fields.title || '',
        year: fields.year || '',
        journal: fields.journal || '',
        booktitle: fields.booktitle || '',
        publisher: fields.publisher || '',
        volume: fields.volume || '',
        number: fields.number || '',
        pages: fields.pages || '',
        doi: fields.doi || '',
        url: fields.url || '',
        edition: fields.edition || '',
        address: fields.address || ''
      });
    }

    return entries;
  }

  /* -------------------- Author Parsing & Citation Formatter -------------------- */

  function parseAuthors(authorStr) {
    var raw = String(authorStr || '').trim();
    if (!raw) return [];
    return raw.split(/\s+and\s+/i).map(function (part) {
      var p = part.trim();
      if (!p) return null;
      if (p.indexOf(',') !== -1) {
        var segs = p.split(',');
        var last = segs[0].trim();
        var first = segs.slice(1).join(' ').trim();
        return { first: first, last: last, full: (first ? first + ' ' : '') + last };
      }
      var tokens = p.split(/\s+/);
      if (tokens.length === 1) return { first: '', last: tokens[0], full: tokens[0] };
      var lName = tokens.pop();
      var fName = tokens.join(' ');
      return { first: fName, last: lName, full: fName + ' ' + lName };
    }).filter(Boolean);
  }

  function initials(first) {
    return String(first || '')
      .trim()
      .split(/[\s\-]+/)
      .filter(Boolean)
      .map(function (tok) { return tok.charAt(0).toUpperCase() + '.'; })
      .join(' ');
  }

  function getField(entry, name) {
    if (!entry) return '';
    if (entry[name] != null && entry[name] !== '') return String(entry[name]);
    if (entry.fields && entry.fields[name] != null) return String(entry.fields[name]);
    return '';
  }

  function formatAuthorsAPA(authors) {
    if (!authors.length) return '';
    var list = authors.map(function (a) {
      var init = initials(a.first);
      return init ? a.last + ', ' + init : a.last;
    });
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + ', & ' + list[1];
    if (list.length <= 20) return list.slice(0, -1).join(', ') + ', & ' + list[list.length - 1];
    return list.slice(0, 19).join(', ') + ', ... ' + list[list.length - 1];
  }

  function formatAuthorsIEEE(authors) {
    if (!authors.length) return '';
    var list = authors.map(function (a) {
      var init = initials(a.first);
      return init ? init + ' ' + a.last : a.last;
    });
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + ' and ' + list[1];
    if (list.length > 6) return list[0] + ' et al.';
    return list.slice(0, -1).join(', ') + ', and ' + list[list.length - 1];
  }

  function formatAuthorsMLA(authors) {
    if (!authors.length) return '';
    var first = authors[0];
    var fStr = first.first ? first.last + ', ' + first.first : first.last;
    if (authors.length === 1) return fStr;
    if (authors.length === 2) {
      var second = authors[1];
      return fStr + ', and ' + (second.first ? second.first + ' ' + second.last : second.last);
    }
    return fStr + ', et al.';
  }

  function formatAuthorsChicago(authors) {
    if (!authors.length) return '';
    var first = authors[0];
    var fStr = first.first ? first.last + ', ' + first.first : first.last;
    if (authors.length === 1) return fStr;
    var rest = authors.slice(1).map(function (a) {
      return a.first ? a.first + ' ' + a.last : a.last;
    });
    if (authors.length === 2) return fStr + ', and ' + rest[0];
    if (authors.length > 10) return fStr + ', ' + rest.slice(0, 6).join(', ') + ', et al.';
    return fStr + ', ' + rest.slice(0, -1).join(', ') + ', and ' + rest[rest.length - 1];
  }

  function ensurePeriod(s) {
    var t = String(s || '').trim();
    if (!t) return '';
    return /[.!?]$/.test(t) ? t : t + '.';
  }

  function formatCitation(entry, style, index) {
    if (!entry) return '';
    var normStyle = String(style || 'apa7').toLowerCase();
    var idxNum = typeof index === 'number' && index > 0 ? index : 1;
    var type = String(entry.type || 'misc').toLowerCase();
    var authors = parseAuthors(getField(entry, 'author'));
    var title = getField(entry, 'title') || 'Untitled';
    var year = getField(entry, 'year') || 'n.d.';
    var journal = getField(entry, 'journal');
    var booktitle = getField(entry, 'booktitle');
    var publisher = getField(entry, 'publisher');
    var volume = getField(entry, 'volume');
    var number = getField(entry, 'number');
    var pages = getField(entry, 'pages');
    var doi = getField(entry, 'doi');
    var url = getField(entry, 'url');
    var edition = getField(entry, 'edition');

    var doiLink = doi ? (doi.indexOf('http') === 0 ? doi : 'https://doi.org/' + doi) : '';

    if (normStyle === 'ieee') {
      var iParts = ['[' + idxNum + ']'];
      var iAuth = formatAuthorsIEEE(authors);
      if (iAuth) iParts.push(iAuth + ',');
      if (type === 'book') {
        iParts.push(title + (edition ? ', ' + edition + ' ed.' : '') + '.');
        if (publisher) iParts.push(publisher + ',');
        if (year !== 'n.d.') iParts.push(year + '.');
      } else if (type === 'inproceedings') {
        iParts.push('"' + title + ',"');
        if (booktitle) iParts.push('in ' + booktitle + ',');
        if (year !== 'n.d.') iParts.push(year + (pages ? ',' : '.'));
        if (pages) iParts.push('pp. ' + pages + '.');
      } else if (type === 'article') {
        iParts.push('"' + title + ',"');
        if (journal) iParts.push(journal + ',');
        if (volume) iParts.push('vol. ' + volume + ',');
        if (number) iParts.push('no. ' + number + ',');
        if (pages) iParts.push('pp. ' + pages + ',');
        if (year !== 'n.d.') iParts.push(year + '.');
      } else {
        iParts.push('"' + title + ',"');
        if (publisher) iParts.push(publisher + ',');
        if (year !== 'n.d.') iParts.push(year + '.');
      }
      if (doi) iParts.push('doi: ' + doi + '.');
      else if (url) iParts.push(url);
      return iParts.join(' ').replace(/\s+/g, ' ').trim();
    }

    if (normStyle === 'mla') {
      var mParts = [];
      var mAuth = formatAuthorsMLA(authors);
      if (mAuth) mParts.push(ensurePeriod(mAuth));
      if (type === 'book') {
        mParts.push(ensurePeriod(title));
        if (edition) mParts.push(edition + ' ed.,');
        var mPub = [publisher, year !== 'n.d.' ? year : ''].filter(Boolean).join(', ');
        if (mPub) mParts.push(ensurePeriod(mPub));
      } else if (type === 'inproceedings') {
        mParts.push('"' + ensurePeriod(title) + '"');
        var mBook = [booktitle, publisher, year !== 'n.d.' ? year : '', pages ? 'pp. ' + pages : ''].filter(Boolean).join(', ');
        if (mBook) mParts.push(ensurePeriod(mBook));
      } else if (type === 'article') {
        mParts.push('"' + ensurePeriod(title) + '"');
        var mArt = [];
        if (journal) mArt.push(journal);
        if (volume) mArt.push('vol. ' + volume);
        if (number) mArt.push('no. ' + number);
        if (year !== 'n.d.') mArt.push(year);
        if (pages) mArt.push('pp. ' + pages);
        if (mArt.length) mParts.push(ensurePeriod(mArt.join(', ')));
      } else {
        mParts.push('"' + ensurePeriod(title) + '"');
        var mMisc = [publisher, year !== 'n.d.' ? year : ''].filter(Boolean).join(', ');
        if (mMisc) mParts.push(ensurePeriod(mMisc));
      }
      if (doiLink) mParts.push(ensurePeriod(doiLink));
      else if (url) mParts.push(ensurePeriod(url));
      return mParts.join(' ').replace(/\s+/g, ' ').trim();
    }

    if (normStyle === 'chicago') {
      var cParts = [];
      var cAuth = formatAuthorsChicago(authors);
      if (cAuth) cParts.push(ensurePeriod(cAuth));
      if (type === 'book') {
        cParts.push(ensurePeriod(title));
        var cPub = [publisher, year !== 'n.d.' ? year : ''].filter(Boolean).join(', ');
        if (cPub) cParts.push(ensurePeriod(cPub));
      } else if (type === 'inproceedings') {
        cParts.push('"' + ensurePeriod(title) + '"');
        var cConf = 'In ' + (booktitle || 'Proceedings');
        if (pages) cConf += ', ' + pages;
        if (publisher) cConf += '. ' + publisher;
        if (year !== 'n.d.') cConf += ', ' + year;
        cParts.push(ensurePeriod(cConf));
      } else if (type === 'article') {
        cParts.push('"' + ensurePeriod(title) + '"');
        var cJour = journal || '';
        if (volume) cJour += (cJour ? ' ' : '') + volume;
        if (number) cJour += ', no. ' + number;
        if (year !== 'n.d.') cJour += ' (' + year + ')';
        if (pages) cJour += ': ' + pages;
        if (cJour) cParts.push(ensurePeriod(cJour));
      } else {
        cParts.push('"' + ensurePeriod(title) + '"');
        if (publisher) cParts.push(ensurePeriod(publisher));
        if (year !== 'n.d.') cParts.push(ensurePeriod(year));
      }
      if (doiLink) cParts.push(ensurePeriod(doiLink));
      else if (url) cParts.push(ensurePeriod(url));
      return cParts.join(' ').replace(/\s+/g, ' ').trim();
    }

    // Default: APA 7
    var aParts = [];
    var aAuth = formatAuthorsAPA(authors);
    if (aAuth) aParts.push(ensurePeriod(aAuth));
    aParts.push('(' + year + ').');
    if (type === 'book') {
      aParts.push(ensurePeriod(title + (edition ? ' (' + edition + ' ed.)' : '')));
      if (publisher) aParts.push(ensurePeriod(publisher));
    } else if (type === 'inproceedings') {
      aParts.push(ensurePeriod(title));
      if (booktitle) {
        aParts.push(ensurePeriod('In ' + booktitle + (pages ? ' (pp. ' + pages + ')' : '')));
      }
      if (publisher) aParts.push(ensurePeriod(publisher));
    } else if (type === 'article') {
      aParts.push(ensurePeriod(title));
      var aJour = journal || '';
      if (volume) {
        aJour += (aJour ? ', ' : '') + volume + (number ? '(' + number + ')' : '');
      }
      if (pages) aJour += (aJour ? ', ' : '') + pages;
      if (aJour) aParts.push(ensurePeriod(aJour));
    } else {
      aParts.push(ensurePeriod(title));
      if (publisher) aParts.push(ensurePeriod(publisher));
    }
    if (doiLink) aParts.push(doiLink);
    else if (url) aParts.push(url);
    return aParts.join(' ').replace(/\s+/g, ' ').trim();
  }

  function formatInlineText(entry, style, index) {
    var mode = state.inlineFormat;
    if (mode === 'auto') {
      mode = String(style || '').toLowerCase() === 'ieee' ? 'numeric' : 'author-year';
    }
    if (mode === 'numeric') {
      return '[' + index + ']';
    }
    var authors = parseAuthors(getField(entry, 'author'));
    var year = getField(entry, 'year') || 'n.d.';
    var lead = 'Anon.';
    if (authors.length === 1) lead = authors[0].last;
    else if (authors.length === 2) lead = authors[0].last + ' & ' + authors[1].last;
    else if (authors.length > 2) lead = authors[0].last + ' et al.';
    return '(' + lead + ', ' + year + ')';
  }

  function insertInlineCitation(entryIndex) {
    var entry = state.entries[entryIndex];
    if (!entry) return false;
    var ed = getEditor();
    if (!ed) {
      showStatus('Word editor (#s3WordEditor) not found.', true);
      return false;
    }
    var num = entryIndex + 1;
    var label = formatInlineText(entry, state.style, num);
    var span = document.createElement('span');
    span.className = 'r4WSch_cite';
    span.setAttribute('data-r4wsch-cite', entry.id);
    span.setAttribute('data-r4wsch-style', state.style);
    span.setAttribute('contenteditable', 'false');
    span.title = formatCitation(entry, state.style, num);
    span.textContent = label;
    insertNodeAtEditorCaret(span);
    showStatus('Inserted inline citation ' + label, false);
    return true;
  }

  function insertReferencesBlock(style, customEntries) {
    var ed = getEditor();
    if (!ed) {
      showStatus('Word editor (#s3WordEditor) not found.', true);
      return false;
    }
    var useStyle = style || state.style || 'apa7';
    var list = Array.isArray(customEntries) ? customEntries : state.entries;
    if (!list.length) {
      showStatus('No BibTeX entries to generate References.', true);
      return false;
    }

    var section = document.createElement('section');
    section.setAttribute('data-r4wsch-refs', '1');
    section.setAttribute('data-r4wsch-style', useStyle);
    section.className = 'r4WSch_refs_block';
    section.setAttribute('contenteditable', 'false');

    var heading = document.createElement('h3');
    heading.className = 'r4WSch_refs_heading';
    heading.textContent = 'References (' + useStyle.toUpperCase() + ')';
    section.appendChild(heading);

    var container = document.createElement('div');
    container.className = 'r4WSch_refs_list';
    list.forEach(function (entry, i) {
      var p = document.createElement('p');
      p.className = 'r4WSch_refs_item';
      p.setAttribute('data-r4wsch-ref-key', entry.id || ('ref' + (i + 1)));
      p.textContent = formatCitation(entry, useStyle, i + 1);
      container.appendChild(p);
    });
    section.appendChild(container);

    var existing = ed.querySelector('[data-r4wsch-refs="1"]');
    if (existing && existing.parentNode) {
      existing.parentNode.replaceChild(section, existing);
    } else {
      ed.appendChild(section);
    }

    dispatchEditorInput(ed);
    showStatus('References block updated (' + list.length + ' entries, ' + useStyle.toUpperCase() + ').', false);
    return true;
  }

  /* -------------------- Live Footnotes & Endnotes Manager -------------------- */

  function getFootnoteRefs() {
    var ed = getEditor();
    if (!ed) return [];
    return Array.prototype.slice.call(ed.querySelectorAll('a[data-r4wsch-fn]'));
  }

  function getFootnoteTextMap() {
    var ed = getEditor();
    var map = {};
    if (!ed) return map;
    var items = ed.querySelectorAll('[data-r4wsch-fnlist="1"] [data-r4wsch-fn-item]');
    Array.prototype.forEach.call(items, function (li) {
      var id = li.getAttribute('data-r4wsch-fn-item');
      var body = li.querySelector('.r4WSch_fn_body');
      if (id && body) map[id] = body.textContent || '';
    });
    return map;
  }

  function syncFootnotesBlock(refsOverride) {
    var ed = getEditor();
    if (!ed) return;
    var refs = refsOverride || getFootnoteRefs();
    var existingBlock = ed.querySelector('[data-r4wsch-fnlist="1"]');

    if (!refs.length) {
      if (existingBlock && existingBlock.parentNode) {
        existingBlock.parentNode.removeChild(existingBlock);
      }
      return;
    }

    var textMap = getFootnoteTextMap();
    var block = document.createElement('section');
    block.setAttribute('data-r4wsch-fnlist', '1');
    block.className = 'r4WSch_fnlist_block';
    block.setAttribute('contenteditable', 'false');

    var hr = document.createElement('hr');
    hr.className = 'r4WSch_fnlist_rule';
    block.appendChild(hr);

    var h = document.createElement('h4');
    h.className = 'r4WSch_fnlist_heading';
    h.textContent = state.noteMode === 'endnotes' ? 'Endnotes' : 'Footnotes';
    block.appendChild(h);

    var ol = document.createElement('ol');
    ol.className = 'r4WSch_fnlist_ol';

    refs.forEach(function (a, i) {
      var num = String(i + 1);
      var oldKey = a.getAttribute('data-r4wsch-fn') || num;
      var attrText = a.getAttribute('data-r4wsch-fntext');
      var mapText = textMap[oldKey];
      var noteText = (mapText && (!attrText || mapText.length > attrText.length)) ? mapText : (attrText != null ? attrText : (mapText || ''));

      a.setAttribute('data-r4wsch-fn', num);
      a.setAttribute('href', '#r4wsch-fn-' + num);
      a.setAttribute('id', 'r4wsch-fnref-' + num);
      a.setAttribute('data-r4wsch-fntext', noteText);
      a.title = noteText || ('Footnote ' + num);
      a.textContent = num;

      var li = document.createElement('li');
      li.id = 'r4wsch-fn-' + num;
      li.setAttribute('data-r4wsch-fn-item', num);
      li.className = 'r4WSch_fnlist_item';

      var body = document.createElement('span');
      body.className = 'r4WSch_fn_body';
      body.textContent = noteText;
      li.appendChild(body);

      var back = document.createElement('a');
      back.href = '#r4wsch-fnref-' + num;
      back.className = 'r4WSch_fn_back';
      back.textContent = ' \u21A9';
      back.title = 'Jump back to text';
      li.appendChild(back);

      ol.appendChild(li);
    });

    block.appendChild(ol);

    if (existingBlock && existingBlock.parentNode) {
      existingBlock.parentNode.replaceChild(block, existingBlock);
    } else {
      var refsBlock = ed.querySelector('[data-r4wsch-refs="1"]');
      if (refsBlock && refsBlock.parentNode === ed) {
        ed.insertBefore(block, refsBlock);
      } else {
        ed.appendChild(block);
      }
    }
  }

  function insertFootnote(text, opts) {
    var ed = getEditor();
    if (!ed) {
      showStatus('Word editor (#s3WordEditor) not found.', true);
      return null;
    }
    var cleanText = String(text == null ? '' : text).trim();
    if (!cleanText) {
      showStatus('Enter footnote text before inserting.', true);
      return null;
    }
    if (opts && (opts.mode === 'footnotes' || opts.mode === 'endnotes')) {
      state.noteMode = opts.mode;
    }

    var currentRefs = getFootnoteRefs();
    var tempNum = String(currentRefs.length + 1);

    var sup = document.createElement('sup');
    sup.className = 'r4WSch_fn_sup';
    sup.setAttribute('contenteditable', 'false');

    var a = document.createElement('a');
    a.className = 'r4WSch_fn_ref';
    a.setAttribute('data-r4wsch-fn', tempNum);
    a.setAttribute('data-r4wsch-fntext', cleanText);
    a.setAttribute('href', '#r4wsch-fn-' + tempNum);
    a.setAttribute('id', 'r4wsch-fnref-' + tempNum);
    a.title = cleanText;
    a.textContent = tempNum;
    sup.appendChild(a);

    insertNodeAtEditorCaret(sup);
    syncFootnotesBlock();
    dispatchEditorInput(ed);

    var finalNum = a.getAttribute('data-r4wsch-fn');
    showStatus('Inserted ' + (state.noteMode === 'endnotes' ? 'endnote' : 'footnote') + ' #' + finalNum + '.', false);
    if (state.isOpen && state.activeTab === 'footnotes') renderTabBody();
    return { number: Number(finalNum), text: cleanText };
  }

  function autoRenumberFootnotes() {
    var ed = getEditor();
    if (!ed) return 0;
    var refs = getFootnoteRefs();
    syncFootnotesBlock(refs);
    dispatchEditorInput(ed);
    showStatus('Renumbered ' + refs.length + ' ' + state.noteMode + '.', false);
    if (state.isOpen && state.activeTab === 'footnotes') renderTabBody();
    return refs.length;
  }

  function deleteFootnote(index) {
    var ed = getEditor();
    if (!ed) return false;
    var refs = getFootnoteRefs();
    var a = refs[index];
    if (!a) return false;
    var wrapper = a.parentElement && a.parentElement.tagName === 'SUP' ? a.parentElement : a;
    if (wrapper.parentNode) wrapper.parentNode.removeChild(wrapper);
    syncFootnotesBlock();
    dispatchEditorInput(ed);
    showStatus('Deleted footnote #' + (index + 1) + ' and renumbered.', false);
    if (state.isOpen && state.activeTab === 'footnotes') renderTabBody();
    return true;
  }

  function moveFootnote(index, delta) {
    var ed = getEditor();
    if (!ed) return false;
    var refs = getFootnoteRefs();
    var targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= refs.length) return false;

    // Swap footnote content attributes between the two anchors (preserves caret positions cleanly)
    var a1 = refs[index];
    var a2 = refs[targetIdx];
    var t1 = a1.getAttribute('data-r4wsch-fntext') || '';
    var t2 = a2.getAttribute('data-r4wsch-fntext') || '';
    a1.setAttribute('data-r4wsch-fntext', t2);
    a2.setAttribute('data-r4wsch-fntext', t1);
    syncFootnotesBlock();
    dispatchEditorInput(ed);
    showStatus('Reordered footnote #' + (index + 1) + ' \u2194 #' + (targetIdx + 1) + '.', false);
    if (state.isOpen && state.activeTab === 'footnotes') renderTabBody();
    return true;
  }

  /* -------------------- Publication Page Layout & Watermark Studio -------------------- */

  function getActiveWatermarkText(cfg) {
    if (!cfg) return '';
    if (cfg.watermarkPreset === 'CUSTOM') return String(cfg.watermarkCustom || '').trim();
    if (!cfg.watermarkPreset || cfg.watermarkPreset === 'NONE') return '';
    return String(cfg.watermarkPreset).trim();
  }

  function ensureLayoutStyleEl() {
    var el = document.getElementById(STYLE_LAYOUT_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_LAYOUT_ID;
      document.head.appendChild(el);
    }
    return el;
  }

  function applyPrintLayout(cfg) {
    var merged = Object.assign({}, DEFAULT_LAYOUT, state.layout, cfg || {});
    merged.columns = Math.max(1, Math.min(3, parseInt(merged.columns, 10) || 1));
    merged.columnGap = Math.max(12, Math.min(64, parseInt(merged.columnGap, 10) || 28));
    merged.watermarkOpacity = Math.max(0.04, Math.min(0.45, parseFloat(merged.watermarkOpacity) || 0.14));
    state.layout = merged;

    var wm = getActiveWatermarkText(merged);
    var header = String(merged.headerText || '').trim();
    var footer = String(merged.footerText || '').trim();
    var gap = merged.columnGap + 'px';
    var ruleCss = merged.columns > 1 && merged.columnRule ? 'column-rule: 1px solid #cbd5e1;' : 'column-rule: none;';

    var css = '';
    // Scoped editor screen layout
    css += '#s3WordEditor {\n';
    css += '  position: relative;\n';
    if (merged.columns > 1) {
      css += '  column-count: ' + merged.columns + ';\n';
      css += '  column-gap: ' + gap + ';\n';
      css += '  ' + ruleCss + '\n';
    } else {
      css += '  column-count: 1;\n';
      css += '  column-rule: none;\n';
    }
    css += '}\n';

    css += '#s3WordEditor [data-r4wsch-refs="1"], #s3WordEditor [data-r4wsch-fnlist="1"] { column-span: all; }\n';

    // Subtle preview running header / footer inside editor
    if (header) {
      css += '#s3WordEditor::before {\n';
      css += '  content: "' + escCssString(header) + '";\n';
      css += '  display: block;\n';
      css += '  column-span: all;\n';
      css += '  font-size: 11px;\n';
      css += '  color: #64748b;\n';
      css += '  border-bottom: 1px solid #e2e8f0;\n';
      css += '  padding-bottom: 6px;\n';
      css += '  margin-bottom: 14px;\n';
      css += '  letter-spacing: 0.03em;\n';
      css += '}\n';
    }

    if (wm) {
      css += '#s3WordEditor { overflow-x: clip; }\n';
      css += '#s3WordEditor::after {\n';
      css += '  content: "' + escCssString(wm) + '";\n';
      css += '  position: absolute;\n';
      css += '  top: 50%;\n';
      css += '  left: 50%;\n';
      css += '  transform: translate(-50%, -50%) rotate(-32deg);\n';
      css += '  font-size: clamp(34px, 7vw, 72px);\n';
      css += '  font-weight: 800;\n';
      css += '  letter-spacing: 0.14em;\n';
      css += '  color: rgba(15, 23, 42, ' + merged.watermarkOpacity + ');\n';
      css += '  pointer-events: none;\n';
      css += '  white-space: nowrap;\n';
      css += '  z-index: 2;\n';
      css += '  user-select: none;\n';
      css += '}\n';
    }

    // Running footer attribute indicator (non-print subtle bar handled via @page in print)
    css += '@media print {\n';
    if (header || footer) {
      css += '  @page {\n';
      if (header) {
        css += '    @top-center { content: "' + escCssString(header) + '"; font-size: 9pt; color: #475569; }\n';
      }
      if (footer) {
        css += '    @bottom-center { content: "' + escCssString(footer) + '"; font-size: 9pt; color: #475569; }\n';
      }
      css += '  }\n';
    }
    css += '  #s3WordEditor {\n';
    if (merged.columns > 1) {
      css += '    column-count: ' + merged.columns + ' !important;\n';
      css += '    column-gap: ' + gap + ' !important;\n';
      css += '    ' + ruleCss + '\n';
    } else {
      css += '    column-count: 1 !important;\n';
    }
    css += '  }\n';
    if (footer) {
      css += '  #s3WordEditor .r4WSch_print_footer { display: block !important; }\n';
    }
    if (wm) {
      css += '  #s3WordEditor::after {\n';
      css += '    content: "' + escCssString(wm) + '" !important;\n';
      css += '    position: fixed !important;\n';
      css += '    top: 50% !important;\n';
      css += '    left: 50% !important;\n';
      css += '    transform: translate(-50%, -50%) rotate(-32deg) !important;\n';
      css += '    color: rgba(15, 23, 42, ' + merged.watermarkOpacity + ') !important;\n';
      css += '    -webkit-print-color-adjust: exact;\n';
      css += '    print-color-adjust: exact;\n';
      css += '  }\n';
    }
    css += '}\n';

    ensureLayoutStyleEl().textContent = css;
    saveLayout();
    return Object.assign({}, merged);
  }

  /* -------------------- Modal UI Styles (zero backdrop-filter, 100dvh, 40px+ tap targets, 16px inputs) -------------------- */

  function ensureUiStyles() {
    if (document.getElementById(STYLE_UI_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_UI_ID;
    style.textContent = [
      '.r4WSch_overlay { position: fixed; inset: 0; z-index: 99990; background: rgba(15, 23, 42, 0.72); display: flex; align-items: stretch; justify-content: flex-end; height: 100dvh; max-height: 100dvh; }',
      '.r4WSch_dialog { background: #ffffff; color: #0f172a; width: 100%; max-width: 680px; height: 100dvh; max-height: 100dvh; display: flex; flex-direction: column; box-shadow: -8px 0 28px rgba(15, 23, 42, 0.28); font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }',
      '.r4WSch_header { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }',
      '.r4WSch_title { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }',
      '.r4WSch_tabs { display: flex; gap: 6px; padding: 8px 16px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; flex-wrap: wrap; }',
      '.r4WSch_tab { min-height: 40px; padding: 8px 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #ffffff; color: #334155; font-size: 14px; font-weight: 600; cursor: pointer; }',
      '.r4WSch_tab[aria-selected="true"] { background: #1d4ed8; border-color: #1d4ed8; color: #ffffff; }',
      '.r4WSch_body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 16px; display: flex; flex-direction: column; gap: 14px; }',
      '.r4WSch_card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #ffffff; display: flex; flex-direction: column; gap: 10px; }',
      '.r4WSch_label { font-size: 13px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px; }',
      '.r4WSch_input, .r4WSch_select, .r4WSch_textarea { width: 100%; box-sizing: border-box; font-size: 16px; line-height: 1.4; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; background: #ffffff; color: #0f172a; min-height: 42px; }',
      '.r4WSch_textarea { min-height: 112px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 16px; }',
      '@media (max-width: 640px) { .r4WSch_textarea { font-size: 16px; } }',
      '.r4WSch_row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }',
      '.r4WSch_grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }',
      '.r4WSch_btn { min-height: 40px; padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; color: #0f172a; font-size: 14px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }',
      '.r4WSch_btn:hover { background: #e2e8f0; }',
      '.r4WSch_btn_primary { background: #1d4ed8; border-color: #1d4ed8; color: #ffffff; }',
      '.r4WSch_btn_primary:hover { background: #1e40af; }',
      '.r4WSch_btn_danger { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }',
      '.r4WSch_btn_danger:hover { background: #fee2e2; }',
      '.r4WSch_item { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; background: #f8fafc; display: flex; flex-direction: column; gap: 6px; }',
      '.r4WSch_item_meta { font-size: 12px; color: #475569; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }',
      '.r4WSch_item_text { font-size: 13px; color: #0f172a; line-height: 1.45; word-break: break-word; }',
      '.r4WSch_status { padding: 10px 16px; border-top: 1px solid #e2e8f0; background: #f8fafc; font-size: 13px; color: #0f172a; min-height: 40px; display: flex; align-items: center; justify-content: space-between; }',
      '.r4WSch_status_err { background: #fef2f2; color: #991b1b; }',
      '.r4WSch_status_ok { background: #eff6ff; color: #1e40af; }',
      '.r4WSch_empty { font-size: 13px; color: #64748b; padding: 10px 0; }',
      /* Editor inline tokens */
      '.r4WSch_cite { color: #1d4ed8; font-weight: 600; background: #eff6ff; padding: 0 3px; border-radius: 3px; cursor: default; }',
      '.r4WSch_fn_sup { font-size: 0.72em; line-height: 0; vertical-align: super; }',
      '.r4WSch_fn_ref { color: #1d4ed8; text-decoration: none; font-weight: 700; padding: 0 2px; }',
      '.r4WSch_fnlist_block { margin-top: 22px; padding-top: 6px; font-size: 0.88em; color: #334155; }',
      '.r4WSch_fnlist_rule { border: 0; border-top: 1px solid #94a3b8; width: 40%; margin: 0 0 8px 0; }',
      '.r4WSch_fnlist_heading { margin: 0 0 6px 0; font-size: 0.95em; font-weight: 700; }',
      '.r4WSch_fnlist_ol { margin: 0; padding-left: 20px; }',
      '.r4WSch_fnlist_item { margin-bottom: 4px; line-height: 1.4; }',
      '.r4WSch_fn_back { color: #1d4ed8; text-decoration: none; font-size: 0.9em; }',
      '.r4WSch_refs_block { margin-top: 24px; padding-top: 12px; border-top: 2px solid #cbd5e1; }',
      '.r4WSch_refs_heading { margin: 0 0 10px 0; font-size: 1.05em; font-weight: 700; color: #0f172a; }',
      '.r4WSch_refs_item { margin: 0 0 8px 0; padding-left: 24px; text-indent: -24px; font-size: 0.92em; line-height: 1.45; color: #0f172a; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* -------------------- Modal Construction & Rendering -------------------- */

  function showStatus(msg, isError) {
    if (!state.modalEl) return;
    var bar = state.modalEl.querySelector('.r4WSch_status');
    if (!bar) return;
    bar.textContent = msg;
    bar.className = 'r4WSch_status ' + (isError ? 'r4WSch_status_err' : 'r4WSch_status_ok');
    if (state.statusTimer) clearTimeout(state.statusTimer);
    state.statusTimer = setTimeout(function () {
      if (bar) bar.className = 'r4WSch_status';
    }, 4500);
  }

  function renderBibtexTab(container) {
    var html = [
      '<div class="r4WSch_card">',
      '  <div>',
      '    <label class="r4WSch_label" for="r4WSch_bibInput">Paste BibTeX (.bib) entries (@article, @book, @inproceedings, @misc)</label>',
      '    <textarea id="r4WSch_bibInput" class="r4WSch_textarea" placeholder="@article{smith2024,\n  author = {Smith, Jane and Doe, John},\n  title = {Offline {PDF} Workflows},\n  journal = {Journal of Document Engineering},\n  year = {2024}\n}"></textarea>',
      '  </div>',
      '  <div class="r4WSch_row">',
      '    <button type="button" class="r4WSch_btn r4WSch_btn_primary" data-r4act="parse-bib">Parse &amp; Add Entries</button>',
      '    <label class="r4WSch_btn" style="cursor:pointer;">',
      '      Import .bib File',
      '      <input type="file" id="r4WSch_bibFile" accept=".bib,.txt" style="display:none;">',
      '    </label>',
      '    <button type="button" class="r4WSch_btn r4WSch_btn_danger" data-r4act="clear-bib">Clear Library</button>',
      '  </div>',
      '</div>',
      '<div class="r4WSch_card">',
      '  <div class="r4WSch_grid2">',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_styleSel">Citation Style</label>',
      '      <select id="r4WSch_styleSel" class="r4WSch_select">',
      '        <option value="apa7"' + (state.style === 'apa7' ? ' selected' : '') + '>APA 7th Edition</option>',
      '        <option value="ieee"' + (state.style === 'ieee' ? ' selected' : '') + '>IEEE</option>',
      '        <option value="mla"' + (state.style === 'mla' ? ' selected' : '') + '>MLA 9th Edition</option>',
      '        <option value="chicago"' + (state.style === 'chicago' ? ' selected' : '') + '>Chicago 17th Edition</option>',
      '      </select>',
      '    </div>',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_inlineSel">Inline Citation Format</label>',
      '      <select id="r4WSch_inlineSel" class="r4WSch_select">',
      '        <option value="auto"' + (state.inlineFormat === 'auto' ? ' selected' : '') + '>Auto ([1] for IEEE, else Author-Year)</option>',
      '        <option value="numeric"' + (state.inlineFormat === 'numeric' ? ' selected' : '') + '>Numeric [1]</option>',
      '        <option value="author-year"' + (state.inlineFormat === 'author-year' ? ' selected' : '') + '>(Author, Year)</option>',
      '      </select>',
      '    </div>',
      '  </div>',
      '  <div class="r4WSch_row">',
      '    <button type="button" class="r4WSch_btn r4WSch_btn_primary" data-r4act="gen-refs">Generate / Update References Block</button>',
      '  </div>',
      '</div>',
      '<div class="r4WSch_card">',
      '  <div class="r4WSch_label">Saved Entries (' + state.entries.length + ')</div>',
      '  <div id="r4WSch_bibList"></div>',
      '</div>'
    ].join('\n');

    container.innerHTML = html;

    var listEl = container.querySelector('#r4WSch_bibList');
    if (!state.entries.length) {
      var empty = document.createElement('div');
      empty.className = 'r4WSch_empty';
      empty.textContent = 'No BibTeX entries yet. Paste entries or import a .bib file above.';
      listEl.appendChild(empty);
    } else {
      state.entries.forEach(function (entry, idx) {
        var item = document.createElement('div');
        item.className = 'r4WSch_item';

        var meta = document.createElement('div');
        meta.className = 'r4WSch_item_meta';
        meta.textContent = '#' + (idx + 1) + ' \u2022 @' + entry.type + ' \u2022 ' + entry.id;
        item.appendChild(meta);

        var text = document.createElement('div');
        text.className = 'r4WSch_item_text';
        text.textContent = formatCitation(entry, state.style, idx + 1);
        item.appendChild(text);

        var row = document.createElement('div');
        row.className = 'r4WSch_row';

        var btnCite = document.createElement('button');
        btnCite.type = 'button';
        btnCite.className = 'r4WSch_btn r4WSch_btn_primary';
        btnCite.textContent = 'Insert ' + formatInlineText(entry, state.style, idx + 1);
        btnCite.addEventListener('click', function () {
          insertInlineCitation(idx);
        });
        row.appendChild(btnCite);

        var btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'r4WSch_btn r4WSch_btn_danger';
        btnDel.textContent = 'Remove';
        btnDel.addEventListener('click', function () {
          state.entries.splice(idx, 1);
          saveEntries();
          renderTabBody();
          showStatus('Removed entry ' + entry.id + '.', false);
        });
        row.appendChild(btnDel);

        item.appendChild(row);
        listEl.appendChild(item);
      });
    }

    var styleSel = container.querySelector('#r4WSch_styleSel');
    styleSel.addEventListener('change', function () {
      state.style = styleSel.value;
      renderTabBody();
    });

    var inlineSel = container.querySelector('#r4WSch_inlineSel');
    inlineSel.addEventListener('change', function () {
      state.inlineFormat = inlineSel.value;
      renderTabBody();
    });

    var parseBtn = container.querySelector('[data-r4act="parse-bib"]');
    parseBtn.addEventListener('click', function () {
      var raw = container.querySelector('#r4WSch_bibInput').value;
      var parsed = parseBibtex(raw);
      if (!parsed.length) {
        showStatus('No supported BibTeX entries (@article, @book, @inproceedings, @misc) found.', true);
        return;
      }
      var existingIds = {};
      state.entries.forEach(function (e, i) { existingIds[e.id] = i; });
      parsed.forEach(function (e) {
        if (existingIds[e.id] != null) state.entries[existingIds[e.id]] = e;
        else state.entries.push(e);
      });
      saveEntries();
      renderTabBody();
      showStatus('Parsed and saved ' + parsed.length + ' BibTeX entr' + (parsed.length === 1 ? 'y' : 'ies') + '.', false);
    });

    var fileInput = container.querySelector('#r4WSch_bibFile');
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = parseBibtex(String(reader.result || ''));
        if (!parsed.length) {
          showStatus('No supported entries found in ' + f.name + '.', true);
          return;
        }
        var existingIds = {};
        state.entries.forEach(function (e, i) { existingIds[e.id] = i; });
        parsed.forEach(function (e) {
          if (existingIds[e.id] != null) state.entries[existingIds[e.id]] = e;
          else state.entries.push(e);
        });
        saveEntries();
        renderTabBody();
        showStatus('Imported ' + parsed.length + ' entr' + (parsed.length === 1 ? 'y' : 'ies') + ' from ' + f.name + '.', false);
      };
      reader.readAsText(f);
    });

    var clearArmed = false;
    var clearBtn = container.querySelector('[data-r4act="clear-bib"]');
    clearBtn.addEventListener('click', function () {
      if (!state.entries.length) {
        showStatus('Library is already empty.', false);
        return;
      }
      if (!clearArmed) {
        clearArmed = true;
        clearBtn.textContent = 'Click Again to Clear';
        showStatus('Click "Clear Library" again to confirm removing all entries.', true);
        setTimeout(function () {
          clearArmed = false;
          if (clearBtn.parentNode) clearBtn.textContent = 'Clear Library';
        }, 4000);
        return;
      }
      state.entries = [];
      saveEntries();
      renderTabBody();
      showStatus('Cleared BibTeX library.', false);
    });

    var genBtn = container.querySelector('[data-r4act="gen-refs"]');
    genBtn.addEventListener('click', function () {
      insertReferencesBlock(state.style);
    });
  }

  function renderFootnotesTab(container) {
    var refs = getFootnoteRefs();
    var html = [
      '<div class="r4WSch_card">',
      '  <div class="r4WSch_grid2">',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_noteMode">Note Block Heading</label>',
      '      <select id="r4WSch_noteMode" class="r4WSch_select">',
      '        <option value="footnotes"' + (state.noteMode === 'footnotes' ? ' selected' : '') + '>Footnotes</option>',
      '        <option value="endnotes"' + (state.noteMode === 'endnotes' ? ' selected' : '') + '>Endnotes</option>',
      '      </select>',
      '    </div>',
      '  </div>',
      '  <div>',
      '    <label class="r4WSch_label" for="r4WSch_fnText">New Footnote / Endnote Text</label>',
      '    <input id="r4WSch_fnText" type="text" class="r4WSch_input" placeholder="Enter explanatory note or source detail...">',
      '  </div>',
      '  <div class="r4WSch_row">',
      '    <button type="button" class="r4WSch_btn r4WSch_btn_primary" data-r4act="ins-fn">Insert at Caret</button>',
      '    <button type="button" class="r4WSch_btn" data-r4act="renum-fn">Auto-Renumber</button>',
      '  </div>',
      '</div>',
      '<div class="r4WSch_card">',
      '  <div class="r4WSch_label">Document ' + (state.noteMode === 'endnotes' ? 'Endnotes' : 'Footnotes') + ' (' + refs.length + ')</div>',
      '  <div id="r4WSch_fnListUI"></div>',
      '</div>'
    ].join('\n');

    container.innerHTML = html;

    var modeSel = container.querySelector('#r4WSch_noteMode');
    modeSel.addEventListener('change', function () {
      state.noteMode = modeSel.value;
      syncFootnotesBlock();
      dispatchEditorInput();
      renderTabBody();
    });

    container.querySelector('[data-r4act="ins-fn"]').addEventListener('click', function () {
      var val = container.querySelector('#r4WSch_fnText').value;
      insertFootnote(val, { mode: state.noteMode });
    });

    container.querySelector('[data-r4act="renum-fn"]').addEventListener('click', function () {
      autoRenumberFootnotes();
    });

    var listEl = container.querySelector('#r4WSch_fnListUI');
    if (!refs.length) {
      var empty = document.createElement('div');
      empty.className = 'r4WSch_empty';
      empty.textContent = 'No footnotes in #s3WordEditor yet.';
      listEl.appendChild(empty);
      return;
    }

    refs.forEach(function (a, i) {
      var num = a.getAttribute('data-r4wsch-fn') || String(i + 1);
      var noteText = a.getAttribute('data-r4wsch-fntext') || '';

      var item = document.createElement('div');
      item.className = 'r4WSch_item';

      var meta = document.createElement('div');
      meta.className = 'r4WSch_item_meta';
      meta.textContent = 'Note #' + num;
      item.appendChild(meta);

      var txt = document.createElement('div');
      txt.className = 'r4WSch_item_text';
      txt.textContent = noteText;
      item.appendChild(txt);

      var row = document.createElement('div');
      row.className = 'r4WSch_row';

      var upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'r4WSch_btn';
      upBtn.textContent = 'Move Up';
      upBtn.disabled = i === 0;
      upBtn.addEventListener('click', function () { moveFootnote(i, -1); });
      row.appendChild(upBtn);

      var dnBtn = document.createElement('button');
      dnBtn.type = 'button';
      dnBtn.className = 'r4WSch_btn';
      dnBtn.textContent = 'Move Down';
      dnBtn.disabled = i === refs.length - 1;
      dnBtn.addEventListener('click', function () { moveFootnote(i, 1); });
      row.appendChild(dnBtn);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'r4WSch_btn r4WSch_btn_danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () { deleteFootnote(i); });
      row.appendChild(delBtn);

      item.appendChild(row);
      listEl.appendChild(item);
    });
  }

  function renderLayoutTab(container) {
    var l = state.layout;
    var html = [
      '<div class="r4WSch_card">',
      '  <div class="r4WSch_grid2">',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_cols">Print / Editor Columns</label>',
      '      <select id="r4WSch_cols" class="r4WSch_select">',
      '        <option value="1"' + (l.columns === 1 ? ' selected' : '') + '>1 Column (Standard)</option>',
      '        <option value="2"' + (l.columns === 2 ? ' selected' : '') + '>2 Columns (Journal)</option>',
      '        <option value="3"' + (l.columns === 3 ? ' selected' : '') + '>3 Columns (Newsletter)</option>',
      '      </select>',
      '    </div>',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_gap">Column Gap (px)</label>',
      '      <input id="r4WSch_gap" type="number" min="12" max="64" class="r4WSch_input" value="' + esc(l.columnGap) + '">',
      '    </div>',
      '  </div>',
      '  <label class="r4WSch_row" style="cursor:pointer; min-height:40px;">',
      '    <input id="r4WSch_rule" type="checkbox"' + (l.columnRule ? ' checked' : '') + ' style="width:20px; height:20px;">',
      '    <span style="font-size:14px;">Show subtle vertical divider rule between columns</span>',
      '  </label>',
      '</div>',
      '<div class="r4WSch_card">',
      '  <div>',
      '    <label class="r4WSch_label" for="r4WSch_hdr">Running Header Text (Screen &amp; Print)</label>',
      '    <input id="r4WSch_hdr" type="text" class="r4WSch_input" value="' + esc(l.headerText) + '" placeholder="e.g., Technical Report \u2014 Q4 2026">',
      '  </div>',
      '  <div>',
      '    <label class="r4WSch_label" for="r4WSch_ftr">Running Footer Text (Print @page)</label>',
      '    <input id="r4WSch_ftr" type="text" class="r4WSch_input" value="' + esc(l.footerText) + '" placeholder="e.g., Confidential \u2014 Internal Review">',
      '  </div>',
      '</div>',
      '<div class="r4WSch_card">',
      '  <div class="r4WSch_grid2">',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_wmPreset">Diagonal Print Watermark</label>',
      '      <select id="r4WSch_wmPreset" class="r4WSch_select">',
      '        <option value="NONE"' + (l.watermarkPreset === 'NONE' ? ' selected' : '') + '>None</option>',
      '        <option value="DRAFT"' + (l.watermarkPreset === 'DRAFT' ? ' selected' : '') + '>DRAFT</option>',
      '        <option value="CONFIDENTIAL"' + (l.watermarkPreset === 'CONFIDENTIAL' ? ' selected' : '') + '>CONFIDENTIAL</option>',
      '        <option value="CUSTOM"' + (l.watermarkPreset === 'CUSTOM' ? ' selected' : '') + '>Custom Text...</option>',
      '      </select>',
      '    </div>',
      '    <div>',
      '      <label class="r4WSch_label" for="r4WSch_wmOpacity">Watermark Opacity (' + esc(l.watermarkOpacity) + ')</label>',
      '      <input id="r4WSch_wmOpacity" type="range" min="0.05" max="0.40" step="0.01" class="r4WSch_input" value="' + esc(l.watermarkOpacity) + '">',
      '    </div>',
      '  </div>',
      '  <div id="r4WSch_wmCustomWrap" style="display:' + (l.watermarkPreset === 'CUSTOM' ? 'block' : 'none') + ';">',
      '    <label class="r4WSch_label" for="r4WSch_wmCustom">Custom Watermark Text</label>',
      '    <input id="r4WSch_wmCustom" type="text" class="r4WSch_input" value="' + esc(l.watermarkCustom) + '" placeholder="e.g., DO NOT DISTRIBUTE">',
      '  </div>',
      '  <div class="r4WSch_row">',
      '    <button type="button" class="r4WSch_btn r4WSch_btn_primary" data-r4act="apply-layout">Apply Layout &amp; Watermark</button>',
      '    <button type="button" class="r4WSch_btn" data-r4act="reset-layout">Reset Defaults</button>',
      '  </div>',
      '</div>'
    ].join('\n');

    container.innerHTML = html;

    var wmSel = container.querySelector('#r4WSch_wmPreset');
    var wmWrap = container.querySelector('#r4WSch_wmCustomWrap');
    wmSel.addEventListener('change', function () {
      wmWrap.style.display = wmSel.value === 'CUSTOM' ? 'block' : 'none';
    });

    container.querySelector('[data-r4act="apply-layout"]').addEventListener('click', function () {
      var nextCfg = {
        columns: parseInt(container.querySelector('#r4WSch_cols').value, 10) || 1,
        columnGap: parseInt(container.querySelector('#r4WSch_gap').value, 10) || 28,
        columnRule: !!container.querySelector('#r4WSch_rule').checked,
        headerText: container.querySelector('#r4WSch_hdr').value.trim(),
        footerText: container.querySelector('#r4WSch_ftr').value.trim(),
        watermarkPreset: wmSel.value,
        watermarkCustom: container.querySelector('#r4WSch_wmCustom').value.trim(),
        watermarkOpacity: parseFloat(container.querySelector('#r4WSch_wmOpacity').value) || 0.14
      };
      applyPrintLayout(nextCfg);
      showStatus('Applied ' + nextCfg.columns + '-column layout' + (getActiveWatermarkText(nextCfg) ? ' with watermark "' + getActiveWatermarkText(nextCfg) + '"' : '') + '.', false);
    });

    container.querySelector('[data-r4act="reset-layout"]').addEventListener('click', function () {
      applyPrintLayout(Object.assign({}, DEFAULT_LAYOUT));
      renderTabBody();
      showStatus('Reset print layout and watermark to defaults.', false);
    });
  }

  function renderTabBody() {
    if (!state.modalEl) return;
    var tabs = state.modalEl.querySelectorAll('.r4WSch_tab');
    Array.prototype.forEach.call(tabs, function (btn) {
      btn.setAttribute('aria-selected', btn.getAttribute('data-tab') === state.activeTab ? 'true' : 'false');
    });
    var body = state.modalEl.querySelector('.r4WSch_body');
    if (state.activeTab === 'bibtex') renderBibtexTab(body);
    else if (state.activeTab === 'footnotes') renderFootnotesTab(body);
    else renderLayoutTab(body);
  }

  function buildModal() {
    ensureUiStyles();
    var existing = document.getElementById(MODAL_ID);
    if (existing) existing.parentNode.removeChild(existing);

    var overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.className = 'r4WSch_overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Word Scholar Studio');

    overlay.innerHTML = [
      '<div class="r4WSch_dialog">',
      '  <div class="r4WSch_header">',
      '    <h2 class="r4WSch_title">Word: BibTeX, Footnotes &amp; Print Layout</h2>',
      '    <button type="button" class="r4WSch_btn" data-r4act="close" aria-label="Close">Close</button>',
      '  </div>',
      '  <div class="r4WSch_tabs" role="tablist">',
      '    <button type="button" class="r4WSch_tab" role="tab" data-tab="bibtex">BibTeX &amp; Citations</button>',
      '    <button type="button" class="r4WSch_tab" role="tab" data-tab="footnotes">Footnotes &amp; Endnotes</button>',
      '    <button type="button" class="r4WSch_tab" role="tab" data-tab="layout">Page Layout &amp; Watermark</button>',
      '  </div>',
      '  <div class="r4WSch_body"></div>',
      '  <div class="r4WSch_status" role="status">Ready.</div>',
      '</div>'
    ].join('\n');

    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) close();
    });

    overlay.querySelector('[data-r4act="close"]').addEventListener('click', close);

    var tabBtns = overlay.querySelectorAll('.r4WSch_tab');
    Array.prototype.forEach.call(tabBtns, function (btn) {
      btn.addEventListener('click', function () {
        state.activeTab = btn.getAttribute('data-tab') || 'bibtex';
        renderTabBody();
      });
    });

    document.body.appendChild(overlay);
    state.modalEl = overlay;
  }

  function onKeyDown(ev) {
    if (ev.key === 'Escape' && state.isOpen) {
      close();
    }
  }

  /* -------------------- Public API -------------------- */

  function open(tab) {
    captureSelection();
    if (tab === 'bibtex' || tab === 'footnotes' || tab === 'layout') {
      state.activeTab = tab;
    }
    buildModal();
    state.isOpen = true;
    renderTabBody();
    document.addEventListener('keydown', onKeyDown);
  }

  function close() {
    document.removeEventListener('keydown', onKeyDown);
    if (state.modalEl && state.modalEl.parentNode) {
      state.modalEl.parentNode.removeChild(state.modalEl);
    }
    state.modalEl = null;
    state.isOpen = false;
  }

  var api = {
    open: open,
    close: close,
    parseBibtex: parseBibtex,
    formatCitation: formatCitation,
    insertFootnote: insertFootnote,
    insertReferencesBlock: insertReferencesBlock,
    applyPrintLayout: applyPrintLayout
  };

  window.__sdsR4WordScholar = api;

  function registerCommand() {
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      window.SDSCmd.register({
        id: 'r4-open-word-scholar',
        label: 'Word: BibTeX Citations, Footnotes & Print Layout',
        category: 'Word',
        module: 'word',
        keywords: 'bibtex citation bibliography apa ieee footnote endnote watermark columns print',
        run: () => open('bibtex')
      });
    }
  }

  registerCommand();
  hydrateStorage();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerCommand);
  }
})();

/* ===== WAVE 5 PACK: r5_01_word_legal_academic_publishing.js ===== */
/**
 * SDS PDF Studio — Wave 5 Pack #1
 * Legal & Academic Publishing Suite for modules/word-studio.js
 *
 * Global API: window.__sdsR5WordPublish
 * CSS Prefix: r5WPub_
 * Command ID: r5-open-word-publish
 */
(function () {
  'use strict';

  if (window.__sdsR5WordPublish && window.__sdsR5WordPublish.__loaded) {
    return;
  }

  const EDITOR_ID = 's3WordEditor';
  const MODAL_ID = 'r5WPub_modal';
  const BASE_STYLE_ID = 'r5WPub_base_style';
  const LAYOUT_STYLE_ID = 'r5WPub_layout_style';
  const TYPO_STYLE_ID = 'r5WPub_typo_style';
  const CMD_ID = 'r5-open-word-publish';

  const STORE_KEYS = {
    clauses: 'r5WPub_custom_clauses',
    layout: 'r5WPub_layout_cfg',
    typo: 'r5WPub_typo_cfg',
    tracker: 'r5WPub_tracker_cfg'
  };

  const DEFAULT_LAYOUT = {
    columns: 1,
    gapEm: 2,
    ruleStyle: 'none',
    ruleWidth: 1,
    ruleColor: '#cbd5e1',
    breakAvoid: true,
    spanAllHeadings: true,
    printMargin: 'standard',
    printOptimize: true
  };

  const DEFAULT_TYPO = {
    preset: 'none',
    bodyFont: '',
    headingFont: '',
    monoFont: '',
    fontSizePx: 15,
    lineHeight: 1.6,
    paragraphSpacingPx: 12,
    dropCapMode: 'off', // 'off' | 'first' | 'headings'
    dropCapLines: 3,
    dropCapColor: '#1e3a8a',
    hangingIndent: false,
    smallCapsLeadIn: false,
    textAlign: 'left',
    hyphens: false
  };

  const DEFAULT_TRACKER = {
    targetWords: 5000,
    wordsPerPage: 250,
    sessionBaseline: null,
    sessionStartIso: null,
    snapshots: []
  };

  const FONT_STACKS = {
    serifAcademic: 'Georgia, "Palatino Linotype", "Book Antiqua", Palatino, serif',
    serifClassic: '"Times New Roman", Times, Georgia, serif',
    sansEditorial: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    sansClean: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    monoTech: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace'
  };

  const TYPO_PRESETS = {
    none: { label: 'Editor Default', bodyFont: '', headingFont: '', monoFont: '', fontSizePx: 15, lineHeight: 1.6, paragraphSpacingPx: 12, dropCapMode: 'off', textAlign: 'left', hyphens: false },
    academic: { label: 'Classic Academic Serif', bodyFont: FONT_STACKS.serifAcademic, headingFont: FONT_STACKS.serifAcademic, monoFont: FONT_STACKS.monoTech, fontSizePx: 15, lineHeight: 1.7, paragraphSpacingPx: 12, dropCapMode: 'first', textAlign: 'justify', hyphens: true },
    editorial: { label: 'Modern Editorial', bodyFont: FONT_STACKS.serifAcademic, headingFont: FONT_STACKS.sansEditorial, monoFont: FONT_STACKS.monoTech, fontSizePx: 16, lineHeight: 1.65, paragraphSpacingPx: 14, dropCapMode: 'headings', textAlign: 'left', hyphens: false },
    legal: { label: 'Legal Brief (Times)', bodyFont: FONT_STACKS.serifClassic, headingFont: FONT_STACKS.serifClassic, monoFont: FONT_STACKS.monoTech, fontSizePx: 14, lineHeight: 1.85, paragraphSpacingPx: 14, dropCapMode: 'off', textAlign: 'justify', hyphens: false },
    technical: { label: 'Technical Sans + Mono', bodyFont: FONT_STACKS.sansClean, headingFont: FONT_STACKS.sansEditorial, monoFont: FONT_STACKS.monoTech, fontSizePx: 14, lineHeight: 1.55, paragraphSpacingPx: 10, dropCapMode: 'off', textAlign: 'left', hyphens: false }
  };

  const STANDARD_CLAUSES = [
    {
      id: 'std-nda',
      title: 'Mutual Non-Disclosure (NDA)',
      category: 'Legal',
      tags: ['confidentiality', 'nda', 'secret', 'disclosure'],
      body: 'Mutual Confidentiality. Each party ("Receiving Party") shall maintain in strict confidence all non-public technical, financial, and business information disclosed by the other party ("Disclosing Party") and designated as confidential or reasonably understood to be confidential given the nature of the information. Receiving Party shall use such Confidential Information solely to perform its obligations under this Agreement and shall protect it with at least the same degree of care it uses for its own confidential information of similar importance, but no less than reasonable care. These obligations shall survive termination for three (3) years.'
    },
    {
      id: 'std-liability',
      title: 'Limitation of Liability Cap',
      category: 'Legal',
      tags: ['liability', 'cap', 'damages', 'indemnity'],
      body: 'Limitation of Liability. To the maximum extent permitted by applicable law, neither party shall be liable to the other for any indirect, incidental, consequential, special, exemplary, or punitive damages, including lost profits or data, arising out of or relating to this Agreement, regardless of the theory of liability. Each party\'s aggregate cumulative liability for all claims arising under this Agreement shall not exceed the total fees paid or payable by Client to Provider during the twelve (12) months immediately preceding the event giving rise to liability.'
    },
    {
      id: 'std-governing-law',
      title: 'Governing Law & Jurisdiction',
      category: 'Legal',
      tags: ['law', 'jurisdiction', 'venue', 'dispute'],
      body: 'Governing Law and Venue. This Agreement shall be governed by and construed in accordance with the laws of [Jurisdiction/State], without regard to its conflict-of-laws principles. Any dispute, claim, or controversy arising out of or relating to this Agreement shall be subject to the exclusive jurisdiction of the competent courts located in [City, Jurisdiction], and each party irrevocably submits to the personal jurisdiction of such courts.'
    },
    {
      id: 'std-force-majeure',
      title: 'Force Majeure',
      category: 'Legal',
      tags: ['force majeure', 'act of god', 'delay', 'excuse'],
      body: 'Force Majeure. Neither party shall be liable for any failure or delay in performance (other than payment obligations) caused by circumstances beyond its reasonable control, including acts of God, natural disasters, war, terrorism, civil unrest, pandemic, governmental orders, utility failures, or widespread network outages. The affected party shall provide prompt written notice and use commercially reasonable efforts to mitigate the delay and resume performance as soon as practicable.'
    },
    {
      id: 'std-ip-assign',
      title: 'Intellectual Property Assignment',
      category: 'Legal',
      tags: ['ip', 'intellectual property', 'assignment', 'work made for hire'],
      body: 'Intellectual Property Assignment. Upon receipt of full payment for the applicable Deliverables, Contractor hereby irrevocably assigns to Client all right, title, and interest worldwide, including all copyrights, patents, trade secrets, and other intellectual property rights, in and to any custom Deliverables created exclusively for Client under this Agreement. Contractor retains sole ownership of all pre-existing tools, methodologies, templates, and general know-how ("Background IP"), and grants Client a perpetual, worldwide, royalty-free, non-exclusive license to use any Background IP embedded in the Deliverables.'
    },
    {
      id: 'std-indemnity',
      title: 'Indemnification & Hold Harmless',
      category: 'Legal',
      tags: ['indemnify', 'defend', 'third-party', 'claim'],
      body: 'Indemnification. Each party ("Indemnifying Party") shall defend, indemnify, and hold harmless the other party and its officers, directors, employees, and agents from and against any third-party claims, damages, losses, liabilities, and reasonable attorneys\' fees arising from: (a) bodily injury or tangible property damage caused by the Indemnifying Party\'s negligence or willful misconduct; or (b) any allegation that materials supplied by the Indemnifying Party infringe or misappropriate a third party\'s intellectual property rights, provided the indemnified party gives prompt written notice and reasonable cooperation.'
    },
    {
      id: 'std-methodology',
      title: 'Research Methodology',
      category: 'Academic',
      tags: ['methods', 'methodology', 'protocol', 'design'],
      body: 'Methodology. This study employed a structured mixed-methods research design combining quantitative measurement with qualitative thematic coding. Primary data were collected under standardized protocols to ensure reproducibility and minimize observer bias. Analytical procedures were pre-registered prior to evaluation, and statistical significance was assessed using two-tailed tests at an alpha threshold of 0.05 with appropriate corrections for multiple comparisons. All computational scripts and parameter configurations are documented in the supplementary appendix.'
    },
    {
      id: 'std-ethics',
      title: 'Ethics Statement & IRB Approval',
      category: 'Academic',
      tags: ['ethics', 'irb', 'consent', 'human subjects'],
      body: 'Ethics Statement. All procedures involving human participants were reviewed and approved by the Institutional Review Board of [Institution Name] (Protocol ID: [IRB-XXXX-YYYY]) and conducted in accordance with the Declaration of Helsinki and applicable national regulations. Written informed consent was obtained from all participants prior to enrollment, and all personally identifiable information was de-identified and stored on encrypted, access-controlled systems.'
    },
    {
      id: 'std-ack',
      title: 'Acknowledgments & Funding Disclosure',
      category: 'Academic',
      tags: ['acknowledgments', 'funding', 'grant', 'conflicts'],
      body: 'Acknowledgments. The authors thank the research assistants, peer reviewers, and technical staff who provided constructive feedback and infrastructure support throughout this project. This work was supported by [Funding Agency Name] under Grant No. [Grant Number]. The funders had no role in study design, data collection, analysis, interpretation, or the decision to submit this manuscript for publication. The authors declare no competing financial interests.'
    },
    {
      id: 'std-data-avail',
      title: 'Data Availability Statement',
      category: 'Academic',
      tags: ['data', 'open science', 'repository', 'reproducibility'],
      body: 'Data Availability. The anonymized datasets generated and analyzed during the current study, together with replication code and documentation, are openly available in [Repository Name] under DOI [10.XXXX/XXXXX]. Additional restricted materials containing sensitive records may be requested from the corresponding author subject to institutional data-sharing agreements and ethics approval.'
    }
  ];

  // Runtime state
  const state = {
    isOpen: false,
    activeTab: 'crossref', // 'crossref' | 'clauses' | 'layout' | 'typography' | 'tracker' | 'quick'
    savedRange: null,
    selectedTextSnapshot: '',
    customClauses: [],
    selectedClauseId: STANDARD_CLAUSES[0].id,
    clauseSearch: '',
    clauseCategory: 'All',
    diffCompareText: '',
    refPrefix: 'See ',
    refSearch: '',
    layout: Object.assign({}, DEFAULT_LAYOUT),
    typo: Object.assign({}, DEFAULT_TYPO),
    tracker: Object.assign({}, DEFAULT_TRACKER),
    toastTimer: null
  };

  let modalEl = null;
  let escapeBound = false;

  // ---------------------------------------------------------------------------
  // Storage helper (SDSStore with localStorage fallback)
  // ---------------------------------------------------------------------------
  async function storeGet(key, fallback) {
    try {
      if (window.SDSStore && typeof window.SDSStore.get === 'function') {
        const rec = await window.SDSStore.get('meta', key);
        if (rec && typeof rec === 'object' && 'value' in rec) {
          return rec.value !== undefined && rec.value !== null ? rec.value : fallback;
        }
        if (rec !== undefined && rec !== null) return rec;
      }
    } catch (_) {
      // fall through to localStorage
    }
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (_) {
      // ignore parse/storage errors
    }
    return fallback;
  }

  async function storePut(key, value) {
    try {
      if (window.SDSStore && typeof window.SDSStore.put === 'function') {
        await window.SDSStore.put('meta', { key, value });
        return true;
      }
    } catch (_) {
      // fall through to localStorage
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Inert HTML -> plain text via DOMParser (never div.innerHTML)
  // ---------------------------------------------------------------------------
  function htmlToPlainText(html) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(String(html || ''), 'text/html');
      const blockTags = new Set([
        'P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
        'LI', 'TR', 'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'HR'
      ]);
      const parts = [];
      function walk(node) {
        if (!node) return;
        if (node.nodeType === 3) {
          parts.push(node.nodeValue || '');
          return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return;
        if (tag === 'BR') {
          parts.push('\n');
          return;
        }
        if (tag === 'HR') {
          parts.push('\n---\n');
          return;
        }
        const isBlock = blockTags.has(tag);
        if (isBlock && parts.length && !/\n$/.test(parts[parts.length - 1])) {
          parts.push('\n');
        }
        if (tag === 'LI') parts.push('• ');
        const children = node.childNodes;
        for (let i = 0; i < children.length; i++) {
          walk(children[i]);
        }
        if (tag === 'TD' || tag === 'TH') parts.push('\t');
        if (isBlock && !/\n$/.test(parts[parts.length - 1] || '')) {
          parts.push('\n');
        }
      }
      walk(doc.body);
      return parts
        .join('')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    } catch (_) {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getEditor() {
    return document.getElementById(EDITOR_ID);
  }

  function notifyEditor(editor) {
    if (!editor) return;
    try {
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {
      // ignore
    }
  }

  function captureEditorSelection() {
    const editor = getEditor();
    if (!editor) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      state.savedRange = range.cloneRange();
      state.selectedTextSnapshot = sel.toString() || '';
    }
  }

  function restoreEditorSelection() {
    const editor = getEditor();
    if (!editor) return null;
    const sel = window.getSelection();
    if (!sel) return null;
    if (state.savedRange && editor.contains(state.savedRange.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(state.savedRange.cloneRange());
      return state.savedRange.cloneRange();
    }
    return null;
  }

  function insertNodeAtCursor(node, replaceSelection) {
    const editor = getEditor();
    if (!editor) return { ok: false, message: 'Word editor (#s3WordEditor) not found.' };
    editor.focus();
    const range = restoreEditorSelection();
    if (range) {
      if (replaceSelection || !range.collapsed) {
        range.deleteContents();
      }
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      state.savedRange = range.cloneRange();
    } else {
      editor.appendChild(node);
    }
    notifyEditor(editor);
    return { ok: true };
  }

  function showToast(msg, kind) {
    if (!modalEl) return;
    const el = modalEl.querySelector('.r5WPub_toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'r5WPub_toast is-visible' + (kind === 'error' ? ' is-error' : kind === 'ok' ? ' is-ok' : '');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      if (el) el.className = 'r5WPub_toast';
    }, 3200);
  }

  // ---------------------------------------------------------------------------
  // Base CSS (zero backdrop-filter, 100dvh, 40px+ tap targets, 16px mobile)
  // ---------------------------------------------------------------------------
  function injectBaseStyles() {
    if (document.getElementById(BASE_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = BASE_STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 99990;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(15, 23, 42, 0.72);
        padding: 12px;
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        color: #0f172a;
      }
      #${MODAL_ID}.is-open { display: flex; }
      #${MODAL_ID} * { box-sizing: border-box; }

      .r5WPub_shell {
        width: min(1060px, 100%);
        height: min(860px, calc(100dvh - 24px));
        max-height: 100dvh;
        background: #ffffff;
        border-radius: 14px;
        border: 1px solid #cbd5e1;
        box-shadow: 0 22px 50px rgba(15, 23, 42, 0.35);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .r5WPub_header {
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
      .r5WPub_title {
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.01em;
        margin: 0;
      }
      .r5WPub_subtitle {
        font-size: 12px;
        color: #94a3b8;
        margin-top: 2px;
      }
      .r5WPub_close_btn {
        min-width: 40px;
        min-height: 40px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #f8fafc;
        font-size: 18px;
        font-weight: 600;
        cursor: pointer;
        touch-action: manipulation;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .r5WPub_close_btn:hover { background: #334155; }

      .r5WPub_tabs {
        display: flex;
        gap: 6px;
        padding: 8px 12px;
        background: #f1f5f9;
        border-bottom: 1px solid #cbd5e1;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        flex-shrink: 0;
      }
      .r5WPub_tab {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 8px;
        border: 1px solid transparent;
        background: transparent;
        color: #334155;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        touch-action: manipulation;
        transition: background 0.12s, color 0.12s;
      }
      .r5WPub_tab:hover { background: #e2e8f0; }
      .r5WPub_tab.is-active {
        background: #1e3a8a;
        color: #ffffff;
        border-color: #1e3a8a;
      }

      .r5WPub_body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 16px;
        background: #f8fafc;
      }

      .r5WPub_panel { display: none; }
      .r5WPub_panel.is-active { display: block; }

      .r5WPub_card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 14px;
        margin-bottom: 14px;
      }
      .r5WPub_card h3 {
        margin: 0 0 8px 0;
        font-size: 14px;
        font-weight: 700;
        color: #0f172a;
      }
      .r5WPub_row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
      }
      .r5WPub_grid2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .r5WPub_grid3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }
      @media (max-width: 720px) {
        .r5WPub_grid2, .r5WPub_grid3 { grid-template-columns: 1fr; }
        #${MODAL_ID} { padding: 0; }
        .r5WPub_shell { width: 100%; height: 100dvh; border-radius: 0; }
      }

      .r5WPub_btn {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        touch-action: manipulation;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .r5WPub_btn:hover { background: #f1f5f9; }
      .r5WPub_btn.is-primary {
        background: #1e3a8a;
        border-color: #1e3a8a;
        color: #ffffff;
      }
      .r5WPub_btn.is-primary:hover { background: #1d4ed8; }
      .r5WPub_btn.is-danger {
        background: #fef2f2;
        border-color: #fecaca;
        color: #991b1b;
      }

      .r5WPub_input, .r5WPub_select, .r5WPub_textarea {
        min-height: 40px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
        width: 100%;
      }
      .r5WPub_textarea {
        min-height: 88px;
        resize: vertical;
        font-family: inherit;
      }
      @media (pointer: coarse), (max-width: 768px) {
        .r5WPub_input, .r5WPub_select, .r5WPub_textarea {
          font-size: 16px !important;
        }
      }

      .r5WPub_label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: #475569;
        margin-bottom: 4px;
      }
      .r5WPub_list {
        max-height: 360px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #ffffff;
      }
      .r5WPub_item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-bottom: 1px solid #f1f5f9;
      }
      .r5WPub_item:last-child { border-bottom: none; }
      .r5WPub_item.is-selected { background: #eff6ff; }
      .r5WPub_badge {
        display: inline-block;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: #e2e8f0;
        color: #334155;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .r5WPub_badge.is-legal { background: #dbeafe; color: #1e40af; }
      .r5WPub_badge.is-academic { background: #dcfce7; color: #166534; }
      .r5WPub_badge.is-custom { background: #fef3c7; color: #92400e; }

      .r5WPub_diff_box {
        font-family: Georgia, serif;
        font-size: 13px;
        line-height: 1.65;
        padding: 12px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        max-height: 220px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .r5WPub_diff_box ins {
        background: #dcfce7;
        color: #166534;
        text-decoration: none;
        padding: 0 2px;
        border-radius: 3px;
      }
      .r5WPub_diff_box del {
        background: #fee2e2;
        color: #991b1b;
        text-decoration: line-through;
        padding: 0 2px;
        border-radius: 3px;
      }

      .r5WPub_stat_grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
        gap: 10px;
      }
      .r5WPub_stat {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 10px 12px;
      }
      .r5WPub_stat_val { font-size: 20px; font-weight: 800; color: #0f172a; }
      .r5WPub_stat_lbl { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; margin-top: 2px; }

      .r5WPub_progress_wrap {
        height: 14px;
        background: #e2e8f0;
        border-radius: 999px;
        overflow: hidden;
        margin: 10px 0 6px;
      }
      .r5WPub_progress_bar {
        height: 100%;
        background: #1e3a8a;
        transition: width 0.2s ease;
      }

      .r5WPub_quick_grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 10px;
      }
      .r5WPub_quick_btn {
        min-height: 52px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        text-align: left;
        cursor: pointer;
        touch-action: manipulation;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
      }
      .r5WPub_quick_btn:hover { background: #eff6ff; border-color: #93c5fd; }
      .r5WPub_quick_btn strong { font-size: 13px; }
      .r5WPub_quick_btn span { font-size: 11px; color: #64748b; }

      .r5WPub_table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
      }
      .r5WPub_table th, .r5WPub_table td {
        padding: 7px 8px;
        border-bottom: 1px solid #e2e8f0;
        text-align: left;
      }
      .r5WPub_table th { background: #f1f5f9; color: #334155; font-weight: 700; }

      .r5WPub_toast {
        position: absolute;
        left: 50%;
        bottom: 18px;
        transform: translateX(-50%);
        background: #0f172a;
        color: #ffffff;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s;
        z-index: 10;
        max-width: 90%;
        text-align: center;
        box-shadow: 0 10px 25px rgba(15, 23, 42, 0.35);
      }
      .r5WPub_toast.is-visible { opacity: 1; }
      .r5WPub_toast.is-ok { background: #166534; }
      .r5WPub_toast.is-error { background: #991b1b; }

      .r5WPub_muted { font-size: 12px; color: #64748b; }
      .r5WPub_preview_box {
        padding: 14px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
      }

      /* In-editor publishing elements */
      #${EDITOR_ID} a.r5WPub_ref {
        color: #1d4ed8;
        text-decoration: none;
        border-bottom: 1px dotted #1d4ed8;
        cursor: pointer;
        font-weight: 600;
      }
      #${EDITOR_ID} a.r5WPub_ref.is-broken {
        color: #b91c1c;
        border-bottom-color: #b91c1c;
        background: #fef2f2;
      }
      #${EDITOR_ID} .r5WPub_highlight_flash {
        background: #fef08a !important;
        transition: background 0.6s ease;
      }
      #${EDITOR_ID} .r5WPub_page_break {
        margin: 18px 0;
        padding: 6px;
        border-top: 2px dashed #94a3b8;
        border-bottom: 1px dashed #cbd5e1;
        text-align: center;
        font-size: 11px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #64748b;
        page-break-after: always;
        break-after: page;
        user-select: none;
      }
      #${EDITOR_ID} hr.r5WPub_divider {
        border: 0;
        border-top: 2px solid #334155;
        width: 60%;
        margin: 22px auto;
      }
      #${EDITOR_ID} .r5WPub_sig_block {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;
        margin: 22px 0;
        padding: 14px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        break-inside: avoid;
      }
      #${EDITOR_ID} .r5WPub_sig_line {
        border-bottom: 1px solid #0f172a;
        height: 28px;
        margin-bottom: 4px;
      }
      #${EDITOR_ID} .r5WPub_abstract_box {
        margin: 18px 0;
        padding: 14px 18px;
        border-left: 4px solid #1e3a8a;
        background: #f8fafc;
        break-inside: avoid;
      }
      #${EDITOR_ID} .r5WPub_def_box {
        margin: 14px 0;
        padding: 10px 14px;
        border: 1px solid #cbd5e1;
        border-left: 3px solid #0f766e;
        border-radius: 4px;
        background: #f0fdfa;
        break-inside: avoid;
      }
      #${EDITOR_ID} .r5WPub_abstract_box > strong {
        display: block;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin-bottom: 6px;
      }
      #${EDITOR_ID} .r5WPub_footnotes {
        margin-top: 28px;
        padding-top: 10px;
        border-top: 1px solid #94a3b8;
        font-size: 12px;
      }
      #${EDITOR_ID} sup.r5WPub_fn_marker {
        color: #1e3a8a;
        font-weight: 700;
        font-size: 0.72em;
        margin-left: 1px;
      }
      #${EDITOR_ID} .r5WPub_hanging {
        padding-left: 2em;
        text-indent: -2em;
      }
      @media print {
        #${EDITOR_ID} .r5WPub_page_break {
          border: none;
          color: transparent;
          height: 0;
          margin: 0;
          padding: 0;
          page-break-after: always;
          break-after: page;
        }
        #${MODAL_ID} { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // ENGINE 1: Auto-Cross-Reference Resolver
  // ---------------------------------------------------------------------------
  function cleanLabel(text, maxLen) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    return t.length > maxLen ? t.slice(0, maxLen - 1) + '…' : t;
  }

  function scanCrossRefTargets() {
    const editor = getEditor();
    if (!editor) return [];

    const targets = [];
    const seen = new Set();
    let h1 = 0, h2 = 0, h3 = 0, h4 = 0;
    let figCount = 0;
    let tblCount = 0;
    let clauseCount = 0;
    let customCount = 0;

    function ensureId(el, prefix, num) {
      if (!el.id) {
        el.id = 'r5ref_' + prefix + '_' + String(num).replace(/[^a-zA-Z0-9]/g, '_') + '_' + Math.random().toString(36).slice(2, 6);
      }
      return el.id;
    }

    const candidates = editor.querySelectorAll('h1, h2, h3, h4, figure, table, [data-r5-ref-target], p, li');
    candidates.forEach((el) => {
      if (seen.has(el)) return;
      const tag = el.tagName.toUpperCase();
      const rawText = (el.textContent || '').trim();

      if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4') {
        if (!rawText) return;
        let num = '';
        if (tag === 'H1') { h1++; h2 = 0; h3 = 0; h4 = 0; num = String(h1); }
        else if (tag === 'H2') { if (h1 === 0) h1 = 1; h2++; h3 = 0; h4 = 0; num = h1 + '.' + h2; }
        else if (tag === 'H3') { if (h1 === 0) h1 = 1; if (h2 === 0) h2 = 1; h3++; h4 = 0; num = h1 + '.' + h2 + '.' + h3; }
        else { if (h1 === 0) h1 = 1; if (h2 === 0) h2 = 1; if (h3 === 0) h3 = 1; h4++; num = h1 + '.' + h2 + '.' + h3 + '.' + h4; }

        const id = ensureId(el, 'sec', num);
        el.setAttribute('data-r5-ref-target', '1');
        el.setAttribute('data-r5-ref-type', 'Section');
        el.setAttribute('data-r5-ref-num', num);
        targets.push({ id, type: 'Section', number: num, label: 'Section ' + num, preview: cleanLabel(rawText, 64) });
        seen.add(el);
        return;
      }

      if (tag === 'FIGURE') {
        figCount++;
        const cap = el.querySelector('figcaption');
        const id = ensureId(el, 'fig', figCount);
        el.setAttribute('data-r5-ref-target', '1');
        el.setAttribute('data-r5-ref-type', 'Figure');
        el.setAttribute('data-r5-ref-num', String(figCount));
        targets.push({ id, type: 'Figure', number: String(figCount), label: 'Figure ' + figCount, preview: cleanLabel(cap ? cap.textContent : rawText || 'Figure', 64) });
        seen.add(el);
        return;
      }

      if (tag === 'TABLE') {
        tblCount++;
        const cap = el.querySelector('caption');
        const id = ensureId(el, 'tbl', tblCount);
        el.setAttribute('data-r5-ref-target', '1');
        el.setAttribute('data-r5-ref-type', 'Table');
        el.setAttribute('data-r5-ref-num', String(tblCount));
        targets.push({ id, type: 'Table', number: String(tblCount), label: 'Table ' + tblCount, preview: cleanLabel(cap ? cap.textContent : rawText || 'Table', 64) });
        seen.add(el);
        return;
      }

      if (tag === 'P' || tag === 'LI') {
        const clauseMatch = rawText.match(/^(Clause|Article)\s+(\d+(?:\.\d+)*)\b/i);
        if (clauseMatch) {
          clauseCount++;
          const num = clauseMatch[2] || String(clauseCount);
          const type = clauseMatch[1].charAt(0).toUpperCase() + clauseMatch[1].slice(1).toLowerCase();
          const id = ensureId(el, 'cl', num);
          el.setAttribute('data-r5-ref-target', '1');
          el.setAttribute('data-r5-ref-type', type);
          el.setAttribute('data-r5-ref-num', num);
          targets.push({ id, type, number: num, label: type + ' ' + num, preview: cleanLabel(rawText, 64) });
          seen.add(el);
          return;
        }
      }

      if (el.hasAttribute('data-r5-ref-target') && !seen.has(el)) {
        customCount++;
        const type = el.getAttribute('data-r5-ref-type') || 'Ref';
        const num = el.getAttribute('data-r5-ref-num') || String(customCount);
        const id = ensureId(el, 'ref', num);
        targets.push({ id, type, number: num, label: type + ' ' + num, preview: cleanLabel(rawText || id, 64) });
        seen.add(el);
      }
    });

    return targets;
  }

  function syncCrossRefs() {
    const editor = getEditor();
    if (!editor) {
      return { ok: false, message: 'Word editor (#s3WordEditor) not found.', targets: 0, updated: 0, broken: 0 };
    }
    const targets = scanCrossRefTargets();
    const map = new Map();
    targets.forEach((t) => map.set(t.id, t));

    const links = editor.querySelectorAll('a[data-r5-ref-to]');
    let updated = 0;
    let broken = 0;
    links.forEach((a) => {
      const targetId = a.getAttribute('data-r5-ref-to');
      const prefix = a.getAttribute('data-r5-ref-prefix') || '';
      const info = map.get(targetId);
      if (info) {
        const nextText = prefix + info.label;
        if (a.textContent !== nextText) {
          a.textContent = nextText;
          updated++;
        }
        a.classList.remove('is-broken');
        a.setAttribute('href', '#' + info.id);
      } else {
        a.classList.add('is-broken');
        if (!a.textContent.includes('[Broken Ref]')) {
          a.textContent = (prefix + ' [Broken Ref]').trim();
        }
        broken++;
      }
    });

    notifyEditor(editor);
    return {
      ok: true,
      targets: targets.length,
      links: links.length,
      updated,
      broken,
      message: `Synced ${links.length} reference(s) across ${targets.length} target(s)` + (broken ? ` (${broken} broken)` : '') + '.'
    };
  }

  function bindCrossRefClickHandler() {
    const editor = getEditor();
    if (!editor || editor.__r5WPubRefBound) return;
    editor.__r5WPubRefBound = true;
    editor.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[data-r5-ref-to]') : null;
      if (!link) return;
      const targetId = link.getAttribute('data-r5-ref-to');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.add('r5WPub_highlight_flash');
        setTimeout(() => targetEl.classList.remove('r5WPub_highlight_flash'), 1200);
      }
    });
  }

  function insertCrossRef(target) {
    const prefix = state.refPrefix || '';
    const a = document.createElement('a');
    a.className = 'r5WPub_ref';
    a.href = '#' + target.id;
    a.setAttribute('data-r5-ref-to', target.id);
    a.setAttribute('data-r5-ref-prefix', prefix);
    a.textContent = prefix + target.label;
    const res = insertNodeAtCursor(a, false);
    if (res.ok) showToast('Inserted "' + a.textContent + '"', 'ok');
    else showToast(res.message, 'error');
  }

  // ---------------------------------------------------------------------------
  // ENGINE 2: Clause Library & Inline Redline Diff
  // ---------------------------------------------------------------------------
  function getClauseLibrary() {
    return STANDARD_CLAUSES.concat(state.customClauses || []);
  }

  function computeWordDiff(oldText, newText) {
    const a = String(oldText || '').trim().split(/\s+/).filter(Boolean);
    const b = String(newText || '').trim().split(/\s+/).filter(Boolean);

    if (a.length === 0) {
      return { ops: b.map((w) => ({ type: 'add', word: w })), added: b.length, removed: 0, same: 0 };
    }
    if (b.length === 0) {
      return { ops: a.map((w) => ({ type: 'del', word: w })), added: 0, removed: a.length, same: 0 };
    }

    // Cap DP matrix size for safety on very large inputs
    const MAX_TOKENS = 220;
    const aa = a.slice(0, MAX_TOKENS);
    const bb = b.slice(0, MAX_TOKENS);
    const m = aa.length;
    const n = bb.length;
    const dp = new Array(m + 1);
    for (let i = 0; i <= m; i++) dp[i] = new Int32Array(n + 1);

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (aa[i] === bb[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }

    const ops = [];
    let i = 0, j = 0, added = 0, removed = 0, same = 0;
    while (i < m && j < n) {
      if (aa[i] === bb[j]) {
        ops.push({ type: 'eq', word: aa[i] });
        same++; i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', word: aa[i] });
        removed++; i++;
      } else {
        ops.push({ type: 'add', word: bb[j] });
        added++; j++;
      }
    }
    while (i < m) { ops.push({ type: 'del', word: aa[i++] }); removed++; }
    while (j < n) { ops.push({ type: 'add', word: bb[j++] }); added++; }

    return { ops, added, removed, same, truncated: a.length > MAX_TOKENS || b.length > MAX_TOKENS };
  }

  function renderDiffHtml(diff) {
    return diff.ops
      .map((op) => {
        const w = escapeHtml(op.word);
        if (op.type === 'add') return '<ins>' + w + '</ins>';
        if (op.type === 'del') return '<del>' + w + '</del>';
        return w;
      })
      .join(' ');
  }

  // ---------------------------------------------------------------------------
  // ENGINE 3: Multi-Column Magazine & Academic Layout Engine
  // ---------------------------------------------------------------------------
  function applyLayout(config) {
    if (config && typeof config === 'object') {
      state.layout = Object.assign({}, DEFAULT_LAYOUT, state.layout, config);
    }
    const cfg = state.layout;
    let style = document.getElementById(LAYOUT_STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = LAYOUT_STYLE_ID;
      document.head.appendChild(style);
    }

    const cols = Math.max(1, Math.min(3, Number(cfg.columns) || 1));
    const gap = Math.max(0.5, Math.min(4, Number(cfg.gapEm) || 2));
    const allowedRules = new Set(['none', 'solid', 'dashed', 'dotted']);
    const safeRuleStyle = allowedRules.has(cfg.ruleStyle) ? cfg.ruleStyle : 'none';
    const safeRuleColor = /^#[0-9a-fA-F]{3,8}$/.test(String(cfg.ruleColor || '')) ? String(cfg.ruleColor) : '#cbd5e1';
    const rule = safeRuleStyle !== 'none'
      ? `${Math.max(1, Math.min(4, Number(cfg.ruleWidth) || 1))}px ${safeRuleStyle} ${safeRuleColor}`
      : 'none';
    const marginMap = { compact: '0.5in', standard: '0.85in', wide: '1.15in' };
    const pageMargin = marginMap[cfg.printMargin] || '0.85in';

    let css = `
      #${EDITOR_ID} {
        column-count: ${cols};
        column-gap: ${gap}em;
        column-rule: ${rule};
      }
    `;
    if (cfg.breakAvoid) {
      css += `
        #${EDITOR_ID} h1, #${EDITOR_ID} h2, #${EDITOR_ID} h3, #${EDITOR_ID} h4,
        #${EDITOR_ID} figure, #${EDITOR_ID} table, #${EDITOR_ID} blockquote,
        #${EDITOR_ID} .r5WPub_sig_block, #${EDITOR_ID} .r5WPub_abstract_box, #${EDITOR_ID} .r5WPub_def_box {
          break-inside: avoid;
          page-break-inside: avoid;
        }
        #${EDITOR_ID} h1, #${EDITOR_ID} h2, #${EDITOR_ID} h3 {
          break-after: avoid;
          page-break-after: avoid;
        }
      `;
    }
    if (cfg.spanAllHeadings && cols > 1) {
      css += `
        #${EDITOR_ID} h1, #${EDITOR_ID} .r5WPub_abstract_box, #${EDITOR_ID} .r5WPub_sig_block {
          column-span: all;
        }
      `;
    }
    if (cfg.printOptimize) {
      css += `
        @media print {
          @page { margin: ${pageMargin}; }
          #${EDITOR_ID} {
            column-count: ${cols};
            column-gap: ${gap}em;
            column-rule: ${rule};
            color: #000000 !important;
            background: #ffffff !important;
            orphans: 3;
            widows: 3;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `;
    }

    style.textContent = css;
    storePut(STORE_KEYS.layout, state.layout);
    return Object.assign({}, state.layout);
  }

  function resetLayout() {
    state.layout = Object.assign({}, DEFAULT_LAYOUT);
    const style = document.getElementById(LAYOUT_STYLE_ID);
    if (style) style.remove();
    storePut(STORE_KEYS.layout, state.layout);
  }

  // ---------------------------------------------------------------------------
  // ENGINE 4: Drop-Cap & Typography Styler
  // ---------------------------------------------------------------------------
  function applyTypography(config) {
    if (config && typeof config === 'object') {
      state.typo = Object.assign({}, DEFAULT_TYPO, state.typo, config);
    }
    const cfg = state.typo;
    let style = document.getElementById(TYPO_STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = TYPO_STYLE_ID;
      document.head.appendChild(style);
    }

    const safeFont = (v) => String(v || '').replace(/[;{}<>\\]/g, '').trim();
    const safeBodyFont = safeFont(cfg.bodyFont);
    const safeHeadingFont = safeFont(cfg.headingFont);
    const safeMonoFont = safeFont(cfg.monoFont);
    const safeDropCapColor = /^#[0-9a-fA-F]{3,8}$/.test(String(cfg.dropCapColor || '')) ? String(cfg.dropCapColor) : '#1e3a8a';
    const lines = Math.max(2, Math.min(4, Number(cfg.dropCapLines) || 3));
    const dropCapSize = (lines * Number(cfg.lineHeight || 1.6) * 0.92).toFixed(2) + 'em';
    let css = `
      #${EDITOR_ID} {
        ${safeBodyFont ? `font-family: ${safeBodyFont};` : ''}
        font-size: ${Math.max(12, Math.min(22, Number(cfg.fontSizePx) || 15))}px;
        line-height: ${Math.max(1.15, Math.min(2.2, Number(cfg.lineHeight) || 1.6))};
        text-align: ${cfg.textAlign === 'justify' ? 'justify' : 'left'};
        hyphens: ${cfg.hyphens ? 'auto' : 'none'};
      }
      #${EDITOR_ID} p {
        margin-bottom: ${Math.max(0, Math.min(24, Number(cfg.paragraphSpacingPx) || 12))}px;
      }
    `;
    if (safeHeadingFont) {
      css += `
        #${EDITOR_ID} h1, #${EDITOR_ID} h2, #${EDITOR_ID} h3, #${EDITOR_ID} h4 {
          font-family: ${safeHeadingFont};
        }
      `;
    }
    if (safeMonoFont) {
      css += `
        #${EDITOR_ID} code, #${EDITOR_ID} pre {
          font-family: ${safeMonoFont};
        }
      `;
    }
    if (cfg.hangingIndent) {
      css += `
        #${EDITOR_ID} p {
          padding-left: 2em;
          text-indent: -2em;
        }
      `;
    }
    if (cfg.dropCapMode === 'first') {
      css += `
        #${EDITOR_ID} > p:first-of-type::first-letter {
          float: left;
          font-size: ${dropCapSize};
          line-height: 0.85;
          padding-right: 0.12em;
          padding-top: 0.04em;
          font-weight: 700;
          color: ${safeDropCapColor};
          font-family: ${FONT_STACKS.serifAcademic};
        }
      `;
    } else if (cfg.dropCapMode === 'headings') {
      css += `
        #${EDITOR_ID} h1 + p::first-letter,
        #${EDITOR_ID} h2 + p::first-letter {
          float: left;
          font-size: ${dropCapSize};
          line-height: 0.85;
          padding-right: 0.12em;
          padding-top: 0.04em;
          font-weight: 700;
          color: ${safeDropCapColor};
          font-family: ${FONT_STACKS.serifAcademic};
        }
      `;
    }
    if (cfg.smallCapsLeadIn) {
      css += `
        #${EDITOR_ID} > p:first-of-type::first-line,
        #${EDITOR_ID} h1 + p::first-line {
          font-variant: small-caps;
          letter-spacing: 0.04em;
        }
      `;
    }

    style.textContent = css;
    storePut(STORE_KEYS.typo, state.typo);
    return Object.assign({}, state.typo);
  }

  function resetTypography() {
    state.typo = Object.assign({}, DEFAULT_TYPO);
    const style = document.getElementById(TYPO_STYLE_ID);
    if (style) style.remove();
    storePut(STORE_KEYS.typo, state.typo);
  }

  // ---------------------------------------------------------------------------
  // ENGINE 5: Manuscript Word/Page Target & Pacing Tracker
  // ---------------------------------------------------------------------------
  function countWords(text) {
    const t = String(text || '').trim();
    if (!t) return 0;
    return t.split(/\s+/).filter(Boolean).length;
  }

  function computeManuscriptStats() {
    const editor = getEditor();
    const rawHtml = editor ? editor.innerHTML : '';
    const plain = htmlToPlainText(rawHtml);
    const words = countWords(plain);
    const charsWithSpaces = plain.length;
    const charsNoSpaces = plain.replace(/\s+/g, '').length;
    const sentences = plain ? plain.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = plain ? plain.split(/\n{1,}/).filter((p) => p.trim().length > 0).length : 0;
    const wpp = Math.max(100, Number(state.tracker.wordsPerPage) || 250);
    const target = Math.max(50, Number(state.tracker.targetWords) || 5000);
    const estPages = words === 0 ? 0 : Math.max(0.1, Number((words / wpp).toFixed(1)));
    const readMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 225));
    const progressPct = Math.min(100, Math.round((words / target) * 100));
    const remaining = Math.max(0, target - words);

    if (state.tracker.sessionBaseline === null) {
      state.tracker.sessionBaseline = words;
      state.tracker.sessionStartIso = new Date().toISOString();
    }
    const sessionDelta = words - (Number(state.tracker.sessionBaseline) || 0);

    // Section-by-section breakdown from h1-h3
    const sections = [];
    if (editor) {
      let current = { level: 0, title: '(Preamble)', words: 0 };
      const children = editor.childNodes;
      for (let i = 0; i < children.length; i++) {
        const node = children[i];
        const tag = node.nodeType === 1 ? node.tagName.toUpperCase() : '';
        if (tag === 'H1' || tag === 'H2' || tag === 'H3') {
          if (current.words > 0 || current.level > 0) sections.push(current);
          current = {
            level: Number(tag[1]),
            title: cleanLabel((node.textContent || '').trim() || '(Untitled)', 48),
            words: 0
          };
        } else {
          current.words += countWords(node.textContent || '');
        }
      }
      if (current.words > 0 || current.level > 0) sections.push(current);
    }

    return {
      words,
      charsWithSpaces,
      charsNoSpaces,
      sentences,
      paragraphs,
      targetWords: target,
      wordsPerPage: wpp,
      estPages,
      readMinutes,
      progressPct,
      remaining,
      overage: Math.max(0, words - target),
      sessionBaseline: state.tracker.sessionBaseline,
      sessionDelta,
      sections
    };
  }

  // ---------------------------------------------------------------------------
  // 15 Small Atomic Tools / Presets / Normalizers
  // ---------------------------------------------------------------------------
  function walkTextNodes(root, fn) {
    if (!root) return 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let count = 0;
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentNode;
      if (parent && (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE')) continue;
      const before = node.nodeValue;
      const after = fn(before);
      if (after !== before) {
        node.nodeValue = after;
        count++;
      }
    }
    return count;
  }

  const ACRO_WHITELIST = new Set(['NDA', 'IRB', 'USA', 'UK', 'EU', 'ISO', 'PDF', 'AI', 'API', 'IP', 'DOI', 'URL', 'HTML', 'CSS', 'ID', 'LLC', 'INC', 'FAQ', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX']);

  function toSentenceCaseHeading(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return text;
    const letters = trimmed.replace(/[^a-zA-Z]/g, '');
    if (letters.length < 4) return text;
    const upper = letters.replace(/[^A-Z]/g, '').length;
    if (upper / letters.length < 0.75) return text; // not predominantly ALL-CAPS
    const lowerWords = trimmed.split(/(\s+)/).map((tok, idx) => {
      if (/^\s+$/.test(tok)) return tok;
      const bare = tok.replace(/[^A-Za-z]/g, '');
      if (ACRO_WHITELIST.has(bare.toUpperCase())) return tok.toUpperCase();
      return tok.toLowerCase();
    }).join('');
    return lowerWords.charAt(0).toUpperCase() + lowerWords.slice(1);
  }

  const QUICK_TOOLS = [
    { id: 'smartQuotes', label: '1. Smart Quotes', desc: 'Convert straight quotes to curly quotes' },
    { id: 'dashesEllipsis', label: '2. Em-Dash & Ellipsis', desc: 'Convert -- to — and ... to …' },
    { id: 'collapseSpaces', label: '3. Collapse Spaces', desc: 'Remove double & trailing spaces' },
    { id: 'insertPageBreak', label: '4. Print Page Break', desc: 'Insert page-break-after: always marker' },
    { id: 'insertDivider', label: '5. Section Divider', desc: 'Insert styled horizontal rule (<hr>)' },
    { id: 'insertSignatureBlock', label: '6. Signature Block', desc: 'Party A / Party B / Date / Witness' },
    { id: 'insertAbstractBox', label: '7. Abstract Box', desc: 'Insert academic abstract container' },
    { id: 'insertDefinitionBox', label: '8. Definition Term Box', desc: 'Insert legal/academic term box' },
    { id: 'insertFootnote', label: '9. Footnote Marker', desc: 'Insert numbered callout + endnote' },
    { id: 'hangingIndent', label: '10. Hanging Indent', desc: 'Bibliography style on selection or all' },
    { id: 'stripEmptyTrailing', label: '11. Strip Empty Trailing', desc: 'Remove trailing blank paragraphs' },
    { id: 'sentenceCaseHeadings', label: '12. Sentence-Case Headings', desc: 'Normalize ALL-CAPS headings' },
    { id: 'insertIsoDate', label: '13. ISO Date Stamp', desc: 'Insert YYYY-MM-DD HH:MM:SS' },
    { id: 'exportHtml', label: '14. Export Print HTML', desc: 'Download clean HTML (45s revoke)' },
    { id: 'copyPlainText', label: '15. Copy Plain Text', desc: 'Via inert DOMParser to clipboard' }
  ];

  function runQuickTool(toolId) {
    const editor = getEditor();
    if (!editor && toolId !== 'exportHtml' && toolId !== 'copyPlainText') {
      return { ok: false, message: 'Word editor (#s3WordEditor) not found.' };
    }

    switch (toolId) {
      case 'smartQuotes': {
        const changed = walkTextNodes(editor, (s) =>
          s
            .replace(/(^|[\s(\[{—–])"/g, '$1\u201C')
            .replace(/"/g, '\u201D')
            .replace(/(^|[\s(\[{—–])'/g, '$1\u2018')
            .replace(/'/g, '\u2019')
        );
        notifyEditor(editor);
        return { ok: true, message: `Smart quotes applied to ${changed} text node(s).`, changed };
      }

      case 'dashesEllipsis': {
        const changed = walkTextNodes(editor, (s) =>
          s.replace(/--+/g, '\u2014').replace(/\.\.\./g, '\u2026')
        );
        notifyEditor(editor);
        return { ok: true, message: `Dashes & ellipses converted in ${changed} text node(s).`, changed };
      }

      case 'collapseSpaces': {
        const changed = walkTextNodes(editor, (s) =>
          s.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '')
        );
        notifyEditor(editor);
        return { ok: true, message: `Collapsed extra spaces in ${changed} text node(s).`, changed };
      }

      case 'insertPageBreak': {
        const el = document.createElement('div');
        el.className = 'r5WPub_page_break';
        el.setAttribute('data-r5-page-break', '1');
        el.setAttribute('contenteditable', 'false');
        el.style.pageBreakAfter = 'always';
        el.style.breakAfter = 'page';
        el.textContent = '— Page Break —';
        const r = insertNodeAtCursor(el, false);
        return r.ok ? { ok: true, message: 'Inserted print page break.' } : r;
      }

      case 'insertDivider': {
        const hr = document.createElement('hr');
        hr.className = 'r5WPub_divider';
        const r = insertNodeAtCursor(hr, false);
        return r.ok ? { ok: true, message: 'Inserted section divider.' } : r;
      }

      case 'insertSignatureBlock': {
        const wrap = document.createElement('div');
        wrap.className = 'r5WPub_sig_block';
        wrap.setAttribute('data-r5-sig-block', '1');
        const cells = [
          { title: 'Party A (Authorized Signatory)', lines: ['Signature', 'Name & Title', 'Date'] },
          { title: 'Party B (Authorized Signatory)', lines: ['Signature', 'Name & Title', 'Date'] },
          { title: 'Witness 1', lines: ['Signature / Printed Name / Date'] },
          { title: 'Witness 2', lines: ['Signature / Printed Name / Date'] }
        ];
        cells.forEach((c) => {
          const box = document.createElement('div');
          const h = document.createElement('strong');
          h.style.display = 'block';
          h.style.fontSize = '12px';
          h.style.marginBottom = '8px';
          h.textContent = c.title;
          box.appendChild(h);
          c.lines.forEach((lbl) => {
            const line = document.createElement('div');
            line.className = 'r5WPub_sig_line';
            const sm = document.createElement('div');
            sm.style.fontSize = '11px';
            sm.style.color = '#475569';
            sm.style.marginBottom = '8px';
            sm.textContent = lbl;
            box.appendChild(line);
            box.appendChild(sm);
          });
          wrap.appendChild(box);
        });
        const r = insertNodeAtCursor(wrap, false);
        return r.ok ? { ok: true, message: 'Inserted legal signature block.' } : r;
      }

      case 'insertAbstractBox': {
        const box = document.createElement('div');
        box.className = 'r5WPub_abstract_box';
        box.setAttribute('data-r5-abstract', '1');
        const h = document.createElement('strong');
        h.style.display = 'block';
        h.style.fontSize = '12px';
        h.style.textTransform = 'uppercase';
        h.style.letterSpacing = '0.06em';
        h.style.marginBottom = '6px';
        h.textContent = 'Abstract';
        const p = document.createElement('p');
        p.style.margin = '0 0 6px 0';
        p.textContent = 'Summarize the research objective, methodology, primary findings, and principal conclusion in 150–250 words.';
        const kw = document.createElement('p');
        kw.style.margin = '0';
        kw.style.fontSize = '12px';
        const kwLabel = document.createElement('strong');
        kwLabel.textContent = 'Keywords: ';
        kw.appendChild(kwLabel);
        kw.appendChild(document.createTextNode('term one, term two, term three'));
        box.appendChild(h);
        box.appendChild(p);
        box.appendChild(kw);
        const r = insertNodeAtCursor(box, false);
        return r.ok ? { ok: true, message: 'Inserted academic abstract box.' } : r;
      }

      case 'insertDefinitionBox': {
        const box = document.createElement('div');
        box.className = 'r5WPub_def_box';
        const term = document.createElement('strong');
        term.textContent = 'Definition — "Term": ';
        const body = document.createTextNode('Enter the precise legal or technical meaning applicable throughout this document.');
        box.appendChild(term);
        box.appendChild(body);
        const r = insertNodeAtCursor(box, false);
        return r.ok ? { ok: true, message: 'Inserted definition term box.' } : r;
      }

      case 'insertFootnote': {
        let maxFn = 0;
        editor.querySelectorAll('sup.r5WPub_fn_marker').forEach((m) => {
          const val = parseInt(m.getAttribute('data-r5-fn') || '0', 10);
          if (val > maxFn) maxFn = val;
        });
        const n = maxFn + 1;
        const sup = document.createElement('sup');
        sup.className = 'r5WPub_fn_marker';
        sup.setAttribute('data-r5-fn', String(n));
        sup.textContent = `[${n}]`;
        const r = insertNodeAtCursor(sup, false);
        if (!r.ok) return r;

        let fnList = editor.querySelector('.r5WPub_footnotes');
        if (!fnList) {
          fnList = document.createElement('div');
          fnList.className = 'r5WPub_footnotes';
          fnList.style.marginTop = '28px';
          fnList.style.paddingTop = '10px';
          fnList.style.borderTop = '1px solid #94a3b8';
          fnList.style.fontSize = '12px';
          const hdr = document.createElement('strong');
          hdr.textContent = 'Footnotes';
          hdr.style.display = 'block';
          hdr.style.marginBottom = '6px';
          fnList.appendChild(hdr);
          editor.appendChild(fnList);
        }
        const entry = document.createElement('p');
        entry.style.margin = '2px 0';
        entry.textContent = `[${n}] Enter citation or explanatory note here.`;
        fnList.appendChild(entry);
        notifyEditor(editor);
        return { ok: true, message: `Inserted footnote marker [${n}] and endnote entry.` };
      }

      case 'hangingIndent': {
        const range = restoreEditorSelection();
        let count = 0;
        const paras = editor.querySelectorAll('p');
        if (range && !range.collapsed) {
          paras.forEach((p) => {
            if (range.intersectsNode(p)) {
              p.classList.toggle('r5WPub_hanging');
              p.style.paddingLeft = p.classList.contains('r5WPub_hanging') ? '2em' : '';
              p.style.textIndent = p.classList.contains('r5WPub_hanging') ? '-2em' : '';
              count++;
            }
          });
        } else {
          paras.forEach((p) => {
            p.classList.add('r5WPub_hanging');
            p.style.paddingLeft = '2em';
            p.style.textIndent = '-2em';
            count++;
          });
        }
        notifyEditor(editor);
        return { ok: true, message: `Updated hanging indent on ${count} paragraph(s).`, count };
      }

      case 'stripEmptyTrailing': {
        let removed = 0;
        while (editor.lastElementChild) {
          const el = editor.lastElementChild;
          const tag = el.tagName.toUpperCase();
          if (tag !== 'P' && tag !== 'DIV') break;
          if (el.hasAttribute('data-r5-page-break') || el.querySelector('img,table,hr')) break;
          if ((el.textContent || '').replace(/\u00a0/g, '').trim() === '') {
            el.remove();
            removed++;
          } else {
            break;
          }
        }
        notifyEditor(editor);
        return { ok: true, message: `Removed ${removed} empty trailing paragraph(s).`, removed };
      }

      case 'sentenceCaseHeadings': {
        let changed = 0;
        editor.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
          const orig = h.textContent || '';
          const next = toSentenceCaseHeading(orig);
          if (next !== orig) {
            h.textContent = next;
            changed++;
          }
        });
        notifyEditor(editor);
        return { ok: true, message: `Normalized ${changed} ALL-CAPS heading(s) to sentence case.`, changed };
      }

      case 'insertIsoDate': {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        const node = document.createTextNode(stamp);
        const r = insertNodeAtCursor(node, false);
        return r.ok ? { ok: true, message: `Inserted timestamp: ${stamp}`, stamp } : r;
      }

      case 'exportHtml': {
        const bodyHtml = editor ? editor.innerHTML : '<p>(Empty manuscript)</p>';
        const layoutCss = (document.getElementById(LAYOUT_STYLE_ID) || {}).textContent || '';
        const typoCss = (document.getElementById(TYPO_STYLE_ID) || {}).textContent || '';
        const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>SDS Manuscript Export</title>
<style>
  body { margin: 1in auto; max-width: 8.5in; font-family: Georgia, serif; color: #111827; line-height: 1.6; }
  .r5WPub_page_break { page-break-after: always; break-after: page; height: 0; overflow: hidden; }
  .r5WPub_sig_block { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 22px 0; break-inside: avoid; }
  .r5WPub_sig_line { border-bottom: 1px solid #111827; height: 28px; margin-bottom: 4px; }
  .r5WPub_abstract_box { margin: 18px 0; padding: 14px 18px; border-left: 4px solid #1e3a8a; background: #f8fafc; break-inside: avoid; }
  .r5WPub_divider { border: 0; border-top: 2px solid #334155; width: 60%; margin: 22px auto; }
  .r5WPub_abstract_box > strong { display: block; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
  .r5WPub_footnotes { margin-top: 28px; padding-top: 10px; border-top: 1px solid #94a3b8; font-size: 12px; }
  sup.r5WPub_fn_marker { color: #1e3a8a; font-weight: 700; font-size: 0.72em; margin-left: 1px; }
  .r5WPub_def_box { margin: 14px 0; padding: 10px 14px; border: 1px solid #cbd5e1; border-left: 3px solid #0f766e; background: #f0fdfa; break-inside: avoid; }
  .r5WPub_hanging { padding-left: 2em; text-indent: -2em; }
  @media print { body { margin: 0.75in; max-width: none; } }
  ${layoutCss.replace(new RegExp('#' + EDITOR_ID, 'g'), 'body')}
  ${typoCss.replace(new RegExp('#' + EDITOR_ID, 'g'), 'body')}
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
        const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `manuscript_${new Date().toISOString().slice(0, 10)}.html`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 45000);
        return { ok: true, message: 'Exported print-ready HTML file (Blob URL revokes in 45s).' };
      }

      case 'copyPlainText': {
        const plain = htmlToPlainText(editor ? editor.innerHTML : '');
        if (!plain) return { ok: false, message: 'Manuscript is empty.' };
        const copyFallback = () => {
          const ta = document.createElement('textarea');
          ta.value = plain;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          ta.remove();
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(plain).catch(copyFallback);
        } else {
          copyFallback();
        }
        return { ok: true, message: `Copied ${countWords(plain)} words of clean plain text.`, words: countWords(plain) };
      }

      default:
        return { ok: false, message: 'Unknown quick tool: ' + toolId };
    }
  }

  // ---------------------------------------------------------------------------
  // Modal UI Builders
  // ---------------------------------------------------------------------------
  function buildModal() {
    if (modalEl) return modalEl;
    injectBaseStyles();

    const wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Legal and Academic Publishing Suite');
    wrap.innerHTML = `
      <div class="r5WPub_shell">
        <div class="r5WPub_header">
          <div>
            <div class="r5WPub_title">Legal &amp; Academic Publishing Suite</div>
            <div class="r5WPub_subtitle">Wave 5 · Cross-Refs, Clauses, Columns, Typography, Pacing &amp; 15 Quick Tools</div>
          </div>
          <button type="button" class="r5WPub_close_btn" data-r5-action="close" aria-label="Close">×</button>
        </div>
        <div class="r5WPub_tabs" role="tablist">
          <button type="button" class="r5WPub_tab" data-r5-tab="crossref">1. Cross-Refs</button>
          <button type="button" class="r5WPub_tab" data-r5-tab="clauses">2. Clauses &amp; Diff</button>
          <button type="button" class="r5WPub_tab" data-r5-tab="layout">3. Multi-Column</button>
          <button type="button" class="r5WPub_tab" data-r5-tab="typography">4. Typography</button>
          <button type="button" class="r5WPub_tab" data-r5-tab="tracker">5. Word Tracker</button>
          <button type="button" class="r5WPub_tab" data-r5-tab="quick">Quick Actions (15)</button>
        </div>
        <div class="r5WPub_body">
          <div class="r5WPub_panel" data-r5-panel="crossref"></div>
          <div class="r5WPub_panel" data-r5-panel="clauses"></div>
          <div class="r5WPub_panel" data-r5-panel="layout"></div>
          <div class="r5WPub_panel" data-r5-panel="typography"></div>
          <div class="r5WPub_panel" data-r5-panel="tracker"></div>
          <div class="r5WPub_panel" data-r5-panel="quick"></div>
        </div>
        <div class="r5WPub_toast" aria-live="polite"></div>
      </div>
    `;

    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close();
      const closeBtn = e.target.closest('[data-r5-action="close"]');
      if (closeBtn) close();
      const tabBtn = e.target.closest('[data-r5-tab]');
      if (tabBtn) switchTab(tabBtn.getAttribute('data-r5-tab'));
    });

    document.body.appendChild(wrap);
    modalEl = wrap;
    return wrap;
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    if (!modalEl) return;
    modalEl.querySelectorAll('.r5WPub_tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-r5-tab') === tabId);
    });
    modalEl.querySelectorAll('.r5WPub_panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.getAttribute('data-r5-panel') === tabId);
    });
    renderActiveTab();
  }

  function renderActiveTab() {
    if (!modalEl) return;
    if (state.activeTab === 'crossref') renderCrossRefTab();
    else if (state.activeTab === 'clauses') renderClausesTab();
    else if (state.activeTab === 'layout') renderLayoutTab();
    else if (state.activeTab === 'typography') renderTypographyTab();
    else if (state.activeTab === 'tracker') renderTrackerTab();
    else if (state.activeTab === 'quick') renderQuickTab();
  }

  function renderCrossRefTab() {
    const panel = modalEl.querySelector('[data-r5-panel="crossref"]');
    const targets = scanCrossRefTargets();
    const q = state.refSearch.trim().toLowerCase();
    const filtered = q
      ? targets.filter((t) => (t.label + ' ' + t.preview + ' ' + t.type).toLowerCase().includes(q))
      : targets;

    panel.innerHTML = `
      <div class="r5WPub_card">
        <h3>Auto-Cross-Reference Resolver</h3>
        <div class="r5WPub_row">
          <div style="flex: 1; min-width: 180px;">
            <input type="text" class="r5WPub_input" id="r5WPub_ref_search" placeholder="Search headings, figures, tables, clauses…" value="${escapeHtml(state.refSearch)}" />
          </div>
          <div style="min-width: 140px;">
            <select class="r5WPub_select" id="r5WPub_ref_prefix">
              <option value="See " ${state.refPrefix === 'See ' ? 'selected' : ''}>Prefix: "See "</option>
              <option value="cf. " ${state.refPrefix === 'cf. ' ? 'selected' : ''}>Prefix: "cf. "</option>
              <option value="per " ${state.refPrefix === 'per ' ? 'selected' : ''}>Prefix: "per "</option>
              <option value="" ${state.refPrefix === '' ? 'selected' : ''}>No prefix</option>
            </select>
          </div>
          <button type="button" class="r5WPub_btn is-primary" id="r5WPub_ref_sync_btn">Re-sync All Refs</button>
          <button type="button" class="r5WPub_btn" id="r5WPub_ref_refresh_btn">Rescan</button>
        </div>
        <div class="r5WPub_muted" style="margin-top:8px;">
          Found <strong>${targets.length}</strong> target(s) in <code>#${EDITOR_ID}</code>. Clicking a live reference in the editor jumps to its target.
        </div>
      </div>
      <div class="r5WPub_list" id="r5WPub_ref_list">
        ${filtered.length === 0
          ? `<div style="padding:18px;text-align:center;" class="r5WPub_muted">${getEditor() ? 'No matching headings, tables, figures, or numbered clauses found.' : 'Word editor (#s3WordEditor) is not currently mounted.'}</div>`
          : filtered.map((t, i) => `
            <div class="r5WPub_item">
              <div style="min-width:0;flex:1;">
                <span class="r5WPub_badge">${escapeHtml(t.type)}</span>
                <strong style="margin-left:6px;font-size:13px;">${escapeHtml(t.label)}</strong>
                <div class="r5WPub_muted" style="margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(t.preview)}</div>
              </div>
              <button type="button" class="r5WPub_btn is-primary" data-r5-insert-ref="${i}">Insert Ref</button>
            </div>
          `).join('')}
      </div>
    `;

    panel.querySelector('#r5WPub_ref_search').addEventListener('input', (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      state.refSearch = e.target.value;
      renderCrossRefTab();
      const nextInp = panel.querySelector('#r5WPub_ref_search');
      if (nextInp) {
        nextInp.focus();
        try { nextInp.setSelectionRange(start, end); } catch (_) {}
      }
    });
    panel.querySelector('#r5WPub_ref_prefix').addEventListener('change', (e) => {
      state.refPrefix = e.target.value;
    });
    panel.querySelector('#r5WPub_ref_sync_btn').addEventListener('click', () => {
      const res = syncCrossRefs();
      showToast(res.message, res.ok ? 'ok' : 'error');
      renderCrossRefTab();
    });
    panel.querySelector('#r5WPub_ref_refresh_btn').addEventListener('click', () => {
      renderCrossRefTab();
      showToast('Rescanned document targets.', 'ok');
    });
    panel.querySelectorAll('[data-r5-insert-ref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-r5-insert-ref'));
        const item = filtered[idx];
        if (item) insertCrossRef(item);
      });
    });
  }

  function renderClausesTab() {
    const panel = modalEl.querySelector('[data-r5-panel="clauses"]');
    const all = getClauseLibrary();
    const q = state.clauseSearch.trim().toLowerCase();
    const filtered = all.filter((c) => {
      const catOk = state.clauseCategory === 'All' || c.category === state.clauseCategory;
      const qOk = !q || (c.title + ' ' + c.body + ' ' + (c.tags || []).join(' ')).toLowerCase().includes(q);
      return catOk && qOk;
    });

    const selected = all.find((c) => c.id === state.selectedClauseId) || filtered[0] || all[0];
    if (selected) state.selectedClauseId = selected.id;

    const baseCompare = state.diffCompareText !== '' ? state.diffCompareText : state.selectedTextSnapshot;
    const diff = selected ? computeWordDiff(baseCompare, selected.body) : { ops: [], added: 0, removed: 0, same: 0 };

    panel.innerHTML = `
      <div class="r5WPub_card">
        <h3>Clause Library &amp; Inline Redline Diff</h3>
        <div class="r5WPub_row">
          <div style="flex:1;min-width:180px;">
            <input type="text" class="r5WPub_input" id="r5WPub_cl_search" placeholder="Search clauses (e.g. NDA, liability, ethics)…" value="${escapeHtml(state.clauseSearch)}" />
          </div>
          <div style="min-width:140px;">
            <select class="r5WPub_select" id="r5WPub_cl_cat">
              <option value="All" ${state.clauseCategory === 'All' ? 'selected' : ''}>All Categories</option>
              <option value="Legal" ${state.clauseCategory === 'Legal' ? 'selected' : ''}>Legal</option>
              <option value="Academic" ${state.clauseCategory === 'Academic' ? 'selected' : ''}>Academic</option>
              <option value="Custom" ${state.clauseCategory === 'Custom' ? 'selected' : ''}>Custom</option>
            </select>
          </div>
        </div>
      </div>

      <div class="r5WPub_grid2">
        <div>
          <div class="r5WPub_list" style="max-height:340px;">
            ${filtered.length === 0
              ? '<div style="padding:16px;" class="r5WPub_muted">No clauses match your filter.</div>'
              : filtered.map((c) => {
                  const badgeClass = c.category === 'Legal' ? 'is-legal' : c.category === 'Academic' ? 'is-academic' : 'is-custom';
                  return `
                    <div class="r5WPub_item ${selected && selected.id === c.id ? 'is-selected' : ''}" data-r5-cl-select="${escapeHtml(c.id)}" style="cursor:pointer;">
                      <div style="min-width:0;flex:1;">
                        <span class="r5WPub_badge ${badgeClass}">${escapeHtml(c.category)}</span>
                        <div style="font-weight:600;font-size:13px;margin-top:3px;">${escapeHtml(c.title)}</div>
                      </div>
                      ${c.category === 'Custom' ? `<button type="button" class="r5WPub_btn is-danger" data-r5-cl-del="${escapeHtml(c.id)}" style="min-width:40px;padding:0 10px;">×</button>` : ''}
                    </div>
                  `;
                }).join('')}
          </div>

          <div class="r5WPub_card" style="margin-top:12px;">
            <h3>Add Custom Clause (Saved Offline)</h3>
            <label class="r5WPub_label" for="r5WPub_new_cl_title">Title</label>
            <input type="text" class="r5WPub_input" id="r5WPub_new_cl_title" placeholder="e.g. Arbitration Clause" />
            <label class="r5WPub_label" for="r5WPub_new_cl_body" style="margin-top:8px;">Clause Text</label>
            <textarea class="r5WPub_textarea" id="r5WPub_new_cl_body" placeholder="Enter reusable legal or academic boilerplate…"></textarea>
            <button type="button" class="r5WPub_btn is-primary" id="r5WPub_save_cl_btn" style="margin-top:8px;">Save Custom Clause</button>
          </div>
        </div>

        <div>
          <div class="r5WPub_card">
            <h3>${selected ? escapeHtml(selected.title) : 'Select a Clause'}</h3>
            <textarea class="r5WPub_textarea" id="r5WPub_cl_compare" placeholder="Editor selection appears here automatically for redline diffing, or paste text to compare…">${escapeHtml(baseCompare)}</textarea>
            <div class="r5WPub_row" style="margin:8px 0;">
              <button type="button" class="r5WPub_btn is-primary" id="r5WPub_cl_insert">Insert at Cursor</button>
              <button type="button" class="r5WPub_btn" id="r5WPub_cl_replace">Replace Selection</button>
              <button type="button" class="r5WPub_btn" id="r5WPub_cl_diff_btn">Update Diff</button>
            </div>
            <div class="r5WPub_muted" style="margin-bottom:6px;">
              Redline Diff: <strong style="color:#166534;">+${diff.added} added</strong> · <strong style="color:#991b1b;">-${diff.removed} removed</strong> · ${diff.same} unchanged${diff.truncated ? ' (capped at 220 words)' : ''}
            </div>
            <div class="r5WPub_diff_box">${renderDiffHtml(diff)}</div>
          </div>
        </div>
      </div>
    `;

    panel.querySelector('#r5WPub_cl_search').addEventListener('input', (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      state.clauseSearch = e.target.value;
      renderClausesTab();
      const nextInp = panel.querySelector('#r5WPub_cl_search');
      if (nextInp) {
        nextInp.focus();
        try { nextInp.setSelectionRange(start, end); } catch (_) {}
      }
    });
    panel.querySelector('#r5WPub_cl_cat').addEventListener('change', (e) => {
      state.clauseCategory = e.target.value;
      renderClausesTab();
    });
    panel.querySelectorAll('[data-r5-cl-select]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-r5-cl-del]')) return;
        state.selectedClauseId = row.getAttribute('data-r5-cl-select');
        renderClausesTab();
      });
    });
    panel.querySelectorAll('[data-r5-cl-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-r5-cl-del');
        state.customClauses = state.customClauses.filter((c) => c.id !== id);
        await storePut(STORE_KEYS.clauses, state.customClauses);
        if (!state.isOpen || state.activeTab !== 'clauses') return;
        showToast('Deleted custom clause.', 'ok');
        renderClausesTab();
      });
    });
    panel.querySelector('#r5WPub_save_cl_btn').addEventListener('click', async () => {
      const title = (panel.querySelector('#r5WPub_new_cl_title').value || '').trim();
      const body = (panel.querySelector('#r5WPub_new_cl_body').value || '').trim();
      if (!title || !body) {
        showToast('Please enter both a title and clause text.', 'error');
        return;
      }
      const item = { id: 'cust-' + Date.now(), title, category: 'Custom', tags: ['custom'], body };
      state.customClauses.push(item);
      state.selectedClauseId = item.id;
      await storePut(STORE_KEYS.clauses, state.customClauses);
      if (!state.isOpen || state.activeTab !== 'clauses') return;
      showToast('Custom clause saved.', 'ok');
      renderClausesTab();
    });
    panel.querySelector('#r5WPub_cl_diff_btn').addEventListener('click', () => {
      state.diffCompareText = panel.querySelector('#r5WPub_cl_compare').value || '';
      renderClausesTab();
    });
    const insertSelectedClause = (replace) => {
      if (!selected) return;
      const p = document.createElement('p');
      p.setAttribute('data-r5-clause', selected.id);
      p.textContent = selected.body;
      const res = insertNodeAtCursor(p, replace);
      showToast(res.ok ? (replace ? 'Replaced selection with clause.' : 'Inserted clause at cursor.') : res.message, res.ok ? 'ok' : 'error');
    };
    panel.querySelector('#r5WPub_cl_insert').addEventListener('click', () => insertSelectedClause(false));
    panel.querySelector('#r5WPub_cl_replace').addEventListener('click', () => insertSelectedClause(true));
  }

  function renderLayoutTab() {
    const panel = modalEl.querySelector('[data-r5-panel="layout"]');
    const cfg = state.layout;
    panel.innerHTML = `
      <div class="r5WPub_card">
        <h3>Multi-Column Magazine &amp; Academic Layout Engine</h3>
        <div class="r5WPub_row" style="margin-bottom:12px;">
          <button type="button" class="r5WPub_btn" data-r5-lpreset="draft">Single Column Draft</button>
          <button type="button" class="r5WPub_btn" data-r5-lpreset="journal">Two-Column Journal</button>
          <button type="button" class="r5WPub_btn" data-r5-lpreset="magazine">Three-Column Magazine</button>
          <button type="button" class="r5WPub_btn" data-r5-lpreset="legal">Legal Brief</button>
        </div>
        <div class="r5WPub_grid3">
          <div>
            <label class="r5WPub_label" for="r5WPub_l_cols">Columns</label>
            <select class="r5WPub_select" id="r5WPub_l_cols">
              <option value="1" ${cfg.columns === 1 ? 'selected' : ''}>1 Column</option>
              <option value="2" ${cfg.columns === 2 ? 'selected' : ''}>2 Columns</option>
              <option value="3" ${cfg.columns === 3 ? 'selected' : ''}>3 Columns</option>
            </select>
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_l_gap">Column Gap (${cfg.gapEm}em)</label>
            <input type="range" min="0.5" max="4" step="0.25" value="${cfg.gapEm}" id="r5WPub_l_gap" style="width:100%;min-height:40px;" />
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_l_margin">Print @page Margin</label>
            <select class="r5WPub_select" id="r5WPub_l_margin">
              <option value="compact" ${cfg.printMargin === 'compact' ? 'selected' : ''}>Compact (0.5in)</option>
              <option value="standard" ${cfg.printMargin === 'standard' ? 'selected' : ''}>Standard (0.85in)</option>
              <option value="wide" ${cfg.printMargin === 'wide' ? 'selected' : ''}>Wide / Legal (1.15in)</option>
            </select>
          </div>
        </div>
        <div class="r5WPub_grid3" style="margin-top:10px;">
          <div>
            <label class="r5WPub_label" for="r5WPub_l_rstyle">Column Rule Style</label>
            <select class="r5WPub_select" id="r5WPub_l_rstyle">
              <option value="none" ${cfg.ruleStyle === 'none' ? 'selected' : ''}>None</option>
              <option value="solid" ${cfg.ruleStyle === 'solid' ? 'selected' : ''}>Solid</option>
              <option value="dashed" ${cfg.ruleStyle === 'dashed' ? 'selected' : ''}>Dashed</option>
              <option value="dotted" ${cfg.ruleStyle === 'dotted' ? 'selected' : ''}>Dotted</option>
            </select>
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_l_rwidth">Rule Width (${cfg.ruleWidth}px)</label>
            <input type="range" min="1" max="4" step="1" value="${cfg.ruleWidth}" id="r5WPub_l_rwidth" style="width:100%;min-height:40px;" />
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_l_rcolor">Rule Color</label>
            <input type="color" id="r5WPub_l_rcolor" value="${escapeHtml(cfg.ruleColor)}" class="r5WPub_input" style="padding:2px;" />
          </div>
        </div>
        <div class="r5WPub_row" style="margin-top:12px;">
          <label style="display:flex;align-items:center;gap:6px;min-height:40px;font-size:13px;">
            <input type="checkbox" id="r5WPub_l_avoid" ${cfg.breakAvoid ? 'checked' : ''} /> break-inside: avoid (headings/figures/tables)
          </label>
          <label style="display:flex;align-items:center;gap:6px;min-height:40px;font-size:13px;">
            <input type="checkbox" id="r5WPub_l_span" ${cfg.spanAllHeadings ? 'checked' : ''} /> Span H1 &amp; Abstract across all columns
          </label>
          <label style="display:flex;align-items:center;gap:6px;min-height:40px;font-size:13px;">
            <input type="checkbox" id="r5WPub_l_print" ${cfg.printOptimize ? 'checked' : ''} /> Print-ready @media print rules
          </label>
        </div>
        <div class="r5WPub_row" style="margin-top:12px;">
          <button type="button" class="r5WPub_btn is-primary" id="r5WPub_l_apply">Apply Layout to Editor</button>
          <button type="button" class="r5WPub_btn is-danger" id="r5WPub_l_reset">Reset Layout</button>
        </div>
      </div>
      <div class="r5WPub_card">
        <h3>Live Column Preview</h3>
        <div class="r5WPub_preview_box" style="column-count:${Math.max(1, Math.min(3, Number(cfg.columns) || 1))};column-gap:${Math.max(0.5, Math.min(4, Number(cfg.gapEm) || 2))}em;column-rule:${['solid','dashed','dotted'].includes(cfg.ruleStyle) ? `${Math.max(1, Math.min(4, Number(cfg.ruleWidth) || 1))}px ${cfg.ruleStyle} ${/^#[0-9a-fA-F]{3,8}$/.test(String(cfg.ruleColor || '')) ? cfg.ruleColor : '#cbd5e1'}` : 'none'};font-size:12px;line-height:1.55;">
          <p style="margin-top:0;"><strong>Section 1. Introduction.</strong> Multi-column academic and magazine typesetting increases scannability by keeping line lengths within the optimal 50–75 character reading window.</p>
          <p><strong>Section 2. Methodology.</strong> Dedicated <code>@media print</code> rules preserve column rhythm, prevent awkward heading orphans, and keep figures, tables, and signature blocks intact across page breaks.</p>
          <p style="margin-bottom:0;"><strong>Section 3. Conclusion.</strong> Adjust column count, gap width, and divider rules above to tailor your manuscript for journal, newsletter, or legal publication.</p>
        </div>
      </div>
    `;

    const readAndApply = () => {
      applyLayout({
        columns: Number(panel.querySelector('#r5WPub_l_cols').value),
        gapEm: Number(panel.querySelector('#r5WPub_l_gap').value),
        printMargin: panel.querySelector('#r5WPub_l_margin').value,
        ruleStyle: panel.querySelector('#r5WPub_l_rstyle').value,
        ruleWidth: Number(panel.querySelector('#r5WPub_l_rwidth').value),
        ruleColor: panel.querySelector('#r5WPub_l_rcolor').value,
        breakAvoid: panel.querySelector('#r5WPub_l_avoid').checked,
        spanAllHeadings: panel.querySelector('#r5WPub_l_span').checked,
        printOptimize: panel.querySelector('#r5WPub_l_print').checked
      });
      renderLayoutTab();
    };

    const gapInp = panel.querySelector('#r5WPub_l_gap');
    const gapLbl = panel.querySelector('label[for="r5WPub_l_gap"]');
    if (gapInp && gapLbl) gapInp.addEventListener('input', () => { gapLbl.textContent = `Column Gap (${gapInp.value}em)`; });
    const rwInp = panel.querySelector('#r5WPub_l_rwidth');
    const rwLbl = panel.querySelector('label[for="r5WPub_l_rwidth"]');
    if (rwInp && rwLbl) rwInp.addEventListener('input', () => { rwLbl.textContent = `Rule Width (${rwInp.value}px)`; });
    panel.querySelector('#r5WPub_l_apply').addEventListener('click', () => {
      readAndApply();
      showToast('Applied layout rules to #' + EDITOR_ID + '.', 'ok');
    });
    panel.querySelector('#r5WPub_l_reset').addEventListener('click', () => {
      resetLayout();
      renderLayoutTab();
      showToast('Layout reset to default.', 'ok');
    });
    panel.querySelectorAll('[data-r5-lpreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-r5-lpreset');
        if (p === 'draft') applyLayout({ columns: 1, gapEm: 2, ruleStyle: 'none', printMargin: 'standard' });
        else if (p === 'journal') applyLayout({ columns: 2, gapEm: 2, ruleStyle: 'solid', ruleWidth: 1, ruleColor: '#cbd5e1', spanAllHeadings: true });
        else if (p === 'magazine') applyLayout({ columns: 3, gapEm: 1.5, ruleStyle: 'dotted', ruleWidth: 1, ruleColor: '#94a3b8', spanAllHeadings: true });
        else if (p === 'legal') applyLayout({ columns: 1, gapEm: 2, ruleStyle: 'none', printMargin: 'wide', breakAvoid: true });
        renderLayoutTab();
        showToast('Applied "' + p + '" layout preset.', 'ok');
      });
    });
  }

  function renderTypographyTab() {
    const panel = modalEl.querySelector('[data-r5-panel="typography"]');
    const cfg = state.typo;
    panel.innerHTML = `
      <div class="r5WPub_card">
        <h3>Drop-Cap &amp; Typography Styler</h3>
        <div class="r5WPub_row" style="margin-bottom:12px;">
          ${Object.keys(TYPO_PRESETS).map((k) => `<button type="button" class="r5WPub_btn ${cfg.preset === k ? 'is-primary' : ''}" data-r5-tpreset="${k}">${escapeHtml(TYPO_PRESETS[k].label)}</button>`).join('')}
        </div>
        <div class="r5WPub_grid3">
          <div>
            <label class="r5WPub_label" for="r5WPub_t_size">Font Size (${cfg.fontSizePx}px)</label>
            <input type="range" min="12" max="22" step="1" value="${cfg.fontSizePx}" id="r5WPub_t_size" style="width:100%;min-height:40px;" />
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_t_lh">Line Height (${cfg.lineHeight})</label>
            <input type="range" min="1.15" max="2.2" step="0.05" value="${cfg.lineHeight}" id="r5WPub_t_lh" style="width:100%;min-height:40px;" />
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_t_pspace">Paragraph Gap (${cfg.paragraphSpacingPx}px)</label>
            <input type="range" min="0" max="24" step="2" value="${cfg.paragraphSpacingPx}" id="r5WPub_t_pspace" style="width:100%;min-height:40px;" />
          </div>
        </div>
        <div class="r5WPub_grid3" style="margin-top:10px;">
          <div>
            <label class="r5WPub_label" for="r5WPub_t_dc">Drop-Cap Style</label>
            <select class="r5WPub_select" id="r5WPub_t_dc">
              <option value="off" ${cfg.dropCapMode === 'off' ? 'selected' : ''}>Off</option>
              <option value="first" ${cfg.dropCapMode === 'first' ? 'selected' : ''}>First Paragraph</option>
              <option value="headings" ${cfg.dropCapMode === 'headings' ? 'selected' : ''}>After H1 / H2 Headings</option>
            </select>
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_t_dclines">Drop-Cap Height (${cfg.dropCapLines} lines)</label>
            <select class="r5WPub_select" id="r5WPub_t_dclines">
              <option value="2" ${cfg.dropCapLines === 2 ? 'selected' : ''}>2 Lines</option>
              <option value="3" ${cfg.dropCapLines === 3 ? 'selected' : ''}>3 Lines</option>
              <option value="4" ${cfg.dropCapLines === 4 ? 'selected' : ''}>4 Lines</option>
            </select>
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_t_dccolor">Drop-Cap Color</label>
            <input type="color" id="r5WPub_t_dccolor" value="${escapeHtml(cfg.dropCapColor)}" class="r5WPub_input" style="padding:2px;" />
          </div>
        </div>
        <div class="r5WPub_grid3" style="margin-top:10px;">
          <div>
            <label class="r5WPub_label" for="r5WPub_t_align">Text Alignment</label>
            <select class="r5WPub_select" id="r5WPub_t_align">
              <option value="left" ${cfg.textAlign === 'left' ? 'selected' : ''}>Left (Ragged Right)</option>
              <option value="justify" ${cfg.textAlign === 'justify' ? 'selected' : ''}>Justified</option>
            </select>
          </div>
          <label style="display:flex;align-items:center;gap:6px;min-height:40px;font-size:13px;margin-top:18px;">
            <input type="checkbox" id="r5WPub_t_hang" ${cfg.hangingIndent ? 'checked' : ''} /> Global Hanging Indent
          </label>
          <label style="display:flex;align-items:center;gap:6px;min-height:40px;font-size:13px;margin-top:18px;">
            <input type="checkbox" id="r5WPub_t_scaps" ${cfg.smallCapsLeadIn ? 'checked' : ''} /> Small-Caps Lead-In
          </label>
        </div>
        <div class="r5WPub_row" style="margin-top:10px;">
          <label style="display:flex;align-items:center;gap:6px;min-height:40px;font-size:13px;">
            <input type="checkbox" id="r5WPub_t_hyph" ${cfg.hyphens ? 'checked' : ''} /> Auto Hyphenation
          </label>
        </div>
        <div class="r5WPub_row" style="margin-top:10px;">
          <button type="button" class="r5WPub_btn is-primary" id="r5WPub_t_apply">Apply Typography</button>
          <button type="button" class="r5WPub_btn is-danger" id="r5WPub_t_reset">One-Click Reset</button>
        </div>
      </div>
    `;

    panel.querySelectorAll('[data-r5-tpreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-r5-tpreset');
        const p = TYPO_PRESETS[key];
        if (!p) return;
        applyTypography({
          preset: key,
          bodyFont: p.bodyFont,
          headingFont: p.headingFont,
          monoFont: p.monoFont,
          fontSizePx: p.fontSizePx,
          lineHeight: p.lineHeight,
          paragraphSpacingPx: p.paragraphSpacingPx,
          dropCapMode: p.dropCapMode,
          textAlign: p.textAlign,
          hyphens: p.hyphens
        });
        renderTypographyTab();
        showToast('Applied "' + p.label + '" typography.', 'ok');
      });
    });

    const szInp = panel.querySelector('#r5WPub_t_size');
    const szLbl = panel.querySelector('label[for="r5WPub_t_size"]');
    if (szInp && szLbl) szInp.addEventListener('input', () => { szLbl.textContent = `Font Size (${szInp.value}px)`; });
    const lhInp = panel.querySelector('#r5WPub_t_lh');
    const lhLbl = panel.querySelector('label[for="r5WPub_t_lh"]');
    if (lhInp && lhLbl) lhInp.addEventListener('input', () => { lhLbl.textContent = `Line Height (${lhInp.value})`; });
    const psInp = panel.querySelector('#r5WPub_t_pspace');
    const psLbl = panel.querySelector('label[for="r5WPub_t_pspace"]');
    if (psInp && psLbl) psInp.addEventListener('input', () => { psLbl.textContent = `Paragraph Gap (${psInp.value}px)`; });
    panel.querySelector('#r5WPub_t_apply').addEventListener('click', () => {
      applyTypography({
        fontSizePx: Number(panel.querySelector('#r5WPub_t_size').value),
        lineHeight: Number(panel.querySelector('#r5WPub_t_lh').value),
        paragraphSpacingPx: Number(panel.querySelector('#r5WPub_t_pspace').value),
        dropCapMode: panel.querySelector('#r5WPub_t_dc').value,
        dropCapLines: Number(panel.querySelector('#r5WPub_t_dclines').value),
        dropCapColor: panel.querySelector('#r5WPub_t_dccolor').value,
        textAlign: panel.querySelector('#r5WPub_t_align').value,
        hangingIndent: panel.querySelector('#r5WPub_t_hang').checked,
        smallCapsLeadIn: panel.querySelector('#r5WPub_t_scaps').checked,
        hyphens: panel.querySelector('#r5WPub_t_hyph').checked
      });
      renderTypographyTab();
      showToast('Applied typography styling to #' + EDITOR_ID + '.', 'ok');
    });

    panel.querySelector('#r5WPub_t_reset').addEventListener('click', () => {
      resetTypography();
      renderTypographyTab();
      showToast('Typography reset to editor default.', 'ok');
    });
  }

  function renderTrackerTab() {
    const panel = modalEl.querySelector('[data-r5-panel="tracker"]');
    const stats = computeManuscriptStats();
    const deltaSign = stats.sessionDelta > 0 ? '+' : '';
    const deltaColor = stats.sessionDelta > 0 ? '#166534' : stats.sessionDelta < 0 ? '#991b1b' : '#334155';

    panel.innerHTML = `
      <div class="r5WPub_card">
        <h3>Manuscript Word / Page Target &amp; Pacing Tracker</h3>
        <div class="r5WPub_grid3">
          <div>
            <label class="r5WPub_label" for="r5WPub_tr_target">Target Words</label>
            <input type="number" min="50" step="100" class="r5WPub_input" id="r5WPub_tr_target" value="${stats.targetWords}" />
          </div>
          <div>
            <label class="r5WPub_label" for="r5WPub_tr_wpp">Words / Page</label>
            <input type="number" min="100" step="25" class="r5WPub_input" id="r5WPub_tr_wpp" value="${stats.wordsPerPage}" />
          </div>
          <div style="display:flex;align-items:flex-end;gap:8px;">
            <button type="button" class="r5WPub_btn is-primary" id="r5WPub_tr_save">Save Targets</button>
            <button type="button" class="r5WPub_btn" id="r5WPub_tr_reset_sess">Reset Session</button>
          </div>
        </div>
        <div class="r5WPub_progress_wrap">
          <div class="r5WPub_progress_bar" style="width:${stats.progressPct}%;"></div>
        </div>
        <div class="r5WPub_muted">
          <strong>${stats.progressPct}%</strong> of ${stats.targetWords.toLocaleString()} words ·
          ${stats.overage > 0 ? `${stats.overage.toLocaleString()} words over target` : `${stats.remaining.toLocaleString()} words remaining`}
        </div>
      </div>

      <div class="r5WPub_stat_grid" style="margin-bottom:14px;">
        <div class="r5WPub_stat"><div class="r5WPub_stat_val">${stats.words.toLocaleString()}</div><div class="r5WPub_stat_lbl">Total Words</div></div>
        <div class="r5WPub_stat"><div class="r5WPub_stat_val">${stats.estPages}</div><div class="r5WPub_stat_lbl">Est. Pages (${stats.wordsPerPage} wpp)</div></div>
        <div class="r5WPub_stat"><div class="r5WPub_stat_val" style="color:${deltaColor};">${deltaSign}${stats.sessionDelta.toLocaleString()}</div><div class="r5WPub_stat_lbl">Session Delta</div></div>
        <div class="r5WPub_stat"><div class="r5WPub_stat_val">${stats.readMinutes} min</div><div class="r5WPub_stat_lbl">Read Time</div></div>
        <div class="r5WPub_stat"><div class="r5WPub_stat_val">${stats.paragraphs}</div><div class="r5WPub_stat_lbl">Paragraphs</div></div>
        <div class="r5WPub_stat"><div class="r5WPub_stat_val">${stats.charsWithSpaces.toLocaleString()}</div><div class="r5WPub_stat_lbl">Characters</div></div>
      </div>

      <div class="r5WPub_card">
        <h3>Section-by-Section Word Breakdown (h1–h3)</h3>
        ${stats.sections.length === 0
          ? '<div class="r5WPub_muted">No headings or body text detected in #s3WordEditor yet.</div>'
          : `
            <table class="r5WPub_table">
              <thead><tr><th>Section</th><th>Words</th><th>Share</th><th>Pages</th></tr></thead>
              <tbody>
                ${stats.sections.map((s) => {
                  const share = stats.words > 0 ? Math.round((s.words / stats.words) * 100) : 0;
                  const indent = s.level > 1 ? (s.level - 1) * 14 : 0;
                  return `<tr>
                    <td style="padding-left:${8 + indent}px;">${s.level ? `<strong>H${s.level}</strong> ` : ''}${escapeHtml(s.title)}</td>
                    <td>${s.words.toLocaleString()}</td>
                    <td>${share}%</td>
                    <td>${(s.words / stats.wordsPerPage).toFixed(1)}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          `}
      </div>
    `;

    panel.querySelector('#r5WPub_tr_save').addEventListener('click', async () => {
      state.tracker.targetWords = Math.max(50, Number(panel.querySelector('#r5WPub_tr_target').value) || 5000);
      state.tracker.wordsPerPage = Math.max(100, Number(panel.querySelector('#r5WPub_tr_wpp').value) || 250);
      await storePut(STORE_KEYS.tracker, state.tracker);
      if (!state.isOpen || state.activeTab !== 'tracker') return;
      renderTrackerTab();
      showToast('Saved manuscript targets.', 'ok');
    });
    panel.querySelector('#r5WPub_tr_reset_sess').addEventListener('click', async () => {
      state.tracker.sessionBaseline = stats.words;
      state.tracker.sessionStartIso = new Date().toISOString();
      await storePut(STORE_KEYS.tracker, state.tracker);
      if (!state.isOpen || state.activeTab !== 'tracker') return;
      renderTrackerTab();
      showToast('Session baseline reset to ' + stats.words + ' words.', 'ok');
    });
  }

  function renderQuickTab() {
    const panel = modalEl.querySelector('[data-r5-panel="quick"]');
    panel.innerHTML = `
      <div class="r5WPub_card">
        <h3>15 Quick Actions, Normalizers &amp; Presets</h3>
        <div class="r5WPub_muted" style="margin-bottom:12px;">
          Every action operates safely on <code>#${EDITOR_ID}</code> (text nodes only where applicable; inert <code>DOMParser</code> for plain-text copy).
        </div>
        <div class="r5WPub_quick_grid">
          ${QUICK_TOOLS.map((t) => `
            <button type="button" class="r5WPub_quick_btn" data-r5-quick="${escapeHtml(t.id)}">
              <strong>${escapeHtml(t.label)}</strong>
              <span>${escapeHtml(t.desc)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    panel.querySelectorAll('[data-r5-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-r5-quick');
        const res = runQuickTool(id);
        showToast(res.message || (res.ok ? 'Done.' : 'Failed.'), res.ok ? 'ok' : 'error');
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Lifecycle: hydrate, open, close, Escape guard
  // ---------------------------------------------------------------------------
  function onEscapeKey(e) {
    if (e.key === 'Escape' && state.isOpen) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }

  async function hydrateFromStore() {
    const savedClauses = await storeGet(STORE_KEYS.clauses, []);
    if (Array.isArray(savedClauses)) state.customClauses = savedClauses;

    const savedLayout = await storeGet(STORE_KEYS.layout, null);
    if (savedLayout && typeof savedLayout === 'object') {
      state.layout = Object.assign({}, DEFAULT_LAYOUT, savedLayout);
      if (state.layout.columns > 1 || state.layout.ruleStyle !== 'none' || state.layout.printMargin !== 'standard') {
        applyLayout(state.layout);
      }
    }

    const savedTypo = await storeGet(STORE_KEYS.typo, null);
    if (savedTypo && typeof savedTypo === 'object') {
      state.typo = Object.assign({}, DEFAULT_TYPO, savedTypo);
      if (state.typo.preset !== 'none' || state.typo.dropCapMode !== 'off' || state.typo.hangingIndent || state.typo.smallCapsLeadIn) {
        applyTypography(state.typo);
      }
    }

    const savedTracker = await storeGet(STORE_KEYS.tracker, null);
    if (savedTracker && typeof savedTracker === 'object') {
      state.tracker = Object.assign({}, DEFAULT_TRACKER, savedTracker);
    }
    if (state.isOpen && modalEl) {
      renderActiveTab();
    }
  }

  function open(initialTab) {
    captureEditorSelection();
    bindCrossRefClickHandler();
    const m = buildModal();
    if (initialTab) state.activeTab = initialTab;
    m.classList.add('is-open');
    state.isOpen = true;
    switchTab(state.activeTab);
    if (!escapeBound) {
      escapeBound = true;
      document.addEventListener('keydown', onEscapeKey, true);
    }
  }

  function close() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    state.isOpen = false;
    if (escapeBound) {
      escapeBound = false;
      document.removeEventListener('keydown', onEscapeKey, true);
    }
  }

  // Register command with SDSCmd
  if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
    try {
      window.SDSCmd.register({
        id: CMD_ID,
        label: 'Word: Legal & Academic Publishing Suite',
        category: 'Wave 5',
        module: 'word',
        keywords: 'legal academic clause cross reference columns dropcap manuscript typography',
        run: () => open()
      });
    } catch (_) {
      // ignore duplicate registration errors
    }
  }

  // Hydrate persisted state asynchronously (non-blocking)
  hydrateFromStore().catch(() => {});

  // Public API
  window.__sdsR5WordPublish = {
    __loaded: true,
    open,
    close,
    syncCrossRefs,
    getClauseLibrary,
    applyLayout,
    computeManuscriptStats,
    runQuickTool
  };
})();
