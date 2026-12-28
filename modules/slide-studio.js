/* === Slide Studio Lazy Module (SDS PDF Studio v9.0-r1) === */

/* --- [block 16] id="s7SlidesScript" --- */
;
/* ===== v6 Sprint S7 Core Engine (Pure Logic) ===== */
(function (root) {
  'use strict';

  const STAGE_W = 1280;
  const STAGE_H = 720;
  const EMU_PER_PX = 9525; // 1280 * 9525 = 12,192,000; 720 * 9525 = 6,858,000

  let _uidSeq = 1;
  function makeId(prefix) {
    return (prefix || 's7') + '_' + Date.now().toString(36) + '_' + (_uidSeq++).toString(36);
  }

  const THEMES = {
    clean_light: { name: 'Clean Light', bg: '#ffffff', titleColor: '#0f172a', textColor: '#334155', accent: '#4f46e5' },
    slate_dark: { name: 'Slate Dark', bg: '#0f172a', titleColor: '#f8fafc', textColor: '#cbd5e1', accent: '#818cf8' },
    warm_ivory: { name: 'Warm Ivory', bg: '#fdfbf7', titleColor: '#292524', textColor: '#44403c', accent: '#b45309' },
    academic_blue: { name: 'Academic Blue', bg: '#f0f7ff', titleColor: '#0c4a6e', textColor: '#1e3a5f', accent: '#0284c7' },
  };

  function pxToEmu(px) {
    return Math.round((Number(px) || 0) * EMU_PER_PX);
  }

  function emuToPx(emu) {
    return Math.round((Number(emu) || 0) / EMU_PER_PX);
  }

  function createElement(type, props) {
    const base = {
      id: makeId('el'),
      type: type || 'text', // 'text' | 'shape' | 'table' | 'image'
      role: '',             // 'title' | 'subtitle' | 'body' | 'col1' | 'col2' | ''
      x: 100, y: 100, w: 480, h: 120,
      rot: 0,
      text: '',
      fontFamily: 'Inter, sans-serif',
      fontSize: 24,
      bold: false, italic: false, underline: false,
      align: 'left',
      lineHeight: 1.35,
      color: '#0f172a',
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 2,
      opacity: 1,
      shapeKind: 'rect',
      rows: null,
      src: '',
      aspectRatio: 0,
    };
    return Object.assign(base, props || {});
  }

  function getLayoutBlueprints(layoutId, theme) {
    const t = theme || THEMES.clean_light;
    if (layoutId === 'title') {
      return [
        createElement('text', { role: 'title', x: 100, y: 210, w: 1080, h: 120, fontSize: 52, bold: true, align: 'center', color: t.titleColor, text: 'Presentation Title' }),
        createElement('text', { role: 'subtitle', x: 180, y: 350, w: 920, h: 90, fontSize: 24, align: 'center', color: t.textColor, text: 'Subtitle or presenter name' }),
      ];
    }
    if (layoutId === 'two_column') {
      return [
        createElement('text', { role: 'title', x: 70, y: 44, w: 1140, h: 76, fontSize: 36, bold: true, color: t.titleColor, text: 'Two-Column Comparison' }),
        createElement('text', { role: 'col1', x: 70, y: 140, w: 545, h: 520, fontSize: 22, color: t.textColor, text: '- Left column key point 1\n- Left column key point 2' }),
        createElement('text', { role: 'col2', x: 665, y: 140, w: 545, h: 520, fontSize: 22, color: t.textColor, text: '- Right column key point 1\n- Right column key point 2' }),
      ];
    }
    if (layoutId === 'section_header') {
      return [
        createElement('shape', { role: 'accent', shapeKind: 'rect', x: 96, y: 255, w: 110, h: 10, fill: t.accent, stroke: 'transparent', text: '' }),
        createElement('text', { role: 'title', x: 96, y: 285, w: 1088, h: 110, fontSize: 48, bold: true, color: t.titleColor, text: 'Section Heading' }),
        createElement('text', { role: 'subtitle', x: 96, y: 405, w: 960, h: 80, fontSize: 22, color: t.textColor, text: 'Key theme or transition summary' }),
      ];
    }
    if (layoutId === 'blank') {
      return [];
    }
    // default: 'title_content'
    return [
      createElement('text', { role: 'title', x: 70, y: 44, w: 1140, h: 76, fontSize: 36, bold: true, color: t.titleColor, text: 'Slide Title' }),
      createElement('text', { role: 'body', x: 70, y: 140, w: 1140, h: 520, fontSize: 24, color: t.textColor, text: '- First key point\n- Second key point\n- Third key point' }),
    ];
  }

  function createSlide(layoutId, themeKey, customProps) {
    const tKey = THEMES[themeKey] ? themeKey : 'clean_light';
    const theme = THEMES[tKey];
    const layout = layoutId || 'title_content';
    return Object.assign({
      id: makeId('sl'),
      layout,
      bg: theme.bg,
      progressiveReveal: false,
      notes: '',
      elements: getLayoutBlueprints(layout, theme),
    }, customProps || {});
  }

  function switchSlideLayout(slide, nextLayout, themeKey) {
    if (!slide) return slide;
    const theme = THEMES[themeKey] || THEMES.clean_light;
    const oldEls = Array.isArray(slide.elements) ? slide.elements : [];
    const textEls = oldEls.filter((e) => e.type === 'text');
    const nonTextEls = oldEls.filter((e) => e.type !== 'text' && e.role !== 'accent');

    if (nextLayout === 'blank') {
      slide.layout = 'blank';
      return slide;
    }

    const blueprints = getLayoutBlueprints(nextLayout, theme);
    const bpText = blueprints.filter((e) => e.type === 'text');
    const bpAccent = blueprints.filter((e) => e.type !== 'text');

    // Collect existing text content by priority: explicit title role first, else keep body/col roles intact
    const explicitTitle = textEls.find((e) => e.role === 'title') || null;
    const hasTitleSlot = bpText.some((s) => s.role === 'title');
    const titleOld = explicitTitle || (hasTitleSlot && textEls.length === 1 && nextLayout === 'title' ? textEls[0] : null);
    const otherOld = textEls.filter((e) => e !== titleOld);

    const remapped = [];
    bpAccent.forEach((a) => remapped.push(a));

    let otherCursor = 0;
    bpText.forEach((slot) => {
      let donor = null;
      if (slot.role === 'title') {
        if (titleOld) donor = titleOld;
      } else if (otherCursor < otherOld.length) {
        donor = otherOld[otherCursor++];
      }
      if (donor) {
        remapped.push(Object.assign({}, donor, {
          role: slot.role, x: slot.x, y: slot.y, w: slot.w, h: slot.h,
          fontSize: slot.fontSize, align: slot.align,
        }));
      } else {
        remapped.push(slot);
      }
    });

    // Preserve any extra text boxes beyond slot count so nothing is ever lost
    const usedDonors = new Set(remapped.map((e) => e.id));
    textEls.forEach((e) => {
      if (!usedDonors.has(e.id)) remapped.push(e);
    });
    nonTextEls.forEach((e) => remapped.push(e));

    slide.layout = nextLayout;
    slide.elements = remapped;
    return slide;
  }

  function createDeckFromTemplate(tplKey, title) {
    const themeKey = tplKey === 'pitch' ? 'slate_dark' : (tplKey === 'study' ? 'academic_blue' : 'clean_light');
    const deck = {
      id: makeId('dk'),
      title: (title || 'Untitled Deck').trim() || 'Untitled Deck',
      themeKey,
      updatedAt: Date.now(),
      slides: [],
    };
    if (tplKey === 'pitch') {
      const s1 = createSlide('title', themeKey);
      s1.elements[0].text = deck.title;
      s1.elements[1].text = 'Investor Pitch & Product Overview';
      const s2 = createSlide('title_content', themeKey);
      s2.elements[0].text = 'The Problem & Opportunity';
      s2.elements[1].text = '- Legacy workflows split PDF, Docs, Sheets, and Slides\n- Offline reliability is critical on mobile and tablets\n- Unified zero-clutter studio eliminates context switching';
      const s3 = createSlide('two_column', themeKey);
      s3.elements[0].text = 'Solution vs. Status Quo';
      s3.elements[1].text = '- Native offline .pdf, .docx, .xlsx, .pptx\n- Instant local IndexedDB auto-save\n- Cross-suite Binder PDF export';
      s3.elements[2].text = '- Zero cloud lock-in or latency\n- Touch-first responsive controls\n- One-click GitHub Pages PWA updates';
      const s4 = createSlide('section_header', themeKey);
      s4.elements[1].text = 'Thank You & Q&A';
      s4.elements[2].text = 'Let us walk through the live demo';
      deck.slides = [s1, s2, s3, s4];
    } else if (tplKey === 'study') {
      const s1 = createSlide('title', themeKey);
      s1.elements[0].text = deck.title;
      s1.elements[1].text = 'Structured Study Notes & Key Derivations';
      const s2 = createSlide('title_content', themeKey);
      s2.elements[0].text = 'Core Concepts';
      s2.elements[1].text = '1. Fundamental governing law and boundary conditions\n2. Limiting cases and dimensional checks\n3. Common exam traps and invariant shortcuts';
      s2.progressiveReveal = true;
      const s3 = createSlide('two_column', themeKey);
      s3.elements[0].text = 'Formula Sheet & Worked Example';
      s3.elements[1].text = '- Key relation A\n- Key relation B\n- Sign conventions';
      s3.elements[2].text = '1. Identify conserved quantity\n2. Apply boundary constraint\n3. Verify units and edge case';
      deck.slides = [s1, s2, s3];
    } else if (tplKey === 'review') {
      const s1 = createSlide('title', themeKey);
      s1.elements[0].text = deck.title;
      s1.elements[1].text = 'Quarterly Metrics & Roadmap Review';
      const s2 = createSlide('title_content', themeKey);
      s2.elements[0].text = 'Quarterly KPI Snapshot';
      s2.elements = [
        s2.elements[0],
        createElement('table', {
          x: 90, y: 155, w: 1100, h: 360,
          rows: [
            ['Metric', 'Q1', 'Q2', 'Status'],
            ['Active Users', '1,240', '1,890', 'On Track'],
            ['Offline Speed', '98 ms', '64 ms', 'Improved'],
            ['Export Accuracy', '99.2%', '99.8%', 'Verified'],
          ],
        }),
      ];
      deck.slides = [s1, s2];
    } else {
      deck.slides = [createSlide('title', themeKey)];
    }
    return deck;
  }

  function computeSnapPosition(el, others, stageW, stageH, threshold) {
    const sw = stageW || STAGE_W;
    const sh = stageH || STAGE_H;
    const tol = typeof threshold === 'number' ? threshold : 8;
    let x = el.x;
    let y = el.y;
    const w = el.w;
    const h = el.h;
    const guides = [];

    const cx = x + w / 2;
    const cy = y + h / 2;
    let snappedX = false;
    let snappedY = false;

    // Stage center & margins
    const xTargets = [sw / 2, 48, sw - 48];
    const yTargets = [sh / 2, 40, sh - 40];

    for (const tx of xTargets) {
      if (!snappedX && Math.abs(cx - tx) <= tol) { x = tx - w / 2; guides.push({ axis: 'v', pos: tx }); snappedX = true; }
      else if (!snappedX && Math.abs(x - tx) <= tol) { x = tx; guides.push({ axis: 'v', pos: tx }); snappedX = true; }
      else if (!snappedX && Math.abs(x + w - tx) <= tol) { x = tx - w; guides.push({ axis: 'v', pos: tx }); snappedX = true; }
    }
    for (const ty of yTargets) {
      if (!snappedY && Math.abs(cy - ty) <= tol) { y = ty - h / 2; guides.push({ axis: 'h', pos: ty }); snappedY = true; }
      else if (!snappedY && Math.abs(y - ty) <= tol) { y = ty; guides.push({ axis: 'h', pos: ty }); snappedY = true; }
      else if (!snappedY && Math.abs(y + h - ty) <= tol) { y = ty - h; guides.push({ axis: 'h', pos: ty }); snappedY = true; }
    }

    // Sibling edges & centers
    for (const o of (others || [])) {
      if (!o || o.id === el.id) continue;
      const oxVals = [o.x, o.x + o.w / 2, o.x + o.w];
      const oyVals = [o.y, o.y + o.h / 2, o.y + o.h];
      if (!snappedX) {
        for (const ox of oxVals) {
          if (Math.abs(x - ox) <= tol) { x = ox; guides.push({ axis: 'v', pos: ox }); snappedX = true; break; }
          if (Math.abs(x + w / 2 - ox) <= tol) { x = ox - w / 2; guides.push({ axis: 'v', pos: ox }); snappedX = true; break; }
          if (Math.abs(x + w - ox) <= tol) { x = ox - w; guides.push({ axis: 'v', pos: ox }); snappedX = true; break; }
        }
      }
      if (!snappedY) {
        for (const oy of oyVals) {
          if (Math.abs(y - oy) <= tol) { y = oy; guides.push({ axis: 'h', pos: oy }); snappedY = true; break; }
          if (Math.abs(y + h / 2 - oy) <= tol) { y = oy - h / 2; guides.push({ axis: 'h', pos: oy }); snappedY = true; break; }
          if (Math.abs(y + h - oy) <= tol) { y = oy - h; guides.push({ axis: 'h', pos: oy }); snappedY = true; break; }
        }
      }
      if (snappedX && snappedY) break;
    }

    return { x: Math.round(x), y: Math.round(y), guides };
  }

  function parseBulletLines(text) {
    const lines = String(text || '').split('\n');
    return lines.map((raw) => {
      const bm = raw.match(/^\s*([-*•])\s+(.*)$/);
      if (bm) return { kind: 'bullet', marker: '•', text: bm[2], raw };
      const nm = raw.match(/^\s*(\d+[.)])\s+(.*)$/);
      if (nm) return { kind: 'number', marker: nm[1], text: nm[2], raw };
      return { kind: 'plain', marker: '', text: raw, raw };
    });
  }

  function toggleListPrefix(text, kind) {
    const lines = String(text || '').split('\n');
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    if (!nonEmpty.length) return kind === 'number' ? '1. ' : '- ';
    if (kind === 'bullet') {
      const allBulleted = nonEmpty.every((l) => /^\s*([-*•])\s+/.test(l));
      return lines.map((l) => {
        if (!l.trim()) return l;
        const stripped = l.replace(/^\s*([-*•]|\d+[.)])\s+/, '');
        return allBulleted ? stripped : '- ' + stripped;
      }).join('\n');
    }
    const allNumbered = nonEmpty.every((l) => /^\s*\d+[.)]\s+/.test(l));
    let n = 1;
    return lines.map((l) => {
      if (!l.trim()) return l;
      const stripped = l.replace(/^\s*([-*•]|\d+[.)])\s+/, '');
      return allNumbered ? stripped : (n++) + '. ' + stripped;
    }).join('\n');
  }

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function findMatchesAcrossSlides(deck, query, matchCase) {
    if (!deck || !query) return [];
    const rx = new RegExp(escapeRegExp(query), matchCase ? 'g' : 'gi');
    const matches = [];
    (deck.slides || []).forEach((sl, sIdx) => {
      (sl.elements || []).forEach((el) => {
        if ((el.type === 'text' || el.type === 'shape') && el.text) {
          rx.lastIndex = 0;
          if (rx.test(el.text)) matches.push({ slideIdx: sIdx, slideId: sl.id, elId: el.id, kind: 'element' });
        } else if (el.type === 'table' && Array.isArray(el.rows)) {
          el.rows.forEach((row, r) => {
            (row || []).forEach((cell, c) => {
              rx.lastIndex = 0;
              if (rx.test(String(cell || ''))) {
                matches.push({ slideIdx: sIdx, slideId: sl.id, elId: el.id, kind: 'table', r, c });
              }
            });
          });
        }
      });
      if (sl.notes) {
        rx.lastIndex = 0;
        if (rx.test(sl.notes)) matches.push({ slideIdx: sIdx, slideId: sl.id, elId: null, kind: 'notes' });
      }
    });
    return matches;
  }

  function replaceAllInDeck(deck, query, replacement, matchCase) {
    if (!deck || !query) return 0;
    const rx = new RegExp(escapeRegExp(query), matchCase ? 'g' : 'gi');
    let count = 0;
    const repFn = (str) => String(str || '').replace(rx, () => { count++; return replacement; });
    (deck.slides || []).forEach((sl) => {
      (sl.elements || []).forEach((el) => {
        if ((el.type === 'text' || el.type === 'shape') && el.text) el.text = repFn(el.text);
        else if (el.type === 'table' && Array.isArray(el.rows)) {
          el.rows = el.rows.map((row) => (row || []).map((cell) => repFn(cell)));
        }
      });
      if (sl.notes) sl.notes = repFn(sl.notes);
    });
    return count;
  }

  // Word Outline -> Slides (pure parser supporting both DOM & string fallback)
  function wordHtmlToSlides(html, docTitle, themeKey) {
    const tKey = THEMES[themeKey] ? themeKey : 'clean_light';
    const theme = THEMES[tKey];
    const cleanTitle = (docTitle || 'Word Outline Deck').trim() || 'Word Outline Deck';
    const raw = String(html || '');

    // Extract ordered blocks: h1, h2, h3, li, p
    const blockRx = /<(h1|h2|h3|li|p)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    const stripTags = (s) => s
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();

    const blocks = [];
    let m;
    while ((m = blockRx.exec(raw)) !== null) {
      const tag = m[1].toLowerCase();
      const text = stripTags(m[2]);
      if (text) blocks.push({ tag, text });
    }

    const slides = [];
    // Cover slide
    const cover = createSlide('title', tKey);
    cover.elements[0].text = (blocks[0] && blocks[0].tag === 'h1') ? blocks[0].text : cleanTitle;
    cover.elements[1].text = 'Generated from Word Document Outline';
    slides.push(cover);

    let startIdx = (blocks[0] && blocks[0].tag === 'h1') ? 1 : 0;
    let curTitle = '';
    let curBullets = [];

    const flushSection = () => {
      if (!curTitle && !curBullets.length) return;
      const sl = createSlide('title_content', tKey);
      sl.elements[0].text = curTitle || cleanTitle;
      sl.elements[1].text = curBullets.length ? curBullets.map((b) => '- ' + b).join('\n') : '';
      slides.push(sl);
      curTitle = '';
      curBullets = [];
    };

    for (let i = startIdx; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.tag === 'h1') {
        flushSection();
        const sec = createSlide('section_header', tKey);
        sec.elements[1].text = b.text;
        sec.elements[2].text = '';
        slides.push(sec);
      } else if (b.tag === 'h2' || b.tag === 'h3') {
        flushSection();
        curTitle = b.text;
      } else {
        if (!curTitle) curTitle = cleanTitle;
        curBullets.push(b.text);
        if (curBullets.length >= 7) flushSection();
      }
    }
    flushSection();

    return {
      id: makeId('dk'),
      title: cleanTitle,
      themeKey: tKey,
      updatedAt: Date.now(),
      slides,
    };
  }

  // Excel Selection -> Matrix / Word HTML / Slide Table Element
  function sheetSelectionToMatrix(sheet, sel, computed, fmtFn) {
    if (!sheet) return [];
    const r1 = Math.min(sel.r1, sel.r2), r2 = Math.max(sel.r1, sel.r2);
    const c1 = Math.min(sel.c1, sel.c2), c2 = Math.max(sel.c1, sel.c2);
    const maxR = Math.min(r2, r1 + 19); // cap at 20 rows for readability
    const maxC = Math.min(c2, c1 + 9);  // cap at 10 cols
    const rows = [];
    for (let r = r1; r <= maxR; r++) {
      const row = [];
      for (let c = c1; c <= maxC; c++) {
        const key = r + ',' + c;
        const val = (computed && key in computed) ? computed[key] : (sheet.cells ? sheet.cells[key] : '');
        const txt = typeof fmtFn === 'function' ? fmtFn(val, sheet, key) : (val == null ? '' : String(val));
        row.push(txt);
      }
      rows.push(row);
    }
    return rows;
  }

  root.__sdsV6S7Core = {
    STAGE_W, STAGE_H, EMU_PER_PX, THEMES,
    makeId, pxToEmu, emuToPx,
    createElement, getLayoutBlueprints, createSlide, switchSlideLayout,
    createDeckFromTemplate, computeSnapPosition,
    parseBulletLines, toggleListPrefix, escapeRegExp,
    findMatchesAcrossSlides, replaceAllInDeck,
    wordHtmlToSlides, sheetSelectionToMatrix,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S7 Native .pptx OOXML Builder & Parser ===== */
(function (root) {
  'use strict';

  const C = root.__sdsV6S7Core;
  const NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const NS_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const NS_CT = 'http://schemas.openxmlformats.org/package/2006/content-types';

  const REL_TYPE = {
    officeDoc: NS_R.replace('officeDocument/2006/relationships', 'officeDocument/2006/relationships/officeDocument'),
    slide: NS_R + '/slide',
    slideLayout: NS_R + '/slideLayout',
    slideMaster: NS_R + '/slideMaster',
    theme: NS_R + '/theme',
    notesSlide: NS_R + '/notesSlide',
    image: NS_R + '/image',
  };

  function xmlEsc(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (m) => m.length === 2 ? m : '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function xmlUnesc(v) {
    return String(v == null ? '' : v)
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&gt;/g, '>')
      .replace(/&lt;/g, '<')
      .replace(/&amp;/g, '&');
  }

  function hex6(color, fallback) {
    const s = String(color || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.slice(1).toUpperCase();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) {
      return (s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
    }
    return fallback || '0F172A';
  }

  function tag(name, attrs, body) {
    let out = '<' + name;
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        if (attrs[k] !== undefined && attrs[k] !== null) {
          out += ' ' + k + '="' + xmlEsc(attrs[k]) + '"';
        }
      });
    }
    if (body === undefined || body === null || body === '') return out + '/>';
    return out + '>' + body + '</' + name + '>';
  }

  function xmlDoc(body) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + body;
  }

  function shapePresetName(kind) {
    const map = {
      rect: 'rect',
      roundRect: 'roundRect',
      ellipse: 'ellipse',
      triangle: 'triangle',
      line: 'line',
      arrow: 'rightArrow',
      callout: 'wedgeRoundRectCallout',
    };
    return map[kind] || 'rect';
  }

  function alignToPpt(al) {
    if (al === 'center') return 'ctr';
    if (al === 'right') return 'r';
    return 'l';
  }

  function buildTextBodyXml(el) {
    const lines = C.parseBulletLines(el.text || '');
    const sz = Math.max(800, Math.round((Number(el.fontSize) || 24) * 100));
    const col = hex6(el.color, '0F172A');
    const paras = lines.map((ln) => {
      const pPrChildren = [];
      if (ln.kind === 'bullet') {
        pPrChildren.push(tag('a:buChar', { char: '\u2022' }));
      } else if (ln.kind === 'number') {
        pPrChildren.push(tag('a:buAutoNum', { type: 'arabicPeriod' }));
      } else {
        pPrChildren.push(tag('a:buNone'));
      }
      const pPr = tag('a:pPr', {
        algn: alignToPpt(el.align),
        marL: ln.kind === 'plain' ? undefined : '228600',
        indent: ln.kind === 'plain' ? undefined : '-171450',
      }, pPrChildren.join(''));

      const rPr = tag('a:rPr', {
        lang: 'en-US',
        sz: String(sz),
        b: el.bold ? '1' : undefined,
        i: el.italic ? '1' : undefined,
        u: el.underline ? 'sng' : undefined,
      }, tag('a:solidFill', null, tag('a:srgbClr', { val: col })));

      const run = ln.text ? tag('a:r', null, rPr + tag('a:t', null, xmlEsc(ln.text))) : tag('a:endParaRPr', { lang: 'en-US', sz: String(sz) });
      return tag('a:p', null, pPr + run);
    }).join('');

    return tag('p:txBody', null, tag('a:bodyPr', { wrap: 'square' }) + tag('a:lstStyle') + paras);
  }

  function buildXfrmXml(el) {
    const rot = Math.round((Number(el.rot) || 0) * 60000);
    return tag('a:xfrm', rot ? { rot: String(rot) } : null,
      tag('a:off', { x: String(C.pxToEmu(el.x)), y: String(C.pxToEmu(el.y)) }) +
      tag('a:ext', { cx: String(Math.max(9525, C.pxToEmu(el.w))), cy: String(Math.max(9525, C.pxToEmu(el.h))) })
    );
  }

  function buildSpXml(el, idNum) {
    const isText = el.type === 'text';
    const nv = tag('p:nvSpPr', null,
      tag('p:cNvPr', { id: String(idNum), name: (isText ? 'TextBox ' : 'Shape ') + idNum }) +
      tag('p:cNvSpPr', isText ? { txBox: '1' } : null) +
      tag('p:nvPr')
    );
    const fillXml = (!isText && el.fill && el.fill !== 'transparent')
      ? tag('a:solidFill', null, tag('a:srgbClr', { val: hex6(el.fill, '4F46E5') }))
      : tag('a:noFill');
    const lnXml = (!isText && el.stroke && el.stroke !== 'transparent')
      ? tag('a:ln', { w: String(Math.round((Number(el.strokeWidth) || 2) * 12700)) },
          tag('a:solidFill', null, tag('a:srgbClr', { val: hex6(el.stroke, '312E81') })))
      : '';
    const spPr = tag('p:spPr', null,
      buildXfrmXml(el) +
      tag('a:prstGeom', { prst: isText ? 'rect' : shapePresetName(el.shapeKind) }, tag('a:avLst')) +
      fillXml + lnXml
    );
    return tag('p:sp', null, nv + spPr + buildTextBodyXml(el));
  }

  function buildTableXml(el, idNum) {
    const rows = Array.isArray(el.rows) && el.rows.length ? el.rows : [['Header 1', 'Header 2'], ['Cell 1', 'Cell 2']];
    const colCount = Math.max(1, ...rows.map((r) => (Array.isArray(r) ? r.length : 0)));
    const colW = Math.max(95250, Math.round(C.pxToEmu(el.w) / colCount));
    const rowH = Math.max(95250, Math.round(C.pxToEmu(el.h) / rows.length));

    const gridXml = tag('a:tblGrid', null,
      Array.from({ length: colCount }).map(() => tag('a:gridCol', { w: String(colW) })).join('')
    );
    const trXml = rows.map((row, rIdx) => {
      const cellsXml = Array.from({ length: colCount }).map((_, cIdx) => {
        const val = (Array.isArray(row) && row[cIdx] != null) ? String(row[cIdx]) : '';
        const isHdr = rIdx === 0;
        const rPr = tag('a:rPr', { lang: 'en-US', sz: '1400', b: isHdr ? '1' : undefined },
          tag('a:solidFill', null, tag('a:srgbClr', { val: '0F172A' }))
        );
        const tx = tag('a:txBody', null,
          tag('a:bodyPr') + tag('a:lstStyle') +
          tag('a:p', null, tag('a:r', null, rPr + tag('a:t', null, xmlEsc(val))))
        );
        const tcPr = tag('a:tcPr', null,
          tag('a:solidFill', null, tag('a:srgbClr', { val: isHdr ? 'E2E8F0' : 'FFFFFF' }))
        );
        return tag('a:tc', null, tx + tcPr);
      }).join('');
      return tag('a:tr', { h: String(rowH) }, cellsXml);
    }).join('');

    const tbl = tag('a:tbl', null, tag('a:tblPr', { firstRow: '1', bandRow: '1' }) + gridXml + trXml);
    const nv = tag('p:nvGraphicFramePr', null,
      tag('p:cNvPr', { id: String(idNum), name: 'Table ' + idNum }) +
      tag('p:cNvGraphicFramePr') + tag('p:nvPr')
    );
    const graphic = tag('a:graphic', null,
      tag('a:graphicData', { uri: 'http://schemas.openxmlformats.org/drawingml/2006/table' }, tbl)
    );
    return tag('p:graphicFrame', null, nv + buildXfrmXml(el).replace(/a:xfrm/g, 'p:xfrm') + graphic);
  }

  function buildPicXml(el, idNum, relId) {
    const nv = tag('p:nvPicPr', null,
      tag('p:cNvPr', { id: String(idNum), name: 'Picture ' + idNum }) +
      tag('p:cNvPicPr') + tag('p:nvPr')
    );
    const blipFill = tag('p:blipFill', null,
      tag('a:blip', { 'r:embed': relId }) + tag('a:stretch', null, tag('a:fillRect'))
    );
    const spPr = tag('p:spPr', null,
      buildXfrmXml(el) + tag('a:prstGeom', { prst: 'rect' }, tag('a:avLst'))
    );
    return tag('p:pic', null, nv + blipFill + spPr);
  }

  function dataUrlToBinary(dataUrl) {
    const m = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
    if (!m) return null;
    const ext = m[1].toLowerCase() === 'jpg' ? 'jpeg' : m[1].toLowerCase();
    return { ext: ext === 'jpeg' ? 'jpg' : ext, base64: m[2] };
  }

  function buildPptxFilesMap(deck) {
    const slides = (deck && Array.isArray(deck.slides) && deck.slides.length) ? deck.slides : [C.createSlide('title', 'clean_light')];
    const files = {};
    const mediaExts = new Set();
    const overrides = [
      { PartName: '/ppt/presentation.xml', ContentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml' },
      { PartName: '/ppt/slideMasters/slideMaster1.xml', ContentType: 'application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml' },
      { PartName: '/ppt/slideLayouts/slideLayout1.xml', ContentType: 'application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml' },
      { PartName: '/ppt/theme/theme1.xml', ContentType: 'application/vnd.openxmlformats-officedocument.theme+xml' },
    ];

    let mediaIdx = 1;
    const presRels = [
      { Id: 'rIdMaster1', Type: REL_TYPE.slideMaster, Target: 'slideMasters/slideMaster1.xml' },
    ];
    const sldIdList = [];

    slides.forEach((sl, idx) => {
      const n = idx + 1;
      const sRelId = 'rIdSlide' + n;
      presRels.push({ Id: sRelId, Type: REL_TYPE.slide, Target: 'slides/slide' + n + '.xml' });
      sldIdList.push(tag('p:sldId', { id: String(256 + n), 'r:id': sRelId }));
      overrides.push({ PartName: '/ppt/slides/slide' + n + '.xml', ContentType: 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml' });

      const slideRels = [
        { Id: 'rIdLayout', Type: REL_TYPE.slideLayout, Target: '../slideLayouts/slideLayout1.xml' },
      ];
      let nextId = 2;
      const shapesXml = [];

      (sl.elements || []).forEach((el) => {
        if (el.type === 'table') {
          shapesXml.push(buildTableXml(el, nextId++));
        } else if (el.type === 'image' && el.src) {
          const bin = dataUrlToBinary(el.src);
          if (bin) {
            const imgNum = mediaIdx++;
            const fname = 'image' + imgNum + '.' + bin.ext;
            mediaExts.add(bin.ext);
            files['ppt/media/' + fname] = { base64: bin.base64 };
            const imgRid = 'rIdImg' + imgNum;
            slideRels.push({ Id: imgRid, Type: REL_TYPE.image, Target: '../media/' + fname });
            shapesXml.push(buildPicXml(el, nextId++, imgRid));
          }
        } else {
          shapesXml.push(buildSpXml(el, nextId++));
        }
      });

      if (sl.notes && String(sl.notes).trim()) {
        slideRels.push({ Id: 'rIdNotes', Type: REL_TYPE.notesSlide, Target: '../notesSlides/notesSlide' + n + '.xml' });
        overrides.push({ PartName: '/ppt/notesSlides/notesSlide' + n + '.xml', ContentType: 'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml' });
        const notesNv = tag('p:nvSpPr', null,
          tag('p:cNvPr', { id: '2', name: 'Notes Placeholder 2' }) +
          tag('p:cNvSpPr', null, tag('a:spLocks', { noGrp: '1' })) +
          tag('p:nvPr', null, tag('p:ph', { type: 'body', idx: '1' }))
        );
        const notesSp = tag('p:sp', null,
          notesNv + tag('p:spPr') + buildTextBodyXml({ type: 'text', fontSize: 14, color: '#0f172a', align: 'left', text: sl.notes })
        );
        const notesBody = tag('p:notes', { 'xmlns:a': NS_A, 'xmlns:r': NS_R, 'xmlns:p': NS_P },
          tag('p:cSld', null, tag('p:spTree', null,
            tag('p:nvGrpSpPr', null, tag('p:cNvPr', { id: '1', name: '' }) + tag('p:cNvGrpSpPr') + tag('p:nvPr')) +
            tag('p:grpSpPr') + notesSp
          )) +
          tag('p:clrMapOvr', null, tag('a:masterClrMapping'))
        );
        files['ppt/notesSlides/notesSlide' + n + '.xml'] = xmlDoc(notesBody);
        files['ppt/notesSlides/_rels/notesSlide' + n + '.xml.rels'] = xmlDoc(
          tag('Relationships', { xmlns: NS_REL }, tag('Relationship', { Id: 'rId1', Type: REL_TYPE.slide, Target: '../slides/slide' + n + '.xml' }))
        );
      }

      const bgXml = tag('p:bg', null, tag('p:bgPr', null, tag('a:solidFill', null, tag('a:srgbClr', { val: hex6(sl.bg, 'FFFFFF') })) + tag('a:effectLst')));
      const grp = tag('p:nvGrpSpPr', null, tag('p:cNvPr', { id: '1', name: '' }) + tag('p:cNvGrpSpPr') + tag('p:nvPr')) + tag('p:grpSpPr');
      const sldXml = tag('p:sld', { 'xmlns:a': NS_A, 'xmlns:r': NS_R, 'xmlns:p': NS_P },
        tag('p:cSld', null, bgXml + tag('p:spTree', null, grp + shapesXml.join('')))
      );
      files['ppt/slides/slide' + n + '.xml'] = xmlDoc(sldXml);
      files['ppt/slides/_rels/slide' + n + '.xml.rels'] = xmlDoc(
        tag('Relationships', { xmlns: NS_REL }, slideRels.map((r) => tag('Relationship', r)).join(''))
      );
    });

    // Core package parts
    const defaults = [
      tag('Default', { Extension: 'rels', ContentType: 'application/vnd.openxmlformats-package.relationships+xml' }),
      tag('Default', { Extension: 'xml', ContentType: 'application/xml' }),
    ];
    if (mediaExts.has('png')) defaults.push(tag('Default', { Extension: 'png', ContentType: 'image/png' }));
    if (mediaExts.has('jpg')) defaults.push(tag('Default', { Extension: 'jpg', ContentType: 'image/jpeg' }));
    if (mediaExts.has('webp')) defaults.push(tag('Default', { Extension: 'webp', ContentType: 'image/webp' }));

    files['[Content_Types].xml'] = xmlDoc(
      tag('Types', { xmlns: NS_CT }, defaults.join('') + overrides.map((o) => tag('Override', o)).join(''))
    );
    files['_rels/.rels'] = xmlDoc(
      tag('Relationships', { xmlns: NS_REL }, tag('Relationship', { Id: 'rId1', Type: REL_TYPE.officeDoc, Target: 'ppt/presentation.xml' }))
    );
    files['ppt/presentation.xml'] = xmlDoc(
      tag('p:presentation', { 'xmlns:a': NS_A, 'xmlns:r': NS_R, 'xmlns:p': NS_P },
        tag('p:sldMasterIdLst', null, tag('p:sldMasterId', { id: '2147483648', 'r:id': 'rIdMaster1' })) +
        tag('p:sldIdLst', null, sldIdList.join('')) +
        tag('p:sldSz', { cx: String(C.pxToEmu(C.STAGE_W)), cy: String(C.pxToEmu(C.STAGE_H)), type: 'screen16x9' }) +
        tag('p:notesSz', { cx: '6858000', cy: '9144000' })
      )
    );
    files['ppt/_rels/presentation.xml.rels'] = xmlDoc(
      tag('Relationships', { xmlns: NS_REL }, presRels.map((r) => tag('Relationship', r)).join(''))
    );

    const emptyTree = tag('p:spTree', null,
      tag('p:nvGrpSpPr', null, tag('p:cNvPr', { id: '1', name: '' }) + tag('p:cNvGrpSpPr') + tag('p:nvPr')) + tag('p:grpSpPr')
    );
    files['ppt/slideMasters/slideMaster1.xml'] = xmlDoc(
      tag('p:sldMaster', { 'xmlns:a': NS_A, 'xmlns:r': NS_R, 'xmlns:p': NS_P },
        tag('p:cSld', null, emptyTree) +
        tag('p:clrMap', { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2', accent1: 'accent1', accent2: 'accent2', accent3: 'accent3', accent4: 'accent4', accent5: 'accent5', accent6: 'accent6', hlink: 'hlink', folHlink: 'folHlink' }) +
        tag('p:sldLayoutIdLst', null, tag('p:sldLayoutId', { id: '2147483649', 'r:id': 'rIdLayout1' }))
      )
    );
    files['ppt/slideMasters/_rels/slideMaster1.xml.rels'] = xmlDoc(
      tag('Relationships', { xmlns: NS_REL },
        tag('Relationship', { Id: 'rIdLayout1', Type: REL_TYPE.slideLayout, Target: '../slideLayouts/slideLayout1.xml' }) +
        tag('Relationship', { Id: 'rIdTheme1', Type: REL_TYPE.theme, Target: '../theme/theme1.xml' })
      )
    );
    files['ppt/slideLayouts/slideLayout1.xml'] = xmlDoc(
      tag('p:sldLayout', { 'xmlns:a': NS_A, 'xmlns:r': NS_R, 'xmlns:p': NS_P, type: 'blank' }, tag('p:cSld', null, emptyTree))
    );
    files['ppt/slideLayouts/_rels/slideLayout1.xml.rels'] = xmlDoc(
      tag('Relationships', { xmlns: NS_REL }, tag('Relationship', { Id: 'rId1', Type: REL_TYPE.slideMaster, Target: '../slideMasters/slideMaster1.xml' }))
    );
    files['ppt/theme/theme1.xml'] = xmlDoc(
      tag('a:theme', { 'xmlns:a': NS_A, name: 'SDS Studio Theme' },
        tag('a:themeElements', null,
          tag('a:clrScheme', { name: 'SDS' },
            tag('a:dk1', null, tag('a:srgbClr', { val: '0F172A' })) +
            tag('a:lt1', null, tag('a:srgbClr', { val: 'FFFFFF' })) +
            tag('a:dk2', null, tag('a:srgbClr', { val: '334155' })) +
            tag('a:lt2', null, tag('a:srgbClr', { val: 'F1F5F9' })) +
            tag('a:accent1', null, tag('a:srgbClr', { val: '4F46E5' })) +
            tag('a:accent2', null, tag('a:srgbClr', { val: '0EA5E9' })) +
            tag('a:accent3', null, tag('a:srgbClr', { val: '10B981' })) +
            tag('a:accent4', null, tag('a:srgbClr', { val: 'F59E0B' })) +
            tag('a:accent5', null, tag('a:srgbClr', { val: 'EC4899' })) +
            tag('a:accent6', null, tag('a:srgbClr', { val: '8B5CF6' })) +
            tag('a:hlink', null, tag('a:srgbClr', { val: '2563EB' })) +
            tag('a:folHlink', null, tag('a:srgbClr', { val: '7C3AED' }))
          ) +
          tag('a:fontScheme', { name: 'SDS' },
            tag('a:majorFont', null, tag('a:latin', { typeface: 'Inter' })) +
            tag('a:minorFont', null, tag('a:latin', { typeface: 'Inter' }))
          ) +
          tag('a:fmtScheme', { name: 'SDS' },
            tag('a:fillStyleLst', null, tag('a:solidFill', null, tag('a:schemeClr', { val: 'phClr' }))) +
            tag('a:lnStyleLst', null, tag('a:ln', { w: '9525' }, tag('a:solidFill', null, tag('a:schemeClr', { val: 'phClr' })))) +
            tag('a:effectStyleLst', null, tag('a:effectStyle', null, tag('a:effectLst'))) +
            tag('a:bgFillStyleLst', null, tag('a:solidFill', null, tag('a:schemeClr', { val: 'phClr' })))
          )
        )
      )
    );

    return files;
  }

  function extractAttr(tagStr, attrName) {
    const m = tagStr.match(new RegExp('\\b' + attrName + '=(?:"([^"]*)"|\'([^\']*)\')'));
    return m ? xmlUnesc(m[1] !== undefined ? m[1] : m[2]) : '';
  }

  function extractTextRuns(xmlBlock) {
    const cleaned = String(xmlBlock || '').replace(/<a:t\b[^>]*\/>/g, '');
    const tMatches = cleaned.match(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g) || [];
    return tMatches.map((tm) => xmlUnesc(tm.replace(/^<a:t\b[^>]*>|<\/a:t>$/g, ''))).join('');
  }

  function resolvePartPath(baseDir, rawTarget) {
    const t = String(rawTarget || '').replace(/\\/g, '/').trim();
    if (!t) return '';
    if (t.startsWith('/')) return t.replace(/^\/+/, '').toLowerCase();
    const parts = (baseDir ? baseDir.split('/') : []).concat(t.split('/'));
    const stack = [];
    for (const seg of parts) {
      if (!seg || seg === '.') continue;
      if (seg === '..') stack.pop();
      else stack.push(seg);
    }
    return stack.join('/').toLowerCase();
  }

  function parseXfrm(block, scaleX, scaleY, spIdx, preserveAspect) {
    const offM = block.match(/<a:off\b[^>]*>/);
    const extM = block.match(/<a:ext\b[^>]*>/);
    const xfrmM = block.match(/<(?:a|p):xfrm\b[^>]*>/);
    const phM = block.match(/<p:ph\b[^>]*>/);
    const phType = phM ? (extractAttr(phM[0], 'type') || '').toLowerCase() : '';
    const idx = Number(spIdx) || 0;
    let defX = 80, defY = 80 + idx * 140, defW = 1120, defH = 110;
    if (phType === 'ctrtitle') { defX = 120; defY = 190; defW = 1040; defH = 120; }
    else if (phType === 'title') { defX = 80; defY = 44; defW = 1120; defH = 96; }
    else if (phType === 'subtitle') { defX = 160; defY = 340; defW = 960; defH = 96; }
    else if (phType === 'body' || (phM && !phType)) { defX = 80; defY = 172; defW = 1120; defH = 460; }
    const sx = preserveAspect ? Math.min(scaleX, scaleY) : scaleX;
    const sy = preserveAspect ? Math.min(scaleX, scaleY) : scaleY;
    const x = offM ? Math.round(C.emuToPx(Number(extractAttr(offM[0], 'x')) || 0) * scaleX) : defX;
    const y = offM ? Math.round(C.emuToPx(Number(extractAttr(offM[0], 'y')) || 0) * scaleY) : defY;
    const w = extM ? Math.max(40, Math.round(C.emuToPx(Number(extractAttr(extM[0], 'cx')) || 2857500) * sx)) : defW;
    const h = extM ? Math.max(24, Math.round(C.emuToPx(Number(extractAttr(extM[0], 'cy')) || 952500) * sy)) : defH;
    const rotRaw = xfrmM ? Number(extractAttr(xfrmM[0], 'rot')) || 0 : 0;
    return { x, y, w, h, rot: Math.round(rotRaw / 60000) };
  }

  function parseParagraphsText(txBodyXml) {
    const pMatches = txBodyXml.match(/<a:p\b[\s\S]*?<\/a:p>/g) || [];
    let fontSize = 24, bold = false, italic = false, underline = false, color = '#0f172a', align = 'left';
    let numSeq = 1;
    const lines = pMatches.map((pXml) => {
      const pPrM = pXml.match(/<a:pPr\b[^>]*>/);
      if (pPrM) {
        const al = extractAttr(pPrM[0], 'algn');
        if (al === 'ctr') align = 'center';
        else if (al === 'r') align = 'right';
      }
      const rPrM = pXml.match(/<a:rPr\b[^>]*>/);
      if (rPrM) {
        const sz = Number(extractAttr(rPrM[0], 'sz'));
        if (sz > 0) fontSize = Math.round(sz / 100);
        if (extractAttr(rPrM[0], 'b') === '1') bold = true;
        if (extractAttr(rPrM[0], 'i') === '1') italic = true;
        if (extractAttr(rPrM[0], 'u')) underline = true;
      }
      const clrM = pXml.match(/<a:srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/);
      if (clrM) color = '#' + clrM[1].toLowerCase();

      const lineTxt = extractTextRuns(pXml);
      if (/<a:buChar\b/.test(pXml)) return '- ' + lineTxt;
      if (/<a:buAutoNum\b/.test(pXml)) return (numSeq++) + '. ' + lineTxt;
      return lineTxt;
    });
    return { text: lines.join('\n'), fontSize, bold, italic, underline, color, align };
  }

  function parsePptxXmlMapToDeck(rawXmlMap, title) {
    const xmlMap = {};
    Object.keys(rawXmlMap || {}).forEach((k) => {
      if (k.startsWith('__media__:')) xmlMap['__media__:' + k.slice(10).replace(/^\/+/, '').toLowerCase()] = rawXmlMap[k];
      else xmlMap[k.replace(/^\/+/, '').toLowerCase()] = rawXmlMap[k];
    });
    const presXml = xmlMap['ppt/presentation.xml'] || '';
    const sldSzM = presXml.match(/<p:sldSz\b[^>]*>/);
    const deckCx = sldSzM ? (Number(extractAttr(sldSzM[0], 'cx')) || C.pxToEmu(C.STAGE_W)) : C.pxToEmu(C.STAGE_W);
    const deckCy = sldSzM ? (Number(extractAttr(sldSzM[0], 'cy')) || C.pxToEmu(C.STAGE_H)) : C.pxToEmu(C.STAGE_H);
    const scaleX = C.STAGE_W / Math.max(1, C.emuToPx(deckCx));
    const scaleY = C.STAGE_H / Math.max(1, C.emuToPx(deckCy));

    // Order slides via presentation.xml.rels if available
    const presRelsXml = xmlMap['ppt/_rels/presentation.xml.rels'] || '';
    const relMap = {};
    const relRx = /<Relationship\b[^>]*>/g;
    let rm;
    while ((rm = relRx.exec(presRelsXml)) !== null) {
      const id = extractAttr(rm[0], 'Id');
      const tgt = extractAttr(rm[0], 'Target');
      if (id && tgt) relMap[id] = resolvePartPath('ppt', tgt);
    }

    const orderedPaths = [];
    const sldIdRx = /<p:sldId\b[^>]*>/g;
    let sm;
    while ((sm = sldIdRx.exec(presXml)) !== null) {
      const rid = extractAttr(sm[0], 'r:id');
      if (rid && relMap[rid]) orderedPaths.push(relMap[rid]);
    }
    if (!orderedPaths.length) {
      Object.keys(xmlMap)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
        .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
        .forEach((p) => orderedPaths.push(p));
    }

    const slides = orderedPaths.map((sPath) => {
      const sXml = xmlMap[sPath] || '';
      const sDir = sPath.includes('/') ? sPath.slice(0, sPath.lastIndexOf('/')) : '';
      const sBase = sPath.includes('/') ? sPath.slice(sPath.lastIndexOf('/') + 1) : sPath;
      const relPath = (sDir ? sDir + '/_rels/' : '_rels/') + sBase + '.rels';
      const sRelsXml = xmlMap[relPath] || '';
      const sRels = {};
      let sr;
      relRx.lastIndex = 0;
      while ((sr = relRx.exec(sRelsXml)) !== null) {
        const id = extractAttr(sr[0], 'Id');
        const tgt = extractAttr(sr[0], 'Target');
        if (id && tgt) sRels[id] = resolvePartPath(sDir, tgt);
      }

      const bgM = sXml.match(/<p:bg\b[\s\S]*?<a:srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/);
      const bg = bgM ? ('#' + bgM[1].toLowerCase()) : '#ffffff';
      const elements = [];

      // Parse shapes & text boxes (<p:sp>)
      const spList = sXml.match(/<p:sp\b[\s\S]*?<\/p:sp>/g) || [];
      spList.forEach((sp, spIdx) => {
        const geom = parseXfrm(sp, scaleX, scaleY, spIdx, false);
        const txM = sp.match(/<p:txBody\b[\s\S]*?<\/p:txBody>/);
        const tx = txM ? parseParagraphsText(txM[0]) : { text: '', fontSize: 24, bold: false, italic: false, underline: false, color: '#0f172a', align: 'left' };
        const isTxBox = /txBox="1"/.test(sp);
        const prstTagM = sp.match(/<a:prstGeom\b[^>]*>/);
        const prst = prstTagM ? (extractAttr(prstTagM[0], 'prst') || 'rect') : 'rect';
        const spPrM = sp.match(/<p:spPr\b[\s\S]*?<\/p:spPr>/);
        const spPrBody = spPrM ? spPrM[0] : '';
        const spPrNoLn = spPrBody.replace(/<a:ln\b[\s\S]*?<\/a:ln>/g, '');
        const hasNoFill = /<a:noFill\s*\/>/.test(spPrNoLn);
        const fillM = (!hasNoFill) ? spPrNoLn.match(/<a:solidFill>[\s\S]*?<a:srgbClr\b[^>]*val=["']([0-9A-Fa-f]{6})["']/) : null;
        const lnM = spPrBody.match(/<a:ln\b[\s\S]*?<a:srgbClr\b[^>]*val=["']([0-9A-Fa-f]{6})["']/);

        if (isTxBox || (!fillM && !lnM && prst === 'rect')) {
          elements.push(C.createElement('text', Object.assign(geom, tx)));
        } else {
          const kindMap = { rightArrow: 'arrow', wedgeRoundRectCallout: 'callout' };
          elements.push(C.createElement('shape', Object.assign(geom, tx, {
            shapeKind: kindMap[prst] || prst,
            fill: fillM ? ('#' + fillM[1].toLowerCase()) : 'transparent',
            stroke: lnM ? ('#' + lnM[1].toLowerCase()) : 'transparent',
          })));
        }
      });

      // Parse tables (<p:graphicFrame>)
      const gfList = sXml.match(/<p:graphicFrame\b[\s\S]*?<\/p:graphicFrame>/g) || [];
      gfList.forEach((gf) => {
        if (!/<a:tbl\b/.test(gf)) return;
        const geom = parseXfrm(gf, scaleX, scaleY);
        const trs = gf.match(/<a:tr\b[\s\S]*?<\/a:tr>/g) || [];
        const rows = trs.map((tr) => {
          const tcs = tr.match(/<a:tc\b[\s\S]*?<\/a:tc>/g) || [];
          return tcs.map((tc) => extractTextRuns(tc));
        });
        if (rows.length) elements.push(C.createElement('table', Object.assign(geom, { rows })));
      });

      // Parse pictures (<p:pic>)
      const picList = sXml.match(/<p:pic\b[\s\S]*?<\/p:pic>/g) || [];
      picList.forEach((pic, picIdx) => {
        const geom = parseXfrm(pic, scaleX, scaleY, picIdx, true);
        const blipTagM = pic.match(/<a:blip\b[^>]*>/);
        const embedId = blipTagM ? extractAttr(blipTagM[0], 'r:embed') : '';
        if (embedId && sRels[embedId]) {
          const mediaPath = sRels[embedId];
          const dataUrl = xmlMap['__media__:' + mediaPath];
          if (dataUrl) elements.push(C.createElement('image', Object.assign(geom, { src: dataUrl })));
        }
      });

      // Parse speaker notes if linked
      let notes = '';
      Object.keys(sRels).forEach((rid) => {
        if (/notesSlides\/notesSlide/i.test(sRels[rid]) && xmlMap[sRels[rid]]) {
          const nTx = xmlMap[sRels[rid]].match(/<p:txBody\b[\s\S]*?<\/p:txBody>/);
          if (nTx) notes = parseParagraphsText(nTx[0]).text;
        }
      });

      return C.createSlide('blank', 'clean_light', { bg, elements, notes });
    });

    return {
      id: C.makeId('dk'),
      title: (title || 'Imported Presentation').replace(/\.pptx$/i, ''),
      themeKey: 'clean_light',
      updatedAt: Date.now(),
      slides: slides.length ? slides : [C.createSlide('title', 'clean_light')],
    };
  }

  root.__sdsV6S7Pptx = {
    xmlEsc, xmlUnesc, hex6, buildPptxFilesMap, parsePptxXmlMapToDeck,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S7 Slides-to-PDF & Combined Cross-Suite Binder PDF ===== */
(function (root) {
  'use strict';

  const C = root.__sdsV6S7Core;

  function toWinAnsi(str) {
    return String(str == null ? '' : str)
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2022/g, '*')
      .replace(/\u20B9/g, 'Rs.')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
  }

  function hexToRgb01(hex, fallback) {
    const s = String(hex || '').trim().replace('#', '');
    const h = /^[0-9a-fA-F]{6}$/.test(s) ? s : (fallback || '0f172a');
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }

  function wrapLines(text, font, fontSize, maxW) {
    const out = [];
    const safe = toWinAnsi(text);
    safe.split('\n').forEach((para) => {
      if (!para.trim()) { out.push(''); return; }
      const words = para.split(/\s+/);
      let line = '';
      words.forEach((w) => {
        const candidate = line ? (line + ' ' + w) : w;
        if (font.widthOfTextAtSize(candidate, fontSize) <= maxW || !line) {
          line = candidate;
        } else {
          out.push(line);
          line = w;
        }
      });
      if (line) out.push(line);
    });
    return out;
  }

  async function buildSlidesPdfBytes(deck) {
    if (typeof window !== 'undefined' && window.__sdsV6S12 && typeof window.__sdsV6S12.prepareDeckForExport === 'function') {
      deck = await window.__sdsV6S12.prepareDeckForExport(deck);
    }
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const PAGE_W = 960; // 1280 * 0.75
    const PAGE_H = 540; // 720 * 0.75
    const S = 0.75;

    const slides = (deck && Array.isArray(deck.slides) && deck.slides.length) ? deck.slides : [C.createSlide('title', 'clean_light')];
    for (const sl of slides) {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      const [br, bg, bb] = hexToRgb01(sl.bg, 'ffffff');
      page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: rgb(br, bg, bb) });

      for (const el of (sl.elements || [])) {
        const ex = (Number(el.x) || 0) * S;
        const ew = Math.max(8, (Number(el.w) || 100) * S);
        const eh = Math.max(8, (Number(el.h) || 40) * S);
        const ey = PAGE_H - ((Number(el.y) || 0) * S) - eh;

        if (el.type === 'shape') {
          const hasFill = el.fill && el.fill !== 'transparent';
          const hasStroke = el.stroke && el.stroke !== 'transparent';
          const [fr, fg, fb] = hexToRgb01(el.fill, '4f46e5');
          const [sr, sg, sb] = hexToRgb01(el.stroke, '312e81');
          if (el.shapeKind === 'ellipse') {
            page.drawEllipse({
              x: ex + ew / 2, y: ey + eh / 2, xScale: ew / 2, yScale: eh / 2,
              color: hasFill ? rgb(fr, fg, fb) : undefined,
              borderColor: hasStroke ? rgb(sr, sg, sb) : undefined,
              borderWidth: hasStroke ? Math.max(1, (el.strokeWidth || 2) * S) : 0,
            });
          } else if (el.shapeKind === 'line' || el.shapeKind === 'arrow') {
            page.drawLine({
              start: { x: ex, y: ey + eh / 2 },
              end: { x: ex + ew, y: ey + eh / 2 },
              thickness: Math.max(2, (el.strokeWidth || 3) * S),
              color: hasStroke ? rgb(sr, sg, sb) : rgb(fr, fg, fb),
            });
          } else {
            page.drawRectangle({
              x: ex, y: ey, width: ew, height: eh,
              color: hasFill ? rgb(fr, fg, fb) : undefined,
              borderColor: hasStroke ? rgb(sr, sg, sb) : undefined,
              borderWidth: hasStroke ? Math.max(1, (el.strokeWidth || 2) * S) : 0,
            });
          }
          if (el.text) {
            const fnt = el.bold ? fontBold : fontReg;
            const fsz = Math.max(8, (Number(el.fontSize) || 18) * S);
            const [tr, tg, tb] = hexToRgb01(el.color, 'ffffff');
            const lines = wrapLines(el.text, fnt, fsz, Math.max(20, ew - 10));
            lines.slice(0, 6).forEach((ln, li) => {
              const tw = fnt.widthOfTextAtSize(ln, fsz);
              const tx = ex + Math.max(4, (ew - tw) / 2);
              const ty = ey + eh - 14 - (li * fsz * 1.25);
              if (ty >= ey) page.drawText(ln, { x: tx, y: ty, size: fsz, font: fnt, color: rgb(tr, tg, tb) });
            });
          }
        } else if (el.type === 'text') {
          const fnt = el.bold ? fontBold : fontReg;
          const fsz = Math.max(8, (Number(el.fontSize) || 24) * S);
          const [tr, tg, tb] = hexToRgb01(el.color, '0f172a');
          const lines = wrapLines(el.text || '', fnt, fsz, Math.max(24, ew - 8));
          const step = fsz * (Number(el.lineHeight) || 1.35);
          let curY = ey + eh - fsz - 4;
          for (const ln of lines) {
            if (curY < ey - 2) break;
            const tw = fnt.widthOfTextAtSize(ln, fsz);
            let tx = ex + 4;
            if (el.align === 'center') tx = ex + Math.max(4, (ew - tw) / 2);
            else if (el.align === 'right') tx = ex + Math.max(4, ew - tw - 4);
            page.drawText(ln, { x: tx, y: curY, size: fsz, font: fnt, color: rgb(tr, tg, tb) });
            curY -= step;
          }
        } else if (el.type === 'table' && Array.isArray(el.rows) && el.rows.length) {
          const rCount = el.rows.length;
          const cCount = Math.max(1, ...el.rows.map((row) => (Array.isArray(row) ? row.length : 0)));
          const cellW = ew / cCount;
          const cellH = eh / rCount;
          for (let r = 0; r < rCount; r++) {
            for (let c = 0; c < cCount; c++) {
              const cx = ex + c * cellW;
              const cy = ey + eh - (r + 1) * cellH;
              page.drawRectangle({
                x: cx, y: cy, width: cellW, height: cellH,
                color: r === 0 ? rgb(0.89, 0.91, 0.94) : rgb(1, 1, 1),
                borderColor: rgb(0.58, 0.64, 0.72),
                borderWidth: 0.75,
              });
              const rawCell = (Array.isArray(el.rows[r]) && el.rows[r][c] != null) ? el.rows[r][c] : '';
              const val = toWinAnsi(rawCell).replace(/\r?\n+/g, ' ');
              const fnt = r === 0 ? fontBold : fontReg;
              let txt = val;
              while (txt.length > 1 && fnt.widthOfTextAtSize(txt, 10) > cellW - 8) {
                txt = txt.slice(0, -1);
              }
              page.drawText(txt, {
                x: cx + 4, y: cy + Math.max(4, (cellH - 10) / 2),
                size: 10, font: fnt, color: rgb(0.06, 0.09, 0.16),
              });
            }
          }
        } else if (el.type === 'image' && el.src) {
          try {
            const isPng = /^data:image\/png/i.test(el.src);
            const isJpg = /^data:image\/jpe?g/i.test(el.src);
            if (isPng || isJpg) {
              const b64 = el.src.split(',')[1] || '';
              const raw = atob(b64);
              const bytes = new Uint8Array(raw.length);
              for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
              const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
              page.drawImage(embedded, { x: ex, y: ey, width: ew, height: eh });
            }
          } catch (_) {}
        }
      }
    }
    return await pdfDoc.save();
  }

  async function buildQuickTextPdfBytes(title, bodyText) {
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    let page = pdfDoc.addPage([595, 842]);
    let y = 795;
    page.drawText(toWinAnsi(title || 'Document'), { x: 48, y, size: 18, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
    y -= 28;
    const lines = wrapLines(bodyText || '', fontReg, 11, 499);
    for (const ln of lines) {
      if (y < 52) {
        page = pdfDoc.addPage([595, 842]);
        y = 795;
      }
      page.drawText(ln, { x: 48, y, size: 11, font: fontReg, color: rgb(0.15, 0.2, 0.28) });
      y -= 15;
    }
    return await pdfDoc.save();
  }

  async function buildCrossSuiteBinderPdfBytes(sections, opts) {
    if (!root.PDFLib) throw new Error('PDFLib unavailable');
    const { PDFDocument, StandardFonts, rgb } = root.PDFLib;
    const binder = await PDFDocument.create();
    const fontBold = await binder.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await binder.embedFont(StandardFonts.Helvetica);
    const addDividers = !!(opts && opts.dividers);
    const binderTitle = (opts && opts.title) || 'SDS Cross-Suite Binder';

    let appendedPages = 0;
    let secNum = 0;
    const failedSections = [];
    for (let idx = 0; idx < (sections || []).length; idx++) {
      const sec = sections[idx];
      if (!sec || !sec.bytes || !sec.bytes.length) continue;

      let srcDoc = null;
      let copied = [];
      try {
        srcDoc = await PDFDocument.load(sec.bytes, { ignoreEncryption: true });
        copied = await binder.copyPages(srcDoc, srcDoc.getPageIndices());
      } catch (err) {
        failedSections.push(sec.label || ('Section ' + (idx + 1)));
        continue;
      }
      if (!copied.length) continue;
      secNum++;

      if (addDividers) {
        const divPage = binder.addPage([595, 842]);
        divPage.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: rgb(0.97, 0.98, 1) });
        divPage.drawRectangle({ x: 48, y: 520, width: 84, height: 6, color: rgb(0.31, 0.27, 0.9) });
        divPage.drawText(toWinAnsi(binderTitle), { x: 48, y: 550, size: 12, font: fontReg, color: rgb(0.39, 0.45, 0.55) });
        divPage.drawText(toWinAnsi('Section ' + secNum + ': ' + (sec.label || 'Untitled')), {
          x: 48, y: 480, size: 24, font: fontBold, color: rgb(0.06, 0.09, 0.16),
        });
        appendedPages++;
      }
      copied.forEach((p) => { binder.addPage(p); appendedPages++; });
    }
    if (opts && Array.isArray(opts.failedOut)) {
      failedSections.forEach((f) => opts.failedOut.push(f));
    }

    if (appendedPages === 0) {
      throw new Error('No pages available from selected binder sources.');
    }
    return await binder.save();
  }

  root.__sdsV6S7Pdf = {
    toWinAnsi, hexToRgb01, wrapLines,
    buildSlidesPdfBytes, buildQuickTextPdfBytes, buildCrossSuiteBinderPdfBytes,
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== v6 Sprint S7 Presentation Studio UI Controller ===== */
(function () {
  'use strict';

  const C = window.__sdsV6S7Core;
  const P = window.__sdsV6S7Pptx;
  const PDF = window.__sdsV6S7Pdf;
  if (!C || !P || !PDF) return;

  const byId = (id) => document.getElementById(id);
  const bind = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

  const DB_NAME = 'sds_s7_decks_v1';
  const STORE_NAME = 'decks';
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
    return dbPromise;
  }

  async function dbGetAll() {
    const db = await openDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
  }

  async function dbPut(deck) {
    const db = await openDb();
    if (!db || !deck) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(deck);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  const S = {
    initialized: false,
    decks: [],
    activeDeckId: null,
    activeSlideIdx: 0,
    selectedElId: null,
    editingElId: null,
    snapEnabled: true,
    sorterOpen: false,
    zoomMode: 'fit', // 'fit' | number
    stageScale: 0.6,
    formatPainterStyle: null,
    undoStack: [],
    redoStack: [],
    findMatches: [],
    findCursor: -1,
    saveTimer: null,
    present: {
      active: false,
      slideIdx: 0,
      revealStep: 0,
      showNotes: false,
      touchStartX: 0,
    },
    binderOrder: [
      { id: 'pdf', label: 'Active PDF Document', enabled: true },
      { id: 'word', label: 'Active Word Document', enabled: true },
      { id: 'sheet', label: 'Active Spreadsheet', enabled: true },
      { id: 'slides', label: 'Active Presentation Deck', enabled: true },
    ],
  };

  function toast(msg) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === 'function') {
      window.__studioBridge.showToast(msg);
    }
  }

  function activeDeck() {
    return S.decks.find((d) => d.id === S.activeDeckId) || S.decks[0] || null;
  }

  function activeSlide() {
    const dk = activeDeck();
    if (!dk || !dk.slides.length) return null;
    S.activeSlideIdx = Math.max(0, Math.min(S.activeSlideIdx, dk.slides.length - 1));
    return dk.slides[S.activeSlideIdx];
  }

  function activeElement() {
    const sl = activeSlide();
    if (!sl || !S.selectedElId) return null;
    return (sl.elements || []).find((e) => e.id === S.selectedElId) || null;
  }

  function pushUndo() {
    const dk = activeDeck();
    if (!dk) return;
    S.undoStack.push(deepClone(dk));
    if (S.undoStack.length > 100) S.undoStack.shift();
    S.redoStack = [];
  }

  function doUndo() {
    const dk = activeDeck();
    if (!dk || !S.undoStack.length) return;
    S.redoStack.push(deepClone(dk));
    const prev = S.undoStack.pop();
    const idx = S.decks.findIndex((d) => d.id === dk.id);
    if (idx !== -1) {
      S.decks[idx] = prev;
      if (prev && Array.isArray(prev.slides)) S.activeSlideIdx = Math.max(0, Math.min(S.activeSlideIdx, prev.slides.length - 1));
    }
    S.selectedElId = null;
    S.selectedElIds = [];
    S.editingElId = null;
    scheduleSave();
    renderAll();
  }

  function doRedo() {
    const dk = activeDeck();
    if (!dk || !S.redoStack.length) return;
    S.undoStack.push(deepClone(dk));
    const next = S.redoStack.pop();
    const idx = S.decks.findIndex((d) => d.id === dk.id);
    if (idx !== -1) {
      S.decks[idx] = next;
      if (next && Array.isArray(next.slides)) S.activeSlideIdx = Math.max(0, Math.min(S.activeSlideIdx, next.slides.length - 1));
    }
    S.selectedElId = null;
    S.selectedElIds = [];
    S.editingElId = null;
    scheduleSave();
    renderAll();
  }

  function scheduleSave() {
    if (window.__sdsFreshResetting) return;
    const dk = activeDeck();
    if (!dk) return;
    dk.updatedAt = Date.now();
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(() => { if (!window.__sdsFreshResetting) dbPut(dk); }, 350);
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  // ===== Shape SVG Renderer =====
  function safeSvgColor(val, fallback) {
    const s = String(val || '').trim();
    if (!s || s === 'transparent' || s === 'none') return 'none';
    if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
    return fallback || 'none';
  }

  function renderShapeInner(el) {
    const fill = safeSvgColor(el.fill, 'none');
    const stroke = safeSvgColor(el.stroke, 'none');
    const sw = Number(el.strokeWidth) || 2;
    const w = Math.max(10, el.w), h = Math.max(10, el.h);
    let shapeMarkup = '';
    if (el.shapeKind === 'ellipse') {
      shapeMarkup = '<ellipse cx="' + (w / 2) + '" cy="' + (h / 2) + '" rx="' + Math.max(1, w / 2 - sw) + '" ry="' + Math.max(1, h / 2 - sw) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
    } else if (el.shapeKind === 'triangle') {
      shapeMarkup = '<polygon points="' + (w / 2) + ',' + sw + ' ' + (w - sw) + ',' + (h - sw) + ' ' + sw + ',' + (h - sw) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
    } else if (el.shapeKind === 'line') {
      const lc = stroke !== 'none' ? stroke : (fill !== 'none' ? fill : '#334155');
      shapeMarkup = '<line x1="0" y1="' + (h / 2) + '" x2="' + w + '" y2="' + (h / 2) + '" stroke="' + lc + '" stroke-width="' + Math.max(3, sw) + '"/>';
    } else if (el.shapeKind === 'arrow') {
      const head = Math.min(40, w * 0.35);
      const pts = [
        '0,' + (h * 0.3), (w - head) + ',' + (h * 0.3), (w - head) + ',0',
        w + ',' + (h * 0.5), (w - head) + ',' + h, (w - head) + ',' + (h * 0.7), '0,' + (h * 0.7),
      ].join(' ');
      shapeMarkup = '<polygon points="' + pts + '" fill="' + (fill !== 'none' ? fill : '#4f46e5') + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
    } else if (el.shapeKind === 'callout') {
      const tailH = Math.min(24, h * 0.25);
      const bh = h - tailH;
      const d = 'M 12 2 H ' + (w - 12) + ' Q ' + (w - 2) + ' 2 ' + (w - 2) + ' 12 V ' + (bh - 10) +
        ' Q ' + (w - 2) + ' ' + bh + ' ' + (w - 12) + ' ' + bh + ' H 48 L 24 ' + (h - 2) + ' L 30 ' + bh +
        ' H 12 Q 2 ' + bh + ' 2 ' + (bh - 10) + ' V 12 Q 2 2 12 2 Z';
      shapeMarkup = '<path d="' + d + '" fill="' + (fill !== 'none' ? fill : '#eef2ff') + '" stroke="' + (stroke !== 'none' ? stroke : '#4f46e5') + '" stroke-width="' + sw + '"/>';
    } else {
      const rx = el.shapeKind === 'roundRect' ? 16 : 0;
      shapeMarkup = '<rect x="' + (sw / 2) + '" y="' + (sw / 2) + '" width="' + Math.max(1, w - sw) + '" height="' + Math.max(1, h - sw) + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
    }
    return '<svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="display:block;pointer-events:none;">' + shapeMarkup + '</svg>';
  }

  // ===== Render Slide into any Stage Container =====
  function renderSlideDom(container, slide, opts) {
    const isInteractive = !!(opts && opts.interactive);
    const revealLimit = (opts && typeof opts.revealLimit === 'number') ? opts.revealLimit : Infinity;
    container.innerHTML = '';
    container.style.background = (slide && slide.bg) || '#ffffff';
    if (!slide) return;

    let bulletCounter = 0;

    (slide.elements || []).forEach((el) => {
      const node = document.createElement('div');
      const isMultiSel = isInteractive && (S.selectedElId === el.id || (Array.isArray(S.selectedElIds) && S.selectedElIds.includes(el.id)));
      node.className = 's7-el' +
        (isMultiSel ? ' is-selected' : '') +
        (isInteractive && S.editingElId === el.id ? ' is-editing' : '') +
        (el.locked ? ' s12-is-locked' : '');
      node.dataset.elId = el.id;
      node.style.left = el.x + 'px';
      node.style.top = el.y + 'px';
      node.style.width = el.w + 'px';
      node.style.height = el.h + 'px';
      node.style.opacity = el.opacity != null ? String(el.opacity) : '1';
      if (el.rot) node.style.transform = 'rotate(' + el.rot + 'deg)';

      if (el.type === 'text') {
        const box = document.createElement('div');
        box.className = 's7-el-text';
        box.style.fontFamily = el.fontFamily || 'Inter, sans-serif';
        box.style.fontSize = (el.fontSize || 24) + 'px';
        box.style.fontWeight = el.bold ? '700' : '400';
        box.style.fontStyle = el.italic ? 'italic' : 'normal';
        box.style.textDecoration = el.underline ? 'underline' : 'none';
        box.style.textAlign = el.align || 'left';
        box.style.lineHeight = String(el.lineHeight || 1.35);
        box.style.color = el.color || '#0f172a';

        if (isInteractive && S.editingElId === el.id) {
          box.contentEditable = 'true';
          box.textContent = el.text || '';
          let undoCaptured = false;
          box.addEventListener('input', () => {
            if (!undoCaptured) { pushUndo(); undoCaptured = true; }
            el.text = box.innerText.replace(/\r\n/g, '\n');
            scheduleSave();
          });
          box.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') {
              S.editingElId = null;
              renderAll();
            }
          });
          box.addEventListener('blur', () => {
            if (S.editingElId === el.id) {
              el.text = box.innerText.replace(/\r\n/g, '\n');
              S.editingElId = null;
              scheduleSave();
              setTimeout(() => { if (!S.editingElId) renderStageOnly(); }, 60);
            }
          });
          setTimeout(() => { try { box.focus(); } catch (_) {} }, 0);
        } else {
          const parsed = C.parseBulletLines(el.text || '');
          parsed.forEach((ln) => {
            const p = document.createElement('div');
            if (ln.kind !== 'plain') {
              bulletCounter++;
              if (slide.progressiveReveal && bulletCounter > revealLimit) {
                p.style.opacity = '0.12';
                p.style.transition = 'opacity 0.2s';
              }
              p.textContent = ln.marker + ' ' + ln.text;
              p.style.paddingLeft = '16px';
              p.style.textIndent = '-16px';
            } else {
              p.textContent = ln.text || '\u00A0';
            }
            box.appendChild(p);
          });
        }
        node.appendChild(box);
      } else if (el.type === 'shape') {
        node.innerHTML = renderShapeInner(el);
        if (el.text || (isInteractive && S.editingElId === el.id)) {
          const lbl = document.createElement('div');
          lbl.className = 's7-el-text';
          lbl.style.position = 'absolute';
          lbl.style.inset = '0';
          lbl.style.display = 'flex';
          lbl.style.alignItems = 'center';
          lbl.style.justifyContent = 'center';
          lbl.style.textAlign = 'center';
          lbl.style.fontFamily = el.fontFamily || 'Inter, sans-serif';
          lbl.style.fontSize = (el.fontSize || 20) + 'px';
          lbl.style.fontWeight = el.bold ? '700' : '600';
          lbl.style.color = el.color || '#ffffff';
          lbl.textContent = el.text || '';
          if (isInteractive && S.editingElId === el.id) {
            lbl.contentEditable = 'true';
            let lblUndo = false;
            lbl.addEventListener('input', () => { if (!lblUndo) { pushUndo(); lblUndo = true; } el.text = lbl.innerText; scheduleSave(); });
            lbl.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); S.editingElId = null; renderStageOnly(); } });
            setTimeout(() => { try { lbl.focus(); } catch (_) {} }, 0);
          }
          node.appendChild(lbl);
        }
      } else if (el.type === 'table' && Array.isArray(el.rows)) {
        const tbl = document.createElement('table');
        tbl.className = 's7-table';
        el.rows.forEach((row, r) => {
          const tr = document.createElement('tr');
          row.forEach((cellVal, c) => {
            const cell = document.createElement(r === 0 ? 'th' : 'td');
            cell.textContent = cellVal == null ? '' : String(cellVal);
            if (isInteractive && S.editingElId === el.id) {
              cell.contentEditable = 'true';
              cell.addEventListener('pointerdown', (ev) => {
                ev.stopPropagation();
                if (S.selectedElId !== el.id) { S.selectedElId = el.id; syncToolbarState(); }
              });
              let cellUndo = false;
              cell.addEventListener('focus', () => { cellUndo = false; });
              cell.addEventListener('input', () => {
                if (!cellUndo) { pushUndo(); cellUndo = true; }
                el.rows[r][c] = cell.innerText;
                scheduleSave();
              });
              cell.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape') { ev.preventDefault(); S.editingElId = null; renderStageOnly(); }
              });
            }
            tr.appendChild(cell);
          });
          tbl.appendChild(tr);
        });
        node.appendChild(tbl);
      } else if (el.type === 'image' && el.src) {
        const img = document.createElement('img');
        img.src = el.src;
        img.alt = el.alt || 'Slide image';
        img.draggable = false;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        img.style.pointerEvents = 'none';
        const imgWrap = document.createElement('div');
        imgWrap.style.cssText = 'width:100%;height:100%;overflow:hidden;pointer-events:none;';
        if (window.__sdsV6S12Engine) {
          if (el.filters) img.style.filter = window.__sdsV6S12Engine.buildCssFilter(el.filters);
          if (el.crop) {
            const c = el.crop;
            const t = Math.round((c.top || 0) * 100), r = Math.round((c.right || 0) * 100), b = Math.round((c.bottom || 0) * 100), l = Math.round((c.left || 0) * 100);
            if (t || r || b || l) imgWrap.style.clipPath = `inset(${t}% ${r}% ${b}% ${l}%)`;
          }
          if (el.mask && el.mask !== 'none') img.style.clipPath = window.__sdsV6S12Engine.getShapeMaskClipPath(el.mask);
          if (el.deskewDeg) img.style.transform = `rotate(${el.deskewDeg}deg)`;
        }
        imgWrap.appendChild(img);
        node.appendChild(imgWrap);
      } else if (el.type === 'chart' && el.chartSpec && window.__sdsV6S12Engine) {
        const box = document.createElement('div');
        box.style.cssText = 'width:100%;height:100%;pointer-events:none;';
        box.innerHTML = el.chartSpec.kind === 'line'
          ? window.__sdsV6S12Engine.buildSlideLineChartSvg(el.chartSpec)
          : window.__sdsV6S12Engine.buildSlidePieChartSvg(el.chartSpec);
        node.appendChild(box);
      }

      if (el.locked && isInteractive && isMultiSel) {
        const badge = document.createElement('div');
        badge.textContent = '🔒';
        badge.style.cssText = 'position:absolute;top:-12px;right:-10px;font-size:12px;background:#0f172a;color:#fff;border-radius:999px;padding:1px 5px;pointer-events:none;z-index:5;';
        node.appendChild(badge);
      }

      if (!isInteractive && el.zoomTargetSlideId) {
        node.style.cursor = 'pointer';
        node.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const dk = activeDeck();
          if (!dk) return;
          const tIdx = dk.slides.findIndex((s) => s.id === el.zoomTargetSlideId);
          if (tIdx >= 0) presentJumpTo(tIdx);
        });
      }

      if (isInteractive) {
        if (S.editingElId !== el.id) node.style.touchAction = 'none';
        node.addEventListener('pointerdown', (ev) => onElementMouseDown(ev, el));
        node.addEventListener('dblclick', (ev) => {
          ev.stopPropagation();
          if (el.locked) { toast('Element is locked (Ctrl+L to unlock)'); return; }
          if (el.type === 'text' || el.type === 'shape' || el.type === 'table') {
            S.selectedElId = el.id;
            S.selectedElIds = [el.id];
            S.editingElId = el.id;
            renderStageOnly();
            syncToolbarState();
            const edTarget = byId('s7Stage')?.querySelector('.s7-el.is-editing [contenteditable="true"]');
            if (edTarget) { try { edTarget.focus(); } catch (_) {} }
          }
        });

        if (S.selectedElId === el.id && S.editingElId !== el.id && !el.locked) {
          ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach((h) => {
            const hEl = document.createElement('div');
            hEl.className = 's7-handle';
            hEl.dataset.h = h;
            hEl.style.touchAction = 'none';
            hEl.addEventListener('pointerdown', (ev) => onResizeMouseDown(ev, el, h));
            node.appendChild(hEl);
          });
          const rotEl = document.createElement('div');
          rotEl.className = 's7-rot-handle';
          rotEl.title = 'Rotate';
          rotEl.style.touchAction = 'none';
          rotEl.addEventListener('pointerdown', (ev) => onRotateMouseDown(ev, el));
          node.appendChild(rotEl);
        }
      }

      container.appendChild(node);
    });
  }

  // ===== Drag, Resize, Rotate & Magnetic Snap =====
  function clearGuides() {
    const stage = byId('s7Stage');
    if (!stage) return;
    stage.querySelectorAll('.s7-guide-v, .s7-guide-h').forEach((g) => g.remove());
  }

  function showGuides(guides) {
    clearGuides();
    const stage = byId('s7Stage');
    if (!stage || !guides) return;
    guides.forEach((g) => {
      const div = document.createElement('div');
      div.className = g.axis === 'v' ? 's7-guide-v' : 's7-guide-h';
      if (g.axis === 'v') div.style.left = g.pos + 'px';
      else div.style.top = g.pos + 'px';
      stage.appendChild(div);
    });
  }

  function applyFormatPainterTo(targetEl) {
    const st = S.formatPainterStyle;
    if (!st || !targetEl) return;
    pushUndo();
    ['fontFamily', 'fontSize', 'bold', 'italic', 'underline', 'align'].forEach((k) => {
      if (st[k] !== undefined) targetEl[k] = st[k];
    });
    if (st.color !== undefined && (targetEl.type === 'text' || st.sourceType === targetEl.type)) {
      targetEl.color = st.color;
    }
    if (st.sourceType === 'shape' && targetEl.type === 'shape') {
      ['fill', 'stroke', 'strokeWidth'].forEach((k) => {
        if (st[k] !== undefined) targetEl[k] = st[k];
      });
    }
    S.formatPainterStyle = null;
    byId('s7FormatPainterBtn')?.classList.remove('is-active');
    scheduleSave();
    renderAll();
    toast('Format applied');
  }

  let _s7LastTap = { id: null, t: 0, x: 0, y: 0 };
  function onElementMouseDown(ev, el) {
    if (S.editingElId === el.id) return;
    if (ev.isPrimary === false) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    ev.stopPropagation();
    if (ev.pointerType !== 'mouse' && (el.type === 'text' || el.type === 'shape' || el.type === 'table')) {
      const now = Date.now();
      if (_s7LastTap.id === el.id && (now - _s7LastTap.t) < 400 && Math.hypot(ev.clientX - _s7LastTap.x, ev.clientY - _s7LastTap.y) < 24) {
        _s7LastTap = { id: null, t: 0, x: 0, y: 0 };
        if (el.locked) { toast('Element is locked (Ctrl+L to unlock)'); return; }
        ev.preventDefault();
        S.selectedElId = el.id;
        S.selectedElIds = [el.id];
        S.editingElId = el.id;
        renderStageOnly(); syncToolbarState();
        const edTarget = byId('s7Stage')?.querySelector('.s7-el.is-editing [contenteditable="true"]');
        if (edTarget) { try { edTarget.focus(); } catch (_) {} }
        return;
      }
      _s7LastTap = { id: el.id, t: now, x: ev.clientX, y: ev.clientY };
    }

    if (S.formatPainterStyle) {
      if (el.locked) { toast('Element is locked (Ctrl+L to unlock)'); return; }
      S.selectedElId = el.id;
      applyFormatPainterTo(el);
      return;
    }

    if (ev.shiftKey) {
      if (!Array.isArray(S.selectedElIds)) S.selectedElIds = S.selectedElId ? [S.selectedElId] : [];
      if (S.selectedElIds.includes(el.id)) {
        S.selectedElIds = S.selectedElIds.filter((id) => id !== el.id);
        if (S.selectedElId === el.id) S.selectedElId = S.selectedElIds.length ? S.selectedElIds[S.selectedElIds.length - 1] : null;
        S.editingElId = null;
        renderStageOnly();
        syncToolbarState();
        return;
      } else {
        S.selectedElIds.push(el.id);
        S.selectedElId = el.id;
      }
    } else {
      S.selectedElId = el.id;
      const slNow = activeSlide();
      if (el.groupId && slNow) {
        S.selectedElIds = slNow.elements.filter((x) => x.groupId === el.groupId).map((x) => x.id);
      } else {
        S.selectedElIds = [el.id];
      }
    }
    const _alreadySoleSel = !ev.shiftKey && S.selectedElId === el.id && Array.isArray(S.selectedElIds) && S.selectedElIds.length === 1 && S.selectedElIds[0] === el.id && !S.editingElId;
    S.editingElId = null;
    if (!_alreadySoleSel) {
      renderStageOnly();
      syncToolbarState();
    }

    if (el.locked) return;

    const sl = activeSlide();
    const dragIds = new Set(Array.isArray(S.selectedElIds) && S.selectedElIds.includes(el.id) ? S.selectedElIds : [el.id]);
    const dragPeers = sl ? sl.elements.filter((x) => dragIds.has(x.id) && !x.locked) : [el];
    const startX = ev.clientX, startY = ev.clientY;
    const origPos = dragPeers.map((p) => ({ el: p, x: p.x, y: p.y }));
    const origX = el.x, origY = el.y;
    let moved = false;

    const onMove = (me) => {
      const dx = (me.clientX - startX) / S.stageScale;
      const dy = (me.clientY - startY) / S.stageScale;
      if (!moved && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
        pushUndo();
        moved = true;
      }
      if (!moved) return;
      let finalDx = Math.round(dx), finalDy = Math.round(dy);
      el.x = origX + finalDx;
      el.y = origY + finalDy;
      if (S.snapEnabled && sl && dragPeers.length === 1) {
        const res = C.computeSnapPosition(el, sl.elements, C.STAGE_W, C.STAGE_H, 8);
        finalDx = res.x - origX;
        finalDy = res.y - origY;
        showGuides(res.guides);
      }
      origPos.forEach((p) => {
        p.el.x = p.x + finalDx;
        p.el.y = p.y + finalDy;
        const domNode = byId('s7Stage')?.querySelector('[data-el-id="' + p.el.id + '"]');
        if (domNode) {
          domNode.style.left = p.el.x + 'px';
          domNode.style.top = p.el.y + 'px';
        }
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      clearGuides();
      if (moved) { _s7LastTap = { id: null, t: 0, x: 0, y: 0 }; scheduleSave(); renderThumbRail(); }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function onResizeMouseDown(ev, el, handle) {
    if (el.locked || ev.isPrimary === false) return;
    ev.stopPropagation();
    ev.preventDefault();
    pushUndo();
    const startX = ev.clientX, startY = ev.clientY;
    const o = { x: el.x, y: el.y, w: el.w, h: el.h };
    const ratio = (el.type === 'image' && o.h > 0) ? (o.w / o.h) : 0;

    const onMove = (me) => {
      const dx = (me.clientX - startX) / S.stageScale;
      const dy = (me.clientY - startY) / S.stageScale;
      let nx = o.x, ny = o.y, nw = o.w, nh = o.h;
      if (handle.includes('e')) nw = Math.max(30, o.w + dx);
      if (handle.includes('s')) nh = Math.max(24, o.h + dy);
      if (handle.includes('w')) { nw = Math.max(30, o.w - dx); nx = o.x + (o.w - nw); }
      if (handle.includes('n')) { nh = Math.max(24, o.h - dy); ny = o.y + (o.h - nh); }
      if (ratio && (me.shiftKey || el.type === 'image') && handle.length === 2) {
        nh = Math.max(24, Math.round(nw / ratio));
        if (handle.includes('n')) ny = o.y + (o.h - nh);
      }
      el.x = Math.round(nx); el.y = Math.round(ny);
      el.w = Math.round(nw); el.h = Math.round(nh);
      renderStageOnly();
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      scheduleSave(); renderThumbRail();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function onRotateMouseDown(ev, el) {
    if (el.locked || ev.isPrimary === false) return;
    ev.stopPropagation();
    ev.preventDefault();
    pushUndo();
    const stageRect = byId('s7Stage')?.getBoundingClientRect();
    if (!stageRect) return;
    const cx = stageRect.left + (el.x + el.w / 2) * S.stageScale;
    const cy = stageRect.top + (el.y + el.h / 2) * S.stageScale;

    const onMove = (me) => {
      const deg = Math.round((Math.atan2(me.clientY - cy, me.clientX - cx) * 180 / Math.PI) + 90);
      el.rot = me.shiftKey ? Math.round(deg / 15) * 15 : deg;
      renderStageOnly();
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      scheduleSave(); renderThumbRail();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  // ===== Stage Scaling, Thumbnails & Slide Sorter =====
  function updateStageScale() {
    const wrap = byId('s7StageWrap'), scaler = byId('s7StageScaler'), stage = byId('s7Stage');
    if (!wrap || !scaler || !stage) return;
    let sc;
    if (S.zoomMode === 'fit') {
      const availW = Math.max(260, wrap.clientWidth - 40);
      const availH = Math.max(180, wrap.clientHeight - 40);
      sc = Math.min(availW / C.STAGE_W, availH / C.STAGE_H, 1.1);
    } else {
      sc = Number(S.zoomMode) || 0.6;
    }
    S.stageScale = Math.max(0.2, Math.min(2.0, sc));
    scaler.style.width = Math.round(C.STAGE_W * S.stageScale) + 'px';
    scaler.style.height = Math.round(C.STAGE_H * S.stageScale) + 'px';
    stage.style.transform = 'scale(' + S.stageScale + ')';
    const lbl = byId('s7ZoomLabel');
    if (lbl) lbl.textContent = S.zoomMode === 'fit' ? 'Fit' : Math.round(S.stageScale * 100) + '%';
  }

  function renderStageOnly() {
    const stage = byId('s7Stage');
    if (!stage) return;
    renderSlideDom(stage, activeSlide(), { interactive: true });
    updateStageScale();
  }

  function buildMiniPreviewNode(slide, widthPx) {
    const holder = document.createElement('div');
    holder.className = 's7-thumb-stage';
    const inner = document.createElement('div');
    inner.style.width = C.STAGE_W + 'px';
    inner.style.height = C.STAGE_H + 'px';
    inner.style.position = 'absolute';
    inner.style.top = '0';
    inner.style.left = '0';
    inner.style.transformOrigin = 'top left';
    inner.style.transform = 'scale(' + (widthPx / C.STAGE_W) + ')';
    renderSlideDom(inner, slide, { interactive: false });
    holder.appendChild(inner);
    return holder;
  }

  function renderThumbRail() {
    const dk = activeDeck();
    const list = byId('s7RailList');
    const cnt = byId('s7SlideCountLabel');
    if (!dk || !list) return;
    if (cnt) cnt.textContent = 'Slides (' + dk.slides.length + ')';
    list.innerHTML = '';

    dk.slides.forEach((sl, idx) => {
      const card = document.createElement('div');
      card.className = 's7-thumb-card' + (idx === S.activeSlideIdx ? ' is-active' : '');
      card.appendChild(buildMiniPreviewNode(sl, 166));
      const meta = document.createElement('div');
      meta.className = 's7-thumb-meta';
      meta.innerHTML = '<span>#' + (idx + 1) + '</span>';
      const mv = document.createElement('div');
      mv.className = 'flex gap-1';
      const up = document.createElement('button');
      up.type = 'button'; up.textContent = '▲'; up.title = 'Move Up';
      up.style.fontSize = '9px';
      up.onclick = (ev) => { ev.stopPropagation(); moveSlide(idx, -1); };
      const dn = document.createElement('button');
      dn.type = 'button'; dn.textContent = '▼'; dn.title = 'Move Down';
      dn.style.fontSize = '9px';
      dn.onclick = (ev) => { ev.stopPropagation(); moveSlide(idx, 1); };
      mv.append(up, dn);
      meta.appendChild(mv);
      card.appendChild(meta);
      card.onclick = () => {
        S.activeSlideIdx = idx;
        S.selectedElId = null;
        S.editingElId = null;
        if (S.sorterOpen) toggleSorter(false);
        renderAll();
      };
      list.appendChild(card);
    });
  }

  function renderSorterGrid() {
    const grid = byId('s7SorterGrid');
    const dk = activeDeck();
    if (!grid || !dk || !S.sorterOpen) return;
    grid.innerHTML = '';
    dk.slides.forEach((sl, idx) => {
      const card = document.createElement('div');
      card.className = 's7-thumb-card' + (idx === S.activeSlideIdx ? ' is-active' : '');
      card.appendChild(buildMiniPreviewNode(sl, 224));
      const bar = document.createElement('div');
      bar.className = 's7-thumb-meta';
      const _lbl = document.createElement('span');
      _lbl.textContent = 'Slide ' + (idx + 1) + ' (' + (sl.layout || 'blank') + ')';
      bar.appendChild(_lbl);
      const acts = document.createElement('div');
      acts.className = 'flex gap-1';
      const leftBtn = document.createElement('button');
      leftBtn.type = 'button'; leftBtn.className = 's7-btn'; leftBtn.textContent = '◀';
      leftBtn.onclick = (e) => { e.stopPropagation(); moveSlide(idx, -1); };
      const rightBtn = document.createElement('button');
      rightBtn.type = 'button'; rightBtn.className = 's7-btn'; rightBtn.textContent = '▶';
      rightBtn.onclick = (e) => { e.stopPropagation(); moveSlide(idx, 1); };
      acts.append(leftBtn, rightBtn);
      bar.appendChild(acts);
      card.appendChild(bar);
      card.onclick = () => {
        S.activeSlideIdx = idx;
        toggleSorter(false);
        renderAll();
      };
      grid.appendChild(card);
    });
  }

  function moveSlide(idx, delta) {
    const dk = activeDeck();
    if (!dk) return;
    const next = idx + delta;
    if (next < 0 || next >= dk.slides.length) return;
    pushUndo();
    const [moved] = dk.slides.splice(idx, 1);
    dk.slides.splice(next, 0, moved);
    S.activeSlideIdx = next;
    scheduleSave();
    renderAll();
  }

  function toggleSorter(forceState) {
    S.sorterOpen = typeof forceState === 'boolean' ? forceState : !S.sorterOpen;
    byId('s7StageWrap')?.classList.toggle('hidden', S.sorterOpen);
    byId('s7SorterGrid')?.classList.toggle('hidden', !S.sorterOpen);
    byId('s7SorterBtn')?.classList.toggle('is-active', S.sorterOpen);
    if (S.sorterOpen) renderSorterGrid();
    else updateStageScale();
  }

  function renderDeckSelector() {
    const sel = byId('s7DeckSelect');
    if (!sel) return;
    sel.innerHTML = '';
    S.decks.forEach((d) => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = d.title;
      if (d.id === S.activeDeckId) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function syncToolbarState() {
    const sl = activeSlide();
    const el = activeElement();
    byId('s7RevealToggleBtn')?.classList.toggle('is-active', !!(sl && sl.progressiveReveal));
    const notesIn = byId('s7NotesInput');
    if (notesIn && document.activeElement !== notesIn) notesIn.value = (sl && sl.notes) || '';

    const isTbl = !!(el && el.type === 'table');
    ['s7TblAddRowBtn', 's7TblAddColBtn', 's7TblDelRowBtn', 's7TblDelColBtn'].forEach((id) => {
      byId(id)?.classList.toggle('hidden', !isTbl);
    });

    if (el) {
      if (byId('s7FontFamily')) byId('s7FontFamily').value = el.fontFamily || 'Inter, sans-serif';
      if (byId('s7FontSize')) byId('s7FontSize').value = String(el.fontSize || 24);
      byId('s7BoldBtn')?.classList.toggle('is-active', !!el.bold);
      byId('s7ItalicBtn')?.classList.toggle('is-active', !!el.italic);
      byId('s7UnderlineBtn')?.classList.toggle('is-active', !!el.underline);
      if (byId('s7AlignSelect')) byId('s7AlignSelect').value = el.align || 'left';
      if (byId('s7TextColor') && /^#[0-9a-f]{6}$/i.test(el.color || '')) byId('s7TextColor').value = el.color;
      if (byId('s7FillColor') && /^#[0-9a-f]{6}$/i.test(el.fill || '')) byId('s7FillColor').value = el.fill;
      if (byId('s7StrokeColor') && /^#[0-9a-f]{6}$/i.test(el.stroke || '')) byId('s7StrokeColor').value = el.stroke;
    }
  }

  function renderAll() {
    renderDeckSelector();
    renderThumbRail();
    if (S.sorterOpen) renderSorterGrid();
    else renderStageOnly();
    syncToolbarState();
  }

  // ===== Present Mode (+ iPad/iOS CSS-Fixed Viewport Fallback) =====
  function countBulletsOnSlide(slide) {
    if (!slide) return 0;
    let count = 0;
    (slide.elements || []).forEach((el) => {
      if (el.type === 'text') {
        C.parseBulletLines(el.text).forEach((ln) => { if (ln.kind !== 'plain') count++; });
      }
    });
    return count;
  }

  function renderPresentSlide() {
    const dk = activeDeck();
    const host = byId('s7PresentStageHost');
    if (!dk || !host) return;
    const sl = dk.slides[S.present.slideIdx];
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    const scale = Math.min((vw - 24) / C.STAGE_W, (vh - 80) / C.STAGE_H);
    host.style.width = Math.round(C.STAGE_W * scale) + 'px';
    host.style.height = Math.round(C.STAGE_H * scale) + 'px';
    host.innerHTML = '';

    const stage = document.createElement('div');
    stage.className = 's7-stage';
    stage.style.transform = 'scale(' + scale + ')';
    stage.style.borderRadius = '6px';
    const revealLimit = (sl && sl.progressiveReveal) ? S.present.revealStep : Infinity;
    renderSlideDom(stage, sl, { interactive: false, revealLimit });
    const tr = sl && sl.transition && window.__sdsV6S12Engine
      ? window.__sdsV6S12Engine.normalizeTransition(sl.transition)
      : { type: 'none', duration: 400 };
    const trWrap = document.createElement('div');
    trWrap.style.cssText = 'width:100%;height:100%;position:relative;';
    if (tr.type !== 'none') {
      trWrap.classList.add('s12-tr-' + tr.type);
      trWrap.style.animationDuration = tr.duration + 'ms';
    }
    trWrap.appendChild(stage);
    host.appendChild(trWrap);
    window.__sdsV6S12?.broadcastPresenterState?.();

    const ctr = byId('s7PresCounter');
    if (ctr) ctr.textContent = (S.present.slideIdx + 1) + ' / ' + dk.slides.length;
    const nb = byId('s7PresentNotesBox');
    if (nb) {
      nb.textContent = (sl && sl.notes) ? sl.notes : '(No speaker notes on this slide)';
      nb.classList.toggle('hidden', !S.present.showNotes);
    }
  }

  function startPresentMode() {
    const dk = activeDeck();
    if (!dk || !dk.slides.length) return;
    S.present.active = true;
    S.present.slideIdx = S.activeSlideIdx;
    const sl = dk.slides[S.present.slideIdx];
    S.present.revealStep = (sl && sl.progressiveReveal) ? 1 : Infinity;
    S.present.showNotes = false;

    const ov = byId('s7PresentOverlay');
    if (ov) {
      ov.classList.remove('hidden');
      // Try Fullscreen API; silently keep CSS-fixed full-viewport overlay on iPad/iOS Safari
      if (ov.requestFullscreen) {
        try { ov.requestFullscreen().catch(() => {}); } catch (_) {}
      }
    }
    renderPresentSlide();
  }

  function exitPresentMode() {
    S.present.active = false;
    window.__sdsV6S12?.stopRehearsalTimer?.();
    byId('s7PresentOverlay')?.classList.add('hidden');
    if (document.fullscreenElement && document.exitFullscreen) {
      try { document.exitFullscreen().catch(() => {}); } catch (_) {}
    }
  }

  function presentJumpTo(idx) {
    const dk = activeDeck();
    if (!dk || !S.present.active) return;
    const clamped = Math.max(0, Math.min(dk.slides.length - 1, idx));
    window.__sdsV6S12?.recordSlideSplit?.(S.present.slideIdx);
    S.present.slideIdx = clamped;
    const sl = dk.slides[clamped];
    S.present.revealStep = (sl && sl.progressiveReveal) ? 1 : Infinity;
    renderPresentSlide();
  }

  function presentAdvance(dir) {
    const dk = activeDeck();
    if (!dk || !S.present.active) return;
    const sl = dk.slides[S.present.slideIdx];
    const totalBullets = countBulletsOnSlide(sl);

    if (dir > 0) {
      if (sl && sl.progressiveReveal && S.present.revealStep < totalBullets) {
        S.present.revealStep++;
        renderPresentSlide();
        return;
      }
      if (S.present.slideIdx < dk.slides.length - 1) {
        window.__sdsV6S12?.recordSlideSplit?.(S.present.slideIdx);
        S.present.slideIdx++;
        const nextSl = dk.slides[S.present.slideIdx];
        S.present.revealStep = (nextSl && nextSl.progressiveReveal) ? 1 : Infinity;
        renderPresentSlide();
      }
    } else {
      if (sl && sl.progressiveReveal && S.present.revealStep > 1 && totalBullets > 0) {
        S.present.revealStep--;
        renderPresentSlide();
        return;
      }
      if (S.present.slideIdx > 0) {
        window.__sdsV6S12?.recordSlideSplit?.(S.present.slideIdx);
        S.present.slideIdx--;
        const prevSl = dk.slides[S.present.slideIdx];
        S.present.revealStep = (prevSl && prevSl.progressiveReveal) ? Math.max(1, countBulletsOnSlide(prevSl)) : Infinity;
        renderPresentSlide();
      }
    }
  }

  // ===== Multi-Photo RAM-Safe Insert =====
  async function downscaleImageFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 1400;
          let w = img.naturalWidth || 800, h = img.naturalHeight || 600;
          const sc = Math.min(1, maxSide / Math.max(w, h));
          w = Math.max(1, Math.round(w * sc));
          h = Math.max(1, Math.round(h * sc));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const isPng = file.type === 'image/png';
          resolve({ dataUrl: cv.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.86), w, h });
        };
        img.onerror = () => resolve(null);
        img.src = reader.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  async function handleMultiPhotoUpload(files) {
    const sl = activeSlide();
    if (!sl || !files || !files.length) return;
    pushUndo();
    let offset = 0;
    for (const f of Array.from(files)) {
      const res = await downscaleImageFile(f);
      if (!res) continue;
      const _fitScale = Math.min(1, 520 / Math.max(1, res.w), 480 / Math.max(1, res.h));
      const boxW = Math.max(40, Math.round(res.w * _fitScale));
      const boxH = Math.max(40, Math.round(res.h * _fitScale));
      const el = C.createElement('image', {
        x: 120 + offset, y: 120 + offset, w: boxW, h: boxH,
        src: res.dataUrl, aspectRatio: res.w / Math.max(1, res.h),
      });
      sl.elements.push(el);
      S.selectedElId = el.id;
      offset = (offset + 36) % 180;
    }
    scheduleSave();
    renderAll();
    toast('Photo(s) added to slide');
  }

  // ===== Native .pptx Export & Import =====
  async function exportActiveDeckPptx() {
    const dk = activeDeck();
    if (!dk || typeof JSZip === 'undefined') { toast('JSZip unavailable'); return; }
    const exportDeck = window.__sdsV6S12?.prepareDeckForExport ? await window.__sdsV6S12.prepareDeckForExport(dk) : dk;
    const zip = new JSZip();
    const filesMap = P.buildPptxFilesMap(exportDeck);
    Object.keys(filesMap).forEach((path) => {
      const val = filesMap[path];
      if (val && typeof val === 'object' && val.base64) {
        zip.file(path, val.base64, { base64: true });
      } else {
        zip.file(path, val);
      }
    });
    const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    triggerDownload(blob, (dk.title || 'presentation').replace(/[^\w\- ]+/g, '_') + '.pptx');
    toast('Exported .pptx');
  }

  async function importPptxFile(file) {
    if (!file || typeof JSZip === 'undefined') return;
    if (file.size > 30 * 1024 * 1024) { toast('File exceeds 30 MB safety limit'); return; }
    try {
      const zip = await JSZip.loadAsync(file);
      const names = Object.keys(zip.files);
      if (names.length > 300) { toast('PPTX exceeds 300-entry safety cap'); return; }
      const xmlMap = {};
      let decodedBytes = 0;
      const MAX_BYTES = 60 * 1024 * 1024;

      const utf8Enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
      for (const name of names) {
        const entry = zip.files[name];
        if (entry.dir) continue;
        const normName = name.replace(/^\/+/, '').toLowerCase();
        if (/\.xml$|\.rels$/i.test(normName)) {
          const txt = await entry.async('string');
          decodedBytes += utf8Enc ? utf8Enc.encode(txt).byteLength : txt.length * 2;
          if (decodedBytes > MAX_BYTES) throw new Error('PPTX decoded size limit exceeded');
          xmlMap[normName] = txt;
        } else if (/^ppt\/media\/.*\.(png|jpe?g|webp)$/i.test(normName)) {
          const u8 = await entry.async('uint8array');
          decodedBytes += u8.byteLength;
          if (decodedBytes > MAX_BYTES) throw new Error('PPTX decoded size limit exceeded');
          const b64 = await entry.async('base64');
          const ext = normName.split('.').pop();
          const mime = ext === 'png' ? 'image/png' : (ext === 'webp' ? 'image/webp' : 'image/jpeg');
          xmlMap['__media__:' + normName] = 'data:' + mime + ';base64,' + b64;
        }
      }

      const deck = P.parsePptxXmlMapToDeck(xmlMap, file.name);
      if (window.__sdsV6S12Engine && typeof window.__sdsV6S12Engine.enhancePptxDeckImport === 'function') {
        window.__sdsV6S12Engine.enhancePptxDeckImport(deck, xmlMap);
      }
      S.decks.unshift(deck);
      S.activeDeckId = deck.id;
      S.activeSlideIdx = 0;
      S.selectedElId = null;
      await dbPut(deck);
      renderAll();
      toast('Imported ' + deck.slides.length + ' slide(s) from .pptx');
    } catch (err) {
      toast('PPTX import failed: ' + (err && err.message ? err.message : 'invalid file'));
    }
  }

  // ===== Cross-Suite Bridges =====
  async function exportSlidesToPdfStudio() {
    const dk = activeDeck();
    if (!dk) return;
    try {
      const bytes = await PDF.buildSlidesPdfBytes(dk);
      if (window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === 'function') {
        const fname = (dk.title || 'Presentation').replace(/[^\w\- ]+/g, '_') + '.pdf';
        const pdfFile = new File([bytes], fname, { type: 'application/pdf' });
        await window.__studioBridge.addUploadedPdfFiles([pdfFile], true);
        window.__sdsV6S3?.setWorkspaceMode('pdf');
        toast('Opened Slides PDF in PDF Studio');
      } else {
        triggerDownload(new Blob([bytes], { type: 'application/pdf' }), (dk.title || 'slides') + '.pdf');
      }
    } catch (err) {
      toast('Slides → PDF failed: ' + err.message);
    }
  }

  function importWordOutlineToSlides() {
    const ed = byId('s3WordEditor');
    const html = ed ? ed.innerHTML : '';
    const ws = window.__sdsWordState;
    const activeDoc = ws && Array.isArray(ws.docs) ? ws.docs.find((d) => d.id === ws.activeDocId) : null;
    const title = (activeDoc && activeDoc.title) ? activeDoc.title : 'Word Outline Deck';
    if (!html || !html.replace(/<[^>]+>/g, '').trim()) {
      toast('Open or write a Word document first');
      return;
    }
    const deck = C.wordHtmlToSlides(html, title, 'academic_blue');
    S.decks.unshift(deck);
    S.activeDeckId = deck.id;
    S.activeSlideIdx = 0;
    S.selectedElId = null;
    dbPut(deck);
    window.__sdsV6S3?.setWorkspaceMode('slides');
    renderAll();
    toast('Created ' + deck.slides.length + ' slides from Word outline');
  }

  function getActiveExcelMatrix() {
    const s5 = window.__sdsV6S5;
    const s6 = window.__sdsV6S6;
    if (!s5) return null;
    const st = s5.getState();
    const sh = s5.activeSheet();
    if (!sh) return null;
    const comp = (st.computed && st.computed[sh.id]) || {};
    const fmt = (val, sheet, key) => {
      if (s6 && typeof s6.formatNumberWithStyle === 'function' && sheet.styles && sheet.styles[key]) {
        return s6.formatNumberWithStyle(val, sheet.styles[key]);
      }
      return s5.formatDisplayVal ? s5.formatDisplayVal(val) : String(val == null ? '' : val);
    };
    const matrix = C.sheetSelectionToMatrix(sh, st.sel || { r1: 0, c1: 0, r2: 4, c2: 3 }, comp, fmt);
    const hasData = matrix.some((row) => row.some((c) => String(c || '').trim() !== ''));
    return hasData ? { matrix, name: sh.name || 'Sheet1' } : null;
  }

  function pushExcelToSlides() {
    const payload = getActiveExcelMatrix();
    if (!payload) { toast('Select non-empty cells in Spreadsheet Studio first'); return; }
    window.__sdsV6S3?.setWorkspaceMode('slides');
    initSlidesOnce().then(() => {
      const dk = activeDeck();
      if (!dk) return;
      pushUndo();
      const sl = C.createSlide('title_content', dk.themeKey);
      sl.elements = [
        sl.elements[0],
        C.createElement('table', { x: 70, y: 145, w: 1140, h: 480, rows: payload.matrix }),
      ];
      sl.elements[0].text = 'Spreadsheet Data: ' + payload.name;
      dk.slides.push(sl);
      S.activeSlideIdx = dk.slides.length - 1;
      S.selectedElId = sl.elements[1].id;
      scheduleSave();
      renderAll();
      toast('Excel selection added as new Slide table');
    });
  }

  async function pushExcelToWord() {
    const payload = getActiveExcelMatrix();
    if (!payload) { toast('Select non-empty cells in Spreadsheet Studio first'); return; }
    window.__sdsV6S3?.setWorkspaceMode('word');
    if (window.__sdsV6S3 && typeof window.__sdsV6S3.initWordOnce === 'function') {
      await window.__sdsV6S3.initWordOnce();
    }
    const ed = byId('s3WordEditor');
    if (!ed) return;
    const tblHtml = (window.__sdsV6S4 && typeof window.__sdsV6S4.buildHtmlTableFromMatrix === 'function')
      ? window.__sdsV6S4.buildHtmlTableFromMatrix(payload.matrix)
      : ('<table><tbody>' + payload.matrix.map((r) => '<tr>' + r.map((c) => '<td>' + P.xmlEsc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
    ed.insertAdjacentHTML('beforeend', '<h3>' + P.xmlEsc(payload.name) + '</h3>' + tblHtml + '<p><br></p>');
    window.__sdsV6S3?.flushSave?.();
    toast('Excel table inserted into Word document');
  }

  // ===== Combined Cross-Suite Binder PDF =====
  function renderBinderModal() {
    const list = byId('s7BinderList');
    if (!list) return;
    list.innerHTML = '';
    S.binderOrder.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50';
      const left = document.createElement('label');
      left.className = 'inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer';
      const chk = document.createElement('input');
      chk.type = 'checkbox'; chk.checked = item.enabled;
      chk.onchange = () => { item.enabled = chk.checked; };
      left.append(chk, document.createTextNode(item.label));

      const right = document.createElement('div');
      right.className = 'flex gap-1';
      const up = document.createElement('button');
      up.type = 'button'; up.className = 's7-btn'; up.textContent = '▲';
      up.onclick = () => {
        if (idx === 0) return;
        const [m] = S.binderOrder.splice(idx, 1);
        S.binderOrder.splice(idx - 1, 0, m);
        renderBinderModal();
      };
      const dn = document.createElement('button');
      dn.type = 'button'; dn.className = 's7-btn'; dn.textContent = '▼';
      dn.onclick = () => {
        if (idx >= S.binderOrder.length - 1) return;
        const [m] = S.binderOrder.splice(idx, 1);
        S.binderOrder.splice(idx + 1, 0, m);
        renderBinderModal();
      };
      right.append(up, dn);
      row.append(left, right);
      list.appendChild(row);
    });
  }

  async function buildAndOpenBinderPdf() {
    const sections = [];
    for (const item of S.binderOrder) {
      if (!item.enabled) continue;
      if (item.id === 'pdf' && window.__studioBridge?.state?.uploadedFiles?.length) {
        const br = window.__studioBridge;
        const activeEntry = br.state.uploadedFiles.find((f) => f.id === br.state.activeFileId) || br.state.uploadedFiles[0];
        if (activeEntry) {
          const bytes = await br.buildBytesForUploadedEntry(activeEntry);
          if (bytes && bytes.length) sections.push({ label: activeEntry.name || 'PDF Document', bytes });
        }
      } else if (item.id === 'word') {
        const ed = byId('s3WordEditor');
        const txt = ed ? (ed.innerText || '').trim() : '';
        if (txt) {
          const ws = window.__sdsWordState;
          const activeDoc = ws && Array.isArray(ws.docs) ? ws.docs.find((d) => d.id === ws.activeDocId) : null;
          const title = (activeDoc && activeDoc.title) ? activeDoc.title : 'Word Document';
          const bytes = await PDF.buildQuickTextPdfBytes(title, txt);
          sections.push({ label: title, bytes });
        }
      } else if (item.id === 'sheet' && window.__sdsV6S5) {
        const s5 = window.__sdsV6S5;
        const sh = s5.activeSheet();
        if (sh && sh.cells && Object.keys(sh.cells).length) {
          const comp = (s5.getState().computed && s5.getState().computed[sh.id]) || {};
          const sortedKeys = Object.keys(sh.cells).sort((a, b) => {
            const [r1, c1] = a.split(',').map(Number);
            const [r2, c2] = b.split(',').map(Number);
            return (r1 - r2) || (c1 - c2);
          });
          const lines = sortedKeys.slice(0, 120).map((k) => {
            const [r, c] = k.split(',').map(Number);
            const ref = s5.colIndexToLabel(c) + (r + 1);
            const val = (k in comp) ? comp[k] : sh.cells[k];
            return ref + ': ' + (val == null ? '' : String(val));
          });
          const bytes = await PDF.buildQuickTextPdfBytes('Spreadsheet: ' + (sh.name || 'Sheet1'), lines.join('\n'));
          sections.push({ label: 'Spreadsheet (' + (sh.name || 'Sheet1') + ')', bytes });
        }
      } else if (item.id === 'slides') {
        const dk = activeDeck();
        if (dk && dk.slides.length) {
          const bytes = await PDF.buildSlidesPdfBytes(dk);
          sections.push({ label: dk.title || 'Presentation', bytes });
        }
      }
    }

    if (!sections.length) {
      toast('No active content found in selected binder sources');
      return;
    }

    try {
      const title = byId('s7BinderTitleInput')?.value || 'SDS Cross-Suite Binder';
      const dividers = !!byId('s7BinderDividersChk')?.checked;
      const failedOut = [];
      const merged = await PDF.buildCrossSuiteBinderPdfBytes(sections, { title, dividers, failedOut });
      byId('s7BinderModal')?.classList.add('hidden');
      const warnMsg = failedOut.length ? (' (skipped: ' + failedOut.join(', ') + ')') : '';
      if (window.__studioBridge?.addUploadedPdfFiles) {
        const fname = title.replace(/[^\w\- ]+/g, '_') + '.pdf';
        const pdfFile = new File([merged], fname, { type: 'application/pdf' });
        await window.__studioBridge.addUploadedPdfFiles([pdfFile], true);
        window.__sdsV6S3?.setWorkspaceMode('pdf');
        toast('Combined Binder PDF opened (' + (sections.length - failedOut.length) + ' sections)' + warnMsg);
      } else {
        triggerDownload(new Blob([merged], { type: 'application/pdf' }), 'SDS_Binder.pdf');
      }
    } catch (err) {
      toast('Binder build failed: ' + err.message);
    }
  }

  // ===== Initialization & Event Wiring =====
  async function initSlidesOnce() {
    if (!S.initialized) {
      S.initialized = true;
      const saved = await dbGetAll();
      if (saved.length) {
        S.decks = saved.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      } else {
        const starter = C.createDeckFromTemplate('pitch', 'Untitled Deck');
        S.decks = [starter];
        await dbPut(starter);
      }
      S.activeDeckId = S.decks[0].id;
      S.activeSlideIdx = 0;
    }
    renderAll();
  }

  // Mode switcher button
  bind('s7ModeSlidesBtn', () => window.__sdsV6S3?.setWorkspaceMode('slides'));

  // Deck & Slide actions
  if (byId('s7DeckSelect')) byId('s7DeckSelect').addEventListener('change', (e) => {
    S.activeDeckId = e.target.value;
    S.activeSlideIdx = 0; S.selectedElId = null; S.editingElId = null;
    S.undoStack = []; S.redoStack = [];
    renderAll();
  });
  bind('s7NewDeckBtn', () => byId('s7NewDeckModal')?.classList.remove('hidden'));
  bind('s7NewDeckCloseBtn', () => byId('s7NewDeckModal')?.classList.add('hidden'));
  document.querySelectorAll('[data-s7-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const title = byId('s7NewDeckTitle')?.value || 'Untitled Deck';
      const deck = C.createDeckFromTemplate(btn.dataset.s7Tpl, title);
      S.decks.unshift(deck);
      S.activeDeckId = deck.id;
      S.activeSlideIdx = 0; S.selectedElId = null; S.undoStack = []; S.redoStack = [];
      dbPut(deck);
      byId('s7NewDeckModal')?.classList.add('hidden');
      renderAll();
    });
  });

  bind('s7UndoBtn', doUndo);
  bind('s7RedoBtn', doRedo);

  bind('s7AddSlideBtn', () => {
    const dk = activeDeck(); if (!dk) return;
    pushUndo();
    const sl = C.createSlide('title_content', dk.themeKey);
    dk.slides.splice(S.activeSlideIdx + 1, 0, sl);
    S.activeSlideIdx++;
    S.selectedElId = null;
    scheduleSave(); renderAll();
  });

  bind('s7RailDupBtn', () => {
    const dk = activeDeck(), sl = activeSlide(); if (!dk || !sl) return;
    pushUndo();
    const copy = deepClone(sl);
    copy.id = C.makeId('sl');
    (copy.elements || []).forEach((e) => { e.id = C.makeId('el'); });
    dk.slides.splice(S.activeSlideIdx + 1, 0, copy);
    S.activeSlideIdx++;
    scheduleSave(); renderAll();
  });

  bind('s7RailDelBtn', () => {
    const dk = activeDeck(); if (!dk || dk.slides.length <= 1) { toast('Deck must have at least 1 slide'); return; }
    pushUndo();
    dk.slides.splice(S.activeSlideIdx, 1);
    S.activeSlideIdx = Math.max(0, S.activeSlideIdx - 1);
    S.selectedElId = null;
    scheduleSave(); renderAll();
  });

  bind('s7LayoutBtn', () => byId('s7LayoutModal')?.classList.remove('hidden'));
  bind('s7LayoutCloseBtn', () => byId('s7LayoutModal')?.classList.add('hidden'));
  document.querySelectorAll('[data-s7-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dk = activeDeck(), sl = activeSlide(); if (!dk || !sl) return;
      pushUndo();
      C.switchSlideLayout(sl, btn.dataset.s7Layout, dk.themeKey);
      S.selectedElId = null;
      byId('s7LayoutModal')?.classList.add('hidden');
      scheduleSave(); renderAll();
    });
  });

  bind('s7ThemeBtn', () => byId('s7ThemeModal')?.classList.remove('hidden'));
  bind('s7ThemeCloseBtn', () => byId('s7ThemeModal')?.classList.add('hidden'));
  document.querySelectorAll('[data-s7-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dk = activeDeck(); if (!dk) return;
      const theme = C.THEMES[btn.dataset.s7Theme]; if (!theme) return;
      pushUndo();
      dk.themeKey = btn.dataset.s7Theme;
      dk.slides.forEach((sl) => {
        sl.bg = theme.bg;
        (sl.elements || []).forEach((el) => {
          if (el.type === 'text') el.color = el.role === 'title' ? theme.titleColor : theme.textColor;
          if (el.role === 'accent') el.fill = theme.accent;
        });
      });
      byId('s7ThemeModal')?.classList.add('hidden');
      scheduleSave(); renderAll();
    });
  });
  bind('s7ApplyBgSlideBtn', () => {
    const sl = activeSlide(); if (!sl) return;
    pushUndo();
    sl.bg = byId('s7BgColorInput')?.value || '#ffffff';
    byId('s7ThemeModal')?.classList.add('hidden');
    scheduleSave(); renderAll();
  });
  bind('s7ApplyBgAllBtn', () => {
    const dk = activeDeck(); if (!dk) return;
    const col = byId('s7BgColorInput')?.value || '#ffffff';
    pushUndo();
    dk.slides.forEach((sl) => { sl.bg = col; });
    byId('s7ThemeModal')?.classList.add('hidden');
    scheduleSave(); renderAll();
  });

  bind('s7SorterBtn', () => toggleSorter());

  // Element insertion
  bind('s7AddTextBtn', () => {
    const dk = activeDeck(), sl = activeSlide(); if (!dk || !sl) return;
    const t = C.THEMES[dk.themeKey] || C.THEMES.clean_light;
    pushUndo();
    const el = C.createElement('text', { x: 160, y: 180, w: 520, h: 120, color: t.textColor, text: 'Double-tap to edit text' });
    sl.elements.push(el);
    S.selectedElId = el.id;
    S.selectedElIds = [el.id];
    S.editingElId = null;
    scheduleSave(); renderAll();
  });

  if (byId('s7ShapeSelect')) byId('s7ShapeSelect').addEventListener('change', (e) => {
    const kind = e.target.value; e.target.value = '';
    const sl = activeSlide(); if (!sl || !kind) return;
    pushUndo();
    const el = C.createElement('shape', {
      shapeKind: kind, x: 380, y: 220, w: kind === 'line' ? 320 : 240, h: kind === 'line' ? 24 : 140,
      fill: kind === 'line' ? 'transparent' : '#4f46e5',
      stroke: '#312e81', color: '#ffffff', text: kind === 'line' ? '' : '',
    });
    sl.elements.push(el);
    S.selectedElId = el.id;
    scheduleSave(); renderAll();
  });

  bind('s7AddTableBtn', () => byId('s7TableModal')?.classList.remove('hidden'));
  bind('s7TableCloseBtn', () => byId('s7TableModal')?.classList.add('hidden'));
  bind('s7TableInsertConfirmBtn', () => {
    const sl = activeSlide(); if (!sl) return;
    const r = Math.max(1, Math.min(15, Number(byId('s7TableRows')?.value) || 3));
    const c = Math.max(1, Math.min(10, Number(byId('s7TableCols')?.value) || 3));
    const rows = Array.from({ length: r }, (_, ri) => Array.from({ length: c }, (_, ci) => ri === 0 ? ('Header ' + (ci + 1)) : ''));
    pushUndo();
    const el = C.createElement('table', { x: 120, y: 160, w: 1040, h: Math.min(480, r * 64), rows });
    sl.elements.push(el);
    S.selectedElId = el.id;
    byId('s7TableModal')?.classList.add('hidden');
    scheduleSave(); renderAll();
  });

  bind('s7AddPhotoBtn', () => byId('s7PhotoInput')?.click());
  if (byId('s7PhotoInput')) byId('s7PhotoInput').addEventListener('change', (e) => {
    const files = e.target.files;
    if (files && files.length) handleMultiPhotoUpload(files);
    e.target.value = '';
  });

  // Snap, Format Painter, Progressive Reveal
  bind('s7SnapToggleBtn', () => {
    S.snapEnabled = !S.snapEnabled;
    byId('s7SnapToggleBtn')?.classList.toggle('is-active', S.snapEnabled);
  });
  bind('s7FormatPainterBtn', () => {
    if (S.formatPainterStyle) {
      S.formatPainterStyle = null;
      byId('s7FormatPainterBtn')?.classList.remove('is-active');
      return;
    }
    const el = activeElement();
    if (!el) { toast('Select a source element first'); return; }
    S.formatPainterStyle = {
      sourceType: el.type,
      fontFamily: el.fontFamily, fontSize: el.fontSize, bold: el.bold, italic: el.italic,
      underline: el.underline, align: el.align, color: el.color, fill: el.fill, stroke: el.stroke, strokeWidth: el.strokeWidth,
    };
    byId('s7FormatPainterBtn')?.classList.add('is-active');
    toast('Format copied — click another element to apply');
  });
  bind('s7RevealToggleBtn', () => {
    const sl = activeSlide(); if (!sl) return;
    pushUndo();
    sl.progressiveReveal = !sl.progressiveReveal;
    scheduleSave(); syncToolbarState();
    toast(sl.progressiveReveal ? 'Progressive bullet reveal ON for this slide' : 'Progressive bullet reveal OFF');
  });

  // Formatting ribbon bindings
  const mutateSel = (fn) => {
    const el = activeElement(); if (!el) return;
    if (el.locked) { toast('Element is locked (Ctrl+L to unlock)'); return; }
    pushUndo(); fn(el); scheduleSave(); renderAll();
  };
  if (byId('s7FontFamily')) byId('s7FontFamily').addEventListener('change', (e) => mutateSel((el) => { el.fontFamily = e.target.value; }));
  if (byId('s7FontSize')) byId('s7FontSize').addEventListener('change', (e) => mutateSel((el) => { el.fontSize = Number(e.target.value) || 24; }));
  bind('s7BoldBtn', () => mutateSel((el) => { el.bold = !el.bold; }));
  bind('s7ItalicBtn', () => mutateSel((el) => { el.italic = !el.italic; }));
  bind('s7UnderlineBtn', () => mutateSel((el) => { el.underline = !el.underline; }));
  bind('s7BulletBtn', () => mutateSel((el) => { el.text = C.toggleListPrefix(el.text, 'bullet'); }));
  bind('s7NumListBtn', () => mutateSel((el) => { el.text = C.toggleListPrefix(el.text, 'number'); }));
  if (byId('s7AlignSelect')) byId('s7AlignSelect').addEventListener('change', (e) => mutateSel((el) => { el.align = e.target.value; }));
  if (byId('s7TextColor')) byId('s7TextColor').addEventListener('input', (e) => mutateSel((el) => { el.color = e.target.value; }));
  if (byId('s7FillColor')) byId('s7FillColor').addEventListener('input', (e) => mutateSel((el) => { el.fill = e.target.value; }));
  if (byId('s7StrokeColor')) byId('s7StrokeColor').addEventListener('input', (e) => mutateSel((el) => { el.stroke = e.target.value; }));

  bind('s7BringFrontBtn', () => {
    const sl = activeSlide(), el = activeElement(); if (!sl || !el) return;
    if (el.locked) { toast('Element is locked'); return; }
    pushUndo();
    sl.elements = sl.elements.filter((x) => x.id !== el.id);
    sl.elements.push(el);
    scheduleSave(); renderAll();
  });
  bind('s7SendBackBtn', () => {
    const sl = activeSlide(), el = activeElement(); if (!sl || !el) return;
    if (el.locked) { toast('Element is locked'); return; }
    pushUndo();
    sl.elements = sl.elements.filter((x) => x.id !== el.id);
    sl.elements.unshift(el);
    scheduleSave(); renderAll();
  });
  bind('s7DupElBtn', () => {
    const sl = activeSlide(), el = activeElement(); if (!sl || !el) return;
    pushUndo();
    const copy = deepClone(el);
    delete copy.locked; delete copy.groupId;
    copy.id = C.makeId('el'); copy.x += 24; copy.y += 24;
    sl.elements.push(copy);
    S.selectedElId = copy.id;
    scheduleSave(); renderAll();
  });
  bind('s7DelElBtn', () => {
    const sl = activeSlide(); if (!sl || !S.selectedElId) return;
    const ids = new Set(Array.isArray(S.selectedElIds) && S.selectedElIds.length ? S.selectedElIds : [S.selectedElId]);
    const targets = sl.elements.filter((x) => ids.has(x.id));
    if (targets.length && targets.every((x) => x.locked)) { toast('Selected element(s) are locked'); return; }
    pushUndo();
    sl.elements = sl.elements.filter((x) => !(ids.has(x.id) && !x.locked));
    S.selectedElId = null; S.selectedElIds = []; S.editingElId = null;
    scheduleSave(); renderAll();
  });

  // Table row/col controls
  bind('s7TblAddRowBtn', () => mutateSel((el) => {
    if (el.type === 'table' && el.rows.length) el.rows.push(Array(el.rows[0].length).fill(''));
  }));
  bind('s7TblAddColBtn', () => mutateSel((el) => {
    if (el.type === 'table' && el.rows.length) el.rows.forEach((r, i) => r.push(i === 0 ? 'Col' : ''));
  }));
  bind('s7TblDelRowBtn', () => mutateSel((el) => {
    if (el.type === 'table' && el.rows.length > 1) el.rows.pop();
  }));
  bind('s7TblDelColBtn', () => mutateSel((el) => {
    if (el.type === 'table' && el.rows.length && el.rows[0].length > 1) el.rows.forEach((r) => r.pop());
  }));

  // Zoom controls
  bind('s7ZoomOutBtn', () => { S.zoomMode = Math.max(0.25, Math.round((S.stageScale - 0.1) * 100) / 100); updateStageScale(); });
  bind('s7ZoomInBtn', () => { S.zoomMode = Math.min(1.6, Math.round((S.stageScale + 0.1) * 100) / 100); updateStageScale(); });
  if (byId('s7ZoomLabel')) byId('s7ZoomLabel').addEventListener('click', () => { S.zoomMode = 'fit'; updateStageScale(); });

  // Speaker Notes drawer
  bind('s7NotesToggleBtn', () => {
    const dr = byId('s7NotesDrawer'), btn = byId('s7NotesToggleBtn');
    if (!dr || !btn) return;
    dr.classList.toggle('is-collapsed');
    btn.textContent = dr.classList.contains('is-collapsed') ? 'Show' : 'Hide';
    updateStageScale();
  });
  if (byId('s7NotesInput')) {
    let notesUndo = false;
    byId('s7NotesInput').addEventListener('focus', () => { notesUndo = false; });
    byId('s7NotesInput').addEventListener('input', (e) => {
      const sl = activeSlide(); if (!sl) return;
      if (!notesUndo) { pushUndo(); notesUndo = true; }
      sl.notes = e.target.value;
      scheduleSave();
    });
  }

  // Stage background deselect (mouse + touch)
  if (byId('s7Stage')) byId('s7Stage').addEventListener('pointerdown', (ev) => {
    if (ev.isPrimary === false) return;
    if (ev.target === byId('s7Stage')) {
      S.selectedElId = null; S.editingElId = null;
      renderStageOnly(); syncToolbarState();
    }
  });

  // Cross-Slide Find & Replace
  bind('s7FindBtn', () => { byId('s7FindModal')?.classList.remove('hidden'); byId('s7FindInput')?.focus(); });
  bind('s7FindCloseBtn', () => byId('s7FindModal')?.classList.add('hidden'));
  bind('s7FindNextBtn', () => {
    const dk = activeDeck();
    const q = byId('s7FindInput')?.value || '';
    const mc = !!byId('s7FindCaseChk')?.checked;
    S.findMatches = C.findMatchesAcrossSlides(dk, q, mc);
    const st = byId('s7FindStatus');
    if (!S.findMatches.length) { if (st) st.textContent = 'No matches found.'; return; }
    S.findCursor = (S.findCursor + 1) % S.findMatches.length;
    const hit = S.findMatches[S.findCursor];
    S.activeSlideIdx = hit.slideIdx;
    S.selectedElId = hit.elId;
    renderAll();
    if (st) st.textContent = 'Match ' + (S.findCursor + 1) + ' of ' + S.findMatches.length + ' (Slide ' + (hit.slideIdx + 1) + ')';
  });
  bind('s7ReplaceOneBtn', () => {
    const dk = activeDeck();
    const q = byId('s7FindInput')?.value || '';
    const rep = byId('s7ReplaceInput')?.value || '';
    const mc = !!byId('s7FindCaseChk')?.checked;
    if (!q || !dk) return;
    S.findMatches = C.findMatchesAcrossSlides(dk, q, mc);
    if (!S.findMatches.length) { if (byId('s7FindStatus')) byId('s7FindStatus').textContent = 'No matches.'; return; }
    const hit = S.findMatches[Math.max(0, S.findCursor) % S.findMatches.length];
    const sl = dk.slides[hit.slideIdx];
    const rx = new RegExp(C.escapeRegExp(q), mc ? '' : 'i');
    pushUndo();
    if (hit.kind === 'notes') sl.notes = sl.notes.replace(rx, () => rep);
    else {
      const el = sl.elements.find((e) => e.id === hit.elId);
      if (el && hit.kind === 'element') el.text = el.text.replace(rx, () => rep);
      else if (el && hit.kind === 'table') el.rows[hit.r][hit.c] = String(el.rows[hit.r][hit.c] || '').replace(rx, () => rep);
    }
    scheduleSave(); renderAll();
    if (byId('s7FindStatus')) byId('s7FindStatus').textContent = 'Replaced 1 occurrence on Slide ' + (hit.slideIdx + 1);
  });
  bind('s7ReplaceAllBtn', () => {
    const dk = activeDeck();
    const q = byId('s7FindInput')?.value || '';
    const rep = byId('s7ReplaceInput')?.value || '';
    const mc = !!byId('s7FindCaseChk')?.checked;
    if (!q || !dk) return;
    pushUndo();
    const n = C.replaceAllInDeck(dk, q, rep, mc);
    scheduleSave(); renderAll();
    if (byId('s7FindStatus')) byId('s7FindStatus').textContent = 'Replaced ' + n + ' occurrence(s) across deck.';
  });

  // Present Mode bindings + touch swipe
  bind('s7PresentBtn', startPresentMode);
  bind('s7PresPrevBtn', () => presentAdvance(-1));
  bind('s7PresNextBtn', () => presentAdvance(1));
  bind('s7PresExitBtn', exitPresentMode);
  bind('s7PresNotesBtn', () => { S.present.showNotes = !S.present.showNotes; renderPresentSlide(); });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && S.present.active) exitPresentMode();
  });
  if (byId('s7PresentOverlay')) {
    byId('s7PresentOverlay').addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) S.present.touchStartX = e.touches[0].clientX;
    }, { passive: true });
    byId('s7PresentOverlay').addEventListener('touchend', (e) => {
      if (e.target && e.target.closest && e.target.closest('.s7-present-hud')) return;
      if (e.changedTouches && e.changedTouches[0]) {
        const dx = e.changedTouches[0].clientX - S.present.touchStartX;
        if (Math.abs(dx) > 45) presentAdvance(dx < 0 ? 1 : -1);
        else if (Math.abs(dx) <= 10) presentAdvance(1);
      }
    }, { passive: true });
  }

  // Import / Export & Cross-Suite Bridges
  bind('s7ImportPptxBtn', () => byId('s7ImportPptxInput')?.click());
  if (byId('s7ImportPptxInput')) byId('s7ImportPptxInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (f) importPptxFile(f);
  });
  bind('s7ExportPptxBtn', exportActiveDeckPptx);
  bind('s7SlidesToPdfBtn', exportSlidesToPdfStudio);
  bind('s7WordToSlidesBtn', importWordOutlineToSlides);
  bind('s7ExcelToSlidesBtn', pushExcelToSlides);
  bind('s7ExcelToWordBtn', pushExcelToWord);
  bind('s7BinderBtn', () => { renderBinderModal(); byId('s7BinderModal')?.classList.remove('hidden'); });
  bind('s7BinderCloseBtn', () => byId('s7BinderModal')?.classList.add('hidden'));
  bind('s7BinderBuildBtn', buildAndOpenBinderPdf);

  // Keyboard shortcuts (only active in Slides mode or Present Mode)
  window.addEventListener('keydown', (e) => {
    if (S.present.active) {
      if (e.key === 'Escape') { e.preventDefault(); exitPresentMode(); }
      else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); presentAdvance(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); presentAdvance(-1); }
      return;
    }
    if (!document.body.classList.contains('s7-slides-mode')) return;
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    const isInput = tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable);
    if (isInput) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); byId('s7DupElBtn')?.click(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); byId('s7FindBtn')?.click(); }
    else if (e.key === 'F5') { e.preventDefault(); startPresentMode(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (S.selectedElId) { e.preventDefault(); byId('s7DelElBtn')?.click(); }
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && S.selectedElId) {
      const sl = activeSlide();
      const ids = (Array.isArray(S.selectedElIds) && S.selectedElIds.length) ? S.selectedElIds : [S.selectedElId];
      const targets = sl ? (sl.elements || []).filter((it) => ids.includes(it.id) && !it.locked) : [];
      if (!targets.length) { toast('Element is locked'); return; }
      e.preventDefault();
      pushUndo();
      const step = e.shiftKey ? 10 : 1;
      targets.forEach((it) => {
        if (e.key === 'ArrowUp') it.y -= step;
        if (e.key === 'ArrowDown') it.y += step;
        if (e.key === 'ArrowLeft') it.x -= step;
        if (e.key === 'ArrowRight') it.x += step;
      });
      scheduleSave(); renderStageOnly();
    }
  });

  window.addEventListener('resize', () => {
    if (S.present.active) renderPresentSlide();
    else if (document.body.classList.contains('s7-slides-mode')) updateStageScale();
  });

  // Register 6 Ctrl+K Palette Commands
  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Slides: New Presentation Deck', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); byId('s7NewDeckBtn')?.click(); } },
    { label: 'Slides: Present Slides (Fullscreen / iPad)', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); initSlidesOnce().then(startPresentMode); } },
    { label: 'Slides: Export Presentation as .pptx', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); initSlidesOnce().then(exportActiveDeckPptx); } },
    { label: 'Word → Convert Active Outline to Slides', run: importWordOutlineToSlides },
    { label: 'Excel → Send Selection to New Slide Table', run: pushExcelToSlides },
    { label: 'Cross-Suite: Build Combined Binder PDF', run: () => { renderBinderModal(); byId('s7BinderModal')?.classList.remove('hidden'); } },
  ]);

  window.__sdsV6S7 = {
    version: 'v6.0-S7-B7+S12',
    initSlidesOnce,
    getState: () => S,
    activeDeck,
    activeSlide,
    renderAll,
    pushUndo,
    scheduleSave,
    startPresentMode,
    exitPresentMode,
    presentAdvance,
    presentJumpTo,
    exportActiveDeckPptx,
    exportSlidesToPdfStudio,
    importWordOutlineToSlides,
    pushExcelToSlides,
    pushExcelToWord,
    core: C,
    pptx: P,
    pdf: PDF,
  };
})();
;

/* --- [block 21] id="s12SlidesPolishScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6 — Sprint S12: PowerPoint Polish, Presenter & Suite Engine
 * Pure logic module (DOM-independent, 100% Node V8 testable)
 * ========================================================================= */
(function (root) {
  'use strict';

  const STAGE_W = 1280;
  const STAGE_H = 720;

  // ---------- 1. Color & WCAG Contrast Engine ----------
  function normalizeHex(hex) {
    if (typeof hex !== 'string') return null;
    const s = hex.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
      return '#' + s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    }
    if (/^[0-9a-fA-F]{6}$/.test(s)) return '#' + s.toLowerCase();
    return null;
  }

  function hexToRgb(hex) {
    const h = normalizeHex(hex);
    if (!h) return null;
    const n = parseInt(h.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
    return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function parseCssColorToRgb(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') return null;
    const s = colorStr.trim();
    if (s.startsWith('#')) return hexToRgb(s);
    const m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return { r: +m[1], g: +m[2], b: +m[3] };
    // Extract first hex from linear-gradient if background is a gradient
    const gm = s.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
    if (gm) return hexToRgb('#' + gm[1]);
    return null;
  }

  function relativeLuminance(rgb) {
    if (!rgb) return 1;
    const chan = [rgb.r, rgb.g, rgb.b].map((v) => {
      const c = Math.max(0, Math.min(255, v)) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  }

  function contrastRatio(fgColor, bgColor) {
    const fg = typeof fgColor === 'object' ? fgColor : parseCssColorToRgb(fgColor);
    const bg = typeof bgColor === 'object' ? bgColor : parseCssColorToRgb(bgColor);
    if (!fg || !bg) return 1;
    const l1 = relativeLuminance(fg);
    const l2 = relativeLuminance(bg);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
  }

  function evaluateWcagContrast(fgColor, bgColor, fontSizePx, bold) {
    const ratio = contrastRatio(fgColor, bgColor);
    const sz = Number(fontSizePx) || 18;
    const isLargeText = sz >= 24 || (!!bold && sz >= 18.66);
    const aaThreshold = isLargeText ? 3.0 : 4.5;
    const aaaThreshold = isLargeText ? 4.5 : 7.0;
    const passAA = ratio >= aaThreshold;
    const passAAA = ratio >= aaaThreshold;
    // Suggest highest-contrast standard foreground (#0f172a vs #ffffff)
    const darkRatio = contrastRatio('#0f172a', bgColor);
    const lightRatio = contrastRatio('#ffffff', bgColor);
    const suggestedFg = darkRatio >= lightRatio ? '#0f172a' : '#ffffff';
    return {
      ratio,
      isLargeText,
      aaThreshold,
      aaaThreshold,
      passAA,
      passAAA,
      suggestedFg,
      suggestedRatio: Math.max(darkRatio, lightRatio),
    };
  }

  function auditDeckContrast(deck) {
    const issues = [];
    if (!deck || !Array.isArray(deck.slides)) return { totalChecked: 0, failures: 0, issues };
    let totalChecked = 0;
    deck.slides.forEach((sl, sIdx) => {
      const slideBg = sl.bg || '#ffffff';
      (sl.elements || []).forEach((el) => {
        if (el.type === 'text' && (el.text || '').trim()) {
          totalChecked++;
          const fg = el.color || '#0f172a';
          const res = evaluateWcagContrast(fg, slideBg, el.fontSize || 24, !!el.bold);
          if (!res.passAA) {
            issues.push({
              slideIndex: sIdx,
              slideId: sl.id,
              elementId: el.id,
              elementType: 'text',
              fg,
              bg: slideBg,
              ratio: res.ratio,
              required: res.aaThreshold,
              suggestedFg: res.suggestedFg,
              snippet: String(el.text || '').trim().slice(0, 48),
            });
          }
        } else if (el.type === 'shape' && (el.text || '').trim()) {
          totalChecked++;
          const fg = el.color || '#ffffff';
          const bg = el.fill && el.fill !== 'transparent' ? el.fill : slideBg;
          const res = evaluateWcagContrast(fg, bg, el.fontSize || 20, !!el.bold);
          if (!res.passAA) {
            issues.push({
              slideIndex: sIdx,
              slideId: sl.id,
              elementId: el.id,
              elementType: 'shape',
              fg,
              bg,
              ratio: res.ratio,
              required: res.aaThreshold,
              suggestedFg: res.suggestedFg,
              snippet: String(el.text || '').trim().slice(0, 48),
            });
          }
        }
      });
    });
    return { totalChecked, failures: issues.length, issues };
  }

  // ---------- 2. Image Filter Stack, Shape Masks, Chroma Key & Deskew ----------
  const DEFAULT_FILTERS = Object.freeze({
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    sepia: 0,
    blur: 0,
  });

  function sanitizeFilters(f) {
    const src = f && typeof f === 'object' ? f : {};
    const clamp = (v, lo, hi, def) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
    };
    return {
      brightness: clamp(src.brightness, 20, 200, 100),
      contrast: clamp(src.contrast, 20, 200, 100),
      saturate: clamp(src.saturate, 0, 250, 100),
      grayscale: clamp(src.grayscale, 0, 100, 0),
      sepia: clamp(src.sepia, 0, 100, 0),
      blur: clamp(src.blur, 0, 16, 0),
    };
  }

  function buildCssFilter(f) {
    const fl = sanitizeFilters(f);
    const parts = [];
    if (fl.brightness !== 100) parts.push(`brightness(${fl.brightness}%)`);
    if (fl.contrast !== 100) parts.push(`contrast(${fl.contrast}%)`);
    if (fl.saturate !== 100) parts.push(`saturate(${fl.saturate}%)`);
    if (fl.grayscale > 0) parts.push(`grayscale(${fl.grayscale}%)`);
    if (fl.sepia > 0) parts.push(`sepia(${fl.sepia}%)`);
    if (fl.blur > 0) parts.push(`blur(${fl.blur}px)`);
    return parts.length ? parts.join(' ') : 'none';
  }

  const SHAPE_MASKS = Object.freeze({
    none: 'none',
    circle: 'circle(50% at 50% 50%)',
    rounded: 'inset(0 round 20px)',
    pill: 'inset(0 round 999px)',
    diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
    hexagon: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
    star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  });

  function getShapeMaskClipPath(maskKey) {
    return SHAPE_MASKS[maskKey] || 'none';
  }

  function computeCropRect(imgW, imgH, crop) {
    const w = Math.max(1, Number(imgW) || 1);
    const h = Math.max(1, Number(imgH) || 1);
    const c = crop && typeof crop === 'object' ? crop : {};
    const l = Math.max(0, Math.min(0.8, Number(c.left) || 0));
    const t = Math.max(0, Math.min(0.8, Number(c.top) || 0));
    const r = Math.max(0, Math.min(0.8 - l, Number(c.right) || 0));
    const b = Math.max(0, Math.min(0.8 - t, Number(c.bottom) || 0));
    const sx = Math.round(w * l);
    const sy = Math.round(h * t);
    const sw = Math.max(1, Math.round(w * (1 - l - r)));
    const sh = Math.max(1, Math.round(h * (1 - t - b)));
    return { sx, sy, sw, sh };
  }

  function applyChromaKeyToPixels(rgbaData, targetRgb, tolerance, feather) {
    if (!rgbaData || !targetRgb) return 0;
    const tn = Number(tolerance);
    const fn = Number(feather);
    const tol = Math.max(0, Math.min(255, Number.isFinite(tn) ? tn : 40));
    const fth = Math.max(0, Math.min(120, Number.isFinite(fn) ? fn : 12));
    const tr = targetRgb.r, tg = targetRgb.g, tb = targetRgb.b;
    let keyedCount = 0;
    for (let i = 0; i < rgbaData.length; i += 4) {
      const dr = rgbaData[i] - tr;
      const dg = rgbaData[i + 1] - tg;
      const db = rgbaData[i + 2] - tb;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist <= tol) {
        rgbaData[i + 3] = 0;
        keyedCount++;
      } else if (fth > 0 && dist < tol + fth) {
        const factor = (dist - tol) / fth;
        rgbaData[i + 3] = Math.round(rgbaData[i + 3] * factor);
        keyedCount++;
      }
    }
    return keyedCount;
  }

  function clampDeskewAngle(deg) {
    const n = Number(deg);
    if (!Number.isFinite(n)) return 0;
    return Math.max(-15, Math.min(15, Math.round(n * 10) / 10));
  }

  // Projection-profile variance deskew estimator on downsampled grayscale buffer
  function estimateDeskewAngle(grayData, w, h) {
    if (!grayData || w < 8 || h < 8) return 0;
    let bestAngle = 0;
    let bestScore = -1;
    const cx = w / 2;
    const cy = h / 2;
    for (let deg = -10; deg <= 10; deg += 0.5) {
      const rad = (deg * Math.PI) / 180;
      const sinA = Math.sin(rad);
      const cosA = Math.cos(rad);
      const rowSums = new Float64Array(h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const val = 255 - grayData[y * w + x];
          if (val < 35) continue;
          const ry = Math.round((x - cx) * sinA + (y - cy) * cosA + cy);
          if (ry >= 0 && ry < h) rowSums[ry] += val;
        }
      }
      let mean = 0;
      for (let i = 0; i < h; i++) mean += rowSums[i];
      mean /= h;
      let variance = 0;
      for (let i = 0; i < h; i++) {
        const d = rowSums[i] - mean;
        variance += d * d;
      }
      if (variance > bestScore) {
        bestScore = variance;
        bestAngle = deg;
      }
    }
    return clampDeskewAngle(-bestAngle);
  }

  // ---------- 3. Group, Lock, Align & Equal-Spacing Distribute ----------
  function groupElements(slide, ids) {
    if (!slide || !Array.isArray(slide.elements) || !Array.isArray(ids)) return null;
    const idSet = new Set(ids);
    const targets = slide.elements.filter((e) => idSet.has(e.id) && !e.locked);
    if (targets.length < 2) return null;
    const gid = 'grp_' + Math.random().toString(36).slice(2, 9);
    targets.forEach((e) => { e.groupId = gid; });
    return gid;
  }

  function ungroupElements(slide, idsOrGroupId) {
    if (!slide || !Array.isArray(slide.elements)) return 0;
    let count = 0;
    if (typeof idsOrGroupId === 'string') {
      slide.elements.forEach((e) => {
        if (e.groupId === idsOrGroupId && !e.locked) { delete e.groupId; count++; }
      });
      return count;
    }
    const idSet = new Set(Array.isArray(idsOrGroupId) ? idsOrGroupId : []);
    const gids = new Set();
    slide.elements.forEach((e) => { if (idSet.has(e.id) && e.groupId) gids.add(e.groupId); });
    slide.elements.forEach((e) => {
      if ((idSet.has(e.id) || (e.groupId && gids.has(e.groupId))) && !e.locked && e.groupId) {
        delete e.groupId;
        count++;
      }
    });
    return count;
  }

  function toggleLockElements(slide, ids, forceVal) {
    if (!slide || !Array.isArray(slide.elements)) return 0;
    const idSet = new Set(Array.isArray(ids) ? ids : []);
    const targets = slide.elements.filter((e) => idSet.has(e.id));
    if (!targets.length) return 0;
    const nextState = typeof forceVal === 'boolean' ? forceVal : !targets.every((e) => !!e.locked);
    targets.forEach((e) => { e.locked = nextState; });
    return targets.length;
  }

  function alignElements(slide, ids, mode, stageW, stageH) {
    if (!slide || !Array.isArray(slide.elements)) return 0;
    const W = stageW || STAGE_W;
    const H = stageH || STAGE_H;
    const idSet = new Set(Array.isArray(ids) ? ids : []);
    const targets = slide.elements.filter((e) => idSet.has(e.id) && !e.locked);
    if (!targets.length) return 0;

    // Single element aligns against slide canvas; 2+ elements align to their collective bounding box
    const refLeft = targets.length === 1 ? 0 : Math.min(...targets.map((e) => e.x));
    const refRight = targets.length === 1 ? W : Math.max(...targets.map((e) => e.x + e.w));
    const refTop = targets.length === 1 ? 0 : Math.min(...targets.map((e) => e.y));
    const refBottom = targets.length === 1 ? H : Math.max(...targets.map((e) => e.y + e.h));
    const refCx = (refLeft + refRight) / 2;
    const refCy = (refTop + refBottom) / 2;

    targets.forEach((e) => {
      if (mode === 'left') e.x = Math.round(refLeft);
      else if (mode === 'center') e.x = Math.round(refCx - e.w / 2);
      else if (mode === 'right') e.x = Math.round(refRight - e.w);
      else if (mode === 'top') e.y = Math.round(refTop);
      else if (mode === 'middle') e.y = Math.round(refCy - e.h / 2);
      else if (mode === 'bottom') e.y = Math.round(refBottom - e.h);
    });
    return targets.length;
  }

  function distributeElements(slide, ids, axis) {
    if (!slide || !Array.isArray(slide.elements)) return 0;
    const idSet = new Set(Array.isArray(ids) ? ids : []);
    const targets = slide.elements.filter((e) => idSet.has(e.id) && !e.locked);
    if (targets.length < 3) return 0;
    if (axis === 'horizontal') {
      const sorted = targets.slice().sort((a, b) => a.x - b.x);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const span = (last.x + last.w) - first.x;
      const totalW = sorted.reduce((acc, e) => acc + e.w, 0);
      if (totalW > span) {
        // Fallback to uniform center-to-center spacing when elements overlap
        const cFirst = first.x + first.w / 2;
        const cLast = last.x + last.w / 2;
        const step = (cLast - cFirst) / (sorted.length - 1);
        for (let i = 1; i < sorted.length - 1; i++) {
          sorted[i].x = Math.round(cFirst + step * i - sorted[i].w / 2);
        }
      } else {
        const gap = (span - totalW) / (sorted.length - 1);
        let cursor = first.x + first.w + gap;
        for (let i = 1; i < sorted.length - 1; i++) {
          sorted[i].x = Math.round(cursor);
          cursor += sorted[i].w + gap;
        }
      }
      return sorted.length;
    }
    if (axis === 'vertical') {
      const sorted = targets.slice().sort((a, b) => a.y - b.y);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const span = (last.y + last.h) - first.y;
      const totalH = sorted.reduce((acc, e) => acc + e.h, 0);
      if (totalH > span) {
        const cFirst = first.y + first.h / 2;
        const cLast = last.y + last.h / 2;
        const step = (cLast - cFirst) / (sorted.length - 1);
        for (let i = 1; i < sorted.length - 1; i++) {
          sorted[i].y = Math.round(cFirst + step * i - sorted[i].h / 2);
        }
      } else {
        const gap = (span - totalH) / (sorted.length - 1);
        let cursor = first.y + first.h + gap;
        for (let i = 1; i < sorted.length - 1; i++) {
          sorted[i].y = Math.round(cursor);
          cursor += sorted[i].h + gap;
        }
      }
      return sorted.length;
    }
    return 0;
  }

  // ---------- 4. Summary Zoom Slide Builder ----------
  function extractSlideHeading(slide, fallbackIdx) {
    if (!slide || !Array.isArray(slide.elements)) return 'Slide ' + (fallbackIdx + 1);
    const texts = slide.elements
      .filter((e) => e.type === 'text' && (e.text || '').trim())
      .sort((a, b) => (b.fontSize || 0) - (a.fontSize || 0));
    if (texts.length) {
      const firstLine = String(texts[0].text).trim().split(/\r?\n/)[0].trim();
      if (firstLine) return firstLine.slice(0, 42);
    }
    return 'Slide ' + (fallbackIdx + 1);
  }

  function buildSummaryZoomSlide(deck, selectedIndices, displayNumberOffset) {
    const numOffset = Number.isFinite(Number(displayNumberOffset)) ? Number(displayNumberOffset) : 1;
    if (!deck || !Array.isArray(deck.slides) || !deck.slides.length) return null;
    const validIndices = (Array.isArray(selectedIndices) && selectedIndices.length
      ? selectedIndices
      : deck.slides.map((_, i) => i)
    ).filter((i) => Number.isInteger(i) && i >= 0 && i < deck.slides.length).slice(0, 6);
    if (!validIndices.length) return null;

    const uid = () => 'el_' + Math.random().toString(36).slice(2, 10);
    const cols = validIndices.length <= 2 ? validIndices.length : (validIndices.length <= 4 ? 2 : 3);
    const rows = Math.ceil(validIndices.length / cols);
    const padX = 56;
    const startY = 112;
    const gapX = 24;
    const gapY = 22;
    const cardW = Math.floor((STAGE_W - padX * 2 - gapX * (cols - 1)) / cols);
    const cardH = Math.min(185, Math.floor((STAGE_H - startY - 36 - gapY * (rows - 1)) / rows));

    const elements = [
      {
        id: uid(),
        type: 'text',
        x: padX,
        y: 34,
        w: STAGE_W - padX * 2,
        h: 56,
        text: 'Summary Zoom Overview',
        fontFamily: 'Inter, sans-serif',
        fontSize: 34,
        bold: true,
        color: '#0f172a',
        align: 'left',
      },
    ];

    validIndices.forEach((sIdx, idx) => {
      const target = deck.slides[sIdx];
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = padX + c * (cardW + gapX);
      const y = startY + r * (cardH + gapY);
      const heading = extractSlideHeading(target, sIdx);
      elements.push({
        id: uid(),
        type: 'shape',
        shape: 'roundRect',
        x,
        y,
        w: cardW,
        h: cardH,
        fill: '#1e293b',
        stroke: '#38bdf8',
        strokeWidth: 2,
        color: '#f8fafc',
        fontSize: 18,
        bold: true,
        text: `${sIdx + 1 + numOffset}. ${heading}`,
        zoomTargetSlideId: target.id,
      });
    });

    return {
      id: 'sl_' + Math.random().toString(36).slice(2, 10),
      layout: 'blank',
      bg: '#f8fafc',
      notes: 'Click any Summary Zoom card during presentation mode to jump directly to that section.',
      transition: { type: 'fade', duration: 400 },
      isSummaryZoom: true,
      elements,
    };
  }

  // ---------- 5. Line & Pie/Donut SVG Vector Charts ----------
  function escXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const CHART_PALETTE = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777'];

  function buildSlideLineChartSvg(spec) {
    const title = (spec && spec.title) || 'Line Chart';
    const labels = Array.isArray(spec && spec.labels) && spec.labels.length ? spec.labels : ['Q1', 'Q2', 'Q3', 'Q4'];
    const rawSeries = Array.isArray(spec && spec.series) && spec.series.length
      ? spec.series
      : [{ name: 'Series 1', values: [12, 24, 19, 32] }];
    const series = rawSeries.map((s, idx) => ({
      name: s.name || `Series ${idx + 1}`,
      color: normalizeHex(s.color) || CHART_PALETTE[idx % CHART_PALETTE.length],
      values: labels.map((_, i) => {
        const v = Number(Array.isArray(s.values) ? s.values[i] : NaN);
        return Number.isFinite(v) ? v : 0;
      }),
    }));

    const W = 560, H = 340;
    const padL = 56, padR = 24, padT = 44, padB = 56;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const allVals = series.flatMap((s) => s.values);
    let minV = Math.min(0, ...allVals);
    let maxV = Math.max(...allVals);
    if (maxV === minV) { maxV = minV + 10; }
    const range = maxV - minV;

    const xAt = (i) => labels.length <= 1 ? padL + plotW / 2 : padL + (i / (labels.length - 1)) * plotW;
    const yAt = (v) => padT + plotH - ((v - minV) / range) * plotH;

    let gridSvg = '';
    for (let g = 0; g <= 4; g++) {
      const val = minV + (range * g) / 4;
      const y = yAt(val);
      gridSvg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`;
      gridSvg += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b">${escXml(Number(val.toFixed(1)))}</text>`;
    }

    let xLblSvg = '';
    labels.forEach((lbl, i) => {
      xLblSvg += `<text x="${xAt(i).toFixed(1)}" y="${H - padB + 18}" text-anchor="middle" font-size="11" fill="#475569">${escXml(String(lbl).slice(0, 12))}</text>`;
    });

    let linesSvg = '';
    let legendSvg = '';
    series.forEach((s, sIdx) => {
      const pts = s.values.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
      linesSvg += `<polyline fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>`;
      s.values.forEach((v, i) => {
        linesSvg += `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="4.2" fill="#ffffff" stroke="${s.color}" stroke-width="2.2"/>`;
      });
      const lx = padL + sIdx * 125;
      legendSvg += `<rect x="${lx}" y="${H - 22}" width="12" height="12" rx="3" fill="${s.color}"/>`;
      legendSvg += `<text x="${lx + 17}" y="${H - 12}" font-size="11" fill="#334155">${escXml(s.name.slice(0, 14))}</text>`;
    });

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="background:#ffffff;border-radius:8px;">
      <text x="${padL}" y="26" font-size="15" font-weight="700" fill="#0f172a">${escXml(title)}</text>
      ${gridSvg}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#94a3b8" stroke-width="1.2"/>
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#94a3b8" stroke-width="1.2"/>
      ${xLblSvg}
      ${linesSvg}
      ${legendSvg}
    </svg>`;
  }

  function buildSlidePieChartSvg(spec) {
    const title = (spec && spec.title) || 'Pie Chart';
    const isDonut = !!(spec && spec.donut);
    const labels = Array.isArray(spec && spec.labels) && spec.labels.length ? spec.labels : ['A', 'B', 'C'];
    const rawValues = Array.isArray(spec && spec.values) && spec.values.length ? spec.values : [40, 35, 25];
    const items = labels.map((lbl, i) => ({
      label: String(lbl || `Item ${i + 1}`),
      value: Math.max(0, Number(rawValues[i]) || 0),
      color: CHART_PALETTE[i % CHART_PALETTE.length],
    })).filter((it) => it.value > 0);

    const W = 520, H = 320;
    const cx = 175, cy = 172, r = 108, innerR = isDonut ? 56 : 0;
    const total = items.reduce((a, b) => a + b.value, 0);

    let slicesSvg = '';
    if (!items.length || total <= 0) {
      slicesSvg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e2e8f0"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" fill="#64748b">No positive data</text>`;
    } else if (items.length === 1) {
      slicesSvg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${items[0].color}"/>`;
      if (isDonut) slicesSvg += `<circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff"/>`;
    } else {
      let startAngle = -Math.PI / 2;
      items.forEach((it) => {
        const sweep = (it.value / total) * Math.PI * 2;
        const endAngle = startAngle + sweep;
        const largeArc = sweep > Math.PI ? 1 : 0;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        let d;
        if (isDonut) {
          const ix1 = cx + innerR * Math.cos(endAngle);
          const iy1 = cy + innerR * Math.sin(endAngle);
          const ix2 = cx + innerR * Math.cos(startAngle);
          const iy2 = cy + innerR * Math.sin(startAngle);
          d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${ix1.toFixed(2)} ${iy1.toFixed(2)} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)} Z`;
        } else {
          d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
        }
        slicesSvg += `<path d="${d}" fill="${it.color}" stroke="#ffffff" stroke-width="2"/>`;
        startAngle = endAngle;
      });
    }

    let legendSvg = '';
    const maxLegend = items.length > 8 ? 7 : 8;
    items.slice(0, maxLegend).forEach((it, idx) => {
      const ly = 72 + idx * 28;
      const pct = total > 0 ? ((it.value / total) * 100).toFixed(1) : '0.0';
      legendSvg += `<rect x="320" y="${ly}" width="14" height="14" rx="3" fill="${it.color}"/>`;
      legendSvg += `<text x="342" y="${ly + 11}" font-size="12" fill="#1e293b">${escXml(it.label.slice(0, 16))} (${pct}%)</text>`;
    });
    if (items.length > 8) {
      const rem = items.length - maxLegend;
      const ly = 72 + maxLegend * 28;
      legendSvg += `<text x="320" y="${ly + 11}" font-size="11" font-style="italic" fill="#64748b">+${rem} more slice${rem === 1 ? '' : 's'}</text>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="background:#ffffff;border-radius:8px;">
      <text x="24" y="30" font-size="16" font-weight="700" fill="#0f172a">${escXml(title)}</text>
      ${slicesSvg}
      ${legendSvg}
    </svg>`;
  }

  // ---------- 6. Slide Transitions ----------
  const TRANSITION_TYPES = Object.freeze([
    'none', 'fade', 'push-left', 'push-right', 'push-up', 'push-down', 'wipe-left', 'wipe-right',
  ]);

  function normalizeTransition(tr) {
    if (!tr || typeof tr !== 'object') return { type: 'none', duration: 400 };
    const type = TRANSITION_TYPES.includes(tr.type) ? tr.type : 'none';
    const d = Number(tr.duration);
    const duration = Number.isFinite(d) ? Math.max(200, Math.min(1200, Math.round(d))) : 400;
    return { type, duration };
  }

  // ---------- 7. Deck Health Audit ----------
  function auditDeckHealth(deck, stageW, stageH) {
    const W = stageW || STAGE_W;
    const H = stageH || STAGE_H;
    const issues = [];
    if (!deck || !Array.isArray(deck.slides)) return { score: 100, issues };
    const fontFamilies = new Set();

    deck.slides.forEach((sl, sIdx) => {
      const els = sl.elements || [];
      if (!els.length) {
        issues.push({ severity: 'warn', code: 'EMPTY_SLIDE', slideIndex: sIdx, message: `Slide ${sIdx + 1} is empty.` });
        return;
      }
      let wordCount = 0;
      els.forEach((el) => {
        if (el.type === 'text' || el.type === 'shape') {
          const txt = String(el.text || '').trim();
          if (txt) {
            wordCount += txt.split(/\s+/).filter(Boolean).length;
            if (el.fontFamily) fontFamilies.add(String(el.fontFamily).split(',')[0].trim().toLowerCase());
            if ((el.fontSize || 24) < 14) {
              issues.push({
                severity: 'warn',
                code: 'TINY_FONT',
                slideIndex: sIdx,
                elementId: el.id,
                message: `Slide ${sIdx + 1}: Text "${txt.slice(0, 24)}" uses ${el.fontSize}px (< 14px).`,
              });
            }
          }
        }
        if (el.type === 'image' && !(el.alt && String(el.alt).trim())) {
          issues.push({
            severity: 'info',
            code: 'MISSING_ALT',
            slideIndex: sIdx,
            elementId: el.id,
            message: `Slide ${sIdx + 1}: Image is missing alt text for accessibility.`,
          });
        }
        // Off-canvas / clipped check
        if (el.x < -8 || el.y < -8 || (el.x + el.w) > W + 8 || (el.y + el.h) > H + 8) {
          issues.push({
            severity: 'warn',
            code: 'OFF_CANVAS',
            slideIndex: sIdx,
            elementId: el.id,
            message: `Slide ${sIdx + 1}: Element extends outside the ${W}×${H} stage bounds.`,
          });
        }
      });
      if (wordCount > 90) {
        issues.push({
          severity: 'warn',
          code: 'OVERCROWDED',
          slideIndex: sIdx,
          message: `Slide ${sIdx + 1} has ${wordCount} words (recommended ≤ 90 for readability).`,
        });
      }
    });

    if (fontFamilies.size > 3) {
      issues.push({
        severity: 'info',
        code: 'FONT_CONSISTENCY',
        slideIndex: -1,
        message: `Deck uses ${fontFamilies.size} different font families (recommended ≤ 3).`,
      });
    }

    const contrast = auditDeckContrast(deck);
    contrast.issues.forEach((ci) => {
      issues.push({
        severity: 'error',
        code: 'WCAG_CONTRAST',
        slideIndex: ci.slideIndex,
        elementId: ci.elementId,
        message: `Slide ${ci.slideIndex + 1}: Low contrast ${ci.ratio}:1 (needs ${ci.required}:1) on "${ci.snippet}".`,
      });
    });

    const penalty = issues.reduce((acc, it) => acc + (it.severity === 'error' ? 12 : it.severity === 'warn' ? 6 : 3), 0);
    return { score: Math.max(0, 100 - penalty), issues };
  }

  // ---------- 8. Enhanced Native .pptx Parser ----------
  function xmlUnesc(s) {
    return String(s || '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&');
  }

  function enhancePptxDeckImport(deck, rawXmlMap) {
    if (!deck || !Array.isArray(deck.slides) || !rawXmlMap) return deck;
    // Normalize all keys to lowercase for case-insensitive ZIP lookups
    const lcMap = {};
    Object.keys(rawXmlMap).forEach((k) => { lcMap[String(k).toLowerCase()] = rawXmlMap[k]; });

    // Follow presentation.xml sldIdLst order when available (matches parsePptxXmlMapToDeck)
    let slideKeys = [];
    const presXml = lcMap['ppt/presentation.xml'] || '';
    const presRels = lcMap['ppt/_rels/presentation.xml.rels'] || '';
    if (presXml && presRels) {
      const ridToTarget = {};
      const relRe = /<Relationship\b[^>]*>/gi;
      let rm;
      while ((rm = relRe.exec(presRels))) {
        const idM = rm[0].match(/\bId="([^"]+)"/i);
        const tgtM = rm[0].match(/\bTarget="([^"]+)"/i);
        if (idM && tgtM) {
          let tgt = tgtM[1].replace(/^\//, '').replace(/^\.\.\//, '');
          if (!tgt.toLowerCase().startsWith('ppt/')) tgt = 'ppt/' + tgt;
          ridToTarget[idM[1]] = tgt.toLowerCase();
        }
      }
      const sldRe = /<p:sldId\b[^>]*r:id="([^"]+)"/gi;
      let sm;
      while ((sm = sldRe.exec(presXml))) {
        const path = ridToTarget[sm[1]];
        if (path && lcMap[path]) slideKeys.push(path);
      }
    }
    if (!slideKeys.length) {
      slideKeys = Object.keys(lcMap)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
        .sort((a, b) => {
          const na = parseInt(a.match(/slide(\d+)\.xml/i)[1], 10);
          const nb = parseInt(b.match(/slide(\d+)\.xml/i)[1], 10);
          return na - nb;
        });
    }

    slideKeys.forEach((sKey, idx) => {
      const sl = deck.slides[idx];
      if (!sl) return;
      const xml = lcMap[sKey] || '';

      // 1. Background solid color
      const bgMatch = xml.match(/<p:bg\b[\s\S]*?<a:solidFill>[\s\S]*?<a:srgbClr[^>]*val="([0-9a-fA-F]{6})"/i);
      if (bgMatch) sl.bg = '#' + bgMatch[1].toLowerCase();

      // 2. Speaker Notes via _rels or matching notesSlideN.xml (case-insensitive)
      const numMatch = sKey.match(/slide(\d+)\.xml$/i);
      const slideNum = numMatch ? numMatch[1] : String(idx + 1);
      let notesPath = null;
      const relKey = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
      if (lcMap[relKey]) {
        const rm = lcMap[relKey].match(/Target="([^"]*notesSlide\d+\.xml)"/i);
        if (rm) notesPath = ('ppt/' + rm[1].replace(/^\.\.\//, '')).toLowerCase();
      }
      if (!notesPath || !lcMap[notesPath]) {
        const fallback = `ppt/notesslides/notesslide${slideNum}.xml`;
        if (lcMap[fallback]) notesPath = fallback;
      }
      if (notesPath && lcMap[notesPath]) {
        const nXml = lcMap[notesPath];
        const paragraphs = [];
        const pRe = /<a:p\b[\s\S]*?<\/a:p>/gi;
        let pm;
        while ((pm = pRe.exec(nXml))) {
          const runs = [];
          const tRe = /<a:t[^>]*>([\s\S]*?)<\/a:t>/gi;
          let tm;
          while ((tm = tRe.exec(pm[0]))) runs.push(xmlUnesc(tm[1]));
          const line = runs.join('').trim();
          if (line && line !== slideNum) paragraphs.push(line);
        }
        if (paragraphs.length) sl.notes = paragraphs.join('\n');
      }

      // 3. Rich run styling matched against BOTH text and shape elements in <p:sp> order
      const spBlocks = xml.match(/<p:sp\b[\s\S]*?<\/p:sp>/gi) || [];
      const spTargets = (sl.elements || []).filter((e) => e.type === 'text' || e.type === 'shape');
      let spCursor = 0;
      spBlocks.forEach((sp) => {
        const el = spTargets[spCursor++];
        if (!el || !/<a:t[^>]*>/.test(sp)) return;
        const rPr = sp.match(/<a:rPr\b([^>]*)>([\s\S]*?)<\/a:rPr>|<a:rPr\b([^>]*)\/>/i);
        if (rPr) {
          const attrs = rPr[1] || rPr[3] || '';
          const body = rPr[2] || '';
          if (/\bb="1"/.test(attrs)) el.bold = true;
          if (/\bi="1"/.test(attrs)) el.italic = true;
          if (/\bu="sng"/.test(attrs)) el.underline = true;
          const szM = attrs.match(/\bsz="(\d+)"/);
          if (szM) {
            const pt = Math.round(parseInt(szM[1], 10) / 100);
            if (pt >= 8 && pt <= 120) el.fontSize = Math.round(pt * 1.25);
          }
          const clrM = body.match(/<a:srgbClr[^>]*val="([0-9a-fA-F]{6})"/i);
          if (clrM) el.color = '#' + clrM[1].toLowerCase();
          const fontM = body.match(/<a:latin[^>]*typeface="([^"]+)"/i);
          if (fontM && !fontM[1].startsWith('+')) el.fontFamily = fontM[1] + ', sans-serif';
        }
      });

      // 4. Tables (<a:tbl>) if not already imported
      const hasTable = (sl.elements || []).some((e) => e.type === 'table');
      if (!hasTable && /<a:tbl\b/i.test(xml)) {
        const tblBlocks = xml.match(/<a:tbl\b[\s\S]*?<\/a:tbl>/gi) || [];
        tblBlocks.forEach((tblXml, tIdx) => {
          const rows = [];
          const trRe = /<a:tr\b[\s\S]*?<\/a:tr>/gi;
          let trm;
          while ((trm = trRe.exec(tblXml))) {
            const row = [];
            const tcRe = /<a:tc\b[\s\S]*?<\/a:tc>/gi;
            let tcm;
            while ((tcm = tcRe.exec(trm[0]))) {
              const cells = [];
              const tRe = /<a:t[^>]*>([\s\S]*?)<\/a:t>/gi;
              let tm;
              while ((tm = tRe.exec(tcm[0]))) cells.push(xmlUnesc(tm[1]));
              row.push(cells.join(' ').trim());
            }
            if (row.length) rows.push(row);
          }
          if (rows.length) {
            sl.elements.push({
              id: 'el_tbl_' + idx + '_' + tIdx,
              type: 'table',
              x: 64,
              y: 120 + tIdx * 160,
              w: 832,
              h: Math.min(340, 44 + rows.length * 42),
              rows,
            });
          }
        });
      }
    });

    return deck;
  }

  // ---------- 9. Speaker Script & Lined Notes Handout Export ----------
  function buildSpeakerScriptText(deck, format) {
    if (!deck || !Array.isArray(deck.slides)) return '';
    const isMd = format !== 'txt';
    const lines = [];
    const title = deck.title || 'Untitled Presentation';
    let totalWords = 0;

    if (isMd) {
      lines.push(`# ${title} — Speaker Script`, '');
    } else {
      lines.push(`${title.toUpperCase()} — SPEAKER SCRIPT`, '='.repeat(48), '');
    }

    deck.slides.forEach((sl, idx) => {
      const heading = extractSlideHeading(sl, idx);
      const notes = String(sl.notes || '').trim();
      const bodyTexts = (sl.elements || [])
        .filter((e) => e.type === 'text' && (e.text || '').trim())
        .map((e) => String(e.text).trim());
      const spokenText = notes || bodyTexts.join(' ');
      const words = spokenText ? spokenText.split(/\s+/).filter(Boolean).length : 0;
      totalWords += words;
      const estSec = Math.max(5, Math.round((words / 130) * 60));

      if (isMd) {
        lines.push(`## Slide ${idx + 1}: ${heading} (~${estSec}s)`);
        if (notes) lines.push('', notes);
        else lines.push('', '*(No speaker notes — talking from slide bullets)*');
        lines.push('');
      } else {
        lines.push(`SLIDE ${idx + 1}: ${heading} (~${estSec}s)`);
        lines.push(notes || '(No speaker notes)');
        lines.push('');
      }
    });

    const totalMin = (totalWords / 130).toFixed(1);
    lines.push(isMd ? `> **Estimated Total Delivery Time**: ~${totalMin} min (${totalWords} words at 130 wpm)` : `Estimated Total Delivery Time: ~${totalMin} min (${totalWords} words at 130 wpm)`);
    return lines.join('\n');
  }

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

  async function buildLinedHandoutPdfBytes(deck, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib || !deck || !Array.isArray(deck.slides)) {
      throw new Error('PDFLib or deck unavailable for handout export.');
    }
    const pdfDoc = await PDFLib.PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const { rgb } = PDFLib;

    const PAGE_W = 595.28; // A4 portrait
    const PAGE_H = 841.89;
    const MARGIN = 36;
    const PER_PAGE = 3;
    const SLOT_H = 236;
    const THUMB_W = 248;
    const THUMB_H = 140;

    function wrapPdfText(text, font, size, maxW) {
      const words = toWinAnsiSafe(text).split(/\s+/).filter(Boolean);
      const out = [];
      let line = '';
      for (const w of words) {
        const cand = line ? line + ' ' + w : w;
        if (font.widthOfTextAtSize(cand, size) <= maxW) {
          line = cand;
        } else {
          if (line) out.push(line);
          line = w;
        }
      }
      if (line) out.push(line);
      return out;
    }

    if (!deck.slides.length) {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      page.drawText(toWinAnsiSafe((deck.title || 'Presentation') + ' — Empty Deck'), {
        x: MARGIN, y: PAGE_H - 60, size: 12, font: fontBold, color: rgb(0.2, 0.25, 0.33),
      });
      return await pdfDoc.save();
    }

    for (let p = 0; p < deck.slides.length; p += PER_PAGE) {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      const pageNum = Math.floor(p / PER_PAGE) + 1;
      const totalPages = Math.ceil(deck.slides.length / PER_PAGE);

      // Header
      page.drawText(toWinAnsiSafe((deck.title || 'Presentation') + ' — Lined Notes Handout'), {
        x: MARGIN, y: PAGE_H - 28, size: 11, font: fontBold, color: rgb(0.12, 0.16, 0.23),
      });
      page.drawText(`Page ${pageNum} of ${totalPages}`, {
        x: PAGE_W - MARGIN - 64, y: PAGE_H - 28, size: 9, font: fontReg, color: rgb(0.4, 0.45, 0.52),
      });

      const batch = deck.slides.slice(p, p + PER_PAGE);
      batch.forEach((sl, slotIdx) => {
        const sIdx = p + slotIdx;
        const topY = PAGE_H - 54 - slotIdx * (SLOT_H + 14);
        const boxY = topY - THUMB_H;

        // Slide thumbnail frame
        const bgRgb = parseCssColorToRgb(sl.bg || '#ffffff') || { r: 255, g: 255, b: 255 };
        page.drawRectangle({
          x: MARGIN,
          y: boxY,
          width: THUMB_W,
          height: THUMB_H,
          color: rgb(bgRgb.r / 255, bgRgb.g / 255, bgRgb.b / 255),
          borderColor: rgb(0.75, 0.8, 0.86),
          borderWidth: 1,
        });

        // Slide number badge
        page.drawText(`Slide ${sIdx + 1}`, {
          x: MARGIN, y: topY + 6, size: 9, font: fontBold, color: rgb(0.2, 0.27, 0.36),
        });

        // Render scaled text previews inside thumbnail
        const heading = toWinAnsiSafe(extractSlideHeading(sl, sIdx));
        const textDark = relativeLuminance(bgRgb) > 0.45;
        const txtCol = textDark ? rgb(0.08, 0.1, 0.16) : rgb(0.95, 0.97, 1);
        page.drawText(heading.slice(0, 34), {
          x: MARGIN + 10, y: topY - 22, size: 10, font: fontBold, color: txtCol,
        });

        const snippets = (sl.elements || [])
          .filter((e) => (e.type === 'text' || e.type === 'chart') && (e.text || e.chartSpec))
          .map((e) => e.type === 'chart' ? `[Chart: ${(e.chartSpec && e.chartSpec.title) || 'Vector Chart'}]` : String(e.text || '').trim())
          .join('\n')
          .split(/\r?\n/)
          .map((l) => toWinAnsiSafe(l.trim()))
          .filter(Boolean)
          .slice(0, 6);

        const wrappedSnippets = [];
        snippets.forEach((ln) => {
          wrapPdfText(ln, fontReg, 8, THUMB_W - 20).forEach((wl) => wrappedSnippets.push(wl));
        });
        wrappedSnippets.slice(0, 6).forEach((ln, lIdx) => {
          page.drawText(ln, {
            x: MARGIN + 10, y: topY - 40 - lIdx * 14, size: 8, font: fontReg, color: txtCol,
          });
        });

        // Right-side ruled note lines (word-wrapped to notesW)
        const notesX = MARGIN + THUMB_W + 20;
        const notesW = PAGE_W - MARGIN - notesX;
        const rawNoteParas = toWinAnsiSafe(sl.notes || '').split(/\r?\n/).filter(Boolean);
        const wrappedNotes = [];
        rawNoteParas.forEach((para) => {
          wrapPdfText(para, fontReg, 8.5, notesW - 6).forEach((wl) => wrappedNotes.push(wl));
        });
        for (let r = 0; r < 7; r++) {
          const ly = topY - 16 - r * 20;
          page.drawLine({
            start: { x: notesX, y: ly },
            end: { x: notesX + notesW, y: ly },
            thickness: 0.7,
            color: rgb(0.78, 0.82, 0.88),
          });
          if (wrappedNotes[r]) {
            page.drawText(wrappedNotes[r], {
              x: notesX + 2, y: ly + 4, size: 8.5, font: fontReg, color: rgb(0.2, 0.25, 0.33),
            });
          }
        }
      });
    }
    return await pdfDoc.save();
  }

  // ---------- 10. Clipboard History (Last 10 Items with Pinning) ----------
  function createClipboardHistory(maxItems) {
    const cap = Math.max(1, Number(maxItems) || 10);
    let items = [];

    function push(entry) {
      if (!entry || (!entry.text && !entry.payload)) return items.slice();
      const text = String(entry.text || '').slice(0, 2000);
      const kind = entry.kind || 'text';
      // Deduplicate if top item matches exact text + kind
      if (items.length && items[0].text === text && items[0].kind === kind) {
        items[0].ts = Date.now();
        return items.slice();
      }
      const item = {
        id: 'cb_' + Math.random().toString(36).slice(2, 9),
        kind,
        label: String(entry.label || text.replace(/\s+/g, ' ').slice(0, 48) || kind),
        text,
        payload: entry.payload || null,
        pinned: false,
        ts: Date.now(),
      };
      items.unshift(item);
      while (items.length > cap) {
        // Evict oldest unpinned item first
        let evictIdx = -1;
        for (let i = items.length - 1; i >= 0; i--) {
          if (!items[i].pinned) { evictIdx = i; break; }
        }
        if (evictIdx === -1) items.pop();
        else items.splice(evictIdx, 1);
      }
      return items.slice();
    }

    function togglePin(id) {
      const it = items.find((x) => x.id === id);
      if (it) it.pinned = !it.pinned;
      return items.slice();
    }

    function remove(id) {
      items = items.filter((x) => x.id !== id);
      return items.slice();
    }

    function clear(keepPinned) {
      items = keepPinned ? items.filter((x) => x.pinned) : [];
      return items.slice();
    }

    function list() { return items.slice(); }
    function load(arr) {
      if (Array.isArray(arr)) items = arr.slice(0, cap);
      return items.slice();
    }

    return { push, togglePin, remove, clear, list, load };
  }

  // ---------- 11. Offline Templates Gallery ----------
  const OFFLINE_TEMPLATES = Object.freeze([
    {
      id: 'tpl_pitch_deck',
      studio: 'slides',
      category: 'Business',
      title: 'Startup Pitch Deck',
      description: '4-slide investor narrative: Title, Problem/Solution, Traction Chart, Ask.',
      slides: [
        { bg: '#0f172a', title: 'Company Name', body: 'One-sentence mission statement that frames the opportunity.', fg: '#f8fafc' },
        { bg: '#ffffff', title: 'The Problem & Solution', body: '- Key customer pain point\n- Why existing tools fall short\n- Our 10x faster workflow', fg: '#0f172a' },
        { bg: '#f8fafc', title: 'Quarterly Traction', body: '- 3.2x YoY active user growth\n- 94% net retention rate\n- Zero paid acquisition spend', fg: '#0f172a' },
        { bg: '#1e3a8a', title: 'Next Milestones & Ask', body: '- Expand engineering & offline sync\n- Launch enterprise suite\n- Contact: founder@company.com', fg: '#ffffff' },
      ],
    },
    {
      id: 'tpl_academic_lecture',
      studio: 'slides',
      category: 'Academic',
      title: 'Academic Lecture & Formula Deck',
      description: '3-slide clean lecture template with theorem callout and review questions.',
      slides: [
        { bg: '#ffffff', title: 'Lecture Title & Objectives', body: '1. Core physical principles\n2. Key derivations & edge cases\n3. Worked problem walkthrough', fg: '#0f172a' },
        { bg: '#fefce8', title: 'Key Theorem & Proof Sketch', body: '- State assumptions clearly\n- Identify conserved invariants\n- Check limiting behavior', fg: '#1e293b' },
        { bg: '#f1f5f9', title: 'Summary & Practice Prompts', body: '- Recap 3 main takeaways\n- Homework problem references', fg: '#0f172a' },
      ],
    },
    {
      id: 'tpl_case_study',
      studio: 'slides',
      category: 'Strategy',
      title: 'Executive Case Study',
      description: '3-slide structured consulting brief: Context, Analysis, Recommendation.',
      slides: [
        { bg: '#18181b', title: 'Executive Case Study', body: 'Client Challenge · Quantitative Impact · Strategic Roadmap', fg: '#f4f4f5' },
        { bg: '#ffffff', title: 'Diagnostic Findings', body: '- Root cause bottleneck identified\n- Cost vs. throughput trade-off\n- Benchmark comparison', fg: '#0f172a' },
        { bg: '#ecfdf5', title: 'Recommended Action Plan', body: '1. Quick wins (Days 1–30)\n2. Core rollout (Days 31–90)\n3. KPI governance', fg: '#064e3b' },
      ],
    },
    {
      id: 'tpl_word_research',
      studio: 'word',
      category: 'Academic',
      title: 'Research Paper Outline',
      description: 'Structured abstract, methodology, results, and references starter.',
      html: '<h1>Research Paper Title</h1><p><em>Author Name · Institution</em></p><h2>Abstract</h2><p>Summarize the research question, methodology, and principal findings concisely.</p><h2>1. Introduction</h2><p>Establish context and state the primary hypothesis.</p><h2>2. Methodology</h2><ul><li>Experimental design</li><li>Data collection &amp; controls</li></ul><h2>3. Results &amp; Discussion</h2><p>Present key quantitative findings and limitations.</p><h2>References</h2><p>[1] Author (Year). Title. Journal.</p>',
    },
    {
      id: 'tpl_word_minutes',
      studio: 'word',
      category: 'Business',
      title: 'Meeting Minutes & Action Log',
      description: 'Agenda, attendees, decisions made, and owner/due-date action list.',
      html: '<h1>Meeting Minutes</h1><p><strong>Date:</strong> YYYY-MM-DD | <strong>Attendees:</strong> Team</p><h2>Key Decisions</h2><ul><li>Decision 1 — rationale</li><li>Decision 2 — rationale</li></ul><h2>Action Items</h2><ul><li>[ ] Owner: Task description (Due: Date)</li><li>[ ] Owner: Follow-up milestone (Due: Date)</li></ul>',
    },
    {
      id: 'tpl_sheet_budget',
      studio: 'sheets',
      category: 'Finance',
      title: 'Monthly Budget Tracker',
      description: 'Category budget vs. actuals with live SUM and variance formulas.',
      rows: [
        ['Category', 'Budget', 'Actual', 'Variance'],
        ['Housing', '15000', '15000', '=B2-C2'],
        ['Groceries', '6000', '5400', '=B3-C3'],
        ['Transport', '3000', '2850', '=B4-C4'],
        ['Utilities', '2500', '2300', '=B5-C5'],
        ['Total', '=SUM(B2:B5)', '=SUM(C2:C5)', '=SUM(D2:D5)'],
      ],
    },
    {
      id: 'tpl_sheet_kpi',
      studio: 'sheets',
      category: 'Business',
      title: 'Quarterly KPI Scorecard',
      description: '4-quarter KPI grid with average and growth formulas.',
      rows: [
        ['Metric', 'Q1', 'Q2', 'Q3', 'Q4', 'Avg'],
        ['Revenue', '120', '145', '168', '210', '=AVERAGE(B2:E2)'],
        ['Active Users', '1200', '1540', '1980', '2650', '=AVERAGE(B3:E3)'],
        ['NPS Score', '52', '56', '61', '64', '=AVERAGE(B4:E4)'],
      ],
    },
  ]);

  const api = {
    STAGE_W,
    STAGE_H,
    DEFAULT_FILTERS,
    SHAPE_MASKS,
    TRANSITION_TYPES,
    CHART_PALETTE,
    OFFLINE_TEMPLATES,
    normalizeHex,
    hexToRgb,
    rgbToHex,
    parseCssColorToRgb,
    relativeLuminance,
    contrastRatio,
    evaluateWcagContrast,
    auditDeckContrast,
    sanitizeFilters,
    buildCssFilter,
    getShapeMaskClipPath,
    computeCropRect,
    applyChromaKeyToPixels,
    clampDeskewAngle,
    estimateDeskewAngle,
    groupElements,
    ungroupElements,
    toggleLockElements,
    alignElements,
    distributeElements,
    extractSlideHeading,
    buildSummaryZoomSlide,
    buildSlideLineChartSvg,
    buildSlidePieChartSvg,
    normalizeTransition,
    auditDeckHealth,
    enhancePptxDeckImport,
    buildSpeakerScriptText,
    toWinAnsiSafe,
    buildLinedHandoutPdfBytes,
    createClipboardHistory,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsV6S12Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6 — Sprint S12: PowerPoint Polish, Presenter & Suite UI
 * Zero Layer-1 top-bar bloat: mounts inside #s7SlidesWorkspace + Ctrl+K
 * ========================================================================= */
(function () {
  'use strict';

  const E = window.__sdsV6S12Engine;
  if (!E) return;

  const byId = (id) => document.getElementById(id);
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  const CB_STORAGE_KEY = 'sds_pdf_studio_clipboard_v12';
  const PRESENTER_CHANNEL_NAME = 'sds_pdf_studio_presenter_v1';

  const clipHistory = E.createClipboardHistory(10);
  try {
    const savedCb = JSON.parse(localStorage.getItem(CB_STORAGE_KEY) || '[]');
    clipHistory.load(savedCb);
  } catch (_) {}

  function saveClipHistory() {
    try {
      localStorage.setItem(CB_STORAGE_KEY, JSON.stringify(clipHistory.list()));
    } catch (_) {}
  }

  function s7() { return window.__sdsV6S7 || null; }
  function s7State() { return s7() ? s7().getState() : null; }
  function s7Deck() { return s7() ? s7().activeDeck() : null; }
  function s7Slide() { return s7() ? s7().activeSlide() : null; }

  function toast(msg) {
    const el = byId('toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove('show'), 2600);
    }
  }

  function getSelectedIds() {
    const st = s7State();
    if (!st) return [];
    const set = new Set();
    if (Array.isArray(st.selectedElIds)) st.selectedElIds.forEach((id) => set.add(id));
    if (st.selectedElId) set.add(st.selectedElId);
    const sl = s7Slide();
    if (sl && Array.isArray(sl.elements)) {
      // Expand any selected element's groupId so group operations act together
      const gids = new Set();
      sl.elements.forEach((el) => { if (set.has(el.id) && el.groupId) gids.add(el.groupId); });
      if (gids.size) {
        sl.elements.forEach((el) => { if (el.groupId && gids.has(el.groupId)) set.add(el.id); });
      }
    }
    return Array.from(set);
  }

  function triggerRerender() {
    const api = s7();
    if (api && typeof api.renderAll === 'function') api.renderAll();
    else byId('s7SnapToggleBtn')?.dispatchEvent(new CustomEvent('s12:rerender'));
  }

  function pushS7Undo() {
    const api = s7();
    if (api && typeof api.pushUndo === 'function') api.pushUndo();
  }

  function scheduleS7Save() {
    const api = s7();
    if (api && typeof api.scheduleSave === 'function') api.scheduleSave();
  }

  // ---------- Modal Utility ----------
  function ensureModalRoot() {
    let root = byId('s12ModalHost');
    if (!root) {
      root = document.createElement('div');
      root.id = 's12ModalHost';
      root.className = 's7-modal-backdrop hidden';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.addEventListener('click', (ev) => {
        if (ev.target === root) closeS12Modal();
      });
      document.body.appendChild(root);
    }
    return root;
  }

  function openS12Modal(title, bodyHtml, onMount) {
    const host = ensureModalRoot();
    host.innerHTML = `
      <div class="s7-modal-card" style="max-width:680px;width:94vw;max-height:86vh;display:flex;flex-direction:column;">
        <div class="s7-modal-hdr">
          <span style="font-weight:700;">${escHtml(title)}</span>
          <button id="s12ModalCloseBtn" type="button" class="s7-btn">✕</button>
        </div>
        <div id="s12ModalBody" class="s7-modal-body" style="overflow-y:auto;max-height:74vh;">${bodyHtml}</div>
      </div>`;
    host.classList.remove('hidden');
    byId('s12ModalCloseBtn')?.addEventListener('click', closeS12Modal);
    if (typeof onMount === 'function') onMount(byId('s12ModalBody'));
  }

  function closeS12Modal() {
    const host = byId('s12ModalHost');
    if (host) {
      host.classList.add('hidden');
      host.innerHTML = '';
    }
  }

  // ---------- 1. Eyedropper (Native EyeDropper + Canvas Sampler Fallback) ----------
  async function runEyedropper(onPicked) {
    if (typeof window.EyeDropper === 'function') {
      try {
        const picker = new window.EyeDropper();
        const res = await picker.open();
        if (res && res.sRGBHex) {
          toast('Picked color ' + res.sRGBHex);
          if (typeof onPicked === 'function') onPicked(res.sRGBHex);
          return res.sRGBHex;
        }
      } catch (_) {
        // User cancelled or blocked
        return null;
      }
    }
    // Offline fallback: sample from active image element or active slide bg
    const sl = s7Slide();
    const st = s7State();
    const el = sl && st ? (sl.elements || []).find((x) => x.id === st.selectedElId) : null;
    if (el && el.type === 'image' && el.src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = Math.min(320, img.naturalWidth || 320);
          c.height = Math.min(200, img.naturalHeight || 200);
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, c.width, c.height);
          const px = ctx.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
          const hex = E.rgbToHex(px[0], px[1], px[2]);
          toast('Sampled center pixel ' + hex);
          if (typeof onPicked === 'function') onPicked(hex);
          resolve(hex);
        };
        img.onerror = () => resolve(null);
        img.src = el.src;
      });
    }
    const fallbackHex = (sl && sl.bg && sl.bg.startsWith('#')) ? sl.bg : '#2563eb';
    toast('Browser EyeDropper unavailable; sampled slide color ' + fallbackHex);
    if (typeof onPicked === 'function') onPicked(fallbackHex);
    return fallbackHex;
  }

  // ---------- 2. Image Studio (Filters, Masks, Crop, Chroma Key, Deskew) ----------
  function openImageStudio() {
    const sl = s7Slide();
    const st = s7State();
    const el = sl && st ? (sl.elements || []).find((x) => x.id === st.selectedElId && x.type === 'image') : null;
    if (!el) {
      toast('Select an image on the slide first to open Image Studio.');
      return;
    }
    const fl = E.sanitizeFilters(el.filters);
    const mask = el.mask || 'none';
    const crop = el.crop || { left: 0, top: 0, right: 0, bottom: 0 };
    const deskew = E.clampDeskewAngle(el.deskewDeg || 0);
    const altVal = escHtml(String(el.alt || ''));

    const maskOpts = Object.keys(E.SHAPE_MASKS)
      .map((k) => `<option value="${k}" ${mask === k ? 'selected' : ''}>${k.charAt(0).toUpperCase() + k.slice(1)}</option>`)
      .join('');

    openS12Modal('Image Studio — Filters, Mask, Crop, Chroma Key & Deskew', `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:12px;">
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:8px;">Filter Stack</div>
          <label>Brightness (<span id="s12ValBri">${fl.brightness}</span>%)<input id="s12InBri" type="range" min="20" max="200" value="${fl.brightness}" style="width:100%"></label>
          <label>Contrast (<span id="s12ValCon">${fl.contrast}</span>%)<input id="s12InCon" type="range" min="20" max="200" value="${fl.contrast}" style="width:100%"></label>
          <label>Saturation (<span id="s12ValSat">${fl.saturate}</span>%)<input id="s12InSat" type="range" min="0" max="250" value="${fl.saturate}" style="width:100%"></label>
          <label>Grayscale (<span id="s12ValGra">${fl.grayscale}</span>%)<input id="s12InGra" type="range" min="0" max="100" value="${fl.grayscale}" style="width:100%"></label>
          <label>Sepia (<span id="s12ValSep">${fl.sepia}</span>%)<input id="s12InSep" type="range" min="0" max="100" value="${fl.sepia}" style="width:100%"></label>
          <label>Blur (<span id="s12ValBlu">${fl.blur}</span>px)<input id="s12InBlu" type="range" min="0" max="16" value="${fl.blur}" style="width:100%"></label>
          <button id="s12ResetFiltersBtn" type="button" class="s7-btn" style="margin-top:6px;">Reset Filters</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:6px;">Shape Mask &amp; Alt Text</div>
            <label>Mask: <select id="s12MaskSelect" class="s7-select" style="width:100%;margin-top:4px;">${maskOpts}</select></label>
            <label style="display:block;margin-top:6px;">Alt Text (Accessibility):<input id="s12AltInput" type="text" value="${altVal}" placeholder="Describe image..." style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:4px 6px;margin-top:2px;"></label>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:6px;">Crop Margins (%) &amp; Deskew</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <label>Left %<input id="s12CropL" type="number" min="0" max="40" value="${Math.round((crop.left || 0) * 100)}" style="width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
              <label>Right %<input id="s12CropR" type="number" min="0" max="40" value="${Math.round((crop.right || 0) * 100)}" style="width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
              <label>Top %<input id="s12CropT" type="number" min="0" max="40" value="${Math.round((crop.top || 0) * 100)}" style="width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
              <label>Bottom %<input id="s12CropB" type="number" min="0" max="40" value="${Math.round((crop.bottom || 0) * 100)}" style="width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"></label>
            </div>
            <label style="display:block;margin-top:8px;">Deskew Angle (<span id="s12DeskewVal">${deskew}</span>°):
              <input id="s12DeskewRange" type="range" min="-15" max="15" step="0.5" value="${deskew}" style="width:100%;">
            </label>
            <button id="s12AutoDeskewBtn" type="button" class="s7-btn" style="margin-top:4px;">Auto-Deskew</button>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:6px;">Chroma Key Background Remover</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input id="s12ChromaColor" type="color" value="#ffffff" title="Background Color to Remove">
              <button id="s12ChromaPickBtn" type="button" class="s7-btn">Eyedropper</button>
              <label>Tol <input id="s12ChromaTol" type="number" min="5" max="180" value="42" style="width:52px;border:1px solid #cbd5e1;border-radius:4px;padding:2px;"></label>
              <label>Feather <input id="s12ChromaFth" type="number" min="0" max="80" value="12" style="width:52px;border:1px solid #cbd5e1;border-radius:4px;padding:2px;"></label>
            </div>
            <button id="s12ApplyChromaBtn" type="button" class="s7-btn" style="margin-top:8px;background:#0f172a;color:#fff;">Remove Background</button>
          </div>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
        <button id="s12SaveImgStudioBtn" type="button" class="s7-btn" style="background:#2563eb;color:#fff;font-weight:600;">Apply Changes</button>
      </div>
    `, () => {
      const bindVal = (inId, outId) => {
        const inp = byId(inId), out = byId(outId);
        if (inp && out) inp.addEventListener('input', () => { out.textContent = inp.value; });
      };
      bindVal('s12InBri', 's12ValBri');
      bindVal('s12InCon', 's12ValCon');
      bindVal('s12InSat', 's12ValSat');
      bindVal('s12InGra', 's12ValGra');
      bindVal('s12InSep', 's12ValSep');
      bindVal('s12InBlu', 's12ValBlu');
      bindVal('s12DeskewRange', 's12DeskewVal');

      byId('s12ResetFiltersBtn')?.addEventListener('click', () => {
        byId('s12InBri').value = '100'; byId('s12ValBri').textContent = '100';
        byId('s12InCon').value = '100'; byId('s12ValCon').textContent = '100';
        byId('s12InSat').value = '100'; byId('s12ValSat').textContent = '100';
        byId('s12InGra').value = '0'; byId('s12ValGra').textContent = '0';
        byId('s12InSep').value = '0'; byId('s12ValSep').textContent = '0';
        byId('s12InBlu').value = '0'; byId('s12ValBlu').textContent = '0';
      });

      byId('s12ChromaPickBtn')?.addEventListener('click', () => {
        runEyedropper((hex) => {
          const c = byId('s12ChromaColor');
          if (c && hex) c.value = E.normalizeHex(hex) || '#ffffff';
        });
      });

      byId('s12AutoDeskewBtn')?.addEventListener('click', () => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onerror = () => toast('Could not load image for Auto-Deskew.');
        img.onload = () => {
          try {
            const w = 160, h = Math.max(40, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * 160));
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            const rgba = ctx.getImageData(0, 0, w, h).data;
            const gray = new Uint8Array(w * h);
            for (let i = 0; i < w * h; i++) {
              gray[i] = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]);
            }
            const deg = E.estimateDeskewAngle(gray, w, h);
            byId('s12DeskewRange').value = String(deg);
            byId('s12DeskewVal').textContent = String(deg);
            toast('Estimated deskew angle: ' + deg + '°');
          } catch (_) {
            toast('Image pixels blocked by cross-origin security.');
          }
        };
        img.src = el.src;
      });

      byId('s12ApplyChromaBtn')?.addEventListener('click', () => {
        const targetRgb = E.hexToRgb(byId('s12ChromaColor')?.value || '#ffffff');
        const tolRaw = Number(byId('s12ChromaTol')?.value);
        const fthRaw = Number(byId('s12ChromaFth')?.value);
        const tol = Number.isFinite(tolRaw) ? tolRaw : 42;
        const fth = Number.isFinite(fthRaw) ? fthRaw : 12;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onerror = () => toast('Could not load image for Chroma Key.');
        img.onload = () => {
          try {
            const maxDim = 1600;
            const nw = img.naturalWidth || 400;
            const nh = img.naturalHeight || 300;
            const scale = Math.min(1, maxDim / Math.max(nw, nh));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(nw * scale));
            c.height = Math.max(1, Math.round(nh * scale));
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, c.width, c.height);
            const imgData = ctx.getImageData(0, 0, c.width, c.height);
            const removed = E.applyChromaKeyToPixels(imgData.data, targetRgb, tol, fth);
            ctx.putImageData(imgData, 0, 0);
            pushS7Undo();
            el.src = c.toDataURL('image/png');
            scheduleS7Save();
            triggerRerender();
            toast(`Chroma key removed ${removed.toLocaleString()} pixels`);
          } catch (_) {
            toast('Chroma key blocked by cross-origin image security.');
          }
        };
        img.src = el.src;
      });

      byId('s12SaveImgStudioBtn')?.addEventListener('click', () => {
        pushS7Undo();
        el.filters = E.sanitizeFilters({
          brightness: byId('s12InBri')?.value,
          contrast: byId('s12InCon')?.value,
          saturate: byId('s12InSat')?.value,
          grayscale: byId('s12InGra')?.value,
          sepia: byId('s12InSep')?.value,
          blur: byId('s12InBlu')?.value,
        });
        el.mask = byId('s12MaskSelect')?.value || 'none';
        el.alt = (byId('s12AltInput')?.value || '').trim();
        el.deskewDeg = E.clampDeskewAngle(byId('s12DeskewRange')?.value || 0);
        el.crop = {
          left: Math.max(0, Math.min(0.4, (Number(byId('s12CropL')?.value) || 0) / 100)),
          right: Math.max(0, Math.min(0.4, (Number(byId('s12CropR')?.value) || 0) / 100)),
          top: Math.max(0, Math.min(0.4, (Number(byId('s12CropT')?.value) || 0) / 100)),
          bottom: Math.max(0, Math.min(0.4, (Number(byId('s12CropB')?.value) || 0) / 100)),
        };
        scheduleS7Save();
        triggerRerender();
        closeS12Modal();
        toast('Image Studio updates applied');
      });
    });
  }

  // ---------- 3. Arrange, Group, Lock, Distribute & Summary Zoom ----------
  function openArrangeStudio() {
    const sl = s7Slide();
    const dk = s7Deck();
    if (!sl || !dk) return;
    const selIds = getSelectedIds();
    const slideChecks = dk.slides.map((s, idx) => `
      <label style="display:flex;align-items:center;gap:6px;padding:3px 0;">
        <input type="checkbox" class="s12-zoom-chk" value="${idx}" ${idx < 6 ? 'checked' : ''}>
        <span>Slide ${idx + 1}: ${escHtml(E.extractSlideHeading(s, idx))}</span>
      </label>`).join('');

    openS12Modal('Arrange, Group, Lock & Summary Zoom', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Selection (${selIds.length} element${selIds.length === 1 ? '' : 's'} — Shift+Click to multi-select)</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="s7-btn" data-s12-act="group">Group (Ctrl+G)</button>
            <button type="button" class="s7-btn" data-s12-act="ungroup">Ungroup</button>
            <button type="button" class="s7-btn" data-s12-act="lock">Toggle Lock (Ctrl+L)</button>
            <button type="button" class="s7-btn" data-s12-act="selectAll">Select All on Slide</button>
          </div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Align &amp; Equal-Spacing Distribute</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="s7-btn" data-s12-align="left">Align Left</button>
            <button type="button" class="s7-btn" data-s12-align="center">Align Center</button>
            <button type="button" class="s7-btn" data-s12-align="right">Align Right</button>
            <button type="button" class="s7-btn" data-s12-align="top">Align Top</button>
            <button type="button" class="s7-btn" data-s12-align="middle">Align Middle</button>
            <button type="button" class="s7-btn" data-s12-align="bottom">Align Bottom</button>
            <button type="button" class="s7-btn" data-s12-dist="horizontal">Distribute Horizontally (3+)</button>
            <button type="button" class="s7-btn" data-s12-dist="vertical">Distribute Vertically (3+)</button>
          </div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Insert Summary Zoom Slide (Interactive Click-to-Jump)</div>
          <div style="max-height:130px;overflow-y:auto;margin-bottom:8px;">${slideChecks}</div>
          <button id="s12CreateSummaryZoomBtn" type="button" class="s7-btn" style="background:#0f172a;color:#fff;">Create Summary Zoom Slide</button>
        </div>
      </div>
    `, (body) => {
      body.querySelectorAll('[data-s12-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.s12Act;
          const st = s7State();
          if (act === 'selectAll') {
            st.selectedElIds = (sl.elements || []).map((e) => e.id);
            st.selectedElId = st.selectedElIds[0] || null;
            triggerRerender();
            toast(`Selected ${st.selectedElIds.length} elements`);
            return;
          }
          const ids = getSelectedIds();
          if (!ids.length) { toast('Select elements first.'); return; }
          pushS7Undo();
          if (act === 'group') {
            const gid = E.groupElements(sl, ids);
            toast(gid ? 'Grouped elements' : 'Select 2+ unlocked elements to group');
          } else if (act === 'ungroup') {
            const n = E.ungroupElements(sl, ids);
            toast(n ? `Ungrouped ${n} elements` : 'No grouped elements selected');
          } else if (act === 'lock') {
            const n = E.toggleLockElements(sl, ids);
            toast(`Toggled lock on ${n} element(s)`);
          }
          scheduleS7Save();
          triggerRerender();
        });
      });

      body.querySelectorAll('[data-s12-align]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ids = getSelectedIds();
          if (!ids.length) { toast('Select 1+ elements to align.'); return; }
          pushS7Undo();
          const n = E.alignElements(sl, ids, btn.dataset.s12Align, E.STAGE_W, E.STAGE_H);
          scheduleS7Save();
          triggerRerender();
          toast(n ? `Aligned ${n} element(s)` : 'Selected elements are locked');
        });
      });

      body.querySelectorAll('[data-s12-dist]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ids = getSelectedIds();
          if (ids.length < 3) { toast('Select 3+ unlocked elements to distribute.'); return; }
          pushS7Undo();
          const n = E.distributeElements(sl, ids, btn.dataset.s12Dist);
          scheduleS7Save();
          triggerRerender();
          toast(n ? `Distributed ${n} elements evenly` : 'Need 3+ unlocked elements');
        });
      });

      byId('s12CreateSummaryZoomBtn')?.addEventListener('click', () => {
        const indices = Array.from(body.querySelectorAll('.s12-zoom-chk:checked')).map((c) => parseInt(c.value, 10));
        const zoomSlide = E.buildSummaryZoomSlide(dk, indices, 1);
        if (!zoomSlide) { toast('Select at least 1 slide.'); return; }
        pushS7Undo();
        dk.slides.unshift(zoomSlide);
        s7State().activeSlideIdx = 0;
        s7State().selectedElId = null;
        s7State().selectedElIds = [];
        scheduleS7Save();
        triggerRerender();
        closeS12Modal();
        toast('Inserted Summary Zoom slide at Slide 1');
      });
    });
  }

  // ---------- 4. Line & Pie/Donut Vector SVG Chart Builder ----------
  function openChartBuilder() {
    const sl = s7Slide();
    if (!sl) return;
    openS12Modal('Insert Vector SVG Chart (Line / Pie / Donut)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <label>Chart Type:
            <select id="s12ChartType" class="s7-select" style="width:100%;margin-top:3px;">
              <option value="line">Line Chart (Multi-Series)</option>
              <option value="pie">Pie Chart</option>
              <option value="donut">Donut Chart</option>
            </select>
          </label>
          <label>Chart Title:
            <input id="s12ChartTitle" type="text" value="Quarterly Growth" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:4px 6px;margin-top:3px;">
          </label>
        </div>
        <label>Categories (comma-separated):
          <input id="s12ChartLabels" type="text" value="Q1, Q2, Q3, Q4" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:4px 6px;margin-top:3px;">
        </label>
        <label>Series Data (one per line: <code>Name: v1, v2, v3, v4</code> — Pie/Donut uses first line):
          <textarea id="s12ChartSeries" rows="4" style="width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:6px;font-family:monospace;margin-top:3px;">Revenue: 120, 148, 175, 220
Users: 80, 110, 145, 190</textarea>
        </label>
        <div id="s12ChartPreview" style="border:1px solid #e2e8f0;border-radius:8px;height:210px;overflow:hidden;background:#fff;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button id="s12InsertChartBtn" type="button" class="s7-btn" style="background:#2563eb;color:#fff;font-weight:600;">Insert Chart on Slide</button>
        </div>
      </div>
    `, () => {
      function buildCurrentSpec() {
        const kind = byId('s12ChartType')?.value || 'line';
        const title = (byId('s12ChartTitle')?.value || 'Chart').trim();
        const labels = (byId('s12ChartLabels')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
        const lines = (byId('s12ChartSeries')?.value || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        const series = lines.map((ln, idx) => {
          const parts = ln.split(':');
          const name = parts.length > 1 ? parts[0].trim() : `Series ${idx + 1}`;
          const valsStr = parts.length > 1 ? parts.slice(1).join(':') : parts[0];
          const values = valsStr.split(',').map((v) => Number(v.trim())).map((n) => Number.isFinite(n) ? n : 0);
          return { name, values };
        });
        if (kind === 'line') return { kind: 'line', title, labels, series };
        return { kind, donut: kind === 'donut', title, labels, values: (series[0] && series[0].values) || [40, 35, 25] };
      }

      function renderPreview() {
        const spec = buildCurrentSpec();
        const svg = spec.kind === 'line' ? E.buildSlideLineChartSvg(spec) : E.buildSlidePieChartSvg(spec);
        const box = byId('s12ChartPreview');
        if (box) box.innerHTML = svg;
      }

      ['s12ChartType', 's12ChartTitle', 's12ChartLabels', 's12ChartSeries'].forEach((id) => {
        byId(id)?.addEventListener('input', renderPreview);
        byId(id)?.addEventListener('change', renderPreview);
      });
      renderPreview();

      byId('s12InsertChartBtn')?.addEventListener('click', () => {
        const spec = buildCurrentSpec();
        pushS7Undo();
        const el = {
          id: 'el_cht_' + Math.random().toString(36).slice(2, 9),
          type: 'chart',
          x: 180,
          y: 110,
          w: 580,
          h: 340,
          chartSpec: spec,
        };
        sl.elements.push(el);
        s7State().selectedElId = el.id;
        s7State().selectedElIds = [el.id];
        scheduleS7Save();
        triggerRerender();
        closeS12Modal();
        toast('Inserted ' + spec.kind + ' chart');
      });
    });
  }

  // ---------- 5. Slide Transitions ----------
  function openTransitionsModal() {
    const sl = s7Slide();
    const dk = s7Deck();
    if (!sl || !dk) return;
    const cur = E.normalizeTransition(sl.transition);
    const opts = E.TRANSITION_TYPES.map((t) => `<option value="${t}" ${cur.type === t ? 'selected' : ''}>${t}</option>`).join('');
    openS12Modal('Slide Transitions (Fade / Push / Wipe)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:10px;">
        <label>Transition Type:
          <select id="s12TransType" class="s7-select" style="width:100%;margin-top:4px;">${opts}</select>
        </label>
        <label>Duration (<span id="s12TransDurVal">${cur.duration}</span> ms):
          <input id="s12TransDur" type="range" min="200" max="1200" step="50" value="${cur.duration}" style="width:100%;">
        </label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button id="s12TransApplySlide" type="button" class="s7-btn" style="background:#2563eb;color:#fff;">Apply to Slide</button>
          <button id="s12TransApplyAll" type="button" class="s7-btn" style="background:#0f172a;color:#fff;">Apply to All Slides</button>
        </div>
      </div>
    `, () => {
      byId('s12TransDur')?.addEventListener('input', (ev) => {
        const out = byId('s12TransDurVal');
        if (out) out.textContent = ev.target.value;
      });
      byId('s12TransApplySlide')?.addEventListener('click', () => {
        pushS7Undo();
        sl.transition = E.normalizeTransition({ type: byId('s12TransType').value, duration: byId('s12TransDur').value });
        scheduleS7Save();
        closeS12Modal();
        toast('Transition set: ' + sl.transition.type);
      });
      byId('s12TransApplyAll')?.addEventListener('click', () => {
        pushS7Undo();
        const tr = E.normalizeTransition({ type: byId('s12TransType').value, duration: byId('s12TransDur').value });
        dk.slides.forEach((s) => { s.transition = { ...tr }; });
        scheduleS7Save();
        closeS12Modal();
        toast(`Applied ${tr.type} transition to all ${dk.slides.length} slides`);
      });
    });
  }

  // ---------- 6. Dual-Window Presenter View (BroadcastChannel), Rehearsal Timer & Virtual Laser Dot ----------
  let presenterChannel = null;
  let presenterPopup = null;
  const rehearsal = {
    active: false,
    startedAt: 0,
    slideStartedAt: 0,
    pausedMs: 0,
    paused: false,
    pauseStart: 0,
    timerId: null,
    splits: [],
  };
  let laserActive = false;

  function ensureBroadcastChannel() {
    if (!presenterChannel && typeof BroadcastChannel === 'function') {
      presenterChannel = new BroadcastChannel(PRESENTER_CHANNEL_NAME);
      presenterChannel.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || typeof msg !== 'object') return;
        const api = s7();
        if (!api || !api.getState || !api.getState().present.active) return;
        if (msg.type === 'nav' && typeof api.presentAdvance === 'function') {
          api.presentAdvance(msg.dir);
        } else if (msg.type === 'jump' && typeof api.presentJumpTo === 'function') {
          api.presentJumpTo(msg.index);
        } else if (msg.type === 'screen') {
          togglePresentCurtain(msg.mode);
        } else if (msg.type === 'exit' && typeof api.exitPresentMode === 'function') {
          api.exitPresentMode();
        }
      };
    }
    return presenterChannel;
  }

  function broadcastPresenterState() {
    const ch = ensureBroadcastChannel();
    const dk = s7Deck();
    const st = s7State();
    if (!ch || !dk || !st) return;
    const idx = st.present.active ? st.present.slideIdx : st.activeSlideIdx;
    const cur = dk.slides[idx];
    const next = dk.slides[idx + 1] || null;
    ch.postMessage({
      type: 'state',
      deckTitle: dk.title || 'Presentation',
      slideIdx: idx,
      total: dk.slides.length,
      currentHeading: cur ? E.extractSlideHeading(cur, idx) : '',
      currentNotes: (cur && cur.notes) || '(No speaker notes on this slide)',
      nextHeading: next ? E.extractSlideHeading(next, idx + 1) : 'End of presentation',
      elapsedMs: getRehearsalElapsedMs(),
      slideElapsedMs: getSlideElapsedMs(),
    });
  }

  function getRehearsalElapsedMs() {
    if (!rehearsal.active) return 0;
    const now = rehearsal.paused ? rehearsal.pauseStart : Date.now();
    return Math.max(0, now - rehearsal.startedAt - rehearsal.pausedMs);
  }

  function getSlideElapsedMs() {
    if (!rehearsal.active) return 0;
    const now = rehearsal.paused ? rehearsal.pauseStart : Date.now();
    return Math.max(0, now - rehearsal.slideStartedAt);
  }

  function formatMMSS(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
  }

  function startRehearsalTimer() {
    rehearsal.active = true;
    rehearsal.startedAt = Date.now();
    rehearsal.slideStartedAt = Date.now();
    rehearsal.pausedMs = 0;
    rehearsal.paused = false;
    rehearsal.splits = [];
    clearInterval(rehearsal.timerId);
    rehearsal.timerId = setInterval(() => {
      const badge = byId('s12PresTimerBadge');
      if (badge) badge.textContent = formatMMSS(getRehearsalElapsedMs());
      broadcastPresenterState();
    }, 1000);
  }

  function recordSlideSplit(prevIdx) {
    if (!rehearsal.active) return;
    const dur = getSlideElapsedMs();
    rehearsal.splits.push({ slideIndex: prevIdx, durationMs: dur });
    rehearsal.slideStartedAt = Date.now();
  }

  function resetPresenterExtras() {
    laserActive = false;
    const dot = byId('s12LaserDot');
    if (dot) dot.style.display = 'none';
    const lBtn = byId('s12PresLaserBtn');
    if (lBtn) lBtn.classList.remove('is-active');
    const ov = byId('s7PresentOverlay');
    if (ov) ov.style.cursor = '';
    const curtain = byId('s12PresentCurtain');
    if (curtain) { curtain.style.display = 'none'; curtain.dataset.mode = ''; }
  }

  function stopRehearsalTimer() {
    clearInterval(rehearsal.timerId);
    rehearsal.active = false;
    resetPresenterExtras();
  }

  function togglePresentCurtain(mode) {
    const ov = byId('s7PresentOverlay');
    if (!ov) return;
    let curtain = byId('s12PresentCurtain');
    if (!curtain) {
      curtain = document.createElement('div');
      curtain.id = 's12PresentCurtain';
      curtain.style.cssText = 'position:fixed;inset:0;z-index:9998;display:none;pointer-events:none;';
      ov.appendChild(curtain);
    }
    if (curtain.dataset.mode === mode && curtain.style.display === 'block') {
      curtain.style.display = 'none';
      curtain.dataset.mode = '';
    } else {
      curtain.style.background = mode === 'white' ? '#ffffff' : '#000000';
      curtain.style.display = 'block';
      curtain.dataset.mode = mode;
    }
  }

  function openDualWindowPresenter() {
    ensureBroadcastChannel();
    const api = s7();
    if (api && typeof api.startPresentMode === 'function') api.startPresentMode();
    startRehearsalTimer();

    const popupHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>SDS Presenter Console</title>
      <style>
        body{margin:0;font-family:Inter,system-ui,sans-serif;background:#0f172a;color:#f8fafc;padding:16px;display:flex;flex-direction:column;gap:14px;}
        .row{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;}
        .card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:14px;}
        .timer{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;color:#38bdf8;}
        button{background:#334155;color:#f8fafc;border:1px solid #475569;border-radius:8px;padding:8px 14px;cursor:pointer;font-weight:600;}
        button:hover{background:#475569;}
        .notes{white-space:pre-wrap;font-size:16px;line-height:1.55;min-height:140px;color:#e2e8f0;}
      </style></head><body>
      <div class="row">
        <div><div id="pDeck" style="font-size:13px;color:#94a3b8;">Presenter View</div><div id="pSlide" style="font-size:20px;font-weight:700;">Slide 1</div></div>
        <div style="text-align:right;"><div style="font-size:11px;color:#94a3b8;">REHEARSAL TIMER</div><div id="pTimer" class="timer">00:00</div></div>
      </div>
      <div class="card"><div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">SPEAKER NOTES</div><div id="pNotes" class="notes">Waiting for sync...</div></div>
      <div class="card"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">NEXT SLIDE</div><div id="pNext" style="font-size:15px;font-weight:600;">—</div></div>
      <div class="row">
        <div style="display:flex;gap:8px;">
          <button onclick="ch&&ch.postMessage({type:'nav',dir:-1})">◀ Prev</button>
          <button onclick="ch&&ch.postMessage({type:'nav',dir:1})">Next ▶</button>
        </div>
        <div style="display:flex;gap:8px;">
          <button onclick="ch&&ch.postMessage({type:'screen',mode:'black'})">Black Screen</button>
          <button onclick="ch&&ch.postMessage({type:'screen',mode:'white'})">White Screen</button>
          <button onclick="ch&&ch.postMessage({type:'exit'});window.close();">End Show</button>
        </div>
      </div>
      <script>
        let ch = null;
        try { if (typeof BroadcastChannel !== 'undefined') ch = new BroadcastChannel('${PRESENTER_CHANNEL_NAME}'); } catch (_) {}
        function fmt(ms){const s=Math.max(0,Math.floor(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
        if (ch) ch.onmessage = (e) => {
          const d = e.data; if (!d || d.type !== 'state') return;
          document.getElementById('pDeck').textContent = d.deckTitle;
          document.getElementById('pSlide').textContent = 'Slide ' + (d.slideIdx + 1) + ' / ' + d.total + ' — ' + d.currentHeading;
          document.getElementById('pNotes').textContent = d.currentNotes;
          document.getElementById('pNext').textContent = d.nextHeading;
          document.getElementById('pTimer').textContent = fmt(d.elapsedMs);
        };
      <\/script></body></html>`;

    try {
      presenterPopup = window.open('', 'sdsPresenterConsole', 'width=720,height=560,noopener=no');
      if (presenterPopup) {
        presenterPopup.document.open();
        presenterPopup.document.write(popupHtml);
        presenterPopup.document.close();
        setTimeout(broadcastPresenterState, 180);
        toast('Dual-Window Presenter Console opened');
        return;
      }
    } catch (_) {}
    // Fallback if popup blocked: show speaker notes drawer inside overlay
    const st = s7State();
    if (st) st.present.showNotes = true;
    byId('s7PresentNotesBox')?.classList.remove('hidden');
    toast('Popup blocked — using built-in Presenter Notes & Timer');
  }

  function setupPresentOverlayExtras() {
    const ov = byId('s7PresentOverlay');
    const hud = ov ? ov.querySelector('.s7-present-hud') : null;
    if (!ov || !hud || byId('s12PresLaserBtn')) return;

    // Virtual Laser Dot (ephemeral cursor dot — NO ink/drawing strokes)
    const dot = document.createElement('div');
    dot.id = 's12LaserDot';
    dot.style.cssText = 'position:fixed;width:14px;height:14px;border-radius:50%;background:radial-gradient(circle,#fff 0%,#ef4444 45%,rgba(239,68,68,0) 75%);box-shadow:0 0 12px 4px rgba(239,68,68,0.85);pointer-events:none;z-index:10002;display:none;transform:translate(-50%,-50%);';
    ov.appendChild(dot);

    ov.addEventListener('pointermove', (ev) => {
      if (!laserActive) return;
      dot.style.left = ev.clientX + 'px';
      dot.style.top = ev.clientY + 'px';
    });

    const timerBadge = document.createElement('span');
    timerBadge.id = 's12PresTimerBadge';
    timerBadge.style.cssText = 'font-variant-numeric:tabular-nums;font-size:12px;font-weight:700;padding:2px 8px;border-radius:6px;background:rgba(15,23,42,0.75);color:#38bdf8;';
    timerBadge.textContent = '00:00';

    const laserBtn = document.createElement('button');
    laserBtn.id = 's12PresLaserBtn';
    laserBtn.type = 'button';
    laserBtn.className = 's7-btn';
    laserBtn.textContent = 'Laser (L)';
    laserBtn.addEventListener('click', () => {
      laserActive = !laserActive;
      laserBtn.classList.toggle('is-active', laserActive);
      dot.style.display = laserActive ? 'block' : 'none';
      ov.style.cursor = laserActive ? 'none' : '';
    });

    const dualBtn = document.createElement('button');
    dualBtn.id = 's12PresDualBtn';
    dualBtn.type = 'button';
    dualBtn.className = 's7-btn';
    dualBtn.textContent = 'Presenter View';
    dualBtn.addEventListener('click', openDualWindowPresenter);

    hud.insertBefore(timerBadge, byId('s7PresExitBtn'));
    hud.insertBefore(laserBtn, byId('s7PresExitBtn'));
    hud.insertBefore(dualBtn, byId('s7PresExitBtn'));

    document.addEventListener('keydown', (ev) => {
      const st = s7State();
      if (!st || !st.present.active) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const ae = document.activeElement;
      if (ae && (['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) || ae.isContentEditable)) return;
      if (ev.key === 'l' || ev.key === 'L') {
        laserBtn.click();
      } else if (ev.key === 'b' || ev.key === 'B') {
        togglePresentCurtain('black');
      } else if (ev.key === 'w' || ev.key === 'W') {
        togglePresentCurtain('white');
      }
    });
  }

  // ---------- 7. WCAG Contrast Checker, Deck Health Audit & Handout/Script Export ----------
  function openAuditExportModal() {
    const dk = s7Deck();
    if (!dk) return;
    const health = E.auditDeckHealth(dk, E.STAGE_W, E.STAGE_H);
    const contrast = E.auditDeckContrast(dk);

    const contrastRows = contrast.issues.length
      ? contrast.issues.map((ci, idx) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #f1f5f9;">
          <div><strong>Slide ${ci.slideIndex + 1}</strong> · ${ci.ratio}:1 (need ${ci.required}:1) — "${escHtml(ci.snippet)}"</div>
          <button type="button" class="s7-btn s12-fix-contrast" data-idx="${idx}" style="background:#059669;color:#fff;">Auto-Fix (${ci.suggestedFg})</button>
        </div>`).join('')
      : '<div style="color:#059669;padding:6px 0;">All checked text elements pass WCAG AA contrast!</div>';

    const healthRows = health.issues.length
      ? health.issues.map((it) => `<div style="padding:4px 0;border-bottom:1px solid #f1f5f9;"><strong>[${escHtml(it.code)}]</strong> ${escHtml(it.message)}</div>`).join('')
      : '<div style="color:#059669;padding:6px 0;">No deck health issues found (Score: 100/100).</div>';

    openS12Modal(`Deck Audit (Score: ${health.score}/100) & Handout Exports`, `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">WCAG AA Contrast Checker (${contrast.totalChecked} checked, ${contrast.failures} issue${contrast.failures === 1 ? '' : 's'})</div>
          <div style="max-height:130px;overflow-y:auto;">${contrastRows}</div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Deck Health Audit</div>
          <div style="max-height:150px;overflow-y:auto;">${healthRows}</div>
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">Handout &amp; Speaker Script Export</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button id="s12ExportHandoutPdfBtn" type="button" class="s7-btn" style="background:#2563eb;color:#fff;">Export Lined Notes Handout (PDF)</button>
            <button id="s12ExportScriptMdBtn" type="button" class="s7-btn">Export Speaker Script (.md)</button>
            <button id="s12ExportScriptTxtBtn" type="button" class="s7-btn">Export Speaker Script (.txt)</button>
          </div>
        </div>
      </div>
    `, (body) => {
      body.querySelectorAll('.s12-fix-contrast').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ci = contrast.issues[parseInt(btn.dataset.idx, 10)];
          if (!ci) return;
          const sl = dk.slides[ci.slideIndex];
          const el = sl && (sl.elements || []).find((x) => x.id === ci.elementId);
          if (el) {
            pushS7Undo();
            el.color = ci.suggestedFg;
            scheduleS7Save();
            triggerRerender();
            toast(`Updated text color to ${ci.suggestedFg}`);
            openAuditExportModal();
          }
        });
      });

      byId('s12ExportHandoutPdfBtn')?.addEventListener('click', async () => {
        try {
          const bytes = await E.buildLinedHandoutPdfBytes(dk, window.PDFLib);
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = (dk.title || 'presentation').replace(/[^\w.-]+/g, '_') + '_handout.pdf';
          window.__sdsClickAnchor(a);
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          toast('Exported Lined Notes Handout PDF');
        } catch (err) {
          toast('Handout PDF failed: ' + (err.message || err));
        }
      });

      const downloadText = (ext) => {
        const content = E.buildSpeakerScriptText(dk, ext);
        const blob = new Blob([content], { type: ext === 'md' ? 'text/markdown' : 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (dk.title || 'presentation').replace(/[^\w.-]+/g, '_') + '_script.' + ext;
        window.__sdsClickAnchor(a);
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        toast(`Exported speaker script (.${ext})`);
      };
      byId('s12ExportScriptMdBtn')?.addEventListener('click', () => downloadText('md'));
      byId('s12ExportScriptTxtBtn')?.addEventListener('click', () => downloadText('txt'));
    });
  }

  // ---------- 8. Clipboard History (10 Items) & Offline Templates Gallery ----------
  function openClipboardModal() {
    const items = clipHistory.list();
    const listHtml = items.length
      ? items.map((it) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;">
          <div style="min-width:0;flex:1;">
            <div style="font-size:11px;color:#64748b;">${it.pinned ? '📌 ' : ''}${escHtml(String(it.kind || '').toUpperCase())}</div>
            <div style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(it.label)}</div>
          </div>
          <div style="display:flex;gap:4px;">
            <button type="button" class="s7-btn s12-cb-paste" data-id="${escHtml(it.id)}">Paste</button>
            <button type="button" class="s7-btn s12-cb-pin" data-id="${escHtml(it.id)}">${it.pinned ? 'Unpin' : 'Pin'}</button>
            <button type="button" class="s7-btn s12-cb-del" data-id="${escHtml(it.id)}">✕</button>
          </div>
        </div>`).join('')
      : '<div style="color:#64748b;font-size:12px;padding:12px 0;">Clipboard history is empty. Copy text or slide elements to capture up to 10 items.</div>';

    openS12Modal('Clipboard History (Last 10 Items)', `
      <div style="font-size:12px;">
        ${listHtml}
        <div style="display:flex;justify-content:flex-end;margin-top:8px;">
          <button id="s12CbClearBtn" type="button" class="s7-btn">Clear Unpinned</button>
        </div>
      </div>
    `, (body) => {
      body.querySelectorAll('.s12-cb-paste').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const item = clipHistory.list().find((x) => x.id === btn.dataset.id);
          if (!item) return;
          if (item.kind === 'slide-element' && item.payload && s7Slide() && !byId('s7SlidesWorkspace')?.classList.contains('hidden')) {
            pushS7Undo();
            const copy = JSON.parse(JSON.stringify(item.payload));
            copy.id = 'el_' + Math.random().toString(36).slice(2, 9);
            copy.x = (copy.x || 80) + 24;
            copy.y = (copy.y || 80) + 24;
            delete copy.locked;
            delete copy.groupId;
            s7Slide().elements.push(copy);
            s7State().selectedElId = copy.id;
            s7State().selectedElIds = [copy.id];
            scheduleS7Save();
            triggerRerender();
            closeS12Modal();
            toast('Pasted element onto slide');
            return;
          }
          try { await navigator.clipboard.writeText(item.text); } catch (_) {}
          if (s7Slide() && !byId('s7SlidesWorkspace')?.classList.contains('hidden')) {
            pushS7Undo();
            const el = {
              id: 'el_' + Math.random().toString(36).slice(2, 9),
              type: 'text', x: 96, y: 120, w: 680, h: 120,
              text: item.text, fontFamily: 'Inter, sans-serif', fontSize: 22, color: '#0f172a',
            };
            s7Slide().elements.push(el);
            s7State().selectedElId = el.id;
            scheduleS7Save();
            triggerRerender();
          }
          closeS12Modal();
          toast('Pasted from Clipboard History');
        });
      });
      body.querySelectorAll('.s12-cb-pin').forEach((btn) => {
        btn.addEventListener('click', () => { clipHistory.togglePin(btn.dataset.id); saveClipHistory(); openClipboardModal(); });
      });
      body.querySelectorAll('.s12-cb-del').forEach((btn) => {
        btn.addEventListener('click', () => { clipHistory.remove(btn.dataset.id); saveClipHistory(); openClipboardModal(); });
      });
      byId('s12CbClearBtn')?.addEventListener('click', () => { clipHistory.clear(true); saveClipHistory(); openClipboardModal(); });
    });
  }

  function openTemplatesGallery() {
    const cards = E.OFFLINE_TEMPLATES.map((tpl) => `
      <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;background:#fff;">
        <div>
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#2563eb;">${escHtml(tpl.studio)} · ${escHtml(tpl.category)}</div>
          <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:2px;">${escHtml(tpl.title)}</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">${escHtml(tpl.description)}</div>
        </div>
        <button type="button" class="s7-btn s12-use-tpl" data-tpl="${escHtml(tpl.id)}" style="background:#0f172a;color:#fff;">Use Template</button>
      </div>`).join('');

    openS12Modal('Offline Templates Gallery (Slides · Word · Excel)', `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;">${cards}</div>
    `, (body) => {
      body.querySelectorAll('.s12-use-tpl').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tpl = E.OFFLINE_TEMPLATES.find((t) => t.id === btn.dataset.tpl);
          if (!tpl) return;
          if (tpl.studio === 'slides' && s7State()) {
            const st = s7State();
            const uid = () => 'el_' + Math.random().toString(36).slice(2, 9);
            const newDeck = {
              id: 'dk_' + Math.random().toString(36).slice(2, 9),
              title: tpl.title,
              themeKey: 'clean_light',
              updatedAt: Date.now(),
              slides: tpl.slides.map((s) => ({
                id: 'sl_' + Math.random().toString(36).slice(2, 9),
                layout: 'title_content',
                bg: s.bg,
                notes: '',
                transition: { type: 'fade', duration: 400 },
                elements: [
                  { id: uid(), type: 'text', x: 80, y: 64, w: 1120, h: 96, text: s.title, fontFamily: 'Inter, sans-serif', fontSize: 42, bold: true, color: s.fg, align: 'left' },
                  { id: uid(), type: 'text', x: 80, y: 184, w: 1120, h: 460, text: s.body, fontFamily: 'Inter, sans-serif', fontSize: 24, color: s.fg, align: 'left' },
                ],
              })),
            };
            st.decks.unshift(newDeck);
            st.activeDeckId = newDeck.id;
            st.activeSlideIdx = 0;
            st.selectedElId = null;
            st.selectedElIds = [];
            window.__sdsV6S3?.setWorkspaceMode?.('slides');
            scheduleS7Save();
            triggerRerender();
            closeS12Modal();
            toast('Created deck from template: ' + tpl.title);
          } else if (tpl.studio === 'word') {
            window.__sdsV6S3?.setWorkspaceMode?.('word');
            const ed = byId('s3WordEditor');
            if (ed) ed.innerHTML = tpl.html;
            closeS12Modal();
            toast('Loaded Word template: ' + tpl.title);
          } else if (tpl.studio === 'sheets') {
            window.__sdsV6S3?.setWorkspaceMode?.('sheet');
            const api5 = window.__sdsV6S5;
            if (api5 && typeof api5.initSheetOnce === 'function') {
              Promise.resolve(api5.initSheetOnce()).then(() => {
                const wb = api5.activeWb && api5.activeWb();
                if (wb && typeof api5.makeSheet === 'function' && typeof api5.setCellValue === 'function') {
                  if (typeof api5.pushUndoSnapshot === 'function') api5.pushUndoSnapshot();
                  const newSh = api5.makeSheet(tpl.title.slice(0, 28));
                  wb.sheets.push(newSh);
                  wb.activeSheetIdx = wb.sheets.length - 1;
                  tpl.rows.forEach((row, r) => {
                    row.forEach((val, c) => { api5.setCellValue(r, c, val); });
                  });
                  if (typeof api5.renderWorkbookControls === 'function') api5.renderWorkbookControls();
                  if (typeof api5.recalcAndRender === 'function') api5.recalcAndRender();
                  if (typeof api5.scheduleSave === 'function') api5.scheduleSave();
                  toast('Created Excel sheet from template: ' + tpl.title);
                } else {
                  clipHistory.push({ kind: 'text', label: tpl.title, text: tpl.rows.map((r) => r.join('\t')).join('\n') });
                  saveClipHistory();
                  toast('Excel template copied to Clipboard History');
                }
              });
            } else {
              clipHistory.push({ kind: 'text', label: tpl.title, text: tpl.rows.map((r) => r.join('\t')).join('\n') });
              saveClipHistory();
              toast('Excel template copied to Clipboard History');
            }
            closeS12Modal();
          }
        });
      });
    });
  }

  // ---------- 9. Tablet Long-Press Context Menu ----------
  function setupTabletLongPress() {
    const stage = byId('s7Stage');
    if (!stage || stage.dataset.s12LongPressBound) return;
    stage.dataset.s12LongPressBound = '1';

    let lpTimer = null;
    let startX = 0, startY = 0;

    function hideCtxMenu() {
      byId('s12TouchCtxMenu')?.remove();
    }

    function showCtxMenu(x, y, elId) {
      hideCtxMenu();
      const sl = s7Slide();
      const st = s7State();
      if (!sl || !st) return;
      const el = (sl.elements || []).find((e) => e.id === elId);
      if (el) {
        st.selectedElId = el.id;
        if (!Array.isArray(st.selectedElIds) || !st.selectedElIds.includes(el.id)) st.selectedElIds = [el.id];
        triggerRerender();
      }
      const menu = document.createElement('div');
      menu.id = 's12TouchCtxMenu';
      menu.style.cssText = `position:fixed;left:${Math.min(x, window.innerWidth - 180)}px;top:${Math.min(y, window.innerHeight - 240)}px;z-index:10050;background:#0f172a;color:#f8fafc;border-radius:10px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,0.35);display:flex;flex-direction:column;gap:4px;min-width:160px;font-size:13px;`;
      const actions = [
        { lbl: 'Copy to History', run: () => { if (el) { clipHistory.push({ kind: 'slide-element', label: (el.text || el.type), text: el.text || '', payload: el }); saveClipHistory(); toast('Copied to Clipboard History'); } } },
        { lbl: el && el.locked ? 'Unlock Element' : 'Lock Element', run: () => { if (el) { pushS7Undo(); E.toggleLockElements(sl, [el.id]); scheduleS7Save(); triggerRerender(); } } },
        { lbl: 'Duplicate', run: () => byId('s7DupElBtn')?.click() },
        { lbl: 'Bring to Front', run: () => byId('s7BringFrontBtn')?.click() },
        { lbl: 'Send to Back', run: () => byId('s7SendBackBtn')?.click() },
        { lbl: 'Delete', run: () => { if (el && el.locked) { toast('Element is locked'); return; } byId('s7DelElBtn')?.click(); } },
      ];
      actions.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = a.lbl;
        b.style.cssText = 'text-align:left;padding:8px 10px;border:none;background:transparent;color:#f8fafc;border-radius:6px;cursor:pointer;';
        b.addEventListener('click', () => { hideCtxMenu(); a.run(); });
        menu.appendChild(b);
      });
      document.body.appendChild(menu);
      const onOutsidePointerDown = (ev) => {
        if (byId('s12TouchCtxMenu')?.contains(ev.target)) return;
        document.removeEventListener('pointerdown', onOutsidePointerDown);
        hideCtxMenu();
      };
      setTimeout(() => document.addEventListener('pointerdown', onOutsidePointerDown), 0);
    }

    stage.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1) { clearTimeout(lpTimer); return; }
      const t = ev.touches[0];
      startX = t.clientX; startY = t.clientY;
      const elNode = ev.target.closest('.s7-el');
      if (!elNode) return;
      lpTimer = setTimeout(() => {
        showCtxMenu(startX, startY, elNode.dataset.elId);
      }, 500);
    }, { passive: true });

    stage.addEventListener('touchmove', (ev) => {
      if (!lpTimer || !ev.touches.length) return;
      const t = ev.touches[0];
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) {
        clearTimeout(lpTimer); lpTimer = null;
      }
    }, { passive: true });

    stage.addEventListener('touchend', () => { clearTimeout(lpTimer); lpTimer = null; }, { passive: true });
    stage.addEventListener('touchcancel', () => { clearTimeout(lpTimer); lpTimer = null; }, { passive: true });
  }

  // ---------- 10. Mount Contextual Controls inside #s7SlidesWorkspace (Zero Layer-1 Bloat) ----------
  function mountS12ToolbarButtons() {
    const ribbon = document.querySelector('#s7SlidesWorkspace .s7-ribbon');
    if (!ribbon || byId('s12ImageStudioBtn')) return;

    const sep = document.createElement('span');
    sep.className = 's7-sep';
    ribbon.appendChild(sep);

    const btns = [
      { id: 's12EyedropperBtn', text: 'Eyedropper', title: 'Sample color from screen or slide image', fn: () => runEyedropper((hex) => { const inp = byId('s7FillColor'); if (inp && hex) { inp.value = E.normalizeHex(hex) || '#2563eb'; inp.dispatchEvent(new Event('input')); } }) },
      { id: 's12ImageStudioBtn', text: 'Img Studio', title: 'Filters, Masks, Crop, Chroma Key & Deskew', fn: openImageStudio },
      { id: 's12ArrangeBtn', text: 'Arrange', title: 'Group, Lock, Align, Distribute & Summary Zoom', fn: openArrangeStudio },
      { id: 's12ChartBtn', text: '+ Chart', title: 'Insert Line / Pie / Donut SVG Chart', fn: openChartBuilder },
      { id: 's12TransitionsBtn', text: 'Transitions', title: 'Fade, Push & Wipe Slide Transitions', fn: openTransitionsModal },
      { id: 's12PresenterBtn', text: 'Presenter', title: 'Dual-Window Presenter View & Rehearsal Timer', fn: openDualWindowPresenter },
      { id: 's12AuditExportBtn', text: 'Audit/Handout', title: 'WCAG Contrast, Deck Health, Lined Handout PDF & Script', fn: openAuditExportModal },
      { id: 's12TemplatesBtn', text: 'Templates', title: 'Offline Templates Gallery', fn: openTemplatesGallery },
      { id: 's12ClipboardBtn', text: 'Clip (10)', title: 'Clipboard History (Ctrl+Shift+V)', fn: openClipboardModal },
    ];

    btns.forEach((cfg) => {
      const b = document.createElement('button');
      b.id = cfg.id;
      b.type = 'button';
      b.className = 's7-btn';
      b.textContent = cfg.text;
      b.title = cfg.title;
      b.addEventListener('click', cfg.fn);
      ribbon.appendChild(b);
    });
  }

  // Global copy capture + shortcuts (Ctrl+G, Ctrl+Shift+G, Ctrl+L, Ctrl+Shift+V)
  document.addEventListener('copy', () => {
    const ae = document.activeElement;
    if (ae && (ae.type === 'password' || ae.closest?.('[data-sensitive], [data-private]'))) return;
    const sel = String(window.getSelection ? window.getSelection() : '').trim();
    if (sel) {
      clipHistory.push({ kind: 'text', text: sel });
      saveClipHistory();
    }
  });

  document.addEventListener('keydown', (ev) => {
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && ev.shiftKey && ev.key.toLowerCase() === 'v') {
      ev.preventDefault();
      openClipboardModal();
      return;
    }
    const ws = byId('s7SlidesWorkspace');
    if (!ws || ws.classList.contains('hidden')) return;
    const tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (ev.target && ev.target.isContentEditable)) return;

    if (mod && ev.key.toLowerCase() === 'g') {
      ev.preventDefault();
      const sl = s7Slide();
      const ids = getSelectedIds();
      if (!sl || !ids.length) return;
      pushS7Undo();
      if (ev.shiftKey) {
        const n = E.ungroupElements(sl, ids);
        toast(n ? `Ungrouped ${n} elements` : 'Nothing to ungroup');
      } else {
        const gid = E.groupElements(sl, ids);
        toast(gid ? 'Grouped elements' : 'Select 2+ unlocked elements');
      }
      scheduleS7Save();
      triggerRerender();
    } else if (mod && ev.key.toLowerCase() === 'l') {
      ev.preventDefault();
      const sl = s7Slide();
      const ids = getSelectedIds();
      if (!sl || !ids.length) return;
      pushS7Undo();
      const n = E.toggleLockElements(sl, ids);
      scheduleS7Save();
      triggerRerender();
      toast(`Toggled lock on ${n} element(s)`);
    }
  });

  // Register Ctrl+K Command Palette entries
  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Slides: Image Studio (Chroma Key, Filters, Masks, Deskew)', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openImageStudio(); } },
    { label: 'Slides: Arrange (Group, Lock, Align, Distribute, Summary Zoom)', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openArrangeStudio(); } },
    { label: 'Slides: Insert Vector Line / Pie / Donut Chart', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openChartBuilder(); } },
    { label: 'Slides: Slide Transitions (Fade / Push / Wipe)', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openTransitionsModal(); } },
    { label: 'Slides: Dual-Window Presenter View & Rehearsal Timer', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openDualWindowPresenter(); } },
    { label: 'Slides: WCAG Contrast Checker & Deck Health Audit', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openAuditExportModal(); } },
    { label: 'Suite: Offline Templates Gallery', run: openTemplatesGallery },
    { label: 'Suite: Clipboard History (Last 10 Items)', run: openClipboardModal },
  ]);

  // Bake SVG charts & image Studio effects (filters/crop/mask/deskew) into PNGs for PDF & PPTX export
  async function rasterizeSvgToPng(svgStr, w, h) {
    return new Promise((resolve) => {
      try {
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          try {
            c.width = Math.min(2400, Math.max(200, Math.round(w * 2)));
            c.height = Math.min(2400, Math.max(120, Math.round(h * 2)));
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/png'));
          } catch (_) {
            resolve(null);
          } finally {
            try { URL.revokeObjectURL(url); } catch (_) {}
            c.width = 0;
            c.height = 0;
          }
        };
        img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
        img.src = url;
      } catch (_) { resolve(null); }
    });
  }

  async function bakeImageElementToPng(el) {
    return new Promise((resolve) => {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const nw = img.naturalWidth || 400, nh = img.naturalHeight || 300;
          const cr = E.computeCropRect(nw, nh, el.crop);
          const scale = Math.min(1, 1600 / Math.max(cr.sw, cr.sh));
          const cw = Math.max(1, Math.round(cr.sw * scale));
          const ch = Math.max(1, Math.round(cr.sh * scale));
          const c = document.createElement('canvas');
          try {
            c.width = cw; c.height = ch;
            const ctx = c.getContext('2d');
            ctx.save();
            if (el.mask === 'circle') {
              ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.min(cw, ch) / 2, 0, Math.PI * 2); ctx.clip();
            } else if (el.mask === 'rounded' || el.mask === 'pill') {
              const rad = el.mask === 'pill' ? Math.min(cw, ch) / 2 : Math.min(cw, ch) * 0.12;
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(0, 0, cw, ch, rad);
              } else {
                const r = Math.min(rad, cw / 2, ch / 2);
                ctx.moveTo(r, 0); ctx.arcTo(cw, 0, cw, ch, r); ctx.arcTo(cw, ch, 0, ch, r); ctx.arcTo(0, ch, 0, 0, r); ctx.arcTo(0, 0, cw, 0, r); ctx.closePath();
              }
              ctx.clip();
            } else if (el.mask === 'diamond') {
              ctx.beginPath(); ctx.moveTo(cw / 2, 0); ctx.lineTo(cw, ch / 2); ctx.lineTo(cw / 2, ch); ctx.lineTo(0, ch / 2); ctx.closePath(); ctx.clip();
            } else if (el.mask === 'hexagon') {
              ctx.beginPath(); ctx.moveTo(cw * 0.25, 0); ctx.lineTo(cw * 0.75, 0); ctx.lineTo(cw, ch / 2); ctx.lineTo(cw * 0.75, ch); ctx.lineTo(cw * 0.25, ch); ctx.lineTo(0, ch / 2); ctx.closePath(); ctx.clip();
            } else if (el.mask === 'star') {
              ctx.beginPath();
              const cx = cw / 2, cy = ch / 2, outerR = Math.min(cw, ch) / 2, innerR = outerR * 0.42;
              for (let k = 0; k < 10; k++) {
                const rad = (k % 2 === 0) ? outerR : innerR;
                const ang = -Math.PI / 2 + (k * Math.PI) / 5;
                if (k === 0) ctx.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
                else ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
              }
              ctx.closePath(); ctx.clip();
            }
            if (el.filters) ctx.filter = E.buildCssFilter(el.filters);
            if (el.deskewDeg) {
              ctx.translate(cw / 2, ch / 2);
              ctx.rotate((el.deskewDeg * Math.PI) / 180);
              ctx.translate(-cw / 2, -ch / 2);
            }
            ctx.drawImage(img, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, cw, ch);
            ctx.restore();
            resolve(c.toDataURL('image/png'));
          } catch (_) {
            resolve(null);
          } finally {
            c.width = 0; c.height = 0;
          }
        };
        img.onerror = () => resolve(null);
        img.src = el.src;
      } catch (_) { resolve(null); }
    });
  }

  async function prepareDeckForExport(deck) {
    if (!deck || !Array.isArray(deck.slides)) return deck;
    const cloned = JSON.parse(JSON.stringify(deck));
    for (const sl of cloned.slides) {
      for (let i = 0; i < (sl.elements || []).length; i++) {
        const el = sl.elements[i];
        if (el.type === 'chart' && el.chartSpec) {
          const svg = el.chartSpec.kind === 'line'
            ? E.buildSlideLineChartSvg(el.chartSpec)
            : E.buildSlidePieChartSvg(el.chartSpec);
          const png = await rasterizeSvgToPng(svg, el.w || 560, el.h || 340);
          if (png) {
            sl.elements[i] = { ...el, type: 'image', src: png };
          } else {
            sl.elements[i] = { ...el, type: 'shape', shapeKind: 'roundRect', fill: '#f8fafc', stroke: '#94a3b8', color: '#0f172a', text: '[Chart: ' + (el.chartSpec.title || 'Vector Chart') + ']' };
          }
        } else if (el.type === 'image' && el.src) {
          const hasFx = (el.filters && E.buildCssFilter(el.filters) !== 'none')
            || (el.mask && el.mask !== 'none')
            || (el.crop && (el.crop.left || el.crop.right || el.crop.top || el.crop.bottom))
            || !!el.deskewDeg
            || /^data:image\/webp/i.test(String(el.src));
          if (hasFx) {
            const baked = await bakeImageElementToPng(el);
            if (baked) el.src = baked;
          }
        }
      }
    }
    return cloned;
  }

  // Export S12 UI runtime hooks for S7 renderSlideDom / Present Mode integration
  window.__sdsV6S12 = {
    prepareDeckForExport,
    resetPresenterExtras,
    version: 'v6.0-S12',
    engine: E,
    clipHistory,
    broadcastPresenterState,
    recordSlideSplit,
    stopRehearsalTimer,
    openImageStudio,
    openArrangeStudio,
    openChartBuilder,
    openTransitionsModal,
    openDualWindowPresenter,
    openAuditExportModal,
    openTemplatesGallery,
    openClipboardModal,
    runEyedropper,
  };

  function bootS12() {
    mountS12ToolbarButtons();
    setupPresentOverlayExtras();
    setupTabletLongPress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootS12);
  } else {
    bootS12();
  }
})();
;

/* --- [block 26] id="s17SlidesPwaScript" --- */
;
/* =========================================================================
 * SDS PDF Studio v6 — Sprint S17 + B17 (Final): PPT Slash Builders, Slide AI & PWA Engine
 * Pure logic module (DOM-independent, 100% Node V8 testable, 1280x720 S7 schema)
 * ========================================================================= */
(function (root) {
  'use strict';

  const DEFAULT_STAGE_W = 1280;
  const DEFAULT_STAGE_H = 720;
  const MAX_SDSPACK_BYTES = 10 * 1024 * 1024; // 10 MB safety cap

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let _uidSeq = 1;
  function mkId(prefix) {
    return `${prefix || 's17'}_${Date.now().toString(36)}_${(_uidSeq++).toString(36)}`;
  }

  // B17 Fixes #1 & #2: Exact S7 Slide Studio element schema:
  // type in {'text','shape','table','image','chart'}, shapeKind in {'rect','roundRect','ellipse'},
  // rot (not rotation), fill/stroke default 'transparent', strokeWidth default 2.
  function makeEl(type, overrides) {
    const ov = Object.assign({}, overrides || {});
    let resolvedType = type;
    let shapeKind = ov.shapeKind;

    if (type === 'rect') {
      resolvedType = 'shape';
      shapeKind = ov.radius ? 'roundRect' : (shapeKind || 'rect');
    } else if (type === 'ellipse') {
      resolvedType = 'shape';
      shapeKind = 'ellipse';
    }
    delete ov.radius;

    if (ov.rotation != null && ov.rot == null) {
      ov.rot = ov.rotation;
    }
    delete ov.rotation;

    const base = {
      id: mkId('el'),
      type: resolvedType,
      x: 80,
      y: 160,
      w: 320,
      h: 120,
      text: '',
      fontFamily: 'Inter, sans-serif',
      fontSize: 22,
      bold: false,
      italic: false,
      color: '#0f172a',
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 2,
      align: 'left',
      opacity: 1,
      rot: 0,
    };
    if (resolvedType === 'shape') {
      base.shapeKind = shapeKind || 'rect';
    }
    return Object.assign(base, ov);
  }

  // ---------- 1. 9 PPT Slash Component Builders (Native 1280x720 S7 Stage Elements) ----------
  function buildSlashComponentElements(kind, opts) {
    const accent = (opts && opts.accent) || '#0072B2';
    const items = (opts && Array.isArray(opts.items) && opts.items.length) ? opts.items : null;

    if (kind === 'kpi-strip') {
      const kpis = items ? items.slice(0, 4) : [
        { val: '99.4%', lbl: 'Accuracy', delta: '+4.2%' },
        { val: '1.8s', lbl: 'Avg Speed', delta: '-35%' },
        { val: '520', lbl: 'Features', delta: '100% Done' },
      ];
      const count = kpis.length;
      const gap = 28;
      const totalW = 1120;
      const cardW = Math.floor((totalW - gap * (count - 1)) / count);
      const els = [];
      kpis.forEach((k, i) => {
        const x = 80 + i * (cardW + gap);
        // B17 Fix #7: Guard against null/undefined entries
        const isObj = k != null && typeof k === 'object';
        const val = isObj ? (k.val ?? '—') : (k == null ? '—' : k);
        const lbl = isObj ? (k.lbl || '') : `Metric ${i + 1}`;
        const delta = isObj ? (k.delta || '') : '';
        els.push(makeEl('rect', { x, y: 220, w: cardW, h: 230, fill: '#f8fafc', stroke: '#cbd5e1', radius: 12 }));
        els.push(makeEl('rect', { x, y: 220, w: cardW, h: 8, fill: accent }));
        els.push(makeEl('text', { x: x + 22, y: 254, w: cardW - 44, h: 72, text: String(val), fontSize: 48, bold: true, color: accent, align: 'left' }));
        els.push(makeEl('text', { x: x + 22, y: 336, w: cardW - 44, h: 42, text: String(lbl), fontSize: 20, bold: true, color: '#0f172a' }));
        if (delta) els.push(makeEl('text', { x: x + 22, y: 386, w: cardW - 44, h: 36, text: String(delta), fontSize: 16, color: '#009E73', bold: true }));
      });
      return els;
    }

    if (kind === 'timeline-h') {
      const steps = items ? items.slice(0, 4) : ['Q1 Discovery', 'Q2 Architecture', 'Q3 Build & Audit', 'Q4 Launch'];
      const els = [makeEl('rect', { x: 100, y: 336, w: 1080, h: 6, fill: accent })];
      const stepW = Math.floor(1080 / Math.max(1, steps.length));
      steps.forEach((st, i) => {
        const cx = 100 + i * stepW + Math.floor(stepW / 2);
        els.push(makeEl('ellipse', { x: cx - 24, y: 315, w: 48, h: 48, fill: accent, stroke: '#ffffff', strokeWidth: 3 }));
        els.push(makeEl('text', { x: cx - 24, y: 325, w: 48, h: 30, text: String(i + 1), fontSize: 18, bold: true, color: '#ffffff', align: 'center' }));
        els.push(makeEl('text', { x: cx - 105, y: 380, w: 210, h: 90, text: String(st == null ? '' : st), fontSize: 18, bold: true, color: '#0f172a', align: 'center' }));
      });
      return els;
    }

    if (kind === 'matrix-2x2') {
      const quads = [
        { title: 'High Impact · Low Effort', sub: 'Quick Wins', fill: '#dcfce7', x: 120, y: 170 },
        { title: 'High Impact · High Effort', sub: 'Strategic Bets', fill: '#dbeafe', x: 660, y: 170 },
        { title: 'Low Impact · Low Effort', sub: 'Fill-Ins', fill: '#f1f5f9', x: 120, y: 420 },
        { title: 'Low Impact · High Effort', sub: 'Avoid / Defer', fill: '#fee2e2', x: 660, y: 420 },
      ];
      const els = [];
      quads.forEach((q) => {
        els.push(makeEl('rect', { x: q.x, y: q.y, w: 500, h: 224, fill: q.fill, stroke: '#cbd5e1', radius: 12 }));
        els.push(makeEl('text', { x: q.x + 22, y: q.y + 24, w: 456, h: 44, text: q.title, fontSize: 21, bold: true, color: '#0f172a' }));
        els.push(makeEl('text', { x: q.x + 22, y: q.y + 82, w: 456, h: 110, text: q.sub, fontSize: 18, color: '#334155' }));
      });
      return els;
    }

    if (kind === 'process-chevron') {
      const steps = items ? items.slice(0, 4) : ['1. Input', '2. Analyze', '3. Optimize', '4. Deliver'];
      const els = [];
      const n = steps.length;
      const gap = 22;
      const w = Math.floor((1120 - gap * (n - 1)) / n);
      steps.forEach((s, i) => {
        const x = 80 + i * (w + gap);
        els.push(makeEl('rect', { x, y: 268, w, h: 148, fill: i === n - 1 ? '#009E73' : accent, radius: 10 }));
        els.push(makeEl('text', { x: x + 16, y: 300, w: w - 32, h: 84, text: String(s == null ? '' : s), fontSize: 21, bold: true, color: '#ffffff', align: 'center' }));
      });
      return els;
    }

    if (kind === 'before-after') {
      return [
        makeEl('rect', { x: 80, y: 184, w: 536, h: 428, fill: '#fef2f2', stroke: '#fca5a5', radius: 12 }),
        makeEl('text', { x: 112, y: 212, w: 472, h: 46, text: 'BEFORE', fontSize: 26, bold: true, color: '#b91c1c' }),
        makeEl('text', { x: 112, y: 276, w: 472, h: 296, text: '• Manual multi-tool workflow\n• High formatting friction\n• No offline guarantees', fontSize: 20, color: '#334155' }),
        makeEl('rect', { x: 664, y: 184, w: 536, h: 428, fill: '#f0fdf4', stroke: '#86efac', radius: 12 }),
        makeEl('text', { x: 696, y: 212, w: 472, h: 46, text: 'AFTER', fontSize: 26, bold: true, color: '#15803d' }),
        makeEl('text', { x: 696, y: 276, w: 472, h: 296, text: '• Unified offline suite\n• Zero-clutter shortcuts\n• Verified deterministic output', fontSize: 20, color: '#334155' }),
      ];
    }

    if (kind === 'code-card') {
      const code = (opts && opts.code) || 'function solve(n) {\n  return n * (n + 1) / 2;\n}';
      return [
        makeEl('rect', { x: 104, y: 196, w: 1072, h: 372, fill: '#0f172a', stroke: '#334155', radius: 12 }),
        makeEl('text', { x: 136, y: 228, w: 1008, h: 308, text: code, fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 21, color: '#e2e8f0' }),
      ];
    }

    if (kind === 'quote-hero') {
      const quote = (opts && opts.quote) || '"Simplicity is prerequisite for reliability."';
      const author = (opts && opts.author) || '— Edsger W. Dijkstra';
      return [
        makeEl('rect', { x: 120, y: 212, w: 10, h: 268, fill: accent }),
        makeEl('text', { x: 162, y: 226, w: 986, h: 174, text: quote, fontSize: 38, italic: true, bold: true, color: '#0f172a' }),
        makeEl('text', { x: 162, y: 420, w: 986, h: 48, text: author, fontSize: 21, bold: true, color: '#475569' }),
      ];
    }

    if (kind === 'device-mockup') {
      return [
        makeEl('rect', { x: 240, y: 146, w: 800, h: 454, fill: '#1e293b', stroke: '#475569', radius: 16 }),
        makeEl('rect', { x: 264, y: 172, w: 752, h: 400, fill: '#ffffff', stroke: '#94a3b8', radius: 8 }),
        makeEl('text', { x: 294, y: 342, w: 692, h: 52, text: 'Drop Screenshot / Product Preview Here', fontSize: 21, color: '#64748b', align: 'center' }),
        makeEl('rect', { x: 160, y: 604, w: 960, h: 20, fill: '#94a3b8', radius: 8 }),
      ];
    }

    if (kind === 'badge-pill') {
      const label = (opts && opts.label) || 'VERIFIED · v6.0';
      return [
        makeEl('rect', { x: 84, y: 84, w: 240, h: 44, fill: accent, radius: 22 }),
        makeEl('text', { x: 84, y: 94, w: 240, h: 28, text: label, fontSize: 16, bold: true, color: '#ffffff', align: 'center' }),
      ];
    }

    return [];
  }

  // ---------- 2. 5 Slide Layout, Polish & Asset Helpers ----------
  function autoShrinkOverflowElements(slide) {
    if (!slide || !Array.isArray(slide.elements)) return 0;
    let adjusted = 0;
    slide.elements.forEach((el) => {
      if (el.type !== 'text' || !el.text) return;
      const w = Math.max(40, Number(el.w) || 240);
      const h = Math.max(24, Number(el.h) || 72);
      let fs = Math.max(10, Number(el.fontSize) || 20);
      const lines = String(el.text).split(/\r?\n/);
      let changed = false;
      while (fs > 10) {
        const charsPerLine = Math.max(1, Math.floor(w / (fs * 0.56)));
        const estLines = lines.reduce((acc, ln) => acc + Math.max(1, Math.ceil(ln.length / charsPerLine)), 0);
        const estH = estLines * fs * 1.35;
        if (estH <= h) break;
        fs -= 1;
        changed = true;
      }
      if (changed) { el.fontSize = fs; adjusted++; }
    });
    return adjusted;
  }

  function matchElementSizes(elements, anchorId, mode) {
    if (!Array.isArray(elements) || elements.length < 2) return 0;
    const anchor = elements.find((e) => e.id === anchorId) || elements[0];
    let count = 0;
    elements.forEach((el) => {
      if (el.id === anchor.id) return;
      if (mode === 'width' || mode === 'both') el.w = anchor.w;
      if (mode === 'height' || mode === 'both') el.h = anchor.h;
      count++;
    });
    return count;
  }

  function alignElementsToSlide(elements, alignMode, stageW, stageH) {
    // B17 Fix #6: Default to S7's native 1280x720 stage dimensions
    const W = Number(stageW) || DEFAULT_STAGE_W;
    const H = Number(stageH) || DEFAULT_STAGE_H;
    let count = 0;
    (elements || []).forEach((el) => {
      const ew = Number(el.w) || 120;
      const eh = Number(el.h) || 48;
      if (alignMode === 'center-h' || alignMode === 'center-both') el.x = Math.round((W - ew) / 2);
      if (alignMode === 'center-v' || alignMode === 'center-both') el.y = Math.round((H - eh) / 2);
      if (alignMode === 'left') el.x = 64;
      if (alignMode === 'right') el.x = Math.max(0, Math.round(W - ew - 64));
      if (alignMode === 'top') el.y = 64;
      if (alignMode === 'bottom') el.y = Math.max(0, Math.round(H - eh - 64));
      count++;
    });
    return count;
  }

  function swapDeckFontAndAccent(deck, newFont, newAccent) {
    if (!deck || !Array.isArray(deck.slides)) return 0;
    let touched = 0;
    const oldAccent = deck.accentColor || '#0072B2';
    if (newAccent) deck.accentColor = newAccent;
    deck.slides.forEach((sl) => {
      (sl.elements || []).forEach((el) => {
        if (newFont && el.type === 'text') { el.fontFamily = newFont; touched++; }
        if (newAccent) {
          if (el.fill && el.fill.toLowerCase() === oldAccent.toLowerCase()) { el.fill = newAccent; touched++; }
          if (el.color && el.color.toLowerCase() === oldAccent.toLowerCase()) { el.color = newAccent; touched++; }
        }
      });
    });
    return touched;
  }

  // ---------- 3. 9 Offline Slide AI Intents + Markdown-to-PPT ----------
  function matchSlideAiIntent(prompt) {
    const q = String(prompt || '').trim().toLowerCase();
    if (!q) return null;
    if (/markdown|outline.*deck|md.*ppt/.test(q)) return 'outline_to_deck';
    if (/agenda|table\s*of\s*contents|toc/.test(q)) return 'build_agenda';
    if (/summar|takeaway|recap/.test(q)) return 'build_summary';
    if (/speaker\s*notes|talking\s*points/.test(q)) return 'gen_notes';
    if (/split.*dense|split\s*slide|too\s*many\s*bullets/.test(q)) return 'split_dense';
    if (/tone|polish|concise|executive/.test(q)) return 'polish_tone';
    if (/footer|slide\s*number/.test(q)) return 'add_footer';
    if (/audit|contrast|overflow/.test(q)) return 'audit_deck';
    if (/kpi|process|visual|bullets\s*to/.test(q)) return 'bullets_to_visual';
    return null;
  }

  function markdownToSlidesData(mdText) {
    const raw = String(mdText || '').trim();
    if (!raw) return [];
    const lines = raw.split(/\r?\n/);
    const slides = [];
    let cur = null;
    lines.forEach((ln) => {
      const trimmed = ln.trim();
      if (/^---+$/.test(trimmed)) {
        if (cur) { slides.push(cur); cur = null; }
        return;
      }
      const hm = /^#{1,2}\s+(.+)$/.exec(trimmed);
      if (hm) {
        if (cur) slides.push(cur);
        cur = { title: hm[1].trim(), bullets: [] };
        return;
      }
      if (!trimmed) return;
      if (!cur) cur = { title: trimmed.replace(/^[-*•]\s+/, ''), bullets: [] };
      else cur.bullets.push(trimmed.replace(/^[-*•]\s+/, ''));
    });
    if (cur) slides.push(cur);
    return slides.map((s, idx) => ({
      id: mkId('sl'),
      bg: idx === 0 ? '#0f172a' : '#ffffff',
      notes: '',
      elements: [
        makeEl('text', {
          x: 84, y: idx === 0 ? 236 : 64, w: 1112, h: 96,
          text: s.title, fontSize: idx === 0 ? 52 : 38, bold: true,
          color: idx === 0 ? '#ffffff' : '#0f172a',
        }),
        ...(s.bullets.length ? [makeEl('text', {
          x: 84, y: idx === 0 ? 356 : 180, w: 1112, h: 452,
          text: s.bullets.map((b) => `• ${b}`).join('\n'),
          fontSize: 24, color: idx === 0 ? '#cbd5e1' : '#334155',
        })] : []),
      ],
    }));
  }

  function extractSlideTitle(slide, fallbackIdx) {
    const texts = (slide && slide.elements || []).filter((e) => e.type === 'text' && e.text);
    if (!texts.length) return `Slide ${fallbackIdx + 1}`;
    const sorted = texts.slice().sort((a, b) => (b.fontSize || 16) - (a.fontSize || 16) || (a.y || 0) - (b.y || 0));
    return String(sorted[0].text).split(/\r?\n/)[0].trim().slice(0, 64) || `Slide ${fallbackIdx + 1}`;
  }

  function buildAgendaSlideElements(deck) {
    const titles = (deck && deck.slides || []).map((sl, i) => `${i + 1}. ${extractSlideTitle(sl, i)}`);
    return [
      makeEl('text', { x: 84, y: 64, w: 1112, h: 84, text: 'Agenda', fontSize: 44, bold: true, color: '#0f172a' }),
      makeEl('rect', { x: 84, y: 150, w: 160, h: 6, fill: '#0072B2' }),
      makeEl('text', { x: 84, y: 186, w: 1112, h: 468, text: titles.join('\n'), fontSize: 26, color: '#334155' }),
    ];
  }

  function buildSummarySlideElements(deck) {
    const bullets = (deck && deck.slides || []).slice(0, 8).map((sl, i) => `• ${extractSlideTitle(sl, i)}`);
    return [
      makeEl('text', { x: 84, y: 64, w: 1112, h: 84, text: 'Key Takeaways', fontSize: 44, bold: true, color: '#0f172a' }),
      makeEl('rect', { x: 84, y: 150, w: 186, h: 6, fill: '#009E73' }),
      makeEl('text', { x: 84, y: 186, w: 1112, h: 468, text: bullets.join('\n'), fontSize: 25, color: '#334155' }),
    ];
  }

  function generateSpeakerNotesForSlide(slide) {
    const texts = (slide && slide.elements || []).filter((e) => e.type === 'text' && e.text).map((e) => e.text.trim());
    if (!texts.length) return 'Pause and walk the audience through the visual on this slide.';
    const title = texts[0].split(/\r?\n/)[0];
    const body = texts.slice(1).join(' ').replace(/\s+/g, ' ').slice(0, 320);
    return `Talking Points — ${title}:\n1. Open by framing "${title}".\n2. Emphasize: ${body || 'key data points shown on screen'}.\n3. Transition smoothly to the next slide.`;
  }

  function splitDenseSlide(slide) {
    if (!slide || !Array.isArray(slide.elements)) return null;
    const bodyEl = slide.elements.find((e) => e.type === 'text' && String(e.text || '').split(/\r?\n/).length > 5);
    if (!bodyEl) return null;
    const lines = String(bodyEl.text).split(/\r?\n/).filter((l) => l.trim());
    if (lines.length <= 5) return null;
    const mid = Math.ceil(lines.length / 2);
    bodyEl.text = lines.slice(0, mid).join('\n');
    const title = extractSlideTitle(slide, 0);
    return {
      id: mkId('sl'),
      bg: slide.bg || '#ffffff',
      notes: '',
      elements: [
        makeEl('text', { x: 84, y: 64, w: 1112, h: 84, text: `${title} (Cont.)`, fontSize: 38, bold: true, color: '#0f172a' }),
        makeEl('text', { x: 84, y: 180, w: 1112, h: 452, text: lines.slice(mid).join('\n'), fontSize: bodyEl.fontSize || 24, color: bodyEl.color || '#334155' }),
      ],
    };
  }

  function polishSlideToneExecutive(slide) {
    let changed = 0;
    const fillerRe = /\b(in order to|it is important to note that|basically|actually|very much|kind of|sort of|a lot of)\b/gi;
    (slide && slide.elements || []).forEach((el) => {
      if (el.type !== 'text' || !el.text) return;
      const next = String(el.text)
        .replace(fillerRe, '')
        .replace(/\butilize\b/gi, 'use')
        .replace(/\bleverage\b/gi, 'use')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
      if (next !== el.text) { el.text = next; changed++; }
    });
    return changed;
  }

  function applyDeckFooterAndNumbers(deck, footerText) {
    if (!deck || !Array.isArray(deck.slides)) return 0;
    const total = deck.slides.length;
    let added = 0;
    deck.slides.forEach((sl, idx) => {
      if (idx === 0) return;
      sl.elements = (sl.elements || []).filter((e) => !e._s17Footer);
      sl.elements.push(makeEl('text', {
        x: 64, y: 676, w: 980, h: 30,
        text: footerText || (deck.title || 'SDS PDF Studio'),
        fontSize: 14, color: '#64748b', _s17Footer: true,
      }));
      sl.elements.push(makeEl('text', {
        x: 1090, y: 676, w: 126, h: 30,
        text: `${idx + 1} / ${total}`,
        fontSize: 14, bold: true, color: '#64748b', align: 'right', _s17Footer: true,
      }));
      added++;
    });
    return added;
  }

  // B17 Fix #10: Support 3-digit hex (#fff), 6-digit hex (#ffffff), and rgb(r,g,b)
  function colorToLuminance(col) {
    const s = String(col || '').trim();
    let r, g, b;
    const m3 = /^#?([0-9a-f]{3})$/i.exec(s);
    const m6 = /^#?([0-9a-f]{6})$/i.exec(s);
    const mRgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(s);
    if (m6) {
      const n = parseInt(m6[1], 16);
      r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
    } else if (m3) {
      r = parseInt(m3[1][0] + m3[1][0], 16);
      g = parseInt(m3[1][1] + m3[1][1], 16);
      b = parseInt(m3[1][2] + m3[1][2], 16);
    } else if (mRgb) {
      r = Math.min(255, Number(mRgb[1]));
      g = Math.min(255, Number(mRgb[2]));
      b = Math.min(255, Number(mRgb[3]));
    } else {
      return null;
    }
    const ch = [r, g, b].map((c) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrastRatio(col1, col2) {
    const l1 = colorToLuminance(col1);
    const l2 = colorToLuminance(col2);
    if (l1 == null || l2 == null) return 7;
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function auditDeckContrastAndOverflow(deck) {
    const issues = [];
    (deck && deck.slides || []).forEach((sl, idx) => {
      const bg = sl.bg || '#ffffff';
      let totalChars = 0;
      (sl.elements || []).forEach((el) => {
        if (el.type !== 'text' || !el.text) return;
        totalChars += el.text.length;
        if ((el.fontSize || 16) < 12 && !el._s17Footer) {
          issues.push({ slide: idx + 1, type: 'Tiny Font', detail: `${el.fontSize}px text ("${el.text.slice(0, 28)}")` });
        }
        const effBg = (el.fill && String(el.fill).toLowerCase() !== 'transparent') ? el.fill : bg;
        const cr = contrastRatio(el.color || '#0f172a', effBg);
        if (cr < 4.5) {
          issues.push({ slide: idx + 1, type: 'Low Contrast', detail: `Ratio ${cr.toFixed(1)}:1 (${el.color} on ${effBg})` });
        }
      });
      if (totalChars > 550) {
        issues.push({ slide: idx + 1, type: 'Dense Slide', detail: `${totalChars} chars — consider splitting` });
      }
    });
    return issues;
  }

  // ---------- 4. Cross-Suite & PWA Power Engines ----------
  function parseCsvRfc4180(csvText) {
    const s = String(csvText || '');
    const rows = [];
    let row = [], cell = '', inQ = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inQ) {
        if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cell += ch;
      } else {
        if (ch === '"' && cell.trim() === '') inQ = true;
        else if (ch === ',') { row.push(cell.trim()); cell = ''; }
        else if (ch === '\r' && s[i + 1] === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; i++; }
        else if (ch === '\n' || ch === '\r') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
        else cell += ch;
      }
    }
    if (cell !== '' || row.length) { row.push(cell.trim()); rows.push(row); }
    return rows.filter((r) => r.some((c) => c !== ''));
  }

  function buildCertificateHtml(templateHtml, rowObj) {
    const tpl = templateHtml || `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Georgia,serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;min-height:100dvh;background:#f8fafc;margin:0}.cert{width:840px;padding:48px;background:#fff;border:12px double #0072B2;text-align:center}h1{color:#0f172a;font-size:36px;margin:0}h2{color:#0072B2;font-size:30px;margin:20px 0}.meta{color:#475569;font-size:16px}</style></head><body><div class="cert"><h1>Certificate of Achievement</h1><p class="meta">Presented to</p><h2>{{Name}}</h2><p class="meta">For {{Award}} on {{Date}}</p></div></body></html>`;
    return tpl.replace(/\{\{\s*([A-Za-z0-9_ -]+?)\s*\}\}/g, (_, key) => {
      const k = key.trim().toLowerCase();
      for (const [rk, rv] of Object.entries(rowObj || {})) {
        if (rk.toLowerCase() === k) return escHtml(rv);
      }
      return '';
    });
  }

  async function buildQrBatchPdf(items, cols, rowsPerPage, qrMatrixFn, PDFLibRef) {
    const PDFLib = PDFLibRef || (typeof window !== 'undefined' ? window.PDFLib : null);
    if (!PDFLib) throw new Error('PDFLib unavailable');
    if (typeof qrMatrixFn !== 'function') throw new Error('QR matrix encoder unavailable');
    const cleanItems = (items || []).map((s) => String(s || '').trim()).filter(Boolean);
    if (!cleanItems.length) throw new Error('Provide at least one URL or text entry for QR batch PDF.');

    const cCount = Math.max(1, Math.min(5, Math.trunc(Number(cols)) || 3));
    const rCount = Math.max(1, Math.min(6, Math.trunc(Number(rowsPerPage)) || 4));
    const perPage = cCount * rCount;
    const pageW = 595.28, pageH = 841.89, margin = 36;
    const cellW = (pageW - margin * 2) / cCount;
    const cellH = (pageH - margin * 2) / rCount;

    const doc = await PDFLib.PDFDocument.create();
    const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);

    for (let i = 0; i < cleanItems.length; i++) {
      if (i % perPage === 0) doc.addPage([pageW, pageH]);
      const page = doc.getPages()[doc.getPageCount() - 1];
      const idxInPage = i % perPage;
      const r = Math.floor(idxInPage / cCount);
      const c = idxInPage % cCount;
      const x0 = margin + c * cellW;
      const yTop = pageH - margin - r * cellH;
      const qrSize = Math.min(cellW - 24, cellH - 34);
      const qx = x0 + (cellW - qrSize) / 2;
      const qy = yTop - qrSize - 8;

      // B17 Fix #11: Strict === 1 check + per-item fallback if input exceeds QR byte limit
      let matrix = null;
      try {
        matrix = qrMatrixFn(cleanItems[i]);
      } catch {
        matrix = null;
      }

      if (matrix && matrix.length) {
        const n = matrix.length;
        const mod = qrSize / n;
        for (let mr = 0; mr < n; mr++) {
          for (let mc = 0; mc < n; mc++) {
            if (matrix[mr][mc] === 1) {
              page.drawRectangle({
                x: qx + mc * mod,
                y: qy + (n - 1 - mr) * mod,
                width: mod + 0.1,
                height: mod + 0.1,
                color: PDFLib.rgb(0.06, 0.09, 0.16),
              });
            }
          }
        }
      } else {
        page.drawRectangle({
          x: qx, y: qy, width: qrSize, height: qrSize,
          borderColor: PDFLib.rgb(0.8, 0.2, 0.2), borderWidth: 1,
        });
        page.drawText('QR limit exceeded', {
          x: qx + 6, y: qy + qrSize / 2, size: 8, font, color: PDFLib.rgb(0.75, 0.15, 0.15),
        });
      }

      const lbl = cleanItems[i].replace(/[^\x20-\x7E]/g, '?').slice(0, 28);
      page.drawText(lbl, { x: x0 + 8, y: qy - 14, size: 8, font, color: PDFLib.rgb(0.2, 0.25, 0.33) });
    }
    return await doc.save();
  }

  function batchRenameFilenames(names, opts) {
    const o = opts || {};
    const prefix = String(o.prefix || '');
    const suffix = String(o.suffix || '');
    const find = String(o.find || '');
    const replace = String(o.replace || '');
    const seqStart = o.sequential ? Math.max(0, Math.trunc(Number(o.startAt) || 1)) : null;
    const padW = Math.max(1, Math.min(6, Math.trunc(Number(o.padWidth) || 2)));

    return (names || []).map((orig, idx) => {
      const s = String(orig || '');
      const dot = s.lastIndexOf('.');
      const stem = dot > 0 ? s.slice(0, dot) : s;
      const ext = dot > 0 ? s.slice(dot) : '';
      const nextStem = find ? stem.split(find).join(replace) : stem;
      const seq = seqStart != null ? `_${String(seqStart + idx).padStart(padW, '0')}` : '';
      return `${prefix}${nextStem}${suffix}${seq}${ext}`;
    });
  }

  function buildAutoCoverSlideElements(opts) {
    const title = (opts && opts.title) || 'Untitled Presentation';
    const subtitle = (opts && opts.subtitle) || 'Prepared with SDS PDF Studio v6';
    const author = (opts && opts.author) || '';
    const date = (opts && opts.date) || new Date().toISOString().slice(0, 10);
    const accent = (opts && opts.accent) || '#0072B2';
    return [
      makeEl('rect', { x: 0, y: 0, w: 24, h: 720, fill: accent }),
      makeEl('text', { x: 96, y: 200, w: 1064, h: 144, text: title, fontSize: 56, bold: true, color: '#ffffff' }),
      makeEl('text', { x: 96, y: 364, w: 1020, h: 84, text: subtitle, fontSize: 28, color: '#cbd5e1' }),
      makeEl('rect', { x: 96, y: 484, w: 160, h: 6, fill: accent }),
      makeEl('text', { x: 96, y: 522, w: 1020, h: 48, text: [author, date].filter(Boolean).join('  ·  '), fontSize: 20, color: '#94a3b8' }),
    ];
  }

  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  function sanitizeDeep(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(sanitizeDeep);
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      out[k] = sanitizeDeep(v);
    }
    return out;
  }

  function serializeSdsPack(payload) {
    const pack = {
      format: 'SDSPACK1',
      version: '6.0-S17-B17',
      exportedAt: new Date().toISOString(),
      data: sanitizeDeep(payload || {}),
    };
    return JSON.stringify(pack, null, 2);
  }

  // B17 Fix #9: Reject arrays as data & enforce max byte size cap
  function parseAndValidateSdsPack(jsonStr) {
    const str = String(jsonStr || '');
    if (str.length > MAX_SDSPACK_BYTES) {
      throw new Error('File exceeds 10 MB .sdspack safety limit.');
    }
    let parsed;
    try { parsed = JSON.parse(str); } catch (_) { throw new Error('Invalid .sdspack JSON syntax.'); }
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      parsed.format !== 'SDSPACK1' ||
      !parsed.data ||
      typeof parsed.data !== 'object' ||
      Array.isArray(parsed.data)
    ) {
      throw new Error('Invalid .sdspack file (expected format: "SDSPACK1" with object data).');
    }
    return {
      format: parsed.format,
      version: String(parsed.version || '6.0'),
      exportedAt: String(parsed.exportedAt || ''),
      data: sanitizeDeep(parsed.data),
    };
  }

  const DEFAULT_CLICKER_MAP = {
    PageDown: 'next',
    ArrowRight: 'next',
    ' ': 'next',
    PageUp: 'prev',
    ArrowLeft: 'prev',
    b: 'blackout',
    B: 'blackout',
    '.': 'blackout',
    w: 'whiteout',
    W: 'whiteout',
    Escape: 'exit',
  };

  function resolveClickerAction(key, customMap) {
    const map = Object.assign({}, DEFAULT_CLICKER_MAP, customMap || {});
    return map[key] || null;
  }

  const api = {
    DEFAULT_STAGE_W,
    DEFAULT_STAGE_H,
    MAX_SDSPACK_BYTES,
    escHtml,
    mkId,
    makeEl,
    buildSlashComponentElements,
    autoShrinkOverflowElements,
    matchElementSizes,
    alignElementsToSlide,
    swapDeckFontAndAccent,
    matchSlideAiIntent,
    markdownToSlidesData,
    extractSlideTitle,
    buildAgendaSlideElements,
    buildSummarySlideElements,
    generateSpeakerNotesForSlide,
    splitDenseSlide,
    polishSlideToneExecutive,
    applyDeckFooterAndNumbers,
    contrastRatio,
    auditDeckContrastAndOverflow,
    parseCsvRfc4180,
    buildCertificateHtml,
    buildQrBatchPdf,
    batchRenameFilenames,
    buildAutoCoverSlideElements,
    serializeSdsPack,
    parseAndValidateSdsPack,
    DEFAULT_CLICKER_MAP,
    resolveClickerAction,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.__sdsV6S17Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================================
 * SDS PDF Studio v6 — Sprint S17 + B17 (Final): PPT Slash Builders, Slide AI & PWA UI
 * Zero Layer-1 top-bar bloat: #s7SlidesWorkspace .s7-ribbon + Ctrl+K + ? / F11
 * ========================================================================= */
(function () {
  'use strict';

  const E = window.__sdsV6S17Engine;
  if (!E) return;

  const byId = (id) => document.getElementById(id);
  const TAGS_STORAGE_KEY = 'sds_v6_s17_project_tags';
  const CLICKER_STORAGE_KEY = 'sds_v6_s17_clicker_map';
  // Keys S7's built-in Present Mode handler already processes (prevents double-advance)
  const S7_BUILTIN_PRESENT_KEYS = new Set(['Escape', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', ' ']);

  // B17 Fix #8: Guarded localStorage JSON helpers
  function safeGetJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch {
      return fallback;
    }
  }

  function safeSetJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      toast('Browser storage full — could not save setting.');
      return false;
    }
  }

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

  function s7() { return window.__sdsV6S7; }

  function stageDims() {
    const core = window.__sdsV6S7Core;
    return {
      w: (core && Number(core.STAGE_W)) || E.DEFAULT_STAGE_W || 1280,
      h: (core && Number(core.STAGE_H)) || E.DEFAULT_STAGE_H || 720,
    };
  }

  function ensureS17Modal() {
    let host = byId('s17ModalHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 's17ModalHost';
      host.className = 's7-modal-backdrop hidden';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (ev) => { if (ev.target === host) closeS17Modal(); });
      document.body.appendChild(host);
    }
    return host;
  }

  function openS17Modal(title, bodyHtml, onMount) {
    const host = ensureS17Modal();
    host.innerHTML = `
      <div class="s7-modal-card" style="max-width:780px;width:95vw;max-height:88vh;display:flex;flex-direction:column;">
        <div class="s7-modal-hdr">
          <span style="font-weight:700;">${E.escHtml(title)}</span>
          <button id="s17ModalCloseBtn" type="button" class="s7-btn">✕</button>
        </div>
        <div id="s17ModalBody" class="s7-modal-body" style="overflow-y:auto;max-height:76vh;">${bodyHtml}</div>
      </div>`;
    host.classList.remove('hidden');
    byId('s17ModalCloseBtn')?.addEventListener('click', closeS17Modal);
    if (typeof onMount === 'function') onMount(byId('s17ModalBody'));
  }

  function closeS17Modal() {
    const host = byId('s17ModalHost');
    if (host) { host.classList.add('hidden'); host.innerHTML = ''; }
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    window.__sdsClickAnchor(a);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  // B17 Fix #4: Blackout / Whiteout curtain overlay for Present Mode with automatic cleanup
  function removePresentCurtain() {
    const cur = byId('s17PresentCurtain');
    if (cur) cur.remove();
  }

  function togglePresentCurtain(mode) {
    // v8.0-r23: Unified with #s12PresentCurtain so B/W does not stack two curtains over the Exit HUD
    return;
    const existing = byId('s17PresentCurtain');
    if (existing) {
      const sameMode = existing.dataset.mode === mode;
      existing.remove();
      if (sameMode) return;
    }
    const curtain = document.createElement('div');
    curtain.id = 's17PresentCurtain';
    curtain.dataset.mode = mode;
    curtain.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99996', 'cursor:pointer',
      `background:${mode === 'whiteout' ? '#ffffff' : '#000000'}`,
    ].join(';');
    curtain.title = 'Click or press B / W / Esc to resume presentation';
    curtain.addEventListener('click', removePresentCurtain);
    document.body.appendChild(curtain);
  }

  // ---------- 1. Slide Slash Builders & 9 Offline Slide AI Intents Modal ----------
  function openSlideSlashAiModal() {
    const api = s7();
    const deck = api?.activeDeck();
    const sl = api?.activeSlide();
    if (!deck || !sl) { toast('Open Slides Studio first.'); return; }

    openS17Modal('Slide Slash Component Builders (9) & Offline Slide AI (9)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <div style="font-weight:700;margin-bottom:6px;">Insert Native PPT Slash Component onto Active Slide</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
            <button type="button" class="s7-btn s17-slash" data-kind="kpi-strip">/kpi-strip</button>
            <button type="button" class="s7-btn s17-slash" data-kind="timeline-h">/timeline-h</button>
            <button type="button" class="s7-btn s17-slash" data-kind="matrix-2x2">/matrix-2x2</button>
            <button type="button" class="s7-btn s17-slash" data-kind="process-chevron">/process-chevron</button>
            <button type="button" class="s7-btn s17-slash" data-kind="before-after">/before-after</button>
            <button type="button" class="s7-btn s17-slash" data-kind="code-card">/code-card</button>
            <button type="button" class="s7-btn s17-slash" data-kind="quote-hero">/quote-hero</button>
            <button type="button" class="s7-btn s17-slash" data-kind="device-mockup">/device-mockup</button>
            <button type="button" class="s7-btn s17-slash" data-kind="badge-pill">/badge-pill</button>
          </div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">9 Offline Slide AI Intents &amp; Markdown-to-PPT</div>
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <input id="s17AiPrompt" type="text" placeholder='e.g. "build agenda", "split dense slide", "audit contrast"...' style="flex:1;border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;">
            <button id="s17AiRunBtn" type="button" class="s7-btn" style="background:#0072B2;color:#fff;font-weight:600;">Run</button>
          </div>
          <textarea id="s17MdInput" rows="3" style="width:100%;font-family:monospace;border:1px solid #cbd5e1;border-radius:6px;padding:6px;margin-bottom:8px;" placeholder="Optional Markdown outline (# Title / ## Slide 2 / - Bullet) for Outline → Deck..."></textarea>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            <button type="button" class="s7-btn s17-ai" data-intent="outline_to_deck">1. Markdown → Deck</button>
            <button type="button" class="s7-btn s17-ai" data-intent="build_agenda">2. Build Agenda Slide</button>
            <button type="button" class="s7-btn s17-ai" data-intent="build_summary">3. Summary Takeaway Slide</button>
            <button type="button" class="s7-btn s17-ai" data-intent="gen_notes">4. Auto Speaker Notes</button>
            <button type="button" class="s7-btn s17-ai" data-intent="split_dense">5. Split Dense Slide</button>
            <button type="button" class="s7-btn s17-ai" data-intent="polish_tone">6. Executive Tone Polish</button>
            <button type="button" class="s7-btn s17-ai" data-intent="add_footer">7. Slide Numbers &amp; Footer</button>
            <button type="button" class="s7-btn s17-ai" data-intent="audit_deck">8. Contrast &amp; Overflow Audit</button>
            <button type="button" class="s7-btn s17-ai" data-intent="bullets_to_visual">9. Bullets → Process Strip</button>
          </div>
          <div id="s17AiOut" style="margin-top:8px;font-family:monospace;font-size:11px;white-space:pre-wrap;color:#334155;"></div>
        </div>
      </div>
    `, (body) => {
      const outEl = byId('s17AiOut');

      body.querySelectorAll('.s17-slash').forEach((btn) => {
        btn.addEventListener('click', () => {
          api.pushUndo();
          const els = E.buildSlashComponentElements(btn.dataset.kind, { accent: deck.accentColor || '#0072B2' });
          sl.elements = (sl.elements || []).concat(els);
          api.renderAll();
          api.scheduleSave();
          toast(`Inserted /${btn.dataset.kind} (${els.length} elements)`);
          closeS17Modal();
        });
      });

      function runSlideAi(intent) {
        if (intent === 'outline_to_deck') {
          const md = byId('s17MdInput').value.trim();
          if (!md) { outEl.textContent = 'Paste Markdown headings (# / ##) and bullets in the box above first.'; return; }
          const newSlides = E.markdownToSlidesData(md);
          if (!newSlides.length) { outEl.textContent = 'No slides parsed from Markdown.'; return; }
          api.pushUndo();
          deck.slides = deck.slides.concat(newSlides);
          api.renderAll();
          api.scheduleSave();
          toast(`Appended ${newSlides.length} slide(s) from Markdown`);
          closeS17Modal();
          return;
        }
        if (intent === 'build_agenda') {
          api.pushUndo();
          deck.slides.splice(1, 0, { id: E.mkId('sl'), bg: '#ffffff', notes: '', elements: E.buildAgendaSlideElements(deck) });
          api.renderAll(); api.scheduleSave();
          toast('Inserted Agenda slide at position 2');
          closeS17Modal();
          return;
        }
        if (intent === 'build_summary') {
          api.pushUndo();
          deck.slides.push({ id: E.mkId('sl'), bg: '#ffffff', notes: '', elements: E.buildSummarySlideElements(deck) });
          api.renderAll(); api.scheduleSave();
          toast('Appended Executive Summary slide');
          closeS17Modal();
          return;
        }
        if (intent === 'gen_notes') {
          api.pushUndo();
          deck.slides.forEach((s) => { s.notes = E.generateSpeakerNotesForSlide(s); });
          api.renderAll(); api.scheduleSave();
          toast(`Generated speaker notes for ${deck.slides.length} slide(s)`);
          closeS17Modal();
          return;
        }
        if (intent === 'split_dense') {
          const extra = E.splitDenseSlide(sl);
          if (!extra) { outEl.textContent = 'Active slide is already concise (<= 5 bullet lines).'; return; }
          api.pushUndo();
          const idx = deck.slides.indexOf(sl);
          deck.slides.splice(idx + 1, 0, extra);
          api.renderAll(); api.scheduleSave();
          toast('Split dense slide into 2 balanced slides');
          closeS17Modal();
          return;
        }
        if (intent === 'polish_tone') {
          api.pushUndo();
          const n = E.polishSlideToneExecutive(sl);
          api.renderAll(); api.scheduleSave();
          toast(n ? `Polished ${n} text box(es) to executive tone` : 'Slide copy already concise');
          return;
        }
        if (intent === 'add_footer') {
          api.pushUndo();
          const n = E.applyDeckFooterAndNumbers(deck, deck.title || 'SDS PDF Studio');
          api.renderAll(); api.scheduleSave();
          toast(`Added slide numbers & footer to ${n} slide(s)`);
          closeS17Modal();
          return;
        }
        if (intent === 'audit_deck') {
          const issues = E.auditDeckContrastAndOverflow(deck);
          outEl.textContent = issues.length
            ? issues.map((it) => `Slide ${it.slide} [${it.type}]: ${it.detail}`).join('\n')
            : 'Deck Audit Passed: 0 contrast, tiny-font, or dense-slide issues!';
          return;
        }
        if (intent === 'bullets_to_visual') {
          const textEl = (sl.elements || []).find((e) => e.type === 'text' && String(e.text || '').includes('\n'));
          const lines = textEl ? String(textEl.text).split(/\r?\n/).map((l) => l.replace(/^[•\-*]\s*/, '').trim()).filter(Boolean) : [];
          api.pushUndo();
          const els = E.buildSlashComponentElements('process-chevron', { items: lines.length >= 2 ? lines : undefined, accent: deck.accentColor || '#0072B2' });
          sl.elements = (sl.elements || []).concat(els);
          api.renderAll(); api.scheduleSave();
          toast('Converted bullets into /process-chevron strip');
          closeS17Modal();
        }
      }

      byId('s17AiRunBtn')?.addEventListener('click', () => {
        const intent = E.matchSlideAiIntent(byId('s17AiPrompt').value);
        if (!intent) { outEl.textContent = 'Try: "build agenda", "split dense slide", "audit contrast", or click a chip.'; return; }
        runSlideAi(intent);
      });
      body.querySelectorAll('.s17-ai').forEach((btn) => {
        btn.addEventListener('click', () => runSlideAi(btn.dataset.intent));
      });
    });
  }

  // ---------- 2. Slide Layout & PWA Power Hub Modal ----------
  // B17 Fix #5: Fill white background before JPEG encode, skip SVGs/non-dataURLs, report skipped count
  async function batchCompressDeckImages(deck, quality) {
    let savedBytes = 0, count = 0, skipped = 0;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    for (const sl of (deck.slides || [])) {
      for (const el of (sl.elements || [])) {
        if (el.type !== 'image' || !el.src) continue;
        const src = String(el.src);
        if (!src.startsWith('data:image/') || src.startsWith('data:image/svg+xml')) {
          skipped++;
          continue;
        }
        const origLen = src.length;
        try {
          const img = await new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = src;
          });
          const scale = Math.min(1, 1280 / Math.max(1, img.naturalWidth || 1280));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const nextSrc = canvas.toDataURL('image/jpeg', quality || 0.72);
          if (nextSrc.length < origLen) {
            el.src = nextSrc;
            savedBytes += Math.round((origLen - nextSrc.length) * 0.75);
            count++;
          }
        } catch {
          skipped++;
        }
      }
    }
    return { count, savedKB: Math.round(savedBytes / 1024), skipped };
  }

  function openPwaPowerHubModal() {
    const api = s7();
    const deck = api?.activeDeck();
    const sl = api?.activeSlide();

    openS17Modal('Slide Layout Polish & PWA Power Hub (S17)', `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <div style="font-weight:700;margin-bottom:6px;">Slide Layout, Global Theme Swap &amp; Auto-Cover</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <button id="s17AutoShrinkBtn" type="button" class="s7-btn">Auto-Shrink Overflow</button>
            <button id="s17CenterSlideBtn" type="button" class="s7-btn">Align Center-to-Slide</button>
            <button id="s17MatchSizeBtn" type="button" class="s7-btn">Match Size</button>
            <button id="s17CompressImgsBtn" type="button" class="s7-btn">Batch Compress Deck Images</button>
            <button id="s17AutoCoverBtn" type="button" class="s7-btn">Insert Auto-Cover Slide</button>
          </div>
          <div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap;">
            <label>Font: <select id="s17SwapFont" style="border:1px solid #cbd5e1;border-radius:4px;padding:2px 4px;"><option value="Inter, sans-serif">Inter</option><option value="Georgia, serif">Georgia Serif</option><option value="ui-monospace, Menlo, monospace">Monospace</option></select></label>
            <label>Accent: <input id="s17SwapAccent" type="color" value="#0072B2"></label>
            <button id="s17SwapThemeBtn" type="button" class="s7-btn">Global Font/Accent Swap</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:4px;">CSV → Batch Certificates ZIP</div>
            <textarea id="s17CertCsv" rows="3" style="width:100%;font-family:monospace;border:1px solid #cbd5e1;border-radius:4px;padding:4px;">Name,Award,Date\nAarav Rao,First Prize,2026-12-23\nMeera Iyer,Distinction,2026-12-23</textarea>
            <button id="s17CertZipBtn" type="button" class="s7-btn" style="margin-top:6px;background:#0072B2;color:#fff;">Export Certificates ZIP</button>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
            <div style="font-weight:700;margin-bottom:4px;">Offline QR Batch Sheet PDF</div>
            <textarea id="s17QrLines" rows="3" style="width:100%;font-family:monospace;border:1px solid #cbd5e1;border-radius:4px;padding:4px;">https://durgacharan1720-cmd.github.io/Sds-pdf-studio/\nASSET-001\nASSET-002</textarea>
            <button id="s17QrPdfBtn" type="button" class="s7-btn" style="margin-top:6px;background:#009E73;color:#fff;">Generate QR Sheet PDF</button>
          </div>
        </div>

        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <div style="font-weight:700;margin-bottom:6px;">PWA Storage, Tags, Batch Renamer, Clicker &amp; .sdspack Backup</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button id="s17IdbInspectBtn" type="button" class="s7-btn">IndexedDB Vacuum Inspector</button>
            <button id="s17BatchRenBtn" type="button" class="s7-btn">Batch Renamer Preview</button>
            <button id="s17TagsBtn" type="button" class="s7-btn">Project Tags</button>
            <button id="s17ClickerBtn" type="button" class="s7-btn">Bluetooth Clicker Map</button>
            <button id="s17ShortcutsBtn" type="button" class="s7-btn">? Shortcut Overlay</button>
            <button id="s17ZenBtn" type="button" class="s7-btn">Toggle Zen Mode (F11)</button>
            <button id="s17PackExportBtn" type="button" class="s7-btn" style="background:#0f172a;color:#fff;">Export .sdspack Backup</button>
            <label class="s7-btn" style="cursor:pointer;">Import .sdspack <input id="s17PackImportIn" type="file" accept=".sdspack,.json,application/json,application/octet-stream" style="display:none;"></label>
          </div>
          <div id="s17HubOut" style="margin-top:8px;font-family:monospace;font-size:11px;white-space:pre-wrap;color:#334155;"></div>
        </div>
      </div>
    `, () => {
      const out = byId('s17HubOut');

      byId('s17AutoShrinkBtn')?.addEventListener('click', () => {
        if (!sl) { toast('Open Slides Studio first'); return; }
        api.pushUndo();
        const n = E.autoShrinkOverflowElements(sl);
        api.renderAll(); api.scheduleSave();
        toast(n ? `Auto-shrunk ${n} overflowing text box(es)` : 'No text overflow detected');
      });

      byId('s17CenterSlideBtn')?.addEventListener('click', () => {
        if (!sl) { toast('Open Slides Studio first'); return; }
        const dims = stageDims();
        api.pushUndo();
        E.alignElementsToSlide(sl.elements, 'center-h', dims.w, dims.h);
        api.renderAll(); api.scheduleSave();
        toast(`Centered slide elements horizontally (${dims.w}×${dims.h})`);
      });

      byId('s17MatchSizeBtn')?.addEventListener('click', () => {
        if (!sl || (sl.elements || []).length < 2) { toast('Need at least 2 elements on slide'); return; }
        api.pushUndo();
        E.matchElementSizes(sl.elements, sl.elements[0].id, 'width');
        api.renderAll(); api.scheduleSave();
        toast('Matched widths to first element');
      });

      byId('s17CompressImgsBtn')?.addEventListener('click', async () => {
        if (!deck) { toast('Open Slides Studio first'); return; }
        api.pushUndo();
        const r = await batchCompressDeckImages(deck, 0.72);
        api.renderAll(); api.scheduleSave();
        const skipNote = r.skipped ? ` (${r.skipped} skipped)` : '';
        toast(`Compressed ${r.count} image(s), saved ~${r.savedKB} KB${skipNote}`);
      });

      byId('s17AutoCoverBtn')?.addEventListener('click', () => {
        if (!deck) { toast('Open Slides Studio first'); return; }
        api.pushUndo();
        deck.slides.unshift({
          id: E.mkId('sl'),
          bg: '#0f172a',
          notes: '',
          elements: E.buildAutoCoverSlideElements({ title: deck.title || 'Project Briefing', accent: byId('s17SwapAccent').value }),
        });
        api.renderAll(); api.scheduleSave();
        toast('Inserted dark Auto-Cover slide at position 1');
      });

      byId('s17SwapThemeBtn')?.addEventListener('click', () => {
        if (!deck) { toast('Open Slides Studio first'); return; }
        api.pushUndo();
        const n = E.swapDeckFontAndAccent(deck, byId('s17SwapFont').value, byId('s17SwapAccent').value);
        api.renderAll(); api.scheduleSave();
        toast(`Swapped font/accent across ${n} element(s)`);
      });

      byId('s17CertZipBtn')?.addEventListener('click', async () => {
        if (typeof JSZip === 'undefined') { toast('JSZip unavailable'); return; }
        const rows = E.parseCsvRfc4180(byId('s17CertCsv').value);
        if (rows.length < 2) { toast('Need CSV header + at least 1 recipient row'); return; }
        const hdr = rows[0];
        const zip = new JSZip();
        rows.slice(1).forEach((r, i) => {
          const obj = {};
          hdr.forEach((h, ci) => { obj[h] = r[ci] ?? ''; });
          const slug = String(obj.Name || `cert_${i + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '_');
          zip.file(`${String(i + 1).padStart(2, '0')}_${slug}.html`, E.buildCertificateHtml(null, obj));
        });
        const blob = await zip.generateAsync({ type: 'blob' });
        triggerDownload(blob, 'batch_certificates.zip');
        toast(`Exported ${rows.length - 1} certificates to ZIP`);
      });

      byId('s17QrPdfBtn')?.addEventListener('click', async () => {
        try {
          const qrFn = window.__sdsV6S13Engine?.encodeQrMatrix;
          if (typeof qrFn !== 'function') { toast('S13 QR matrix engine unavailable'); return; }
          const lines = byId('s17QrLines').value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
          const bytes = await E.buildQrBatchPdf(lines, 3, 4, qrFn, window.PDFLib);
          triggerDownload(new Blob([bytes], { type: 'application/pdf' }), 'qr_batch_sheet.pdf');
          toast(`Generated QR Batch Sheet PDF (${lines.length} codes)`);
        } catch (err) { toast(err.message || String(err)); }
      });

      byId('s17IdbInspectBtn')?.addEventListener('click', async () => {
        try {
          const lsBytes = Object.keys(localStorage).reduce((a, k) => a + (k.length + (localStorage.getItem(k) || '').length) * 2, 0);
          let quotaStr = 'Storage API unavailable';
          if (navigator.storage && navigator.storage.estimate) {
            const est = await navigator.storage.estimate();
            quotaStr = `Used: ${(est.usage / 1048576).toFixed(2)} MB / Quota: ${(est.quota / 1048576).toFixed(1)} MB`;
          }
          out.textContent = `IndexedDB / Storage Inspector:\n  ${quotaStr}\n  localStorage keys: ${localStorage.length} (~${(lsBytes / 1024).toFixed(1)} KB)`;
        } catch (err) {
          out.textContent = 'Storage inspector unavailable (Private Browsing or restricted storage): ' + (err && err.message ? err.message : String(err));
        }
      });

      byId('s17BatchRenBtn')?.addEventListener('click', () => {
        const sample = ['report_draft.pdf', 'notes_draft.pdf', 'slides_draft.pptx'];
        const renamed = E.batchRenameFilenames(sample, { prefix: 'v6_', find: '_draft', replace: '_final', sequential: true, startAt: 1 });
        out.textContent = 'Batch Renamer Preview:\n' + sample.map((s, i) => `  ${s}  →  ${renamed[i]}`).join('\n');
      });

      byId('s17TagsBtn')?.addEventListener('click', async () => {
        const cur = safeGetJson(TAGS_STORAGE_KEY, ['Study', 'Work', 'Archive']);
        const next = window.__sdsDialog ? await window.__sdsDialog.prompt('Edit comma-separated Project Tags:', (Array.isArray(cur) ? cur : []).join(', ')) : null;
        if (next != null) {
          const tags = next.split(',').map((s) => s.trim()).filter(Boolean);
          safeSetJson(TAGS_STORAGE_KEY, tags);
          out.textContent = `Saved Project Tags: ${tags.map((t) => `[#${t}]`).join(' ')}`;
        }
      });

      byId('s17ClickerBtn')?.addEventListener('click', () => {
        const cur = safeGetJson(CLICKER_STORAGE_KEY, null) || E.DEFAULT_CLICKER_MAP;
        out.textContent = 'Active Bluetooth Clicker Key Map (works in Present Mode):\n' + Object.entries(cur).map(([k, v]) => `  ${k === ' ' ? 'Space' : k} → ${v}`).join('\n');
      });

      byId('s17ShortcutsBtn')?.addEventListener('click', () => { closeS17Modal(); openShortcutsOverlay(); });
      byId('s17ZenBtn')?.addEventListener('click', () => { closeS17Modal(); toggleZenMode(); });

      byId('s17PackExportBtn')?.addEventListener('click', () => {
        const snap = {
          tags: safeGetJson(TAGS_STORAGE_KEY, []),
          clickerMap: safeGetJson(CLICKER_STORAGE_KEY, null) || E.DEFAULT_CLICKER_MAP,
          activeDeck: deck || null,
        };
        const json = E.serializeSdsPack(snap);
        triggerDownload(new Blob([json], { type: 'application/json' }), 'sds_studio_backup.sdspack');
        toast('Exported .sdspack workspace backup');
      });

      // B17 Fix #9: Restore activeDeck slides/metadata in addition to tags & clickerMap
      byId('s17PackImportIn')?.addEventListener('change', async (ev) => {
        const f = ev.target.files?.[0];
        if (!f) return;
        try {
          if (f.size > E.MAX_SDSPACK_BYTES) throw new Error('File exceeds 10 MB .sdspack safety limit.');
          const pack = E.parseAndValidateSdsPack(await f.text());
          const restored = [];
          if (Array.isArray(pack.data.tags)) { safeSetJson(TAGS_STORAGE_KEY, pack.data.tags); restored.push('tags'); }
          if (pack.data.clickerMap && typeof pack.data.clickerMap === 'object' && !Array.isArray(pack.data.clickerMap)) {
            safeSetJson(CLICKER_STORAGE_KEY, pack.data.clickerMap);
            restored.push('clickerMap');
          }
          if (pack.data.activeDeck && Array.isArray(pack.data.activeDeck.slides) && deck && api) {
            api.pushUndo();
            deck.slides = pack.data.activeDeck.slides;
            if (typeof pack.data.activeDeck.title === 'string') deck.title = pack.data.activeDeck.title;
            if (typeof pack.data.activeDeck.accentColor === 'string') deck.accentColor = pack.data.activeDeck.accentColor;
            api.renderAll();
            api.scheduleSave();
            restored.push(`activeDeck (${deck.slides.length} slides)`);
          }
          out.textContent = `Imported valid .sdspack (${pack.version}, exported ${pack.exportedAt})\nRestored: ${restored.join(', ') || 'none'}`;
          toast('Restored .sdspack backup');
        } catch (err) { toast(err.message || String(err)); }
        finally { ev.target.value = ''; }
      });
    });
  }

  // ---------- 3. ? Global Shortcut Overlay & F11 Zen Mode ----------
  function openShortcutsOverlay() {
    openS17Modal('Global Keyboard Shortcuts (?)', `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:12px;">
        <div><strong>Global &amp; PDF</strong><br>• <code>Ctrl+K</code> — Command Palette<br>• <code>?</code> — This Shortcut Overlay<br>• <code>F11</code> — Zen Mode Fullscreen</div>
        <div><strong>Word Studio</strong><br>• <code>/</code> — Inline Slash Blocks<br>• <code>Ctrl+B/I/U</code> — Formatting<br>• <code>AI/Text</code> — 7 Offline AI Intents</div>
        <div><strong>Sheet Studio</strong><br>• <code>Ctrl+;</code> — Insert Local Date<br>• <code>Ctrl+'</code> — Copy Cell Above<br>• <code>F4</code> — Cycle $A$1 Anchor<br>• <code>h/j/k/l</code> — Optional Vim Nav</div>
        <div><strong>Slides &amp; Presenter</strong><br>• <code>PageDown / → / Space</code> — Next Slide<br>• <code>PageUp / ←</code> — Previous Slide<br>• <code>B / .</code> — Blackout · <code>W</code> — Whiteout</div>
      </div>
    `);
  }

  function toggleZenMode() {
    const on = document.body.classList.toggle('s17-zen-mode');
    if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!on && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    toast('Zen Mode ' + (on ? 'ON' : 'OFF'));
  }

  // B17 Fixes #3, #4, #8, #13: Use st.present.active, guard inInput, avoid double-advance
  // on S7's built-in keys, and implement Blackout/Whiteout overlay with cleanup.
  function bindGlobalS17Keys() {
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) removePresentCurtain();
    });

    document.addEventListener('keydown', (ev) => {
      const t = ev.target;
      const inInput = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

      if (ev.key === 'F11') {
        ev.preventDefault();
        toggleZenMode();
        return;
      }
      if (!inInput && ev.key === '?' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        ev.preventDefault();
        openShortcutsOverlay();
        return;
      }

      // Bluetooth Clicker integration during S7 Present Mode
      const api = s7();
      const st = api?.getState?.();
      if (!inInput && st && st.present && st.present.active) {
        const customMap = safeGetJson(CLICKER_STORAGE_KEY, null);
        const action = E.resolveClickerAction(ev.key, customMap);
        if (!action) return;

        if (action === 'blackout' || action === 'whiteout') {
          ev.preventDefault();
          togglePresentCurtain(action);
          return;
        }
        if (action === 'exit') {
          removePresentCurtain();
          if (!S7_BUILTIN_PRESENT_KEYS.has(ev.key)) {
            ev.preventDefault();
            api.exitPresentMode();
          }
          return;
        }
        // Only handle custom-mapped next/prev keys so S7's own listener doesn't double-advance
        const isCustomOverride = customMap && Object.prototype.hasOwnProperty.call(customMap, ev.key);
        if (!S7_BUILTIN_PRESENT_KEYS.has(ev.key) || isCustomOverride) {
          ev.preventDefault();
          if (isCustomOverride) ev.stopImmediatePropagation();
          if (action === 'next') api.presentAdvance(1);
          else if (action === 'prev') api.presentAdvance(-1);
        }
      }
    });
  }

  // ---------- 4. Mount Buttons in #s7SlidesWorkspace .s7-ribbon + Ctrl+K Commands ----------
  function mountS17Buttons() {
    const ribbon = document.querySelector('#s7SlidesWorkspace .s7-ribbon');
    if (!ribbon || byId('s17SlashAiBtn')) return;
    const b1 = document.createElement('button');
    b1.id = 's17SlashAiBtn';
    b1.type = 'button';
    b1.className = 's7-btn';
    b1.textContent = 'Slash/AI';
    b1.title = '9 PPT Slash Builders, 9 Offline Slide AI Intents & Markdown-to-PPT';
    b1.addEventListener('click', openSlideSlashAiModal);

    const b2 = document.createElement('button');
    b2.id = 's17PwaHubBtn';
    b2.type = 'button';
    b2.className = 's7-btn';
    b2.textContent = 'Layout/PWA';
    b2.title = 'Slide Layout Polish, Batch Certificates, QR Sheet PDF, Renamer & .sdspack';
    b2.addEventListener('click', openPwaPowerHubModal);

    ribbon.appendChild(b1);
    ribbon.appendChild(b2);
  }

  window.__sdsExtraCommands = (window.__sdsExtraCommands || []).concat([
    { label: 'Slides Studio: Open PPT Slash Builders & 9 Offline Slide AI Intents', run: () => { window.__sdsV6S3?.setWorkspaceMode('slides'); openSlideSlashAiModal(); } },
    { label: 'PWA Power Hub: Batch Certificates, QR Sheet PDF, Renamer, IndexedDB & .sdspack', run: openPwaPowerHubModal },
    { label: 'Studio: Global Keyboard Shortcuts Overlay (?)', run: openShortcutsOverlay },
    { label: 'Studio: Toggle Zen Mode (F11)', run: toggleZenMode },
  ]);

  window.__sdsV6S17 = {
    version: 'v6.0-S17-B17',
    engine: E,
    openSlideSlashAiModal,
    openPwaPowerHubModal,
    openShortcutsOverlay,
    toggleZenMode,
    togglePresentCurtain,
    removePresentCurtain,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { mountS17Buttons(); bindGlobalS17Keys(); });
  } else {
    mountS17Buttons();
    bindGlobalS17Keys();
  }
})();
;

/* --- [block 35] id="sdsV74SlideProScript" --- */
;
/* SDS PDF Studio v7.4 — Slide Studio Pro Engine
 * 60fps GPU-Only FLIP Morph Transitions, True Slide Masters & 1-Click Fix Slide Clutter.
 * Pure headless JS: zero boot-time DOM, zero timers, zero layout-thrashing animations.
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

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // ===== 1. 60fps GPU-Composited FLIP Morph Engine =====
  function getMorphKey(item) {
    if (!item) return null;
    if (item.morphId) return String(item.morphId).trim();
    if (item.name && String(item.name).indexOf('!!') === 0) return String(item.name).trim();
    if (item.id) return String(item.id).trim();
    return null;
  }

  function computeFlipMorph(fromItems, toItems, options) {
    options = options || {};
    var durationMs = clamp(Number(options.durationMs || 420), 80, 2000);
    var reducedMotion = Boolean(options.reducedMotion);
    var fromMap = Object.create(null);

    (fromItems || []).forEach(function (item) {
      var key = getMorphKey(item);
      if (key) fromMap[key] = item;
    });

    var transitions = [];
    var matchedCount = 0;

    (toItems || []).forEach(function (toItem) {
      var key = getMorphKey(toItem);
      var fromItem = key ? fromMap[key] : null;
      if (!fromItem) {
        transitions.push({
          key: key || ('anon-' + transitions.length),
          kind: 'enter',
          durationMs: reducedMotion ? 120 : durationMs,
          fromTransform: reducedMotion ? 'translate3d(0px,0px,0)' : 'translate3d(0px,12px,0) scale(0.98)',
          toTransform: 'translate3d(0px,0px,0) scale(1)',
          fromOpacity: 0,
          toOpacity: toItem.opacity != null ? Number(toItem.opacity) : 1,
          gpuOnly: true
        });
        return;
      }

      matchedCount += 1;
      var fw = Math.max(1, Number(fromItem.w || 1));
      var fh = Math.max(1, Number(fromItem.h || 1));
      var tw = Math.max(1, Number(toItem.w || 1));
      var th = Math.max(1, Number(toItem.h || 1));

      var dx = Number(fromItem.x || 0) - Number(toItem.x || 0);
      var dy = Number(fromItem.y || 0) - Number(toItem.y || 0);
      var sx = Number((fw / tw).toFixed(4));
      var sy = Number((fh / th).toFixed(4));
      var dRot = Number(fromItem.rotate || 0) - Number(toItem.rotate || 0);

      var fromTransform = reducedMotion
        ? 'translate3d(0px,0px,0)'
        : 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + sx + ',' + sy + ')' +
          (dRot ? ' rotate(' + dRot.toFixed(2) + 'deg)' : '');

      transitions.push({
        key: key,
        kind: 'morph',
        durationMs: reducedMotion ? 120 : durationMs,
        dx: dx,
        dy: dy,
        sx: sx,
        sy: sy,
        dRot: dRot,
        fromTransform: fromTransform,
        toTransform: 'translate3d(0px,0px,0) scale(1,1)' + (dRot ? ' rotate(0deg)' : ''),
        fromOpacity: fromItem.opacity != null ? Number(fromItem.opacity) : 1,
        toOpacity: toItem.opacity != null ? Number(toItem.opacity) : 1,
        gpuOnly: true
      });
    });

    return {
      durationMs: reducedMotion ? 120 : durationMs,
      reducedMotion: reducedMotion,
      matchedCount: matchedCount,
      transitions: transitions
    };
  }

  // ===== 2. True Slide Master & Layout Engine =====
  var MASTER_PRESETS = {
    'Executive Slate': {
      bg: '#ffffff',
      surface: '#f8fafc',
      text: '#0f172a',
      muted: '#475569',
      accent: '#2563eb',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      footerText: 'SDS PDF Studio Deck',
      showPageNumber: true
    },
    'Warm Paper': {
      bg: '#fbfaf7',
      surface: '#f3efe6',
      text: '#1c1917',
      muted: '#57534e',
      accent: '#b45309',
      titleFont: 'Georgia, serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      footerText: 'Editorial Brief',
      showPageNumber: true
    },
    'Midnight Ink': {
      bg: '#0f172a',
      surface: '#1e293b',
      text: '#f8fafc',
      muted: '#94a3b8',
      accent: '#38bdf8',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      footerText: 'Confidential Presentation',
      showPageNumber: true
    }
  };

  function createSlideMasterStore(initialPreset) {
    var presetName = MASTER_PRESETS[initialPreset] ? initialPreset : 'Executive Slate';
    var master = Object.assign({ preset: presetName }, MASTER_PRESETS[presetName]);

    function setPreset(name) {
      if (!MASTER_PRESETS[name]) return null;
      master = Object.assign({ preset: name }, MASTER_PRESETS[name]);
      return Object.assign({}, master);
    }

    function updateMaster(patch) {
      if (!patch || typeof patch !== 'object') return Object.assign({}, master);
      master = Object.assign({}, master, patch);
      return Object.assign({}, master);
    }

    function getMaster() {
      return Object.assign({}, master);
    }

    function resolveSlide(slide, index) {
      slide = slide || {};
      var overrides = slide.overrides || {};
      return Object.assign({}, master, overrides, {
        slideIndex: Number.isFinite(index) ? index : (slide.index || 0),
        pageNumberLabel: master.showPageNumber ? String((Number.isFinite(index) ? index : 0) + 1) : ''
      });
    }

    function applyToDeck(slides) {
      return (slides || []).map(function (s, idx) {
        return Object.assign({}, s, { resolvedMaster: resolveSlide(s, idx) });
      });
    }

    function toScopedCss(scopeSelector) {
      scopeSelector = scopeSelector || '#s7StageWrap';
      return (
        scopeSelector + ' .sds-slide-canvas, ' + scopeSelector + ' [data-slide-canvas] {' +
        'background:' + master.bg + ';color:' + master.text + ';font-family:' + master.bodyFont + ';' +
        '}\n' +
        scopeSelector + ' h1, ' + scopeSelector + ' h2, ' + scopeSelector + ' .sds-slide-title {' +
        'font-family:' + master.titleFont + ';color:' + master.text + ';' +
        '}\n' +
        scopeSelector + ' .sds-slide-accent { color:' + master.accent + '; }'
      );
    }

    return {
      setPreset: setPreset,
      updateMaster: updateMaster,
      getMaster: getMaster,
      resolveSlide: resolveSlide,
      applyToDeck: applyToDeck,
      toScopedCss: toScopedCss
    };
  }

  // ===== 3. 1-Click Fix Slide Clutter Engine =====
  function boxesOverlap(a, b, pad) {
    pad = Number(pad || 0);
    return (
      a.x < b.x + b.w + pad &&
      a.x + a.w + pad > b.x &&
      a.y < b.y + b.h + pad &&
      a.y + a.h + pad > b.y
    );
  }

  function countOverlaps(items) {
    var count = 0;
    for (var i = 0; i < items.length; i++) {
      for (var j = i + 1; j < items.length; j++) {
        if (boxesOverlap(items[i], items[j], 0)) count += 1;
      }
    }
    return count;
  }

  function fixSlideClutter(items, options) {
    options = options || {};
    var slideW = Math.max(320, Number(options.slideW || 1280));
    var slideH = Math.max(180, Number(options.slideH || 720));
    var marginX = Math.max(16, Number(options.marginX || 48));
    var marginY = Math.max(16, Number(options.marginY || 40));
    var gap = Math.max(8, Number(options.gap || 16));
    var minFontPx = Math.max(12, Number(options.minFontPx || 14));

    var raw = (items || []).map(function (it, idx) {
      return Object.assign({
        id: it.id || ('el-' + (idx + 1)),
        role: it.role || (idx === 0 ? 'title' : 'body'),
        x: Number(it.x || 0),
        y: Number(it.y || 0),
        w: Math.max(40, Number(it.w || 240)),
        h: Math.max(28, Number(it.h || 80)),
        fontSizePx: Number(it.fontSizePx || 16)
      }, it);
    });

    var overlapBefore = countOverlaps(raw);
    var fixes = [];
    var outOfBoundsFixed = 0;
    var tinyFontFixed = 0;

    // Separate title vs body elements
    var titles = raw.filter(function (el) { return el.role === 'title'; });
    var bodies = raw.filter(function (el) { return el.role !== 'title'; });

    var usableW = slideW - marginX * 2;
    var cursorY = marginY;

    var laidOut = [];
    titles.forEach(function (t) {
      var next = Object.assign({}, t);
      if (next.x < marginX || next.x + next.w > slideW - marginX || next.y < marginY || next.y + next.h > slideH - marginY) {
        outOfBoundsFixed += 1;
      }
      if (next.fontSizePx < 24) {
        tinyFontFixed += 1;
        next.fontSizePx = 28;
      }
      next.x = marginX;
      next.y = cursorY;
      next.w = usableW;
      next.h = clamp(next.h, 48, 84);
      cursorY += next.h + gap;
      laidOut.push(next);
    });

    if (bodies.length > 0) {
      var cols = bodies.length >= 2 ? Math.min(3, bodies.length) : 1;
      var rows = Math.ceil(bodies.length / cols);
      var cellW = Math.floor((usableW - gap * (cols - 1)) / cols);
      var availH = Math.max(80, slideH - marginY - cursorY);
      var cellH = Math.max(48, Math.floor((availH - gap * (rows - 1)) / rows));

      bodies.forEach(function (b, idx) {
        var next = Object.assign({}, b);
        if (next.x < marginX || next.x + next.w > slideW - marginX || next.y < marginY || next.y + next.h > slideH - marginY) {
          outOfBoundsFixed += 1;
        }
        if (next.fontSizePx < minFontPx) {
          tinyFontFixed += 1;
          next.fontSizePx = minFontPx;
        }
        var col = idx % cols;
        var row = Math.floor(idx / cols);
        next.x = marginX + col * (cellW + gap);
        next.y = cursorY + row * (cellH + gap);
        next.w = cellW;
        next.h = cellH;
        laidOut.push(next);
      });
    }

    var overlapAfter = countOverlaps(laidOut);
    if (overlapBefore > overlapAfter) fixes.push('Resolved ' + (overlapBefore - overlapAfter) + ' overlapping box(es)');
    if (outOfBoundsFixed > 0) fixes.push('Snapped ' + outOfBoundsFixed + ' off-canvas element(s) inside safe margins');
    if (tinyFontFixed > 0) fixes.push('Raised ' + tinyFontFixed + ' unreadable small font(s) to >= ' + minFontPx + 'px');
    if (fixes.length === 0) fixes.push('Aligned ' + laidOut.length + ' element(s) onto a clean safe-margin grid');

    return {
      elements: laidOut,
      overlapCountBefore: overlapBefore,
      overlapCountAfter: overlapAfter,
      outOfBoundsFixed: outOfBoundsFixed,
      tinyFontFixed: tinyFontFixed,
      fixesApplied: fixes
    };
  }

  var api = {
    computeFlipMorph: computeFlipMorph,
    createSlideMasterStore: createSlideMasterStore,
    fixSlideClutter: fixSlideClutter,
    countOverlaps: countOverlaps,
    MASTER_PRESETS: MASTER_PRESETS,
    escHtml: escHtml
  };

  root.__sdsV74 = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* SDS PDF Studio v7.4 — Lazy-Mounted Slide Studio Pro UI
 * Zero boot-time modal DOM construction; registers dormant in window.__sdsV7Lazy.
 * Auto-suspends inactive studios on iPadOS/Android so only one heavy studio runs at a time.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.__sdsV74) return;
  var V74 = window.__sdsV74;
  var lazy = window.__sdsV7Lazy || null;

  var masterStore = null;
  var modalEl = null;
  var styleTagEl = null;
  var activeTab = 'morph';
  var morphState = false;
  var morphTimer = null;

  function ensureMaster() {
    if (!masterStore) masterStore = V74.createSlideMasterStore('Executive Slate');
  }

  function applyMasterCss() {
    ensureMaster();
    if (!styleTagEl) {
      styleTagEl = document.createElement('style');
      styleTagEl.id = 'v74ScopedSlideMasterCss';
      document.head.appendChild(styleTagEl);
    }
    styleTagEl.textContent = masterStore.toScopedCss('#s7StageWrap');
  }

  function clearMorphTimer() {
    if (morphTimer) {
      clearTimeout(morphTimer);
      morphTimer = null;
    }
  }

  function renderBadge() {
    var badge = document.getElementById('v74LazyBadge');
    if (!badge || !lazy) return;
    var st = lazy.status();
    badge.textContent = st.activeCount + ' active · ' + st.dormantCount + ' dormant' + (st.suspendedCount ? ' · ' + st.suspendedCount + ' paused' : '');
  }

  function renderTabBody() {
    if (!modalEl) return;
    ensureMaster();
    renderBadge();
    var body = document.getElementById('v74SlideTabBody');
    if (!body) return;

    if (activeTab === 'morph') {
      var reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">GPU-only <code>translate3d</code> + <code>scale</code> FLIP morph (zero layout reflow; respects Reduced Motion).</div>' +
        '<div id="v74MorphStage" style="position:relative;height:130px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;overflow:hidden;">' +
        '<div id="v74MorphCard" style="position:absolute;left:16px;top:18px;width:120px;height:44px;border-radius:10px;background:#2563eb;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">!!HeroCard</div>' +
        '</div>' +
        '<label style="font-size:12px;font-weight:600;">Morph Duration (ms)<input id="v74MorphDur" type="number" min="100" max="1500" value="' + (reduced ? 120 : 420) + '" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" /></label>' +
        '<button type="button" id="v74RunMorphBtn" style="padding:9px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Preview 60fps FLIP Morph</button>';
    } else if (activeTab === 'master') {
      var m = masterStore.getMaster();
      var opts = Object.keys(V74.MASTER_PRESETS).map(function (name) {
        return '<option value="' + V74.escHtml(name) + '"' + (m.preset === name ? ' selected' : '') + '>' + V74.escHtml(name) + '</option>';
      }).join('');
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">Change once to cascade background, typography, accent, and footer across every slide.</div>' +
        '<label style="font-size:12px;font-weight:600;">Master Theme<select id="v74MasterPreset" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;">' + opts + '</select></label>' +
        '<label style="font-size:12px;font-weight:600;">Accent Color<input id="v74MasterAccent" type="color" value="' + V74.escHtml(m.accent) + '" style="display:block;width:100%;height:40px;margin-top:4px;border:1px solid #cbd5e1;border-radius:8px;" /></label>' +
        '<label style="font-size:12px;font-weight:600;">Master Footer<input id="v74MasterFooter" type="text" value="' + V74.escHtml(m.footerText) + '" style="display:block;width:100%;margin-top:4px;font-size:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;" /></label>' +
        '<button type="button" id="v74ApplyMasterBtn" style="padding:9px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Apply Slide Master to Deck</button>';
    } else {
      body.innerHTML =
        '<div style="font-size:12px;color:#475569;">Auto-resolves overlapping boxes, off-canvas drift, and tiny unreadable fonts into a clean safe-margin grid.</div>' +
        '<button type="button" id="v74FixClutterBtn" style="padding:9px 12px;border-radius:8px;border:none;background:#0f172a;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">1-Click Fix Slide Clutter</button>' +
        '<div id="v74ClutterResult" style="font-size:12px;color:#334155;border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;">Tap above to audit &amp; align the active slide layout.</div>';
    }
  }

  function runPreviewMorph() {
    var card = document.getElementById('v74MorphCard');
    if (!card) return;
    clearMorphTimer();
    var dur = Number((document.getElementById('v74MorphDur') || {}).value || 420);
    var reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var a = [{ morphId: '!!HeroCard', x: 16, y: 18, w: 120, h: 44 }];
    var b = [{ morphId: '!!HeroCard', x: 240, y: 54, w: 190, h: 60 }];
    var res = V74.computeFlipMorph(morphState ? b : a, morphState ? a : b, { durationMs: dur, reducedMotion: reduced });
    morphState = !morphState;
    var tr = res.transitions[0];
    card.style.willChange = 'transform, opacity';
    card.style.transition = 'none';
    card.style.transform = tr.fromTransform;
    card.style.opacity = String(tr.fromOpacity);
    // Force single frame then play
    void card.offsetWidth;
    card.style.transition = 'transform ' + tr.durationMs + 'ms cubic-bezier(0.22,1,0.36,1), opacity ' + tr.durationMs + 'ms ease';
    card.style.transform = tr.toTransform;
    card.style.opacity = String(tr.toOpacity);
    morphTimer = setTimeout(function () {
      if (card) card.style.willChange = 'auto';
      morphTimer = null;
    }, tr.durationMs + 40);
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'v74SlideProModal';
    modalEl.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    modalEl.style.cssText = 'z-index:99992;background:rgba(15,23,42,0.55);height:100dvh;';
    modalEl.innerHTML =
      '<div style="background:#fff;color:#0f172a;border-radius:14px;max-width:560px;width:100%;max-height:86dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.3);font-family:Inter,sans-serif;">' +
      '<div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;touch-action:none;">' +
      '<div><div style="font-weight:700;font-size:14px;">Slide Studio Pro</div><div id="v74LazyBadge" style="font-size:11px;color:#64748b;">Lazy Ready</div></div>' +
      '<button type="button" id="v74CloseBtn" style="border:none;background:transparent;font-size:20px;cursor:pointer;padding:2px 8px;">&times;</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;padding:10px 16px 0;border-bottom:1px solid #f1f5f9;">' +
      '<button type="button" data-v74-tab="morph" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:#f1f5f9;font-size:12px;font-weight:600;cursor:pointer;">FLIP Morph</button>' +
      '<button type="button" data-v74-tab="master" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Slide Master</button>' +
      '<button type="button" data-v74-tab="clutter" style="padding:7px 12px;border:none;border-radius:8px 8px 0 0;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Fix Clutter</button>' +
      '</div>' +
      '<div id="v74SlideTabBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch;"></div>' +
      '</div>';
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.id === 'v74CloseBtn') {
        clearMorphTimer();
        modalEl.classList.add('hidden');
        if (lazy && lazy.profile.autoSuspendInactive) lazy.suspend('v74-slide-pro');
        return;
      }
      var tabBtn = e.target.closest('[data-v74-tab]');
      if (tabBtn) {
        activeTab = tabBtn.getAttribute('data-v74-tab');
        modalEl.querySelectorAll('[data-v74-tab]').forEach(function (b) {
          b.style.background = b === tabBtn ? '#f1f5f9' : 'transparent';
        });
        renderTabBody();
        return;
      }
      if (e.target.id === 'v74RunMorphBtn') {
        runPreviewMorph();
      } else if (e.target.id === 'v74ApplyMasterBtn') {
        var preset = (document.getElementById('v74MasterPreset') || {}).value;
        var accent = (document.getElementById('v74MasterAccent') || {}).value;
        var footer = (document.getElementById('v74MasterFooter') || {}).value;
        if (preset) masterStore.setPreset(preset);
        masterStore.updateMaster({ accent: accent, footerText: footer });
        applyMasterCss();
        renderTabBody();
      } else if (e.target.id === 'v74FixClutterBtn') {
        var s7 = window.__sdsV6S7, sl = s7 && typeof s7.activeSlide === 'function' ? s7.activeSlide() : null;
        var liveEls = (sl && Array.isArray(sl.elements) && sl.elements.length)
          ? sl.elements.map(function (el, idx) {
              return { id: el.id, role: idx === 0 ? 'title' : 'body', x: Number(el.x) || 0, y: Number(el.y) || 0, w: Number(el.w) || 320, h: Number(el.h) || 80, fontSizePx: Number(el.fontSize) || 18 };
            })
          : [];
        var fixed = V74.fixSlideClutter(liveEls);
        if (sl && Array.isArray(fixed.elements)) {
          fixed.elements.forEach(function (fe) {
            var target = sl.elements.find(function (el) { return el.id === fe.id; });
            if (target) { target.x = Math.round(fe.x); target.y = Math.round(fe.y); target.w = Math.round(fe.w); target.h = Math.round(fe.h); }
          });
          if (typeof s7.renderAll === 'function') s7.renderAll();
          else if (typeof s7.renderStage === 'function') s7.renderStage();
          if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
        }
        var resEl = document.getElementById('v74ClutterResult');
        if (resEl) {
          resEl.innerHTML =
            '<strong>Live Slide Overlaps:</strong> ' + fixed.overlapCountBefore + ' &rarr; ' + fixed.overlapCountAfter + '<br>' +
            (fixed.fixesApplied.length ? fixed.fixesApplied.map(function (f) { return '&bull; ' + V74.escHtml(f); }).join('<br>') : '&bull; Slide layout is already clean.');
        }
      }
    });

    return modalEl;
  }

  function openSlidePro() {
    var m = ensureModal();
    m.classList.remove('hidden');
    renderTabBody();
  }

  // Register lazily — stays dormant at boot!
  if (lazy) {
    lazy.register('v74-slide-pro', {
      studio: 'slides',
      label: 'Slide Studio Pro',
      activate: function () {
        ensureMaster();
        return { master: masterStore, open: openSlidePro };
      },
      suspend: function () {
        clearMorphTimer();
        if (modalEl) modalEl.classList.add('hidden');
      }
    });
  }

  function mountTrigger() {
    var host = document.getElementById('s7StageWrap') || document.getElementById('s7SlidesWorkspace');
    if (!host || document.getElementById('v74SlideProOpenBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v74SlideProOpenBtn';
    btn.textContent = 'Slide Pro';
    btn.title = 'Open FLIP Morph, Slide Master & 1-Click Fix Clutter (Lazy Loaded)';
    btn.style.cssText = 'position:relative;z-index:20;margin:6px;padding:3px 10px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:11px;font-weight:600;cursor:pointer;';
    btn.addEventListener('click', function () {
      if (lazy) lazy.activate('v74-slide-pro');
      openSlidePro();
    });
    host.insertBefore(btn, host.firstChild);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTrigger, { once: true });
  } else {
    mountTrigger();
  }

  window.__sdsV74Open = function () {
    if (lazy) lazy.activate('v74-slide-pro');
    openSlidePro();
  };
})();
;

/* --- [block 43] id="sdsV84SlidesProScript" --- */
;
(function () {
  'use strict';

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 4.1 - 4.3: SmartArt-Lite SVG Diagram Engine (6 types, zero CDN)
  function renderSmartArtSVG(kind, rawItems, opts) {
    var o = Object.assign({ width: 640, height: 260, palette: ['#2563eb', '#0891b2', '#059669', '#d97706', '#7c3aed', '#dc2626'] }, opts || {});
    var items = (Array.isArray(rawItems) && rawItems.length ? rawItems : ['Step 1', 'Step 2', 'Step 3']).map(function (it) {
      return typeof it === 'string' ? { label: it, sub: '' } : { label: String(it.label || ''), sub: String(it.sub || '') };
    });
    var w = o.width, h = o.height, pal = o.palette;
    var k = String(kind || 'process').toLowerCase();
    var body = '';

    if (k === 'process') {
      var n = items.length;
      var gap = 16;
      var boxW = Math.max(70, (w - 40 - gap * (n - 1)) / n);
      var boxH = 84;
      var y = (h - boxH) / 2;
      body = items.map(function (it, i) {
        var x = 20 + i * (boxW + gap);
        var col = pal[i % pal.length];
        var arrow = i < n - 1
          ? '<polygon points="' + (x + boxW + 3).toFixed(1) + ',' + (y + boxH / 2 - 7).toFixed(1) + ' ' + (x + boxW + gap - 3).toFixed(1) + ',' + (y + boxH / 2).toFixed(1) + ' ' + (x + boxW + 3).toFixed(1) + ',' + (y + boxH / 2 + 7).toFixed(1) + '" fill="#64748b" />'
          : '';
        return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + boxW.toFixed(1) + '" height="' + boxH + '" rx="10" fill="' + col + '" />' +
          '<text x="' + (x + boxW / 2).toFixed(1) + '" y="' + (y + boxH / 2 + 5).toFixed(1) + '" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="14" font-weight="600">' + esc(it.label) + '</text>' +
          arrow;
      }).join('');
    } else if (k === 'timeline') {
      var nT = items.length;
      var midY = h / 2;
      body = '<line x1="36" y1="' + midY + '" x2="' + (w - 36) + '" y2="' + midY + '" stroke="#94a3b8" stroke-width="3" stroke-linecap="round" />';
      body += items.map(function (it, i) {
        var cx = nT === 1 ? w / 2 : 56 + (i / (nT - 1)) * (w - 112);
        var up = i % 2 === 0;
        var ly = up ? midY - 42 : midY + 48;
        var col = pal[i % pal.length];
        return '<circle cx="' + cx.toFixed(1) + '" cy="' + midY + '" r="10" fill="' + col + '" stroke="#fff" stroke-width="3" />' +
          '<line x1="' + cx.toFixed(1) + '" y1="' + (up ? midY - 10 : midY + 10) + '" x2="' + cx.toFixed(1) + '" y2="' + (up ? ly + 10 : ly - 16) + '" stroke="' + col + '" stroke-width="2" />' +
          '<text x="' + cx.toFixed(1) + '" y="' + ly + '" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="13" font-weight="600">' + esc(it.label) + '</text>';
      }).join('');
    } else if (k === 'hierarchy') {
      var root = items[0];
      var children = items.slice(1);
      if (!children.length) children = [{ label: 'Branch A', sub: '' }, { label: 'Branch B', sub: '' }];
      var rw = 160, rh = 44, rx = (w - rw) / 2, ry = 24;
      body = '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="8" fill="' + pal[0] + '" />' +
        '<text x="' + (w / 2) + '" y="' + (ry + 27) + '" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="14" font-weight="700">' + esc(root.label) + '</text>';
      var cn = children.length;
      var cw = Math.max(84, (w - 40 - (cn - 1) * 14) / cn);
      var cy = h - 78;
      var midLineY = ry + rh + 32;
      body += '<line x1="' + (w / 2) + '" y1="' + (ry + rh) + '" x2="' + (w / 2) + '" y2="' + midLineY + '" stroke="#64748b" stroke-width="2" />';
      var firstCx = 20 + cw / 2;
      var lastCx = 20 + (cn - 1) * (cw + 14) + cw / 2;
      body += '<line x1="' + firstCx.toFixed(1) + '" y1="' + midLineY + '" x2="' + lastCx.toFixed(1) + '" y2="' + midLineY + '" stroke="#64748b" stroke-width="2" />';
      body += children.map(function (ch, idx) {
        var x = 20 + idx * (cw + 14);
        var cx = x + cw / 2;
        var col = pal[(idx + 1) % pal.length];
        return '<line x1="' + cx.toFixed(1) + '" y1="' + midLineY + '" x2="' + cx.toFixed(1) + '" y2="' + cy + '" stroke="#64748b" stroke-width="2" />' +
          '<rect x="' + x.toFixed(1) + '" y="' + cy + '" width="' + cw.toFixed(1) + '" height="44" rx="8" fill="' + col + '" />' +
          '<text x="' + cx.toFixed(1) + '" y="' + (cy + 27) + '" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="13" font-weight="600">' + esc(ch.label) + '</text>';
      }).join('');
    } else if (k === 'cycle') {
      var nC = items.length;
      var cx0 = w / 2, cy0 = h / 2, rad = Math.min(w, h) * 0.34;
      body = '<circle cx="' + cx0 + '" cy="' + cy0 + '" r="' + rad.toFixed(1) + '" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="6 4" />';
      body += items.map(function (it, idx) {
        var ang = (idx / nC) * Math.PI * 2 - Math.PI / 2;
        var nx = cx0 + Math.cos(ang) * rad;
        var ny = cy0 + Math.sin(ang) * rad;
        var col = pal[idx % pal.length];
        return '<rect x="' + (nx - 54).toFixed(1) + '" y="' + (ny - 18).toFixed(1) + '" width="108" height="36" rx="18" fill="' + col + '" />' +
          '<text x="' + nx.toFixed(1) + '" y="' + (ny + 5).toFixed(1) + '" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="12" font-weight="600">' + esc(it.label) + '</text>';
      }).join('');
    } else if (k === 'matrix2x2') {
      var quads = [items[0] || { label: 'Q1' }, items[1] || { label: 'Q2' }, items[2] || { label: 'Q3' }, items[3] || { label: 'Q4' }];
      var qw = (w - 56) / 2, qh = (h - 44) / 2;
      var coords = [[20, 16], [36 + qw, 16], [20, 28 + qh], [36 + qw, 28 + qh]];
      body = quads.map(function (q, idx) {
        var x = coords[idx][0], y = coords[idx][1], col = pal[idx % pal.length];
        return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + qw.toFixed(1) + '" height="' + qh.toFixed(1) + '" rx="10" fill="' + col + '" fill-opacity="0.9" />' +
          '<text x="' + (x + qw / 2).toFixed(1) + '" y="' + (y + qh / 2 + 5).toFixed(1) + '" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="14" font-weight="700">' + esc(q.label) + '</text>';
      }).join('');
    } else {
      // pyramid
      var nP = items.length;
      var topY = 18, botY = h - 18, totalH = botY - topY;
      var tierH = totalH / nP;
      var maxW = w * 0.78;
      body = items.map(function (it, idx) {
        var y1 = topY + idx * tierH;
        var y2 = y1 + tierH - 4;
        var w1 = (idx / nP) * maxW;
        var w2 = ((idx + 1) / nP) * maxW;
        var cx = w / 2;
        var pts = (cx - w1 / 2).toFixed(1) + ',' + y1.toFixed(1) + ' ' +
          (cx + w1 / 2).toFixed(1) + ',' + y1.toFixed(1) + ' ' +
          (cx + w2 / 2).toFixed(1) + ',' + y2.toFixed(1) + ' ' +
          (cx - w2 / 2).toFixed(1) + ',' + y2.toFixed(1);
        var col = pal[idx % pal.length];
        return '<polygon points="' + pts + '" fill="' + col + '" />' +
          '<text x="' + cx.toFixed(1) + '" y="' + ((y1 + y2) / 2 + 5).toFixed(1) + '" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="13" font-weight="700">' + esc(it.label) + '</text>';
      }).join('');
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="SmartArt ' + esc(k) + '">' + body + '</svg>';
  }

  // 4.4: Smart Alignment & Distribution Engine
  function alignElements(boxes, mode) {
    var list = (boxes || []).map(function (b) { return Object.assign({}, b); });
    if (list.length < 2) return list;
    var m = String(mode || 'left').toLowerCase();
    var minX = Math.min.apply(null, list.map(function (b) { return b.x; }));
    var maxX = Math.max.apply(null, list.map(function (b) { return b.x + b.w; }));
    var minY = Math.min.apply(null, list.map(function (b) { return b.y; }));
    var maxY = Math.max.apply(null, list.map(function (b) { return b.y + b.h; }));
    var centerX = (minX + maxX) / 2;
    var middleY = (minY + maxY) / 2;

    return list.map(function (b) {
      if (m === 'left') b.x = minX;
      else if (m === 'right') b.x = maxX - b.w;
      else if (m === 'center') b.x = centerX - b.w / 2;
      else if (m === 'top') b.y = minY;
      else if (m === 'bottom') b.y = maxY - b.h;
      else if (m === 'middle') b.y = middleY - b.h / 2;
      return b;
    });
  }

  function distributeElements(boxes, axis) {
    var list = (boxes || []).map(function (b) { return Object.assign({}, b); });
    if (list.length < 3) return list;
    var horiz = String(axis || 'horizontal').toLowerCase() !== 'vertical';
    list.sort(function (a, b) { return horiz ? (a.x - b.x) : (a.y - b.y); });
    var first = list[0];
    if (horiz) {
      var maxEndX = Math.max.apply(null, list.map(function (b) { return b.x + b.w; }));
      var totalSpan = maxEndX - first.x;
      var totalW = list.reduce(function (s, b) { return s + b.w; }, 0);
      var gap = (totalSpan - totalW) / (list.length - 1);
      var curX = first.x;
      for (var i = 0; i < list.length; i++) {
        list[i].x = Number(curX.toFixed(2));
        curX += list[i].w + gap;
      }
    } else {
      var maxEndY = Math.max.apply(null, list.map(function (b) { return b.y + b.h; }));
      var totalSpanY = maxEndY - first.y;
      var totalH = list.reduce(function (s, b) { return s + b.h; }, 0);
      var gapY = (totalSpanY - totalH) / (list.length - 1);
      var curY = first.y;
      for (var j = 0; j < list.length; j++) {
        list[j].y = Number(curY.toFixed(2));
        curY += list[j].h + gapY;
      }
    }
    return list;
  }

  // 4.5: Z-Order Layer Manager
  function reorderZ(layers, id, action) {
    var arr = (layers || []).map(function (l) { return Object.assign({}, l); });
    arr.sort(function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
    var idx = arr.findIndex(function (l) { return l.id === id; });
    if (idx === -1) return arr;
    var act = String(action || '').toLowerCase();
    var item = arr.splice(idx, 1)[0];
    if (act === 'front') arr.push(item);
    else if (act === 'back') arr.unshift(item);
    else if (act === 'forward') arr.splice(Math.min(arr.length, idx + 1), 0, item);
    else if (act === 'backward') arr.splice(Math.max(0, idx - 1), 0, item);
    else arr.splice(idx, 0, item);
    return arr.map(function (l, i) { l.zIndex = i + 1; return l; });
  }

  // 4.6: Slide Sorter Grid Engine
  function createSlideSorter(initialSlides) {
    var slides = (initialSlides || []).map(function (s, i) {
      return Object.assign({ id: 'sl_' + (i + 1), title: 'Slide ' + (i + 1), notes: '', skipped: false, section: '' }, s);
    });
    return {
      list: function () { return slides.map(function (s) { return Object.assign({}, s); }); },
      listVisible: function () { return slides.filter(function (s) { return !s.skipped; }).map(function (s) { return Object.assign({}, s); }); },
      reorder: function (fromIdx, toIdx) {
        if (fromIdx < 0 || fromIdx >= slides.length || toIdx < 0 || toIdx >= slides.length) return this.list();
        var moved = slides.splice(fromIdx, 1)[0];
        slides.splice(toIdx, 0, moved);
        return this.list();
      },
      duplicate: function (idx) {
        if (idx < 0 || idx >= slides.length) return this.list();
        var copy = Object.assign({}, slides[idx], { id: slides[idx].id + '_copy_' + (slides.length + 1), title: slides[idx].title + ' (Copy)' });
        slides.splice(idx + 1, 0, copy);
        return this.list();
      },
      remove: function (idx) {
        if (idx >= 0 && idx < slides.length && slides.length > 1) slides.splice(idx, 1);
        return this.list();
      },
      toggleSkip: function (idx) {
        if (idx >= 0 && idx < slides.length) slides[idx].skipped = !slides[idx].skipped;
        return this.list();
      },
      setSection: function (idx, sectionTitle) {
        if (idx >= 0 && idx < slides.length) slides[idx].section = String(sectionTitle || '');
        return this.list();
      }
    };
  }

  // 4.7: Presenter View & Rehearsal Timer
  function formatTimeMs(ms) {
    var totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
    var mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    var ss = String(totalSec % 60).padStart(2, '0');
    return mm + ':' + ss;
  }

  function createPresenterController(slides) {
    var list = Array.isArray(slides) ? slides.slice() : [];
    var idx = 0;
    var elapsedMs = 0;
    var running = false;
    var startedAt = 0;
    var timerId = null;

    function getElapsedMs() {
      return running ? elapsedMs + (Date.now() - startedAt) : elapsedMs;
    }

    function pause() {
      if (running) {
        elapsedMs += Date.now() - startedAt;
        running = false;
      }
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function start(onTick) {
      if (running) return;
      running = true;
      startedAt = Date.now();
      if (typeof onTick === 'function') {
        timerId = setInterval(function () { onTick(formatTimeMs(getElapsedMs())); }, 500);
      }
    }

    function reset() {
      pause();
      elapsedMs = 0;
    }

    return {
      getCurrent: function () { return list[idx] || null; },
      getNext: function () { return list[idx + 1] || null; },
      getIndex: function () { return idx; },
      nextSlide: function () { if (idx < list.length - 1) idx++; return this.getCurrent(); },
      prevSlide: function () { if (idx > 0) idx--; return this.getCurrent(); },
      start: start,
      pause: pause,
      reset: reset,
      teardown: pause,
      getElapsedMs: getElapsedMs,
      formatTime: function () { return formatTimeMs(getElapsedMs()); }
    };
  }

  // 4.8: Optional Laser Pointer Overlay (pointer-events:none, zero ink saved)
  function createLaserOverlayState() {
    var st = { enabled: false, active: false, x: 0, y: 0, persistsToSlide: false };
    return {
      setEnabled: function (v) { st.enabled = !!v; if (!st.enabled) st.active = false; return Object.assign({}, st); },
      move: function (x, y) { if (!st.enabled) return Object.assign({}, st); st.active = true; st.x = Number(x) || 0; st.y = Number(y) || 0; return Object.assign({}, st); },
      clear: function () { st.active = false; return Object.assign({}, st); },
      getState: function () { return Object.assign({}, st); }
    };
  }

  // 4.9: GPU-Only Slide Transition Selector (respects prefers-reduced-motion)
  function getTransitionSpec(kind, reducedMotion) {
    if (reducedMotion) {
      return { kind: 'None', durationMs: 0, gpuOnly: true, properties: [], cleanupProps: ['will-change'] };
    }
    var k = String(kind || 'Fade');
    var map = {
      'None': { durationMs: 0, properties: [] },
      'Fade': { durationMs: 280, properties: ['opacity'] },
      'Push': { durationMs: 320, properties: ['transform', 'opacity'] },
      'Zoom': { durationMs: 300, properties: ['transform', 'opacity'] },
      'FLIP Morph': { durationMs: 360, properties: ['transform', 'opacity'] }
    };
    var spec = map[k] || map['Fade'];
    return {
      kind: map[k] ? k : 'Fade',
      durationMs: spec.durationMs,
      gpuOnly: true,
      properties: spec.properties.slice(),
      cleanupProps: ['will-change']
    };
  }

  // 4.10: On-Click Animation Step Sequencer
  function createStepSequencer(steps) {
    var ordered = (steps || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var cursor = 0;
    return {
      advance: function () { if (cursor < ordered.length) cursor++; return this.getVisibleIds(); },
      rewind: function () { if (cursor > 0) cursor--; return this.getVisibleIds(); },
      reset: function () { cursor = 0; return []; },
      getCursor: function () { return cursor; },
      getVisibleIds: function () { return ordered.slice(0, cursor).map(function (s) { return s.id; }); }
    };
  }

  // 4.11: Print Handout Layout Generator (2, 4, or 6 slides per page + optional ruled notes)
  function generateHandoutHTML(slides, opts) {
    var o = Object.assign({ perPage: 4, notesLines: true, title: 'Presentation Handout' }, opts || {});
    var perPage = [2, 4, 6].indexOf(Number(o.perPage)) !== -1 ? Number(o.perPage) : 4;
    var cols = perPage === 2 ? 1 : 2;
    var list = Array.isArray(slides) ? slides : [];
    var pages = [];
    for (var i = 0; i < list.length; i += perPage) {
      pages.push(list.slice(i, i + perPage));
    }
    var notesHtml = o.notesLines
      ? '<div class="ho-notes"><div class="ho-line"></div><div class="ho-line"></div><div class="ho-line"></div></div>'
      : '';
    var pageBlocks = pages.map(function (pg, pIdx) {
      var cards = pg.map(function (s, sIdx) {
        return '<div class="ho-card"><div class="ho-slide"><strong>' + esc(s.title || ('Slide ' + (pIdx * perPage + sIdx + 1))) + '</strong><p>' + esc(s.notes || '') + '</p></div>' + notesHtml + '</div>';
      }).join('');
      return '<section class="ho-page" style="grid-template-columns:repeat(' + cols + ',1fr);">' + cards + '</section>';
    }).join('');
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(o.title) + '</title>' +
      '<style>@page{size:A4;margin:12mm;}body{font-family:system-ui,sans-serif;margin:0;color:#0f172a;}.ho-page{display:grid;gap:12px;page-break-after:always;padding:8px;}.ho-card{border:1px solid #cbd5e1;border-radius:8px;padding:10px;}.ho-slide{min-height:90px;}.ho-notes{margin-top:8px;}.ho-line{border-bottom:1px solid #94a3b8;height:18px;}</style>' +
      '</head><body>' + pageBlocks + '</body></html>';
  }

  // 4.12: Deck Accessibility & WCAG Contrast Audit
  function hexToRgb(hex) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function relativeLuminance(hex) {
    var rgb = hexToRgb(hex).map(function (c) {
      var v = c / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function contrastRatio(fgHex, bgHex) {
    var l1 = relativeLuminance(fgHex);
    var l2 = relativeLuminance(bgHex);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
  }

  function auditDeckAccessibility(slides) {
    var issues = [];
    (slides || []).forEach(function (sl, idx) {
      var slideNum = idx + 1;
      if (!sl.title || !String(sl.title).trim()) {
        issues.push({ slide: slideNum, type: 'missing-title', message: 'Slide ' + slideNum + ' is missing a title' });
      }
      var bg = sl.bg || '#ffffff';
      (sl.elements || []).forEach(function (el) {
        if (el.type === 'text') {
          var ratio = contrastRatio(el.color || '#0f172a', bg);
          var minReq = (el.fontSize || 16) >= 24 ? 3.0 : 4.5;
          if (ratio < minReq) {
            issues.push({ slide: slideNum, type: 'low-contrast', ratio: ratio, required: minReq, message: 'Contrast ' + ratio + ':1 < ' + minReq + ':1 on Slide ' + slideNum });
          }
        } else if (el.type === 'image') {
          if (!el.alt || !String(el.alt).trim()) {
            issues.push({ slide: slideNum, type: 'missing-alt', message: 'Image missing alt text on Slide ' + slideNum });
          }
        }
      });
    });
    return { passed: issues.length === 0, issueCount: issues.length, issues: issues };
  }

  window.__sdsV84 = {
    version: '8.4.0',
    renderSmartArtSVG: renderSmartArtSVG,
    alignElements: alignElements,
    distributeElements: distributeElements,
    reorderZ: reorderZ,
    createSlideSorter: createSlideSorter,
    createPresenterController: createPresenterController,
    createLaserOverlayState: createLaserOverlayState,
    getTransitionSpec: getTransitionSpec,
    createStepSequencer: createStepSequencer,
    generateHandoutHTML: generateHandoutHTML,
    contrastRatio: contrastRatio,
    auditDeckAccessibility: auditDeckAccessibility
  };
})();

(function () {
  'use strict';

  var MODAL_ID = 'v84SlidesProModal';
  var MODULE_ID = 'v84-slides-pro';
  var mounted = false;
  var presenter = null;
  var laserState = null;

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function clampModalToViewport(modal) {
    if (!modal || !window.visualViewport) return;
    var vh = Math.floor(window.visualViewport.height || window.innerHeight || 700);
    var card = modal.querySelector('.v84-card');
    if (card) card.style.maxHeight = Math.max(280, vh - 24) + 'px';
  }

  function cleanupRuntime() {
    if (presenter && typeof presenter.teardown === 'function') presenter.teardown();
    if (laserState && typeof laserState.clear === 'function') laserState.clear();
    var stage = document.getElementById('s7StageWrap');
    if (stage) stage.style.willChange = 'auto';
  }

  function mountModal() {
    if (mounted && document.getElementById(MODAL_ID)) return document.getElementById(MODAL_ID);
    var api = window.__sdsV84;
    if (!laserState && api) laserState = api.createLaserOverlayState();
    if (!presenter && api) {
      presenter = api.createPresenterController([
        { title: 'Executive Summary', notes: 'Open with the core problem and target outcome.' },
        { title: 'Architecture & Milestones', notes: 'Walk through the 3-phase delivery roadmap.' },
        { title: 'Next Steps', notes: 'Confirm owners and review dates.' }
      ]);
    }

    var modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Slides Pro Studio');
    modal.style.cssText = 'position:fixed;inset:0;z-index:99986;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.58);padding:12px;height:100dvh;box-sizing:border-box;';

    modal.innerHTML = '' +
      '<div class="v84-card" style="width:min(920px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:#ffffff;color:#0f172a;border-radius:14px;box-shadow:0 24px 64px rgba(0,0,0,.35);overflow:hidden;font-family:system-ui,-apple-system,sans-serif;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#0f172a;color:#f8fafc;">' +
          '<strong style="font-size:15px;">✨ Slides Pro Studio (v8.4)</strong>' +
          '<button type="button" id="v84CloseBtn" style="min-height:40px;min-width:40px;padding:0 12px;border:none;border-radius:8px;background:#334155;color:#fff;font-size:14px;cursor:pointer;">✕</button>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;">' +
          '<button type="button" class="v84-tab" data-tab="smartart" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#0f172a;color:#fff;font-size:13px;cursor:pointer;">SmartArt-Lite</button>' +
          '<button type="button" class="v84-tab" data-tab="align" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Align &amp; Z-Order</button>' +
          '<button type="button" class="v84-tab" data-tab="presenter" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Presenter &amp; Transitions</button>' +
          '<button type="button" class="v84-tab" data-tab="handouts" style="min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:13px;cursor:pointer;">Handouts &amp; A11y Audit</button>' +
        '</div>' +
        '<div style="padding:14px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:12px;">' +
          '<div class="v84-pane" data-pane="smartart">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<select id="v84SaKind" style="min-height:40px;font-size:16px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="process">Process Flow</option><option value="timeline">Timeline</option><option value="hierarchy">Hierarchy / Org Chart</option>' +
                '<option value="cycle">Cycle</option><option value="matrix2x2">2×2 Matrix</option><option value="pyramid">Pyramid</option>' +
              '</select>' +
              '<input id="v84SaItems" type="text" value="Plan, Design, Build, Verify" style="flex:1;min-width:200px;min-height:40px;font-size:16px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
              '<button type="button" id="v84SaRenderBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Render SVG</button>' +
            '</div>' +
            '<div id="v84SaOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;overflow-x:auto;"></div>' +
          '</div>' +
          '<div class="v84-pane" data-pane="align" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" id="v84AlignLeftBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Align Left</button>' +
              '<button type="button" id="v84DistHorizBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Distribute Horizontally</button>' +
              '<button type="button" id="v84BringFrontBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Bring Layer Front</button>' +
            '</div>' +
            '<div id="v84AlignOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-family:monospace;font-size:13px;">Ready</div>' +
          '</div>' +
          '<div class="v84-pane" data-pane="presenter" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
              '<button type="button" id="v84PresPrev" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">◀ Prev</button>' +
              '<button type="button" id="v84PresNext" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Next ▶</button>' +
              '<button type="button" id="v84TimerStart" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#059669;color:#fff;font-size:14px;cursor:pointer;">▶ Start Timer</button>' +
              '<button type="button" id="v84TimerPause" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">⏸ Pause</button>' +
              '<button type="button" id="v84LaserBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">🔴 Laser: Off</button>' +
              '<select id="v84TransSel" style="min-height:40px;font-size:16px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option>None</option><option selected>Fade</option><option>Push</option><option>Zoom</option><option>FLIP Morph</option>' +
              '</select>' +
            '</div>' +
            '<div id="v84PresOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
          '<div class="v84-pane" data-pane="handouts" style="display:none;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<select id="v84HoPerPage" style="min-height:40px;font-size:16px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;">' +
                '<option value="2">2 Slides / Page</option><option value="4" selected>4 Slides / Page</option><option value="6">6 Slides / Page</option>' +
              '</select>' +
              '<button type="button" id="v84HoExportBtn" style="min-height:40px;padding:0 14px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer;">Download Handout HTML</button>' +
              '<button type="button" id="v84A11yBtn" style="min-height:40px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px;cursor:pointer;">Run WCAG Contrast Audit</button>' +
            '</div>' +
            '<div id="v84HoOut" style="margin-top:10px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);
    mounted = true;

    modal.querySelector('#v84CloseBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    modal.querySelectorAll('.v84-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-tab');
        modal.querySelectorAll('.v84-tab').forEach(function (b) {
          var active = b === btn;
          b.style.background = active ? '#0f172a' : '#fff';
          b.style.color = active ? '#fff' : '#0f172a';
        });
        modal.querySelectorAll('.v84-pane').forEach(function (p) {
          p.style.display = p.getAttribute('data-pane') === tab ? 'block' : 'none';
        });
      });
    });

    modal.querySelector('#v84SaRenderBtn').addEventListener('click', function () {
      var kind = modal.querySelector('#v84SaKind').value;
      var items = modal.querySelector('#v84SaItems').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var svgStr = api.renderSmartArtSVG(kind, items);
      modal.querySelector('#v84SaOut').innerHTML = svgStr;
      var s7 = window.__sdsV6S7, sl = s7 && typeof s7.activeSlide === 'function' ? s7.activeSlide() : null;
      if (sl && Array.isArray(sl.elements)) {
        var dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        sl.elements.push({ id: 'el_sa_' + Date.now().toString(36), type: 'image', x: 160, y: 200, w: 640, h: 260, src: dataUrl, alt: 'SmartArt ' + kind });
        if (typeof s7.renderAll === 'function') s7.renderAll();
        else if (typeof s7.renderStage === 'function') s7.renderStage();
        if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
      }
    });

    function mutateLiveSlideElements(opName, fn) {
      var s7 = window.__sdsV6S7, sl = s7 && typeof s7.activeSlide === 'function' ? s7.activeSlide() : null;
      if (!sl || !Array.isArray(sl.elements) || !sl.elements.length) {
        modal.querySelector('#v84AlignOut').textContent = 'No elements on active slide.';
        return;
      }
      var updated = fn(sl.elements);
      if (Array.isArray(updated)) {
        updated.forEach(function (u) {
          var target = sl.elements.find(function (e) { return e.id === u.id; });
          if (target) { if (u.x != null) target.x = u.x; if (u.y != null) target.y = u.y; if (u.zIndex != null) target.zIndex = u.zIndex; }
        });
      }
      if (typeof s7.renderAll === 'function') s7.renderAll();
      else if (typeof s7.renderStage === 'function') s7.renderStage();
      if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
      modal.querySelector('#v84AlignOut').textContent = opName + ' applied to ' + sl.elements.length + ' live slide element(s).';
    }
    modal.querySelector('#v84AlignLeftBtn').addEventListener('click', function () {
      mutateLiveSlideElements('Aligned Left', function (els) { return api.alignElements(els, 'left'); });
    });
    modal.querySelector('#v84DistHorizBtn').addEventListener('click', function () {
      mutateLiveSlideElements('Distributed Horizontally', function (els) { return api.distributeElements(els, 'horizontal'); });
    });
    modal.querySelector('#v84BringFrontBtn').addEventListener('click', function () {
      mutateLiveSlideElements('Brought to Front', function (els) {
        var first = els[0];
        if (!first) return els;
        var reordered = api.reorderZ(els.map(function (e, i) { return Object.assign({}, e, { zIndex: e.zIndex || (i + 1) }); }), first.id, 'front');
        if (els.length > 1) { var moved = els.shift(); els.push(moved); }
        return reordered;
      });
    });

    function renderPresenter() {
      var cur = presenter.getCurrent();
      var nxt = presenter.getNext();
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var spec = api.getTransitionSpec(modal.querySelector('#v84TransSel').value, reduced);
      modal.querySelector('#v84PresOut').innerHTML =
        '<div><strong>Current:</strong> ' + escHtml(cur ? cur.title : '-') + ' | <strong>Timer:</strong> <span id="v84TimerRead">' + presenter.formatTime() + '</span></div>' +
        '<div style="margin-top:4px;"><strong>Notes:</strong> ' + escHtml(cur ? cur.notes : '') + '</div>' +
        '<div style="margin-top:4px;font-size:13px;color:#475569;"><strong>Next:</strong> ' + escHtml(nxt ? nxt.title : 'End of deck') + ' | <strong>Transition:</strong> ' + escHtml(spec.kind) + ' (' + spec.durationMs + 'ms, GPU-only)</div>';
    }
    renderPresenter();

    modal.querySelector('#v84PresPrev').addEventListener('click', function () { presenter.prevSlide(); renderPresenter(); });
    modal.querySelector('#v84PresNext').addEventListener('click', function () { presenter.nextSlide(); renderPresenter(); });
    modal.querySelector('#v84TransSel').addEventListener('change', renderPresenter);
    modal.querySelector('#v84TimerStart').addEventListener('click', function () {
      presenter.start(function (t) {
        var el = modal.querySelector('#v84TimerRead');
        if (el) el.textContent = t;
      });
    });
    modal.querySelector('#v84TimerPause').addEventListener('click', function () { presenter.pause(); renderPresenter(); });
    modal.querySelector('#v84LaserBtn').addEventListener('click', function () {
      var next = !laserState.getState().enabled;
      laserState.setEnabled(next);
      modal.querySelector('#v84LaserBtn').textContent = next ? '🔴 Laser: On (No Ink)' : '🔴 Laser: Off';
    });

    function getLiveSlidesForV84() {
      var s7 = window.__sdsV6S7;
      var dk = s7 && typeof s7.activeDeck === 'function' ? s7.activeDeck() : null;
      if (dk && Array.isArray(dk.slides) && dk.slides.length) {
        return dk.slides.map(function (sl, idx) {
          var txtEl = (sl.elements || []).find(function (e) { return e.type === 'text' && String(e.text || '').trim(); });
          var title = txtEl ? String(txtEl.text).split(/\r?\n/)[0].slice(0, 80) : ('Slide ' + (idx + 1));
          return { title: title, notes: sl.notes || '', bg: sl.bg || '#ffffff', elements: sl.elements || [] };
        });
      }
      return [{ title: 'Slide 1', notes: '', bg: '#ffffff', elements: [] }];
    }

    modal.querySelector('#v84HoExportBtn').addEventListener('click', function () {
      var perPage = Number(modal.querySelector('#v84HoPerPage').value || 4);
      var liveSlides = getLiveSlidesForV84();
      var htmlOut = api.generateHandoutHTML(liveSlides, { perPage: perPage, notesLines: true });
      var blob = new Blob([htmlOut], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'slides_handout_' + perPage + 'up.html';
      window.__sdsClickAnchor(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      modal.querySelector('#v84HoOut').textContent = 'Exported ' + perPage + '-up printable handout HTML (' + liveSlides.length + ' live slides).';
    });

    modal.querySelector('#v84A11yBtn').addEventListener('click', function () {
      var report = api.auditDeckAccessibility(getLiveSlidesForV84());
      modal.querySelector('#v84HoOut').innerHTML = report.passed
        ? '<span style="color:#166534;font-weight:600;">✓ All slides pass WCAG AA contrast &amp; alt-text checks.</span>'
        : '<div style="color:#b91c1c;font-weight:600;">Found ' + report.issueCount + ' accessibility issue(s):</div>' +
          report.issues.map(function (it) { return '<div>• ' + escHtml(it.message) + '</div>'; }).join('');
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
    cleanupRuntime();
    var modal = document.getElementById(MODAL_ID);
    if (modal) modal.style.display = 'none';
    if (window.__sdsV7Lazy && typeof window.__sdsV7Lazy.suspend === 'function') {
      window.__sdsV7Lazy.suspend(MODULE_ID);
    }
  }

  function suspendModule() {
    cleanupRuntime();
    var modal = document.getElementById(MODAL_ID);
    if (modal && modal._v8ResizeHandler && window.visualViewport) {
      window.visualViewport.removeEventListener('resize', modal._v8ResizeHandler);
      modal._v8ResizeHandler = null;
    }
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    mounted = false;
  }

  function injectSlideTrigger() {
    var anchor = document.getElementById('s7ThemeBtn');
    if (!anchor || document.getElementById('v84SlidesProTriggerBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'v84SlidesProTriggerBtn';
    btn.type = 'button';
    btn.className = 's7-btn';
    btn.title = 'Slides Pro Studio (SmartArt, Presenter View, Handouts, A11y Audit)';
    btn.textContent = '✨ Pro';
    btn.style.cssText = 'min-height:32px;padding:0 10px;font-weight:600;';
    btn.addEventListener('click', openModal);
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  }

  function registerLazy() {
    if (window.__sdsV7Lazy && typeof window.__sdsV7Lazy.register === 'function') {
      window.__sdsV7Lazy.register(MODULE_ID, {
        label: 'Slides Pro Studio (v8.4)',
        activate: mountModal,
        suspend: suspendModule
      });
    }
  }

  window.addEventListener('pagehide', cleanupRuntime);
  window.__sdsV84Open = openModal;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerLazy();
      injectSlideTrigger();
    });
  } else {
    registerLazy();
    injectSlideTrigger();
  }
})();
;

/* === Round 1 Parity Upgrade (v9.0-r3 Hardened): r1_03_slide_pro.js === */
;
/* === SDS PDF Studio v9.0-r2 — r1_03_slide_pro.js ===
 * Round 1 Slide Pro Parity Module:
 *  - Slide Master & 8 Built-in Design Themes (live apply-to-all-slides)
 *  - Smart Alignment & Distribute tools + Snap-to-Grid toggle
 *  - Slide Transitions & Element Entrance Animations (Fade, Push, Zoom, Wipe, Appear + duration)
 *  - Presenter View overlay (current slide, next slide, speaker notes, live timer, laser pointer)
 *  - Native .pptx export via SDSCdn.load('pptxgenjs') + SDSExport.download()
 */
(function () {
  'use strict';
  if (window.__sdsR1SlidePro) return;

  const STAGE_W = 1280;
  const STAGE_H = 720;
  const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  const GRID_STEP = 20;

  // ---------------------------------------------------------------------------
  // 1. Slide Master & 8 Built-in Design Themes
  // ---------------------------------------------------------------------------
  const THEMES = {
    executive_navy: {
      key: 'executive_navy',
      name: 'Executive Navy',
      bg: '#0f1f3d',
      surface: '#162b52',
      titleColor: '#f8fafc',
      textColor: '#cbd5e1',
      mutedColor: '#94a3b8',
      accent: '#d4a843',
      titleFont: 'Georgia, serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      swatches: ['#0f1f3d', '#d4a843', '#f8fafc'],
    },
    swiss_minimal: {
      key: 'swiss_minimal',
      name: 'Swiss Minimal',
      bg: '#ffffff',
      surface: '#f4f4f5',
      titleColor: '#09090b',
      textColor: '#27272a',
      mutedColor: '#71717a',
      accent: '#dc2626',
      titleFont: 'Helvetica Neue, Arial, sans-serif',
      bodyFont: 'Helvetica Neue, Arial, sans-serif',
      swatches: ['#ffffff', '#dc2626', '#09090b'],
    },
    editorial_warm: {
      key: 'editorial_warm',
      name: 'Editorial Warm',
      bg: '#faf6f0',
      surface: '#f0e9dd',
      titleColor: '#2b2118',
      textColor: '#4e3e30',
      mutedColor: '#8c7763',
      accent: '#b45309',
      titleFont: 'Georgia, Cambria, serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      swatches: ['#faf6f0', '#b45309', '#2b2118'],
    },
    dark_slate: {
      key: 'dark_slate',
      name: 'Dark Slate',
      bg: '#0f172a',
      surface: '#1e293b',
      titleColor: '#f1f5f9',
      textColor: '#cbd5e1',
      mutedColor: '#94a3b8',
      accent: '#38bdf8',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      swatches: ['#0f172a', '#38bdf8', '#f1f5f9'],
    },
    academic_serif: {
      key: 'academic_serif',
      name: 'Academic Serif',
      bg: '#f7f9fc',
      surface: '#e9eff7',
      titleColor: '#102a43',
      textColor: '#243b53',
      mutedColor: '#627d98',
      accent: '#1d4ed8',
      titleFont: 'Times New Roman, Georgia, serif',
      bodyFont: 'Georgia, serif',
      swatches: ['#f7f9fc', '#1d4ed8', '#102a43'],
    },
    emerald_pitch: {
      key: 'emerald_pitch',
      name: 'Emerald Pitch',
      bg: '#06281f',
      surface: '#0b3d30',
      titleColor: '#ecfdf5',
      textColor: '#a7f3d0',
      mutedColor: '#6ee7b7',
      accent: '#10b981',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      swatches: ['#06281f', '#10b981', '#ecfdf5'],
    },
    sunset_modern: {
      key: 'sunset_modern',
      name: 'Sunset Modern',
      bg: '#fff7f2',
      surface: '#ffece0',
      titleColor: '#431407',
      textColor: '#7c2d12',
      mutedColor: '#9a3412',
      accent: '#ea580c',
      titleFont: 'Trebuchet MS, Inter, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      swatches: ['#fff7f2', '#ea580c', '#431407'],
    },
    monochrome: {
      key: 'monochrome',
      name: 'Monochrome',
      bg: '#f5f5f5',
      surface: '#e5e5e5',
      titleColor: '#171717',
      textColor: '#404040',
      mutedColor: '#737373',
      accent: '#171717',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      swatches: ['#f5f5f5', '#404040', '#171717'],
    },
  };

  const TRANSITION_TYPES = ['none', 'fade', 'push', 'zoom', 'wipe', 'appear'];
  const ANIM_TYPES = ['none', 'fade', 'push', 'zoom', 'wipe', 'appear'];

  const runtime = {
    snapGrid: false,
    gridStep: GRID_STEP,
    presenter: {
      open: false,
      slideIdx: 0,
      laserOn: false,
      timerRunning: false,
      elapsedSec: 0,
      timerId: null,
    },
    activeModal: null,
  };

  // ---------------------------------------------------------------------------
  // 2. Host Bridge Helpers
  // ---------------------------------------------------------------------------
  function getS7() {
    return window.__sdsV6S7 || null;
  }

  function getState() {
    const s7 = getS7();
    return s7 && typeof s7.getState === 'function' ? s7.getState() : null;
  }

  function getDeck() {
    const s7 = getS7();
    return s7 && typeof s7.activeDeck === 'function' ? s7.activeDeck() : null;
  }

  function getSlide() {
    const s7 = getS7();
    return s7 && typeof s7.activeSlide === 'function' ? s7.activeSlide() : null;
  }

  function ensureSlidesMode() {
    if (window.__sdsV6S3 && typeof window.__sdsV6S3.setWorkspaceMode === 'function') {
      window.__sdsV6S3.setWorkspaceMode('slides');
    }
    const s7 = getS7();
    if (s7 && typeof s7.initSlidesOnce === 'function') {
      return s7.initSlidesOnce();
    }
    return Promise.resolve();
  }

  function notify(msg, isError) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === 'function') {
      window.__studioBridge.showToast(msg);
      return;
    }
    if (!document.body) return;
    let el = document.getElementById('r1Slide_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'r1Slide_toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText =
        'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10090;' +
        'padding:10px 16px;border-radius:8px;font:600 13px/1.35 Inter,system-ui,sans-serif;' +
        'box-shadow:0 8px 24px rgba(0,0,0,0.35);color:#f8fafc;max-width:90vw;text-align:center;' +
        'pointer-events:none;transition:opacity 0.2s ease;';
      document.body.appendChild(el);
    }
    el.style.background = isError ? '#991b1b' : '#0f172a';
    el.style.border = isError ? '1px solid #ef4444' : '1px solid #334155';
    el.textContent = String(msg || '');
    el.style.opacity = '1';
    clearTimeout(el.__r1Timer);
    el.__r1Timer = setTimeout(() => {
      if (el) el.style.opacity = '0';
    }, 3200);
  }

  function commitChange(reason) {
    const s7 = getS7();
    if (s7) {
      if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
      if (typeof s7.renderAll === 'function') s7.renderAll();
    }
    if (window.SDSBus) {
      window.SDSBus.emit('slide:pro:updated', { reason: reason || 'update' });
    }
    syncGridOverlay();
  }

  function pushUndo() {
    const s7 = getS7();
    if (s7 && typeof s7.pushUndo === 'function') s7.pushUndo();
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripHash(hex) {
    const s = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
      return s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    }
    if (/^[0-9a-fA-F]{6}$/.test(s)) return s;
    return '000000';
  }

  // ---------------------------------------------------------------------------
  // 3. Inject Scoped CSS (solid backdrop, >=40px tap targets, <=14px selects)
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById('r1Slide_styles')) return;
    const style = document.createElement('style');
    style.id = 'r1Slide_styles';
    style.textContent = `
      .r1Slide_backdrop {
        position: fixed;
        inset: 0;
        z-index: 10040;
        background: rgba(2, 6, 23, 0.78);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
      }
      .r1Slide_dialog {
        width: min(760px, 100%);
        max-height: min(88vh, 860px);
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
        font-family: Inter, system-ui, -apple-system, sans-serif;
      }
      .r1Slide_head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        background: #1e293b;
        border-bottom: 1px solid #334155;
      }
      .r1Slide_title {
        font-size: 15px;
        font-weight: 700;
        margin: 0;
        color: #f8fafc;
      }
      .r1Slide_body {
        padding: 16px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .r1Slide_foot {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 8px;
        padding: 12px 16px;
        background: #1e293b;
        border-top: 1px solid #334155;
      }
      .r1Slide_btn {
        min-height: 40px;
        min-width: 40px;
        padding: 0 14px;
        border-radius: 8px;
        border: 1px solid #475569;
        background: #1e293b;
        color: #f8fafc;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        box-sizing: border-box;
      }
      .r1Slide_btn:hover { background: #334155; }
      .r1Slide_btn:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
      .r1Slide_btnPrimary {
        background: #2563eb;
        border-color: #3b82f6;
        color: #ffffff;
      }
      .r1Slide_btnPrimary:hover { background: #1d4ed8; }
      .r1Slide_btnActive {
        background: #0f766e;
        border-color: #14b8a6;
        color: #ffffff;
      }
      .r1Slide_select,
      .r1Slide_input {
        min-height: 40px;
        font-size: 13px;
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid #475569;
        background: #020617;
        color: #f8fafc;
        box-sizing: border-box;
      }
      .r1Slide_label {
        font-size: 12px;
        font-weight: 600;
        color: #cbd5e1;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .r1Slide_grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        gap: 10px;
      }
      .r1Slide_themeCard {
        min-height: 92px;
        padding: 10px;
        border-radius: 10px;
        border: 2px solid #334155;
        cursor: pointer;
        text-align: left;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
        box-sizing: border-box;
      }
      .r1Slide_themeCard.is-active {
        border-color: #38bdf8;
        box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.35);
      }
      .r1Slide_swatches {
        display: flex;
        gap: 6px;
      }
      .r1Slide_swatch {
        width: 18px;
        height: 18px;
        border-radius: 4px;
        border: 1px solid rgba(148, 163, 184, 0.5);
      }
      .r1Slide_row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .r1Slide_sectionTitle {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #94a3b8;
        margin: 0;
      }
      .r1Slide_gridOverlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 999;
        background-image:
          linear-gradient(to right, rgba(56, 189, 248, 0.22) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(56, 189, 248, 0.22) 1px, transparent 1px);
      }

      /* Transitions & Element Entrance Animations */
      @keyframes r1Slide_kf_fade {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes r1Slide_kf_push {
        from { opacity: 0.25; transform: translateX(48px); }
        to { opacity: 1; transform: translateX(0); }
      }
      @keyframes r1Slide_kf_zoom {
        from { opacity: 0; transform: scale(0.86); }
        to { opacity: 1; transform: scale(1); }
      }
      @keyframes r1Slide_kf_wipe {
        from { clip-path: inset(0 100% 0 0); }
        to { clip-path: inset(0 0 0 0); }
      }
      @keyframes r1Slide_kf_appear {
        0% { opacity: 0; }
        99% { opacity: 0; }
        100% { opacity: 1; }
      }
      .r1Slide_anim_fade { animation-name: r1Slide_kf_fade; animation-fill-mode: both; animation-timing-function: ease-out; }
      .r1Slide_anim_push { animation-name: r1Slide_kf_push; animation-fill-mode: both; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
      .r1Slide_anim_zoom { animation-name: r1Slide_kf_zoom; animation-fill-mode: both; animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1); }
      .r1Slide_anim_wipe { animation-name: r1Slide_kf_wipe; animation-fill-mode: both; animation-timing-function: ease-in-out; }
      .r1Slide_anim_appear { animation-name: r1Slide_kf_appear; animation-fill-mode: both; animation-timing-function: step-end; }

      /* Presenter View Overlay */
      .r1Slide_presenter {
        position: fixed;
        inset: 0;
        z-index: 10060;
        background: #020617;
        color: #f8fafc;
        display: flex;
        flex-direction: column;
        font-family: Inter, system-ui, sans-serif;
      }
      .r1Slide_presBar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 10px 16px;
        background: #0f172a;
        border-bottom: 1px solid #334155;
      }
      .r1Slide_presMain {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr);
        gap: 14px;
        padding: 14px;
        box-sizing: border-box;
      }
      @media (max-width: 820px) {
        .r1Slide_presMain {
          grid-template-columns: 1fr;
          overflow-y: auto;
        }
      }
      .r1Slide_presStageBox {
        position: relative;
        background: #0b1120;
        border: 1px solid #334155;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        min-height: 240px;
      }
      .r1Slide_presSide {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-height: 0;
      }
      .r1Slide_presNextBox {
        background: #0b1120;
        border: 1px solid #334155;
        border-radius: 10px;
        padding: 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .r1Slide_presNotesWrap {
        flex: 1;
        min-height: 140px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .r1Slide_presNotes {
        flex: 1;
        width: 100%;
        min-height: 120px;
        resize: none;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid #334155;
        background: #0f172a;
        color: #f8fafc;
        font-size: 14px;
        line-height: 1.5;
        box-sizing: border-box;
      }
      .r1Slide_laserDot {
        position: absolute;
        width: 14px;
        height: 14px;
        margin: -7px 0 0 -7px;
        border-radius: 50%;
        background: #ef4444;
        box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.35), 0 0 14px 4px rgba(239, 68, 68, 0.75);
        pointer-events: none;
        z-index: 50;
        display: none;
      }
      .r1Slide_timer {
        font-variant-numeric: tabular-nums;
        font-size: 16px;
        font-weight: 700;
        color: #38bdf8;
        padding: 0 8px;
      }
    `;
    document.head.appendChild(style);
  }

  function closeActiveModal() {
    if (runtime.activeModal && runtime.activeModal.parentNode) {
      runtime.activeModal.parentNode.removeChild(runtime.activeModal);
    }
    runtime.activeModal = null;
  }

  function openModal(id, title, bodyHtml, footerHtml) {
    injectStyles();
    closeActiveModal();
    const backdrop = document.createElement('div');
    backdrop.id = id;
    backdrop.className = 'r1Slide_backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML =
      '<div class="r1Slide_dialog">' +
      '  <div class="r1Slide_head">' +
      '    <h2 class="r1Slide_title">' + escapeHtml(title) + '</h2>' +
      '    <button type="button" class="r1Slide_btn" id="' + id + '_close" aria-label="Close">Close</button>' +
      '  </div>' +
      '  <div class="r1Slide_body" id="' + id + '_body">' + bodyHtml + '</div>' +
      (footerHtml ? '  <div class="r1Slide_foot" id="' + id + '_foot">' + footerHtml + '</div>' : '') +
      '</div>';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeActiveModal();
    });
    document.body.appendChild(backdrop);
    runtime.activeModal = backdrop;
    const closeBtn = document.getElementById(id + '_close');
    if (closeBtn) closeBtn.addEventListener('click', closeActiveModal);
    return backdrop;
  }

  // ---------------------------------------------------------------------------
  // 4. Register themes into S7 Core + Apply Theme / Slide Master
  // ---------------------------------------------------------------------------
  function registerThemesInS7() {
    const s7 = getS7();
    if (!s7 || !s7.core || !s7.core.THEMES) return;
    Object.keys(THEMES).forEach((k) => {
      const t = THEMES[k];
      s7.core.THEMES[k] = {
        name: t.name,
        bg: t.bg,
        titleColor: t.titleColor,
        textColor: t.textColor,
        accent: t.accent,
        titleFont: t.titleFont,
        bodyFont: t.bodyFont,
      };
    });
  }

  function applyThemeToDeck(themeKey, masterOpts) {
    const theme = THEMES[themeKey];
    if (!theme) return false;
    const dk = getDeck();
    if (!dk) {
      notify('No active presentation deck found.', true);
      return false;
    }
    registerThemesInS7();
    pushUndo();
    dk.themeKey = theme.key;
    dk.master = Object.assign({
      accentBar: true,
      showSlideNumber: true,
      footerText: '',
    }, dk.master || {}, {
      themeKey: theme.key,
      fontTitle: theme.titleFont,
      fontBody: theme.bodyFont,
    }, masterOpts || {});

    const slides = Array.isArray(dk.slides) ? dk.slides : [];
    slides.forEach((sl, idx) => {
      sl.bg = theme.bg;
      if (!Array.isArray(sl.elements)) sl.elements = [];
      sl.elements.forEach((el) => {
        if (el.role === 'accent') {
          el.fill = theme.accent;
          return;
        }
        if (el.type === 'text') {
          if (el.role === 'title') {
            el.color = theme.titleColor;
            el.fontFamily = dk.master.fontTitle || theme.titleFont;
          } else if (el.role === 'r1_master_footer') {
            el.color = theme.mutedColor;
            el.fontFamily = dk.master.fontBody || theme.bodyFont;
            const parts = [];
            if (dk.master.footerText) parts.push(dk.master.footerText);
            if (dk.master.showSlideNumber) parts.push(String(idx + 1) + ' / ' + String(slides.length));
            el.text = parts.join('   •   ');
          } else {
            el.color = theme.textColor;
            el.fontFamily = dk.master.fontBody || theme.bodyFont;
          }
        } else if (el.type === 'shape' && el.role === 'r1_master_bar') {
          el.fill = theme.accent;
        }
      });

      // Sync master accent bar
      let bar = sl.elements.find((e) => e.role === 'r1_master_bar');
      if (dk.master.accentBar) {
        if (!bar) {
          bar = {
            id: 'r1Slide_bar_' + (sl.id || idx),
            type: 'shape',
            role: 'r1_master_bar', locked: true,
            shapeKind: 'rect',
            x: 0, y: 0, w: STAGE_W, h: 8,
            rot: 0, text: '', fontFamily: theme.bodyFont, fontSize: 12,
            bold: false, italic: false, underline: false, align: 'left',
            lineHeight: 1.2, color: theme.titleColor, fill: theme.accent,
            stroke: 'transparent', strokeWidth: 0, opacity: 1,
          };
          sl.elements.push(bar);
        } else {
          bar.fill = theme.accent;
        }
      } else if (bar) {
        sl.elements = sl.elements.filter((e) => e.role !== 'r1_master_bar');
      }

      // Sync master footer & slide number
      const needFooter = Boolean(dk.master.showSlideNumber || dk.master.footerText);
      let footer = sl.elements.find((e) => e.role === 'r1_master_footer');
      if (needFooter) {
        const parts = [];
        if (dk.master.footerText) parts.push(dk.master.footerText);
        if (dk.master.showSlideNumber) parts.push(String(idx + 1) + ' / ' + String(slides.length));
        const footerText = parts.join('   •   ');
        if (!footer) {
          footer = {
            id: 'r1Slide_ftr_' + (sl.id || idx),
            type: 'text',
            role: 'r1_master_footer', locked: true,
            x: 48, y: STAGE_H - 36, w: STAGE_W - 96, h: 26,
            rot: 0, text: footerText, fontFamily: dk.master.fontBody || theme.bodyFont,
            fontSize: 13, bold: false, italic: false, underline: false,
            align: 'right', lineHeight: 1.2, color: theme.mutedColor,
            fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 0.9,
          };
          sl.elements.push(footer);
        } else {
          footer.text = footerText;
          footer.color = theme.mutedColor;
          footer.fontFamily = dk.master.fontBody || theme.bodyFont;
        }
      } else if (footer) {
        sl.elements = sl.elements.filter((e) => e.role !== 'r1_master_footer');
      }
    });

    commitChange('theme');
    notify('Applied "' + theme.name + '" to ' + slides.length + ' slide(s).');
    return true;
  }

  function openThemeMasterModal() {
    ensureSlidesMode().then(() => {
      const dk = getDeck();
      const activeKey = (dk && dk.themeKey && THEMES[dk.themeKey]) ? dk.themeKey : 'executive_navy';
      const master = (dk && dk.master) || { accentBar: true, showSlideNumber: true, footerText: '' };

      const cards = Object.keys(THEMES).map((k) => {
        const t = THEMES[k];
        const sw = t.swatches.map((c) => '<span class="r1Slide_swatch" style="background:' + c + '"></span>').join('');
        return (
          '<button type="button" class="r1Slide_themeCard' + (k === activeKey ? ' is-active' : '') + '" ' +
          'data-r1-theme="' + k + '" style="background:' + t.bg + ';color:' + t.titleColor + ';">' +
          '  <span style="font-weight:700;font-size:13px;font-family:' + escapeHtml(t.titleFont) + '">' + escapeHtml(t.name) + '</span>' +
          '  <span class="r1Slide_swatches">' + sw + '</span>' +
          '</button>'
        );
      }).join('');

      const body =
        '<p class="r1Slide_sectionTitle">8 Built-in Design Themes</p>' +
        '<div class="r1Slide_grid" id="r1Slide_themeGrid">' + cards + '</div>' +
        '<p class="r1Slide_sectionTitle">Slide Master Settings</p>' +
        '<div class="r1Slide_row">' +
        '  <label class="r1Slide_btn" style="cursor:pointer;">' +
        '    <input type="checkbox" id="r1Slide_masterBar"' + (master.accentBar !== false ? ' checked' : '') + '> Top Accent Bar' +
        '  </label>' +
        '  <label class="r1Slide_btn" style="cursor:pointer;">' +
        '    <input type="checkbox" id="r1Slide_masterNum"' + (master.showSlideNumber !== false ? ' checked' : '') + '> Slide Numbers' +
        '  </label>' +
        '</div>' +
        '<label class="r1Slide_label">Master Footer Text' +
        '  <input type="text" class="r1Slide_input" id="r1Slide_masterFooter" placeholder="e.g. Confidential • Q4 Review" value="' + escapeHtml(master.footerText || '') + '">' +
        '</label>';

      const foot =
        '<button type="button" class="r1Slide_btn r1Slide_btnPrimary" id="r1Slide_applyThemeAll">Apply Theme &amp; Master to All Slides</button>';

      openModal('r1Slide_themeModal', 'Slide Master & Design Themes', body, foot);
      let chosenKey = activeKey;

      const grid = document.getElementById('r1Slide_themeGrid');
      if (grid) {
        grid.querySelectorAll('[data-r1-theme]').forEach((btn) => {
          btn.addEventListener('click', () => {
            chosenKey = btn.getAttribute('data-r1-theme');
            grid.querySelectorAll('.r1Slide_themeCard').forEach((c) => c.classList.remove('is-active'));
            btn.classList.add('is-active');
            applyThemeToDeck(chosenKey, {
              accentBar: Boolean(document.getElementById('r1Slide_masterBar')?.checked),
              showSlideNumber: Boolean(document.getElementById('r1Slide_masterNum')?.checked),
              footerText: String(document.getElementById('r1Slide_masterFooter')?.value || '').trim(),
            });
          });
        });
      }

      const applyBtn = document.getElementById('r1Slide_applyThemeAll');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => {
          applyThemeToDeck(chosenKey, {
            accentBar: Boolean(document.getElementById('r1Slide_masterBar')?.checked),
            showSlideNumber: Boolean(document.getElementById('r1Slide_masterNum')?.checked),
            footerText: String(document.getElementById('r1Slide_masterFooter')?.value || '').trim(),
          });
          closeActiveModal();
        });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Smart Alignment, Distribute & Snap-to-Grid
  // ---------------------------------------------------------------------------
  function getSelectedElements() {
    const S = getState();
    const sl = getSlide();
    if (!S || !sl || !Array.isArray(sl.elements)) return [];
    const ids = (Array.isArray(S.selectedElIds) && S.selectedElIds.length)
      ? S.selectedElIds
      : (S.selectedElId ? [S.selectedElId] : []);
    return sl.elements.filter((el) => ids.indexOf(el.id) !== -1 && el.role !== 'r1_master_bar' && el.role !== 'r1_master_footer');
  }

  function alignSelected(mode) {
    const els = getSelectedElements();
    if (!els.length) {
      notify('Select one or more slide elements first.', true);
      return 0;
    }
    pushUndo();
    const margin = 48;
    const isMulti = els.length > 1;
    const minX = isMulti ? Math.min.apply(null, els.map((e) => e.x)) : margin;
    const maxX = isMulti ? Math.max.apply(null, els.map((e) => e.x + e.w)) : (STAGE_W - margin);
    const minY = isMulti ? Math.min.apply(null, els.map((e) => e.y)) : margin;
    const maxY = isMulti ? Math.max.apply(null, els.map((e) => e.y + e.h)) : (STAGE_H - margin);
    const midX = isMulti ? (minX + maxX) / 2 : STAGE_W / 2;
    const midY = isMulti ? (minY + maxY) / 2 : STAGE_H / 2;

    els.forEach((e) => {
      if (mode === 'left') e.x = Math.round(minX);
      else if (mode === 'center') e.x = Math.round(midX - e.w / 2);
      else if (mode === 'right') e.x = Math.round(maxX - e.w);
      else if (mode === 'top') e.y = Math.round(minY);
      else if (mode === 'middle') e.y = Math.round(midY - e.h / 2);
      else if (mode === 'bottom') e.y = Math.round(maxY - e.h);
    });
    commitChange('align:' + mode);
    notify('Aligned ' + els.length + ' element(s): ' + mode + '.');
    return els.length;
  }

  function distributeSelected(axis) {
    const els = getSelectedElements();
    if (els.length < 3) {
      notify('Select at least 3 elements to distribute ' + (axis === 'h' ? 'horizontally' : 'vertically') + '.', true);
      return 0;
    }
    pushUndo();
    if (axis === 'h') {
      els.sort((a, b) => a.x - b.x);
      const start = els[0].x;
      const end = els[els.length - 1].x + els[els.length - 1].w;
      const totalW = els.reduce((sum, e) => sum + e.w, 0);
      const gap = (end - start - totalW) / (els.length - 1);
      let cursor = start;
      els.forEach((e) => {
        e.x = Math.round(cursor);
        cursor += e.w + gap;
      });
    } else {
      els.sort((a, b) => a.y - b.y);
      const start = els[0].y;
      const end = els[els.length - 1].y + els[els.length - 1].h;
      const totalH = els.reduce((sum, e) => sum + e.h, 0);
      const gap = (end - start - totalH) / (els.length - 1);
      let cursor = start;
      els.forEach((e) => {
        e.y = Math.round(cursor);
        cursor += e.h + gap;
      });
    }
    commitChange('distribute:' + axis);
    notify('Distributed ' + els.length + ' elements ' + (axis === 'h' ? 'horizontally' : 'vertically') + '.');
    return els.length;
  }

  function snapAllToGrid() {
    const sl = getSlide();
    if (!sl || !Array.isArray(sl.elements)) return 0;
    const step = runtime.gridStep || GRID_STEP;
    pushUndo();
    let count = 0;
    sl.elements.forEach((e) => {
      if (e.role === 'r1_master_bar' || e.role === 'r1_master_footer') return;
      e.x = Math.round(e.x / step) * step;
      e.y = Math.round(e.y / step) * step;
      count++;
    });
    commitChange('snap-grid');
    notify('Snapped ' + count + ' element(s) to ' + step + 'px grid.');
    return count;
  }

  function syncGridOverlay() {
    const stage = document.getElementById('s7Stage');
    if (!stage) return;
    let overlay = document.getElementById('r1Slide_gridOverlay');
    if (runtime.snapGrid) {
      injectStyles();
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'r1Slide_gridOverlay';
        overlay.className = 'r1Slide_gridOverlay';
        stage.appendChild(overlay);
      }
      overlay.style.backgroundSize = runtime.gridStep + 'px ' + runtime.gridStep + 'px';
    } else if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  function toggleSnapGrid(forceVal) {
    runtime.snapGrid = typeof forceVal === 'boolean' ? forceVal : !runtime.snapGrid;
    const S = getState();
    if (S) S.snapEnabled = runtime.snapGrid;
    syncGridOverlay();
    notify('Snap-to-Grid ' + (runtime.snapGrid ? 'ON (' + runtime.gridStep + 'px)' : 'OFF') + '.');
    return runtime.snapGrid;
  }

  function openAlignModal() {
    ensureSlidesMode().then(() => {
      const els = getSelectedElements();
      const body =
        '<p class="r1Slide_sectionTitle">Selected elements: ' + els.length + '</p>' +
        '<p class="r1Slide_sectionTitle">Align</p>' +
        '<div class="r1Slide_row">' +
        '  <button type="button" class="r1Slide_btn" data-r1-align="left">Align Left</button>' +
        '  <button type="button" class="r1Slide_btn" data-r1-align="center">Align Center</button>' +
        '  <button type="button" class="r1Slide_btn" data-r1-align="right">Align Right</button>' +
        '  <button type="button" class="r1Slide_btn" data-r1-align="top">Align Top</button>' +
        '  <button type="button" class="r1Slide_btn" data-r1-align="middle">Align Middle</button>' +
        '  <button type="button" class="r1Slide_btn" data-r1-align="bottom">Align Bottom</button>' +
        '</div>' +
        '<p class="r1Slide_sectionTitle">Distribute (3+ elements)</p>' +
        '<div class="r1Slide_row">' +
        '  <button type="button" class="r1Slide_btn" data-r1-dist="h">Distribute Horizontal</button>' +
        '  <button type="button" class="r1Slide_btn" data-r1-dist="v">Distribute Vertical</button>' +
        '</div>' +
        '<p class="r1Slide_sectionTitle">Grid</p>' +
        '<div class="r1Slide_row">' +
        '  <button type="button" class="r1Slide_btn' + (runtime.snapGrid ? ' r1Slide_btnActive' : '') + '" id="r1Slide_gridToggleBtn">' +
        '    Snap-to-Grid: ' + (runtime.snapGrid ? 'ON' : 'OFF') +
        '  </button>' +
        '  <button type="button" class="r1Slide_btn" id="r1Slide_snapNowBtn">Snap Slide Elements Now</button>' +
        '</div>';

      openModal('r1Slide_alignModal', 'Smart Alignment & Distribute', body);
      document.querySelectorAll('#r1Slide_alignModal [data-r1-align]').forEach((btn) => {
        btn.addEventListener('click', () => alignSelected(btn.getAttribute('data-r1-align')));
      });
      document.querySelectorAll('#r1Slide_alignModal [data-r1-dist]').forEach((btn) => {
        btn.addEventListener('click', () => distributeSelected(btn.getAttribute('data-r1-dist')));
      });
      const gridBtn = document.getElementById('r1Slide_gridToggleBtn');
      if (gridBtn) {
        gridBtn.addEventListener('click', () => {
          const on = toggleSnapGrid();
          gridBtn.textContent = 'Snap-to-Grid: ' + (on ? 'ON' : 'OFF');
          gridBtn.classList.toggle('r1Slide_btnActive', on);
        });
      }
      const snapNow = document.getElementById('r1Slide_snapNowBtn');
      if (snapNow) snapNow.addEventListener('click', snapAllToGrid);
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Slide Transitions & Element Entrance Animations
  // ---------------------------------------------------------------------------
  function setSlideTransition(type, durationMs, applyAll) {
    const dk = getDeck();
    const sl = getSlide();
    if (!dk || !sl) return false;
    const normType = TRANSITION_TYPES.indexOf(type) !== -1 ? type : 'none';
    const dur = Math.max(100, Math.min(3000, Math.round(Number(durationMs) || 450)));
    pushUndo();
    const targets = applyAll ? (dk.slides || []) : [sl];
    targets.forEach((s) => {
      s.transition = { type: normType, duration: dur };
    });
    commitChange('transition');
    notify('Transition "' + normType + '" (' + dur + 'ms) applied to ' + targets.length + ' slide(s).');
    return true;
  }

  function setElementAnimation(type, durationMs, delayMs) {
    const els = getSelectedElements();
    if (!els.length) {
      notify('Select a slide element to animate.', true);
      return false;
    }
    const normType = ANIM_TYPES.indexOf(type) !== -1 ? type : 'none';
    const dur = Math.max(100, Math.min(3000, Math.round(Number(durationMs) || 450)));
    const delay = Math.max(0, Math.min(5000, Math.round(Number(delayMs) || 0)));
    pushUndo();
    els.forEach((el) => {
      el.animation = { type: normType, duration: dur, delay: delay };
    });
    commitChange('animation');
    notify('Entrance animation "' + normType + '" applied to ' + els.length + ' element(s).');
    return true;
  }

  function playAnimationOnEl(domEl, spec) {
    if (!domEl || !spec || !spec.type || spec.type === 'none') return;
    if (ANIM_TYPES.indexOf(spec.type) === -1) return;
    domEl.classList.remove('r1Slide_anim_fade', 'r1Slide_anim_push', 'r1Slide_anim_zoom', 'r1Slide_anim_wipe', 'r1Slide_anim_appear');
    void domEl.offsetWidth;
    domEl.style.animationDuration = (Number(spec.duration) || 450) + 'ms';
    domEl.style.animationDelay = (Number(spec.delay) || 0) + 'ms';
    domEl.classList.add('r1Slide_anim_' + spec.type);
  }

  function openMotionModal() {
    ensureSlidesMode().then(() => {
      const sl = getSlide();
      const els = getSelectedElements();
      const tr = (sl && sl.transition) || { type: 'fade', duration: 450 };
      const an = (els[0] && els[0].animation) || { type: 'none', duration: 450, delay: 0 };

      const optHtml = (list, active) => list.map((t) =>
        '<option value="' + t + '"' + (t === active ? ' selected' : '') + '>' + t.charAt(0).toUpperCase() + t.slice(1) + '</option>'
      ).join('');

      const body =
        '<p class="r1Slide_sectionTitle">Slide Transition</p>' +
        '<div class="r1Slide_row">' +
        '  <label class="r1Slide_label" style="flex:1;min-width:140px;">Effect' +
        '    <select id="r1Slide_trType" class="r1Slide_select">' + optHtml(TRANSITION_TYPES, tr.type) + '</select>' +
        '  </label>' +
        '  <label class="r1Slide_label" style="width:140px;">Duration (ms)' +
        '    <input id="r1Slide_trDur" type="number" min="100" max="3000" step="50" class="r1Slide_input" value="' + (Number(tr.duration) || 450) + '">' +
        '  </label>' +
        '</div>' +
        '<div class="r1Slide_row">' +
        '  <button type="button" class="r1Slide_btn r1Slide_btnPrimary" id="r1Slide_trApplyOne">Apply to This Slide</button>' +
        '  <button type="button" class="r1Slide_btn" id="r1Slide_trApplyAll">Apply to All Slides</button>' +
        '  <button type="button" class="r1Slide_btn" id="r1Slide_trPreview">Preview</button>' +
        '</div>' +
        '<div id="r1Slide_motionPreview" style="height:64px;border-radius:8px;border:1px solid #334155;background:#1e293b;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#38bdf8;">Live Motion Preview</div>' +
        '<p class="r1Slide_sectionTitle">Selected Element Entrance Animation (' + els.length + ' selected)</p>' +
        '<div class="r1Slide_row">' +
        '  <label class="r1Slide_label" style="flex:1;min-width:140px;">Entrance' +
        '    <select id="r1Slide_anType" class="r1Slide_select">' + optHtml(ANIM_TYPES, an.type) + '</select>' +
        '  </label>' +
        '  <label class="r1Slide_label" style="width:120px;">Duration (ms)' +
        '    <input id="r1Slide_anDur" type="number" min="100" max="3000" step="50" class="r1Slide_input" value="' + (Number(an.duration) || 450) + '">' +
        '  </label>' +
        '  <label class="r1Slide_label" style="width:120px;">Delay (ms)' +
        '    <input id="r1Slide_anDelay" type="number" min="0" max="5000" step="50" class="r1Slide_input" value="' + (Number(an.delay) || 0) + '">' +
        '  </label>' +
        '</div>' +
        '<div class="r1Slide_row">' +
        '  <button type="button" class="r1Slide_btn r1Slide_btnPrimary" id="r1Slide_anApply">Apply to Selected Element</button>' +
        '  <button type="button" class="r1Slide_btn" id="r1Slide_anPreview">Preview Entrance</button>' +
        '</div>';

      openModal('r1Slide_motionModal', 'Transitions & Entrance Animations', body);
      const pv = document.getElementById('r1Slide_motionPreview');

      document.getElementById('r1Slide_trApplyOne')?.addEventListener('click', () => {
        setSlideTransition(
          document.getElementById('r1Slide_trType')?.value,
          document.getElementById('r1Slide_trDur')?.value,
          false
        );
      });
      document.getElementById('r1Slide_trApplyAll')?.addEventListener('click', () => {
        setSlideTransition(
          document.getElementById('r1Slide_trType')?.value,
          document.getElementById('r1Slide_trDur')?.value,
          true
        );
      });
      document.getElementById('r1Slide_trPreview')?.addEventListener('click', () => {
        playAnimationOnEl(pv, {
          type: document.getElementById('r1Slide_trType')?.value,
          duration: document.getElementById('r1Slide_trDur')?.value,
          delay: 0,
        });
      });
      document.getElementById('r1Slide_anApply')?.addEventListener('click', () => {
        setElementAnimation(
          document.getElementById('r1Slide_anType')?.value,
          document.getElementById('r1Slide_anDur')?.value,
          document.getElementById('r1Slide_anDelay')?.value
        );
      });
      document.getElementById('r1Slide_anPreview')?.addEventListener('click', () => {
        playAnimationOnEl(pv, {
          type: document.getElementById('r1Slide_anType')?.value,
          duration: document.getElementById('r1Slide_anDur')?.value,
          delay: document.getElementById('r1Slide_anDelay')?.value,
        });
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 7. Presenter View Overlay (Current, Next, Notes, Timer, Laser Pointer)
  // ---------------------------------------------------------------------------
  function buildSlideSnapshotNode(slide, widthPx) {
    const scale = widthPx / STAGE_W;
    const heightPx = Math.round(STAGE_H * scale);
    const wrap = document.createElement('div');
    wrap.style.cssText =
      'position:relative;overflow:hidden;border-radius:8px;flex-shrink:0;' +
      'width:' + Math.round(widthPx) + 'px;height:' + heightPx + 'px;' +
      'background:' + ((slide && slide.bg) || '#ffffff') + ';box-shadow:0 12px 32px rgba(0,0,0,0.45);';

    const stage = document.createElement('div');
    stage.style.cssText =
      'position:absolute;left:0;top:0;width:' + STAGE_W + 'px;height:' + STAGE_H + 'px;' +
      'transform-origin:top left;transform:scale(' + scale + ');pointer-events:none;';

    const els = (slide && Array.isArray(slide.elements)) ? slide.elements : [];
    els.forEach((el) => {
      const node = document.createElement('div');
      node.style.cssText =
        'position:absolute;left:' + (Number(el.x) || 0) + 'px;top:' + (Number(el.y) || 0) + 'px;' +
        'width:' + (Number(el.w) || 100) + 'px;height:' + (Number(el.h) || 60) + 'px;' +
        'opacity:' + (el.opacity == null ? 1 : el.opacity) + ';' +
        'transform:rotate(' + (Number(el.rot) || 0) + 'deg);box-sizing:border-box;' +
        'overflow:hidden;';

      if (el.type === 'shape') {
        node.style.background = el.fill || 'transparent';
        if (el.stroke && el.stroke !== 'transparent') {
          node.style.border = (Number(el.strokeWidth) || 2) + 'px solid ' + el.stroke;
        }
        if (el.shapeKind === 'ellipse') node.style.borderRadius = '50%';
        else if (el.shapeKind === 'roundRect') node.style.borderRadius = '16px';
      } else if (el.type === 'image' && el.src) {
        const img = document.createElement('img');
        img.src = el.src;
        img.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;';
        node.appendChild(img);
      } else if (el.type === 'table' && Array.isArray(el.rows)) {
        const tbl = document.createElement('table');
        tbl.style.cssText = 'width:100%;height:100%;border-collapse:collapse;font-family:Inter,sans-serif;font-size:18px;background:#ffffff;color:#0f172a;';
        el.rows.forEach((row, rIdx) => {
          const tr = document.createElement('tr');
          (row || []).forEach((cell) => {
            const td = document.createElement(rIdx === 0 ? 'th' : 'td');
            td.textContent = String(cell == null ? '' : cell);
            td.style.cssText = 'border:1px solid #cbd5e1;padding:6px 8px;text-align:left;' + (rIdx === 0 ? 'background:#e2e8f0;font-weight:700;' : '');
            tr.appendChild(td);
          });
          tbl.appendChild(tr);
        });
        node.appendChild(tbl);
      } else {
        node.style.fontFamily = el.fontFamily || 'Inter, system-ui, sans-serif';
        node.style.fontSize = (Number(el.fontSize) || 24) + 'px';
        node.style.fontWeight = el.bold ? '700' : '400';
        node.style.fontStyle = el.italic ? 'italic' : 'normal';
        node.style.textDecoration = el.underline ? 'underline' : 'none';
        node.style.textAlign = el.align || 'left';
        node.style.lineHeight = String(el.lineHeight || 1.35);
        node.style.color = el.color || '#0f172a';
        node.style.whiteSpace = 'pre-wrap';
        node.style.wordBreak = 'break-word';
        node.textContent = String(el.text || '');
      }

      if (el.animation && el.animation.type && el.animation.type !== 'none') {
        playAnimationOnEl(node, el.animation);
      }
      stage.appendChild(node);
    });

    wrap.appendChild(stage);
    return wrap;
  }

  function formatElapsed(sec) {
    const s = Math.max(0, Math.floor(sec));
    const hh = String(Math.floor(s / 3600)).padStart(2, '0');
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return hh + ':' + mm + ':' + ss;
  }

  function stopPresenterTimer() {
    runtime.presenter.timerRunning = false;
    if (runtime.presenter.timerId) {
      clearInterval(runtime.presenter.timerId);
      runtime.presenter.timerId = null;
    }
  }

  function startPresenterTimer() {
    stopPresenterTimer();
    runtime.presenter.timerRunning = true;
    runtime.presenter.timerId = setInterval(() => {
      runtime.presenter.elapsedSec += 1;
      const el = document.getElementById('r1Slide_presTimer');
      if (el) el.textContent = formatElapsed(runtime.presenter.elapsedSec);
    }, 1000);
  }

  function renderPresenterContent() {
    const dk = getDeck();
    if (!dk || !Array.isArray(dk.slides) || !dk.slides.length) return;
    const total = dk.slides.length;
    runtime.presenter.slideIdx = Math.max(0, Math.min(runtime.presenter.slideIdx, total - 1));
    const cur = dk.slides[runtime.presenter.slideIdx];
    const next = dk.slides[runtime.presenter.slideIdx + 1] || null;

    const ctr = document.getElementById('r1Slide_presCounter');
    if (ctr) ctr.textContent = 'Slide ' + (runtime.presenter.slideIdx + 1) + ' / ' + total;

    const stageBox = document.getElementById('r1Slide_presStageBox');
    if (stageBox) {
      const rect = stageBox.getBoundingClientRect();
      const availW = Math.max(240, (rect.width || 640) - 24);
      const availH = Math.max(160, (rect.height || 360) - 24);
      const fitW = Math.min(availW, availH * (STAGE_W / STAGE_H));
      const oldSlide = stageBox.querySelector('.r1Slide_presCurSlide');
      if (oldSlide) oldSlide.remove();
      const snap = buildSlideSnapshotNode(cur, fitW);
      snap.className = 'r1Slide_presCurSlide';
      if (cur && cur.transition && cur.transition.type && cur.transition.type !== 'none') {
        playAnimationOnEl(snap, cur.transition);
      }
      stageBox.insertBefore(snap, document.getElementById('r1Slide_laserDot'));
    }

    const nextHost = document.getElementById('r1Slide_presNextHost');
    if (nextHost) {
      nextHost.innerHTML = '';
      if (next) {
        const w = Math.max(180, (nextHost.clientWidth || 260));
        nextHost.appendChild(buildSlideSnapshotNode(next, w));
      } else {
        const end = document.createElement('div');
        end.style.cssText = 'padding:28px 12px;text-align:center;color:#94a3b8;font-size:13px;font-weight:600;border:1px dashed #334155;border-radius:8px;';
        end.textContent = 'End of Presentation';
        nextHost.appendChild(end);
      }
    }

    const notes = document.getElementById('r1Slide_presNotes');
    if (notes) notes.value = String((cur && cur.notes) || '');
  }

  function closePresenterView() {
    stopPresenterTimer();
    runtime.presenter.open = false;
    const el = document.getElementById('r1Slide_presenterOverlay');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.removeEventListener('keydown', onPresenterKeydown);
  }

  function onPresenterKeydown(e) {
    if (!runtime.presenter.open) return;
    if (e.target && e.target.id === 'r1Slide_presNotes') {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (e.key === 'Escape') {
      closePresenterView();
    } else if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      runtime.presenter.slideIdx += 1;
      renderPresenterContent();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      runtime.presenter.slideIdx -= 1;
      renderPresenterContent();
    } else if (e.key === 'l' || e.key === 'L') {
      runtime.presenter.laserOn = !runtime.presenter.laserOn;
      const btn = document.getElementById('r1Slide_laserBtn');
      const dot = document.getElementById('r1Slide_laserDot');
      if (btn) btn.classList.toggle('r1Slide_btnActive', runtime.presenter.laserOn);
      if (dot && !runtime.presenter.laserOn) dot.style.display = 'none';
    }
  }

  function openPresenterView() {
    ensureSlidesMode().then(() => {
      const dk = getDeck();
      const S = getState();
      if (!dk || !dk.slides || !dk.slides.length) {
        notify('Create or open a slide deck first.', true);
        return;
      }
      injectStyles();
      closeActiveModal();
      closePresenterView();
      runtime.presenter.open = true;
      runtime.presenter.slideIdx = S ? (S.activeSlideIdx || 0) : 0;
      runtime.presenter.elapsedSec = 0;
      runtime.presenter.laserOn = false;

      const overlay = document.createElement('div');
      overlay.id = 'r1Slide_presenterOverlay';
      overlay.className = 'r1Slide_presenter';
      overlay.innerHTML =
        '<div class="r1Slide_presBar">' +
        '  <div class="r1Slide_row">' +
        '    <button type="button" class="r1Slide_btn" id="r1Slide_presPrev">Prev</button>' +
        '    <span id="r1Slide_presCounter" style="font-size:13px;font-weight:700;padding:0 6px;">Slide 1 / 1</span>' +
        '    <button type="button" class="r1Slide_btn" id="r1Slide_presNext">Next</button>' +
        '  </div>' +
        '  <div class="r1Slide_row">' +
        '    <span class="r1Slide_timer" id="r1Slide_presTimer">00:00:00</span>' +
        '    <button type="button" class="r1Slide_btn" id="r1Slide_timerToggleBtn">Pause</button>' +
        '    <button type="button" class="r1Slide_btn" id="r1Slide_timerResetBtn">Reset</button>' +
        '    <button type="button" class="r1Slide_btn" id="r1Slide_laserBtn">Laser (L)</button>' +
        '    <button type="button" class="r1Slide_btn r1Slide_btnPrimary" id="r1Slide_presClose">Exit Presenter</button>' +
        '  </div>' +
        '</div>' +
        '<div class="r1Slide_presMain">' +
        '  <div class="r1Slide_presStageBox" id="r1Slide_presStageBox">' +
        '    <div class="r1Slide_laserDot" id="r1Slide_laserDot"></div>' +
        '  </div>' +
        '  <div class="r1Slide_presSide">' +
        '    <div class="r1Slide_presNextBox">' +
        '      <p class="r1Slide_sectionTitle">Next Slide</p>' +
        '      <div id="r1Slide_presNextHost"></div>' +
        '    </div>' +
        '    <div class="r1Slide_presNotesWrap">' +
        '      <p class="r1Slide_sectionTitle">Speaker Notes</p>' +
        '      <textarea id="r1Slide_presNotes" class="r1Slide_presNotes" placeholder="Type speaker notes for this slide..."></textarea>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      document.body.appendChild(overlay);
      startPresenterTimer();
      renderPresenterContent();
      document.addEventListener('keydown', onPresenterKeydown);

      document.getElementById('r1Slide_presPrev')?.addEventListener('click', () => {
        runtime.presenter.slideIdx -= 1;
        renderPresenterContent();
      });
      document.getElementById('r1Slide_presNext')?.addEventListener('click', () => {
        runtime.presenter.slideIdx += 1;
        renderPresenterContent();
      });
      document.getElementById('r1Slide_presClose')?.addEventListener('click', closePresenterView);

      const timerToggle = document.getElementById('r1Slide_timerToggleBtn');
      timerToggle?.addEventListener('click', () => {
        if (runtime.presenter.timerRunning) {
          stopPresenterTimer();
          timerToggle.textContent = 'Resume';
        } else {
          startPresenterTimer();
          timerToggle.textContent = 'Pause';
        }
      });
      document.getElementById('r1Slide_timerResetBtn')?.addEventListener('click', () => {
        runtime.presenter.elapsedSec = 0;
        const el = document.getElementById('r1Slide_presTimer');
        if (el) el.textContent = '00:00:00';
      });

      const laserBtn = document.getElementById('r1Slide_laserBtn');
      const dot = document.getElementById('r1Slide_laserDot');
      const stageBox = document.getElementById('r1Slide_presStageBox');
      laserBtn?.addEventListener('click', () => {
        runtime.presenter.laserOn = !runtime.presenter.laserOn;
        laserBtn.classList.toggle('r1Slide_btnActive', runtime.presenter.laserOn);
        if (dot && !runtime.presenter.laserOn) dot.style.display = 'none';
      });
      stageBox?.addEventListener('pointermove', (e) => {
        if (!runtime.presenter.laserOn || !dot) return;
        const rect = stageBox.getBoundingClientRect();
        dot.style.left = (e.clientX - rect.left) + 'px';
        dot.style.top = (e.clientY - rect.top) + 'px';
        dot.style.display = 'block';
      });
      stageBox?.addEventListener('pointerleave', () => {
        if (dot) dot.style.display = 'none';
      });

      const notes = document.getElementById('r1Slide_presNotes');
      notes?.addEventListener('input', () => {
        const curDk = getDeck();
        const curSl = curDk && curDk.slides && curDk.slides[runtime.presenter.slideIdx];
        if (!curSl) return;
        curSl.notes = notes.value;
        const s7 = getS7();
        if (s7 && typeof s7.scheduleSave === 'function') s7.scheduleSave();
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 8. Native .pptx Export via SDSCdn.load('pptxgenjs') + SDSExport.download()
  // ---------------------------------------------------------------------------
  async function exportNativePptx() {
    await ensureSlidesMode();
    const dk = getDeck();
    if (!dk || !Array.isArray(dk.slides) || !dk.slides.length) {
      notify('No slides available to export.', true);
      return false;
    }
    if (!window.SDSCdn || typeof window.SDSCdn.load !== 'function') {
      notify('CDN loader unavailable for PptxGenJS export.', true);
      return false;
    }
    if (!window.SDSExport || typeof window.SDSExport.download !== 'function') {
      notify('Export pipeline unavailable.', true);
      return false;
    }

    notify('Loading PptxGenJS and building native .pptx...');
    try {
      const PptxGenJS = await window.SDSCdn.load('pptxgenjs');
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in (exact 16:9 matching 1280x720 @ 96dpi)
      pptx.title = dk.title || 'SDS Presentation';
      pptx.author = 'SDS PDF Studio';

      const pxToIn = (px) => Number(((Number(px) || 0) / 96).toFixed(4));

      dk.slides.forEach((sl) => {
        const slide = pptx.addSlide();
        if (sl.bg) slide.background = { color: stripHash(sl.bg) };
        if (sl.notes) slide.addNotes(String(sl.notes));

        const els = Array.isArray(sl.elements) ? sl.elements : [];
        els.forEach((el) => {
          const x = pxToIn(el.x);
          const y = pxToIn(el.y);
          const w = Math.max(0.05, pxToIn(el.w));
          const h = Math.max(0.05, pxToIn(el.h));
          const rotate = Number(el.rot) || 0;

          if (el.type === 'shape') {
            const shapeType = el.shapeKind === 'ellipse'
              ? 'ellipse'
              : (el.shapeKind === 'roundRect' ? 'roundRect' : (el.shapeKind === 'line' ? 'line' : 'rect'));
            const opts = { x, y, w, h, rotate };
            if (el.fill && el.fill !== 'transparent') opts.fill = { color: stripHash(el.fill) };
            if (el.stroke && el.stroke !== 'transparent') {
              opts.line = { color: stripHash(el.stroke), pt: Math.max(0.5, Number(el.strokeWidth) || 1) };
            }
            slide.addShape(shapeType, opts);
          } else if (el.type === 'image' && el.src) {
            if (/^data:image\//i.test(el.src)) {
              slide.addImage({ data: el.src, x, y, w, h, rotate });
            } else {
              slide.addImage({ path: el.src, x, y, w, h, rotate });
            }
          } else if (el.type === 'table' && Array.isArray(el.rows) && el.rows.length) {
            const rows = el.rows.map((r, rIdx) => (r || []).map((cell) => ({
              text: String(cell == null ? '' : cell),
              options: rIdx === 0 ? { bold: true, color: '0F172A', fill: { color: 'E2E8F0' } } : { color: '0F172A', fill: { color: 'FFFFFF' } },
            })));
            slide.addTable(rows, { x, y, w, h, border: { pt: 1, color: 'CBD5E1' }, fontSize: 12 });
          } else if (el.type === 'text') {
            const fontFace = String(el.fontFamily || 'Calibri').split(',')[0].replace(/['"]/g, '').trim() || 'Calibri';
            const fontSizePt = Math.max(8, Math.round((Number(el.fontSize) || 24) * 0.75));
            slide.addText(String(el.text || ''), {
              x, y, w, h, rotate,
              fontFace,
              fontSize: fontSizePt,
              bold: Boolean(el.bold),
              italic: Boolean(el.italic),
              underline: Boolean(el.underline),
              align: el.align || 'left',
              color: stripHash(el.color || '#0f172a'),
              valign: 'top',
              wrap: true,
            });
          }
        });
      });

      const blob = await pptx.write({ outputType: 'blob' });
      const rawName = (dk.title || 'presentation').replace(/\.pptx$/i, '');
      const filename = rawName + '.pptx';
      window.SDSExport.download(blob, filename, PPTX_MIME);
      notify('Exported native ' + filename + '.');
      return true;
    } catch (err) {
      console.warn('[r1SlidePro] .pptx export failed:', err);
      notify('PPTX export failed: ' + (err && err.message ? err.message : 'Unknown error'), true);
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // 9. Register Commands via SDSCmd & Expose API
  // ---------------------------------------------------------------------------
  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return;
    window.SDSCmd.registerMany([
      {
        id: 'r1.slide.themes',
        module: 'slide',
        category: 'Slides Pro',
        label: 'Slides Pro: Slide Master & 8 Design Themes',
        keywords: 'theme master executive navy swiss minimal editorial warm dark slate academic serif emerald sunset monochrome',
        run: () => openThemeMasterModal(),
      },
      {
        id: 'r1.slide.align',
        module: 'slide',
        category: 'Slides Pro',
        label: 'Slides Pro: Smart Alignment & Distribute',
        keywords: 'align left center right top middle bottom distribute horizontal vertical grid snap',
        run: () => openAlignModal(),
      },
      {
        id: 'r1.slide.gridToggle',
        module: 'slide',
        category: 'Slides Pro',
        label: 'Slides Pro: Toggle Snap-to-Grid',
        keywords: 'snap grid alignment guide toggle',
        run: () => toggleSnapGrid(),
      },
      {
        id: 'r1.slide.motion',
        module: 'slide',
        category: 'Slides Pro',
        label: 'Slides Pro: Transitions & Entrance Animations',
        keywords: 'transition animation fade push zoom wipe appear duration entrance',
        run: () => openMotionModal(),
      },
      {
        id: 'r1.slide.presenter',
        module: 'slide',
        category: 'Slides Pro',
        label: 'Slides Pro: Presenter View (Notes, Timer, Laser)',
        keywords: 'presenter view speaker notes timer laser pointer next slide',
        run: () => openPresenterView(),
      },
      {
        id: 'r1.slide.exportPptx',
        module: 'slide',
        category: 'Slides Pro',
        label: 'Slides Pro: Export Native .pptx (PptxGenJS)',
        keywords: 'export pptx powerpoint pptxgenjs native download',
        run: () => exportNativePptx(),
      },
    ]);
  }

  function boot() {
    injectStyles();
    registerThemesInS7();
    registerCommands();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.__sdsR1SlidePro = {
    version: 'v9.0-r2',
    THEMES,
    TRANSITION_TYPES,
    ANIM_TYPES,
    getRuntime: () => runtime,
    openThemeMasterModal,
    applyThemeToDeck,
    openAlignModal,
    alignSelected,
    distributeSelected,
    toggleSnapGrid,
    snapAllToGrid,
    openMotionModal,
    setSlideTransition,
    setElementAnimation,
    openPresenterView,
    closePresenterView,
    exportNativePptx,
  };
})();
;

/* === Wave 2 Parity Upgrade (v9.0-r4): r2_03_slide_smartart_rehearse.js === */
;
/* === SDS PDF Studio v9.0-r4 — r2_03_slide_smartart_rehearse.js ===
 * Wave 2 Slide Pro Features:
 *   1. SmartArt & Flowchart SVG Generator (8 editable diagram types)
 *   2. Touch-Friendly Visual Slide Sorter (move, duplicate, hide/skip, sections)
 *   3. Rehearse Timings Coach (per-slide stopwatch, budget warnings, saved pacing)
 *   4. Multi-Slide Handout PDF Exporter (2, 3 with note lines, 4, or 6 slides/page)
 * Self-contained IIFE module integrating with window.__sdsV6S7, window.PDFLib,
 * window.SDSExport, and window.SDSCmd.
 */
(function () {
  'use strict';

  if (window.__sdsR2SlideSmartArt && window.__sdsR2SlideSmartArt.__loaded) return;

  const PREFIX = 'r2Slide_';
  const VERSION = 'v9.0-r4-wave2';
  const Z_INDEX = 98000;
  const TIMINGS_STORAGE_KEY = 'sds_r2_slide_timings_v1';

  const DIAGRAM_TYPES = [
    {
      id: 'process',
      label: 'Process Steps',
      defaultNodes: ['Discover', 'Design', 'Build', 'Launch'],
      hint: 'Sequential workflow steps left to right.'
    },
    {
      id: 'hierarchy',
      label: 'Hierarchy Org Chart',
      defaultNodes: ['Executive Lead', 'Product', 'Engineering', 'Operations'],
      hint: 'First node is root; remaining nodes are child branches.'
    },
    {
      id: 'cycle',
      label: 'Cycle Loop',
      defaultNodes: ['Plan', 'Execute', 'Measure', 'Improve'],
      hint: 'Continuous feedback or lifecycle loop.'
    },
    {
      id: 'pyramid',
      label: 'Pyramid',
      defaultNodes: ['Vision', 'Strategy', 'Tactics', 'Daily Execution'],
      hint: 'Top-to-bottom layered hierarchy.'
    },
    {
      id: 'venn',
      label: 'Venn Diagram',
      defaultNodes: ['Desirable', 'Feasible', 'Viable'],
      hint: 'Overlapping concepts (supports 2 to 4 circles).'
    },
    {
      id: 'matrix',
      label: '2x2 Matrix',
      defaultNodes: ['Quick Wins', 'Major Projects', 'Fill-Ins', 'Reconsider'],
      hint: 'Four quadrants ordered TL, TR, BL, BR.'
    },
    {
      id: 'timeline',
      label: 'Timeline',
      defaultNodes: ['Q1 Kickoff', 'Q2 Prototype', 'Q3 Beta', 'Q4 Release'],
      hint: 'Alternating milestone markers along a spine.'
    },
    {
      id: 'swot',
      label: 'SWOT Analysis',
      defaultNodes: [
        'Strong team & IP',
        'Limited reach',
        'Growing demand',
        'New entrants'
      ],
      hint: 'Strengths, Weaknesses, Opportunities, Threats.'
    }
  ];

  const THEMES = {
    cobalt: {
      name: 'Cobalt Pro',
      colors: ['#2563eb', '#0284c7', '#0ea5e9', '#38bdf8', '#1d4ed8', '#0369a1'],
      bg: '#f8fafc',
      ink: '#0f172a',
      muted: '#64748b',
      border: '#cbd5e1',
      onPrimary: '#ffffff'
    },
    emerald: {
      name: 'Emerald',
      colors: ['#059669', '#0d9488', '#10b981', '#14b8a6', '#047857', '#0f766e'],
      bg: '#f0fdf4',
      ink: '#064e3b',
      muted: '#475569',
      border: '#a7f3d0',
      onPrimary: '#ffffff'
    },
    amber: {
      name: 'Sunset Amber',
      colors: ['#d97706', '#ea580c', '#f59e0b', '#e11d48', '#b45309', '#c2410c'],
      bg: '#fffbeb',
      ink: '#451a03',
      muted: '#78716c',
      border: '#fde68a',
      onPrimary: '#ffffff'
    },
    slate: {
      name: 'Executive Slate',
      colors: ['#1e293b', '#334155', '#475569', '#64748b', '#0f172a', '#2563eb'],
      bg: '#f8fafc',
      ink: '#0f172a',
      muted: '#64748b',
      border: '#cbd5e1',
      onPrimary: '#ffffff'
    },
    violet: {
      name: 'Royal Violet',
      colors: ['#7c3aed', '#6d28d9', '#9333ea', '#4f46e5', '#a855f7', '#5b21b6'],
      bg: '#f5f3ff',
      ink: '#2e1065',
      muted: '#64748b',
      border: '#ddd6fe',
      onPrimary: '#ffffff'
    }
  };

  const state = {
    isOpen: false,
    activeTab: 'smartart',
    // SmartArt state
    diagramType: 'process',
    themeKey: 'cobalt',
    customPrimary: '#2563eb',
    useCustomPrimary: false,
    diagramTitle: '',
    nodes: ['Discover', 'Design', 'Build', 'Launch'],
    // Rehearse state
    rehearse: {
      running: false,
      slideIdx: 0,
      slideElapsedMs: 0,
      lastTickTs: 0,
      timerId: null,
      budgetPerSlideSec: 60,
      recordedMs: {}
    },
    // Handout state
    handout: {
      slidesPerPage: 3,
      orientation: 'portrait',
      skipHidden: true,
      includeSlideNumbers: true,
      includeHeaderFooter: true,
      includeNoteLines: true
    }
  };

  // ---------- Utility helpers ----------
  function escHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escXml(val) {
    return escHtml(val);
  }

  function byId(suffix) {
    return document.getElementById(PREFIX + suffix);
  }

  function getS7() {
    return window.__sdsV6S7 || null;
  }

  function getDeck() {
    const s7 = getS7();
    if (!s7 || typeof s7.activeDeck !== 'function') return null;
    try { return s7.activeDeck() || null; } catch (_) { return null; }
  }

  function getSlides() {
    const dk = getDeck();
    return dk && Array.isArray(dk.slides) ? dk.slides : [];
  }

  function getActiveSlide() {
    const s7 = getS7();
    if (!s7 || typeof s7.activeSlide !== 'function') return null;
    try { return s7.activeSlide() || null; } catch (_) { return null; }
  }

  function getS7State() {
    const s7 = getS7();
    if (!s7 || typeof s7.getState !== 'function') return null;
    try { return s7.getState() || null; } catch (_) { return null; }
  }

  function syncS7() {
    const s7 = getS7();
    if (!s7) return;
    if (typeof s7.renderAll === 'function') s7.renderAll();
    else if (typeof s7.renderStage === 'function') s7.renderStage();
    if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
  }

  function pushS7Undo() {
    const s7 = getS7();
    if (s7 && typeof s7.pushUndo === 'function') {
      try { s7.pushUndo(); } catch (_) {}
    }
  }

  function cloneObj(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (_) { return Object.assign({}, obj); }
  }

  function makeId(tag) {
    return 'r2_' + (tag || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function showToast(msg, kind) {
    const el = byId('toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.className = 'r2s-toast is-visible' + (kind === 'error' ? ' is-error' : kind === 'warn' ? ' is-warn' : ' is-ok');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      if (el) el.className = 'r2s-toast';
    }, 3200);
  }

  function wrapLines(text, maxChars, maxLines) {
    const raw = String(text || '').replace(/\s+/g, ' ').trim();
    if (!raw) return [''];
    const words = raw.split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!cur) {
        cur = w;
      } else if ((cur + ' ' + w).length <= maxChars) {
        cur += ' ' + w;
      } else {
        lines.push(cur);
        cur = w;
      }
      if (lines.length === maxLines) break;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length > 0 && lines.length === maxLines) {
      const last = lines[maxLines - 1];
      const cps = Array.from(last);
      if (cps.length > maxChars) lines[maxLines - 1] = cps.slice(0, Math.max(1, maxChars - 1)).join('') + '...';
    }
    return lines;
  }

  function svgMultiline(text, x, y, opts) {
    const o = opts || {};
    const size = o.size || 14;
    const lh = o.lineHeight || Math.round(size * 1.25);
    const fill = o.fill || '#ffffff';
    const weight = o.weight || '600';
    const anchor = o.anchor || 'middle';
    const maxChars = o.maxChars || 16;
    const maxLines = o.maxLines || 3;
    const lines = wrapLines(text, maxChars, maxLines);
    const startY = y - ((lines.length - 1) * lh) / 2;
    return lines.map((ln, idx) =>
      '<text x="' + x.toFixed(1) + '" y="' + (startY + idx * lh).toFixed(1) +
      '" text-anchor="' + anchor + '" dominant-baseline="central"' +
      ' font-family="system-ui,-apple-system,Segoe UI,Helvetica,Arial,sans-serif"' +
      ' font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '">' +
      escXml(ln) + '</text>'
    ).join('');
  }

  function shadeHex(hex, percent) {
    const clean = String(hex || '#2563eb').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#2563eb';
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + Math.round(255 * percent / 100)));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + Math.round(255 * percent / 100)));
    const b = Math.max(0, Math.min(255, (num & 255) + Math.round(255 * percent / 100)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function activePalette() {
    const base = THEMES[state.themeKey] || THEMES.cobalt;
    if (!state.useCustomPrimary || !/^#[0-9a-fA-F]{6}$/.test(state.customPrimary)) {
      return base;
    }
    const p = state.customPrimary;
    return {
      name: 'Custom',
      colors: [p, shadeHex(p, 12), shadeHex(p, -12), shadeHex(p, 22), shadeHex(p, -22), shadeHex(p, 8)],
      bg: '#f8fafc',
      ink: '#0f172a',
      muted: '#64748b',
      border: '#cbd5e1',
      onPrimary: '#ffffff'
    };
  }

  function slideTitleOf(sl, idx) {
    if (!sl) return 'Slide ' + (idx + 1);
    const els = Array.isArray(sl.elements) ? sl.elements : [];
    const txt = els.find((e) => e && e.type === 'text' && String(e.text || e.content || '').trim());
    if (txt) {
      const firstLine = String(txt.text || txt.content || '').trim().split(/\r?\n/)[0];
      if (firstLine) return firstLine.slice(0, 60);
    }
    return sl.title ? String(sl.title).slice(0, 60) : 'Slide ' + (idx + 1);
  }

  function slideTextSummary(sl) {
    if (!sl) return '';
    const els = Array.isArray(sl.elements) ? sl.elements : [];
    const parts = [];
    for (let i = 0; i < els.length; i++) {
      const e = els[i];
      if (e && e.type === 'text') {
        const t = String(e.text || e.content || '').replace(/\s+/g, ' ').trim();
        if (t) parts.push(t);
      }
      if (parts.length >= 4) break;
    }
    return parts.join(' • ').slice(0, 140);
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function toWinAnsiSafe(str) {
    return String(str == null ? '' : str)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2022/g, '*')
      .replace(/\u2026/g, '...')
      .replace(/\u20B9/g, 'Rs.')
      .replace(/\u2192/g, '->')
      .replace(/\u2190/g, '<-')
      .replace(/[^\n\r\x20-\x7E\xA0-\xFF]/g, ' ');
  }

  function hexToRgb01(hex, fallback) {
    const fb = fallback || [1, 1, 1];
    if (!hex || typeof hex !== 'string') return fb;
    let s = hex.trim();
    const gm = s.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
    if (gm) s = '#' + gm[1];
    if (!s.startsWith('#')) return fb;
    let clean = s.slice(1);
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fb;
    const n = parseInt(clean, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  // ---------- 1. SmartArt & Flowchart SVG Generator ----------
  function generateSmartArtSVG(type, rawNodes, options) {
    const opts = options || {};
    const pal = opts.palette || activePalette();
    const title = String(opts.title != null ? opts.title : state.diagramTitle || '').trim();
    const nodes = (Array.isArray(rawNodes) ? rawNodes : state.nodes)
      .map((s) => String(s || '').trim())
      .filter(Boolean);
    const items = nodes.length ? nodes : ['Step 1', 'Step 2', 'Step 3'];
    const titleOffset = title ? 46 : 0;

    function wrapSvg(w, h, body) {
      const th = h + titleOffset;
      const titleSvg = title
        ? '<text x="' + (w / 2) + '" y="30" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="22" font-weight="700" fill="' + pal.ink + '">' + escXml(title) + '</text>'
        : '';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + th + '" width="' + w + '" height="' + th + '">' +
        '<rect x="0" y="0" width="' + w + '" height="' + th + '" rx="14" fill="' + pal.bg + '" stroke="' + pal.border + '" stroke-width="1.5"/>' +
        titleSvg +
        '<g transform="translate(0,' + titleOffset + ')">' + body + '</g>' +
        '</svg>';
    }

    const c = (i) => pal.colors[i % pal.colors.length];

    if (type === 'process') {
      const W = 820, H = 260;
      const n = Math.min(items.length, 6);
      const list = items.slice(0, n);
      const pad = 34;
      const gap = 28;
      const boxW = (W - pad * 2 - gap * (n - 1)) / n;
      const boxH = 128;
      const y = 66;
      let body = '';
      list.forEach((label, i) => {
        const x = pad + i * (boxW + gap);
        const col = c(i);
        body += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + boxW.toFixed(1) + '" height="' + boxH + '" rx="12" fill="' + col + '"/>';
        body += '<circle cx="' + (x + boxW / 2).toFixed(1) + '" cy="' + (y - 16) + '" r="15" fill="' + pal.ink + '"/>';
        body += '<text x="' + (x + boxW / 2).toFixed(1) + '" y="' + (y - 15) + '" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#ffffff">' + (i + 1) + '</text>';
        body += svgMultiline(label, x + boxW / 2, y + boxH / 2, { size: n > 4 ? 13 : 15, fill: pal.onPrimary, maxChars: Math.max(8, Math.floor(boxW / 9.5)), maxLines: 4 });
        if (i < n - 1) {
          const ax1 = x + boxW + 4;
          const ax2 = x + boxW + gap - 4;
          const ay = y + boxH / 2;
          body += '<line x1="' + ax1.toFixed(1) + '" y1="' + ay + '" x2="' + (ax2 - 6).toFixed(1) + '" y2="' + ay + '" stroke="' + pal.muted + '" stroke-width="3" stroke-linecap="round"/>';
          body += '<polygon points="' + ax2.toFixed(1) + ',' + ay + ' ' + (ax2 - 10).toFixed(1) + ',' + (ay - 7) + ' ' + (ax2 - 10).toFixed(1) + ',' + (ay + 7) + '" fill="' + pal.muted + '"/>';
        }
      });
      return wrapSvg(W, H, body);
    }

    if (type === 'hierarchy') {
      const W = 820, H = 310;
      const rootLabel = items[0] || 'Root';
      const children = items.slice(1, 7);
      if (!children.length) children.push('Team A', 'Team B');
      const rw = 240, rh = 72, rx = (W - rw) / 2, ry = 36;
      const midY = ry + rh + 48;
      let body = '';
      body += '<line x1="' + (W / 2) + '" y1="' + (ry + rh) + '" x2="' + (W / 2) + '" y2="' + midY + '" stroke="' + pal.muted + '" stroke-width="2.5"/>';
      const n = children.length;
      const pad = 32, gap = 20;
      const cw = (W - pad * 2 - gap * (n - 1)) / n;
      const ch = 84, cy = midY + 42;
      if (n > 1) {
        const firstCx = pad + cw / 2;
        const lastCx = pad + (n - 1) * (cw + gap) + cw / 2;
        body += '<line x1="' + firstCx.toFixed(1) + '" y1="' + midY + '" x2="' + lastCx.toFixed(1) + '" y2="' + midY + '" stroke="' + pal.muted + '" stroke-width="2.5"/>';
      }
      body += '<rect x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="12" fill="' + c(0) + '"/>';
      body += svgMultiline(rootLabel, W / 2, ry + rh / 2, { size: 16, fill: pal.onPrimary, maxChars: 22, maxLines: 2 });
      children.forEach((label, i) => {
        const x = pad + i * (cw + gap);
        const cx = x + cw / 2;
        body += '<line x1="' + cx.toFixed(1) + '" y1="' + midY + '" x2="' + cx.toFixed(1) + '" y2="' + cy + '" stroke="' + pal.muted + '" stroke-width="2.5"/>';
        body += '<rect x="' + x.toFixed(1) + '" y="' + cy + '" width="' + cw.toFixed(1) + '" height="' + ch + '" rx="10" fill="' + c(i + 1) + '"/>';
        body += svgMultiline(label, cx, cy + ch / 2, { size: n > 4 ? 12 : 14, fill: pal.onPrimary, maxChars: Math.max(8, Math.floor(cw / 8.5)), maxLines: 3 });
      });
      return wrapSvg(W, H, body);
    }

    if (type === 'cycle') {
      const W = 680, H = 390;
      const cx = W / 2, cy = H / 2, R = 126;
      const n = Math.min(Math.max(items.length, 3), 6);
      const list = items.slice(0, n);
      let body = '';
      body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + pal.border + '" stroke-width="4" stroke-dasharray="10 8"/>';
      for (let i = 0; i < n; i++) {
        const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const a2 = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n;
        const mx = cx + R * Math.cos(a2);
        const my = cy + R * Math.sin(a2);
        const tx = -Math.sin(a2);
        const ty = Math.cos(a2);
        const p1 = (mx + tx * 8).toFixed(1) + ',' + (my + ty * 8).toFixed(1);
        const p2 = (mx - tx * 6 - ty * 6).toFixed(1) + ',' + (my - ty * 6 + tx * 6).toFixed(1);
        const p3 = (mx - tx * 6 + ty * 6).toFixed(1) + ',' + (my - ty * 6 - tx * 6).toFixed(1);
        body += '<polygon points="' + p1 + ' ' + p2 + ' ' + p3 + '" fill="' + pal.muted + '"/>';
        const nx = cx + R * Math.cos(a1);
        const ny = cy + R * Math.sin(a1);
        body += '<circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="50" fill="' + c(i) + '" stroke="#ffffff" stroke-width="3"/>';
        body += svgMultiline(list[i], nx, ny, { size: 13, fill: pal.onPrimary, maxChars: 11, maxLines: 3 });
      }
      body += '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="' + pal.muted + '">CONTINUOUS</text>';
      return wrapSvg(W, H, body);
    }

    if (type === 'pyramid') {
      const W = 740, H = 360;
      const n = Math.min(Math.max(items.length, 2), 6);
      const list = items.slice(0, n);
      const topY = 28, botY = H - 28, totalH = botY - topY;
      const layerH = totalH / n;
      const maxHalfW = 290, minHalfW = 55;
      let body = '';
      for (let i = 0; i < n; i++) {
        const y0 = topY + i * layerH + 2;
        const y1 = topY + (i + 1) * layerH - 2;
        const w0 = i === 0 ? 0 : minHalfW + ((maxHalfW - minHalfW) * i) / n;
        const w1 = minHalfW + ((maxHalfW - minHalfW) * (i + 1)) / n;
        const cx = W / 2;
        const pts = (cx - w0).toFixed(1) + ',' + y0.toFixed(1) + ' ' +
          (cx + w0).toFixed(1) + ',' + y0.toFixed(1) + ' ' +
          (cx + w1).toFixed(1) + ',' + y1.toFixed(1) + ' ' +
          (cx - w1).toFixed(1) + ',' + y1.toFixed(1);
        body += '<polygon points="' + pts + '" fill="' + c(i) + '" stroke="#ffffff" stroke-width="2"/>';
        const ty = (y0 + y1) / 2 + (i === 0 ? 8 : 0);
        body += svgMultiline(list[i], cx, ty, { size: n > 4 ? 13 : 15, fill: pal.onPrimary, maxChars: Math.max(10, Math.round((w1 * 1.4) / 9)), maxLines: 2 });
      }
      return wrapSvg(W, H, body);
    }

    if (type === 'venn') {
      const W = 700, H = 360;
      const cx = W / 2, cy = H / 2 + 12;
      const n = Math.min(Math.max(items.length, 2), 4);
      const list = items.slice(0, n);
      let body = '';
      const defs = n === 2
        ? [{ x: cx - 78, y: cy, r: 112, lx: cx - 122, ly: cy }, { x: cx + 78, y: cy, r: 112, lx: cx + 122, ly: cy }]
        : n === 3
          ? [
              { x: cx, y: cy - 58, r: 100, lx: cx, ly: cy - 96 },
              { x: cx - 74, y: cy + 44, r: 100, lx: cx - 108, ly: cy + 68 },
              { x: cx + 74, y: cy + 44, r: 100, lx: cx + 108, ly: cy + 68 }
            ]
          : [
              { x: cx - 64, y: cy - 50, r: 88, lx: cx - 98, ly: cy - 78 },
              { x: cx + 64, y: cy - 50, r: 88, lx: cx + 98, ly: cy - 78 },
              { x: cx - 64, y: cy + 50, r: 88, lx: cx - 98, ly: cy + 78 },
              { x: cx + 64, y: cy + 50, r: 88, lx: cx + 98, ly: cy + 78 }
            ];
      defs.forEach((d, i) => {
        body += '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '" fill="' + c(i) + '" fill-opacity="0.58" stroke="' + c(i) + '" stroke-width="2.5"/>';
      });
      defs.forEach((d, i) => {
        body += svgMultiline(list[i], d.lx, d.ly, { size: 15, fill: '#0f172a', weight: '700', maxChars: 13, maxLines: 2 });
      });
      body += '<circle cx="' + cx + '" cy="' + (n === 3 ? cy + 8 : cy) + '" r="28" fill="#ffffff" fill-opacity="0.88"/>';
      body += '<text x="' + cx + '" y="' + (n === 3 ? cy + 8 : cy) + '" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="' + pal.ink + '">FIT</text>';
      return wrapSvg(W, H, body);
    }

    if (type === 'matrix') {
      const W = 780, H = 370;
      const mx = 74, my = 28, mw = W - 110, mh = H - 72;
      const hw = (mw - 14) / 2, hh = (mh - 14) / 2;
      const qLabels = ['Q1 • HIGH / LOW', 'Q2 • HIGH / HIGH', 'Q3 • LOW / LOW', 'Q4 • LOW / HIGH'];
      const coords = [
        [mx, my],
        [mx + hw + 14, my],
        [mx, my + hh + 14],
        [mx + hw + 14, my + hh + 14]
      ];
      let body = '';
      coords.forEach((pt, i) => {
        body += '<rect x="' + pt[0] + '" y="' + pt[1] + '" width="' + hw + '" height="' + hh + '" rx="12" fill="' + c(i) + '" fill-opacity="0.14" stroke="' + c(i) + '" stroke-width="2"/>';
        body += '<rect x="' + pt[0] + '" y="' + pt[1] + '" width="' + hw + '" height="32" rx="10" fill="' + c(i) + '"/>';
        body += '<text x="' + (pt[0] + 14) + '" y="' + (pt[1] + 17) + '" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#ffffff">' + qLabels[i] + '</text>';
        body += svgMultiline(items[i] || ('Quadrant ' + (i + 1)), pt[0] + hw / 2, pt[1] + 32 + (hh - 32) / 2, { size: 16, fill: pal.ink, weight: '700', maxChars: 24, maxLines: 3 });
      });
      body += '<text x="' + (mx + mw / 2) + '" y="' + (H - 16) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="' + pal.muted + '">EFFORT / X-AXIS →</text>';
      body += '<text x="26" y="' + (my + mh / 2) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="' + pal.muted + '" transform="rotate(-90 26 ' + (my + mh / 2) + ')">IMPACT / Y-AXIS →</text>';
      return wrapSvg(W, H, body);
    }

    if (type === 'timeline') {
      const W = 840, H = 310;
      const n = Math.min(Math.max(items.length, 2), 6);
      const list = items.slice(0, n);
      const pad = 80, midY = H / 2;
      const span = W - pad * 2;
      let body = '';
      body += '<line x1="40" y1="' + midY + '" x2="' + (W - 40) + '" y2="' + midY + '" stroke="' + pal.ink + '" stroke-width="5" stroke-linecap="round"/>';
      list.forEach((label, i) => {
        const cx = n === 1 ? W / 2 : pad + (span * i) / (n - 1);
        const top = i % 2 === 0;
        const boxW = Math.min(180, (W - 60) / Math.max(3, n) + 28);
        const boxH = 74;
        const by = top ? midY - 40 - boxH : midY + 40;
        const bx = Math.max(16, Math.min(W - boxW - 16, cx - boxW / 2));
        body += '<line x1="' + cx.toFixed(1) + '" y1="' + midY + '" x2="' + cx.toFixed(1) + '" y2="' + (top ? by + boxH : by) + '" stroke="' + c(i) + '" stroke-width="3"/>';
        body += '<circle cx="' + cx.toFixed(1) + '" cy="' + midY + '" r="10" fill="' + c(i) + '" stroke="#ffffff" stroke-width="3"/>';
        body += '<rect x="' + bx.toFixed(1) + '" y="' + by + '" width="' + boxW.toFixed(1) + '" height="' + boxH + '" rx="10" fill="' + c(i) + '"/>';
        body += svgMultiline(label, bx + boxW / 2, by + boxH / 2, { size: 13, fill: pal.onPrimary, maxChars: Math.max(10, Math.floor(boxW / 8.5)), maxLines: 3 });
      });
      return wrapSvg(W, H, body);
    }

    // Default / SWOT
    const W = 780, H = 370;
    const pad = 24, gap = 16;
    const cw = (W - pad * 2 - gap) / 2;
    const ch = (H - pad * 2 - gap) / 2;
    const swotDefs = [
      { key: 'S', label: 'STRENGTHS', color: '#059669', x: pad, y: pad },
      { key: 'W', label: 'WEAKNESSES', color: '#d97706', x: pad + cw + gap, y: pad },
      { key: 'O', label: 'OPPORTUNITIES', color: '#2563eb', x: pad, y: pad + ch + gap },
      { key: 'T', label: 'THREATS', color: '#dc2626', x: pad + cw + gap, y: pad + ch + gap }
    ];
    let body = '';
    swotDefs.forEach((d, i) => {
      body += '<rect x="' + d.x + '" y="' + d.y + '" width="' + cw + '" height="' + ch + '" rx="12" fill="#ffffff" stroke="' + d.color + '" stroke-width="2"/>';
      body += '<rect x="' + d.x + '" y="' + d.y + '" width="' + cw + '" height="38" rx="10" fill="' + d.color + '"/>';
      body += '<text x="' + (d.x + 16) + '" y="' + (d.y + 19) + '" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#ffffff">' + d.key + ' — ' + d.label + '</text>';
      body += svgMultiline(items[i] || 'Add details...', d.x + cw / 2, d.y + 38 + (ch - 38) / 2, { size: 15, fill: '#0f172a', weight: '600', maxChars: 28, maxLines: 4 });
    });
    return wrapSvg(W, H, body);
  }

  function insertSmartArtToSlide() {
    const sl = getActiveSlide();
    if (!sl) {
      showToast('No active slide found. Open a presentation in Slide Studio first.', 'error');
      return false;
    }
    if (!Array.isArray(sl.elements)) sl.elements = [];
    const svg = generateSmartArtSVG(state.diagramType, state.nodes, { title: state.diagramTitle });
    const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    pushS7Undo();
    sl.elements.push({
      id: makeId('smartart'),
      type: 'image',
      x: 160,
      y: 160,
      w: 640,
      h: 320,
      src: dataUrl,
      alt: 'SmartArt ' + state.diagramType
    });
    syncS7();
    showToast('Inserted ' + state.diagramType + ' SmartArt onto active slide.', 'ok');
    return true;
  }

  function downloadSmartArtSvg() {
    const svg = generateSmartArtSVG(state.diagramType, state.nodes, { title: state.diagramTitle });
    const fname = 'smartart_' + state.diagramType + '_' + new Date().toISOString().slice(0, 10) + '.svg';
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      window.SDSExport.download(svg, fname, 'image/svg+xml;charset=utf-8');
    } else {
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    }
    showToast('Downloaded ' + fname, 'ok');
  }

  // ---------- 2. Touch-Friendly Visual Slide Sorter ----------
  function moveSlide(fromIdx, toIdx) {
    const dk = getDeck();
    if (!dk || !Array.isArray(dk.slides)) return;
    if (fromIdx < 0 || fromIdx >= dk.slides.length || toIdx < 0 || toIdx >= dk.slides.length || fromIdx === toIdx) return;
    pushS7Undo();
    const moved = dk.slides.splice(fromIdx, 1)[0];
    dk.slides.splice(toIdx, 0, moved);
    const st = getS7State();
    if (st) {
      st.activeSlideIdx = toIdx;
      st.selectedElId = null;
      if (Array.isArray(st.selectedElIds)) st.selectedElIds = [];
      st.editingElId = null;
    }
    syncS7();
    renderSorterTab();
    showToast('Moved slide ' + (fromIdx + 1) + ' to position ' + (toIdx + 1) + '.', 'ok');
  }

  function duplicateSlide(idx) {
    const dk = getDeck();
    if (!dk || !Array.isArray(dk.slides) || !dk.slides[idx]) return;
    pushS7Undo();
    const copy = cloneObj(dk.slides[idx]);
    copy.id = makeId('sl');
    if (Array.isArray(copy.elements)) {
      copy.elements.forEach((el) => {
        if (el && typeof el === 'object') el.id = makeId('el');
      });
    }
    dk.slides.splice(idx + 1, 0, copy);
    const st = getS7State();
    if (st) {
      st.activeSlideIdx = idx + 1;
      st.selectedElId = null;
      if (Array.isArray(st.selectedElIds)) st.selectedElIds = [];
      st.editingElId = null;
    }
    syncS7();
    renderSorterTab();
    showToast('Duplicated slide ' + (idx + 1) + '.', 'ok');
  }

  function toggleHideSlide(idx) {
    const slides = getSlides();
    const sl = slides[idx];
    if (!sl) return;
    pushS7Undo();
    sl.hidden = !sl.hidden;
    syncS7();
    renderSorterTab();
    showToast(sl.hidden ? 'Slide ' + (idx + 1) + ' marked hidden/skip.' : 'Slide ' + (idx + 1) + ' restored.', 'ok');
  }

  function setSlideSection(idx, label) {
    const slides = getSlides();
    const sl = slides[idx];
    if (!sl) return;
    pushS7Undo();
    const clean = String(label || '').trim();
    if (clean) sl.section = clean;
    else delete sl.section;
    syncS7();
    renderSorterTab();
  }

  function jumpToSlide(idx) {
    const slides = getSlides();
    if (idx < 0 || idx >= slides.length) return;
    const st = getS7State();
    if (st) st.activeSlideIdx = idx;
    syncS7();
    renderSorterTab();
    showToast('Selected slide ' + (idx + 1) + '.', 'ok');
  }

  // ---------- 3. Rehearse Timings Coach ----------
  function deckStorageKey() {
    const dk = getDeck();
    return (dk && dk.id) ? String(dk.id) : 'default_deck';
  }

  function loadSavedTimings() {
    const dk = getDeck();
    if (dk && dk._rehearseTimings && typeof dk._rehearseTimings === 'object') {
      return cloneObj(dk._rehearseTimings);
    }
    try {
      const raw = localStorage.getItem(TIMINGS_STORAGE_KEY);
      if (!raw) return null;
      const all = JSON.parse(raw);
      return all[deckStorageKey()] || null;
    } catch (_) {
      return null;
    }
  }

  function persistTimings(summary) {
    const dk = getDeck();
    if (dk) {
      dk._rehearseTimings = cloneObj(summary);
      syncS7();
    }
    try {
      const raw = localStorage.getItem(TIMINGS_STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      all[deckStorageKey()] = summary;
      localStorage.setItem(TIMINGS_STORAGE_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  function commitCurrentRehearseSlide() {
    const r = state.rehearse;
    if (r.slideElapsedMs > 0) {
      r.recordedMs[r.slideIdx] = (r.recordedMs[r.slideIdx] || 0) + r.slideElapsedMs;
      r.slideElapsedMs = 0;
    }
  }

  function stopRehearseTimer() {
    const r = state.rehearse;
    if (r.timerId) {
      clearInterval(r.timerId);
      r.timerId = null;
    }
    if (r.running && r.lastTickTs) {
      r.slideElapsedMs += Math.max(0, Date.now() - r.lastTickTs);
    }
    r.running = false;
    r.lastTickTs = 0;
  }

  function startRehearseTimer() {
    const r = state.rehearse;
    if (r.running) return;
    if (r.timerId) { clearInterval(r.timerId); r.timerId = null; }
    r.running = true;
    r.lastTickTs = Date.now();
    r.timerId = setInterval(() => {
      if (!r.running) return;
      const now = Date.now();
      r.slideElapsedMs += Math.max(0, now - r.lastTickTs);
      r.lastTickTs = now;
      updateRehearseLiveReadout();
    }, 250);
    updateRehearseLiveReadout();
  }

  function getTimingsSummary() {
    const slides = getSlides();
    const r = state.rehearse;
    const budgetSec = Math.max(5, Number(r.budgetPerSlideSec) || 60);
    const items = slides.map((sl, i) => {
      const liveExtra = (i === r.slideIdx) ? r.slideElapsedMs : 0;
      const ms = (r.recordedMs[i] || 0) + liveExtra;
      return {
        index: i,
        title: slideTitleOf(sl, i),
        hidden: !!sl.hidden,
        ms,
        budgetMs: budgetSec * 1000,
        overBudget: ms > budgetSec * 1000
      };
    });
    const totalMs = items.reduce((acc, it) => acc + it.ms, 0);
    const totalBudgetMs = items.reduce((acc, it) => acc + (it.hidden ? 0 : it.budgetMs), 0);
    return {
      savedAt: new Date().toISOString(),
      budgetPerSlideSec: budgetSec,
      totalMs,
      totalBudgetMs,
      slides: items
    };
  }

  function saveRehearseSession() {
    stopRehearseTimer();
    commitCurrentRehearseSlide();
    const summary = getTimingsSummary();
    persistTimings(summary);
    renderRehearseTab();
    showToast('Saved rehearsal pacing summary (' + formatDuration(summary.totalMs) + ' total).', 'ok');
  }

  function updateRehearseLiveReadout() {
    const clock = byId('rehClock');
    const badge = byId('rehStatusBadge');
    const bar = byId('rehProgressBar');
    const totalEl = byId('rehTotalReadout');
    if (!clock) return;
    const r = state.rehearse;
    const curMs = (r.recordedMs[r.slideIdx] || 0) + r.slideElapsedMs;
    const budgetMs = Math.max(5, Number(r.budgetPerSlideSec) || 60) * 1000;
    const pct = Math.min(100, Math.round((curMs / budgetMs) * 100));
    clock.textContent = formatDuration(curMs);
    if (bar) {
      bar.style.width = pct + '%';
      bar.style.background = curMs > budgetMs ? '#dc2626' : curMs >= budgetMs * 0.8 ? '#d97706' : '#059669';
    }
    if (badge) {
      if (curMs > budgetMs) {
        badge.textContent = 'OVER BUDGET (+' + formatDuration(curMs - budgetMs) + ')';
        badge.className = 'r2s-badge is-danger';
      } else if (curMs >= budgetMs * 0.8) {
        badge.textContent = 'NEAR LIMIT (' + formatDuration(budgetMs - curMs) + ' left)';
        badge.className = 'r2s-badge is-warn';
      } else {
        badge.textContent = 'ON PACE (' + formatDuration(budgetMs - curMs) + ' left)';
        badge.className = 'r2s-badge is-ok';
      }
    }
    if (totalEl) {
      const sum = getTimingsSummary();
      totalEl.textContent = 'Total: ' + formatDuration(sum.totalMs) + ' / ' + formatDuration(sum.totalBudgetMs) + ' budget';
    }
  }

  // ---------- 4. Multi-Slide Handout PDF Exporter ----------
  async function exportHandoutPDF() {
    if (!window.PDFLib || !window.PDFLib.PDFDocument) {
      showToast('PDFLib is not loaded in this workspace.', 'error');
      return false;
    }
    const slidesRaw = getSlides();
    if (!slidesRaw.length) {
      showToast('No slides available to export.', 'error');
      return false;
    }
    const opts = state.handout;
    const slides = slidesRaw
      .map((sl, idx) => ({ sl, idx }))
      .filter((entry) => !opts.skipHidden || !entry.sl.hidden);
    if (!slides.length) {
      showToast('All slides are hidden. Uncheck "Skip hidden slides" to export.', 'warn');
      return false;
    }

    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const isLand = opts.orientation === 'landscape';
    const PAGE_W = isLand ? 842 : 595;
    const PAGE_H = isLand ? 595 : 842;
    const MARGIN = 36;
    const HEADER_H = opts.includeHeaderFooter ? 28 : 0;
    const FOOTER_H = opts.includeHeaderFooter ? 24 : 0;
    const availW = PAGE_W - MARGIN * 2;
    const availH = PAGE_H - MARGIN * 2 - HEADER_H - FOOTER_H;

    const perPage = [2, 3, 4, 6].includes(Number(opts.slidesPerPage)) ? Number(opts.slidesPerPage) : 3;
    const dk = getDeck();
    const deckTitle = toWinAnsiSafe((dk && dk.title) || 'Presentation Handout');
    const dateStr = new Date().toISOString().slice(0, 10);
    const totalPages = Math.ceil(slides.length / perPage);

    function drawSlideCard(page, entry, x, y, w, h) {
      const sl = entry.sl;
      const bg = hexToRgb01(sl.bg, [1, 1, 1]);
      page.drawRectangle({
        x, y, width: w, height: h,
        color: rgb(bg[0], bg[1], bg[2]),
        borderColor: rgb(0.58, 0.64, 0.72),
        borderWidth: 1
      });

      const scaleX = w / 1280;
      const scaleY = h / 720;
      const els = Array.isArray(sl.elements) ? sl.elements : [];

      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (!el || typeof el !== 'object') continue;
        const ex = x + (Number(el.x) || 0) * scaleX;
        const ew = (Number(el.w) || 0) * scaleX;
        const eh = (Number(el.h) || 0) * scaleY;
        const ey = y + h - ((Number(el.y) || 0) * scaleY) - eh;

        if (el.type === 'rect' || el.type === 'shape') {
          const fc = hexToRgb01(el.fill || el.bg, [0.88, 0.91, 0.96]);
          page.drawRectangle({
            x: ex, y: ey, width: Math.max(1, ew), height: Math.max(1, eh),
            color: el.fill === 'transparent' ? undefined : rgb(fc[0], fc[1], fc[2]),
            borderColor: el.stroke ? rgb(...hexToRgb01(el.stroke, [0.4, 0.45, 0.55])) : undefined,
            borderWidth: el.stroke ? 0.5 : 0
          });
        } else if (el.type === 'image') {
          page.drawRectangle({
            x: ex, y: ey, width: Math.max(4, ew), height: Math.max(4, eh),
            color: rgb(0.93, 0.95, 0.98),
            borderColor: rgb(0.65, 0.72, 0.82),
            borderWidth: 0.6
          });
          if (ew > 40 && eh > 16) {
            const lbl = toWinAnsiSafe(el.alt || 'Image / Graphic').slice(0, 26);
            page.drawText(lbl, {
              x: ex + 4, y: ey + eh / 2 - 3,
              size: Math.max(6, Math.min(9, eh * 0.2)),
              font: fontReg,
              color: rgb(0.32, 0.38, 0.48)
            });
          }
        } else if (el.type === 'text') {
          const rawTxt = toWinAnsiSafe(el.text || el.content || '').trim();
          if (!rawTxt) continue;
          const tc = hexToRgb01(el.color, [0.06, 0.09, 0.16]);
          const fSize = Math.max(6, Math.min(18, (Number(el.fontSize) || 24) * scaleY * 1.05));
          const fnt = (el.bold || el.fontWeight >= 600 || el.role === 'title') ? fontBold : fontReg;
          const maxChars = Math.max(10, Math.floor((ew / fSize) * 1.85));
          const lines = rawTxt.split(/\r?\n/).flatMap((ln) => wrapLines(ln, maxChars, 4));
          let ty = ey + eh - fSize - 1;
          for (let li = 0; li < lines.length; li++) {
            if (ty < ey + 1) break;
            page.drawText(toWinAnsiSafe(lines[li]), {
              x: ex + 2, y: ty,
              size: fSize, font: fnt,
              color: rgb(tc[0], tc[1], tc[2])
            });
            ty -= fSize * 1.22;
          }
        }
      }

      if (opts.includeSlideNumbers) {
        const numLabel = String(entry.idx + 1);
        page.drawRectangle({ x: x + w - 22, y: y + 4, width: 18, height: 12, color: rgb(0.1, 0.14, 0.22) });
        page.drawText(numLabel, {
          x: x + w - (numLabel.length > 1 ? 19 : 16), y: y + 7,
          size: 7, font: fontBold, color: rgb(1, 1, 1)
        });
      }
    }

    for (let p = 0; p < totalPages; p++) {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      const chunk = slides.slice(p * perPage, (p + 1) * perPage);
      const topY = PAGE_H - MARGIN - HEADER_H;

      if (opts.includeHeaderFooter) {
        page.drawText(deckTitle + '  |  Handout (' + perPage + ' slides/page)', {
          x: MARGIN, y: PAGE_H - MARGIN - 12,
          size: 10, font: fontBold, color: rgb(0.09, 0.13, 0.2)
        });
        page.drawText(dateStr, {
          x: PAGE_W - MARGIN - 62, y: PAGE_H - MARGIN - 12,
          size: 9, font: fontReg, color: rgb(0.4, 0.45, 0.55)
        });
        page.drawLine({
          start: { x: MARGIN, y: topY + 6 }, end: { x: PAGE_W - MARGIN, y: topY + 6 },
          thickness: 0.6, color: rgb(0.8, 0.84, 0.89)
        });
        page.drawText('Page ' + (p + 1) + ' of ' + totalPages, {
          x: PAGE_W / 2 - 26, y: MARGIN - 2,
          size: 8.5, font: fontReg, color: rgb(0.4, 0.45, 0.55)
        });
      }

      if (perPage === 3) {
        const gap = 16;
        const rowH = (availH - gap * 2) / 3;
        const cardW = Math.min(availW * 0.56, rowH * (16 / 9));
        const cardH = cardW * (9 / 16);
        const notesX = MARGIN + cardW + 20;
        const notesW = PAGE_W - MARGIN - notesX;

        chunk.forEach((entry, rIdx) => {
          const ry = topY - (rIdx + 1) * rowH - rIdx * gap + (rowH - cardH) / 2;
          drawSlideCard(page, entry, MARGIN, ry, cardW, cardH);

          if (opts.includeNoteLines && notesW > 60) {
            page.drawText('Notes — Slide ' + (entry.idx + 1), {
              x: notesX, y: ry + cardH - 10,
              size: 8.5, font: fontBold, color: rgb(0.3, 0.36, 0.46)
            });
            const slideNotes = toWinAnsiSafe(entry.sl.notes || '').trim();
            if (slideNotes) {
              const nLines = wrapLines(slideNotes, Math.max(18, Math.floor(notesW / 4.8)), 3);
              nLines.forEach((ln, ni) => {
                page.drawText(ln, {
                  x: notesX, y: ry + cardH - 26 - ni * 11,
                  size: 7.5, font: fontReg, color: rgb(0.2, 0.25, 0.35)
                });
              });
            }
            const startLineY = slideNotes ? ry + cardH - 64 : ry + cardH - 28;
            for (let ly = startLineY; ly >= ry + 6; ly -= 18) {
              page.drawLine({
                start: { x: notesX, y: ly }, end: { x: notesX + notesW, y: ly },
                thickness: 0.5, color: rgb(0.75, 0.79, 0.85)
              });
            }
          }
        });
      } else {
        const cols = perPage === 2 ? (isLand ? 2 : 1) : 2;
        const rows = Math.ceil(perPage / cols);
        const gapX = 16, gapY = 18;
        const cellW = (availW - gapX * (cols - 1)) / cols;
        const cellH = (availH - gapY * (rows - 1)) / rows;
        const fitW = Math.min(cellW, (cellH - 16) * (16 / 9));
        const fitH = fitW * (9 / 16);

        chunk.forEach((entry, idx) => {
          const cIdx = idx % cols;
          const rIdx = Math.floor(idx / cols);
          const cx = MARGIN + cIdx * (cellW + gapX) + (cellW - fitW) / 2;
          const cy = topY - (rIdx + 1) * cellH - rIdx * gapY + (cellH - fitH) / 2;
          drawSlideCard(page, entry, cx, cy, fitW, fitH);
          const caption = toWinAnsiSafe((entry.idx + 1) + '. ' + slideTitleOf(entry.sl, entry.idx)).slice(0, 46);
          page.drawText(caption, {
            x: cx + 2, y: cy - 11,
            size: 7.5, font: fontReg, color: rgb(0.32, 0.38, 0.48)
          });
        });
      }
    }

    const pdfBytes = await pdfDoc.save();
    const fname = deckTitle.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) + '_handout_' + perPage + 'up.pdf';
    if (window.SDSExport && typeof window.SDSExport.download === 'function') {
      window.SDSExport.download(pdfBytes, fname, 'application/pdf');
    } else {
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    }
    showToast('Exported ' + fname + ' (' + totalPages + ' page(s)).', 'ok');
    return true;
  }

  // ---------- Styles ----------
  function injectStyles() {
    if (byId('styles')) return;
    const css = [
      '#' + PREFIX + 'overlay{position:fixed;inset:0;z-index:' + Z_INDEX + ';background:rgba(15,23,42,0.58);display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;}',
      '#' + PREFIX + 'overlay.is-hidden{display:none;}',
      '#' + PREFIX + 'modal{width:min(1060px,100%);max-height:calc(100dvh - 20px);height:min(760px,calc(100dvh - 20px));background:#ffffff;color:#0f172a;border-radius:14px;border:1px solid #cbd5e1;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,0.3);}',
      '.r2s-hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#0f172a;color:#f8fafc;flex-shrink:0;}',
      '.r2s-title{font-size:15px;font-weight:700;letter-spacing:0.2px;margin:0;}',
      '.r2s-sub{font-size:11px;color:#94a3b8;margin:0;}',
      '.r2s-tabs{display:flex;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;overflow-x:auto;flex-shrink:0;}',
      '.r2s-tab{min-height:40px;padding:0 14px;border-radius:9px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;touch-action:manipulation;}',
      '.r2s-tab.is-active{background:#2563eb;color:#ffffff;border-color:#2563eb;}',
      '.r2s-body{flex:1;overflow:auto;padding:14px;background:#f8fafc;}',
      '.r2s-btn{min-height:40px;min-width:40px;padding:0 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;touch-action:manipulation;}',
      '.r2s-btn:hover{background:#f1f5f9;}',
      '.r2s-btn.is-primary{background:#2563eb;color:#ffffff;border-color:#2563eb;}',
      '.r2s-btn.is-primary:hover{background:#1d4ed8;}',
      '.r2s-btn.is-success{background:#059669;color:#ffffff;border-color:#059669;}',
      '.r2s-btn.is-danger{background:#dc2626;color:#ffffff;border-color:#dc2626;}',
      '.r2s-btn.is-ghost{background:transparent;color:#f8fafc;border-color:rgba(248,250,252,0.3);}',
      '.r2s-btn.is-sm{min-height:40px;padding:0 10px;font-size:12px;}',
      '.r2s-select{min-height:40px;font-size:13px;padding:0 10px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;}',
      '.r2s-input{min-height:40px;font-size:13px;padding:0 10px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;box-sizing:border-box;}',
      '.r2s-grid-sa{display:grid;grid-template-columns:minmax(270px,360px) 1fr;gap:14px;align-items:start;}',
      '@media (max-width:760px){.r2s-grid-sa{grid-template-columns:1fr;}}',
      '.r2s-card{background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px;}',
      '.r2s-label{font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.4px;}',
      '.r2s-preview{background:#ffffff;border:1px dashed #94a3b8;border-radius:12px;padding:12px;min-height:280px;display:flex;align-items:center;justify-content:center;overflow:auto;}',
      '.r2s-preview svg{max-width:100%;height:auto;display:block;}',
      '.r2s-node-row{display:flex;gap:6px;align-items:center;}',
      '.r2s-node-row .r2s-input{flex:1;}',
      '.r2s-swatches{display:flex;flex-wrap:wrap;gap:6px;}',
      '.r2s-swatch{min-height:40px;padding:0 10px;border-radius:8px;border:2px solid #cbd5e1;background:#ffffff;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}',
      '.r2s-swatch.is-active{border-color:#0f172a;background:#eff6ff;}',
      '.r2s-dot{width:12px;height:12px;border-radius:999px;display:inline-block;}',
      '.r2s-sorter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;}',
      '.r2s-slide-card{background:#ffffff;border:2px solid #e2e8f0;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;}',
      '.r2s-slide-card.is-active{border-color:#2563eb;}',
      '.r2s-slide-card.is-hidden-slide{opacity:0.62;border-style:dashed;border-color:#94a3b8;}',
      '.r2s-thumb{border-radius:8px;border:1px solid #cbd5e1;padding:10px;min-height:84px;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;background:#f8fafc;}',
      '.r2s-badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#e2e8f0;color:#334155;}',
      '.r2s-badge.is-ok{background:#dcfce7;color:#166534;}',
      '.r2s-badge.is-warn{background:#fef3c7;color:#92400e;}',
      '.r2s-badge.is-danger{background:#fee2e2;color:#991b1b;}',
      '.r2s-badge.is-sec{background:#dbeafe;color:#1e40af;}',
      '.r2s-clock{font-size:44px;font-weight:800;font-variant-numeric:tabular-nums;color:#0f172a;letter-spacing:1px;}',
      '.r2s-progress-track{height:10px;border-radius:999px;background:#e2e8f0;overflow:hidden;width:100%;}',
      '.r2s-progress-fill{height:100%;width:0%;background:#059669;transition:width 0.2s ease;}',
      '.r2s-table{width:100%;border-collapse:collapse;font-size:13px;}',
      '.r2s-table th,.r2s-table td{padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:left;}',
      '.r2s-table th{font-size:11px;text-transform:uppercase;color:#64748b;background:#f1f5f9;}',
      '.r2s-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:' + (Z_INDEX + 10) + ';background:#0f172a;color:#ffffff;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:600;display:none;max-width:90vw;box-shadow:0 8px 24px rgba(15,23,42,0.35);}',
      '.r2s-toast.is-visible{display:block;}',
      '.r2s-toast.is-ok{background:#065f46;}',
      '.r2s-toast.is-warn{background:#92400e;}',
      '.r2s-toast.is-error{background:#991b1b;}',
      '.r2s-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}'
    ].join('\n');
    const style = document.createElement('style');
    style.id = PREFIX + 'styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ---------- Modal shell ----------
  function ensureModal() {
    injectStyles();
    let overlay = byId('overlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = PREFIX + 'overlay';
    overlay.className = 'is-hidden';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Slide Pro Tools');

    overlay.innerHTML =
      '<div id="' + PREFIX + 'modal">' +
        '<div class="r2s-hdr">' +
          '<div>' +
            '<h2 class="r2s-title">Slide Pro Tools — SmartArt, Sorter, Rehearse &amp; Handout</h2>' +
            '<p class="r2s-sub">SDS PDF Studio ' + escHtml(VERSION) + '</p>' +
          '</div>' +
          '<button type="button" id="' + PREFIX + 'closeBtn" class="r2s-btn is-ghost" aria-label="Close">Close</button>' +
        '</div>' +
        '<div class="r2s-tabs" id="' + PREFIX + 'tabs">' +
          '<button type="button" class="r2s-tab" data-tab="smartart">SmartArt &amp; Flowcharts</button>' +
          '<button type="button" class="r2s-tab" data-tab="sorter">Visual Slide Sorter</button>' +
          '<button type="button" class="r2s-tab" data-tab="rehearse">Rehearse Timings</button>' +
          '<button type="button" class="r2s-tab" data-tab="handout">Handout PDF</button>' +
        '</div>' +
        '<div class="r2s-body" id="' + PREFIX + 'body"></div>' +
      '</div>' +
      '<div id="' + PREFIX + 'toast" class="r2s-toast" role="status" aria-live="polite"></div>';

    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    byId('closeBtn').addEventListener('click', close);
    byId('tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.r2s-tab');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    return overlay;
  }

  function updateActiveTabButtons() {
    const tabs = byId('tabs');
    if (!tabs) return;
    tabs.querySelectorAll('.r2s-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === state.activeTab);
    });
  }

  // ---------- Tab renderers ----------
  function renderSmartArtTab() {
    const body = byId('body');
    if (!body) return;
    const def = DIAGRAM_TYPES.find((d) => d.id === state.diagramType) || DIAGRAM_TYPES[0];
    const svg = generateSmartArtSVG(state.diagramType, state.nodes, { title: state.diagramTitle });

    const typeOpts = DIAGRAM_TYPES.map((d) =>
      '<option value="' + escHtml(d.id) + '"' + (d.id === state.diagramType ? ' selected' : '') + '>' + escHtml(d.label) + '</option>'
    ).join('');

    const swatchHtml = Object.keys(THEMES).map((k) => {
      const t = THEMES[k];
      return '<button type="button" class="r2s-swatch' + (!state.useCustomPrimary && state.themeKey === k ? ' is-active' : '') + '" data-theme="' + escHtml(k) + '">' +
        '<span class="r2s-dot" style="background:' + escHtml(t.colors[0]) + '"></span>' + escHtml(t.name) +
      '</button>';
    }).join('');

    const nodeRows = state.nodes.map((txt, idx) =>
      '<div class="r2s-node-row">' +
        '<input type="text" class="r2s-input" data-node-idx="' + idx + '" value="' + escHtml(txt) + '" placeholder="Node ' + (idx + 1) + ' text" />' +
        '<button type="button" class="r2s-btn is-sm" data-node-del="' + idx + '" aria-label="Remove node ' + (idx + 1) + '">&times;</button>' +
      '</div>'
    ).join('');

    body.innerHTML =
      '<div class="r2s-grid-sa">' +
        '<div class="r2s-card">' +
          '<label class="r2s-label" for="' + PREFIX + 'saType">Diagram Type (8 Templates)</label>' +
          '<select id="' + PREFIX + 'saType" class="r2s-select">' + typeOpts + '</select>' +
          '<div style="font-size:12px;color:#64748b;">' + escHtml(def.hint) + '</div>' +

          '<label class="r2s-label" for="' + PREFIX + 'saTitle">Diagram Title (optional)</label>' +
          '<input id="' + PREFIX + 'saTitle" type="text" class="r2s-input" value="' + escHtml(state.diagramTitle) + '" placeholder="e.g., Product Roadmap" />' +

          '<div class="r2s-label">Theme Colors</div>' +
          '<div class="r2s-swatches" id="' + PREFIX + 'saThemes">' + swatchHtml +
            '<label class="r2s-swatch' + (state.useCustomPrimary ? ' is-active' : '') + '" style="cursor:pointer;">' +
              '<input id="' + PREFIX + 'saCustomColor" type="color" value="' + escHtml(state.customPrimary) + '" style="width:24px;height:24px;border:none;padding:0;background:none;cursor:pointer;" />' +
              '<span>Custom</span>' +
            '</label>' +
          '</div>' +

          '<div class="r2s-row" style="justify-content:space-between;">' +
            '<span class="r2s-label">Nodes (' + state.nodes.length + ')</span>' +
            '<button type="button" id="' + PREFIX + 'saAddNode" class="r2s-btn is-sm">+ Add Node</button>' +
          '</div>' +
          '<div id="' + PREFIX + 'saNodes" style="display:flex;flex-direction:column;gap:6px;">' + nodeRows + '</div>' +
        '</div>' +

        '<div class="r2s-card">' +
          '<div class="r2s-row" style="justify-content:space-between;">' +
            '<span class="r2s-label">Live SVG Preview</span>' +
            '<span class="r2s-badge is-sec">' + escHtml(def.label) + '</span>' +
          '</div>' +
          '<div class="r2s-preview" id="' + PREFIX + 'saPreview">' + svg + '</div>' +
          '<div class="r2s-row">' +
            '<button type="button" id="' + PREFIX + 'saInsertBtn" class="r2s-btn is-primary">Insert onto Active Slide</button>' +
            '<button type="button" id="' + PREFIX + 'saDownloadBtn" class="r2s-btn">Download SVG</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    function refreshPreviewOnly() {
      const pv = byId('saPreview');
      if (pv) pv.innerHTML = generateSmartArtSVG(state.diagramType, state.nodes, { title: state.diagramTitle });
    }

    byId('saType').addEventListener('change', (e) => {
      state.diagramType = e.target.value;
      const chosen = DIAGRAM_TYPES.find((d) => d.id === state.diagramType);
      if (chosen) state.nodes = chosen.defaultNodes.slice();
      renderSmartArtTab();
    });

    byId('saTitle').addEventListener('input', (e) => {
      state.diagramTitle = e.target.value;
      refreshPreviewOnly();
    });

    byId('saThemes').addEventListener('click', (e) => {
      const sw = e.target.closest('[data-theme]');
      if (!sw) return;
      state.useCustomPrimary = false;
      state.themeKey = sw.getAttribute('data-theme');
      renderSmartArtTab();
    });

    byId('saCustomColor').addEventListener('input', (e) => {
      state.customPrimary = e.target.value;
      state.useCustomPrimary = true;
      refreshPreviewOnly();
    });

    byId('saAddNode').addEventListener('click', () => {
      if (state.nodes.length >= 6) {
        showToast('Maximum 6 nodes recommended for clarity.', 'warn');
        return;
      }
      state.nodes.push('Node ' + (state.nodes.length + 1));
      renderSmartArtTab();
    });

    const nodeWrap = byId('saNodes');
    nodeWrap.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-node-idx]');
      if (!inp) return;
      const idx = Number(inp.getAttribute('data-node-idx'));
      state.nodes[idx] = inp.value;
      refreshPreviewOnly();
    });
    nodeWrap.addEventListener('click', (e) => {
      const del = e.target.closest('[data-node-del]');
      if (!del) return;
      if (state.nodes.length <= 2) {
        showToast('Keep at least 2 nodes.', 'warn');
        return;
      }
      const idx = Number(del.getAttribute('data-node-del'));
      state.nodes.splice(idx, 1);
      renderSmartArtTab();
    });

    byId('saInsertBtn').addEventListener('click', insertSmartArtToSlide);
    byId('saDownloadBtn').addEventListener('click', downloadSmartArtSvg);
  }

  function renderSorterTab() {
    const body = byId('body');
    if (!body) return;
    const slides = getSlides();
    const st = getS7State();
    const activeIdx = st ? Number(st.activeSlideIdx) || 0 : 0;

    if (!slides.length) {
      body.innerHTML = '<div class="r2s-card"><p style="margin:0;color:#475569;">No presentation deck loaded yet. Open a deck in Slide Studio to use the Visual Slide Sorter.</p></div>';
      return;
    }

    const cards = slides.map((sl, i) => {
      const title = slideTitleOf(sl, i);
      const summary = slideTextSummary(sl);
      const isActive = i === activeIdx;
      const bg = /^#[0-9a-fA-F]{3,6}$/.test(String(sl.bg || '')) ? sl.bg : '#ffffff';
      const elCount = Array.isArray(sl.elements) ? sl.elements.length : 0;
      const sec = sl.section ? String(sl.section) : '';

      return '<div class="r2s-slide-card' + (isActive ? ' is-active' : '') + (sl.hidden ? ' is-hidden-slide' : '') + '" data-slide-idx="' + i + '">' +
        '<div class="r2s-row" style="justify-content:space-between;">' +
          '<span style="font-size:13px;font-weight:700;">Slide ' + (i + 1) + '</span>' +
          '<div class="r2s-row" style="gap:4px;">' +
            (sec ? '<span class="r2s-badge is-sec">' + escHtml(sec) + '</span>' : '') +
            (sl.hidden ? '<span class="r2s-badge is-warn">HIDDEN</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="r2s-thumb" data-jump="' + i + '" style="background:' + escHtml(bg) + ';">' +
          '<div style="font-size:13px;font-weight:700;color:#0f172a;background:rgba(255,255,255,0.82);padding:2px 6px;border-radius:4px;">' + escHtml(title) + '</div>' +
          '<div style="font-size:11px;color:#334155;background:rgba(255,255,255,0.75);padding:2px 6px;border-radius:4px;">' + escHtml(summary || (elCount + ' element(s)')) + '</div>' +
        '</div>' +
        '<input type="text" class="r2s-input" data-sec-idx="' + i + '" value="' + escHtml(sec) + '" placeholder="Section label (optional)" />' +
        '<div class="r2s-row" style="gap:6px;">' +
          '<button type="button" class="r2s-btn is-sm" data-move-up="' + i + '"' + (i === 0 ? ' disabled' : '') + '>&uarr; Up</button>' +
          '<button type="button" class="r2s-btn is-sm" data-move-dn="' + i + '"' + (i === slides.length - 1 ? ' disabled' : '') + '>&darr; Down</button>' +
          '<button type="button" class="r2s-btn is-sm" data-dup="' + i + '">Duplicate</button>' +
          '<button type="button" class="r2s-btn is-sm' + (sl.hidden ? ' is-primary' : '') + '" data-hide="' + i + '">' + (sl.hidden ? 'Show' : 'Hide') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      '<div class="r2s-row" style="justify-content:space-between;margin-bottom:10px;">' +
        '<div style="font-size:13px;color:#475569;font-weight:600;">' + slides.length + ' slide(s) &bull; Tap a thumbnail to select</div>' +
        '<button type="button" id="' + PREFIX + 'sortRefresh" class="r2s-btn is-sm">Refresh</button>' +
      '</div>' +
      '<div class="r2s-sorter-grid" id="' + PREFIX + 'sortGrid">' + cards + '</div>';

    byId('sortRefresh').addEventListener('click', renderSorterTab);
    const grid = byId('sortGrid');
    grid.addEventListener('click', (e) => {
      const jump = e.target.closest('[data-jump]');
      if (jump) { jumpToSlide(Number(jump.getAttribute('data-jump'))); return; }
      const up = e.target.closest('[data-move-up]');
      if (up) { const i = Number(up.getAttribute('data-move-up')); moveSlide(i, i - 1); return; }
      const dn = e.target.closest('[data-move-dn]');
      if (dn) { const i = Number(dn.getAttribute('data-move-dn')); moveSlide(i, i + 1); return; }
      const dup = e.target.closest('[data-dup]');
      if (dup) { duplicateSlide(Number(dup.getAttribute('data-dup'))); return; }
      const hd = e.target.closest('[data-hide]');
      if (hd) { toggleHideSlide(Number(hd.getAttribute('data-hide'))); return; }
    });
    grid.addEventListener('change', (e) => {
      const secInp = e.target.closest('[data-sec-idx]');
      if (!secInp) return;
      setSlideSection(Number(secInp.getAttribute('data-sec-idx')), secInp.value);
    });
  }

  function renderRehearseTab() {
    const body = byId('body');
    if (!body) return;
    const slides = getSlides();
    if (!slides.length) {
      body.innerHTML = '<div class="r2s-card"><p style="margin:0;color:#475569;">No slides available to rehearse.</p></div>';
      return;
    }
    const r = state.rehearse;
    r.slideIdx = Math.max(0, Math.min(r.slideIdx, slides.length - 1));
    const sl = slides[r.slideIdx];
    const saved = loadSavedTimings();
    const curSum = getTimingsSummary();

    const rowsHtml = curSum.slides.map((it) => {
      const cls = it.overBudget ? 'is-danger' : it.ms > 0 ? 'is-ok' : '';
      return '<tr>' +
        '<td>' + (it.index + 1) + (it.hidden ? ' <span class="r2s-badge is-warn">SKIP</span>' : '') + '</td>' +
        '<td>' + escHtml(it.title) + '</td>' +
        '<td><strong>' + formatDuration(it.ms) + '</strong></td>' +
        '<td><span class="r2s-badge ' + cls + '">' + (it.overBudget ? 'Over' : it.ms > 0 ? 'OK' : 'Pending') + '</span></td>' +
      '</tr>';
    }).join('');

    body.innerHTML =
      '<div class="r2s-grid-sa">' +
        '<div class="r2s-card">' +
          '<div class="r2s-row" style="justify-content:space-between;">' +
            '<span class="r2s-label">Slide ' + (r.slideIdx + 1) + ' of ' + slides.length + '</span>' +
            '<span id="' + PREFIX + 'rehStatusBadge" class="r2s-badge is-ok">ON PACE</span>' +
          '</div>' +
          '<div style="font-size:18px;font-weight:700;color:#0f172a;">' + escHtml(slideTitleOf(sl, r.slideIdx)) + '</div>' +
          '<div style="font-size:13px;color:#475569;min-height:44px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;">' +
            escHtml(sl.notes || slideTextSummary(sl) || 'No speaker notes on this slide.') +
          '</div>' +
          '<div id="' + PREFIX + 'rehClock" class="r2s-clock">' + formatDuration((r.recordedMs[r.slideIdx] || 0) + r.slideElapsedMs) + '</div>' +
          '<div class="r2s-progress-track"><div id="' + PREFIX + 'rehProgressBar" class="r2s-progress-fill"></div></div>' +
          '<div id="' + PREFIX + 'rehTotalReadout" style="font-size:13px;color:#475569;font-weight:600;"></div>' +
          '<div class="r2s-row">' +
            '<button type="button" id="' + PREFIX + 'rehToggleBtn" class="r2s-btn ' + (r.running ? 'is-danger' : 'is-success') + '">' + (r.running ? 'Pause' : 'Start Timer') + '</button>' +
            '<button type="button" id="' + PREFIX + 'rehPrevBtn" class="r2s-btn"' + (r.slideIdx === 0 ? ' disabled' : '') + '>&larr; Prev</button>' +
            '<button type="button" id="' + PREFIX + 'rehNextBtn" class="r2s-btn"' + (r.slideIdx === slides.length - 1 ? ' disabled' : '') + '>Next &rarr;</button>' +
          '</div>' +
          '<div class="r2s-row">' +
            '<label class="r2s-label" for="' + PREFIX + 'rehBudget">Budget / Slide (sec)</label>' +
            '<input id="' + PREFIX + 'rehBudget" type="number" min="5" max="1800" step="5" class="r2s-input" style="width:96px;" value="' + escHtml(r.budgetPerSlideSec) + '" />' +
            '<button type="button" id="' + PREFIX + 'rehSaveBtn" class="r2s-btn is-primary">Save Summary</button>' +
            '<button type="button" id="' + PREFIX + 'rehResetBtn" class="r2s-btn">Reset All</button>' +
          '</div>' +
        '</div>' +

        '<div class="r2s-card">' +
          '<div class="r2s-row" style="justify-content:space-between;">' +
            '<span class="r2s-label">Pacing Summary</span>' +
            (saved ? '<span class="r2s-badge is-sec">Saved ' + escHtml(String(saved.savedAt || '').slice(11, 19)) + '</span>' : '<span class="r2s-badge">Unsaved</span>') +
          '</div>' +
          '<div style="overflow:auto;max-height:360px;">' +
            '<table class="r2s-table">' +
              '<thead><tr><th>#</th><th>Slide</th><th>Time</th><th>Pace</th></tr></thead>' +
              '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>';

    updateRehearseLiveReadout();

    byId('rehToggleBtn').addEventListener('click', () => {
      if (r.running) stopRehearseTimer();
      else startRehearseTimer();
      renderRehearseTab();
    });
    byId('rehPrevBtn').addEventListener('click', () => {
      const wasRunning = r.running;
      stopRehearseTimer();
      commitCurrentRehearseSlide();
      r.slideIdx = Math.max(0, r.slideIdx - 1);
      jumpToSlideSilent(r.slideIdx);
      if (wasRunning) startRehearseTimer();
      renderRehearseTab();
    });
    byId('rehNextBtn').addEventListener('click', () => {
      const wasRunning = r.running;
      stopRehearseTimer();
      commitCurrentRehearseSlide();
      r.slideIdx = Math.min(slides.length - 1, r.slideIdx + 1);
      jumpToSlideSilent(r.slideIdx);
      if (wasRunning) startRehearseTimer();
      renderRehearseTab();
    });
    byId('rehBudget').addEventListener('change', (e) => {
      r.budgetPerSlideSec = Math.max(5, Math.min(1800, Number(e.target.value) || 60));
      updateRehearseLiveReadout();
    });
    byId('rehSaveBtn').addEventListener('click', saveRehearseSession);
    byId('rehResetBtn').addEventListener('click', () => {
      stopRehearseTimer();
      r.slideElapsedMs = 0;
      r.recordedMs = {};
      r.slideIdx = 0;
      renderRehearseTab();
      showToast('Rehearsal timers reset.', 'ok');
    });
  }

  function jumpToSlideSilent(idx) {
    const st = getS7State();
    if (st) st.activeSlideIdx = idx;
    const s7 = getS7();
    if (s7 && typeof s7.renderAll === 'function') s7.renderAll();
  }

  function renderHandoutTab() {
    const body = byId('body');
    if (!body) return;
    const slides = getSlides();
    const visibleCount = slides.filter((s) => !s.hidden).length;
    const h = state.handout;
    const count = h.skipHidden ? visibleCount : slides.length;
    const pageEstimate = count ? Math.ceil(count / h.slidesPerPage) : 0;

    body.innerHTML =
      '<div class="r2s-card" style="max-width:680px;">' +
        '<div class="r2s-row" style="justify-content:space-between;">' +
          '<span class="r2s-label">Multi-Slide Handout PDF Exporter</span>' +
          '<span class="r2s-badge is-sec">' + count + ' slide(s) &rarr; ' + pageEstimate + ' PDF page(s)</span>' +
        '</div>' +

        '<div class="r2s-row">' +
          '<label class="r2s-label" for="' + PREFIX + 'hoLayout" style="min-width:130px;">Slides per Page</label>' +
          '<select id="' + PREFIX + 'hoLayout" class="r2s-select">' +
            '<option value="2"' + (h.slidesPerPage === 2 ? ' selected' : '') + '>2 slides / page</option>' +
            '<option value="3"' + (h.slidesPerPage === 3 ? ' selected' : '') + '>3 slides / page (with note lines)</option>' +
            '<option value="4"' + (h.slidesPerPage === 4 ? ' selected' : '') + '>4 slides / page</option>' +
            '<option value="6"' + (h.slidesPerPage === 6 ? ' selected' : '') + '>6 slides / page</option>' +
          '</select>' +
        '</div>' +

        '<div class="r2s-row">' +
          '<label class="r2s-label" for="' + PREFIX + 'hoOrient" style="min-width:130px;">Orientation</label>' +
          '<select id="' + PREFIX + 'hoOrient" class="r2s-select">' +
            '<option value="portrait"' + (h.orientation === 'portrait' ? ' selected' : '') + '>Portrait (A4)</option>' +
            '<option value="landscape"' + (h.orientation === 'landscape' ? ' selected' : '') + '>Landscape (A4)</option>' +
          '</select>' +
        '</div>' +

        '<label class="r2s-row" style="min-height:40px;cursor:pointer;">' +
          '<input id="' + PREFIX + 'hoSkipHidden" type="checkbox"' + (h.skipHidden ? ' checked' : '') + ' style="width:18px;height:18px;" />' +
          '<span style="font-size:13px;">Skip hidden slides (' + (slides.length - visibleCount) + ' currently hidden)</span>' +
        '</label>' +
        '<label class="r2s-row" style="min-height:40px;cursor:pointer;">' +
          '<input id="' + PREFIX + 'hoNums" type="checkbox"' + (h.includeSlideNumbers ? ' checked' : '') + ' style="width:18px;height:18px;" />' +
          '<span style="font-size:13px;">Include slide number badges</span>' +
        '</label>' +
        '<label class="r2s-row" style="min-height:40px;cursor:pointer;">' +
          '<input id="' + PREFIX + 'hoHF" type="checkbox"' + (h.includeHeaderFooter ? ' checked' : '') + ' style="width:18px;height:18px;" />' +
          '<span style="font-size:13px;">Include deck header &amp; page footer</span>' +
        '</label>' +
        '<label class="r2s-row" style="min-height:40px;cursor:pointer;">' +
          '<input id="' + PREFIX + 'hoNoteLines" type="checkbox"' + (h.includeNoteLines ? ' checked' : '') + ' style="width:18px;height:18px;" />' +
          '<span style="font-size:13px;">Include ruled note lines (3 slides/page mode)</span>' +
        '</label>' +

        '<div class="r2s-row" style="margin-top:6px;">' +
          '<button type="button" id="' + PREFIX + 'hoExportBtn" class="r2s-btn is-primary">Export Handout PDF</button>' +
          '<span style="font-size:12px;color:#64748b;">Powered by PDFLib + SDSExport</span>' +
        '</div>' +
      '</div>';

    byId('hoLayout').addEventListener('change', (e) => {
      h.slidesPerPage = Number(e.target.value) || 3;
      if (h.slidesPerPage === 3) h.orientation = 'portrait';
      renderHandoutTab();
    });
    byId('hoOrient').addEventListener('change', (e) => { h.orientation = e.target.value; });
    byId('hoSkipHidden').addEventListener('change', (e) => { h.skipHidden = !!e.target.checked; renderHandoutTab(); });
    byId('hoNums').addEventListener('change', (e) => { h.includeSlideNumbers = !!e.target.checked; });
    byId('hoHF').addEventListener('change', (e) => { h.includeHeaderFooter = !!e.target.checked; });
    byId('hoNoteLines').addEventListener('change', (e) => { h.includeNoteLines = !!e.target.checked; });
    byId('hoExportBtn').addEventListener('click', () => {
      exportHandoutPDF().catch((err) => {
        showToast('Export failed: ' + (err && err.message ? err.message : 'unknown error'), 'error');
      });
    });
  }

  function renderActiveTab() {
    updateActiveTabButtons();
    if (state.activeTab === 'sorter') renderSorterTab();
    else if (state.activeTab === 'rehearse') renderRehearseTab();
    else if (state.activeTab === 'handout') renderHandoutTab();
    else renderSmartArtTab();
  }

  function switchTab(tab) {
    const allowed = ['smartart', 'sorter', 'rehearse', 'handout'];
    const nextTab = allowed.includes(tab) ? tab : 'smartart';
    if (state.activeTab === 'rehearse' && nextTab !== 'rehearse') {
      stopRehearseTimer();
    }
    state.activeTab = nextTab;
    renderActiveTab();
  }

  function open(tab) {
    const overlay = ensureModal();
    if (tab) {
      const allowed = ['smartart', 'sorter', 'rehearse', 'handout'];
      if (allowed.includes(tab)) state.activeTab = tab;
    }
    state.isOpen = true;
    overlay.classList.remove('is-hidden');
    renderActiveTab();
    return true;
  }

  function close() {
    stopRehearseTimer();
    const overlay = byId('overlay');
    if (overlay) overlay.classList.add('is-hidden');
    state.isOpen = false;
  }

  // ---------- Command Bus Registration ----------
  function registerCommands() {
    if (!window.SDSCmd || typeof window.SDSCmd.registerMany !== 'function') return false;
    window.SDSCmd.registerMany([
      {
        id: 'slide.r2.smartart',
        module: 'slide',
        category: 'Slides',
        label: 'Slides: SmartArt & Flowchart Generator',
        keywords: 'smartart flowchart diagram svg process org chart cycle pyramid venn matrix timeline swot',
        run: () => open('smartart')
      },
      {
        id: 'slide.r2.sorter',
        module: 'slide',
        category: 'Slides',
        label: 'Slides: Touch-Friendly Visual Slide Sorter',
        keywords: 'slide sorter reorder move duplicate hide skip section',
        run: () => open('sorter')
      },
      {
        id: 'slide.r2.rehearse',
        module: 'slide',
        category: 'Slides',
        label: 'Slides: Rehearse Timings Coach',
        keywords: 'rehearse timings stopwatch pacing coach budget',
        run: () => open('rehearse')
      },
      {
        id: 'slide.r2.handout',
        module: 'slide',
        category: 'Slides',
        label: 'Slides: Export Multi-Slide Handout PDF',
        keywords: 'handout pdf export 2 3 4 6 slides per page note lines',
        run: () => open('handout')
      }
    ]);
    return true;
  }

  function init() {
    registerCommands();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  // Public API
  window.__sdsR2SlideSmartArt = {
    __loaded: true,
    version: VERSION,
    open,
    close,
    switchTab,
    generateSmartArtSVG,
    insertSmartArtToSlide,
    downloadSmartArtSvg,
    getTimingsSummary,
    exportHandoutPDF,
    registerCommands
  };
})();
;

/* === Wave 3 Final-Mile Parity Upgrade (v9.0-r6): r3_03_slide_master_transitions_notes.js === */
;
/* === SDS PDF Studio v9.0-r6 — r3_03_slide_master_transitions_notes.js ===
 * Wave 3 Feature Pack #3:
 *   1. Slide Master & Brand Kit Manager
 *   2. Slide Transitions & Element Animation Choreographer
 *   3. Presenter View & Speaker Notes Teleprompter (100dvh, no drawing tools)
 *
 * Self-contained IIFE module integrating with window.__sdsV6S7 and window.SDSCmd.
 * All DOM IDs and CSS classes are strictly prefixed with r3SMas_.
 * Zero alert/confirm/prompt, zero backdrop-blur, zero unescaped innerHTML.
 */
(function () {
  'use strict';

  if (window.__sdsR3SlideMaster && window.__sdsR3SlideMaster.__loaded) return;

  var PREFIX = 'r3SMas_';
  var VERSION = 'v9.0-r6-wave3';
  var Z_MODAL = 98500;
  var Z_PRESENTER = 99200;
  var STAGE_W = 1280;
  var STAGE_H = 720;

  var FONT_OPTIONS = [
    { label: 'Inter (Sans)', value: 'Inter, system-ui, sans-serif' },
    { label: 'System UI', value: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif' },
    { label: 'Georgia (Serif)', value: 'Georgia, Cambria, serif' },
    { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
    { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
    { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
    { label: 'Courier New (Mono)', value: '"Courier New", Courier, monospace' }
  ];

  var TRANSITION_TYPES = [
    { id: 'none', label: 'None' },
    { id: 'fade', label: 'Fade' },
    { id: 'push-left', label: 'Push Left' },
    { id: 'push-right', label: 'Push Right' },
    { id: 'push-up', label: 'Push Up' },
    { id: 'push-down', label: 'Push Down' },
    { id: 'wipe-left', label: 'Wipe Left' },
    { id: 'wipe-right', label: 'Wipe Right' }
  ];

  var ENTRANCE_EFFECTS = [
    { id: 'none', label: 'None' },
    { id: 'fade', label: 'Fade In' },
    { id: 'slide-up', label: 'Slide Up' },
    { id: 'zoom-in', label: 'Zoom In' }
  ];

  var BRAND_PRESETS = [
    {
      name: 'Cobalt Clean',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      bgColor: '#ffffff',
      accentColor: '#2563eb'
    },
    {
      name: 'Slate Dark',
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
      bgColor: '#0f172a',
      accentColor: '#818cf8'
    },
    {
      name: 'Warm Ivory',
      titleFont: 'Georgia, Cambria, serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      bgColor: '#fdfbf7',
      accentColor: '#b45309'
    },
    {
      name: 'Academic Blue',
      titleFont: 'Georgia, Cambria, serif',
      bodyFont: 'Verdana, Geneva, sans-serif',
      bgColor: '#f0f7ff',
      accentColor: '#0284c7'
    },
    {
      name: 'Emerald Studio',
      titleFont: '"Trebuchet MS", Helvetica, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      bgColor: '#f0fdf4',
      accentColor: '#059669'
    }
  ];

  var state = {
    activeTab: 'master',
    master: {
      titleFont: 'Inter, system-ui, sans-serif',
      bodyFont: 'Inter, system-ui, sans-serif',
      bgColor: '#ffffff',
      accentColor: '#2563eb',
      footerText: '',
      showSlideNumber: true
    },
    transitionDraft: {
      type: 'fade',
      durationMs: 450
    },
    presenter: {
      open: false,
      slideIndex: 0,
      elapsedSec: 0,
      countdownTotalMin: 10,
      countdownRemainSec: 600,
      countdownEnabled: false,
      timerRunning: false,
      timerId: null,
      notesFontSize: 22,
      autoScrollSpeed: 0,
      scrollRafId: null,
      scrollAccum: 0,
      lastFrameTs: 0,
      pausedByVisibility: false
    },
    previewTimerId: null
  };

  var refs = {
    style: null,
    overlay: null,
    modal: null,
    body: null,
    toast: null,
    presenterOverlay: null,
    tabButtons: {}
  };

  var toastTimer = null;

  /* ---------------- Safe Utilities ---------------- */
  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = attrs[k];
        if (v === undefined || v === null) continue;
        if (k === 'text') {
          node.textContent = String(v);
        } else if (k === 'id') {
          node.id = v;
        } else if (k === 'value') {
          node.value = String(v);
        } else if (k === 'checked') {
          node.checked = Boolean(v);
        } else if (k === 'disabled') {
          node.disabled = Boolean(v);
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    return node;
  }

  function clearNode(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function clamp(num, min, max, fallback) {
    var n = Number(num);
    if (!isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function normalizeHex(hex, fallback) {
    var s = String(hex || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) {
      return (
        '#' +
        s.charAt(1) + s.charAt(1) +
        s.charAt(2) + s.charAt(2) +
        s.charAt(3) + s.charAt(3)
      ).toLowerCase();
    }
    return fallback || '#ffffff';
  }

  function isDarkColor(hex) {
    var h = normalizeHex(hex, '#ffffff').slice(1);
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    var luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luma < 0.52;
  }

  function formatClock(totalSeconds) {
    var sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    var mm = m < 10 ? '0' + m : String(m);
    var ss = s < 10 ? '0' + s : String(s);
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function makeElementId(tag) {
    return PREFIX + 'el_' + (tag || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function normalizeTransitionType(type) {
    var raw = String(type || 'none').toLowerCase().trim();
    if (raw === 'slideleft' || raw === 'slide_left' || raw === 'slide left' || raw === 'slide-left') {
      return 'push-left';
    }
    if (raw === 'none' || raw === 'fade' || raw === 'push-left' || raw === 'push-right' || raw === 'push-up' || raw === 'push-down' || raw === 'wipe-left' || raw === 'wipe-right') {
      return raw;
    }
    return 'none';
  }

  function getTransitionLabel(typeId) {
    var norm = normalizeTransitionType(typeId);
    for (var i = 0; i < TRANSITION_TYPES.length; i++) {
      if (TRANSITION_TYPES[i].id === norm) return TRANSITION_TYPES[i].label;
    }
    return 'None';
  }

  function showToast(message, kind) {
    if (!refs.toast) return;
    refs.toast.textContent = String(message || '');
    refs.toast.className = PREFIX + 'toast ' + PREFIX + 'is_visible' +
      (kind === 'error' ? ' ' + PREFIX + 'toast_err' : kind === 'warn' ? ' ' + PREFIX + 'toast_warn' : ' ' + PREFIX + 'toast_ok');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (refs.toast) refs.toast.className = PREFIX + 'toast';
    }, 3200);
  }

  /* ---------------- Host Integration (__sdsV6S7) ---------------- */
  function getS7() {
    return window.__sdsV6S7 || null;
  }

  function getDeck() {
    var s7 = getS7();
    if (!s7 || typeof s7.activeDeck !== 'function') return null;
    try {
      return s7.activeDeck() || null;
    } catch (_) {
      return null;
    }
  }

  function getSlides() {
    var deck = getDeck();
    return deck && Array.isArray(deck.slides) ? deck.slides : [];
  }

  function getActiveSlide() {
    var s7 = getS7();
    if (s7 && typeof s7.activeSlide === 'function') {
      try {
        var sl = s7.activeSlide();
        if (sl) return sl;
      } catch (_) {}
    }
    var slides = getSlides();
    return slides.length ? slides[0] : null;
  }

  function getActiveSlideIndex() {
    var slides = getSlides();
    if (!slides.length) return -1;
    var active = getActiveSlide();
    if (active) {
      var idx = slides.indexOf(active);
      if (idx >= 0) return idx;
      if (active.id) {
        for (var i = 0; i < slides.length; i++) {
          if (slides[i] && slides[i].id === active.id) return i;
        }
      }
    }
    var s7 = getS7();
    if (s7 && typeof s7.getState === 'function') {
      try {
        var st = s7.getState();
        var idxVal = typeof st.activeSlideIdx === 'number' ? st.activeSlideIdx : st.activeSlideIndex;
        if (st && typeof idxVal === 'number' && idxVal >= 0 && idxVal < slides.length) {
          return idxVal;
        }
      } catch (_) {}
    }
    return 0;
  }

  function recordUndo() {
    var s7 = getS7();
    if (s7 && typeof s7.pushUndo === 'function') {
      try { s7.pushUndo(); } catch (_) {}
    }
    if (s7 && s7.core && typeof s7.core.pushUndo === 'function') {
      try { s7.core.pushUndo(); } catch (_) {}
    }
  }

  function syncAndRender() {
    var s7 = getS7();
    if (!s7) return;
    try {
      if (typeof s7.renderAll === 'function') s7.renderAll();
    } catch (_) {}
    try {
      if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
    } catch (_) {}
  }

  function syncMasterStateFromDeck() {
    var deck = getDeck();
    if (!deck) return;
    if (deck.master && typeof deck.master === 'object') {
      state.master.titleFont = deck.master.titleFont || state.master.titleFont;
      state.master.bodyFont = deck.master.bodyFont || state.master.bodyFont;
      state.master.bgColor = normalizeHex(deck.master.bgColor, state.master.bgColor);
      state.master.accentColor = normalizeHex(deck.master.accentColor, state.master.accentColor);
      state.master.footerText = typeof deck.master.footerText === 'string' ? deck.master.footerText : state.master.footerText;
      state.master.showSlideNumber = typeof deck.master.showSlideNumber === 'boolean' ? deck.master.showSlideNumber : state.master.showSlideNumber;
    } else if (deck.slides && deck.slides[0] && deck.slides[0].bg) {
      state.master.bgColor = normalizeHex(deck.slides[0].bg, state.master.bgColor);
    }
  }

  function syncTransitionStateFromSlide() {
    var slide = getActiveSlide();
    if (!slide) return;
    if (slide.transition && typeof slide.transition === 'object') {
      state.transitionDraft.type = normalizeTransitionType(slide.transition.type);
      var rawDur = slide.transition.duration != null ? slide.transition.duration : slide.transition.durationMs;
      state.transitionDraft.durationMs = clamp(rawDur, 200, 1200, 450);
    } else {
      state.transitionDraft.type = 'fade';
      state.transitionDraft.durationMs = 450;
    }
  }

  function ensureElementAnimationMeta(slide) {
    if (!slide || !Array.isArray(slide.elements)) return [];
    var els = slide.elements;
    for (var i = 0; i < els.length; i++) {
      var item = els[i];
      if (!item || typeof item !== 'object') continue;
      if (!item.anim || typeof item.anim !== 'object') {
        item.anim = {
          order: i + 1,
          delayMs: i * 150,
          effect: 'fade'
        };
      } else {
        item.anim.order = clamp(item.anim.order, 1, 999, i + 1);
        item.anim.delayMs = clamp(item.anim.delayMs, 0, 10000, i * 150);
        if (!item.anim.effect) item.anim.effect = 'fade';
      }
    }
    return els;
  }

  /* ---------------- Core API: applyMasterToDeck ---------------- */
  function applyMasterToDeck(cfg) {
    var merged = {
      titleFont: (cfg && cfg.titleFont) ? String(cfg.titleFont) : state.master.titleFont,
      bodyFont: (cfg && cfg.bodyFont) ? String(cfg.bodyFont) : state.master.bodyFont,
      bgColor: normalizeHex(cfg && cfg.bgColor !== undefined ? cfg.bgColor : state.master.bgColor, '#ffffff'),
      accentColor: normalizeHex(cfg && cfg.accentColor !== undefined ? cfg.accentColor : state.master.accentColor, '#2563eb'),
      footerText: (cfg && cfg.footerText !== undefined) ? String(cfg.footerText) : state.master.footerText,
      showSlideNumber: (cfg && typeof cfg.showSlideNumber === 'boolean') ? cfg.showSlideNumber : Boolean(state.master.showSlideNumber)
    };
    state.master = merged;

    var deck = getDeck();
    if (!deck || !Array.isArray(deck.slides)) {
      return { ok: false, reason: 'no_deck', updatedSlides: 0, master: Object.assign({}, merged) };
    }

    recordUndo();
    deck.master = Object.assign({}, merged);

    var dark = isDarkColor(merged.bgColor);
    var titleInk = dark ? '#f8fafc' : '#0f172a';
    var bodyInk = dark ? '#cbd5e1' : '#334155';
    var mutedInk = dark ? '#94a3b8' : '#64748b';
    var slides = deck.slides;
    var updated = 0;

    for (var i = 0; i < slides.length; i++) {
      var slide = slides[i];
      if (!slide || typeof slide !== 'object') continue;
      slide.bg = merged.bgColor;
      if (!Array.isArray(slide.elements)) slide.elements = [];

      var footerEl = null;
      var numEl = null;

      for (var j = 0; j < slide.elements.length; j++) {
        var node = slide.elements[j];
        if (!node || typeof node !== 'object') continue;

        if (node.role === 'footer' || node.masterTag === 'footer') {
          footerEl = node;
          continue;
        }
        if (node.role === 'slideNumber' || node.masterTag === 'slideNumber') {
          numEl = node;
          continue;
        }
        if (node.role === 'accent' || node.masterTag === 'accent') {
          if (node.type === 'shape') {
            node.fill = merged.accentColor;
          } else {
            node.color = merged.accentColor;
          }
          continue;
        }
        if (node.type === 'text') {
          if (node.role === 'title' || node.role === 'subtitle') {
            node.fontFamily = merged.titleFont;
            if (!node.customColorLocked) {
              node.color = node.role === 'title' ? titleInk : bodyInk;
            }
          } else {
            node.fontFamily = merged.bodyFont;
            if (!node.customColorLocked) {
              node.color = bodyInk;
            }
          }
        }
      }

      // Sync master footer element
      if (merged.footerText.trim()) {
        if (!footerEl) {
          footerEl = {
            id: makeElementId('ftr'),
            type: 'text',
            role: 'footer',
            masterTag: 'footer',
            x: 64,
            y: 676,
            w: 980,
            h: 30,
            rot: 0,
            text: merged.footerText,
            fontFamily: merged.bodyFont,
            fontSize: 15,
            bold: false,
            italic: false,
            underline: false,
            align: 'left',
            lineHeight: 1.2,
            color: mutedInk,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 0.9
          };
          slide.elements.push(footerEl);
        } else {
          footerEl.text = merged.footerText;
          footerEl.fontFamily = merged.bodyFont;
          footerEl.color = mutedInk;
        }
      } else if (footerEl) {
        slide.elements = slide.elements.filter(function (x) { return x !== footerEl; });
      }

      // Sync master slide number element
      if (merged.showSlideNumber) {
        if (!numEl) {
          numEl = {
            id: makeElementId('num'),
            type: 'text',
            role: 'slideNumber',
            masterTag: 'slideNumber',
            x: 1120,
            y: 676,
            w: 96,
            h: 30,
            rot: 0,
            text: String(i + 1) + ' / ' + String(slides.length),
            fontFamily: merged.bodyFont,
            fontSize: 15,
            bold: true,
            italic: false,
            underline: false,
            align: 'right',
            lineHeight: 1.2,
            color: merged.accentColor,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 0.95
          };
          slide.elements.push(numEl);
        } else {
          numEl.text = String(i + 1) + ' / ' + String(slides.length);
          numEl.fontFamily = merged.bodyFont;
          numEl.color = merged.accentColor;
        }
      } else if (numEl) {
        slide.elements = slide.elements.filter(function (x) { return x !== numEl; });
      }

      slide.masterAppliedAt = Date.now();
      updated++;
    }

    syncAndRender();
    return {
      ok: true,
      updatedSlides: updated,
      master: Object.assign({}, merged)
    };
  }

  /* ---------------- Styles (Solid, 100dvh, Zero backdrop-blur) ---------------- */
  function injectStyles() {
    if (refs.style && document.head.contains(refs.style)) return;
    var css = [
      '.' + PREFIX + 'overlay {',
      '  position: fixed; inset: 0; z-index: ' + Z_MODAL + ';',
      '  background: rgba(15, 23, 42, 0.92);',
      '  display: flex; align-items: center; justify-content: center;',
      '  padding: 12px; box-sizing: border-box;',
      '  font-family: Inter, system-ui, -apple-system, sans-serif;',
      '}',
      '.' + PREFIX + 'hidden { display: none !important; }',
      '.' + PREFIX + 'modal {',
      '  width: 100%; max-width: 980px;',
      '  max-height: calc(100dvh - 24px);',
      '  background: #f8fafc; color: #0f172a;',
      '  border: 1px solid #cbd5e1; border-radius: 14px;',
      '  display: flex; flex-direction: column; overflow: hidden;',
      '  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);',
      '}',
      '.' + PREFIX + 'header {',
      '  display: flex; align-items: center; justify-content: space-between;',
      '  gap: 10px; padding: 12px 16px;',
      '  background: #0f172a; color: #f8fafc;',
      '  border-bottom: 1px solid #1e293b;',
      '}',
      '.' + PREFIX + 'title_wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }',
      '.' + PREFIX + 'badge {',
      '  background: #2563eb; color: #ffffff; font-size: 11px; font-weight: 700;',
      '  padding: 3px 8px; border-radius: 999px; letter-spacing: 0.03em; flex-shrink: 0;',
      '}',
      '.' + PREFIX + 'title { font-size: 15px; font-weight: 700; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.' + PREFIX + 'close_btn {',
      '  min-width: 40px; min-height: 40px; border-radius: 8px;',
      '  border: 1px solid #334155; background: #1e293b; color: #f8fafc;',
      '  font-size: 18px; font-weight: 700; cursor: pointer;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '}',
      '.' + PREFIX + 'close_btn:hover { background: #334155; }',
      '.' + PREFIX + 'tabs {',
      '  display: flex; gap: 6px; padding: 10px 16px; background: #ffffff;',
      '  border-bottom: 1px solid #e2e8f0; overflow-x: auto;',
      '}',
      '.' + PREFIX + 'tab {',
      '  min-height: 40px; padding: 0 14px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #f1f5f9; color: #334155;',
      '  font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap;',
      '}',
      '.' + PREFIX + 'tab.' + PREFIX + 'active {',
      '  background: #2563eb; border-color: #1d4ed8; color: #ffffff;',
      '}',
      '.' + PREFIX + 'body {',
      '  flex: 1 1 auto; overflow-y: auto; padding: 16px;',
      '  display: flex; flex-direction: column; gap: 14px;',
      '}',
      '.' + PREFIX + 'grid2 {',
      '  display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); gap: 16px;',
      '}',
      '@media (max-width: 780px) { .' + PREFIX + 'grid2 { grid-template-columns: 1fr; } }',
      '.' + PREFIX + 'card {',
      '  background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;',
      '  padding: 14px; display: flex; flex-direction: column; gap: 12px;',
      '}',
      '.' + PREFIX + 'card_h { font-size: 13px; font-weight: 700; color: #0f172a; margin: 0; }',
      '.' + PREFIX + 'sub { font-size: 12px; color: #64748b; margin: 0; line-height: 1.45; }',
      '.' + PREFIX + 'field { display: flex; flex-direction: column; gap: 5px; }',
      '.' + PREFIX + 'label { font-size: 12px; font-weight: 600; color: #334155; }',
      '.' + PREFIX + 'select {',
      '  min-height: 40px; padding: 6px 10px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a;',
      '  font-size: 13px; max-width: 100%; box-sizing: border-box;',
      '}',
      '.' + PREFIX + 'input {',
      '  min-height: 40px; padding: 6px 10px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a;',
      '  font-size: 13px; box-sizing: border-box;',
      '}',
      '.' + PREFIX + 'color_row { display: flex; align-items: center; gap: 8px; }',
      '.' + PREFIX + 'color_swatch {',
      '  width: 44px; height: 40px; padding: 2px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #ffffff; cursor: pointer; flex-shrink: 0;',
      '}',
      '.' + PREFIX + 'color_row .' + PREFIX + 'input { flex: 1 1 auto; min-width: 0; font-family: monospace; }',
      '.' + PREFIX + 'row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.' + PREFIX + 'btn {',
      '  min-height: 40px; padding: 0 14px; border-radius: 8px;',
      '  border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a;',
      '  font-size: 13px; font-weight: 600; cursor: pointer;',
      '  display: inline-flex; align-items: center; justify-content: center; gap: 6px;',
      '}',
      '.' + PREFIX + 'btn:hover { background: #f1f5f9; }',
      '.' + PREFIX + 'btn:disabled { opacity: 0.45; cursor: not-allowed; }',
      '.' + PREFIX + 'btn_primary {',
      '  background: #2563eb; border-color: #1d4ed8; color: #ffffff;',
      '}',
      '.' + PREFIX + 'btn_primary:hover { background: #1d4ed8; }',
      '.' + PREFIX + 'btn_dark {',
      '  background: #0f172a; border-color: #0f172a; color: #f8fafc;',
      '}',
      '.' + PREFIX + 'btn_dark:hover { background: #1e293b; }',
      '.' + PREFIX + 'btn_sm { min-width: 40px; min-height: 40px; padding: 0 10px; font-size: 12px; }',
      '.' + PREFIX + 'chip {',
      '  min-height: 40px; padding: 0 10px; border-radius: 999px;',
      '  border: 1px solid #cbd5e1; background: #f8fafc; color: #1e293b;',
      '  font-size: 12px; font-weight: 600; cursor: pointer;',
      '  display: inline-flex; align-items: center; gap: 6px;',
      '}',
      '.' + PREFIX + 'dot { width: 12px; height: 12px; border-radius: 999px; border: 1px solid rgba(15,23,42,0.2); flex-shrink: 0; }',
      '.' + PREFIX + 'switch_row {',
      '  display: flex; align-items: center; justify-content: space-between;',
      '  gap: 10px; min-height: 40px; padding: 4px 10px;',
      '  border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;',
      '}',
      '.' + PREFIX + 'checkbox { width: 20px; height: 20px; cursor: pointer; accent-color: #2563eb; }',
      '.' + PREFIX + 'empty {',
      '  background: #fef3c7; border: 1px solid #f59e0b; color: #78350f;',
      '  border-radius: 10px; padding: 10px 12px; font-size: 12px; line-height: 1.45;',
      '}',
      '.' + PREFIX + 'stage_wrap {',
      '  background: #0f172a; border-radius: 10px; padding: 14px;',
      '  display: flex; align-items: center; justify-content: center;',
      '  overflow: hidden; min-height: 200px; perspective: 900px;',
      '}',
      '.' + PREFIX + 'stage_card {',
      '  width: 100%; aspect-ratio: 16 / 9; border-radius: 8px;',
      '  position: relative; overflow: hidden; box-sizing: border-box;',
      '  border: 1px solid rgba(15,23,42,0.18);',
      '  display: flex; flex-direction: column; justify-content: space-between;',
      '  padding: 6% 7%;',
      '}',
      '.' + PREFIX + 'stage_accent { width: 48px; height: 5px; border-radius: 3px; margin-bottom: 8px; }',
      '.' + PREFIX + 'stage_title { font-size: 18px; font-weight: 700; margin: 0 0 6px 0; line-height: 1.2; }',
      '.' + PREFIX + 'stage_body { font-size: 12px; margin: 0; line-height: 1.45; white-space: pre-line; }',
      '.' + PREFIX + 'stage_foot {',
      '  display: flex; align-items: center; justify-content: space-between;',
      '  font-size: 10px; gap: 8px; padding-top: 8px;',
      '}',
      '.' + PREFIX + 'anim_list { display: flex; flex-direction: column; gap: 8px; }',
      '.' + PREFIX + 'anim_item {',
      '  display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto auto; gap: 8px; align-items: center;',
      '  padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;',
      '}',
      '@media (max-width: 680px) {',
      '  .' + PREFIX + 'anim_item { grid-template-columns: 1fr 1fr; }',
      '}',
      '.' + PREFIX + 'order_pill {',
      '  width: 28px; height: 28px; border-radius: 999px;',
      '  background: #0f172a; color: #f8fafc; font-size: 12px; font-weight: 700;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '}',
      '.' + PREFIX + 'toast {',
      '  position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%) translateY(16px);',
      '  z-index: ' + (Z_PRESENTER + 50) + ';',
      '  background: #0f172a; color: #f8fafc; padding: 10px 16px; border-radius: 10px;',
      '  font-size: 13px; font-weight: 600; opacity: 0; pointer-events: none;',
      '  transition: opacity 0.2s ease, transform 0.2s ease; border: 1px solid #334155;',
      '}',
      '.' + PREFIX + 'toast.' + PREFIX + 'is_visible { opacity: 1; transform: translateX(-50%) translateY(0); }',
      '.' + PREFIX + 'toast_ok { background: #065f46; border-color: #10b981; }',
      '.' + PREFIX + 'toast_warn { background: #92400e; border-color: #f59e0b; }',
      '.' + PREFIX + 'toast_err { background: #991b1b; border-color: #ef4444; }',

      /* Transition Keyframes */
      '@keyframes ' + PREFIX + 'kf_fade { from { opacity: 0; } to { opacity: 1; } }',
      '@keyframes ' + PREFIX + 'kf_slide_left { from { opacity: 0.2; transform: translateX(65px); } to { opacity: 1; transform: translateX(0); } }',
      '@keyframes ' + PREFIX + 'kf_zoom { from { opacity: 0.15; transform: scale(0.72); } to { opacity: 1; transform: scale(1); } }',
      '@keyframes ' + PREFIX + 'kf_flip { from { opacity: 0.2; transform: rotateY(-78deg); } to { opacity: 1; transform: rotateY(0deg); } }',
      '@keyframes ' + PREFIX + 'kf_el_fade { from { opacity: 0; } to { opacity: 1; } }',
      '@keyframes ' + PREFIX + 'kf_el_slide_up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }',
      '@keyframes ' + PREFIX + 'kf_el_zoom_in { from { opacity: 0; transform: scale(0.86); } to { opacity: 1; transform: scale(1); } }',

      '.' + PREFIX + 'tr_fade { animation-name: ' + PREFIX + 'kf_fade; animation-timing-function: ease; animation-fill-mode: both; }',
      '.' + PREFIX + 'tr_slide-left { animation-name: ' + PREFIX + 'kf_slide_left; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); animation-fill-mode: both; }',
      '.' + PREFIX + 'tr_zoom { animation-name: ' + PREFIX + 'kf_zoom; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); animation-fill-mode: both; }',
      '.' + PREFIX + 'tr_flip { animation-name: ' + PREFIX + 'kf_flip; animation-timing-function: ease-out; animation-fill-mode: both; }',

      /* Full-Viewport Presenter Console (100dvh, solid dark, zero blur) */
      '.' + PREFIX + 'pres_overlay {',
      '  position: fixed; inset: 0; z-index: ' + Z_PRESENTER + ';',
      '  height: 100dvh; max-height: 100dvh;',
      '  background: #020617; color: #f8fafc;',
      '  display: flex; flex-direction: column; overflow: hidden;',
      '  font-family: Inter, system-ui, -apple-system, sans-serif;',
      '}',
      '.' + PREFIX + 'pres_bar {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
      '  padding: 10px 14px; background: #0f172a; border-bottom: 1px solid #1e293b;',
      '  flex-wrap: wrap;',
      '}',
      '.' + PREFIX + 'pres_timers { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
      '.' + PREFIX + 'timer_box {',
      '  background: #1e293b; border: 1px solid #334155; border-radius: 8px;',
      '  padding: 4px 10px; min-height: 40px;',
      '  display: inline-flex; align-items: center; gap: 8px;',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.' + PREFIX + 'timer_lbl { font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; }',
      '.' + PREFIX + 'timer_val { font-size: 18px; font-weight: 700; color: #f8fafc; }',
      '.' + PREFIX + 'timer_warn { color: #fbbf24; }',
      '.' + PREFIX + 'timer_over { color: #f87171; }',
      '.' + PREFIX + 'pres_main {',
      '  flex: 1 1 auto; min-height: 0; overflow: hidden;',
      '  display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.95fr); gap: 14px;',
      '  padding: 14px;',
      '}',
      '@media (max-width: 860px) {',
      '  .' + PREFIX + 'pres_main { grid-template-columns: 1fr; overflow-y: auto; }',
      '}',
      '.' + PREFIX + 'pres_left { display: flex; flex-direction: column; gap: 12px; min-height: 0; }',
      '.' + PREFIX + 'pres_pane_lbl { font-size: 11px; font-weight: 700; color: #94a3b8; letter-spacing: 0.06em; text-transform: uppercase; }',
      '.' + PREFIX + 'pres_slide_frame {',
      '  width: 100%; aspect-ratio: 16 / 9; border-radius: 10px; overflow: hidden;',
      '  border: 2px solid #334155; position: relative; background: #0f172a;',
      '}',
      '.' + PREFIX + 'pres_next_row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; max-width: 340px; }',
      '.' + PREFIX + 'pres_right {',
      '  display: flex; flex-direction: column; gap: 10px; min-height: 0;',
      '  background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 12px;',
      '}',
      '.' + PREFIX + 'notes_controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.' + PREFIX + 'notes_scroller {',
      '  flex: 1 1 auto; min-height: 140px; overflow-y: auto;',
      '  background: #020617; border: 1px solid #334155; border-radius: 10px; padding: 14px;',
      '}',
      '.' + PREFIX + 'notes_text {',
      '  width: 100%; min-height: 100%; border: 0; outline: none; resize: none;',
      '  background: transparent; color: #f8fafc; line-height: 1.55;',
      '  font-family: Inter, system-ui, sans-serif; box-sizing: border-box;',
      '}',
      '.' + PREFIX + 'pres_footer {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
      '  padding: 10px 14px; background: #0f172a; border-top: 1px solid #1e293b;',
      '}',
      '.' + PREFIX + 'pres_nav_btn {',
      '  min-width: 112px; min-height: 44px; border-radius: 10px;',
      '  border: 1px solid #334155; background: #1e293b; color: #f8fafc;',
      '  font-size: 14px; font-weight: 700; cursor: pointer;',
      '}',
      '.' + PREFIX + 'pres_nav_btn:hover:not(:disabled) { background: #2563eb; border-color: #3b82f6; }',
      '.' + PREFIX + 'pres_nav_btn:disabled { opacity: 0.4; cursor: not-allowed; }',
      '.' + PREFIX + 'pres_counter { font-size: 14px; font-weight: 700; color: #cbd5e1; font-variant-numeric: tabular-nums; }',

      /* Touch-safe input sizing (16px avoids iOS zoom) */
      '@media (pointer: coarse) {',
      '  .' + PREFIX + 'input { font-size: 16px; min-height: 44px; }',
      '  .' + PREFIX + 'notes_text { font-size: max(16px, var(--r3-note-size, 22px)); }',
      '  .' + PREFIX + 'select { min-height: 44px; font-size: 14px; }',
      '  .' + PREFIX + 'btn, .' + PREFIX + 'tab, .' + PREFIX + 'close_btn, .' + PREFIX + 'chip { min-height: 44px; }',
      '}'
    ].join('\n');

    var style = document.createElement('style');
    style.id = PREFIX + 'styles';
    style.textContent = css;
    document.head.appendChild(style);
    refs.style = style;
  }

  /* ---------------- Slide Surface Renderer (Safe DOM Only) ---------------- */
  function buildSlidePreviewCard(slide, slideIdx, totalCount, opts) {
    var options = opts || {};
    var bg = (slide && slide.bg) ? normalizeHex(slide.bg, state.master.bgColor) : state.master.bgColor;
    var dark = isDarkColor(bg);
    var titleInk = dark ? '#f8fafc' : '#0f172a';
    var bodyInk = dark ? '#cbd5e1' : '#334155';
    var mutedInk = dark ? '#94a3b8' : '#64748b';
    var accent = options.accentColor || state.master.accentColor;

    var card = el('div', PREFIX + 'pres_slide_frame');
    card.style.background = bg;

    if (!slide) {
      card.style.display = 'flex';
      card.style.alignItems = 'center';
      card.style.justifyContent = 'center';
      card.style.background = '#0f172a';
      var emptyMsg = el('div', '', { text: options.emptyLabel || 'No Slide' });
      emptyMsg.style.color = '#94a3b8';
      emptyMsg.style.fontSize = '13px';
      emptyMsg.style.fontWeight = '600';
      card.appendChild(emptyMsg);
      return card;
    }

    var els = Array.isArray(slide.elements) ? slide.elements : [];
    if (!els.length) {
      card.style.display = 'flex';
      card.style.alignItems = 'center';
      card.style.justifyContent = 'center';
      var blankMsg = el('div', '', { text: 'Blank Slide ' + (slideIdx + 1) });
      blankMsg.style.color = mutedInk;
      blankMsg.style.fontSize = '13px';
      blankMsg.style.fontWeight = '600';
      card.appendChild(blankMsg);
      return card;
    }

    for (var i = 0; i < els.length; i++) {
      var item = els[i];
      if (!item || typeof item !== 'object') continue;
      var box = el('div');
      box.style.position = 'absolute';
      box.style.left = ((clamp(item.x, -500, STAGE_W + 500, 0) / STAGE_W) * 100).toFixed(2) + '%';
      box.style.top = ((clamp(item.y, -500, STAGE_H + 500, 0) / STAGE_H) * 100).toFixed(2) + '%';
      box.style.width = ((clamp(item.w, 8, STAGE_W * 2, 240) / STAGE_W) * 100).toFixed(2) + '%';
      box.style.height = ((clamp(item.h, 4, STAGE_H * 2, 60) / STAGE_H) * 100).toFixed(2) + '%';
      box.style.boxSizing = 'border-box';
      box.style.overflow = 'hidden';
      box.style.opacity = String(clamp(item.opacity, 0.05, 1, 1));
      if (item.rot) box.style.transform = 'rotate(' + Number(item.rot) + 'deg)';

      if (item.type === 'shape') {
        box.style.background = item.fill && item.fill !== 'transparent' ? normalizeHex(item.fill, accent) : accent;
        if (item.shapeKind === 'circle' || item.shapeKind === 'ellipse') box.style.borderRadius = '999px';
        else box.style.borderRadius = '4px';
        if (item.stroke && item.stroke !== 'transparent') {
          box.style.border = '1px solid ' + normalizeHex(item.stroke, mutedInk);
        }
      } else if (item.type === 'image' && item.src && /^data:image\//.test(String(item.src))) {
        var img = document.createElement('img');
        img.src = String(item.src);
        img.alt = item.alt || 'Slide image';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        box.appendChild(img);
      } else if (item.type === 'table' && Array.isArray(item.rows)) {
        box.style.display = 'flex';
        box.style.flexDirection = 'column';
        box.style.border = '1px solid ' + mutedInk;
        box.style.fontSize = '9px';
        box.style.color = bodyInk;
        for (var r = 0; r < Math.min(item.rows.length, 6); r++) {
          var tr = el('div');
          tr.style.display = 'flex';
          tr.style.borderBottom = '1px solid rgba(148,163,184,0.35)';
          var rowData = Array.isArray(item.rows[r]) ? item.rows[r] : [];
          for (var c = 0; c < Math.min(rowData.length, 6); c++) {
            var td = el('div', '', { text: String(rowData[c] == null ? '' : rowData[c]) });
            td.style.flex = '1';
            td.style.padding = '2px 3px';
            td.style.whiteSpace = 'nowrap';
            td.style.overflow = 'hidden';
            td.style.textOverflow = 'ellipsis';
            tr.appendChild(td);
          }
          box.appendChild(tr);
        }
      } else {
        var fontPx = clamp(item.fontSize, 8, 96, 20);
        var scale = options.compact ? 0.28 : 0.42;
        box.style.fontSize = Math.max(8, Math.round(fontPx * scale)) + 'px';
        box.style.fontFamily = item.fontFamily || state.master.bodyFont;
        box.style.fontWeight = item.bold || item.role === 'title' ? '700' : '400';
        box.style.fontStyle = item.italic ? 'italic' : 'normal';
        box.style.textAlign = item.align || 'left';
        box.style.lineHeight = String(item.lineHeight || 1.25);
        box.style.color = item.color ? normalizeHex(item.color, item.role === 'title' ? titleInk : bodyInk) : (item.role === 'title' ? titleInk : bodyInk);
        box.style.whiteSpace = 'pre-wrap';
        box.textContent = String(item.text || '');
      }

      if (options.animateElements && item.anim && item.anim.effect && item.anim.effect !== 'none') {
        var kf = item.anim.effect === 'slide-up' ? PREFIX + 'kf_el_slide_up'
          : item.anim.effect === 'zoom-in' ? PREFIX + 'kf_el_zoom_in'
          : PREFIX + 'kf_el_fade';
        box.style.animationName = kf;
        box.style.animationDuration = '380ms';
        box.style.animationDelay = String(clamp(item.anim.delayMs, 0, 10000, 0)) + 'ms';
        box.style.animationFillMode = 'both';
        box.style.animationTimingFunction = 'ease-out';
      }

      card.appendChild(box);
    }

    return card;
  }

  /* ---------------- Modal Shell ---------------- */
  function ensureModal() {
    injectStyles();
    if (!refs.toast) {
      refs.toast = el('div', PREFIX + 'toast', { id: PREFIX + 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(refs.toast);
    }
    if (refs.overlay && document.body.contains(refs.overlay)) return;

    var overlay = el('div', PREFIX + 'overlay ' + PREFIX + 'hidden', {
      id: PREFIX + 'overlay',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Slide Master, Transitions and Presenter Console'
    });
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) close();
    });

    var modal = el('div', PREFIX + 'modal', { id: PREFIX + 'modal' });

    // Header
    var header = el('div', PREFIX + 'header');
    var titleWrap = el('div', PREFIX + 'title_wrap');
    titleWrap.appendChild(el('span', PREFIX + 'badge', { text: 'SLIDES R3' }));
    titleWrap.appendChild(el('h2', PREFIX + 'title', { text: 'Slide Master, Transitions & Presenter Notes' }));
    var closeBtn = el('button', PREFIX + 'close_btn', {
      id: PREFIX + 'close_btn',
      type: 'button',
      'aria-label': 'Close',
      text: '\u00d7'
    });
    closeBtn.addEventListener('click', close);
    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    // Tabs
    var tabs = el('div', PREFIX + 'tabs', { role: 'tablist' });
    var tabDefs = [
      { id: 'master', label: '1. Master & Brand Kit' },
      { id: 'transitions', label: '2. Transitions & Animations' },
      { id: 'presenter', label: '3. Presenter Teleprompter' }
    ];
    refs.tabButtons = {};
    for (var i = 0; i < tabDefs.length; i++) {
      (function (def) {
        var btn = el('button', PREFIX + 'tab', {
          id: PREFIX + 'tab_' + def.id,
          type: 'button',
          role: 'tab',
          text: def.label
        });
        btn.addEventListener('click', function () {
          setTab(def.id);
        });
        tabs.appendChild(btn);
        refs.tabButtons[def.id] = btn;
      })(tabDefs[i]);
    }

    // Body
    var body = el('div', PREFIX + 'body', { id: PREFIX + 'body' });

    modal.appendChild(header);
    modal.appendChild(tabs);
    modal.appendChild(body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    refs.overlay = overlay;
    refs.modal = modal;
    refs.body = body;
  }

  function setTab(tabId) {
    var norm = String(tabId || 'master').toLowerCase();
    if (norm === 'transition' || norm === 'animations' || norm === 'anim') norm = 'transitions';
    if (norm === 'notes' || norm === 'teleprompter') norm = 'presenter';
    if (norm !== 'master' && norm !== 'transitions' && norm !== 'presenter') norm = 'master';
    state.activeTab = norm;

    var keys = Object.keys(refs.tabButtons);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var b = refs.tabButtons[k];
      if (!b) continue;
      if (k === norm) {
        b.classList.add(PREFIX + 'active');
        b.setAttribute('aria-selected', 'true');
      } else {
        b.classList.remove(PREFIX + 'active');
        b.setAttribute('aria-selected', 'false');
      }
    }
    renderActiveTab();
  }

  function renderActiveTab() {
    if (!refs.body) return;
    clearNode(refs.body);
    if (state.activeTab === 'transitions') renderTransitionsTab();
    else if (state.activeTab === 'presenter') renderPresenterLauncherTab();
    else renderMasterTab();
  }

  function renderEmptyDeckBanner(container) {
    var slides = getSlides();
    if (!slides.length) {
      var note = el('div', PREFIX + 'empty', {
        id: PREFIX + 'empty_notice',
        text: 'No active presentation deck detected in SDS Slides yet. You can still configure your Brand Kit, preview transitions, or open Presenter View with a sample slide. Open or create a deck in Slides mode to apply changes.'
      });
      container.appendChild(note);
    }
  }

  /* ---------------- Tab 1: Slide Master & Brand Kit ---------------- */
  function renderMasterTab() {
    var body = refs.body;
    renderEmptyDeckBanner(body);

    var grid = el('div', PREFIX + 'grid2');

    // Left: controls card
    var left = el('div', PREFIX + 'card');
    left.appendChild(el('h3', PREFIX + 'card_h', { text: 'Global Brand Kit Controls' }));

    // Preset chips
    var presetRow = el('div', PREFIX + 'row');
    for (var p = 0; p < BRAND_PRESETS.length; p++) {
      (function (preset) {
        var chip = el('button', PREFIX + 'chip', { type: 'button' });
        var dotBg = el('span', PREFIX + 'dot');
        dotBg.style.background = preset.bgColor;
        var dotAcc = el('span', PREFIX + 'dot');
        dotAcc.style.background = preset.accentColor;
        chip.appendChild(dotBg);
        chip.appendChild(dotAcc);
        chip.appendChild(document.createTextNode(preset.name));
        chip.addEventListener('click', function () {
          state.master.titleFont = preset.titleFont;
          state.master.bodyFont = preset.bodyFont;
          state.master.bgColor = preset.bgColor;
          state.master.accentColor = preset.accentColor;
          renderMasterTab();
        });
        presetRow.appendChild(chip);
      })(BRAND_PRESETS[p]);
    }
    left.appendChild(presetRow);

    // Title Font
    var titleField = el('div', PREFIX + 'field');
    titleField.appendChild(el('label', PREFIX + 'label', { for: PREFIX + 'title_font', text: 'Title Font' }));
    var titleSelect = el('select', PREFIX + 'select', { id: PREFIX + 'title_font' });
    for (var tf = 0; tf < FONT_OPTIONS.length; tf++) {
      var optT = el('option', '', { value: FONT_OPTIONS[tf].value, text: FONT_OPTIONS[tf].label });
      if (state.master.titleFont === FONT_OPTIONS[tf].value) optT.selected = true;
      titleSelect.appendChild(optT);
    }
    titleSelect.addEventListener('change', function () {
      state.master.titleFont = titleSelect.value;
      updateMasterPreview();
    });
    titleField.appendChild(titleSelect);
    left.appendChild(titleField);

    // Body Font
    var bodyField = el('div', PREFIX + 'field');
    bodyField.appendChild(el('label', PREFIX + 'label', { for: PREFIX + 'body_font', text: 'Body Font' }));
    var bodySelect = el('select', PREFIX + 'select', { id: PREFIX + 'body_font' });
    for (var bf = 0; bf < FONT_OPTIONS.length; bf++) {
      var optB = el('option', '', { value: FONT_OPTIONS[bf].value, text: FONT_OPTIONS[bf].label });
      if (state.master.bodyFont === FONT_OPTIONS[bf].value) optB.selected = true;
      bodySelect.appendChild(optB);
    }
    bodySelect.addEventListener('change', function () {
      state.master.bodyFont = bodySelect.value;
      updateMasterPreview();
    });
    bodyField.appendChild(bodySelect);
    left.appendChild(bodyField);

    // Background Color
    var bgField = el('div', PREFIX + 'field');
    bgField.appendChild(el('label', PREFIX + 'label', { for: PREFIX + 'bg_hex', text: 'Background Color' }));
    var bgRow = el('div', PREFIX + 'color_row');
    var bgPick = el('input', PREFIX + 'color_swatch', { id: PREFIX + 'bg_color', type: 'color', value: state.master.bgColor });
    var bgHex = el('input', PREFIX + 'input', { id: PREFIX + 'bg_hex', type: 'text', value: state.master.bgColor, maxlength: '7' });
    bgPick.addEventListener('input', function () {
      state.master.bgColor = normalizeHex(bgPick.value, '#ffffff');
      bgHex.value = state.master.bgColor;
      updateMasterPreview();
    });
    bgHex.addEventListener('input', function () {
      if (/^#[0-9a-fA-F]{6}$/.test(bgHex.value.trim())) {
        state.master.bgColor = bgHex.value.trim().toLowerCase();
        bgPick.value = state.master.bgColor;
        updateMasterPreview();
      }
    });
    bgRow.appendChild(bgPick);
    bgRow.appendChild(bgHex);
    bgField.appendChild(bgRow);
    left.appendChild(bgField);

    // Accent Color
    var accField = el('div', PREFIX + 'field');
    accField.appendChild(el('label', PREFIX + 'label', { for: PREFIX + 'accent_hex', text: 'Accent Color' }));
    var accRow = el('div', PREFIX + 'color_row');
    var accPick = el('input', PREFIX + 'color_swatch', { id: PREFIX + 'accent_color', type: 'color', value: state.master.accentColor });
    var accHex = el('input', PREFIX + 'input', { id: PREFIX + 'accent_hex', type: 'text', value: state.master.accentColor, maxlength: '7' });
    accPick.addEventListener('input', function () {
      state.master.accentColor = normalizeHex(accPick.value, '#2563eb');
      accHex.value = state.master.accentColor;
      updateMasterPreview();
    });
    accHex.addEventListener('input', function () {
      if (/^#[0-9a-fA-F]{6}$/.test(accHex.value.trim())) {
        state.master.accentColor = accHex.value.trim().toLowerCase();
        accPick.value = state.master.accentColor;
        updateMasterPreview();
      }
    });
    accRow.appendChild(accPick);
    accRow.appendChild(accHex);
    accField.appendChild(accRow);
    left.appendChild(accField);

    // Footer Text
    var ftrField = el('div', PREFIX + 'field');
    ftrField.appendChild(el('label', PREFIX + 'label', { for: PREFIX + 'footer_text', text: 'Global Footer Text' }));
    var ftrInput = el('input', PREFIX + 'input', {
      id: PREFIX + 'footer_text',
      type: 'text',
      placeholder: 'e.g., Confidential — Company Q4 Review',
      value: state.master.footerText
    });
    ftrInput.addEventListener('input', function () {
      state.master.footerText = ftrInput.value;
      updateMasterPreview();
    });
    ftrField.appendChild(ftrInput);
    left.appendChild(ftrField);

    // Slide Number Visibility
    var numRow = el('label', PREFIX + 'switch_row', { for: PREFIX + 'show_slide_num' });
    numRow.appendChild(el('span', PREFIX + 'label', { text: 'Show Slide Numbers on All Slides' }));
    var numCb = el('input', PREFIX + 'checkbox', {
      id: PREFIX + 'show_slide_num',
      type: 'checkbox',
      checked: state.master.showSlideNumber
    });
    numCb.addEventListener('change', function () {
      state.master.showSlideNumber = Boolean(numCb.checked);
      updateMasterPreview();
    });
    numRow.appendChild(numCb);
    left.appendChild(numRow);

    // Right: live preview + apply button
    var right = el('div', PREFIX + 'card');
    right.appendChild(el('h3', PREFIX + 'card_h', { text: 'Live Slide Master Preview' }));
    var stageWrap = el('div', PREFIX + 'stage_wrap');
    var stageCard = el('div', PREFIX + 'stage_card', { id: PREFIX + 'master_preview_card' });
    stageWrap.appendChild(stageCard);
    right.appendChild(stageWrap);

    var slidesCount = getSlides().length;
    right.appendChild(el('p', PREFIX + 'sub', {
      id: PREFIX + 'master_summary',
      text: slidesCount
        ? 'Ready to apply to ' + slidesCount + ' slide' + (slidesCount === 1 ? '' : 's') + ' in the active deck (undo recorded if supported).'
        : 'No active deck loaded yet. Brand Kit settings are saved locally in this session.'
    }));

    var applyBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_primary', {
      id: PREFIX + 'apply_master_btn',
      type: 'button',
      text: 'Apply Master to All Slides'
    });
    applyBtn.addEventListener('click', function () {
      var res = applyMasterToDeck(state.master);
      if (res.ok) {
        showToast('Master applied to ' + res.updatedSlides + ' slide' + (res.updatedSlides === 1 ? '' : 's') + '.', 'ok');
      } else {
        showToast('No active deck found. Open or create a deck in Slides first.', 'warn');
      }
    });
    right.appendChild(applyBtn);

    grid.appendChild(left);
    grid.appendChild(right);
    body.appendChild(grid);

    updateMasterPreview();
  }

  function updateMasterPreview() {
    var card = document.getElementById(PREFIX + 'master_preview_card');
    if (!card) return;
    clearNode(card);
    var m = state.master;
    var dark = isDarkColor(m.bgColor);
    var titleInk = dark ? '#f8fafc' : '#0f172a';
    var bodyInk = dark ? '#cbd5e1' : '#334155';
    var mutedInk = dark ? '#94a3b8' : '#64748b';

    card.style.background = m.bgColor;

    var top = el('div');
    var bar = el('div', PREFIX + 'stage_accent');
    bar.style.background = m.accentColor;
    var h = el('h4', PREFIX + 'stage_title', { text: 'Executive Summary' });
    h.style.fontFamily = m.titleFont;
    h.style.color = titleInk;
    var p = el('p', PREFIX + 'stage_body', {
      text: '\u2022 Consistent brand typography\n\u2022 High-contrast palette & accent bar\n\u2022 Unified footer & slide numbering'
    });
    p.style.fontFamily = m.bodyFont;
    p.style.color = bodyInk;
    top.appendChild(bar);
    top.appendChild(h);
    top.appendChild(p);

    var foot = el('div', PREFIX + 'stage_foot');
    foot.style.borderTop = '1px solid ' + (dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.12)');
    foot.style.fontFamily = m.bodyFont;
    var fText = el('span', '', { text: m.footerText.trim() || ' ' });
    fText.style.color = mutedInk;
    var sNum = el('span', '', { text: m.showSlideNumber ? '1 / ' + Math.max(1, getSlides().length) : '' });
    sNum.style.color = m.accentColor;
    sNum.style.fontWeight = '700';
    foot.appendChild(fText);
    foot.appendChild(sNum);

    card.appendChild(top);
    card.appendChild(foot);
  }

  /* ---------------- Tab 2: Transitions & Element Choreographer ---------------- */
  function previewTransition(type, ms) {
    var normType = normalizeTransitionType(type !== undefined ? type : state.transitionDraft.type);
    var dur = clamp(ms !== undefined ? ms : state.transitionDraft.durationMs, 200, 1200, 450);
    state.transitionDraft.type = normType;
    state.transitionDraft.durationMs = dur;

    var stage = document.getElementById(PREFIX + 'tr_stage');
    if (!stage) {
      return { ok: true, type: normType, durationMs: dur, rendered: false };
    }

    var active = getActiveSlide();
    var idx = Math.max(0, getActiveSlideIndex());
    clearNode(stage);

    var card;
    if (active) {
      ensureElementAnimationMeta(active);
      card = buildSlidePreviewCard(active, idx, Math.max(1, getSlides().length), {
        compact: true,
        animateElements: true
      });
    } else {
      card = el('div', PREFIX + 'stage_card');
      card.style.background = state.master.bgColor;
      var dark = isDarkColor(state.master.bgColor);
      var t = el('div');
      var acc = el('div', PREFIX + 'stage_accent');
      acc.style.background = state.master.accentColor;
      var ttl = el('h4', PREFIX + 'stage_title', { text: 'Transition Preview: ' + getTransitionLabel(normType) });
      ttl.style.fontFamily = state.master.titleFont;
      ttl.style.color = dark ? '#f8fafc' : '#0f172a';
      var bd = el('p', PREFIX + 'stage_body', { text: 'Duration: ' + dur + ' ms' });
      bd.style.fontFamily = state.master.bodyFont;
      bd.style.color = dark ? '#cbd5e1' : '#334155';
      t.appendChild(acc);
      t.appendChild(ttl);
      t.appendChild(bd);
      card.appendChild(t);
    }

    if (normType !== 'none') {
      card.classList.add(PREFIX + 'tr_' + normType);
      card.style.animationDuration = dur + 'ms';
    }
    stage.appendChild(card);

    if (state.previewTimerId) clearTimeout(state.previewTimerId);
    state.previewTimerId = setTimeout(function () {
      state.previewTimerId = null;
    }, dur + 50);

    return { ok: true, type: normType, durationMs: dur, rendered: true };
  }

  function saveTransitionToSlide(applyAll) {
    var deck = getDeck();
    var slides = getSlides();
    if (!deck || !slides.length) {
      showToast('No active slide found to save transition.', 'warn');
      return false;
    }
    recordUndo();
    var durMs = clamp(state.transitionDraft.durationMs, 200, 1200, 450);
    var payload = {
      type: normalizeTransitionType(state.transitionDraft.type),
      duration: durMs,
      durationMs: durMs
    };
    if (applyAll) {
      for (var i = 0; i < slides.length; i++) {
        if (slides[i]) slides[i].transition = Object.assign({}, payload);
      }
      syncAndRender();
      showToast('Transition (' + getTransitionLabel(payload.type) + ', ' + payload.durationMs + 'ms) applied to all ' + slides.length + ' slides.', 'ok');
    } else {
      var active = getActiveSlide();
      if (active) {
        active.transition = Object.assign({}, payload);
        syncAndRender();
        showToast('Saved transition for Slide ' + (getActiveSlideIndex() + 1) + '.', 'ok');
      }
    }
    return true;
  }

  function renderTransitionsTab() {
    var body = refs.body;
    renderEmptyDeckBanner(body);
    syncTransitionStateFromSlide();

    var grid = el('div', PREFIX + 'grid2');

    // Left: transition controls
    var left = el('div', PREFIX + 'card');
    var activeIdx = getActiveSlideIndex();
    left.appendChild(el('h3', PREFIX + 'card_h', {
      text: activeIdx >= 0 ? 'Slide ' + (activeIdx + 1) + ' Transition Settings' : 'Slide Transition Settings'
    }));

    var trField = el('div', PREFIX + 'field');
    trField.appendChild(el('label', PREFIX + 'label', { for: PREFIX + 'tr_type', text: 'Transition Type' }));
    var trSelect = el('select', PREFIX + 'select', { id: PREFIX + 'tr_type' });
    for (var i = 0; i < TRANSITION_TYPES.length; i++) {
      var o = el('option', '', { value: TRANSITION_TYPES[i].id, text: TRANSITION_TYPES[i].label });
      if (state.transitionDraft.type === TRANSITION_TYPES[i].id) o.selected = true;
      trSelect.appendChild(o);
    }
    trSelect.addEventListener('change', function () {
      state.transitionDraft.type = normalizeTransitionType(trSelect.value);
      previewTransition(state.transitionDraft.type, state.transitionDraft.durationMs);
    });
    trField.appendChild(trSelect);
    left.appendChild(trField);

    var durField = el('div', PREFIX + 'field');
    var durLbl = el('label', PREFIX + 'label', {
      for: PREFIX + 'tr_duration',
      id: PREFIX + 'tr_dur_lbl',
      text: 'Duration: ' + state.transitionDraft.durationMs + ' ms'
    });
    var durRange = el('input', '', {
      id: PREFIX + 'tr_duration',
      type: 'range',
      min: '200',
      max: '1200',
      step: '50',
      value: String(state.transitionDraft.durationMs)
    });
    durRange.style.minHeight = '40px';
    durRange.addEventListener('input', function () {
      state.transitionDraft.durationMs = clamp(durRange.value, 200, 1200, 450);
      durLbl.textContent = 'Duration: ' + state.transitionDraft.durationMs + ' ms';
    });
    durField.appendChild(durLbl);
    durField.appendChild(durRange);
    left.appendChild(durField);

    var btnRow = el('div', PREFIX + 'row');
    var prevBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_dark', {
      id: PREFIX + 'preview_tr_btn',
      type: 'button',
      text: 'Preview Transition'
    });
    prevBtn.addEventListener('click', function () {
      previewTransition(state.transitionDraft.type, state.transitionDraft.durationMs);
    });
    var saveBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_primary', {
      id: PREFIX + 'save_tr_btn',
      type: 'button',
      text: 'Save to Slide'
    });
    saveBtn.addEventListener('click', function () { saveTransitionToSlide(false); });
    var saveAllBtn = el('button', PREFIX + 'btn', {
      id: PREFIX + 'save_tr_all_btn',
      type: 'button',
      text: 'Apply to All Slides'
    });
    saveAllBtn.addEventListener('click', function () { saveTransitionToSlide(true); });
    btnRow.appendChild(prevBtn);
    btnRow.appendChild(saveBtn);
    btnRow.appendChild(saveAllBtn);
    left.appendChild(btnRow);

    // Right: interactive mini-stage
    var right = el('div', PREFIX + 'card');
    right.appendChild(el('h3', PREFIX + 'card_h', { text: 'Mini-Stage Preview' }));
    var stage = el('div', PREFIX + 'stage_wrap', { id: PREFIX + 'tr_stage' });
    right.appendChild(stage);
    right.appendChild(el('p', PREFIX + 'sub', {
      text: 'Click "Preview Transition" or change the dropdown to replay the slide transition and staggered element entrances.'
    }));

    grid.appendChild(left);
    grid.appendChild(right);
    body.appendChild(grid);

    // Per-element entrance choreographer
    var choreoCard = el('div', PREFIX + 'card');
    choreoCard.appendChild(el('h3', PREFIX + 'card_h', { text: 'Element Entrance Order & Delay' }));
    var active = getActiveSlide();
    if (!active || !Array.isArray(active.elements) || !active.elements.length) {
      choreoCard.appendChild(el('p', PREFIX + 'sub', {
        text: 'No elements on the active slide to choreograph yet. Add text, shapes, or images to a slide to customize entrance delays and order.'
      }));
    } else {
      ensureElementAnimationMeta(active);
      var sorted = active.elements.slice().sort(function (a, b) {
        return (a.anim.order || 0) - (b.anim.order || 0);
      });
      var list = el('div', PREFIX + 'anim_list');
      for (var k = 0; k < sorted.length; k++) {
        (function (item, idx) {
          var row = el('div', PREFIX + 'anim_item');
          row.appendChild(el('span', PREFIX + 'order_pill', { text: String(idx + 1) }));

          var rawLabel = item.role ? item.role.toUpperCase() : item.type.toUpperCase();
          var previewTxt = item.text ? String(item.text).replace(/\s+/g, ' ').slice(0, 32) : item.type;
          var labelEl = el('div', '', { text: rawLabel + ': ' + previewTxt });
          labelEl.style.fontSize = '12px';
          labelEl.style.fontWeight = '600';
          labelEl.style.overflow = 'hidden';
          labelEl.style.textOverflow = 'ellipsis';
          labelEl.style.whiteSpace = 'nowrap';
          row.appendChild(labelEl);

          var effSel = el('select', PREFIX + 'select', { 'aria-label': 'Entrance effect' });
          for (var e = 0; e < ENTRANCE_EFFECTS.length; e++) {
            var eo = el('option', '', { value: ENTRANCE_EFFECTS[e].id, text: ENTRANCE_EFFECTS[e].label });
            if ((item.anim.effect || 'fade') === ENTRANCE_EFFECTS[e].id) eo.selected = true;
            effSel.appendChild(eo);
          }
          effSel.addEventListener('change', function () {
            recordUndo();
            item.anim.effect = effSel.value;
            syncAndRender();
          });
          row.appendChild(effSel);

          var delayIn = el('input', PREFIX + 'input', {
            type: 'number',
            min: '0',
            max: '5000',
            step: '50',
            value: String(clamp(item.anim.delayMs, 0, 5000, 0)),
            'aria-label': 'Entrance delay milliseconds'
          });
          delayIn.style.width = '88px';
          delayIn.addEventListener('change', function () {
            recordUndo();
            item.anim.delayMs = clamp(delayIn.value, 0, 5000, 0);
            delayIn.value = String(item.anim.delayMs);
            syncAndRender();
          });
          row.appendChild(delayIn);

          var moveWrap = el('div', PREFIX + 'row');
          var upBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_sm', {
            type: 'button',
            text: '\u2191',
            disabled: idx === 0,
            'aria-label': 'Move earlier'
          });
          upBtn.addEventListener('click', function () {
            if (idx === 0) return;
            recordUndo();
            var prev = sorted[idx - 1];
            var tmp = item.anim.order;
            item.anim.order = prev.anim.order;
            prev.anim.order = tmp;
            if (item.anim.order === prev.anim.order) {
              item.anim.order = idx;
              prev.anim.order = idx + 1;
            }
            syncAndRender();
            renderTransitionsTab();
          });
          var dnBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_sm', {
            type: 'button',
            text: '\u2193',
            disabled: idx === sorted.length - 1,
            'aria-label': 'Move later'
          });
          dnBtn.addEventListener('click', function () {
            if (idx === sorted.length - 1) return;
            recordUndo();
            var next = sorted[idx + 1];
            var tmp = item.anim.order;
            item.anim.order = next.anim.order;
            next.anim.order = tmp;
            if (item.anim.order === next.anim.order) {
              item.anim.order = idx + 2;
              next.anim.order = idx + 1;
            }
            syncAndRender();
            renderTransitionsTab();
          });
          moveWrap.appendChild(upBtn);
          moveWrap.appendChild(dnBtn);
          row.appendChild(moveWrap);

          list.appendChild(row);
        })(sorted[k], k);
      }
      choreoCard.appendChild(list);
    }
    body.appendChild(choreoCard);

    previewTransition(state.transitionDraft.type, state.transitionDraft.durationMs);
  }

  /* ---------------- Tab 3: Presenter Launcher ---------------- */
  function renderPresenterLauncherTab() {
    var body = refs.body;
    renderEmptyDeckBanner(body);

    var card = el('div', PREFIX + 'card');
    card.appendChild(el('h3', PREFIX + 'card_h', { text: 'Presenter View & Speaker Notes Teleprompter' }));
    card.appendChild(el('p', PREFIX + 'sub', {
      text: 'Launches a full-viewport (100dvh) presenter console with Current Slide preview, Next Slide preview, Elapsed & optional Countdown timers (auto-cleared on close or tab switch), large-print editable Speaker Notes with auto-scroll speed slider, and keyboard/touch navigation. No drawing tools.'
    }));

    var cdRow = el('div', PREFIX + 'row');
    var cdLabel = el('label', PREFIX + 'label', { for: PREFIX + 'cd_min_in', text: 'Countdown Timer (minutes):' });
    var cdInput = el('input', PREFIX + 'input', {
      id: PREFIX + 'cd_min_in',
      type: 'number',
      min: '1',
      max: '180',
      value: String(state.presenter.countdownTotalMin)
    });
    cdInput.style.width = '90px';
    cdInput.addEventListener('change', function () {
      state.presenter.countdownTotalMin = clamp(cdInput.value, 1, 180, 10);
      state.presenter.countdownRemainSec = state.presenter.countdownTotalMin * 60;
      cdInput.value = String(state.presenter.countdownTotalMin);
    });
    var cdToggle = el('label', PREFIX + 'switch_row');
    var cdCb = el('input', PREFIX + 'checkbox', {
      type: 'checkbox',
      checked: state.presenter.countdownEnabled
    });
    cdCb.addEventListener('change', function () {
      state.presenter.countdownEnabled = Boolean(cdCb.checked);
    });
    cdToggle.appendChild(cdCb);
    cdToggle.appendChild(el('span', PREFIX + 'label', { text: 'Enable Countdown' }));
    cdRow.appendChild(cdLabel);
    cdRow.appendChild(cdInput);
    cdRow.appendChild(cdToggle);
    card.appendChild(cdRow);

    var launchBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_primary', {
      id: PREFIX + 'launch_presenter_btn',
      type: 'button',
      text: 'Open Full-Viewport Presenter View'
    });
    launchBtn.addEventListener('click', openPresenterView);
    card.appendChild(launchBtn);

    body.appendChild(card);
  }

  /* ---------------- Full-Viewport Presenter View (100dvh) ---------------- */
  function clearPresenterTimers() {
    if (state.presenter.timerId !== null) {
      clearInterval(state.presenter.timerId);
      state.presenter.timerId = null;
    }
    state.presenter.timerRunning = false;
    stopNotesAutoScroll();
  }

  function startPresenterTimer() {
    clearPresenterTimers();
    state.presenter.timerRunning = true;
    state.presenter.timerId = setInterval(function () {
      if (!state.presenter.open) {
        clearPresenterTimers();
        return;
      }
      state.presenter.elapsedSec += 1;
      if (state.presenter.countdownEnabled) {
        state.presenter.countdownRemainSec -= 1;
      }
      updatePresenterTimerReadouts();
    }, 1000);
    if (state.presenter.autoScrollSpeed > 0) {
      startNotesAutoScroll();
    }
    updatePresenterTimerReadouts();
  }

  function updatePresenterTimerReadouts() {
    var elapsedEl = document.getElementById(PREFIX + 'pres_elapsed');
    if (elapsedEl) elapsedEl.textContent = formatClock(state.presenter.elapsedSec);

    var cdEl = document.getElementById(PREFIX + 'pres_countdown');
    if (cdEl) {
      var rem = state.presenter.countdownRemainSec;
      cdEl.textContent = rem < 0 ? '-' + formatClock(-rem) : formatClock(rem);
      cdEl.className = PREFIX + 'timer_val' +
        (rem < 0 ? ' ' + PREFIX + 'timer_over' : rem <= 60 ? ' ' + PREFIX + 'timer_warn' : '');
    }

    var toggleBtn = document.getElementById(PREFIX + 'pres_timer_toggle');
    if (toggleBtn) toggleBtn.textContent = state.presenter.timerRunning ? 'Pause Timer' : 'Resume Timer';
  }

  function stopNotesAutoScroll() {
    if (state.presenter.scrollRafId !== null) {
      cancelAnimationFrame(state.presenter.scrollRafId);
      state.presenter.scrollRafId = null;
    }
    state.presenter.lastFrameTs = 0;
  }

  function startNotesAutoScroll() {
    stopNotesAutoScroll();
    if (!state.presenter.open || state.presenter.autoScrollSpeed <= 0) return;

    function tick(ts) {
      if (!state.presenter.open || state.presenter.autoScrollSpeed <= 0) {
        stopNotesAutoScroll();
        return;
      }
      var scroller = document.getElementById(PREFIX + 'notes_scroller');
      if (!scroller) {
        stopNotesAutoScroll();
        return;
      }
      if (!state.presenter.lastFrameTs) state.presenter.lastFrameTs = ts;
      var dt = Math.min(100, ts - state.presenter.lastFrameTs) / 1000;
      state.presenter.lastFrameTs = ts;
      // 1..10 maps to 12..120 px/sec
      var pxPerSec = state.presenter.autoScrollSpeed * 12;
      state.presenter.scrollAccum += pxPerSec * dt;
      if (state.presenter.scrollAccum >= 1) {
        var step = Math.floor(state.presenter.scrollAccum);
        state.presenter.scrollAccum -= step;
        scroller.scrollTop += step;
      }
      if (scroller.scrollHeight > scroller.clientHeight && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
        stopNotesAutoScroll();
        return;
      }
      state.presenter.scrollRafId = requestAnimationFrame(tick);
    }

    state.presenter.scrollRafId = requestAnimationFrame(tick);
  }

  function getPresenterSlides() {
    var slides = getSlides();
    if (slides.length) return slides;
    return [
      {
        id: PREFIX + 'demo_1',
        bg: state.master.bgColor,
        notes: 'Welcome! No active deck is currently loaded in Slides.\n\nUse this teleprompter to test font scaling, countdown timer, and smooth auto-scroll speed.',
        elements: [
          { type: 'shape', role: 'accent', x: 96, y: 200, w: 120, h: 12, fill: state.master.accentColor },
          { type: 'text', role: 'title', x: 96, y: 230, w: 1080, h: 120, fontSize: 52, bold: true, text: 'Presenter View Ready' },
          { type: 'text', role: 'body', x: 96, y: 360, w: 960, h: 120, fontSize: 26, text: 'Load a deck in SDS Slides to see your live slides and speaker notes here.' }
        ]
      }
    ];
  }

  function renderPresenterContent() {
    if (!refs.presenterOverlay) return;
    var slides = getPresenterSlides();
    if (state.presenter.slideIndex < 0) state.presenter.slideIndex = 0;
    if (state.presenter.slideIndex >= slides.length) state.presenter.slideIndex = slides.length - 1;

    var curIdx = state.presenter.slideIndex;
    var curSlide = slides[curIdx];
    var nextSlide = curIdx + 1 < slides.length ? slides[curIdx + 1] : null;

    var curWrap = document.getElementById(PREFIX + 'pres_cur_wrap');
    if (curWrap) {
      clearNode(curWrap);
      curWrap.appendChild(buildSlidePreviewCard(curSlide, curIdx, slides.length, { compact: false }));
    }

    var nextWrap = document.getElementById(PREFIX + 'pres_next_wrap');
    if (nextWrap) {
      clearNode(nextWrap);
      nextWrap.appendChild(buildSlidePreviewCard(nextSlide, curIdx + 1, slides.length, {
        compact: true,
        emptyLabel: 'End of Presentation'
      }));
    }

    var notesArea = document.getElementById(PREFIX + 'notes_text');
    if (notesArea) {
      notesArea.value = curSlide && typeof curSlide.notes === 'string' ? curSlide.notes : '';
      notesArea.style.fontSize = state.presenter.notesFontSize + 'px';
      notesArea.style.setProperty('--r3-note-size', state.presenter.notesFontSize + 'px');
    }

    var scroller = document.getElementById(PREFIX + 'notes_scroller');
    if (scroller) scroller.scrollTop = 0;
    state.presenter.scrollAccum = 0;

    var counter = document.getElementById(PREFIX + 'pres_counter');
    if (counter) counter.textContent = 'Slide ' + (curIdx + 1) + ' of ' + slides.length;

    var prevBtn = document.getElementById(PREFIX + 'pres_prev_btn');
    var nextBtn = document.getElementById(PREFIX + 'pres_next_btn');
    if (prevBtn) prevBtn.disabled = curIdx <= 0;
    if (nextBtn) nextBtn.disabled = curIdx >= slides.length - 1;
  }

  function stepPresenter(delta) {
    var slides = getPresenterSlides();
    var nextIdx = state.presenter.slideIndex + delta;
    if (nextIdx < 0 || nextIdx >= slides.length) return;
    state.presenter.slideIndex = nextIdx;
    renderPresenterContent();
  }

  function onPresenterKeydown(ev) {
    if (!state.presenter.open) return;
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
    var isEditing = tag === 'textarea' || tag === 'input' || tag === 'select';
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      closePresenterView();
      return;
    }
    if (isEditing) return;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown' || ev.key === 'PageDown' || ev.key === ' ') {
      ev.preventDefault();
      stepPresenter(1);
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' || ev.key === 'PageUp') {
      ev.preventDefault();
      stepPresenter(-1);
    }
  }

  function onVisibilityChange() {
    if (!state.presenter.open) return;
    if (document.hidden) {
      if (state.presenter.timerRunning || state.presenter.scrollRafId !== null) {
        state.presenter.pausedByVisibility = true;
      }
      clearPresenterTimers();
      updatePresenterTimerReadouts();
    } else if (state.presenter.pausedByVisibility) {
      state.presenter.pausedByVisibility = false;
      // Keep timer strictly cleared until user clicks Resume (no silent drift on tab switch)
      showToast('Timer paused while tab was hidden. Tap Resume Timer to continue.', 'warn');
    }
  }

  function openPresenterView() {
    injectStyles();
    if (!refs.toast) {
      refs.toast = el('div', PREFIX + 'toast', { id: PREFIX + 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(refs.toast);
    }
    closePresenterView();

    state.presenter.open = true;
    state.presenter.slideIndex = Math.max(0, getActiveSlideIndex());
    state.presenter.elapsedSec = 0;
    state.presenter.countdownRemainSec = state.presenter.countdownTotalMin * 60;
    state.presenter.pausedByVisibility = false;

    var overlay = el('div', PREFIX + 'pres_overlay', {
      id: PREFIX + 'pres_overlay',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Presenter View and Speaker Notes Teleprompter'
    });

    // Top bar with timers
    var bar = el('div', PREFIX + 'pres_bar');
    var timers = el('div', PREFIX + 'pres_timers');

    var elapsedBox = el('div', PREFIX + 'timer_box');
    elapsedBox.appendChild(el('span', PREFIX + 'timer_lbl', { text: 'Elapsed' }));
    elapsedBox.appendChild(el('span', PREFIX + 'timer_val', { id: PREFIX + 'pres_elapsed', text: '00:00' }));
    timers.appendChild(elapsedBox);

    if (state.presenter.countdownEnabled) {
      var cdBox = el('div', PREFIX + 'timer_box');
      cdBox.appendChild(el('span', PREFIX + 'timer_lbl', { text: 'Remaining' }));
      cdBox.appendChild(el('span', PREFIX + 'timer_val', {
        id: PREFIX + 'pres_countdown',
        text: formatClock(state.presenter.countdownRemainSec)
      }));
      timers.appendChild(cdBox);
    }

    var toggleTimerBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_dark', {
      id: PREFIX + 'pres_timer_toggle',
      type: 'button',
      text: 'Pause Timer'
    });
    toggleTimerBtn.addEventListener('click', function () {
      if (state.presenter.timerRunning) {
        clearPresenterTimers();
      } else {
        startPresenterTimer();
      }
      updatePresenterTimerReadouts();
    });

    var resetTimerBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_dark', {
      id: PREFIX + 'pres_timer_reset',
      type: 'button',
      text: 'Reset'
    });
    resetTimerBtn.addEventListener('click', function () {
      state.presenter.elapsedSec = 0;
      state.presenter.countdownRemainSec = state.presenter.countdownTotalMin * 60;
      updatePresenterTimerReadouts();
    });

    timers.appendChild(toggleTimerBtn);
    timers.appendChild(resetTimerBtn);

    var exitBtn = el('button', PREFIX + 'close_btn', {
      id: PREFIX + 'pres_exit_btn',
      type: 'button',
      'aria-label': 'Exit Presenter View',
      text: '\u00d7'
    });
    exitBtn.addEventListener('click', closePresenterView);

    bar.appendChild(timers);
    bar.appendChild(exitBtn);

    // Main split view
    var main = el('div', PREFIX + 'pres_main');
    var left = el('div', PREFIX + 'pres_left');
    left.appendChild(el('div', PREFIX + 'pres_pane_lbl', { text: 'Current Slide' }));
    left.appendChild(el('div', '', { id: PREFIX + 'pres_cur_wrap' }));

    var nextGroup = el('div', PREFIX + 'pres_next_row');
    nextGroup.appendChild(el('div', PREFIX + 'pres_pane_lbl', { text: 'Next Slide' }));
    nextGroup.appendChild(el('div', '', { id: PREFIX + 'pres_next_wrap' }));
    left.appendChild(nextGroup);

    var right = el('div', PREFIX + 'pres_right');
    right.appendChild(el('div', PREFIX + 'pres_pane_lbl', { text: 'Speaker Notes Teleprompter' }));

    var nCtrl = el('div', PREFIX + 'notes_controls');
    var smallerBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_dark ' + PREFIX + 'btn_sm', {
      type: 'button',
      text: 'A\u2212',
      'aria-label': 'Decrease notes font size'
    });
    var largerBtn = el('button', PREFIX + 'btn ' + PREFIX + 'btn_dark ' + PREFIX + 'btn_sm', {
      type: 'button',
      text: 'A+',
      'aria-label': 'Increase notes font size'
    });
    smallerBtn.addEventListener('click', function () {
      state.presenter.notesFontSize = clamp(state.presenter.notesFontSize - 2, 16, 48, 22);
      var ta = document.getElementById(PREFIX + 'notes_text');
      if (ta) {
        ta.style.fontSize = state.presenter.notesFontSize + 'px';
        ta.style.setProperty('--r3-note-size', state.presenter.notesFontSize + 'px');
      }
    });
    largerBtn.addEventListener('click', function () {
      state.presenter.notesFontSize = clamp(state.presenter.notesFontSize + 2, 16, 48, 22);
      var ta = document.getElementById(PREFIX + 'notes_text');
      if (ta) {
        ta.style.fontSize = state.presenter.notesFontSize + 'px';
        ta.style.setProperty('--r3-note-size', state.presenter.notesFontSize + 'px');
      }
    });

    var speedLbl = el('span', PREFIX + 'timer_lbl', {
      id: PREFIX + 'scroll_speed_lbl',
      text: 'Auto-Scroll: ' + (state.presenter.autoScrollSpeed === 0 ? 'Off' : state.presenter.autoScrollSpeed)
    });
    var speedSlider = el('input', '', {
      id: PREFIX + 'scroll_speed',
      type: 'range',
      min: '0',
      max: '10',
      step: '1',
      value: String(state.presenter.autoScrollSpeed),
      'aria-label': 'Teleprompter auto-scroll speed'
    });
    speedSlider.style.minHeight = '40px';
    speedSlider.style.maxWidth = '140px';
    speedSlider.addEventListener('input', function () {
      state.presenter.autoScrollSpeed = clamp(speedSlider.value, 0, 10, 0);
      speedLbl.textContent = 'Auto-Scroll: ' + (state.presenter.autoScrollSpeed === 0 ? 'Off' : state.presenter.autoScrollSpeed);
      if (state.presenter.autoScrollSpeed > 0) startNotesAutoScroll();
      else stopNotesAutoScroll();
    });

    nCtrl.appendChild(smallerBtn);
    nCtrl.appendChild(largerBtn);
    nCtrl.appendChild(speedLbl);
    nCtrl.appendChild(speedSlider);

    var scroller = el('div', PREFIX + 'notes_scroller', { id: PREFIX + 'notes_scroller' });
    var notesTa = el('textarea', PREFIX + 'notes_text', {
      id: PREFIX + 'notes_text',
      placeholder: 'Speaker notes for this slide (edits save automatically)...'
    });
    notesTa.addEventListener('input', function () {
      var liveSlides = getSlides();
      if (liveSlides.length && liveSlides[state.presenter.slideIndex]) {
        liveSlides[state.presenter.slideIndex].notes = notesTa.value;
        var hostNotes = document.getElementById('s7NotesInput');
        if (hostNotes && hostNotes.value !== notesTa.value) hostNotes.value = notesTa.value;
        var s7 = getS7();
        if (s7 && typeof s7.scheduleSave === 'function') {
          try { s7.scheduleSave(); } catch (_) {}
        }
      }
    });
    scroller.appendChild(notesTa);

    right.appendChild(nCtrl);
    right.appendChild(scroller);

    main.appendChild(left);
    main.appendChild(right);

    // Bottom navigation bar
    var footer = el('div', PREFIX + 'pres_footer');
    var prevBtn = el('button', PREFIX + 'pres_nav_btn', {
      id: PREFIX + 'pres_prev_btn',
      type: 'button',
      text: '\u2190 Previous'
    });
    prevBtn.addEventListener('click', function () { stepPresenter(-1); });

    var counter = el('div', PREFIX + 'pres_counter', { id: PREFIX + 'pres_counter', text: 'Slide 1 of 1' });

    var nextBtn = el('button', PREFIX + 'pres_nav_btn', {
      id: PREFIX + 'pres_next_btn',
      type: 'button',
      text: 'Next \u2192'
    });
    nextBtn.addEventListener('click', function () { stepPresenter(1); });

    footer.appendChild(prevBtn);
    footer.appendChild(counter);
    footer.appendChild(nextBtn);

    overlay.appendChild(bar);
    overlay.appendChild(main);
    overlay.appendChild(footer);
    document.body.appendChild(overlay);
    refs.presenterOverlay = overlay;

    document.addEventListener('keydown', onPresenterKeydown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', clearPresenterTimers);
    window.addEventListener('beforeunload', clearPresenterTimers);

    renderPresenterContent();
    startPresenterTimer();
  }

  function closePresenterView() {
    clearPresenterTimers();
    state.presenter.open = false;
    state.presenter.pausedByVisibility = false;
    document.removeEventListener('keydown', onPresenterKeydown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', clearPresenterTimers);
    window.removeEventListener('beforeunload', clearPresenterTimers);
    if (refs.presenterOverlay && refs.presenterOverlay.parentNode) {
      refs.presenterOverlay.parentNode.removeChild(refs.presenterOverlay);
    }
    refs.presenterOverlay = null;
  }

  /* ---------------- Open / Close Public Lifecycle ---------------- */
  function open(tab) {
    ensureModal();
    syncMasterStateFromDeck();
    syncTransitionStateFromSlide();
    refs.overlay.classList.remove(PREFIX + 'hidden');
    setTab(tab || state.activeTab || 'master');
  }

  function close() {
    if (state.previewTimerId) {
      clearTimeout(state.previewTimerId);
      state.previewTimerId = null;
    }
    closePresenterView();
    if (refs.overlay) {
      refs.overlay.classList.add(PREFIX + 'hidden');
    }
  }

  /* ---------------- Command Registration ---------------- */
  function registerCommand() {
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      try {
        window.SDSCmd.register({
          id: 'r3-open-slide-master',
          label: 'Slides: Slide Master, Transitions & Presenter Notes',
          category: 'Slides',
          module: 'slide',
          keywords: 'slide master brand kit font color footer transition animation presenter teleprompter speaker notes',
          run: function () { open('master'); }
        });
      } catch (_) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerCommand, { once: true });
  } else {
    registerCommand();
  }

  window.__sdsR3SlideMaster = {
    __loaded: true,
    version: VERSION,
    open: open,
    close: close,
    applyMasterToDeck: applyMasterToDeck,
    previewTransition: previewTransition,
    openPresenterView: openPresenterView
  };
})();
;


/* === Wave 4 Pack: r4_03_slide_svg_diagrams_quiz_handouts.js === */
/* === SDS PDF Studio v9.2-r3 — r4_03_slide_svg_diagrams_quiz_handouts.js ===
 * Wave 4 Feature Pack #3 (100% offline, zero external CDN dependencies):
 *   1. Live SVG Flowchart / Org-Chart / Mind-Map Generator
 *   2. Printable Speaker Handouts Publisher (2 / 3 / 4 / 6 slides per page)
 *   3. Interactive Quiz / Flashcard Slide Builder
 *
 * Self-contained IIFE module integrating with window.__sdsV6S7 and window.SDSCmd.
 * All DOM IDs, CSS classes, keyframes, and attributes strictly prefixed with r4SDia_.
 * Zero alert/confirm/prompt, zero backdrop-filter, 100dvh modal (never 100vw),
 * 40px+ tap targets, 16px mobile inputs, >=45s blob revoke delay, XSS-safe DOM rendering.
 */
(function () {
  'use strict';

  if (window.__sdsR4SlideStudioPro && typeof window.__sdsR4SlideStudioPro.open === 'function') return;

  var PREFIX = 'r4SDia_';
  var VERSION = 'v9.2-r3-wave4';
  var Z_MODAL = 98600;
  var STAGE_W = 1280;
  var STAGE_H = 720;
  var MAX_CANVAS_MP = 16700000; // <= 16.7 MP hard clamp
  var BLOB_REVOKE_MS = 60000;   // >= 45s hard requirement

  var _uidSeq = 1;
  function makeId(tag) {
    return PREFIX + (tag || 'id') + '_' + Date.now().toString(36) + '_' + (_uidSeq++).toString(36);
  }

  /* ================= Escaping & Safety Helpers ================= */
  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escXml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function isSafeImgSrc(src) {
    if (typeof src !== 'string') return false;
    var s = src.trim();
    return /^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(s) ||
      /^blob:/i.test(s) ||
      /^https?:\/\//i.test(s);
  }

  function safeColor(c, fallback) {
    if (typeof c !== 'string') return fallback || '#0f172a';
    var s = c.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
    if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(s)) return s;
    if (/^[a-zA-Z]{3,20}$/.test(s)) return s;
    return fallback || '#0f172a';
  }

  function sanitizeFilename(name, fallback) {
    var clean = String(name || fallback || 'export')
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80);
    return clean || (fallback || 'export');
  }

  function triggerBlobDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { if (a.parentNode) a.parentNode.removeChild(a); } catch (_) {}
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, BLOB_REVOKE_MS);
  }

  function truncateLabel(str, maxChars) {
    var s = String(str || '').trim();
    var m = maxChars || 34;
    return s.length > m ? s.slice(0, m - 1) + '…' : s;
  }

  function wrapSvgText(text, maxCharsPerLine, maxLines) {
    var raw = String(text || '').trim();
    if (!raw) return [''];
    var words = raw.split(/\s+/);
    var lines = [];
    var current = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!current) {
        current = w.length > maxCharsPerLine ? w.slice(0, maxCharsPerLine - 1) + '…' : w;
      } else if (current.length + 1 + w.length <= maxCharsPerLine) {
        current += ' ' + w;
      } else {
        lines.push(current);
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = truncateLabel(lines[maxLines - 1], maxCharsPerLine);
          return lines;
        }
        current = w.length > maxCharsPerLine ? w.slice(0, maxCharsPerLine - 1) + '…' : w;
      }
    }
    if (current) lines.push(current);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = truncateLabel(lines[maxLines - 1], maxCharsPerLine);
    }
    return lines;
  }

  /* ================= Host Slide Studio Bridge ================= */
  function getS7() {
    return window.__sdsV6S7 || null;
  }

  function getActiveDeck() {
    var s7 = getS7();
    if (s7 && typeof s7.activeDeck === 'function') {
      try { return s7.activeDeck() || null; } catch (_) {}
    }
    if (s7 && typeof s7.getState === 'function') {
      try {
        var st = s7.getState();
        if (st && Array.isArray(st.decks) && st.decks.length) {
          var idx = Math.max(0, Math.min(st.decks.length - 1, st.activeDeckIndex || 0));
          return st.decks[idx];
        }
      } catch (_) {}
    }
    return null;
  }

  function getActiveSlide() {
    var s7 = getS7();
    if (s7 && typeof s7.activeSlide === 'function') {
      try { return s7.activeSlide() || null; } catch (_) {}
    }
    var deck = getActiveDeck();
    if (deck && Array.isArray(deck.slides) && deck.slides.length) {
      var st = (s7 && typeof s7.getState === 'function') ? s7.getState() : null;
      var rawIdx = (st && typeof st.activeSlideIdx === 'number') ? st.activeSlideIdx : (deck.activeSlideIndex || 0);
      var idx = Math.max(0, Math.min(deck.slides.length - 1, rawIdx));
      return deck.slides[idx];
    }
    return null;
  }

  function pushUndoHost() {
    var s7 = getS7();
    if (!s7) return;
    if (typeof s7.pushUndo === 'function') {
      try { s7.pushUndo(); } catch (_) {}
    } else if (s7.core && typeof s7.core.pushUndo === 'function') {
      try { s7.core.pushUndo(); } catch (_) {}
    }
  }

  function refreshAndSaveHost() {
    var s7 = getS7();
    if (!s7) return;
    try {
      if (typeof s7.renderAll === 'function') s7.renderAll();
      else if (s7.core && typeof s7.core.renderAll === 'function') s7.core.renderAll();
    } catch (_) {}
    try {
      if (typeof s7.scheduleSave === 'function') s7.scheduleSave();
      else if (s7.core && typeof s7.core.scheduleSave === 'function') s7.core.scheduleSave();
    } catch (_) {}
  }

  function createHostElement(type, props) {
    var s7 = getS7();
    if (s7 && s7.core && typeof s7.core.createElement === 'function') {
      try { return s7.core.createElement(type, props); } catch (_) {}
    }
    var base = {
      id: makeId('el'),
      type: type || 'text',
      role: '',
      x: 100, y: 100, w: 480, h: 120,
      rot: 0,
      text: '',
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: 24,
      bold: false, italic: false, underline: false,
      align: 'left',
      lineHeight: 1.35,
      color: '#0f172a',
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 2,
      opacity: 1,
      shapeKind: 'rect',
      rows: null,
      src: '',
      aspectRatio: 0
    };
    return Object.assign(base, props || {});
  }

  /* ================= Color Themes for Diagrams ================= */
  var DIAGRAM_THEMES = {
    cobalt: {
      name: 'Cobalt Clean',
      bg: '#ffffff',
      rootFill: '#1d4ed8',
      rootText: '#ffffff',
      rootStroke: '#1e40af',
      palette: ['#2563eb', '#0284c7', '#4f46e5', '#0d9488', '#6366f1', '#0891b2'],
      nodeFill: '#eff6ff',
      nodeStroke: '#93c5fd',
      nodeText: '#0f172a',
      edge: '#64748b',
      edgeLabelBg: '#ffffff',
      edgeLabelText: '#334155'
    },
    emerald: {
      name: 'Emerald Studio',
      bg: '#ffffff',
      rootFill: '#047857',
      rootText: '#ffffff',
      rootStroke: '#065f46',
      palette: ['#059669', '#0d9488', '#16a34a', '#0284c7', '#65a30d', '#10b981'],
      nodeFill: '#ecfdf5',
      nodeStroke: '#6ee7b7',
      nodeText: '#064e3b',
      edge: '#475569',
      edgeLabelBg: '#ffffff',
      edgeLabelText: '#065f46'
    },
    sunset: {
      name: 'Sunset Amber',
      bg: '#fffaf5',
      rootFill: '#c2410c',
      rootText: '#ffffff',
      rootStroke: '#9a3412',
      palette: ['#ea580c', '#d97706', '#e11d48', '#b45309', '#dc2626', '#f59e0b'],
      nodeFill: '#ffedd5',
      nodeStroke: '#fdba74',
      nodeText: '#431407',
      edge: '#78716c',
      edgeLabelBg: '#fffaf5',
      edgeLabelText: '#7c2d12'
    },
    slate_dark: {
      name: 'Slate Dark',
      bg: '#0f172a',
      rootFill: '#6366f1',
      rootText: '#ffffff',
      rootStroke: '#818cf8',
      palette: ['#818cf8', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa'],
      nodeFill: '#1e293b',
      nodeStroke: '#475569',
      nodeText: '#f8fafc',
      edge: '#94a3b8',
      edgeLabelBg: '#0f172a',
      edgeLabelText: '#cbd5e1'
    },
    academic: {
      name: 'Academic Mono',
      bg: '#ffffff',
      rootFill: '#0f172a',
      rootText: '#ffffff',
      rootStroke: '#0f172a',
      palette: ['#334155', '#475569', '#1e3a8a', '#0c4a6e', '#374151', '#52525b'],
      nodeFill: '#f8fafc',
      nodeStroke: '#94a3b8',
      nodeText: '#0f172a',
      edge: '#475569',
      edgeLabelBg: '#ffffff',
      edgeLabelText: '#1e293b'
    }
  };

  /* ================= Diagram Parser (Indented Tree OR Edge List) ================= */
  function parseDiagramInput(rawText) {
    var lines = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    var cleanLines = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (!l.trim() || /^\s*(#|\/\/)/.test(l)) continue;
      cleanLines.push(l);
    }

    if (!cleanLines.length) {
      cleanLines = [
        'Product Launch',
        '  Discovery -> Design',
        '  Design -> Build',
        '  Build -> Launch'
      ];
    }

    var edgeRegex = /^\s*(.+?)\s*(?:-->|->|=>|→)\s*(.+?)(?:\s*:\s*(.+))?$/;
    var edgeCount = 0;
    for (var j = 0; j < cleanLines.length; j++) {
      if (edgeRegex.test(cleanLines[j])) edgeCount++;
    }

    var nodes = [];
    var nodeMap = Object.create(null);
    var edges = [];

    function ensureNode(label, depthHint) {
      var lbl = String(label || '').trim();
      if (!lbl) return null;
      var key = lbl.toLowerCase();
      if (!nodeMap[key]) {
        var n = {
          id: 'n' + nodes.length,
          label: lbl,
          depth: typeof depthHint === 'number' ? depthHint : 0,
          children: [],
          parents: []
        };
        nodeMap[key] = n;
        nodes.push(n);
      }
      return nodeMap[key];
    }

    if (edgeCount > 0) {
      // Edge-list mode
      for (var k = 0; k < cleanLines.length; k++) {
        var line = cleanLines[k].trim();
        var m = line.match(edgeRegex);
        if (m) {
          var fromN = ensureNode(m[1]);
          var toN = ensureNode(m[2]);
          var edgeLabel = m[3] ? m[3].trim() : '';
          if (fromN && toN && fromN !== toN) {
            edges.push({ from: fromN.id, to: toN.id, label: edgeLabel });
            if (fromN.children.indexOf(toN.id) === -1) fromN.children.push(toN.id);
            if (toN.parents.indexOf(fromN.id) === -1) toN.parents.push(fromN.id);
          }
        } else {
          ensureNode(line);
        }
      }
    } else {
      // Indented tree mode
      var stack = [];
      for (var t = 0; t < cleanLines.length; t++) {
        var raw = cleanLines[t].replace(/\t/g, '  ');
        var leadSpaces = raw.match(/^ */)[0].length;
        var text = raw.trim().replace(/^[-*•]\s+/, '');
        if (!text) continue;
        while (stack.length && stack[stack.length - 1].indent >= leadSpaces) {
          stack.pop();
        }
        var node = {
          id: 'n' + nodes.length,
          label: text,
          depth: stack.length,
          children: [],
          parents: []
        };
        nodes.push(node);
        nodeMap[node.id] = node;
        if (stack.length) {
          var parent = stack[stack.length - 1].node;
          parent.children.push(node.id);
          node.parents.push(parent.id);
          edges.push({ from: parent.id, to: node.id, label: '' });
        }
        stack.push({ indent: leadSpaces, node: node });
      }
    }

    var byId = Object.create(null);
    for (var b = 0; b < nodes.length; b++) byId[nodes[b].id] = nodes[b];

    // Compute roots & topological levels (cycle-safe BFS)
    var roots = nodes.filter(function (n) { return n.parents.length === 0; });
    if (!roots.length && nodes.length) roots = [nodes[0]];

    var levelById = Object.create(null);
    var queue = [];
    for (var r = 0; r < roots.length; r++) {
      levelById[roots[r].id] = 0;
      queue.push(roots[r].id);
    }
    var visited = Object.create(null);
    for (var q = 0; q < queue.length; q++) {
      var curId = queue[q];
      if (visited[curId]) continue;
      visited[curId] = true;
      var cur = byId[curId];
      var curLvl = levelById[curId] || 0;
      cur.depth = curLvl;
      for (var c = 0; c < cur.children.length; c++) {
        var cid = cur.children[c];
        if (levelById[cid] == null || (levelById[cid] < curLvl + 1 && !visited[cid])) {
          levelById[cid] = curLvl + 1;
        }
        if (!visited[cid]) queue.push(cid);
      }
    }
    for (var u = 0; u < nodes.length; u++) {
      if (levelById[nodes[u].id] == null) {
        levelById[nodes[u].id] = 0;
        nodes[u].depth = 0;
      }
    }

    return { nodes: nodes, edges: edges, byId: byId, roots: roots, levelById: levelById };
  }

  /* ================= Pure SVG Diagram Generator ================= */
  function buildDiagramSvg(inputText, options) {
    var opts = options || {};
    var type = opts.type || 'flowchart-td';
    var themeKey = DIAGRAM_THEMES[opts.theme] ? opts.theme : 'cobalt';
    var theme = DIAGRAM_THEMES[themeKey];
    var title = String(opts.title || '').trim();
    var parsed = parseDiagramInput(inputText);
    var nodes = parsed.nodes;
    var edges = parsed.edges;
    var byId = parsed.byId;
    var roots = parsed.roots;
    var levelById = parsed.levelById;

    var FONT = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    var markerId = 'r4SDiaArr_' + themeKey;
    var pos = Object.create(null);
    var nodeW = 168;
    var nodeH = 56;
    var padX = 48;
    var padY = title ? 76 : 42;
    var padBottom = 42;
    var totalW = 800;
    var totalH = 440;
    var edgeSvg = [];
    var nodeSvg = [];

    if (type === 'mind-map') {
      // Radial Mind-Map around primary root (or virtual root if multiple)
      var rootNode = roots[0];
      var centerNodes = roots.length === 1 ? rootNode.children.map(function (id) { return byId[id]; }).filter(Boolean)
        : roots;
      var cx = 480;
      var cy = title ? 310 : 280;
      totalW = 960;
      totalH = title ? 600 : 560;

      // DFS radial placement
      var placed = Object.create(null);
      placed[rootNode.id] = true;
      pos[rootNode.id] = { x: cx, y: cy, w: 176, h: 62, isRoot: true, colorIdx: -1 };

      function countLeaves(nid, seen) {
        if (seen[nid]) return 1;
        seen[nid] = true;
        var n = byId[nid];
        if (!n) return 1;
        var kids = n.children.filter(function (k) { return !seen[k] && !placed[k]; });
        if (!kids.length) return 1;
        var sum = 0;
        for (var i = 0; i < kids.length; i++) sum += countLeaves(kids[i], Object.assign({}, seen));
        return Math.max(1, sum);
      }

      var primaryKids = roots.length === 1 ? centerNodes : nodes.filter(function (n) { return n.id !== rootNode.id && n.parents.length === 0; });
      var weights = primaryKids.map(function (k) { return countLeaves(k.id, {}); });
      var weightSum = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
      var r1 = 195;
      var rStep = 148;
      var curAngle = -Math.PI / 2;

      function placeBranch(node, angleStart, angleSpan, radius, depth, colorIdx) {
        if (!node || placed[node.id]) return;
        placed[node.id] = true;
        var midAngle = angleStart + angleSpan / 2;
        var x = cx + Math.cos(midAngle) * radius;
        var y = cy + Math.sin(midAngle) * radius;
        var w = depth === 1 ? 148 : 128;
        var h = depth === 1 ? 46 : 40;
        pos[node.id] = { x: x, y: y, w: w, h: h, isRoot: false, colorIdx: colorIdx, depth: depth };

        var kids = node.children.filter(function (cid) { return !placed[cid] && byId[cid]; });
        if (kids.length) {
          var subWeights = kids.map(function (cid) { return countLeaves(cid, {}); });
          var subSum = subWeights.reduce(function (a, b) { return a + b; }, 0) || 1;
          var aCur = angleStart;
          for (var i = 0; i < kids.length; i++) {
            var span = (angleSpan * subWeights[i]) / subSum;
            placeBranch(byId[kids[i]], aCur, span, radius + rStep, depth + 1, colorIdx);
            aCur += span;
          }
        }
      }

      for (var pi = 0; pi < primaryKids.length; pi++) {
        var span = (Math.PI * 2 * weights[pi]) / weightSum;
        placeBranch(primaryKids[pi], curAngle, span, r1, 1, pi % theme.palette.length);
        curAngle += span;
      }

      // Place any disconnected nodes in a fallback outer ring
      var unplaced = nodes.filter(function (n) { return !placed[n.id]; });
      for (var ui = 0; ui < unplaced.length; ui++) {
        var ua = (Math.PI * 2 * ui) / Math.max(1, unplaced.length);
        pos[unplaced[ui].id] = {
          x: cx + Math.cos(ua) * (r1 + rStep),
          y: cy + Math.sin(ua) * (r1 + rStep),
          w: 128, h: 40, isRoot: false, colorIdx: ui % theme.palette.length, depth: 2
        };
      }

      // Recompute tight viewBox around placed nodes
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var ni = 0; ni < nodes.length; ni++) {
        var p = pos[nodes[ni].id];
        if (!p) continue;
        minX = Math.min(minX, p.x - p.w / 2);
        maxX = Math.max(maxX, p.x + p.w / 2);
        minY = Math.min(minY, p.y - p.h / 2);
        maxY = Math.max(maxY, p.y + p.h / 2);
      }
      var shiftX = padX - minX;
      var shiftY = padY - minY;
      for (var si = 0; si < nodes.length; si++) {
        var sp = pos[nodes[si].id];
        if (sp) { sp.x += shiftX; sp.y += shiftY; }
      }
      totalW = Math.max(640, Math.round(maxX - minX + padX * 2));
      totalH = Math.max(380, Math.round(maxY - minY + padY + padBottom));

      // Curved Bezier edges
      for (var ei = 0; ei < edges.length; ei++) {
        var e = edges[ei];
        var fp = pos[e.from];
        var tp = pos[e.to];
        if (!fp || !tp) continue;
        var strokeCol = tp.colorIdx >= 0 ? theme.palette[tp.colorIdx % theme.palette.length] : theme.edge;
        var mx = (fp.x + tp.x) / 2;
        var my = (fp.y + tp.y) / 2;
        var d = 'M ' + fp.x.toFixed(1) + ' ' + fp.y.toFixed(1) +
          ' Q ' + mx.toFixed(1) + ' ' + fp.y.toFixed(1) + ', ' + tp.x.toFixed(1) + ' ' + tp.y.toFixed(1);
        edgeSvg.push('<path d="' + d + '" fill="none" stroke="' + strokeCol + '" stroke-width="2.5" stroke-opacity="0.78" stroke-linecap="round"/>');
        if (e.label) {
          edgeSvg.push('<text x="' + mx.toFixed(1) + '" y="' + (my - 5).toFixed(1) + '" text-anchor="middle" font-family="' + FONT + '" font-size="11" font-weight="600" fill="' + theme.edgeLabelText + '">' + escXml(truncateLabel(e.label, 20)) + '</text>');
        }
      }

      // Render mind-map nodes
      for (var mni = 0; mni < nodes.length; mni++) {
        var mn = nodes[mni];
        var mp = pos[mn.id];
        if (!mp) continue;
        var accent = mp.colorIdx >= 0 ? theme.palette[mp.colorIdx % theme.palette.length] : theme.rootFill;
        var fill = mp.isRoot ? theme.rootFill : (mp.depth === 1 ? accent : theme.nodeFill);
        var stroke = mp.isRoot ? theme.rootStroke : accent;
        var textCol = (mp.isRoot || mp.depth === 1) ? '#ffffff' : theme.nodeText;
        var rx = mp.isRoot ? 31 : 20;
        var fSize = mp.isRoot ? 16 : (mp.depth === 1 ? 13 : 12);
        var lines = wrapSvgText(mn.label, mp.isRoot ? 18 : 16, 2);
        nodeSvg.push('<rect x="' + (mp.x - mp.w / 2).toFixed(1) + '" y="' + (mp.y - mp.h / 2).toFixed(1) + '" width="' + mp.w + '" height="' + mp.h + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (mp.isRoot ? 2.5 : 2) + '"/>');
        var startY = mp.y - ((lines.length - 1) * (fSize * 1.15)) / 2;
        for (var li = 0; li < lines.length; li++) {
          nodeSvg.push('<text x="' + mp.x.toFixed(1) + '" y="' + (startY + li * fSize * 1.15).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-size="' + fSize + '" font-weight="' + (mp.isRoot || mp.depth === 1 ? '700' : '600') + '" fill="' + textCol + '">' + escXml(lines[li]) + '</text>');
        }
      }
    } else if (type === 'org-chart') {
      // Hierarchical Org Chart Tree with orthogonal elbow connectors
      var gapX = 28;
      var gapY = 66;
      var seenSub = Object.create(null);
      var subWidth = Object.create(null);

      function calcSubW(nid) {
        if (seenSub[nid]) return nodeW;
        seenSub[nid] = true;
        var n = byId[nid];
        if (!n) return nodeW;
        var kids = n.children.filter(function (c) { return !seenSub[c] && byId[c]; });
        if (!kids.length) {
          subWidth[nid] = nodeW;
          return nodeW;
        }
        var sum = 0;
        for (var i = 0; i < kids.length; i++) {
          sum += calcSubW(kids[i]);
          if (i > 0) sum += gapX;
        }
        subWidth[nid] = Math.max(nodeW, sum);
        return subWidth[nid];
      }

      var placedOrg = Object.create(null);
      var totalForestW = 0;
      for (var ri = 0; ri < roots.length; ri++) {
        totalForestW += calcSubW(roots[ri].id);
        if (ri > 0) totalForestW += gapX * 1.5;
      }

      var maxDepth = 0;
      function layoutOrg(nid, leftX, depth, colorIdx) {
        if (placedOrg[nid]) return;
        placedOrg[nid] = true;
        maxDepth = Math.max(maxDepth, depth);
        var n = byId[nid];
        var sw = subWidth[nid] || nodeW;
        var x = leftX + sw / 2;
        var y = padY + depth * (nodeH + gapY) + nodeH / 2;
        pos[nid] = { x: x, y: y, w: nodeW, h: nodeH, isRoot: depth === 0, depth: depth, colorIdx: colorIdx };

        var kids = n.children.filter(function (c) { return !placedOrg[c] && byId[c]; });
        var curX = leftX;
        var kidsTotal = 0;
        for (var k = 0; k < kids.length; k++) kidsTotal += (subWidth[kids[k]] || nodeW) + (k > 0 ? gapX : 0);
        if (kidsTotal < sw) curX += (sw - kidsTotal) / 2;
        for (var j = 0; j < kids.length; j++) {
          var kw = subWidth[kids[j]] || nodeW;
          layoutOrg(kids[j], curX, depth + 1, depth === 0 ? (j % theme.palette.length) : colorIdx);
          curX += kw + gapX;
        }
      }

      var startX = padX;
      for (var rk = 0; rk < roots.length; rk++) {
        var rsw = subWidth[roots[rk].id] || nodeW;
        layoutOrg(roots[rk].id, startX, 0, rk % theme.palette.length);
        startX += rsw + gapX * 1.5;
      }

      // Place any disconnected nodes
      for (var dn = 0; dn < nodes.length; dn++) {
        if (!placedOrg[nodes[dn].id]) {
          pos[nodes[dn].id] = {
            x: startX + nodeW / 2,
            y: padY + nodeH / 2,
            w: nodeW, h: nodeH, isRoot: false, depth: 1, colorIdx: dn % theme.palette.length
          };
          startX += nodeW + gapX;
        }
      }

      totalW = Math.max(640, Math.round(Math.max(totalForestW + padX * 2, startX + padX)));
      totalH = Math.max(320, Math.round(padY + (maxDepth + 1) * nodeH + maxDepth * gapY + padBottom));

      // Orthogonal elbow connectors
      for (var oe = 0; oe < edges.length; oe++) {
        var edge = edges[oe];
        var f = pos[edge.from];
        var t = pos[edge.to];
        if (!f || !t) continue;
        var y1 = f.y + f.h / 2;
        var y2 = t.y - t.h / 2;
        var midY = (y1 + y2) / 2;
        var dPath = 'M ' + f.x.toFixed(1) + ' ' + y1.toFixed(1) +
          ' L ' + f.x.toFixed(1) + ' ' + midY.toFixed(1) +
          ' L ' + t.x.toFixed(1) + ' ' + midY.toFixed(1) +
          ' L ' + t.x.toFixed(1) + ' ' + y2.toFixed(1);
        edgeSvg.push('<path d="' + dPath + '" fill="none" stroke="' + theme.edge + '" stroke-width="2" stroke-linejoin="round"/>');
        if (edge.label) {
          edgeSvg.push('<text x="' + ((f.x + t.x) / 2).toFixed(1) + '" y="' + (midY - 5).toFixed(1) + '" text-anchor="middle" font-family="' + FONT + '" font-size="11" font-weight="600" fill="' + theme.edgeLabelText + '">' + escXml(truncateLabel(edge.label, 18)) + '</text>');
        }
      }

      // Render org cards with top accent bar
      for (var oi = 0; oi < nodes.length; oi++) {
        var on = nodes[oi];
        var op = pos[on.id];
        if (!op) continue;
        var barCol = op.isRoot ? theme.rootFill : theme.palette[op.colorIdx % theme.palette.length];
        var fillCol = op.isRoot ? theme.rootFill : theme.nodeFill;
        var strokeCol = op.isRoot ? theme.rootStroke : theme.nodeStroke;
        var txtCol = op.isRoot ? theme.rootText : theme.nodeText;
        var ox = op.x - op.w / 2;
        var oy = op.y - op.h / 2;
        nodeSvg.push('<rect x="' + ox.toFixed(1) + '" y="' + oy.toFixed(1) + '" width="' + op.w + '" height="' + op.h + '" rx="8" fill="' + fillCol + '" stroke="' + strokeCol + '" stroke-width="1.8"/>');
        if (!op.isRoot) {
          nodeSvg.push('<rect x="' + ox.toFixed(1) + '" y="' + oy.toFixed(1) + '" width="' + op.w + '" height="6" rx="3" fill="' + barCol + '"/>');
        }
        var oLines = wrapSvgText(on.label, 20, 2);
        var oStartY = op.y + (op.isRoot ? 0 : 2) - ((oLines.length - 1) * 15) / 2;
        for (var oli = 0; oli < oLines.length; oli++) {
          nodeSvg.push('<text x="' + op.x.toFixed(1) + '" y="' + (oStartY + oli * 15).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-size="13" font-weight="' + (op.isRoot ? '700' : '600') + '" fill="' + txtCol + '">' + escXml(oLines[oli]) + '</text>');
        }
      }
    } else {
      // Flowchart: Top-Down ('flowchart-td') or Left-Right ('flowchart-lr')
      var isLR = (type === 'flowchart-lr');
      var levels = [];
      for (var li2 = 0; li2 < nodes.length; li2++) {
        var lvl = levelById[nodes[li2].id] || 0;
        if (!levels[lvl]) levels[lvl] = [];
        levels[lvl].push(nodes[li2]);
      }
      var maxLevelCount = levels.length;
      var maxPerLevel = 1;
      for (var lc = 0; lc < levels.length; lc++) {
        if (levels[lc] && levels[lc].length > maxPerLevel) maxPerLevel = levels[lc].length;
      }

      var hGap = isLR ? 78 : 34;
      var vGap = isLR ? 28 : 66;
      if (isLR) {
        totalW = Math.max(640, padX * 2 + maxLevelCount * nodeW + Math.max(0, maxLevelCount - 1) * hGap);
        totalH = Math.max(320, padY + padBottom + maxPerLevel * nodeH + Math.max(0, maxPerLevel - 1) * vGap);
      } else {
        totalW = Math.max(640, padX * 2 + maxPerLevel * nodeW + Math.max(0, maxPerLevel - 1) * hGap);
        totalH = Math.max(320, padY + padBottom + maxLevelCount * nodeH + Math.max(0, maxLevelCount - 1) * vGap);
      }

      for (var lv = 0; lv < levels.length; lv++) {
        var group = levels[lv] || [];
        var gCount = group.length;
        for (var gi = 0; gi < gCount; gi++) {
          var gn = group[gi];
          if (isLR) {
            var spanH = gCount * nodeH + Math.max(0, gCount - 1) * vGap;
            var gx = padX + lv * (nodeW + hGap) + nodeW / 2;
            var gy = padY + (totalH - padY - padBottom - spanH) / 2 + gi * (nodeH + vGap) + nodeH / 2;
            pos[gn.id] = { x: gx, y: gy, w: nodeW, h: nodeH, isRoot: lv === 0, level: lv, colorIdx: gi % theme.palette.length };
          } else {
            var spanW = gCount * nodeW + Math.max(0, gCount - 1) * hGap;
            var tx = (totalW - spanW) / 2 + gi * (nodeW + hGap) + nodeW / 2;
            var ty = padY + lv * (nodeH + vGap) + nodeH / 2;
            pos[gn.id] = { x: tx, y: ty, w: nodeW, h: nodeH, isRoot: lv === 0, level: lv, colorIdx: gi % theme.palette.length };
          }
        }
      }

      // Draw directed edges with arrowheads
      for (var fe = 0; fe < edges.length; fe++) {
        var fEdge = edges[fe];
        var fp2 = pos[fEdge.from];
        var tp2 = pos[fEdge.to];
        if (!fp2 || !tp2) continue;
        var sx, sy, ex, ey, pathD, lblX, lblY;
        if (isLR) {
          sx = fp2.x + fp2.w / 2;
          sy = fp2.y;
          ex = tp2.x - tp2.w / 2 - 2;
          ey = tp2.y;
          var cx1 = sx + (ex - sx) * 0.5;
          pathD = 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' C ' + cx1.toFixed(1) + ' ' + sy.toFixed(1) + ', ' + cx1.toFixed(1) + ' ' + ey.toFixed(1) + ', ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
          lblX = (sx + ex) / 2;
          lblY = (sy + ey) / 2 - 7;
        } else {
          sx = fp2.x;
          sy = fp2.y + fp2.h / 2;
          ex = tp2.x;
          ey = tp2.y - tp2.h / 2 - 2;
          var cy1 = sy + (ey - sy) * 0.5;
          pathD = 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' C ' + sx.toFixed(1) + ' ' + cy1.toFixed(1) + ', ' + ex.toFixed(1) + ' ' + cy1.toFixed(1) + ', ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
          lblX = (sx + ex) / 2;
          lblY = (sy + ey) / 2;
        }
        edgeSvg.push('<path d="' + pathD + '" fill="none" stroke="' + theme.edge + '" stroke-width="2" marker-end="url(#' + markerId + ')"/>');
        if (fEdge.label) {
          var elText = truncateLabel(fEdge.label, 18);
          var lw = Math.max(36, elText.length * 6.8 + 10);
          edgeSvg.push('<rect x="' + (lblX - lw / 2).toFixed(1) + '" y="' + (lblY - 9).toFixed(1) + '" width="' + lw.toFixed(1) + '" height="18" rx="9" fill="' + theme.edgeLabelBg + '" stroke="' + theme.nodeStroke + '" stroke-width="1"/>');
          edgeSvg.push('<text x="' + lblX.toFixed(1) + '" y="' + (lblY + 1).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-size="10.5" font-weight="600" fill="' + theme.edgeLabelText + '">' + escXml(elText) + '</text>');
        }
      }

      // Render flowchart nodes
      for (var fi = 0; fi < nodes.length; fi++) {
        var fn = nodes[fi];
        var fp3 = pos[fn.id];
        if (!fp3) continue;
        var fFill = fp3.isRoot ? theme.rootFill : theme.nodeFill;
        var fStroke = fp3.isRoot ? theme.rootStroke : theme.palette[(fp3.level + fp3.colorIdx) % theme.palette.length];
        var fText = fp3.isRoot ? theme.rootText : theme.nodeText;
        var fLines = wrapSvgText(fn.label, 20, 2);
        nodeSvg.push('<rect x="' + (fp3.x - fp3.w / 2).toFixed(1) + '" y="' + (fp3.y - fp3.h / 2).toFixed(1) + '" width="' + fp3.w + '" height="' + fp3.h + '" rx="10" fill="' + fFill + '" stroke="' + fStroke + '" stroke-width="2"/>');
        var fStartY = fp3.y - ((fLines.length - 1) * 15) / 2;
        for (var fli = 0; fli < fLines.length; fli++) {
          nodeSvg.push('<text x="' + fp3.x.toFixed(1) + '" y="' + (fStartY + fli * 15).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-family="' + FONT + '" font-size="13" font-weight="' + (fp3.isRoot ? '700' : '600') + '" fill="' + fText + '">' + escXml(fLines[fli]) + '</text>');
        }
      }
    }

    var titleSvg = title
      ? '<text x="' + (totalW / 2).toFixed(1) + '" y="36" text-anchor="middle" font-family="' + FONT + '" font-size="20" font-weight="700" fill="' + (themeKey === 'slate_dark' ? '#f8fafc' : '#0f172a') + '">' + escXml(truncateLabel(title, 60)) + '</text>'
      : '';

    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + totalW + ' ' + totalH + '" width="' + totalW + '" height="' + totalH + '">\n' +
      '  <defs>\n' +
      '    <marker id="' + markerId + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">\n' +
      '      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="' + theme.edge + '"/>\n' +
      '    </marker>\n' +
      '  </defs>\n' +
      '  <rect width="100%" height="100%" fill="' + theme.bg + '"/>\n' +
      (titleSvg ? '  ' + titleSvg + '\n' : '') +
      '  <g>\n    ' + edgeSvg.join('\n    ') + '\n  </g>\n' +
      '  <g>\n    ' + nodeSvg.join('\n    ') + '\n  </g>\n' +
      '</svg>';
  }

  /* ================= SVG -> Clamped High-DPI PNG Converter ================= */
  function svgToPngDataUrl(svgString, scale) {
    return new Promise(function (resolve, reject) {
      var wMatch = svgString.match(/\bwidth="(\d+(?:\.\d+)?)"/);
      var hMatch = svgString.match(/\bheight="(\d+(?:\.\d+)?)"/);
      var baseW = wMatch ? Math.max(100, Number(wMatch[1])) : 960;
      var baseH = hMatch ? Math.max(100, Number(hMatch[1])) : 540;
      var reqScale = Math.max(1, Math.min(3, Number(scale) || 2));

      // Clamp total canvas pixels strictly <= 16.7 MP
      var outW = Math.round(baseW * reqScale);
      var outH = Math.round(baseH * reqScale);
      if (outW * outH > MAX_CANVAS_MP) {
        var factor = Math.sqrt(MAX_CANVAS_MP / (outW * outH));
        outW = Math.max(1, Math.floor(outW * factor));
        outH = Math.max(1, Math.floor(outH * factor));
      }

      var svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(svgBlob);
      var img = new Image();
      img.onload = function () {
        var canvas = null;
        try {
          canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.track === 'function') {
            try { window.SDSCanvasGuard.track('r4_slide_svg', canvas); } catch (_) {}
          }
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, outW, outH);
          var pngUrl = canvas.toDataURL('image/png');
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, BLOB_REVOKE_MS);
          resolve({ dataUrl: pngUrl, width: outW, height: outH, aspectRatio: baseW / baseH });
        } catch (err) {
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, BLOB_REVOKE_MS);
          reject(err);
        } finally {
          if (canvas) {
            if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.release === 'function') {
              try { window.SDSCanvasGuard.release('r4_slide_svg'); } catch (_) {}
            }
            try { canvas.width = 0; canvas.height = 0; } catch (_) {}
          }
        }
      };
      img.onerror = function () {
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, BLOB_REVOKE_MS);
        reject(new Error('Could not rasterize SVG in browser canvas.'));
      };
      img.src = url;
    });
  }

  /* ================= Printable Speaker Handouts Publisher ================= */
  function extractSlideTitle(slide, idx) {
    if (!slide) return 'Slide ' + (idx + 1);
    var els = Array.isArray(slide.elements) ? slide.elements : [];
    for (var i = 0; i < els.length; i++) {
      if (els[i] && els[i].role === 'title' && String(els[i].text || '').trim()) {
        return String(els[i].text).trim().split('\n')[0].slice(0, 90);
      }
    }
    for (var j = 0; j < els.length; j++) {
      if (els[j] && els[j].type === 'text' && String(els[j].text || '').trim()) {
        return String(els[j].text).trim().split('\n')[0].slice(0, 90);
      }
    }
    return 'Slide ' + (idx + 1);
  }

  function renderSlideCardHtml(slide) {
    var bg = safeColor(slide && slide.bg, '#ffffff');
    var els = Array.isArray(slide && slide.elements) ? slide.elements : [];
    var parts = [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el || el.hidden) continue;
      var left = ((Number(el.x) || 0) / STAGE_W * 100).toFixed(2) + '%';
      var top = ((Number(el.y) || 0) / STAGE_H * 100).toFixed(2) + '%';
      var w = ((Number(el.w) || 120) / STAGE_W * 100).toFixed(2) + '%';
      var h = ((Number(el.h) || 60) / STAGE_H * 100).toFixed(2) + '%';
      var opacity = el.opacity != null ? Math.max(0, Math.min(1, Number(el.opacity))) : 1;

      if (el.type === 'image' && isSafeImgSrc(el.src)) {
        parts.push(
          '<img alt="" src="' + escHtml(el.src) + '" style="position:absolute;left:' + left + ';top:' + top +
          ';width:' + w + ';height:' + h + ';object-fit:contain;opacity:' + opacity + ';">'
        );
      } else if (el.type === 'shape') {
        var fill = safeColor(el.fill, 'transparent');
        var stroke = safeColor(el.stroke, 'transparent');
        var br = el.shapeKind === 'ellipse' ? '999px' : ((el.shapeKind === 'roundRect' || el.shapeKind === 'roundrect') ? '8px' : '2px');
        parts.push(
          '<div style="position:absolute;left:' + left + ';top:' + top + ';width:' + w + ';height:' + h +
          ';background:' + fill + ';border:1px solid ' + stroke + ';border-radius:' + br +
          ';opacity:' + opacity + ';box-sizing:border-box;"></div>'
        );
      } else if (el.type === 'table' && Array.isArray(el.rows)) {
        var rowsHtml = '';
        for (var r = 0; r < Math.min(el.rows.length, 6); r++) {
          var row = el.rows[r];
          if (!Array.isArray(row)) continue;
          rowsHtml += '<tr>';
          for (var c = 0; c < Math.min(row.length, 5); c++) {
            rowsHtml += '<td style="border:1px solid #cbd5e1;padding:1px 3px;font-size:5.5pt;overflow:hidden;">' + escHtml(truncateLabel(row[c], 20)) + '</td>';
          }
          rowsHtml += '</tr>';
        }
        parts.push(
          '<div style="position:absolute;left:' + left + ';top:' + top + ';width:' + w + ';height:' + h +
          ';overflow:hidden;"><table style="width:100%;border-collapse:collapse;">' + rowsHtml + '</table></div>'
        );
      } else if (el.type === 'text') {
        var fPct = Math.max(5, Math.min(18, (Number(el.fontSize) || 20) * 0.25));
        var col = safeColor(el.color, '#0f172a');
        var bgEl = el.fill && el.fill !== 'transparent' ? 'background:' + safeColor(el.fill, 'transparent') + ';' : '';
        var bdrEl = el.stroke && el.stroke !== 'transparent' ? 'border:1px solid ' + safeColor(el.stroke, 'transparent') + ';' : '';
        var fw = el.bold ? 'font-weight:700;' : 'font-weight:400;';
        var fi = el.italic ? 'font-style:italic;' : '';
        var ta = (el.align === 'center' || el.align === 'right') ? 'text-align:' + el.align + ';' : 'text-align:left;';
        parts.push(
          '<div style="position:absolute;left:' + left + ';top:' + top + ';width:' + w + ';height:' + h +
          ';color:' + col + ';' + bgEl + bdrEl + fw + fi + ta +
          'font-size:' + fPct.toFixed(1) + 'pt;line-height:1.25;overflow:hidden;white-space:pre-wrap;box-sizing:border-box;padding:2px 3px;opacity:' + opacity + ';">' +
          escHtml(el.text || '') + '</div>'
        );
      }
    }
    return '<div class="slide-frame" style="background:' + bg + ';">' + parts.join('') + '</div>';
  }

  function exportHandoutsHtml(deck, options) {
    var opts = options || {};
    var targetDeck = deck || getActiveDeck();
    var slides = (targetDeck && Array.isArray(targetDeck.slides)) ? targetDeck.slides : [];
    var allowedPerPage = [2, 3, 4, 6];
    var perPage = Number(opts.slidesPerPage) || 3;
    if (allowedPerPage.indexOf(perPage) === -1) perPage = 3;
    var includeNotes = opts.includeNotes !== false;
    var includeTitles = opts.includeTitles !== false;
    var includeRuledLines = opts.includeRuledLines != null ? Boolean(opts.includeRuledLines) : (perPage === 3);
    var deckTitle = String((targetDeck && targetDeck.title) || opts.title || 'Presentation Handouts').trim();
    var dateStr = new Date().toLocaleDateString();

    var pageChunks = [];
    for (var i = 0; i < slides.length; i += perPage) {
      pageChunks.push({ startIdx: i, items: slides.slice(i, i + perPage) });
    }
    if (!pageChunks.length) {
      pageChunks.push({ startIdx: 0, items: [] });
    }

    var ruledBlock = '';
    if (includeRuledLines) {
      var lineCount = perPage === 3 ? 6 : 3;
      var linesArr = [];
      for (var ln = 0; ln < lineCount; ln++) linesArr.push('<div class="ruled-line"></div>');
      ruledBlock = '<div class="ruled-lines"><div class="ruled-label">Notes</div>' + linesArr.join('') + '</div>';
    }

    var pagesHtml = pageChunks.map(function (chunk, pIdx) {
      var itemsHtml = chunk.items.map(function (sl, offset) {
        var sIdx = chunk.startIdx + offset;
        var sTitle = extractSlideTitle(sl, sIdx);
        var notes = String((sl && sl.notes) || '').trim();
        var titleHtml = includeTitles
          ? '<div class="card-title"><span class="badge">#' + (sIdx + 1) + '</span> ' + escHtml(sTitle) + '</div>'
          : '<div class="card-title"><span class="badge">Slide ' + (sIdx + 1) + '</span></div>';
        var notesHtml = (includeNotes && notes)
          ? '<div class="speaker-notes"><strong>Speaker Notes:</strong> ' + escHtml(notes) + '</div>'
          : '';
        if (perPage === 3) {
          return '<div class="handout-row">' +
            '<div class="row-left">' + titleHtml + renderSlideCardHtml(sl) + '</div>' +
            '<div class="row-right">' + notesHtml + ruledBlock + '</div>' +
            '</div>';
        }
        return '<div class="handout-cell">' + titleHtml + renderSlideCardHtml(sl) + notesHtml + (includeRuledLines ? ruledBlock : '') + '</div>';
      }).join('');

      if (!chunk.items.length) {
        itemsHtml = '<div class="empty-msg">No slides in active deck.</div>';
      }

      return '<section class="sheet per-' + perPage + '">' +
        '<header class="sheet-hdr">' +
        '  <div class="deck-title">' + escHtml(deckTitle) + '</div>' +
        '  <div class="sheet-meta">' + escHtml(dateStr) + ' &bull; ' + perPage + ' slides/page &bull; Page ' + (pIdx + 1) + ' of ' + pageChunks.length + '</div>' +
        '</header>' +
        '<div class="sheet-body grid-' + perPage + '">' + itemsHtml + '</div>' +
        '</section>';
    }).join('\n');

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>' + escHtml(deckTitle) + ' — Handouts</title>\n' +
      '<style>\n' +
      '  @page { size: letter portrait; margin: 12mm; }\n' +
      '  * { box-sizing: border-box; }\n' +
      '  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #f1f5f9; }\n' +
      '  .sheet { background: #fff; width: 210mm; min-height: 274mm; margin: 16px auto; padding: 12mm; border-radius: 6px; box-shadow: 0 2px 10px rgba(15,23,42,.12); page-break-after: always; display: flex; flex-direction: column; }\n' +
      '  .sheet:last-child { page-break-after: auto; }\n' +
      '  .sheet-hdr { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 12px; gap: 12px; }\n' +
      '  .deck-title { font-size: 14pt; font-weight: 700; }\n' +
      '  .sheet-meta { font-size: 8.5pt; color: #475569; white-space: nowrap; }\n' +
      '  .sheet-body { flex: 1; display: grid; gap: 14px; align-content: start; }\n' +
      '  .grid-2 { grid-template-columns: 1fr; }\n' +
      '  .grid-3 { grid-template-columns: 1fr; gap: 18px; }\n' +
      '  .grid-4 { grid-template-columns: 1fr 1fr; }\n' +
      '  .grid-6 { grid-template-columns: 1fr 1fr; gap: 10px; }\n' +
      '  .handout-row { display: grid; grid-template-columns: 54% 1fr; gap: 16px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; break-inside: avoid; }\n' +
      '  .handout-cell { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; break-inside: avoid; }\n' +
      '  .card-title { font-size: 9.5pt; font-weight: 700; margin-bottom: 6px; color: #0f172a; display: flex; align-items: center; gap: 6px; }\n' +
      '  .badge { background: #1d4ed8; color: #fff; font-size: 7.5pt; font-weight: 700; padding: 2px 6px; border-radius: 4px; }\n' +
      '  .slide-frame { position: relative; width: 100%; aspect-ratio: 16 / 9; border: 1px solid #94a3b8; border-radius: 3px; overflow: hidden; }\n' +
      '  .speaker-notes { margin-top: 6px; font-size: 8.2pt; line-height: 1.4; color: #334155; background: #f8fafc; border-left: 3px solid #2563eb; padding: 5px 8px; white-space: pre-wrap; }\n' +
      '  .ruled-lines { margin-top: 8px; }\n' +
      '  .ruled-label { font-size: 7.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #64748b; margin-bottom: 4px; }\n' +
      '  .ruled-line { border-bottom: 1px solid #cbd5e1; height: 22px; }\n' +
      '  .empty-msg { text-align: center; padding: 48px; color: #64748b; font-size: 12pt; }\n' +
      '  @media print {\n' +
      '    body { background: #fff; }\n' +
      '    .sheet { width: auto; min-height: auto; margin: 0; padding: 0; border-radius: 0; box-shadow: none; }\n' +
      '  }\n' +
      '</style>\n</head>\n<body>\n' + pagesHtml + '\n</body>\n</html>';
  }

  /* ================= Interactive Quiz / Flashcard Slide Builder ================= */
  function insertQuizSlide(quizData) {
    var deck = getActiveDeck();
    if (!deck) {
      return { ok: false, error: 'No active slide deck found. Open Slides first.' };
    }
    if (!Array.isArray(deck.slides)) deck.slides = [];

    var d = quizData || {};
    var mode = d.mode === 'flashcard' ? 'flashcard' : 'mcq';
    var question = String(d.question || '').trim() || (mode === 'flashcard' ? 'What is the main takeaway?' : 'Which option is correct?');
    var explanation = String(d.explanation || '').trim();
    var hint = String(d.hint || '').trim();
    var tag = String(d.tag || (mode === 'flashcard' ? 'FLASHCARD' : 'QUICK QUIZ')).trim();

    var answerText = '';
    var els = [];

    // Header badge
    els.push(createHostElement('shape', {
      role: 'accent', shapeKind: 'roundRect', x: 70, y: 40, w: 220, h: 42,
      fill: mode === 'flashcard' ? '#047857' : '#1d4ed8', stroke: 'transparent'
    }));
    els.push(createHostElement('text', {
      role: 'badge', x: 70, y: 40, w: 220, h: 42,
      fontSize: 18, bold: true, align: 'center', color: '#ffffff',
      text: tag.toUpperCase()
    }));

    // Question card
    els.push(createHostElement('text', {
      role: 'title', x: 70, y: 100, w: 1140, h: mode === 'flashcard' ? 220 : 120,
      fontSize: mode === 'flashcard' ? 38 : 32, bold: true, color: '#0f172a',
      fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 2,
      text: question
    }));

    if (mode === 'mcq') {
      var options = Array.isArray(d.options) && d.options.length ? d.options.slice(0, 4) : ['Option A', 'Option B', 'Option C', 'Option D'];
      while (options.length < 4) options.push('Option ' + String.fromCharCode(65 + options.length));
      var correctIdx = Math.max(0, Math.min(3, Number(d.correctIndex) || 0));
      var letters = ['A', 'B', 'C', 'D'];

      for (var i = 0; i < 4; i++) {
        var col = i % 2;
        var row = Math.floor(i / 2);
        var ox = 70 + col * 585;
        var oy = 250 + row * 126;
        els.push(createHostElement('text', {
          role: 'quiz_option', x: ox, y: oy, w: 555, h: 104,
          fontSize: 22, color: '#1e293b',
          fill: '#ffffff', stroke: '#94a3b8', strokeWidth: 2,
          text: letters[i] + '.  ' + String(options[i] || '').trim()
        }));
      }

      answerText = 'Correct Answer: ' + letters[correctIdx] + ' — ' + String(options[correctIdx] || '').trim() +
        (explanation ? '\n' + explanation : '');
    } else {
      // Flashcard Q&A
      if (hint) {
        els.push(createHostElement('text', {
          role: 'hint', x: 70, y: 344, w: 1140, h: 66,
          fontSize: 20, italic: true, color: '#475569',
          fill: '#fffbeb', stroke: '#fcd34d', strokeWidth: 1.5,
          text: 'Hint: ' + hint
        }));
      }
      answerText = String(d.answer || '').trim() || 'Answer goes here.';
      if (explanation) answerText += '\n' + explanation;
    }

    // Hidden Reveal Answer Box (integrated with progressiveReveal)
    els.push(createHostElement('text', {
      role: 'answer_reveal',
      x: 70, y: mode === 'flashcard' ? 440 : 518, w: 1140, h: mode === 'flashcard' ? 210 : 148,
      fontSize: 22, bold: true, color: '#065f46',
      fill: '#ecfdf5', stroke: '#10b981', strokeWidth: 2.5,
      hidden: true,
      quizReveal: true,
      text: 'ANSWER (Reveal):\n' + answerText
    }));

    var notesText = '[Quiz/Flashcard — ' + tag + ']\nQ: ' + question + '\n' + answerText + (hint ? '\nHint: ' + hint : '');

    var s7 = getS7();
    var slideObj = null;
    if (s7 && s7.core && typeof s7.core.createSlide === 'function') {
      try {
        slideObj = s7.core.createSlide('blank', 'clean_light', {
          bg: '#ffffff',
          progressiveReveal: true,
          notes: notesText,
          elements: els,
          quizMeta: { mode: mode, tag: tag, answerRevealed: false }
        });
      } catch (_) {}
    }
    if (!slideObj) {
      slideObj = {
        id: makeId('sl'),
        layout: 'blank',
        bg: '#ffffff',
        progressiveReveal: true,
        notes: notesText,
        elements: els,
        quizMeta: { mode: mode, tag: tag, answerRevealed: false }
      };
    }

    pushUndoHost();
    deck.slides.push(slideObj);
    var s7Host = getS7();
    var s7St = (s7Host && typeof s7Host.getState === 'function') ? s7Host.getState() : null;
    if (s7St && typeof s7St.activeSlideIdx === 'number') {
      s7St.activeSlideIdx = deck.slides.length - 1;
    } else if (typeof deck.activeSlideIndex === 'number') {
      deck.activeSlideIndex = deck.slides.length - 1;
    }
    refreshAndSaveHost();
    return { ok: true, slide: slideObj, index: deck.slides.length - 1 };
  }

  /* ================= Styles (unique prefix r4SDia_, zero backdrop-filter) ================= */
  function ensureStyles() {
    var id = PREFIX + 'styles';
    if (document.getElementById(id)) return;
    var st = document.createElement('style');
    st.id = id;
    st.textContent = [
      '.' + PREFIX + 'overlay{position:fixed;inset:0;z-index:' + Z_MODAL + ';background:rgba(15,23,42,.62);display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;}',
      '.' + PREFIX + 'modal{width:100%;max-width:1040px;height:calc(100dvh - 16px);max-height:920px;background:#ffffff;color:#0f172a;border-radius:14px;box-shadow:0 20px 50px rgba(15,23,42,.28);display:flex;flex-direction:column;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}',
      '.' + PREFIX + 'hdr{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#0f172a;color:#f8fafc;gap:10px;flex-shrink:0;}',
      '.' + PREFIX + 'title{font-size:16px;font-weight:700;display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.' + PREFIX + 'close{min-width:42px;min-height:42px;border:1px solid #334155;background:#1e293b;color:#f8fafc;border-radius:10px;font-size:18px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.' + PREFIX + 'close:hover{background:#334155;}',
      '.' + PREFIX + 'tabs{display:flex;gap:6px;padding:8px 12px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;flex-shrink:0;overflow-x:auto;}',
      '.' + PREFIX + 'tab{min-height:42px;padding:0 14px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;}',
      '.' + PREFIX + 'tab[aria-selected="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}',
      '.' + PREFIX + 'body{flex:1;overflow-y:auto;padding:14px;-webkit-overflow-scrolling:touch;}',
      '.' + PREFIX + 'grid{display:grid;grid-template-columns:1fr 1.25fr;gap:14px;}',
      '.' + PREFIX + 'panel{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px;min-width:0;}',
      '.' + PREFIX + 'label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;color:#334155;}',
      '.' + PREFIX + 'input,.' + PREFIX + 'select,.' + PREFIX + 'textarea{width:100%;min-height:42px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:16px;font-family:inherit;box-sizing:border-box;}',
      '.' + PREFIX + 'textarea{min-height:150px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:16px;line-height:1.45;}',
      '.' + PREFIX + 'row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.' + PREFIX + 'btn{min-height:42px;padding:0 14px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:9px;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;}',
      '.' + PREFIX + 'btn:hover{background:#f1f5f9;}',
      '.' + PREFIX + 'btnPri{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}',
      '.' + PREFIX + 'btnPri:hover{background:#1e40af;}',
      '.' + PREFIX + 'btnOk{background:#047857;color:#fff;border-color:#047857;}',
      '.' + PREFIX + 'btnOk:hover{background:#065f46;}',
      '.' + PREFIX + 'preview{background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:10px;min-height:260px;display:flex;align-items:center;justify-content:center;overflow:auto;}',
      '.' + PREFIX + 'preview img{max-width:100%;max-height:440px;display:block;border-radius:6px;}',
      '.' + PREFIX + 'iframe{width:100%;height:420px;border:1px solid #cbd5e1;border-radius:10px;background:#e2e8f0;}',
      '.' + PREFIX + 'checkRow{display:flex;align-items:center;gap:8px;min-height:40px;font-size:14px;font-weight:600;color:#334155;cursor:pointer;}',
      '.' + PREFIX + 'checkRow input{width:20px;height:20px;}',
      '.' + PREFIX + 'quizCard{background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;}',
      '.' + PREFIX + 'quizBadge{align-self:flex-start;background:#1d4ed8;color:#fff;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;letter-spacing:.04em;}',
      '.' + PREFIX + 'quizQ{font-size:18px;font-weight:700;color:#0f172a;line-height:1.35;}',
      '.' + PREFIX + 'quizOptGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
      '.' + PREFIX + 'quizOpt{min-height:44px;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:9px;background:#f8fafc;color:#0f172a;font-size:14px;font-weight:600;text-align:left;cursor:pointer;}',
      '.' + PREFIX + 'quizOpt.is-correct{background:#ecfdf5;border-color:#059669;color:#065f46;}',
      '.' + PREFIX + 'quizOpt.is-wrong{background:#fef2f2;border-color:#dc2626;color:#991b1b;}',
      '.' + PREFIX + 'ansBox{background:#ecfdf5;border:1.5px solid #10b981;border-radius:9px;padding:12px;color:#065f46;font-size:14px;font-weight:600;white-space:pre-wrap;}',
      '.' + PREFIX + 'hintBox{background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:8px 10px;color:#92400e;font-size:13px;font-style:italic;}',
      '.' + PREFIX + 'toast{padding:8px 14px;font-size:13px;font-weight:600;background:#0f172a;color:#f8fafc;border-top:1px solid #1e293b;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;min-height:38px;}',
      '.' + PREFIX + 'toast.is-ok{background:#065f46;}',
      '.' + PREFIX + 'toast.is-err{background:#991b1b;}',
      '@media (max-width:780px){',
      '  .' + PREFIX + 'grid{grid-template-columns:1fr;}',
      '  .' + PREFIX + 'quizOptGrid{grid-template-columns:1fr;}',
      '  .' + PREFIX + 'overlay{padding:0;}',
      '  .' + PREFIX + 'modal{height:100dvh;max-height:100dvh;border-radius:0;}',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ================= Modal State & UI ================= */
  var _overlay = null;
  var _activeTab = 'diagrams';
  var _toastEl = null;
  var _toastTimer = null;

  var _diagState = {
    type: 'flowchart-td',
    theme: 'cobalt',
    title: 'Product Launch Flow',
    text: 'Idea -> Research : validate\nResearch -> Design\nDesign -> Build\nBuild -> QA\nQA -> Launch'
  };

  var _handoutState = {
    slidesPerPage: 3,
    includeTitles: true,
    includeNotes: true,
    includeRuledLines: true
  };

  var _quizState = {
    mode: 'mcq',
    tag: 'Quick Quiz',
    question: 'Which layout is ideal for speaker handouts with blank note lines?',
    options: ['1 slide per page', '3 slides per page', '6 slides per page', 'Full-screen only'],
    correctIndex: 1,
    answer: '3 slides per page pairs each slide thumbnail with ruled note lines beside it.',
    hint: 'Think about the classic PowerPoint handout layout.',
    explanation: '3-per-page leaves clean ruled space on the right for audience notes.',
    revealed: false,
    pickedIdx: -1
  };

  function setToast(msg, kind) {
    if (!_toastEl) return;
    _toastEl.textContent = String(msg || '');
    _toastEl.className = PREFIX + 'toast' + (kind === 'ok' ? ' is-ok' : (kind === 'err' ? ' is-err' : ''));
    if (_toastTimer) clearTimeout(_toastTimer);
    if (kind) {
      _toastTimer = setTimeout(function () {
        if (_toastEl) _toastEl.className = PREFIX + 'toast';
      }, 4500);
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function renderDiagramsTab(container) {
    container.textContent = '';
    var grid = el('div', PREFIX + 'grid');

    var left = el('div', PREFIX + 'panel');
    var right = el('div', PREFIX + 'panel');

    // Type selector
    var typeLabel = el('label', PREFIX + 'label', 'Diagram Type');
    var typeSel = el('select', PREFIX + 'select');
    [
      ['flowchart-td', 'Flowchart (Top-Down)'],
      ['flowchart-lr', 'Flowchart (Left-Right)'],
      ['org-chart', 'Org Chart (Tree)'],
      ['mind-map', 'Radial Mind-Map']
    ].forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt[0];
      o.textContent = opt[1];
      if (_diagState.type === opt[0]) o.selected = true;
      typeSel.appendChild(o);
    });
    typeLabel.appendChild(typeSel);

    // Theme selector
    var themeLabel = el('label', PREFIX + 'label', 'Color Theme');
    var themeSel = el('select', PREFIX + 'select');
    Object.keys(DIAGRAM_THEMES).forEach(function (k) {
      var o = document.createElement('option');
      o.value = k;
      o.textContent = DIAGRAM_THEMES[k].name;
      if (_diagState.theme === k) o.selected = true;
      themeSel.appendChild(o);
    });
    themeLabel.appendChild(themeSel);

    // Title input
    var titleLabel = el('label', PREFIX + 'label', 'Diagram Title (optional)');
    var titleInp = el('input', PREFIX + 'input');
    titleInp.type = 'text';
    titleInp.value = _diagState.title;
    titleInp.placeholder = 'e.g. Q4 Engineering Org Chart';
    titleLabel.appendChild(titleInp);

    // Text input
    var textLabel = el('label', PREFIX + 'label', 'Indented Tree or Edge List (A -> B : label)');
    var textArea = el('textarea', PREFIX + 'textarea');
    textArea.value = _diagState.text;
    textArea.placeholder = 'CEO\n  VP Eng\n    Backend\n    Frontend\n  VP Design';
    textLabel.appendChild(textArea);

    // Quick sample buttons
    var sampleRow = el('div', PREFIX + 'row');
    var btnSampleFlow = el('button', PREFIX + 'btn', 'Flow Sample');
    btnSampleFlow.type = 'button';
    var btnSampleOrg = el('button', PREFIX + 'btn', 'Org Sample');
    btnSampleOrg.type = 'button';
    var btnSampleMind = el('button', PREFIX + 'btn', 'Mind-Map Sample');
    btnSampleMind.type = 'button';
    sampleRow.appendChild(btnSampleFlow);
    sampleRow.appendChild(btnSampleOrg);
    sampleRow.appendChild(btnSampleMind);

    left.appendChild(typeLabel);
    left.appendChild(themeLabel);
    left.appendChild(titleLabel);
    left.appendChild(textLabel);
    left.appendChild(sampleRow);

    // Right preview + actions
    var prevBox = el('div', PREFIX + 'preview');
    var prevImg = document.createElement('img');
    prevImg.alt = 'Diagram preview';
    prevBox.appendChild(prevImg);

    var actRow = el('div', PREFIX + 'row');
    var btnInsert = el('button', PREFIX + 'btn ' + PREFIX + 'btnPri', 'Insert onto Active Slide');
    btnInsert.type = 'button';
    var btnDlSvg = el('button', PREFIX + 'btn', 'Download SVG');
    btnDlSvg.type = 'button';
    var btnDlPng = el('button', PREFIX + 'btn', 'Download PNG');
    btnDlPng.type = 'button';
    actRow.appendChild(btnInsert);
    actRow.appendChild(btnDlSvg);
    actRow.appendChild(btnDlPng);

    right.appendChild(prevBox);
    right.appendChild(actRow);

    grid.appendChild(left);
    grid.appendChild(right);
    container.appendChild(grid);

    var lastSvg = '';
    var lastPreviewUrl = '';
    function refreshPreview() {
      _diagState.type = typeSel.value;
      _diagState.theme = themeSel.value;
      _diagState.title = titleInp.value;
      _diagState.text = textArea.value;
      lastSvg = buildDiagramSvg(_diagState.text, {
        type: _diagState.type,
        theme: _diagState.theme,
        title: _diagState.title
      });
      var blob = new Blob([lastSvg], { type: 'image/svg+xml;charset=utf-8' });
      var nextUrl = URL.createObjectURL(blob);
      var oldUrl = lastPreviewUrl;
      prevImg.onload = function () {
        if (oldUrl) {
          var toRevoke = oldUrl;
          oldUrl = null;
          try { URL.revokeObjectURL(toRevoke); } catch (_) {}
        }
      };
      prevImg.src = nextUrl;
      lastPreviewUrl = nextUrl;
    }

    typeSel.addEventListener('change', refreshPreview);
    themeSel.addEventListener('change', refreshPreview);
    titleInp.addEventListener('input', refreshPreview);
    textArea.addEventListener('input', refreshPreview);

    btnSampleFlow.addEventListener('click', function () {
      typeSel.value = 'flowchart-td';
      titleInp.value = 'Product Launch Flow';
      textArea.value = 'Idea -> Research : validate\nResearch -> Design\nDesign -> Build\nBuild -> QA\nQA -> Launch';
      refreshPreview();
    });
    btnSampleOrg.addEventListener('click', function () {
      typeSel.value = 'org-chart';
      titleInp.value = 'Team Org Chart';
      textArea.value = 'CEO\n  VP Product\n    PM Lead\n    Design Lead\n  VP Engineering\n    Platform\n    Frontend\n  VP Sales\n    Enterprise';
      refreshPreview();
    });
    btnSampleMind.addEventListener('click', function () {
      typeSel.value = 'mind-map';
      titleInp.value = 'Strategy Mind-Map';
      textArea.value = 'Growth Plan\n  Acquisition\n    SEO Content\n    Partnerships\n  Retention\n    Onboarding\n    Community\n  Revenue\n    Pro Tier\n    Enterprise';
      refreshPreview();
    });

    btnDlSvg.addEventListener('click', function () {
      var fname = sanitizeFilename(_diagState.title || _diagState.type, 'diagram') + '.svg';
      triggerBlobDownload(new Blob([lastSvg], { type: 'image/svg+xml;charset=utf-8' }), fname);
      setToast('Downloaded ' + fname, 'ok');
    });

    btnDlPng.addEventListener('click', function () {
      setToast('Rasterizing high-DPI PNG…');
      svgToPngDataUrl(lastSvg, 2).then(function (res) {
        var bin = atob(res.dataUrl.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var fname = sanitizeFilename(_diagState.title || _diagState.type, 'diagram') + '.png';
        triggerBlobDownload(new Blob([arr], { type: 'image/png' }), fname);
        setToast('Downloaded ' + fname + ' (' + res.width + '×' + res.height + ')', 'ok');
      }).catch(function (err) {
        setToast('PNG export failed: ' + err.message, 'err');
      });
    });

    btnInsert.addEventListener('click', function () {
      var slide = getActiveSlide();
      if (!slide) {
        setToast('No active slide found. Open a slide deck first.', 'err');
        return;
      }
      setToast('Rendering diagram for active slide…');
      svgToPngDataUrl(lastSvg, 2).then(function (res) {
        var maxW = STAGE_W - 140;
        var maxH = STAGE_H - 160;
        var ar = res.aspectRatio || (res.width / res.height) || 1.6;
        var w = maxW;
        var h = w / ar;
        if (h > maxH) {
          h = maxH;
          w = h * ar;
        }
        var x = Math.round((STAGE_W - w) / 2);
        var y = Math.round((STAGE_H - h) / 2) + 20;

        if (!Array.isArray(slide.elements)) slide.elements = [];
        pushUndoHost();
        slide.elements.push(createHostElement('image', {
          role: 'diagram',
          x: x, y: y, w: Math.round(w), h: Math.round(h),
          rot: 0,
          opacity: 1,
          src: res.dataUrl,
          aspectRatio: ar
        }));
        refreshAndSaveHost();
        setToast('Inserted diagram onto active slide (' + res.width + '×' + res.height + ' PNG).', 'ok');
      }).catch(function (err) {
        setToast('Insert failed: ' + err.message, 'err');
      });
    });

    refreshPreview();
  }

  function renderHandoutsTab(container) {
    container.textContent = '';
    var grid = el('div', PREFIX + 'grid');
    var left = el('div', PREFIX + 'panel');
    var right = el('div', PREFIX + 'panel');

    var perLabel = el('label', PREFIX + 'label', 'Slides Per Page');
    var perSel = el('select', PREFIX + 'select');
    [
      [2, '2 Slides per page (Large Preview)'],
      [3, '3 Slides per page (With Ruled Note Lines)'],
      [4, '4 Slides per page (2×2 Grid)'],
      [6, '6 Slides per page (Compact 2×3 Grid)']
    ].forEach(function (opt) {
      var o = document.createElement('option');
      o.value = String(opt[0]);
      o.textContent = opt[1];
      if (_handoutState.slidesPerPage === opt[0]) o.selected = true;
      perSel.appendChild(o);
    });
    perLabel.appendChild(perSel);

    function makeCheck(labelText, checked, onChange) {
      var lbl = el('label', PREFIX + 'checkRow');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', function () { onChange(cb.checked); });
      lbl.appendChild(cb);
      lbl.appendChild(document.createTextNode(labelText));
      return lbl;
    }

    var deck = getActiveDeck();
    var slideCount = (deck && Array.isArray(deck.slides)) ? deck.slides.length : 0;
    var deckInfo = el('div', PREFIX + 'hintBox',
      deck ? ('Active Deck: ' + (deck.title || 'Untitled') + ' (' + slideCount + ' slide' + (slideCount === 1 ? '' : 's') + ')')
        : 'No active deck detected yet. Handouts preview will show an empty sheet until a deck is loaded.'
    );

    var actRow = el('div', PREFIX + 'row');
    var btnPrint = el('button', PREFIX + 'btn ' + PREFIX + 'btnPri', 'Print / Save PDF');
    btnPrint.type = 'button';
    var btnDlHtml = el('button', PREFIX + 'btn', 'Download HTML');
    btnDlHtml.type = 'button';
    actRow.appendChild(btnPrint);
    actRow.appendChild(btnDlHtml);

    var iframe = document.createElement('iframe');
    iframe.className = PREFIX + 'iframe';
    iframe.setAttribute('sandbox', 'allow-same-origin allow-modals');
    iframe.setAttribute('title', 'Handouts Preview');

    var lastHtml = '';
    function refreshHandouts() {
      _handoutState.slidesPerPage = Number(perSel.value) || 3;
      lastHtml = exportHandoutsHtml(getActiveDeck(), _handoutState);
      iframe.srcdoc = lastHtml;
    }

    perSel.addEventListener('change', refreshHandouts);

    left.appendChild(deckInfo);
    left.appendChild(perLabel);
    left.appendChild(makeCheck('Include Slide Titles', _handoutState.includeTitles, function (v) { _handoutState.includeTitles = v; refreshHandouts(); }));
    left.appendChild(makeCheck('Include Speaker Notes', _handoutState.includeNotes, function (v) { _handoutState.includeNotes = v; refreshHandouts(); }));
    left.appendChild(makeCheck('Include Ruled Note Lines', _handoutState.includeRuledLines, function (v) { _handoutState.includeRuledLines = v; refreshHandouts(); }));
    left.appendChild(actRow);

    right.appendChild(iframe);
    grid.appendChild(left);
    grid.appendChild(right);
    container.appendChild(grid);

    btnDlHtml.addEventListener('click', function () {
      var d = getActiveDeck();
      var fname = sanitizeFilename((d && d.title) || 'slides', 'slides') + '_handouts_' + _handoutState.slidesPerPage + 'up.html';
      triggerBlobDownload(new Blob([lastHtml], { type: 'text/html;charset=utf-8' }), fname);
      setToast('Downloaded ' + fname, 'ok');
    });

    btnPrint.addEventListener('click', function () {
      try {
        if (iframe.contentWindow && typeof iframe.contentWindow.print === 'function') {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          setToast('Opened print dialog (choose Save as PDF).', 'ok');
          return;
        }
      } catch (_) {}
      var blob = new Blob([lastHtml], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var w = window.open(url, '_blank', 'noopener');
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, BLOB_REVOKE_MS);
      if (w) setToast('Opened printable handouts tab.', 'ok');
      else setToast('Popup blocked — use Download HTML to print.', 'err');
    });

    refreshHandouts();
  }

  function renderQuizTab(container) {
    container.textContent = '';
    var grid = el('div', PREFIX + 'grid');
    var left = el('div', PREFIX + 'panel');
    var right = el('div', PREFIX + 'panel');

    var modeLabel = el('label', PREFIX + 'label', 'Card Format');
    var modeSel = el('select', PREFIX + 'select');
    [['mcq', 'Multiple-Choice Quiz (MCQ)'], ['flashcard', 'Q&A Flashcard']].forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt[0];
      o.textContent = opt[1];
      if (_quizState.mode === opt[0]) o.selected = true;
      modeSel.appendChild(o);
    });
    modeLabel.appendChild(modeSel);

    var tagLabel = el('label', PREFIX + 'label', 'Header Badge');
    var tagInp = el('input', PREFIX + 'input');
    tagInp.type = 'text';
    tagInp.value = _quizState.tag;
    tagLabel.appendChild(tagInp);

    var qLabel = el('label', PREFIX + 'label', 'Question / Prompt');
    var qInp = el('textarea', PREFIX + 'textarea');
    qInp.style.minHeight = '80px';
    qInp.style.fontFamily = 'inherit';
    qInp.value = _quizState.question;
    qLabel.appendChild(qInp);

    var modeFields = el('div', '');
    modeFields.style.display = 'flex';
    modeFields.style.flexDirection = 'column';
    modeFields.style.gap = '8px';

    var expLabel = el('label', PREFIX + 'label', 'Explanation (shown on reveal & speaker notes)');
    var expInp = el('input', PREFIX + 'input');
    expInp.type = 'text';
    expInp.value = _quizState.explanation;
    expLabel.appendChild(expInp);

    var insertRow = el('div', PREFIX + 'row');
    var btnInsertQuiz = el('button', PREFIX + 'btn ' + PREFIX + 'btnOk', 'Add Slide to Active Deck');
    btnInsertQuiz.type = 'button';
    var btnToggleReveal = el('button', PREFIX + 'btn', 'Toggle Reveal Preview');
    btnToggleReveal.type = 'button';
    insertRow.appendChild(btnInsertQuiz);
    insertRow.appendChild(btnToggleReveal);

    left.appendChild(modeLabel);
    left.appendChild(tagLabel);
    left.appendChild(qLabel);
    left.appendChild(modeFields);
    left.appendChild(expLabel);
    left.appendChild(insertRow);

    var cardWrap = el('div', PREFIX + 'quizCard');
    right.appendChild(cardWrap);

    function renderQuizPreview() {
      cardWrap.textContent = '';
      var badge = el('div', PREFIX + 'quizBadge', (_quizState.tag || (_quizState.mode === 'flashcard' ? 'FLASHCARD' : 'QUICK QUIZ')).toUpperCase());
      badge.style.background = _quizState.mode === 'flashcard' ? '#047857' : '#1d4ed8';
      cardWrap.appendChild(badge);
      cardWrap.appendChild(el('div', PREFIX + 'quizQ', _quizState.question || 'Your question here…'));

      if (_quizState.mode === 'mcq') {
        var optGrid = el('div', PREFIX + 'quizOptGrid');
        ['A', 'B', 'C', 'D'].forEach(function (letter, idx) {
          var b = el('button', PREFIX + 'quizOpt', letter + '.  ' + (_quizState.options[idx] || ''));
          b.type = 'button';
          if (_quizState.revealed || _quizState.pickedIdx >= 0) {
            if (idx === _quizState.correctIndex) b.className += ' is-correct';
            else if (idx === _quizState.pickedIdx) b.className += ' is-wrong';
          }
          b.addEventListener('click', function () {
            _quizState.pickedIdx = idx;
            _quizState.revealed = true;
            renderQuizPreview();
          });
          optGrid.appendChild(b);
        });
        cardWrap.appendChild(optGrid);
      } else if (_quizState.hint) {
        cardWrap.appendChild(el('div', PREFIX + 'hintBox', 'Hint: ' + _quizState.hint));
      }

      var revealBtn = el('button', PREFIX + 'btn', _quizState.revealed ? 'Hide Answer Box' : 'Reveal Hidden Answer Box');
      revealBtn.type = 'button';
      revealBtn.addEventListener('click', function () {
        _quizState.revealed = !_quizState.revealed;
        renderQuizPreview();
      });
      cardWrap.appendChild(revealBtn);

      if (_quizState.revealed) {
        var ans = _quizState.mode === 'mcq'
          ? ('Correct: ' + ['A', 'B', 'C', 'D'][_quizState.correctIndex] + ' — ' + (_quizState.options[_quizState.correctIndex] || ''))
          : (_quizState.answer || '');
        if (_quizState.explanation) ans += '\n' + _quizState.explanation;
        cardWrap.appendChild(el('div', PREFIX + 'ansBox', ans));
      }
    }

    function rebuildModeInputs() {
      modeFields.textContent = '';
      if (_quizState.mode === 'mcq') {
        ['A', 'B', 'C', 'D'].forEach(function (letter, idx) {
          var lbl = el('label', PREFIX + 'label', 'Option ' + letter);
          var inp = el('input', PREFIX + 'input');
          inp.type = 'text';
          inp.value = _quizState.options[idx] || '';
          inp.addEventListener('input', function () {
            _quizState.options[idx] = inp.value;
            renderQuizPreview();
          });
          lbl.appendChild(inp);
          modeFields.appendChild(lbl);
        });
        var cLbl = el('label', PREFIX + 'label', 'Correct Option');
        var cSel = el('select', PREFIX + 'select');
        ['A', 'B', 'C', 'D'].forEach(function (letter, idx) {
          var o = document.createElement('option');
          o.value = String(idx);
          o.textContent = 'Option ' + letter;
          if (_quizState.correctIndex === idx) o.selected = true;
          cSel.appendChild(o);
        });
        cSel.addEventListener('change', function () {
          _quizState.correctIndex = Number(cSel.value) || 0;
          renderQuizPreview();
        });
        cLbl.appendChild(cSel);
        modeFields.appendChild(cLbl);
      } else {
        var hLbl = el('label', PREFIX + 'label', 'Hint (optional)');
        var hInp = el('input', PREFIX + 'input');
        hInp.type = 'text';
        hInp.value = _quizState.hint;
        hInp.addEventListener('input', function () {
          _quizState.hint = hInp.value;
          renderQuizPreview();
        });
        hLbl.appendChild(hInp);

        var aLbl = el('label', PREFIX + 'label', 'Answer (hidden until reveal)');
        var aInp = el('textarea', PREFIX + 'textarea');
        aInp.style.minHeight = '90px';
        aInp.style.fontFamily = 'inherit';
        aInp.value = _quizState.answer;
        aInp.addEventListener('input', function () {
          _quizState.answer = aInp.value;
          renderQuizPreview();
        });
        aLbl.appendChild(aInp);

        modeFields.appendChild(hLbl);
        modeFields.appendChild(aLbl);
      }
    }

    modeSel.addEventListener('change', function () {
      _quizState.mode = modeSel.value;
      _quizState.revealed = false;
      _quizState.pickedIdx = -1;
      rebuildModeInputs();
      renderQuizPreview();
    });
    tagInp.addEventListener('input', function () { _quizState.tag = tagInp.value; renderQuizPreview(); });
    qInp.addEventListener('input', function () { _quizState.question = qInp.value; renderQuizPreview(); });
    expInp.addEventListener('input', function () { _quizState.explanation = expInp.value; renderQuizPreview(); });

    btnToggleReveal.addEventListener('click', function () {
      _quizState.revealed = !_quizState.revealed;
      renderQuizPreview();
    });

    btnInsertQuiz.addEventListener('click', function () {
      var res = insertQuizSlide(_quizState);
      if (res.ok) setToast('Added ' + (_quizState.mode === 'flashcard' ? 'Flashcard' : 'MCQ Quiz') + ' slide #' + (res.index + 1) + ' to active deck.', 'ok');
      else setToast(res.error || 'Could not insert slide.', 'err');
    });

    rebuildModeInputs();
    renderQuizPreview();

    grid.appendChild(left);
    grid.appendChild(right);
    container.appendChild(grid);
  }

  function renderActiveTab(bodyEl, tabButtons) {
    Object.keys(tabButtons).forEach(function (k) {
      tabButtons[k].setAttribute('aria-selected', k === _activeTab ? 'true' : 'false');
    });
    if (_activeTab === 'handouts') renderHandoutsTab(bodyEl);
    else if (_activeTab === 'quiz') renderQuizTab(bodyEl);
    else renderDiagramsTab(bodyEl);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && _overlay) {
      e.preventDefault();
      close();
    }
  }

  function open(tab) {
    ensureStyles();
    if (tab === 'diagrams' || tab === 'handouts' || tab === 'quiz') _activeTab = tab;
    if (_overlay) close();

    var overlay = el('div', PREFIX + 'overlay');
    overlay.id = PREFIX + 'overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Slide Diagrams, Quiz Builder and Handouts');

    var modal = el('div', PREFIX + 'modal');
    var hdr = el('div', PREFIX + 'hdr');
    hdr.appendChild(el('div', PREFIX + 'title', 'Slides Studio Pro — Diagrams, Handouts & Quiz'));
    var closeBtn = el('button', PREFIX + 'close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', close);
    hdr.appendChild(closeBtn);

    var tabs = el('div', PREFIX + 'tabs');
    tabs.setAttribute('role', 'tablist');
    var body = el('div', PREFIX + 'body');
    var toast = el('div', PREFIX + 'toast', 'Offline • Ready (' + VERSION + ')');
    _toastEl = toast;

    var tabButtons = {};
    [
      ['diagrams', 'SVG Diagrams'],
      ['handouts', 'Printable Handouts'],
      ['quiz', 'Quiz & Flashcards']
    ].forEach(function (t) {
      var b = el('button', PREFIX + 'tab', t[1]);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () {
        _activeTab = t[0];
        renderActiveTab(body, tabButtons);
      });
      tabButtons[t[0]] = b;
      tabs.appendChild(b);
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });

    modal.appendChild(hdr);
    modal.appendChild(tabs);
    modal.appendChild(body);
    modal.appendChild(toast);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    _overlay = overlay;

    document.addEventListener('keydown', onKeyDown);
    renderActiveTab(body, tabButtons);
    return true;
  }

  function close() {
    document.removeEventListener('keydown', onKeyDown);
    if (_overlay && _overlay.parentNode) {
      _overlay.parentNode.removeChild(_overlay);
    }
    _overlay = null;
    _toastEl = null;
    if (_toastTimer) {
      clearTimeout(_toastTimer);
      _toastTimer = null;
    }
    return true;
  }

  /* ================= Command Palette Registration (EXACT 1-arg signature) ================= */
  if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
    window.SDSCmd.register({
      id: 'r4-open-slide-diagrams',
      label: 'Slides: SVG Diagrams, Quiz Builder & Printable Handouts',
      category: 'Slides',
      module: 'slide',
      keywords: 'flowchart org chart mind map svg diagram quiz flashcard handouts print notes',
      run: () => open('diagrams')
    });
  }

  /* ================= Public Export ================= */
  window.__sdsR4SlideStudioPro = {
    open,
    close,
    buildDiagramSvg,
    exportHandoutsHtml,
    insertQuizSlide
  };
})();

/* ===== WAVE 5 PACK: r5_03_slide_datadeck_motion_studio.js ===== */
/* === SDS PDF Studio v9.2 — r5_03_slide_datadeck_motion_studio.js ===
 * Wave 5 Feature Pack #3 (20 genuine features: 5 large engines + 15 atomic tools)
 * Target: modules/slide-studio.js (Data-Driven Deck & Motion Studio)
 *
 * 5 Large Engines:
 *   1. Live CSV/TSV-to-Chart Slide Generator (Bar, H-Bar, Line, Donut/Pie, Stacked Bar)
 *   2. Interactive Org-Chart (indent DSL) & Gantt Timeline (pipe DSL) Builder
 *   3. Full-Screen Offline Speaker Cue Teleprompter (WPM, font size, mirror, jump, timer)
 *   4. Brand Palette & Font Theme Extractor (Light/Dark WCAG-checked + batch apply)
 *   5. Slide Accessibility & Contrast Auditor (WCAG AA/AAA, <14pt, overlap, alt, >90w + auto-fix)
 *
 * 15 Small Atomic Slide Tools / Micro-Widgets:
 *   1. align-left            6. snap-grid             11. widget-status-pill
 *   2. align-center-h        7. widget-kpi            12. batch-slide-numbers
 *   3. align-right           8. widget-comparison     13. batch-footer
 *   4. distribute-h          9. widget-chevron        14. autofit-text
 *   5. distribute-v         10. widget-quote          15. duplicate-slide
 *
 * Strict Host & Safety Contracts:
 *   - Self-contained IIFE, zero external dependencies
 *   - CSS / DOM prefix: r5SDeck_
 *   - __sdsV6S7 contract: getState().activeSlideIdx, shapeKind: 'roundRect',
 *     renderAll(), scheduleSave(), pushUndo()
 *   - Canvas rasterization clamped/tracked via SDSCanvasGuard & zeroed in finally
 *   - Preview SVG blobs revoked on onload; download blobs revoked at 45s
 *   - Zero backdrop-filter / backdrop-blur, zero alert / confirm / prompt
 *   - 100dvh modal, 40px+ tap targets, 16px inputs/textareas, touch-action: manipulation,
 *     -webkit-overflow-scrolling: touch, once-only Escape keydown guard
 */
(function () {
  'use strict';

  if (window.__sdsR5SlideDataDeck && window.__sdsR5SlideDataDeck.__loaded) return;

  var PREFIX = 'r5SDeck_';
  var VERSION = 'v9.2-wave5-pack3';
  var CMD_ID = 'r5-open-slide-datadeck';
  var Z_MODAL = 98750;
  var Z_PROMPTER = 99200;
  var STAGE_W = 1280;
  var STAGE_H = 720;
  var MAX_CANVAS_MP = 16700000;
  var DOWNLOAD_BLOB_REVOKE_MS = 45000;

  var _uidSeq = 1;
  function makeId(tag) {
    return PREFIX + (tag || 'id') + '_' + Date.now().toString(36) + '_' + (_uidSeq++).toString(36);
  }

  /* ===================== Safe Helpers & Escaping ===================== */
  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escXml(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function clamp(n, min, max) {
    var x = Number(n);
    if (!Number.isFinite(x)) return min;
    return Math.min(max, Math.max(min, x));
  }

  function trunc(str, maxChars) {
    var s = String(str == null ? '' : str).trim();
    var m = maxChars || 22;
    return s.length > m ? s.slice(0, m - 1) + '…' : s;
  }

  function safeFilename(name, fallback) {
    var s = String(name || fallback || 'slide_export')
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 72);
    return s || (fallback || 'slide_export');
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { if (a.parentNode) a.parentNode.removeChild(a); } catch (_) {}
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, DOWNLOAD_BLOB_REVOKE_MS);
  }

  /* ===================== Color & WCAG Math Engine ===================== */
  function normalizeHex(hex, fallback) {
    if (typeof hex !== 'string') return fallback || '#0f172a';
    var s = hex.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
      return '#' + s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    }
    if (/^[0-9a-fA-F]{6}$/.test(s)) return '#' + s.toLowerCase();
    if (/^[0-9a-fA-F]{8}$/.test(s)) return '#' + s.slice(0, 6).toLowerCase();
    var rgbM = hex.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
    if (rgbM) {
      return rgbToHex(Number(rgbM[1]), Number(rgbM[2]), Number(rgbM[3]));
    }
    return fallback || '#0f172a';
  }

  function hexToRgb(hex) {
    var h = normalizeHex(hex, '#0f172a').slice(1);
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    function c(v) {
      var h = clamp(Math.round(v), 0, 255).toString(16);
      return h.length === 1 ? '0' + h : h;
    }
    return '#' + c(r) + c(g) + c(b);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs((h / 60) % 2 - 1));
    var m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  function relLuminance(hex) {
    var rgb = hexToRgb(hex);
    function ch(v) {
      var s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * ch(rgb.r) + 0.7152 * ch(rgb.g) + 0.0722 * ch(rgb.b);
  }

  function contrastRatio(fgHex, bgHex) {
    var l1 = relLuminance(fgHex);
    var l2 = relLuminance(bgHex);
    var hi = Math.max(l1, l2);
    var lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function ensureContrastText(bgHex, preferHex, minRatio) {
    var ratioReq = minRatio || 4.5;
    if (preferHex && contrastRatio(preferHex, bgHex) >= ratioReq) return normalizeHex(preferHex);
    var dark = '#0f172a';
    var light = '#f8fafc';
    return contrastRatio(dark, bgHex) >= contrastRatio(light, bgHex) ? dark : light;
  }

  /* ===================== Host Slide Studio Helpers ===================== */
  function getS7() {
    return window.__sdsV6S7 || null;
  }

  function getDeck() {
    var s7 = getS7();
    if (!s7 || typeof s7.activeDeck !== 'function') return null;
    try { return s7.activeDeck(); } catch (_) { return null; }
  }

  function getActiveSlideIdx() {
    var s7 = getS7();
    if (!s7) return 0;
    try {
      var st = typeof s7.getState === 'function' ? s7.getState() : null;
      if (st && typeof st.activeSlideIdx === 'number' && st.activeSlideIdx >= 0) {
        return st.activeSlideIdx;
      }
    } catch (_) {}
    return 0;
  }

  function getActiveSlide() {
    var s7 = getS7();
    var deck = getDeck();
    if (deck && Array.isArray(deck.slides) && deck.slides.length) {
      var idx = clamp(getActiveSlideIdx(), 0, deck.slides.length - 1);
      return deck.slides[idx];
    }
    if (s7 && typeof s7.activeSlide === 'function') {
      try { return s7.activeSlide(); } catch (_) {}
    }
    return null;
  }

  function makeEl(type, props) {
    var s7 = getS7();
    var p = Object.assign({
      id: makeId('el'),
      x: 80, y: 120, w: 320, h: 120,
      rot: 0
    }, props || {});
    if (type === 'shape' && !p.shapeKind) p.shapeKind = 'rect';
    if (s7 && s7.core && typeof s7.core.createElement === 'function') {
      try {
        var created = s7.core.createElement(type, p);
        if (created && !created.id) created.id = p.id;
        return created;
      } catch (_) {}
    }
    return Object.assign({ type: type }, p);
  }

  function makeSlide(overrides) {
    var s7 = getS7();
    var base = Object.assign({
      id: makeId('sl'),
      bg: '#ffffff',
      notes: '',
      elements: []
    }, overrides || {});
    if (s7 && s7.core && typeof s7.core.createSlide === 'function') {
      try { return s7.core.createSlide('blank', 'clean_light', base); } catch (_) {}
    }
    return base;
  }

  function commitSlideChange(fn) {
    var s7 = getS7();
    if (!s7) return { ok: false, error: 'Slide Studio (__sdsV6S7) is not initialized.' };
    try { if (typeof s7.pushUndo === 'function') s7.pushUndo(); } catch (_) {}
    var result = fn(s7);
    try { if (typeof s7.renderAll === 'function') s7.renderAll(); } catch (_) {}
    try { if (typeof s7.scheduleSave === 'function') s7.scheduleSave(); } catch (_) {}
    return result;
  }

  function ensureNewSlideInserted(titleText, elements, notes) {
    return commitSlideChange(function (s7) {
      var deck = getDeck();
      if (!deck || !Array.isArray(deck.slides)) {
        return { ok: false, error: 'No active slide deck found.' };
      }
      var idx = clamp(getActiveSlideIdx(), 0, Math.max(0, deck.slides.length - 1));
      var els = [];
      if (titleText) {
        els.push(makeEl('text', {
          role: 'title', x: 64, y: 36, w: 1152, h: 64,
          fontSize: 32, bold: true, color: '#0f172a', align: 'left',
          text: String(titleText)
        }));
      }
      (elements || []).forEach(function (e) { els.push(e); });
      var newSlide = makeSlide({ bg: '#ffffff', elements: els, notes: notes || '' });
      var insertAt = deck.slides.length ? idx + 1 : 0;
      deck.slides.splice(insertAt, 0, newSlide);
      try {
        var st = typeof s7.getState === 'function' ? s7.getState() : null;
        if (st) st.activeSlideIdx = insertAt;
      } catch (_) {}
      return { ok: true, slideIdx: insertAt, slideId: newSlide.id };
    });
  }

  function insertImageToDeck(dataUrl, opts) {
    var o = opts || {};
    var targetW = clamp(o.w || 960, 120, STAGE_W - 80);
    var targetH = clamp(o.h || 500, 100, STAGE_H - 120);
    var x = Math.round((STAGE_W - targetW) / 2);
    var y = o.asNewSlide ? 124 : Math.round((STAGE_H - targetH) / 2) + 20;
    var imgEl = makeEl('image', {
      role: o.role || 'r5-visual',
      x: x, y: y, w: targetW, h: targetH,
      src: dataUrl,
      alt: o.alt || o.title || 'Generated visual chart or diagram'
    });
    if (o.asNewSlide) {
      return ensureNewSlideInserted(o.title || 'Data Visual', [imgEl], o.notes || '');
    }
    return commitSlideChange(function () {
      var sl = getActiveSlide();
      if (!sl) return { ok: false, error: 'No active slide found.' };
      if (!Array.isArray(sl.elements)) sl.elements = [];
      sl.elements.push(imgEl);
      return { ok: true, slideIdx: getActiveSlideIdx(), elId: imgEl.id };
    });
  }

  /* ===================== SDSCanvasGuard SVG->PNG Rasterizer ===================== */
  function clampCanvasDims(w, h, ratio) {
    var safeW = Math.max(1, Math.round(w || 1));
    var safeH = Math.max(1, Math.round(h || 1));
    var r = Math.max(0.25, Number(ratio) || 1);
    if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.clampSize === 'function') {
      try {
        var c = window.SDSCanvasGuard.clampSize(safeW, safeH, r);
        if (c && c.width && c.height) return { width: c.width, height: c.height };
      } catch (_) {}
    }
    var pw = Math.round(safeW * r);
    var ph = Math.round(safeH * r);
    var mp = pw * ph;
    if (mp > MAX_CANVAS_MP) {
      var scale = Math.sqrt(MAX_CANVAS_MP / mp);
      pw = Math.max(1, Math.floor(pw * scale));
      ph = Math.max(1, Math.floor(ph * scale));
    }
    return { width: pw, height: ph };
  }

  function rasterizeSvgToPng(svgString, targetW, targetH) {
    return new Promise(function (resolve, reject) {
      var trackKey = makeId('cvs');
      var dims = clampCanvasDims(targetW || 1200, targetH || 675, 1);
      var canvas = document.createElement('canvas');
      canvas.width = dims.width;
      canvas.height = dims.height;

      if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.track === 'function') {
        try { window.SDSCanvasGuard.track(trackKey, canvas); } catch (_) {}
      }

      var svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      var blobUrl = URL.createObjectURL(svgBlob);
      var revoked = false;
      function revokePreviewBlob() {
        if (revoked) return;
        revoked = true;
        try { URL.revokeObjectURL(blobUrl); } catch (_) {}
      }
      function cleanupCanvas() {
        try { canvas.width = 0; canvas.height = 0; } catch (_) {}
        if (window.SDSCanvasGuard && typeof window.SDSCanvasGuard.release === 'function') {
          try { window.SDSCanvasGuard.release(trackKey); } catch (_) {}
        }
      }

      var img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        revokePreviewBlob();
        try {
          var ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Could not acquire 2D canvas context');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, dims.width, dims.height);
          ctx.drawImage(img, 0, 0, dims.width, dims.height);
          var pngUrl = canvas.toDataURL('image/png');
          resolve({ dataUrl: pngUrl, width: dims.width, height: dims.height });
        } catch (err) {
          reject(err);
        } finally {
          cleanupCanvas();
        }
      };
      img.onerror = function () {
        revokePreviewBlob();
        cleanupCanvas();
        reject(new Error('Failed to rasterize SVG image offline.'));
      };
      img.src = blobUrl;
    });
  }

  function renderSvgPreviewToImg(imgEl, svgString) {
    if (!imgEl) return;
    if (imgEl._r5BlobUrl) {
      try { URL.revokeObjectURL(imgEl._r5BlobUrl); } catch (_) {}
      imgEl._r5BlobUrl = null;
    }
    var blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    imgEl._r5BlobUrl = url;
    var done = false;
    function cleanup() {
      if (done) return;
      done = true;
      if (imgEl._r5BlobUrl === url) imgEl._r5BlobUrl = null;
      try { URL.revokeObjectURL(url); } catch (_) {}
    }
    imgEl.onload = cleanup;
    imgEl.onerror = cleanup;
    imgEl.src = url;
  }

  /* ===================== Palettes ===================== */
  var CHART_PALETTES = {
    ocean:   ['#0284c7', '#0ea5e9', '#14b8a6', '#6366f1', '#f59e0b', '#64748b'],
    emerald: ['#059669', '#10b981', '#34d399', '#0d9488', '#0284c7', '#475569'],
    sunset:  ['#ea580c', '#f97316', '#f59e0b', '#e11d48', '#8b5cf6', '#64748b'],
    royal:   ['#4f46e5', '#7c3aed', '#ec4899', '#06b6d4', '#10b981', '#64748b'],
    slate:   ['#0f172a', '#334155', '#64748b', '#0284c7', '#10b981', '#f59e0b']
  };

  /* ===================== ENGINE 1: CSV/TSV -> SVG Chart ===================== */
  function parseDelimited(text) {
    var raw = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!raw) return { headers: [], rows: [] };
    var firstLine = raw.split('\n')[0] || '';
    var delim = (firstLine.split('\t').length > firstLine.split(',').length) ? '\t' : ',';

    function splitRow(line) {
      var out = [];
      var cur = '';
      var inQ = false;
      for (var i = 0; i < line.length; i++) {
        var ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === delim && !inQ) {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    }

    var lines = raw.split('\n').filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) return { headers: [], rows: [] };
    var headers = splitRow(lines[0]);
    var rows = [];
    for (var r = 1; r < lines.length; r++) {
      var vals = splitRow(lines[r]);
      if (vals.some(function (v) { return v !== ''; })) rows.push(vals);
    }
    return { headers: headers, rows: rows };
  }

  function toNumber(v) {
    var s = String(v == null ? '' : v).replace(/[$€£₹,%\s]/g, '');
    var n = parseFloat(s);
    return Number.isFinite(n) ? n : 0;
  }

  function formatCompact(n) {
    var abs = Math.abs(n);
    if (abs >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (abs >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function buildChartSvg(csvText, opts) {
    var o = opts || {};
    var parsed = parseDelimited(csvText);
    var chartType = o.type || 'bar';
    var palette = CHART_PALETTES[o.palette] || (Array.isArray(o.colors) && o.colors.length ? o.colors : CHART_PALETTES.ocean);
    var W = Number(o.width) || 960;
    var H = Number(o.height) || 520;
    var title = String(o.title || 'Data Summary').trim();
    var showValues = o.showValues !== false;
    var showLegend = o.showLegend !== false;
    var font = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

    if (!parsed.headers.length || !parsed.rows.length) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
        '<rect width="' + W + '" height="' + H + '" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>' +
        '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" font-family="' + font + '" font-size="20" fill="#64748b">Paste CSV/TSV data to generate chart</text>' +
        '</svg>';
    }

    var labels = parsed.rows.map(function (r) { return trunc(r[0] || '', 18); });
    var seriesNames = parsed.headers.slice(1);
    if (!seriesNames.length) {
      seriesNames = ['Value'];
    }
    var series = seriesNames.map(function (name, sIdx) {
      return {
        name: trunc(name, 20),
        color: palette[sIdx % palette.length],
        values: parsed.rows.map(function (r) { return toNumber(r[sIdx + 1]); })
      };
    });

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">');
    parts.push('<rect width="' + W + '" height="' + H + '" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>');
    parts.push('<text x="40" y="48" font-family="' + font + '" font-size="24" font-weight="700" fill="#0f172a">' + escXml(trunc(title, 60)) + '</text>');

    var legendY = H - 24;
    if (showLegend && (series.length > 1 || chartType === 'donut')) {
      var lx = 40;
      var legItems = chartType === 'donut'
        ? labels.slice(0, 8).map(function (lb, i) { return { name: lb, color: palette[i % palette.length] }; })
        : series.slice(0, 6);
      legItems.forEach(function (it) {
        parts.push('<rect x="' + lx + '" y="' + (legendY - 12) + '" width="12" height="12" rx="3" fill="' + escXml(it.color) + '"/>');
        parts.push('<text x="' + (lx + 18) + '" y="' + (legendY - 1) + '" font-family="' + font + '" font-size="13" fill="#334155">' + escXml(it.name) + '</text>');
        lx += Math.max(92, it.name.length * 7.8 + 36);
      });
    }

    var padL = chartType === 'hbar' ? 150 : 72;
    var padR = 40;
    var padT = 80;
    var padB = (showLegend && (series.length > 1 || chartType === 'donut')) ? 86 : 62;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    if (chartType === 'donut') {
      var vals = series[0].values.map(function (v) { return Math.max(0, v); });
      var total = vals.reduce(function (a, b) { return a + b; }, 0) || 1;
      var cx = W / 2;
      var cy = padT + plotH / 2;
      var outerR = Math.min(plotW, plotH) * 0.43;
      var innerR = outerR * 0.56;
      var angle = -Math.PI / 2;

      vals.forEach(function (v, i) {
        if (v <= 0) return;
        var frac = v / total;
        var sweep = frac * Math.PI * 2;
        if (sweep >= Math.PI * 1.999) sweep = Math.PI * 1.999;
        var a1 = angle;
        var a2 = angle + sweep;
        var large = sweep > Math.PI ? 1 : 0;
        var x1 = cx + outerR * Math.cos(a1), y1 = cy + outerR * Math.sin(a1);
        var x2 = cx + outerR * Math.cos(a2), y2 = cy + outerR * Math.sin(a2);
        var ix1 = cx + innerR * Math.cos(a2), iy1 = cy + innerR * Math.sin(a2);
        var ix2 = cx + innerR * Math.cos(a1), iy2 = cy + innerR * Math.sin(a1);
        var d = 'M ' + x1.toFixed(2) + ' ' + y1.toFixed(2) +
          ' A ' + outerR.toFixed(2) + ' ' + outerR.toFixed(2) + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) +
          ' L ' + ix1.toFixed(2) + ' ' + iy1.toFixed(2) +
          ' A ' + innerR.toFixed(2) + ' ' + innerR.toFixed(2) + ' 0 ' + large + ' 0 ' + ix2.toFixed(2) + ' ' + iy2.toFixed(2) + ' Z';
        parts.push('<path d="' + d + '" fill="' + escXml(palette[i % palette.length]) + '" stroke="#ffffff" stroke-width="2.5"/>');
        if (showValues && frac >= 0.06) {
          var mid = a1 + sweep / 2;
          var tr = (outerR + innerR) / 2;
          var tx = cx + tr * Math.cos(mid), ty = cy + tr * Math.sin(mid) + 5;
          var sliceFg = ensureContrastText(palette[i % palette.length], '#ffffff', 4.5);
          parts.push('<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-family="' + font + '" font-size="13" font-weight="700" fill="' + escXml(sliceFg) + '">' + Math.round(frac * 100) + '%</text>');
        }
        angle = a2;
      });
      parts.push('<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-family="' + font + '" font-size="28" font-weight="800" fill="#0f172a">' + escXml(formatCompact(total)) + '</text>');
      parts.push('<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" font-family="' + font + '" font-size="13" fill="#64748b">TOTAL</text>');
    } else if (chartType === 'hbar') {
      var hMax = 0;
      series.forEach(function (s) { s.values.forEach(function (v) { if (v > hMax) hMax = v; }); });
      hMax = hMax > 0 ? hMax * 1.15 : 10;
      for (var hg = 0; hg <= 4; hg++) {
        var gx = padL + (plotW * hg / 4);
        var gv = hMax * hg / 4;
        parts.push('<line x1="' + gx.toFixed(1) + '" y1="' + padT + '" x2="' + gx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#e2e8f0" stroke-width="1"/>');
        parts.push('<text x="' + gx.toFixed(1) + '" y="' + (padT + plotH + 20) + '" text-anchor="middle" font-family="' + font + '" font-size="12" fill="#64748b">' + escXml(formatCompact(gv)) + '</text>');
      }
      var rowStep = plotH / Math.max(1, labels.length);
      var hBarH = Math.max(8, Math.min(28, (rowStep * 0.72) / Math.max(1, series.length)));
      labels.forEach(function (lb, rIdx) {
        var ry = padT + rIdx * rowStep;
        parts.push('<text x="' + (padL - 12) + '" y="' + (ry + rowStep / 2 + 5).toFixed(1) + '" text-anchor="end" font-family="' + font + '" font-size="13" fill="#1e293b">' + escXml(lb) + '</text>');
        var groupH = hBarH * series.length;
        var yStart = ry + (rowStep - groupH) / 2;
        series.forEach(function (s, sIdx) {
          var v = Math.max(0, s.values[rIdx] || 0);
          var bw = (v / hMax) * plotW;
          var by = yStart + sIdx * hBarH;
          parts.push('<rect x="' + padL + '" y="' + by.toFixed(1) + '" width="' + Math.max(2, bw).toFixed(1) + '" height="' + (hBarH - 2).toFixed(1) + '" rx="4" fill="' + escXml(s.color) + '"/>');
          if (showValues) {
            parts.push('<text x="' + (padL + bw + 6).toFixed(1) + '" y="' + (by + hBarH / 2 + 3).toFixed(1) + '" font-family="' + font + '" font-size="11" font-weight="600" fill="#334155">' + escXml(formatCompact(v)) + '</text>');
          }
        });
      });
    } else if (chartType === 'stacked') {
      var sMax = 0;
      labels.forEach(function (_, rIdx) {
        var sum = 0;
        series.forEach(function (s) { sum += Math.max(0, s.values[rIdx] || 0); });
        if (sum > sMax) sMax = sum;
      });
      sMax = sMax > 0 ? sMax * 1.15 : 10;
      for (var sg = 0; sg <= 4; sg++) {
        var sy = padT + plotH - (plotH * sg / 4);
        var sv = sMax * sg / 4;
        parts.push('<line x1="' + padL + '" y1="' + sy.toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + sy.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1"/>');
        parts.push('<text x="' + (padL - 10) + '" y="' + (sy + 4).toFixed(1) + '" text-anchor="end" font-family="' + font + '" font-size="12" fill="#64748b">' + escXml(formatCompact(sv)) + '</text>');
      }
      var colStepS = plotW / Math.max(1, labels.length);
      var barWS = Math.max(14, Math.min(68, colStepS * 0.58));
      labels.forEach(function (lb, rIdx) {
        var bx = padL + rIdx * colStepS + (colStepS - barWS) / 2;
        var curTop = padT + plotH;
        var colSum = 0;
        series.forEach(function (s) {
          var v = Math.max(0, s.values[rIdx] || 0);
          colSum += v;
          var bh = (v / sMax) * plotH;
          if (bh <= 0.5) return;
          curTop -= bh;
          parts.push('<rect x="' + bx.toFixed(1) + '" y="' + curTop.toFixed(1) + '" width="' + barWS.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + escXml(s.color) + '" stroke="#ffffff" stroke-width="1"/>');
        });
        if (showValues) {
          parts.push('<text x="' + (bx + barWS / 2).toFixed(1) + '" y="' + (curTop - 6).toFixed(1) + '" text-anchor="middle" font-family="' + font + '" font-size="11" font-weight="700" fill="#0f172a">' + escXml(formatCompact(colSum)) + '</text>');
        }
        parts.push('<text x="' + (bx + barWS / 2).toFixed(1) + '" y="' + (padT + plotH + 22) + '" text-anchor="middle" font-family="' + font + '" font-size="12" fill="#334155">' + escXml(trunc(lb, 12)) + '</text>');
      });
    } else if (chartType === 'line') {
      var lMax = 0;
      series.forEach(function (s) { s.values.forEach(function (v) { if (v > lMax) lMax = v; }); });
      lMax = lMax > 0 ? lMax * 1.15 : 10;
      for (var lg = 0; lg <= 4; lg++) {
        var ly = padT + plotH - (plotH * lg / 4);
        var lv = lMax * lg / 4;
        parts.push('<line x1="' + padL + '" y1="' + ly.toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + ly.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1"/>');
        parts.push('<text x="' + (padL - 10) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="end" font-family="' + font + '" font-size="12" fill="#64748b">' + escXml(formatCompact(lv)) + '</text>');
      }
      var denom = Math.max(1, labels.length - 1);
      labels.forEach(function (lb, rIdx) {
        var lx2 = padL + (labels.length === 1 ? plotW / 2 : (rIdx / denom) * plotW);
        parts.push('<text x="' + lx2.toFixed(1) + '" y="' + (padT + plotH + 22) + '" text-anchor="middle" font-family="' + font + '" font-size="12" fill="#334155">' + escXml(trunc(lb, 12)) + '</text>');
      });
      series.forEach(function (s) {
        var pts = [];
        s.values.forEach(function (v, rIdx) {
          var px = padL + (labels.length === 1 ? plotW / 2 : (rIdx / denom) * plotW);
          var py = padT + plotH - (Math.max(0, v) / lMax) * plotH;
          pts.push(px.toFixed(1) + ',' + py.toFixed(1));
        });
        if (pts.length > 1) {
          parts.push('<polyline fill="none" stroke="' + escXml(s.color) + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(' ') + '"/>');
        }
        s.values.forEach(function (v, rIdx) {
          var px = padL + (labels.length === 1 ? plotW / 2 : (rIdx / denom) * plotW);
          var py = padT + plotH - (Math.max(0, v) / lMax) * plotH;
          parts.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5" fill="#ffffff" stroke="' + escXml(s.color) + '" stroke-width="3"/>');
          if (showValues) {
            parts.push('<text x="' + px.toFixed(1) + '" y="' + (py - 11).toFixed(1) + '" text-anchor="middle" font-family="' + font + '" font-size="11" font-weight="600" fill="#1e293b">' + escXml(formatCompact(v)) + '</text>');
          }
        });
      });
    } else {
      // Vertical Bar (default)
      var vMax = 0;
      series.forEach(function (s) { s.values.forEach(function (v) { if (v > vMax) vMax = v; }); });
      vMax = vMax > 0 ? vMax * 1.15 : 10;
      for (var vg = 0; vg <= 4; vg++) {
        var vy = padT + plotH - (plotH * vg / 4);
        var vv = vMax * vg / 4;
        parts.push('<line x1="' + padL + '" y1="' + vy.toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + vy.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1"/>');
        parts.push('<text x="' + (padL - 10) + '" y="' + (vy + 4).toFixed(1) + '" text-anchor="end" font-family="' + font + '" font-size="12" fill="#64748b">' + escXml(formatCompact(vv)) + '</text>');
      }
      var colStep = plotW / Math.max(1, labels.length);
      var groupW = Math.min(84, colStep * 0.68);
      var bwSingle = Math.max(8, (groupW - (series.length - 1) * 4) / Math.max(1, series.length));
      labels.forEach(function (lb, rIdx) {
        var gxStart = padL + rIdx * colStep + (colStep - groupW) / 2;
        series.forEach(function (s, sIdx) {
          var v = Math.max(0, s.values[rIdx] || 0);
          var bh = (v / vMax) * plotH;
          var bx = gxStart + sIdx * (bwSingle + 4);
          var by = padT + plotH - bh;
          parts.push('<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bwSingle.toFixed(1) + '" height="' + Math.max(2, bh).toFixed(1) + '" rx="4" fill="' + escXml(s.color) + '"/>');
          if (showValues) {
            parts.push('<text x="' + (bx + bwSingle / 2).toFixed(1) + '" y="' + (by - 6).toFixed(1) + '" text-anchor="middle" font-family="' + font + '" font-size="11" font-weight="600" fill="#334155">' + escXml(formatCompact(v)) + '</text>');
          }
        });
        parts.push('<text x="' + (padL + rIdx * colStep + colStep / 2).toFixed(1) + '" y="' + (padT + plotH + 22) + '" text-anchor="middle" font-family="' + font + '" font-size="12" fill="#334155">' + escXml(trunc(lb, 12)) + '</text>');
      });
    }

    parts.push('</svg>');
    return parts.join('');
  }

  function pullCsvFromSheetStudio() {
    var s5 = window.__sdsV6S5;
    if (!s5) return { ok: false, error: 'Sheet Studio (__sdsV6S5) is not loaded.' };
    try {
      var sheet = (typeof s5.activeSheet === 'function' ? s5.activeSheet() : null);
      if (!sheet && typeof s5.getState === 'function') {
        var st = s5.getState();
        if (st && st.workbook && Array.isArray(st.workbook.sheets)) {
          sheet = st.workbook.sheets[st.activeSheetIdx || 0];
        }
      }
      if (!sheet) return { ok: false, error: 'No active worksheet found in Sheet Studio.' };

      var maxR = 0, maxC = 0;
      var grid = null;
      if (Array.isArray(sheet.data) && sheet.data.length) {
        grid = sheet.data;
        maxR = Math.min(grid.length, 30);
        grid.slice(0, maxR).forEach(function (row) {
          if (Array.isArray(row) && row.length > maxC) maxC = Math.min(row.length, 10);
        });
      } else if (sheet.cells && typeof sheet.cells === 'object') {
        var keys = Object.keys(sheet.cells);
        var map = {};
        keys.forEach(function (k) {
          var m = k.match(/^([A-Z]+)(\d+)$/i);
          if (!m) return;
          var col = 0;
          var letters = m[1].toUpperCase();
          for (var i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64);
          var r = parseInt(m[2], 10);
          var rawCell = sheet.cells[k];
          var val = (rawCell && typeof rawCell === 'object') ? (rawCell.computed != null ? rawCell.computed : rawCell.value) : rawCell;
          if (val == null || val === '') return;
          if (r > maxR && r <= 30) maxR = r;
          if (col > maxC && col <= 10) maxC = col;
          map[r + ':' + col] = String(val);
        });
        grid = [];
        for (var rr = 1; rr <= maxR; rr++) {
          var rowArr = [];
          for (var cc = 1; cc <= maxC; cc++) rowArr.push(map[rr + ':' + cc] || '');
          grid.push(rowArr);
        }
      }
      if (!grid || !maxR || !maxC) return { ok: false, error: 'Active worksheet appears empty.' };
      var lines = grid.slice(0, maxR).map(function (row) {
        return row.slice(0, maxC).map(function (v) {
          var s = String(v == null ? '' : v);
          return (s.indexOf(',') >= 0 || s.indexOf('"') >= 0) ? '"' + s.replace(/"/g, '""') + '"' : s;
        }).join(',');
      });
      return { ok: true, csv: lines.join('\n'), rows: maxR, cols: maxC };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Failed reading Sheet Studio.' };
    }
  }

  /* ===================== ENGINE 2: Org-Chart & Gantt DSL ===================== */
  function buildOrgChartSvg(dslText, opts) {
    var o = opts || {};
    var W = Number(o.width) || 1020;
    var H = Number(o.height) || 540;
    var title = String(o.title || 'Organization Chart').trim();
    var accent = normalizeHex(o.accent || '#0284c7');
    var font = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

    var rawLines = String(dslText || '').replace(/\r\n/g, '\n').split('\n').filter(function (l) { return l.trim().length > 0; });
    if (!rawLines.length) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
        '<rect width="' + W + '" height="' + H + '" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>' +
        '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" font-family="' + font + '" font-size="18" fill="#64748b">Enter indented hierarchy lines</text></svg>';
    }

    var roots = [];
    var stack = [];
    rawLines.forEach(function (line) {
      var expanded = line.replace(/\t/g, '  ');
      var leading = (expanded.match(/^\s*/) || [''])[0].length;
      var level = Math.floor(leading / 2);
      var node = { label: expanded.trim(), level: level, children: [] };
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      if (stack.length === 0) roots.push(node);
      else stack[stack.length - 1].children.push(node);
      stack.push(node);
    });

    var maxDepth = 0;
    function measure(node, depth) {
      node.depth = depth;
      if (depth > maxDepth) maxDepth = depth;
      if (!node.children.length) { node.leafW = 1; return 1; }
      var sum = 0;
      node.children.forEach(function (ch) { sum += measure(ch, depth + 1); });
      node.leafW = sum;
      return sum;
    }
    var totalLeaves = 0;
    roots.forEach(function (r) { totalLeaves += measure(r, 0); });
    totalLeaves = Math.max(1, totalLeaves);

    var padX = 36, padTop = 78, padBottom = 34;
    var availW = W - padX * 2;
    var availH = H - padTop - padBottom;
    var levelH = availH / Math.max(1, maxDepth + 1);
    var boxW = clamp((availW / totalLeaves) - 18, 96, 200);
    var boxH = clamp(levelH * 0.56, 40, 62);

    var nodes = [];
    var edges = [];
    function assign(node, xStart) {
      var span = (node.leafW / totalLeaves) * availW;
      node.cx = xStart + span / 2;
      node.cy = padTop + node.depth * levelH + boxH / 2 + 8;
      nodes.push(node);
      var cur = xStart;
      node.children.forEach(function (ch) {
        var chSpan = (ch.leafW / totalLeaves) * availW;
        assign(ch, cur);
        edges.push({ from: node, to: ch });
        cur += chSpan;
      });
    }
    var rx = padX;
    roots.forEach(function (r) {
      var rSpan = (r.leafW / totalLeaves) * availW;
      assign(r, rx);
      rx += rSpan;
    });

    var depthColors = [accent, '#0f172a', '#0d9488', '#4f46e5', '#475569'];
    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">');
    parts.push('<rect width="' + W + '" height="' + H + '" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>');
    parts.push('<text x="36" y="44" font-family="' + font + '" font-size="22" font-weight="700" fill="#0f172a">' + escXml(trunc(title, 60)) + '</text>');

    edges.forEach(function (e) {
      var x1 = e.from.cx, y1 = e.from.cy + boxH / 2;
      var x2 = e.to.cx, y2 = e.to.cy - boxH / 2;
      var midY = (y1 + y2) / 2;
      parts.push('<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' V ' + midY.toFixed(1) + ' H ' + x2.toFixed(1) + ' V ' + y2.toFixed(1) + '" fill="none" stroke="#94a3b8" stroke-width="2"/>');
    });

    nodes.forEach(function (n) {
      var fill = depthColors[n.depth % depthColors.length];
      var isRoot = n.depth === 0;
      var bx = n.cx - boxW / 2;
      var by = n.cy - boxH / 2;
      var bg = isRoot ? fill : '#f8fafc';
      var stroke = isRoot ? fill : '#cbd5e1';
      var fg = isRoot ? ensureContrastText(fill, '#ffffff', 4.5) : '#0f172a';
      parts.push('<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + boxW.toFixed(1) + '" height="' + boxH.toFixed(1) + '" rx="10" fill="' + escXml(bg) + '" stroke="' + escXml(stroke) + '" stroke-width="1.8"/>');
      if (!isRoot) {
        parts.push('<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="6" height="' + boxH.toFixed(1) + '" rx="3" fill="' + escXml(fill) + '"/>');
      }
      var fontSize = boxW < 130 ? 11.5 : 13.5;
      parts.push('<text x="' + n.cx.toFixed(1) + '" y="' + (n.cy + 5).toFixed(1) + '" text-anchor="middle" font-family="' + font + '" font-size="' + fontSize + '" font-weight="' + (isRoot ? '700' : '600') + '" fill="' + escXml(fg) + '">' + escXml(trunc(n.label, Math.floor(boxW / 7.5))) + '</text>');
    });

    parts.push('</svg>');
    return parts.join('');
  }

  function buildGanttSvg(dslText, opts) {
    var o = opts || {};
    var W = Number(o.width) || 1040;
    var H = Number(o.height) || 520;
    var title = String(o.title || 'Project Gantt Timeline').trim();
    var palette = CHART_PALETTES[o.palette] || CHART_PALETTES.ocean;
    var font = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

    var rawLines = String(dslText || '').replace(/\r\n/g, '\n').split('\n')
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return l && l.indexOf('#') !== 0; });

    var tasks = [];
    rawLines.forEach(function (line, i) {
      var cols = line.split('|').map(function (c) { return c.trim(); });
      if (i === 0 && /task/i.test(cols[0]) && /start/i.test(cols[1] || '')) return;
      var name = cols[0] || ('Task ' + (i + 1));
      var startRaw = parseFloat(cols[1]);
      var start = Number.isFinite(startRaw) ? Math.max(1, startRaw) : 1;
      var dur = Math.max(0.5, parseFloat(cols[2]) || 1);
      var owner = cols[3] || 'Team';
      tasks.push({ name: name, start: start, dur: dur, owner: owner });
    });

    if (!tasks.length) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
        '<rect width="' + W + '" height="' + H + '" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>' +
        '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" font-family="' + font + '" font-size="18" fill="#64748b">Enter Task | StartWeek | Duration | Owner lines</text></svg>';
    }

    var minW = 1;
    var maxW = 4;
    var owners = [];
    tasks.forEach(function (t) {
      if (t.start + t.dur > maxW) maxW = Math.ceil(t.start + t.dur);
      if (owners.indexOf(t.owner) < 0) owners.push(t.owner);
    });
    var spanW = Math.max(4, maxW - minW);

    var labelW = 240, padR = 36, padT = 84, padB = 60;
    var plotW = W - labelW - padR;
    var plotH = H - padT - padB;
    var rowH = clamp(plotH / tasks.length, 28, 52);

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">');
    parts.push('<rect width="' + W + '" height="' + H + '" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>');
    parts.push('<text x="36" y="44" font-family="' + font + '" font-size="22" font-weight="700" fill="#0f172a">' + escXml(trunc(title, 60)) + '</text>');

    for (var wk = minW; wk <= maxW; wk++) {
      var gx = labelW + ((wk - minW) / spanW) * plotW;
      parts.push('<line x1="' + gx.toFixed(1) + '" y1="' + padT + '" x2="' + gx.toFixed(1) + '" y2="' + (padT + rowH * tasks.length) + '" stroke="#e2e8f0" stroke-width="1"/>');
      if (wk < maxW) {
        var center = gx + (plotW / spanW) / 2;
        parts.push('<text x="' + center.toFixed(1) + '" y="' + (padT - 10) + '" text-anchor="middle" font-family="' + font + '" font-size="12" font-weight="600" fill="#475569">W' + wk + '</text>');
      }
    }

    tasks.forEach(function (t, i) {
      var ry = padT + i * rowH;
      if (i % 2 === 1) {
        parts.push('<rect x="28" y="' + ry.toFixed(1) + '" width="' + (W - 56) + '" height="' + rowH.toFixed(1) + '" fill="#f8fafc"/>');
      }
      parts.push('<text x="36" y="' + (ry + rowH / 2 + 5).toFixed(1) + '" font-family="' + font + '" font-size="13" font-weight="600" fill="#0f172a">' + escXml(trunc(t.name, 28)) + '</text>');
      var color = palette[owners.indexOf(t.owner) % palette.length];
      var bx = labelW + ((t.start - minW) / spanW) * plotW;
      var bw = Math.max(12, (t.dur / spanW) * plotW);
      var bh = Math.max(16, rowH * 0.56);
      var by = ry + (rowH - bh) / 2;
      parts.push('<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="6" fill="' + escXml(color) + '"/>');
      var txtColor = ensureContrastText(color, '#ffffff', 4.5);
      if (bw > 64) {
        parts.push('<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (by + bh / 2 + 4).toFixed(1) + '" text-anchor="middle" font-family="' + font + '" font-size="11" font-weight="700" fill="' + escXml(txtColor) + '">' + escXml(t.dur + 'w') + '</text>');
      } else {
        parts.push('<text x="' + (bx + bw + 6).toFixed(1) + '" y="' + (by + bh / 2 + 4).toFixed(1) + '" font-family="' + font + '" font-size="11" font-weight="600" fill="#334155">' + escXml(t.dur + 'w') + '</text>');
      }
    });

    var lx = 36;
    var ly = H - 22;
    owners.slice(0, 7).forEach(function (own, i) {
      var c = palette[i % palette.length];
      parts.push('<rect x="' + lx + '" y="' + (ly - 11) + '" width="12" height="12" rx="3" fill="' + escXml(c) + '"/>');
      parts.push('<text x="' + (lx + 18) + '" y="' + ly + '" font-family="' + font + '" font-size="12" fill="#334155">' + escXml(trunc(own, 18)) + '</text>');
      lx += Math.max(88, own.length * 7.5 + 36);
    });

    parts.push('</svg>');
    return parts.join('');
  }

  /* ===================== ENGINE 4: Brand Palette & Font Extractor ===================== */
  function generateBrandThemes(input) {
    var raw = String(input || '#0284c7');
    var hexes = raw.match(/#[0-9a-fA-F]{3,8}/g) || ['#0284c7'];
    var primary = normalizeHex(hexes[0], '#0284c7');
    var pRgb = hexToRgb(primary);
    var pHsl = rgbToHsl(pRgb.r, pRgb.g, pRgb.b);

    var secondary = hexes[1] ? normalizeHex(hexes[1]) : hslToHex(pHsl.h + 38, clamp(pHsl.s, 45, 85), clamp(pHsl.l, 38, 56));
    var tertiary = hexes[2] ? normalizeHex(hexes[2]) : hslToHex(pHsl.h + 180, clamp(pHsl.s * 0.7, 30, 75), 48);

    var lightBg = '#f8fafc';
    var lightSurface = '#ffffff';
    var lightTitle = ensureContrastText(lightBg, hslToHex(pHsl.h, clamp(pHsl.s * 0.65, 25, 65), 16), 7.0);
    var lightText = ensureContrastText(lightBg, '#1e293b', 4.5);

    var darkBg = hslToHex(pHsl.h, clamp(pHsl.s * 0.45, 18, 42), 11);
    var darkSurface = hslToHex(pHsl.h, clamp(pHsl.s * 0.4, 15, 38), 16);
    var darkAccent = hslToHex(pHsl.h, clamp(pHsl.s, 55, 92), 62);
    var darkTitle = ensureContrastText(darkBg, '#f8fafc', 7.0);
    var darkText = ensureContrastText(darkBg, '#e2e8f0', 4.5);

    return {
      sourceHexes: hexes.map(function (h) { return normalizeHex(h); }),
      light: {
        name: 'Light Brand',
        bg: lightBg,
        surface: lightSurface,
        primary: primary,
        secondary: secondary,
        tertiary: tertiary,
        titleColor: lightTitle,
        textColor: lightText,
        accent: primary,
        ratio: Number(contrastRatio(lightText, lightBg).toFixed(2))
      },
      dark: {
        name: 'Dark Brand',
        bg: darkBg,
        surface: darkSurface,
        primary: darkAccent,
        secondary: secondary,
        tertiary: tertiary,
        titleColor: darkTitle,
        textColor: darkText,
        accent: darkAccent,
        ratio: Number(contrastRatio(darkText, darkBg).toFixed(2))
      }
    };
  }

  function applyBrandPalette(palette, opts) {
    var o = opts || {};
    var theme = palette || generateBrandThemes('#0284c7').light;
    var bg = normalizeHex(theme.bg || '#ffffff');
    var accent = normalizeHex(theme.accent || theme.primary || '#0284c7');
    var titleColor = ensureContrastText(bg, theme.titleColor || '#0f172a', 4.5);
    var textColor = ensureContrastText(bg, theme.textColor || '#1e293b', 4.5);
    var fontFamily = o.fontFamily || theme.fontFamily || '';

    return commitSlideChange(function () {
      var deck = getDeck();
      if (!deck || !Array.isArray(deck.slides) || !deck.slides.length) {
        return { ok: false, error: 'No active slide deck found.' };
      }
      var slidesTouched = 0;
      var elsTouched = 0;
      deck.slides.forEach(function (sl) {
        sl.bg = bg;
        slidesTouched++;
        (sl.elements || []).forEach(function (el) {
          if (el.type === 'text') {
            el.color = (el.role === 'title' || (Number(el.fontSize) || 0) >= 30) ? titleColor : textColor;
            if (fontFamily) el.fontFamily = fontFamily;
            elsTouched++;
          } else if (el.type === 'shape') {
            if (el.role === 'accent' || el.role === 'r5-accent') {
              el.fill = accent;
              if (el.text && el.text.trim()) {
                el.color = ensureContrastText(accent, '#ffffff', 4.5);
              }
              elsTouched++;
            }
          }
        });
      });
      return { ok: true, slidesTouched: slidesTouched, elsTouched: elsTouched, bg: bg, accent: accent };
    });
  }

  /* ===================== ENGINE 5: Accessibility & Contrast Auditor ===================== */
  function countWords(text) {
    var t = String(text || '').trim();
    if (!t) return 0;
    return t.split(/\s+/).filter(Boolean).length;
  }

  function boxesOverlap(a, b) {
    var ax1 = Number(a.x) || 0, ay1 = Number(a.y) || 0;
    var ax2 = ax1 + (Number(a.w) || 0), ay2 = ay1 + (Number(a.h) || 0);
    var bx1 = Number(b.x) || 0, by1 = Number(b.y) || 0;
    var bx2 = bx1 + (Number(b.w) || 0), by2 = by1 + (Number(b.h) || 0);
    var ox = Math.min(ax2, bx2) - Math.max(ax1, bx1);
    var oy = Math.min(ay2, by2) - Math.max(ay1, by1);
    if (ox <= 10 || oy <= 10) return false;
    var area = ox * oy;
    var minArea = Math.max(1, Math.min((ax2 - ax1) * (ay2 - ay1), (bx2 - bx1) * (by2 - by1)));
    return (area / minArea) > 0.18;
  }

  function auditDeckAccessibility(deckArg) {
    var deck = deckArg || getDeck();
    if (!deck || !Array.isArray(deck.slides)) {
      return { ok: false, score: 0, slideCount: 0, issues: [], summary: { contrast: 0, fontSize: 0, overlap: 0, alt: 0, dense: 0 } };
    }
    var issues = [];
    var summary = { contrast: 0, fontSize: 0, overlap: 0, alt: 0, dense: 0 };

    deck.slides.forEach(function (sl, sIdx) {
      var bg = normalizeHex(sl.bg || '#ffffff', '#ffffff');
      var els = Array.isArray(sl.elements) ? sl.elements : [];
      var slideWords = 0;

      els.forEach(function (el) {
        if (el.type === 'text') {
          var txt = String(el.text || '').trim();
          slideWords += countWords(txt);
          var fs = Number(el.fontSize) || 18;
          if (fs < 14 && el.role !== 'r5-slide-num' && el.role !== 'r5-footer') {
            summary.fontSize++;
            issues.push({
              kind: 'fontSize',
              severity: 'warn',
              slideIdx: sIdx,
              elId: el.id,
              message: 'Slide ' + (sIdx + 1) + ': Font size ' + fs + 'pt is below 14pt minimum.'
            });
          }
          if (txt.length > 0) {
            var fg = normalizeHex(el.color || '#0f172a', '#0f172a');
            var ratio = contrastRatio(fg, bg);
            var isLarge = fs >= 24 || (fs >= 19 && el.bold);
            var aaReq = isLarge ? 3.0 : 4.5;
            var aaaReq = isLarge ? 4.5 : 7.0;
            if (ratio < aaReq) {
              summary.contrast++;
              issues.push({
                kind: 'contrast',
                severity: 'error',
                slideIdx: sIdx,
                elId: el.id,
                ratio: Number(ratio.toFixed(2)),
                message: 'Slide ' + (sIdx + 1) + ': Low WCAG AA contrast (' + ratio.toFixed(2) + ':1, need >= ' + aaReq + ':1).'
              });
            } else if (ratio < aaaReq) {
              issues.push({
                kind: 'contrast-aaa',
                severity: 'info',
                slideIdx: sIdx,
                elId: el.id,
                ratio: Number(ratio.toFixed(2)),
                message: 'Slide ' + (sIdx + 1) + ': Passes AA (' + ratio.toFixed(2) + ':1) but below AAA (' + aaaReq + ':1).'
              });
            }
          }
        } else if (el.type === 'image') {
          if (!String(el.alt || '').trim()) {
            summary.alt++;
            issues.push({
              kind: 'alt',
              severity: 'warn',
              slideIdx: sIdx,
              elId: el.id,
              message: 'Slide ' + (sIdx + 1) + ': Image missing descriptive alt text.'
            });
          }
        }
      });

      if (slideWords > 90) {
        summary.dense++;
        issues.push({
          kind: 'dense',
          severity: 'warn',
          slideIdx: sIdx,
          elId: null,
          message: 'Slide ' + (sIdx + 1) + ': Dense text (' + slideWords + ' words; recommended <= 90).'
        });
      }

      // Check overlapping non-background elements
      var checkable = els.filter(function (e) {
        return e.type !== 'shape' && e.role !== 'r5-footer' && e.role !== 'r5-slide-num';
      });
      for (var i = 0; i < checkable.length; i++) {
        for (var j = i + 1; j < checkable.length; j++) {
          if (boxesOverlap(checkable[i], checkable[j])) {
            summary.overlap++;
            issues.push({
              kind: 'overlap',
              severity: 'warn',
              slideIdx: sIdx,
              elId: checkable[j].id,
              message: 'Slide ' + (sIdx + 1) + ': Overlapping bounding boxes detected.'
            });
          }
        }
      }
    });

    var penalty = summary.contrast * 12 + summary.fontSize * 6 + summary.overlap * 7 + summary.alt * 6 + summary.dense * 5;
    var score = clamp(100 - penalty, 0, 100);
    return { ok: true, score: score, slideCount: deck.slides.length, issues: issues, summary: summary };
  }

  function autoFixAccessibility(mode) {
    return commitSlideChange(function () {
      var deck = getDeck();
      if (!deck || !Array.isArray(deck.slides)) return { ok: false, error: 'No active deck.' };
      var fixed = 0;
      deck.slides.forEach(function (sl, sIdx) {
        var bg = normalizeHex(sl.bg || '#ffffff', '#ffffff');
        (sl.elements || []).forEach(function (el) {
          if (el.type === 'text') {
            if ((mode === 'all' || mode === 'contrast') && String(el.text || '').trim()) {
              var fs = Number(el.fontSize) || 18;
              var req = (fs >= 24 || (fs >= 19 && el.bold)) ? 3.0 : 4.5;
              if (contrastRatio(el.color || '#0f172a', bg) < req) {
                el.color = ensureContrastText(bg, null, 7.0);
                fixed++;
              }
            }
            if ((mode === 'all' || mode === 'fontSize') && el.role !== 'r5-slide-num' && el.role !== 'r5-footer') {
              if ((Number(el.fontSize) || 18) < 14) {
                el.fontSize = 14;
                fixed++;
              }
            }
          } else if (el.type === 'image' && (mode === 'all' || mode === 'alt')) {
            if (!String(el.alt || '').trim()) {
              el.alt = 'Slide ' + (sIdx + 1) + ' visual illustration';
              fixed++;
            }
          }
        });
      });
      return { ok: true, fixed: fixed };
    });
  }

  /* ===================== 15 Small Atomic Slide Tools ===================== */
  function runQuickSlideTool(toolId, opts) {
    var o = opts || {};
    var margin = 48;

    return commitSlideChange(function (s7) {
      var deck = getDeck();
      var sl = getActiveSlide();
      if (!deck || !sl) return { ok: false, error: 'No active slide found.' };
      if (!Array.isArray(sl.elements)) sl.elements = [];
      var els = sl.elements;
      var i;

      switch (toolId) {
        case 'align-left': {
          if (!els.length) return { ok: true, count: 0, msg: 'No elements to align.' };
          els.forEach(function (e) { e.x = margin; });
          return { ok: true, count: els.length, msg: 'Aligned ' + els.length + ' elements Left.' };
        }
        case 'align-center-h': {
          if (!els.length) return { ok: true, count: 0, msg: 'No elements to align.' };
          els.forEach(function (e) { e.x = Math.round((STAGE_W - (Number(e.w) || 0)) / 2); });
          return { ok: true, count: els.length, msg: 'Centered ' + els.length + ' elements horizontally.' };
        }
        case 'align-right': {
          if (!els.length) return { ok: true, count: 0, msg: 'No elements to align.' };
          els.forEach(function (e) { e.x = Math.round(STAGE_W - margin - (Number(e.w) || 0)); });
          return { ok: true, count: els.length, msg: 'Aligned ' + els.length + ' elements Right.' };
        }
        case 'distribute-h': {
          if (els.length < 3) return { ok: false, error: 'Need at least 3 elements to distribute horizontally.' };
          var sortedH = els.slice().sort(function (a, b) { return (a.x || 0) - (b.x || 0); });
          var minX = Number(sortedH[0].x) || 0;
          var maxRight = (Number(sortedH[sortedH.length - 1].x) || 0) + (Number(sortedH[sortedH.length - 1].w) || 0);
          var totalW = sortedH.reduce(function (s, e) { return s + (Number(e.w) || 0); }, 0);
          var gapH = (maxRight - minX - totalW) / (sortedH.length - 1);
          var curX = minX;
          sortedH.forEach(function (e) { e.x = Math.round(curX); curX += (Number(e.w) || 0) + gapH; });
          return { ok: true, count: els.length, msg: 'Distributed ' + els.length + ' elements horizontally.' };
        }
        case 'distribute-v': {
          if (els.length < 3) return { ok: false, error: 'Need at least 3 elements to distribute vertically.' };
          var sortedV = els.slice().sort(function (a, b) { return (a.y || 0) - (b.y || 0); });
          var minY = Number(sortedV[0].y) || 0;
          var maxBot = (Number(sortedV[sortedV.length - 1].y) || 0) + (Number(sortedV[sortedV.length - 1].h) || 0);
          var totalH = sortedV.reduce(function (s, e) { return s + (Number(e.h) || 0); }, 0);
          var gapV = (maxBot - minY - totalH) / (sortedV.length - 1);
          var curY = minY;
          sortedV.forEach(function (e) { e.y = Math.round(curY); curY += (Number(e.h) || 0) + gapV; });
          return { ok: true, count: els.length, msg: 'Distributed ' + els.length + ' elements vertically.' };
        }
        case 'snap-grid': {
          var step = Number(o.grid) || 10;
          els.forEach(function (e) {
            e.x = Math.round((Number(e.x) || 0) / step) * step;
            e.y = Math.round((Number(e.y) || 0) / step) * step;
            e.w = Math.max(step, Math.round((Number(e.w) || step) / step) * step);
            e.h = Math.max(step, Math.round((Number(e.h) || step) / step) * step);
          });
          return { ok: true, count: els.length, msg: 'Snapped ' + els.length + ' elements to ' + step + 'px grid.' };
        }
        case 'widget-kpi': {
          var kVal = o.value || '$1.42M';
          var kLabel = o.label || 'ANNUAL REVENUE';
          var kDelta = o.delta || '+18.4% YoY';
          var kx = 80, ky = 220;
          els.push(makeEl('shape', { role: 'r5-card', shapeKind: 'roundRect', x: kx, y: ky, w: 320, h: 190, fill: '#f8fafc', stroke: '#cbd5e1', text: '' }));
          els.push(makeEl('text', { x: kx + 24, y: ky + 22, w: 272, h: 28, fontSize: 14, bold: true, color: '#64748b', text: kLabel }));
          els.push(makeEl('text', { x: kx + 24, y: ky + 58, w: 272, h: 66, fontSize: 48, bold: true, color: '#0f172a', text: kVal }));
          els.push(makeEl('shape', { shapeKind: 'roundRect', x: kx + 24, y: ky + 132, w: 146, h: 34, fill: '#dcfce7', stroke: '#86efac', text: kDelta, fontSize: 14, bold: true, color: '#166534' }));
          return { ok: true, msg: 'Inserted KPI Metric Card.' };
        }
        case 'widget-comparison': {
          els.push(makeEl('shape', { shapeKind: 'roundRect', x: 64, y: 150, w: 560, h: 480, fill: '#f8fafc', stroke: '#cbd5e1', text: '' }));
          els.push(makeEl('text', { x: 96, y: 180, w: 496, h: 44, fontSize: 26, bold: true, color: '#0284c7', text: o.leftTitle || 'Option A — Pros' }));
          els.push(makeEl('text', { x: 96, y: 240, w: 496, h: 360, fontSize: 20, color: '#1e293b', text: '- Lower upfront cost\n- Fast 2-week rollout\n- Minimal training needed' }));
          els.push(makeEl('shape', { shapeKind: 'roundRect', x: 656, y: 150, w: 560, h: 480, fill: '#f8fafc', stroke: '#cbd5e1', text: '' }));
          els.push(makeEl('text', { x: 688, y: 180, w: 496, h: 44, fontSize: 26, bold: true, color: '#0f766e', text: o.rightTitle || 'Option B — Cons' }));
          els.push(makeEl('text', { x: 688, y: 240, w: 496, h: 360, fontSize: 20, color: '#1e293b', text: '- Higher long-term scaling\n- Custom migration plan\n- Needs dedicated owner' }));
          return { ok: true, msg: 'Inserted 2-Column Comparison Split.' };
        }
        case 'widget-chevron': {
          var steps = ['01  DISCOVER', '02  BUILD', '03  LAUNCH'];
          var fills = ['#0284c7', '#0d9488', '#4f46e5'];
          for (i = 0; i < 3; i++) {
            var cx = 74 + i * 384;
            els.push(makeEl('shape', { shapeKind: 'chevron', x: cx, y: 280, w: 360, h: 120, fill: fills[i], stroke: 'transparent', text: steps[i], fontSize: 22, bold: true, color: '#ffffff' }));
          }
          return { ok: true, msg: 'Inserted 3-Step Process Chevron bar.' };
        }
        case 'widget-quote': {
          els.push(makeEl('shape', { shapeKind: 'roundRect', x: 110, y: 190, w: 1060, h: 310, fill: '#f1f5f9', stroke: '#cbd5e1', text: '' }));
          els.push(makeEl('shape', { role: 'accent', shapeKind: 'rect', x: 110, y: 190, w: 14, h: 310, fill: '#0284c7', stroke: 'transparent', text: '' }));
          els.push(makeEl('text', { x: 164, y: 232, w: 950, h: 170, fontSize: 30, italic: true, color: '#0f172a', text: o.quote || '“Simplicity is about subtracting the obvious and adding the meaningful.”' }));
          els.push(makeEl('text', { x: 164, y: 422, w: 950, h: 40, fontSize: 18, bold: true, color: '#475569', text: o.author || '— John Maeda' }));
          return { ok: true, msg: 'Inserted Quote Spotlight card.' };
        }
        case 'widget-status-pill': {
          var status = String(o.status || 'ON TRACK').toUpperCase();
          var map = {
            'ON TRACK': { bg: '#dcfce7', border: '#22c55e', fg: '#166534' },
            'AT RISK':  { bg: '#fef3c7', border: '#f59e0b', fg: '#92400e' },
            'DONE':     { bg: '#dbeafe', border: '#3b82f6', fg: '#1e40af' }
          };
          var stStyle = map[status] || map['ON TRACK'];
          els.push(makeEl('shape', { shapeKind: 'roundRect', x: 960, y: 44, w: 240, h: 52, fill: stStyle.bg, stroke: stStyle.border, text: status, fontSize: 16, bold: true, color: stStyle.fg }));
          return { ok: true, msg: 'Inserted status pill: ' + status };
        }
        case 'batch-slide-numbers': {
          var total = deck.slides.length;
          deck.slides.forEach(function (s, idx) {
            if (!Array.isArray(s.elements)) s.elements = [];
            s.elements = s.elements.filter(function (e) { return e.role !== 'r5-slide-num'; });
            s.elements.push(makeEl('text', {
              role: 'r5-slide-num', x: STAGE_W - 160, y: STAGE_H - 42, w: 120, h: 28,
              fontSize: 14, align: 'right', color: ensureContrastText(s.bg || '#ffffff', '#64748b', 4.5),
              text: (idx + 1) + ' / ' + total
            }));
          });
          return { ok: true, count: total, msg: 'Added slide numbers (1 / ' + total + ') to all slides.' };
        }
        case 'batch-footer': {
          var fText = String(o.text || 'Confidential — Generated with SDS PDF Studio').trim();
          deck.slides.forEach(function (s) {
            if (!Array.isArray(s.elements)) s.elements = [];
            s.elements = s.elements.filter(function (e) { return e.role !== 'r5-footer'; });
            s.elements.push(makeEl('text', {
              role: 'r5-footer', x: 48, y: STAGE_H - 42, w: 860, h: 28,
              fontSize: 14, align: 'left', color: ensureContrastText(s.bg || '#ffffff', '#64748b', 4.5),
              text: fText
            }));
          });
          return { ok: true, count: deck.slides.length, msg: 'Added running footer to ' + deck.slides.length + ' slides.' };
        }
        case 'autofit-text': {
          var adjusted = 0;
          els.forEach(function (e) {
            if (e.type !== 'text') return;
            var txt = String(e.text || '');
            if (!txt) return;
            var w = Math.max(80, Number(e.w) || 320);
            var h = Math.max(36, Number(e.h) || 120);
            var fs = Number(e.fontSize) || 24;
            while (fs > 14) {
              var cpl = Math.max(8, Math.floor(w / (fs * 0.56)));
              var lines = txt.split('\n').reduce(function (acc, line) {
                return acc + Math.max(1, Math.ceil(line.length / cpl));
              }, 0);
              if (lines * fs * 1.28 <= h) break;
              fs -= 1;
            }
            if (fs !== (Number(e.fontSize) || 24)) { e.fontSize = fs; adjusted++; }
          });
          return { ok: true, count: adjusted, msg: 'Auto-fit font size on ' + adjusted + ' text box(es).' };
        }
        case 'duplicate-slide': {
          var cloneEls = (sl.elements || []).map(function (e) {
            return Object.assign({}, JSON.parse(JSON.stringify(e)), { id: makeId('el') });
          });
          var copy = makeSlide({ bg: sl.bg || '#ffffff', notes: sl.notes || '', elements: cloneEls });
          var curIdx = clamp(getActiveSlideIdx(), 0, deck.slides.length - 1);
          deck.slides.splice(curIdx + 1, 0, copy);
          try {
            var st = typeof s7.getState === 'function' ? s7.getState() : null;
            if (st) st.activeSlideIdx = curIdx + 1;
          } catch (_) {}
          return { ok: true, slideIdx: curIdx + 1, slideId: copy.id, msg: 'Duplicated slide #' + (curIdx + 1) + ' -> #' + (curIdx + 2) + '.' };
        }
        default:
          return { ok: false, error: 'Unknown quick slide tool: ' + toolId };
      }
    });
  }

  /* ===================== UI Styles (Zero backdrop-filter, 100dvh, 40px+, 16px) ===================== */
  var _styleInjected = false;
  function injectStyles() {
    if (_styleInjected || document.getElementById(PREFIX + 'styles')) return;
    _styleInjected = true;
    var css = [
      '.' + PREFIX + 'overlay{position:fixed;inset:0;z-index:' + Z_MODAL + ';background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}',
      '.' + PREFIX + 'modal{width:100%;max-width:1120px;max-height:calc(100dvh - 24px);height:calc(100dvh - 24px);background:#ffffff;color:#0f172a;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 64px rgba(15,23,42,0.42);border:1px solid #cbd5e1;}',
      '.' + PREFIX + 'hdr{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;background:#0f172a;color:#f8fafc;gap:12px;flex-shrink:0;}',
      '.' + PREFIX + 'title{font-size:17px;font-weight:700;margin:0;line-height:1.2;}',
      '.' + PREFIX + 'sub{font-size:12px;color:#cbd5e1;margin-top:2px;}',
      '.' + PREFIX + 'btn{min-height:40px;min-width:40px;padding:8px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;}',
      '.' + PREFIX + 'btn:hover{background:#f1f5f9;}',
      '.' + PREFIX + 'btnPrimary{background:#0284c7;color:#ffffff;border-color:#0284c7;}',
      '.' + PREFIX + 'btnPrimary:hover{background:#0369a1;}',
      '.' + PREFIX + 'btnDanger{background:#dc2626;color:#ffffff;border-color:#dc2626;}',
      '.' + PREFIX + 'btnDark{background:#1e293b;color:#f8fafc;border-color:#334155;}',
      '.' + PREFIX + 'tabs{display:flex;gap:6px;padding:10px 14px;background:#f8fafc;border-bottom:1px solid #e2e8f0;overflow-x:auto;-webkit-overflow-scrolling:touch;flex-shrink:0;}',
      '.' + PREFIX + 'tab{min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid transparent;background:transparent;color:#475569;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;touch-action:manipulation;}',
      '.' + PREFIX + 'tabActive{background:#0284c7;color:#ffffff;}',
      '.' + PREFIX + 'body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:16px;display:flex;flex-direction:column;gap:14px;}',
      '.' + PREFIX + 'grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;align-items:start;}',
      '.' + PREFIX + 'gridWidgets{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;}',
      '.' + PREFIX + 'card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;}',
      '.' + PREFIX + 'label{font-size:13px;font-weight:600;color:#334155;display:flex;flex-direction:column;gap:6px;}',
      '.' + PREFIX + 'input,.' + PREFIX + 'select,.' + PREFIX + 'textarea{font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-family:inherit;min-height:40px;box-sizing:border-box;width:100%;}',
      '.' + PREFIX + 'textarea{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;min-height:132px;resize:vertical;line-height:1.45;}',
      '.' + PREFIX + 'row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.' + PREFIX + 'preview{width:100%;min-height:240px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:8px;box-sizing:border-box;}',
      '.' + PREFIX + 'preview img{max-width:100%;height:auto;display:block;border-radius:8px;}',
      '.' + PREFIX + 'toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:' + (Z_PROMPTER + 10) + ';background:#0f172a;color:#f8fafc;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 8px 28px rgba(15,23,42,0.35);max-width:90vw;}',
      '.' + PREFIX + 'issue{padding:10px 12px;border-radius:10px;border:1px solid #e2e8f0;background:#ffffff;font-size:13px;display:flex;justify-content:space-between;gap:8px;align-items:center;}',
      '.' + PREFIX + 'issueErr{border-left:4px solid #dc2626;}',
      '.' + PREFIX + 'issueWarn{border-left:4px solid #f59e0b;}',
      '.' + PREFIX + 'issueInfo{border-left:4px solid #0284c7;}',
      '.' + PREFIX + 'prompter{position:fixed;inset:0;z-index:' + Z_PROMPTER + ';background:#020617;color:#f8fafc;display:flex;flex-direction:column;height:100dvh;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}',
      '.' + PREFIX + 'prompterBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;background:#0f172a;border-bottom:1px solid #1e293b;flex-shrink:0;}',
      '.' + PREFIX + 'prompterScroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12vh 8vw 40vh 8vw;scroll-behavior:auto;}',
      '.' + PREFIX + 'prompterMirror{transform:scaleX(-1);}',
      '.' + PREFIX + 'prompterCue{margin-bottom:44px;padding-bottom:28px;border-bottom:1px dashed #334155;}',
      '.' + PREFIX + 'prompterCueTag{font-size:14px;font-weight:700;color:#38bdf8;margin-bottom:10px;text-transform:uppercase;letter-spacing:0.06em;}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = PREFIX + 'styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  var _toastTimer = null;
  function toast(msg) {
    var old = document.getElementById(PREFIX + 'toast');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var div = document.createElement('div');
    div.id = PREFIX + 'toast';
    div.className = PREFIX + 'toast';
    div.textContent = String(msg || '');
    document.body.appendChild(div);
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 3200);
  }

  /* ===================== Modal State & Teleprompter ===================== */
  var _modalEl = null;
  var _prompterEl = null;
  var _escBound = false;
  var _activeTab = 'chart';
  var _lastChartSvg = '';
  var _lastDiagSvg = '';
  var _prompterRaf = null;
  var _prompterTimer = null;

  var DEFAULT_CSV = 'Quarter,Revenue,Expenses,Profit\nQ1,120,75,45\nQ2,165,90,75\nQ3,210,115,95\nQ4,268,140,128';
  var DEFAULT_ORG = 'CEO\n  VP Engineering\n    Platform Lead\n    Mobile Lead\n  VP Product\n    Design Lead\n  VP Growth\n    Sales Lead';
  var DEFAULT_GANTT = 'Discovery | 1 | 2 | Product\nArchitecture | 2 | 2 | Eng\nCore Build | 4 | 4 | Eng\nQA & Beta | 7 | 2 | QA\nLaunch | 9 | 1 | Growth';

  function onGlobalKeyDown(e) {
    if (e.key !== 'Escape') return;
    if (_prompterEl) { closePrompter(); e.preventDefault(); return; }
    if (_modalEl) { close(); e.preventDefault(); }
  }

  function ensureEscListener() {
    if (_escBound) return;
    _escBound = true;
    document.addEventListener('keydown', onGlobalKeyDown);
  }

  function releaseEscListener() {
    if (!_escBound || _modalEl || _prompterEl) return;
    _escBound = false;
    document.removeEventListener('keydown', onGlobalKeyDown);
  }

  function openTeleprompter() {
    injectStyles();
    closePrompter();
    ensureEscListener();

    var deck = getDeck();
    var slides = (deck && Array.isArray(deck.slides)) ? deck.slides : [];
    var cues = slides.map(function (s, idx) {
      var n = String(s.notes || '').trim();
      if (!n) {
        var t = (s.elements || []).find(function (e) { return e.type === 'text' && e.role === 'title'; });
        n = t && t.text ? ('[No speaker notes] Slide topic: ' + t.text) : '[No speaker notes for this slide]';
      }
      return { idx: idx, text: n, words: countWords(n) };
    });
    if (!cues.length) cues.push({ idx: 0, text: 'No slides loaded in Slide Studio yet. Add slides and speaker notes to begin rehearsing.', words: 16 });

    var totalWords = cues.reduce(function (a, c) { return a + c.words; }, 0);
    var playing = false;
    var wpm = 135;
    var fontSize = 32;
    var mirror = false;
    var elapsedSec = 0;
    var lastFrame = 0;

    var root = document.createElement('div');
    root.className = PREFIX + 'prompter';
    root.id = PREFIX + 'prompter';

    root.innerHTML =
      '<div class="' + PREFIX + 'prompterBar">' +
        '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-act="play" type="button">Play</button>' +
        '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnDark" data-act="mirror" type="button">Mirror: Off</button>' +
        '<label style="color:#cbd5e1;font-size:13px;display:inline-flex;align-items:center;gap:6px;">WPM <input type="range" min="60" max="260" step="5" value="' + wpm + '" data-act="wpm" style="width:96px;min-height:40px;"></label>' +
        '<span data-role="wpmVal" style="color:#38bdf8;font-size:13px;font-weight:700;min-width:56px;">' + wpm + ' wpm</span>' +
        '<label style="color:#cbd5e1;font-size:13px;display:inline-flex;align-items:center;gap:6px;">Size <input type="range" min="20" max="56" step="2" value="' + fontSize + '" data-act="size" style="width:80px;min-height:40px;"></label>' +
        '<span data-role="timer" style="color:#facc15;font-family:ui-monospace,monospace;font-size:14px;font-weight:700;margin-left:auto;">00:00 / ' + formatTime(Math.ceil((totalWords / wpm) * 60)) + '</span>' +
        '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnDanger" data-act="close" type="button">Exit</button>' +
      '</div>' +
      '<div class="' + PREFIX + 'prompterBar" style="background:#020617;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;">' +
        cues.map(function (c) {
          return '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnDark" style="min-height:40px;padding:6px 12px;font-size:13px;" data-jump="' + c.idx + '" type="button">Slide ' + (c.idx + 1) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="' + PREFIX + 'prompterScroll" data-role="scroll"></div>';

    var scrollBox = root.querySelector('[data-role="scroll"]');
    scrollBox.style.fontSize = fontSize + 'px';
    scrollBox.style.lineHeight = '1.5';
    scrollBox.innerHTML = cues.map(function (c) {
      return '<div class="' + PREFIX + 'prompterCue" data-cue="' + c.idx + '">' +
        '<div class="' + PREFIX + 'prompterCueTag">Slide ' + (c.idx + 1) + ' (' + c.words + ' words)</div>' +
        '<div>' + escHtml(c.text).replace(/\n/g, '<br>') + '</div>' +
      '</div>';
    }).join('');

    function formatTime(sec) {
      var s = Math.max(0, Math.floor(sec));
      var mm = Math.floor(s / 60);
      var ss = s % 60;
      return (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
    }

    function updateTimerUi() {
      var estTotal = Math.max(5, Math.ceil((totalWords / wpm) * 60));
      var tEl = root.querySelector('[data-role="timer"]');
      if (tEl) tEl.textContent = formatTime(elapsedSec) + ' / ' + formatTime(estTotal);
    }

    var scrollPos = 0;
    scrollBox.addEventListener('scroll', function () {
      if (Math.abs(scrollBox.scrollTop - scrollPos) > 2) scrollPos = scrollBox.scrollTop;
    }, { passive: true });

    function step(ts) {
      if (!playing || _prompterEl !== root) { lastFrame = 0; return; }
      if (!lastFrame) { lastFrame = ts; scrollPos = scrollBox.scrollTop; }
      var dt = Math.min(0.1, (ts - lastFrame) / 1000);
      lastFrame = ts;
      var pxPerSec = (wpm / 60) * (fontSize * 0.48);
      scrollPos += pxPerSec * dt;
      scrollBox.scrollTop = scrollPos;
      _prompterRaf = requestAnimationFrame(step);
    }

    root.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'close') { closePrompter(); return; }
      if (act === 'play') {
        playing = !playing;
        btn.textContent = playing ? 'Pause' : 'Play';
        if (playing) { lastFrame = 0; _prompterRaf = requestAnimationFrame(step); }
        else if (_prompterRaf) { cancelAnimationFrame(_prompterRaf); _prompterRaf = null; }
      } else if (act === 'mirror') {
        mirror = !mirror;
        btn.textContent = 'Mirror: ' + (mirror ? 'On' : 'Off');
        scrollBox.classList.toggle(PREFIX + 'prompterMirror', mirror);
      } else if (btn.hasAttribute('data-jump')) {
        var idx = btn.getAttribute('data-jump');
        var cue = scrollBox.querySelector('[data-cue="' + idx + '"]');
        if (cue) scrollBox.scrollTop = Math.max(0, cue.offsetTop - 60);
      }
    });

    root.addEventListener('input', function (ev) {
      var act = ev.target.getAttribute('data-act');
      if (act === 'wpm') {
        wpm = clamp(ev.target.value, 60, 260);
        var wv = root.querySelector('[data-role="wpmVal"]');
        if (wv) wv.textContent = wpm + ' wpm';
        updateTimerUi();
      } else if (act === 'size') {
        fontSize = clamp(ev.target.value, 20, 56);
        scrollBox.style.fontSize = fontSize + 'px';
      }
    });

    _prompterTimer = setInterval(function () {
      if (playing) { elapsedSec++; updateTimerUi(); }
    }, 1000);

    _prompterEl = root;
    document.body.appendChild(root);
  }

  function closePrompter() {
    if (_prompterRaf) { cancelAnimationFrame(_prompterRaf); _prompterRaf = null; }
    if (_prompterTimer) { clearInterval(_prompterTimer); _prompterTimer = null; }
    if (_prompterEl && _prompterEl.parentNode) _prompterEl.parentNode.removeChild(_prompterEl);
    _prompterEl = null;
    releaseEscListener();
  }

  /* ===================== Tab Renderers ===================== */
  function renderTabContent(body, tabId) {
    body.innerHTML = '';

    if (tabId === 'chart') {
      body.innerHTML =
        '<div class="' + PREFIX + 'grid2">' +
          '<div class="' + PREFIX + 'card">' +
            '<label class="' + PREFIX + 'label">Chart Title<input class="' + PREFIX + 'input" id="' + PREFIX + 'chartTitle" value="Quarterly Revenue & Profit"></label>' +
            '<div class="' + PREFIX + 'row">' +
              '<label class="' + PREFIX + 'label" style="flex:1;min-width:140px;">Chart Type' +
                '<select class="' + PREFIX + 'select" id="' + PREFIX + 'chartType">' +
                  '<option value="bar">Vertical Bar</option>' +
                  '<option value="hbar">Horizontal Bar</option>' +
                  '<option value="line">Line Chart</option>' +
                  '<option value="donut">Donut / Pie</option>' +
                  '<option value="stacked">Stacked Bar</option>' +
                '</select>' +
              '</label>' +
              '<label class="' + PREFIX + 'label" style="flex:1;min-width:140px;">Palette' +
                '<select class="' + PREFIX + 'select" id="' + PREFIX + 'chartPalette">' +
                  '<option value="ocean">Ocean</option>' +
                  '<option value="emerald">Emerald</option>' +
                  '<option value="sunset">Sunset</option>' +
                  '<option value="royal">Royal</option>' +
                  '<option value="slate">Slate</option>' +
                '</select>' +
              '</label>' +
            '</div>' +
            '<label class="' + PREFIX + 'label">CSV / TSV Data<textarea class="' + PREFIX + 'textarea" id="' + PREFIX + 'chartCsv">' + escHtml(DEFAULT_CSV) + '</textarea></label>' +
            '<div class="' + PREFIX + 'row">' +
              '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnPullSheet" type="button">Pull from Sheet Studio</button>' +
              '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnDlChartSvg" type="button">Download SVG</button>' +
            '</div>' +
            '<div class="' + PREFIX + 'row">' +
              '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" id="' + PREFIX + 'btnInsertChart" type="button">Insert on Active Slide</button>' +
              '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnInsertChartNew" type="button">Insert on New Slide</button>' +
            '</div>' +
          '</div>' +
          '<div class="' + PREFIX + 'card">' +
            '<div style="font-size:13px;font-weight:700;color:#334155;">Live Chart Preview</div>' +
            '<div class="' + PREFIX + 'preview"><img id="' + PREFIX + 'chartPrevImg" alt="Live chart preview"></div>' +
          '</div>' +
        '</div>';

      var refreshChart = function () {
        var csv = body.querySelector('#' + PREFIX + 'chartCsv').value;
        var title = body.querySelector('#' + PREFIX + 'chartTitle').value;
        var type = body.querySelector('#' + PREFIX + 'chartType').value;
        var palette = body.querySelector('#' + PREFIX + 'chartPalette').value;
        _lastChartSvg = buildChartSvg(csv, { title: title, type: type, palette: palette });
        renderSvgPreviewToImg(body.querySelector('#' + PREFIX + 'chartPrevImg'), _lastChartSvg);
      };
      ['chartCsv', 'chartTitle', 'chartType', 'chartPalette'].forEach(function (id) {
        body.querySelector('#' + PREFIX + id).addEventListener('input', refreshChart);
        body.querySelector('#' + PREFIX + id).addEventListener('change', refreshChart);
      });
      body.querySelector('#' + PREFIX + 'btnPullSheet').addEventListener('click', function () {
        var res = pullCsvFromSheetStudio();
        if (!res.ok) { toast(res.error); return; }
        body.querySelector('#' + PREFIX + 'chartCsv').value = res.csv;
        refreshChart();
        toast('Pulled ' + res.rows + ' rows x ' + res.cols + ' cols from Sheet Studio.');
      });
      body.querySelector('#' + PREFIX + 'btnDlChartSvg').addEventListener('click', function () {
        refreshChart();
        var fn = safeFilename(body.querySelector('#' + PREFIX + 'chartTitle').value, 'chart') + '.svg';
        triggerDownload(new Blob([_lastChartSvg], { type: 'image/svg+xml;charset=utf-8' }), fn);
        toast('Downloaded ' + fn);
      });
      var doInsertChart = function (asNew) {
        refreshChart();
        var title = body.querySelector('#' + PREFIX + 'chartTitle').value;
        rasterizeSvgToPng(_lastChartSvg, 960, 520).then(function (png) {
          var r = insertImageToDeck(png.dataUrl, { asNewSlide: asNew, title: title, w: 960, h: 520, alt: title + ' chart' });
          toast(r.ok ? (asNew ? 'Inserted chart on new slide.' : 'Inserted chart onto active slide.') : r.error);
        }).catch(function (err) { toast('Chart error: ' + (err && err.message ? err.message : String(err || 'Unknown error'))); });
      };
      body.querySelector('#' + PREFIX + 'btnInsertChart').addEventListener('click', function () { doInsertChart(false); });
      body.querySelector('#' + PREFIX + 'btnInsertChartNew').addEventListener('click', function () { doInsertChart(true); });
      refreshChart();
      return;
    }

    if (tabId === 'diagram') {
      body.innerHTML =
        '<div class="' + PREFIX + 'grid2">' +
          '<div class="' + PREFIX + 'card">' +
            '<div class="' + PREFIX + 'row">' +
              '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" id="' + PREFIX + 'diagModeOrg" type="button">Org Chart (Indent DSL)</button>' +
              '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'diagModeGantt" type="button">Gantt (Pipe DSL)</button>' +
            '</div>' +
            '<label class="' + PREFIX + 'label">Diagram Title<input class="' + PREFIX + 'input" id="' + PREFIX + 'diagTitle" value="Organization Chart"></label>' +
            '<label class="' + PREFIX + 'label">DSL Source<textarea class="' + PREFIX + 'textarea" id="' + PREFIX + 'diagDsl" style="min-height:175px;">' + escHtml(DEFAULT_ORG) + '</textarea></label>' +
            '<div class="' + PREFIX + 'row">' +
              '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" id="' + PREFIX + 'btnInsertDiag" type="button">Insert on Active Slide</button>' +
              '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnInsertDiagNew" type="button">Insert on New Slide</button>' +
              '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnDlDiagSvg" type="button">Download SVG</button>' +
            '</div>' +
          '</div>' +
          '<div class="' + PREFIX + 'card">' +
            '<div style="font-size:13px;font-weight:700;color:#334155;">Live Diagram Preview</div>' +
            '<div class="' + PREFIX + 'preview"><img id="' + PREFIX + 'diagPrevImg" alt="Live diagram preview"></div>' +
          '</div>' +
        '</div>';

      var diagMode = 'org';
      var refreshDiag = function () {
        var title = body.querySelector('#' + PREFIX + 'diagTitle').value;
        var dsl = body.querySelector('#' + PREFIX + 'diagDsl').value;
        _lastDiagSvg = diagMode === 'org'
          ? buildOrgChartSvg(dsl, { title: title })
          : buildGanttSvg(dsl, { title: title });
        renderSvgPreviewToImg(body.querySelector('#' + PREFIX + 'diagPrevImg'), _lastDiagSvg);
      };
      body.querySelector('#' + PREFIX + 'diagModeOrg').addEventListener('click', function () {
        diagMode = 'org';
        body.querySelector('#' + PREFIX + 'diagModeOrg').classList.add(PREFIX + 'btnPrimary');
        body.querySelector('#' + PREFIX + 'diagModeGantt').classList.remove(PREFIX + 'btnPrimary');
        body.querySelector('#' + PREFIX + 'diagTitle').value = 'Organization Chart';
        body.querySelector('#' + PREFIX + 'diagDsl').value = DEFAULT_ORG;
        refreshDiag();
      });
      body.querySelector('#' + PREFIX + 'diagModeGantt').addEventListener('click', function () {
        diagMode = 'gantt';
        body.querySelector('#' + PREFIX + 'diagModeGantt').classList.add(PREFIX + 'btnPrimary');
        body.querySelector('#' + PREFIX + 'diagModeOrg').classList.remove(PREFIX + 'btnPrimary');
        body.querySelector('#' + PREFIX + 'diagTitle').value = 'Project Gantt Timeline';
        body.querySelector('#' + PREFIX + 'diagDsl').value = DEFAULT_GANTT;
        refreshDiag();
      });
      body.querySelector('#' + PREFIX + 'diagTitle').addEventListener('input', refreshDiag);
      body.querySelector('#' + PREFIX + 'diagDsl').addEventListener('input', refreshDiag);
      body.querySelector('#' + PREFIX + 'btnDlDiagSvg').addEventListener('click', function () {
        refreshDiag();
        var fn = safeFilename(body.querySelector('#' + PREFIX + 'diagTitle').value, diagMode) + '.svg';
        triggerDownload(new Blob([_lastDiagSvg], { type: 'image/svg+xml;charset=utf-8' }), fn);
        toast('Downloaded ' + fn);
      });
      var doInsertDiag = function (asNew) {
        refreshDiag();
        var title = body.querySelector('#' + PREFIX + 'diagTitle').value;
        var w = diagMode === 'org' ? 1020 : 1040;
        var h = diagMode === 'org' ? 540 : 520;
        rasterizeSvgToPng(_lastDiagSvg, w, h).then(function (png) {
          var r = insertImageToDeck(png.dataUrl, { asNewSlide: asNew, title: title, w: w, h: h, alt: title + ' diagram' });
          toast(r.ok ? (asNew ? 'Inserted diagram on new slide.' : 'Inserted diagram onto active slide.') : r.error);
        }).catch(function (err) { toast('Diagram error: ' + (err && err.message ? err.message : String(err || 'Unknown error'))); });
      };
      body.querySelector('#' + PREFIX + 'btnInsertDiag').addEventListener('click', function () { doInsertDiag(false); });
      body.querySelector('#' + PREFIX + 'btnInsertDiagNew').addEventListener('click', function () { doInsertDiag(true); });
      refreshDiag();
      return;
    }

    if (tabId === 'prompter') {
      var deck = getDeck();
      var slides = (deck && Array.isArray(deck.slides)) ? deck.slides : [];
      var totalNotesWords = slides.reduce(function (a, s) { return a + countWords(s.notes || ''); }, 0);
      body.innerHTML =
        '<div class="' + PREFIX + 'card">' +
          '<h3 style="margin:0;font-size:18px;">Speaker Cue Teleprompter</h3>' +
          '<p style="margin:0;font-size:14px;color:#475569;">Reads speaker notes across all <strong>' + slides.length + '</strong> slide(s) (' + totalNotesWords + ' total words) in an offline full-screen prompter with WPM scroll speed, font size, mirror mode, play/pause, slide-jump bar, and live timer.</p>' +
          '<div class="' + PREFIX + 'row">' +
            '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" id="' + PREFIX + 'btnLaunchPrompter" type="button">Launch Full-Screen Teleprompter</button>' +
          '</div>' +
        '</div>';
      body.querySelector('#' + PREFIX + 'btnLaunchPrompter').addEventListener('click', openTeleprompter);
      return;
    }

    if (tabId === 'brand') {
      body.innerHTML =
        '<div class="' + PREFIX + 'card">' +
          '<div class="' + PREFIX + 'row">' +
            '<label class="' + PREFIX + 'label" style="flex:0 0 110px;">Primary Color<input class="' + PREFIX + 'input" id="' + PREFIX + 'brandPicker" type="color" value="#0284c7" style="padding:4px;"></label>' +
            '<label class="' + PREFIX + 'label" style="flex:1;min-width:220px;">Hex Code(s) (1 or 3–5 hex codes)<input class="' + PREFIX + 'input" id="' + PREFIX + 'brandHexes" value="#0284c7, #0d9488, #f59e0b"></label>' +
            '<label class="' + PREFIX + 'label" style="flex:1;min-width:190px;">Font Pair' +
              '<select class="' + PREFIX + 'select" id="' + PREFIX + 'brandFont">' +
                '<option value="system-ui, -apple-system, Segoe UI, sans-serif">Modern Sans</option>' +
                '<option value="Georgia, Cambria, serif">Editorial Serif</option>' +
                '<option value="ui-monospace, SFMono-Regular, Menlo, monospace">Technical Mono</option>' +
              '</select>' +
            '</label>' +
          '</div>' +
        '</div>' +
        '<div class="' + PREFIX + 'grid2" id="' + PREFIX + 'brandCards"></div>';

      var refreshBrand = function () {
        var hexStr = body.querySelector('#' + PREFIX + 'brandHexes').value;
        var fontFam = body.querySelector('#' + PREFIX + 'brandFont').value;
        var themes = generateBrandThemes(hexStr);
        var host = body.querySelector('#' + PREFIX + 'brandCards');
        host.innerHTML = ['light', 'dark'].map(function (mode) {
          var t = themes[mode];
          return '<div class="' + PREFIX + 'card">' +
            '<div style="border-radius:10px;padding:18px;background:' + escHtml(t.bg) + ';border:1px solid #cbd5e1;font-family:' + escHtml(fontFam) + ';">' +
              '<div style="width:52px;height:6px;border-radius:3px;background:' + escHtml(t.accent) + ';margin-bottom:10px;"></div>' +
              '<div style="font-size:20px;font-weight:800;color:' + escHtml(t.titleColor) + ';">' + escHtml(t.name) + '</div>' +
              '<div style="font-size:14px;color:' + escHtml(t.textColor) + ';margin-top:6px;">WCAG contrast ratio: <strong>' + t.ratio + ':1</strong></div>' +
            '</div>' +
            '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" data-apply="' + mode + '" type="button">Apply ' + escHtml(t.name) + ' to All Slides</button>' +
          '</div>';
        }).join('');
        host.querySelectorAll('[data-apply]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var m = btn.getAttribute('data-apply');
            var r = applyBrandPalette(themes[m], { fontFamily: fontFam });
            toast(r.ok ? ('Applied ' + themes[m].name + ' across ' + r.slidesTouched + ' slide(s).') : r.error);
          });
        });
      };
      body.querySelector('#' + PREFIX + 'brandPicker').addEventListener('input', function (e) {
        body.querySelector('#' + PREFIX + 'brandHexes').value = e.target.value;
        refreshBrand();
      });
      body.querySelector('#' + PREFIX + 'brandHexes').addEventListener('input', refreshBrand);
      body.querySelector('#' + PREFIX + 'brandFont').addEventListener('change', refreshBrand);
      refreshBrand();
      return;
    }

    if (tabId === 'audit') {
      body.innerHTML =
        '<div class="' + PREFIX + 'card">' +
          '<div class="' + PREFIX + 'row">' +
            '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnPrimary" id="' + PREFIX + 'btnRunAudit" type="button">Re-Scan Deck</button>' +
            '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnFixContrast" type="button">Auto-Fix Contrast</button>' +
            '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnFixFont" type="button">Auto-Fix Fonts (&lt;14pt)</button>' +
            '<button class="' + PREFIX + 'btn" id="' + PREFIX + 'btnFixAlt" type="button">Auto-Fix Alt Text</button>' +
            '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnDark" id="' + PREFIX + 'btnFixAll" type="button">Auto-Fix All</button>' +
          '</div>' +
          '<div id="' + PREFIX + 'auditResults" style="display:flex;flex-direction:column;gap:8px;"></div>' +
        '</div>';

      var runAuditUi = function () {
        var rep = auditDeckAccessibility();
        var host = body.querySelector('#' + PREFIX + 'auditResults');
        if (!rep.ok) {
          host.innerHTML = '<div class="' + PREFIX + 'issue ' + PREFIX + 'issueWarn">Open a slide deck in Slide Studio to run the accessibility audit.</div>';
          return;
        }
        var header = '<div class="' + PREFIX + 'row" style="font-size:14px;font-weight:700;">' +
          '<span>Score: ' + rep.score + '/100</span>' +
          '<span>&bull; Slides: ' + rep.slideCount + '</span>' +
          '<span>&bull; Contrast: ' + rep.summary.contrast + '</span>' +
          '<span>&bull; Tiny Fonts: ' + rep.summary.fontSize + '</span>' +
          '<span>&bull; Overlaps: ' + rep.summary.overlap + '</span>' +
          '<span>&bull; Missing Alt: ' + rep.summary.alt + '</span>' +
          '<span>&bull; Dense (&gt;90w): ' + rep.summary.dense + '</span>' +
        '</div>';
        if (!rep.issues.length) {
          host.innerHTML = header + '<div class="' + PREFIX + 'issue" style="border-left:4px solid #16a34a;">All slides pass WCAG AA/AAA contrast, font-size, overlap, alt-text, and density checks.</div>';
          return;
        }
        host.innerHTML = header + rep.issues.slice(0, 60).map(function (iss) {
          var cls = iss.severity === 'error' ? 'issueErr' : (iss.severity === 'warn' ? 'issueWarn' : 'issueInfo');
          return '<div class="' + PREFIX + 'issue ' + PREFIX + cls + '"><span>' + escHtml(iss.message) + '</span></div>';
        }).join('');
      };

      body.querySelector('#' + PREFIX + 'btnRunAudit').addEventListener('click', runAuditUi);
      body.querySelector('#' + PREFIX + 'btnFixContrast').addEventListener('click', function () { var r = autoFixAccessibility('contrast'); toast(r.ok ? 'Fixed ' + r.fixed + ' contrast issue(s).' : r.error); runAuditUi(); });
      body.querySelector('#' + PREFIX + 'btnFixFont').addEventListener('click', function () { var r = autoFixAccessibility('fontSize'); toast(r.ok ? 'Fixed ' + r.fixed + ' tiny font(s).' : r.error); runAuditUi(); });
      body.querySelector('#' + PREFIX + 'btnFixAlt').addEventListener('click', function () { var r = autoFixAccessibility('alt'); toast(r.ok ? 'Added ' + r.fixed + ' alt text(s).' : r.error); runAuditUi(); });
      body.querySelector('#' + PREFIX + 'btnFixAll').addEventListener('click', function () { var r = autoFixAccessibility('all'); toast(r.ok ? 'Auto-fixed ' + r.fixed + ' issue(s).' : r.error); runAuditUi(); });
      runAuditUi();
      return;
    }

    if (tabId === 'widgets') {
      var tools = [
        { id: 'align-left', label: '1. Align All Left' },
        { id: 'align-center-h', label: '2. Align All Center-H' },
        { id: 'align-right', label: '3. Align All Right' },
        { id: 'distribute-h', label: '4. Distribute Horizontally' },
        { id: 'distribute-v', label: '5. Distribute Vertically' },
        { id: 'snap-grid', label: '6. Snap to 10px Grid' },
        { id: 'widget-kpi', label: '7. Insert KPI Metric Card' },
        { id: 'widget-comparison', label: '8. Insert 2-Col Comparison' },
        { id: 'widget-chevron', label: '9. Insert 3-Step Chevron Bar' },
        { id: 'widget-quote', label: '10. Insert Quote Spotlight' },
        { id: 'widget-status-pill', label: '11. Insert Status Pill Badge' },
        { id: 'batch-slide-numbers', label: '12. Batch Slide Numbers' },
        { id: 'batch-footer', label: '13. Batch Running Footer' },
        { id: 'autofit-text', label: '14. Auto-Fit Text Boxes' },
        { id: 'duplicate-slide', label: '15. Duplicate Active Slide' }
      ];
      body.innerHTML =
        '<div class="' + PREFIX + 'card">' +
          '<div class="' + PREFIX + 'row">' +
            '<label class="' + PREFIX + 'label" style="flex:1;min-width:170px;">Status Pill Label' +
              '<select class="' + PREFIX + 'select" id="' + PREFIX + 'pillStatus">' +
                '<option value="ON TRACK">ON TRACK</option>' +
                '<option value="AT RISK">AT RISK</option>' +
                '<option value="DONE">DONE</option>' +
              '</select>' +
            '</label>' +
            '<label class="' + PREFIX + 'label" style="flex:2;min-width:240px;">Running Footer Text<input class="' + PREFIX + 'input" id="' + PREFIX + 'footerText" value="Confidential — Generated with SDS PDF Studio"></label>' +
          '</div>' +
          '<div class="' + PREFIX + 'gridWidgets">' +
            tools.map(function (t) {
              return '<button class="' + PREFIX + 'btn" data-tool="' + t.id + '" type="button" style="justify-content:flex-start;text-align:left;">' + escHtml(t.label) + '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      body.querySelectorAll('[data-tool]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tid = btn.getAttribute('data-tool');
          var opts = {
            status: body.querySelector('#' + PREFIX + 'pillStatus').value,
            text: body.querySelector('#' + PREFIX + 'footerText').value
          };
          var res = runQuickSlideTool(tid, opts);
          toast(res.ok ? (res.msg || 'Done.') : (res.error || 'Action failed.'));
        });
      });
    }
  }

  /* ===================== Modal Open / Close ===================== */
  function open(initialTab) {
    injectStyles();
    if (_modalEl) {
      if (initialTab) switchTab(initialTab);
      return;
    }
    ensureEscListener();

    var overlay = document.createElement('div');
    overlay.className = PREFIX + 'overlay';
    overlay.id = PREFIX + 'overlay';

    var tabs = [
      { id: 'chart', label: 'CSV-to-Chart' },
      { id: 'diagram', label: 'Org-Chart & Gantt' },
      { id: 'prompter', label: 'Teleprompter' },
      { id: 'brand', label: 'Brand Palette' },
      { id: 'audit', label: 'Contrast Audit' },
      { id: 'widgets', label: 'Quick Widgets (15)' }
    ];

    overlay.innerHTML =
      '<div class="' + PREFIX + 'modal" role="dialog" aria-modal="true" aria-label="Data-Driven Deck & Motion Studio">' +
        '<div class="' + PREFIX + 'hdr">' +
          '<div>' +
            '<h2 class="' + PREFIX + 'title">Data-Driven Deck &amp; Motion Studio</h2>' +
            '<div class="' + PREFIX + 'sub">Wave 5 Pack #3 &bull; 5 Engines + 15 Atomic Layout/Widget Tools &bull; 100% Offline</div>' +
          '</div>' +
          '<button class="' + PREFIX + 'btn ' + PREFIX + 'btnDark" data-close="1" type="button" aria-label="Close">Close</button>' +
        '</div>' +
        '<div class="' + PREFIX + 'tabs" role="tablist">' +
          tabs.map(function (t) {
            return '<button class="' + PREFIX + 'tab" data-tab="' + t.id + '" type="button" role="tab">' + escHtml(t.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="' + PREFIX + 'body" id="' + PREFIX + 'body"></div>' +
      '</div>';

    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay || ev.target.closest('[data-close="1"]')) { close(); return; }
      var tb = ev.target.closest('[data-tab]');
      if (tb) switchTab(tb.getAttribute('data-tab'));
    });

    _modalEl = overlay;
    document.body.appendChild(overlay);
    switchTab(initialTab || _activeTab || 'chart');
  }

  function switchTab(tabId) {
    _activeTab = tabId;
    if (!_modalEl) return;
    _modalEl.querySelectorAll('[data-tab]').forEach(function (b) {
      var active = b.getAttribute('data-tab') === tabId;
      b.classList.toggle(PREFIX + 'tabActive', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    var body = _modalEl.querySelector('#' + PREFIX + 'body');
    if (body) renderTabContent(body, tabId);
  }

  function close() {
    if (_modalEl && _modalEl.parentNode) _modalEl.parentNode.removeChild(_modalEl);
    _modalEl = null;
    releaseEscListener();
  }

  /* ===================== Command Registration ===================== */
  function registerCommand() {
    if (window.SDSCmd && typeof window.SDSCmd.register === 'function') {
      try {
        window.SDSCmd.register({
          id: CMD_ID,
          label: 'Slides: Data-Driven Deck & Motion Studio',
          category: 'Wave 5',
          module: 'slide',
          keywords: 'chart csv orgchart gantt teleprompter brand palette contrast audit align widgets',
          run: function () { open(); }
        });
      } catch (_) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerCommand, { once: true });
  } else {
    registerCommand();
  }

  window.__sdsR5SlideDataDeck = {
    __loaded: true,
    version: VERSION,
    open: open,
    close: close,
    buildChartSvg: buildChartSvg,
    buildOrgChartSvg: buildOrgChartSvg,
    buildGanttSvg: buildGanttSvg,
    auditDeckAccessibility: auditDeckAccessibility,
    applyBrandPalette: applyBrandPalette,
    runQuickSlideTool: runQuickSlideTool
  };
})();
