/*!
 * SDS PDF Studio — Universal Multi-Language Typing Mode (modules/sds-ime-transliterate.js)
 * License: MIT
 * 100% Offline, Pure-JS Phonetic Transliteration & Anu/Keymap Unicode Engine
 * Languages: te (Telugu, #1), hi, ta, kn, ml, bn, gu, mr, or, pa, ur (RTL), ar (RTL)
 */
(function () {
  'use strict';
  if (window.__sdsIme && window.__sdsIme.version === '1.0.0') return;

  const STORAGE_KEY = 'sds_ime_v1';
  const SKIP_INPUT_TYPES = new Set([
    'password', 'number', 'date', 'datetime-local', 'time', 'month', 'week',
    'email', 'url', 'tel', 'color', 'range', 'file', 'checkbox', 'radio',
    'submit', 'reset', 'button', 'hidden', 'image'
  ]);

  const LANGUAGES = [
    { code: 'te', name: 'Telugu (తెలుగు)', short: 'తె', dir: 'ltr', badge: 'అ' },
    { code: 'hi', name: 'Hindi (हिन्दी)', short: 'हि', dir: 'ltr', badge: 'अ' },
    { code: 'ta', name: 'Tamil (தமிழ்)', short: 'த', dir: 'ltr', badge: 'அ' },
    { code: 'kn', name: 'Kannada (ಕನ್ನಡ)', short: 'ಕ', dir: 'ltr', badge: 'ಅ' },
    { code: 'ml', name: 'Malayalam (മലയാളം)', short: 'മ', dir: 'ltr', badge: 'അ' },
    { code: 'bn', name: 'Bengali (বাংলা)', short: 'বা', dir: 'ltr', badge: 'অ' },
    { code: 'gu', name: 'Gujarati (ગુજરાતી)', short: 'ગુ', dir: 'ltr', badge: 'અ' },
    { code: 'mr', name: 'Marathi (मराठी)', short: 'म', dir: 'ltr', badge: 'अ' },
    { code: 'or', name: 'Odia (ଓଡ଼ିଆ)', short: 'ଓ', dir: 'ltr', badge: 'ଅ' },
    { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)', short: 'ਪੰ', dir: 'ltr', badge: 'ਅ' },
    { code: 'ur', name: 'Urdu (اردو — RTL)', short: 'اردو', dir: 'rtl', badge: 'ا' },
    { code: 'ar', name: 'Arabic (العربية — RTL)', short: 'ع', dir: 'rtl', badge: 'ع' },
  ];
  const LANG_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

  // Exact Unicode base blocks for Indic Brahmic scripts
  const INDIC_BASES = {
    hi: 0x0900, mr: 0x0900,
    bn: 0x0980,
    pa: 0x0A00,
    gu: 0x0A80,
    or: 0x0B00,
    ta: 0x0B80,
    te: 0x0C00,
    kn: 0x0C80,
    ml: 0x0D00,
  };

  // Standard offset mapping inside each 0x80 Brahmic Unicode block
  const VOWEL_OFF = {
    a: 0x05, aa: 0x06, A: 0x06,
    i: 0x07, ii: 0x08, ee: 0x08, I: 0x08,
    u: 0x09, uu: 0x0A, oo: 0x0A, U: 0x0A,
    ru: 0x0B, R: 0x0B,
    e: 0x0E, E: 0x0F, ae: 0x0E,
    ai: 0x10,
    o: 0x12, O: 0x13,
    au: 0x14, ou: 0x14,
  };
  const MATRA_OFF = {
    a: -1, // inherent vowel
    aa: 0x3E, A: 0x3E,
    i: 0x3F, ii: 0x40, ee: 0x40, I: 0x40,
    u: 0x41, uu: 0x42, oo: 0x42, U: 0x42,
    ru: 0x43, R: 0x43,
    e: 0x46, E: 0x47, ae: 0x46,
    ai: 0x48,
    o: 0x4A, O: 0x4B,
    au: 0x4C, ou: 0x4C,
  };
  const CONS_OFF = {
    k: 0x15, kh: 0x16, K: 0x16, g: 0x17, gh: 0x18, G: 0x18, ng: 0x19,
    ch: 0x1A, c: 0x1A, chh: 0x1B, C: 0x1B, j: 0x1C, jh: 0x1D, J: 0x1D, ny: 0x1E,
    T: 0x1F, Th: 0x20, D: 0x21, Dh: 0x22, N: 0x23,
    t: 0x24, th: 0x25, d: 0x26, dh: 0x27, n: 0x28,
    p: 0x2A, ph: 0x2B, f: 0x2B, b: 0x2C, bh: 0x2D, B: 0x2D, m: 0x2E,
    y: 0x2F, r: 0x30, l: 0x32, L: 0x33, v: 0x35, w: 0x35,
    sh: 0x36, Sh: 0x37, shh: 0x37, S: 0x37, s: 0x38, h: 0x39,
    z: 0x1C, q: 0x15, x: 0x15,
  };

  // Fallback offsets for scripts that omit short e/o or aspirated consonants
  const SCRIPTS_NO_SHORT_EO = new Set(['hi', 'mr', 'bn', 'gu', 'or', 'pa']);
  const TAMIL_CONS_FALLBACK = {
    kh: 0x15, K: 0x15, g: 0x15, gh: 0x15, G: 0x15,
    chh: 0x1A, C: 0x1A, jh: 0x1C, J: 0x1C,
    Th: 0x1F, D: 0x1F, Dh: 0x1F,
    th: 0x24, d: 0x24, dh: 0x24,
    ph: 0x2A, f: 0x2A, b: 0x2A, bh: 0x2A, B: 0x2A,
    sh: 0x36, Sh: 0x37, shh: 0x37, S: 0x37,
  };

  // High-frequency phonetic word overrides for natural output
  const WORD_OVERRIDES = {
    te: {
      namaskaram: 'నమస్కారం',
      telugu: 'తెలుగు',
      bharat: 'భారత్',
      bharatham: 'భారతం',
      hyderabad: 'హైదరాబాద్',
      vijayawada: 'విజయవాడ',
      guntur: 'గుంటూరు',
      andhra: 'ఆంధ్ర',
      dhanyavadalu: 'ధన్యవాదాలు',
      svagatam: 'స్వాగతం',
      swagatam: 'స్వాగతం',
    },
    hi: {
      namaste: 'नमस्ते',
      namaskaram: 'नमस्कारम',
      hindi: 'हिन्दी',
      bharat: 'भारत',
      dhanyavad: 'धन्यवाद',
    },
    ta: {
      vanakkam: 'வணக்கம்',
      tamil: 'தமிழ்',
    },
    kn: {
      namaskara: 'ನಮಸ್ಕಾರ',
      kannada: 'ಕನ್ನಡ',
    },
    ml: {
      namaskaram: 'നമസ്കാരം',
      malayalam: 'മലയാളം',
    },
    bn: {
      namaskar: 'নমস্কার',
      bangla: 'বাংলা',
    },
    ur: {
      salam: 'سلام',
      assalam: 'السلام',
      shukriya: 'شکریہ',
      urdu: 'اردو',
    },
    ar: {
      salam: 'سلام',
      marhaba: 'مرحبا',
      shukran: 'شكرا',
      arabi: 'عربي',
    },
  };

  // Arabic/Urdu phonetic table
  const ARABIC_TOKENS = {
    kh: 'خ', gh: 'غ', sh: 'ش', ch: 'چ', th: 'ث', dh: 'ذ', ph: 'ف', zh: 'ژ',
    a: 'ا', aa: 'آ', A: 'آ', i: 'ی', e: 'ے', u: 'و', o: 'و',
    b: 'ب', p: 'پ', t: 'ت', T: 'ٹ', j: 'ج', h: 'ح', H: 'ہ',
    d: 'د', D: 'ڈ', r: 'ر', R: 'ڑ', z: 'ز', s: 'س', S: 'ص',
    f: 'ف', q: 'ق', k: 'ک', g: 'گ', l: 'ل', m: 'م', n: 'ن', N: 'ں',
    w: 'و', v: 'و', y: 'ی',
  };
  const ARABIC_PURE = {
    kh: 'خ', gh: 'غ', sh: 'ش', th: 'ث', dh: 'ذ',
    a: 'ا', aa: 'آ', A: 'آ', i: 'ي', e: 'ي', u: 'و', o: 'و',
    b: 'ب', p: 'ب', t: 'ت', T: 'ط', j: 'ج', h: 'ح', H: 'ه',
    d: 'د', D: 'ض', r: 'ر', R: 'ر', z: 'ز', s: 'س', S: 'ص',
    f: 'ف', q: 'ق', k: 'ك', g: 'غ', l: 'ل', m: 'م', n: 'ن',
    w: 'و', v: 'و', y: 'ي',
  };

  // Anu-style direct keymap -> Telugu Unicode (no proprietary Anu fonts needed!)
  const ANU_TO_TELUGU = {
    'a': 'అ', 'A': 'ఆ', 'i': 'ఇ', 'I': 'ఈ', 'u': 'ఉ', 'U': 'ఊ',
    'e': 'ఎ', 'E': 'ఏ', 'o': 'ఒ', 'O': 'ఓ', 'R': 'ఋ',
    'k': 'క', 'K': 'ఖ', 'g': 'గ', 'G': 'ఘ',
    'c': 'చ', 'C': 'ఛ', 'j': 'జ', 'J': 'ఝ',
    'T': 'ట', 'D': 'డ', 'N': 'ణ',
    't': 'త', 'd': 'ద', 'n': 'న',
    'p': 'ప', 'P': 'ఫ', 'b': 'బ', 'B': 'భ', 'm': 'మ',
    'y': 'య', 'r': 'ర', 'l': 'ల', 'L': 'ళ', 'v': 'వ', 'w': 'వ',
    's': 'స', 'S': 'శ', 'h': 'హ', 'x': 'ష', 'z': 'జ',
    'f': '్', 'q': 'ా', 'Q': 'ి', 'W': 'ీ', 'F': 'ు', 'V': 'ూ',
    'M': 'ం', 'H': 'ః', 'Y': 'ై', 'X': 'ౌ', 'Z': 'ె',
  };
  const TELUGU_TO_ANU = {};
  Object.keys(ANU_TO_TELUGU).forEach((k) => {
    const v = ANU_TO_TELUGU[k];
    if (!TELUGU_TO_ANU[v]) TELUGU_TO_ANU[v] = k;
  });

  function ch(base, off) {
    return String.fromCodePoint(base + off);
  }

  function resolveVowel(lang, tok) {
    const base = INDIC_BASES[lang];
    let off = VOWEL_OFF[tok];
    if (off == null) return '';
    if (SCRIPTS_NO_SHORT_EO.has(lang)) {
      if (off === 0x0E) off = 0x0F;
      if (off === 0x12) off = 0x13;
    }
    return ch(base, off);
  }

  function resolveMatra(lang, tok) {
    const base = INDIC_BASES[lang];
    let off = MATRA_OFF[tok];
    if (off === undefined) return null;
    if (off === -1) return '';
    if (SCRIPTS_NO_SHORT_EO.has(lang)) {
      if (off === 0x46) off = 0x47;
      if (off === 0x4A) off = 0x4B;
    }
    return ch(base, off);
  }

  function resolveCons(lang, tok) {
    const base = INDIC_BASES[lang];
    if (tok === 'ksh') return ch(base, 0x15) + ch(base, 0x4D) + ch(base, 0x37);
    if (tok === 'gya' || tok === 'jny') return ch(base, 0x1C) + ch(base, 0x4D) + ch(base, 0x1E);
    let off = CONS_OFF[tok];
    if (off == null) return null;
    if (lang === 'ta' && TAMIL_CONS_FALLBACK[tok] !== undefined) {
      off = TAMIL_CONS_FALLBACK[tok];
    }
    return ch(base, off);
  }

  const VOWEL_KEYS = Object.keys(VOWEL_OFF).sort((a, b) => b.length - a.length);
  const CONS_KEYS = [...Object.keys(CONS_OFF), 'ksh', 'jny'].sort((a, b) => b.length - a.length);

  function matchPrefix(str, pos, keys) {
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (str.startsWith(k, pos)) return k;
    }
    return null;
  }

  function transliterateIndicWord(word, lang) {
    const ov = WORD_OVERRIDES[lang] && WORD_OVERRIDES[lang][word.toLowerCase()];
    if (ov) return ov;
    const base = INDIC_BASES[lang];
    if (!base) return word;
    const virama = ch(base, 0x4D);
    const anusvara = ch(base, 0x02);
    const visarga = ch(base, 0x03);

    let out = '';
    let i = 0;
    let prevCons = false;

    while (i < word.length) {
      const c = word[i];
      if (c === 'M') { out += anusvara; prevCons = false; i++; continue; }
      if (c === 'H') { out += visarga; prevCons = false; i++; continue; }

      // Special case: word-final 'm' or 'm' followed by consonant in Telugu/Indic -> anusvara
      if ((c === 'm' || c === 'M') && i > 0) {
        const nextCh = word[i + 1];
        const isEnd = i === word.length - 1;
        const nextIsVowel = nextCh && 'aeiouAEIOU'.includes(nextCh);
        if (isEnd && !prevCons) {
          out += anusvara;
          i++;
          continue;
        }
        if (!isEnd && !nextIsVowel && prevCons === false && (lang === 'te' || lang === 'kn')) {
          // keep consonant m before virama only when starting syllable
        }
      }

      const vTok = matchPrefix(word, i, VOWEL_KEYS);
      const cTok = matchPrefix(word, i, CONS_KEYS);

      // Prefer consonant tokens over single vowel if longer consonant matches
      if (cTok && (!vTok || cTok.length >= vTok.length)) {
        const glyph = resolveCons(lang, cTok);
        if (prevCons) out += virama;
        out += glyph;
        prevCons = true;
        i += cTok.length;
        continue;
      }

      if (vTok) {
        if (prevCons) {
          out += resolveMatra(lang, vTok);
          prevCons = false;
        } else {
          out += resolveVowel(lang, vTok);
          prevCons = false;
        }
        i += vTok.length;
        continue;
      }

      // Non-mapped char
      out += c;
      prevCons = false;
      i++;
    }
    return out;
  }

  function transliterateArabicWord(word, lang) {
    const ov = WORD_OVERRIDES[lang] && WORD_OVERRIDES[lang][word.toLowerCase()];
    if (ov) return ov;
    const table = lang === 'ar' ? ARABIC_PURE : ARABIC_TOKENS;
    const keys = Object.keys(table).sort((a, b) => b.length - a.length);
    let out = '';
    let i = 0;
    while (i < word.length) {
      const k = matchPrefix(word, i, keys);
      if (k) { out += table[k]; i += k.length; }
      else { out += word[i]; i++; }
    }
    return out;
  }

  function anuToUnicode(str, lang) {
    if (!str) return '';
    if (lang && lang !== 'te') return transliterate(str, lang, 'phonetic');
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      out += Object.prototype.hasOwnProperty.call(ANU_TO_TELUGU, c) ? ANU_TO_TELUGU[c] : c;
    }
    return out;
  }

  function unicodeToAnu(str) {
    if (!str) return '';
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      out += Object.prototype.hasOwnProperty.call(TELUGU_TO_ANU, c) ? TELUGU_TO_ANU[c] : c;
    }
    return out;
  }

  function transliterate(text, lang, mode) {
    const targetLang = lang || state.lang || 'te';
    const targetMode = mode || state.mode || 'phonetic';
    if (!text || targetMode === 'off') return text;
    if (targetMode === 'anu') return anuToUnicode(text, targetLang);
    // Split on non-ASCII-letter boundaries so punctuation/spaces/numbers stay intact
    return String(text).replace(/[A-Za-z]+/g, (word) => {
      if (targetLang === 'ur' || targetLang === 'ar') return transliterateArabicWord(word, targetLang);
      return transliterateIndicWord(word, targetLang);
    });
  }

  // Persistent state
  const state = {
    mode: 'off', // 'off' | 'phonetic' | 'anu'
    lang: 'te',
    buffer: '',
    lastOutput: '',
    lastTarget: null,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (saved.mode === 'phonetic' || saved.mode === 'anu' || saved.mode === 'off') state.mode = saved.mode;
    if (saved.lang && LANG_MAP[saved.lang]) state.lang = saved.lang;
  } catch (_) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: state.mode, lang: state.lang })); } catch (_) {}
  }

  function isEligibleTarget(el) {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.id === 'sdsImeModeSelect' || el.id === 'sdsImeLangSelect') return false;
    if (el.getAttribute && el.getAttribute('data-sds-code-editor') === 'true') return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      const type = String(el.type || 'text').toLowerCase();
      return !SKIP_INPUT_TYPES.has(type);
    }
    if (el.isContentEditable) return true;
    return false;
  }

  function applyDirection(el) {
    if (!el || !el.setAttribute) return;
    const info = LANG_MAP[state.lang];
    if (state.mode !== 'off' && info && info.dir === 'rtl') {
      if (!el.hasAttribute('data-sds-orig-dir')) el.setAttribute('data-sds-orig-dir', el.getAttribute('dir') || '');
      el.setAttribute('dir', 'auto');
    } else if (el.hasAttribute('data-sds-orig-dir')) {
      const orig = el.getAttribute('data-sds-orig-dir');
      if (orig) el.setAttribute('dir', orig);
      else el.removeAttribute('dir');
      el.removeAttribute('data-sds-orig-dir');
    }
  }

  function replaceCharsBeforeCaret(el, count, replacement) {
    if (!el) return;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      const start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      const from = Math.max(0, start - count);
      try {
        el.setSelectionRange(from, start);
        if (document.execCommand && document.execCommand('insertText', false, replacement)) {
          el.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
      } catch (_) {}
      const before = el.value.slice(0, from);
      const after = el.value.slice(start);
      el.value = before + replacement + after;
      const caret = before.length + replacement.length;
      try { el.setSelectionRange(caret, caret); } catch (_) {}
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    if (el.isContentEditable) {
      const sel = window.getSelection && window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      if (range.collapsed && count > 0 && range.startContainer.nodeType === 3) {
        const from = Math.max(0, range.startOffset - count);
        range.setStart(range.startContainer, from);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (document.execCommand && document.execCommand('insertText', false, replacement)) {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      range.deleteContents();
      const node = document.createTextNode(replacement);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function commitBuffer(el) {
    if (state.buffer && state.lastTarget === el && state.mode === 'phonetic') {
      const converted = transliterate(state.buffer, state.lang, 'phonetic');
      if (converted !== state.lastOutput) {
        replaceCharsBeforeCaret(el, state.lastOutput.length, converted);
      }
    }
    state.buffer = '';
    state.lastOutput = '';
  }

  function onKeyDown(e) {
    if (state.mode === 'off') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const el = e.target;
    if (!isEligibleTarget(el)) return;

    applyDirection(el);

    if (e.key === 'Backspace') {
      if (state.buffer && state.lastTarget === el && state.mode === 'phonetic') {
        e.preventDefault();
        state.buffer = state.buffer.slice(0, -1);
        const nextOut = state.buffer ? transliterate(state.buffer, state.lang, 'phonetic') : '';
        replaceCharsBeforeCaret(el, state.lastOutput.length, nextOut);
        state.lastOutput = nextOut;
        updateStatusUi();
      }
      return;
    }

    if (e.key.length !== 1 || !/[A-Za-z]/.test(e.key)) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Tab' || /^[.,!?;:()\[\]{}\/\\-]$/.test(e.key)) {
        commitBuffer(el);
      }
      return;
    }

    if (state.mode === 'anu') {
      const mapped = anuToUnicode(e.key, state.lang);
      if (mapped !== e.key) {
        e.preventDefault();
        replaceCharsBeforeCaret(el, 0, mapped);
        state.lastOutput = mapped;
        state.lastTarget = el;
        updateStatusUi();
      }
      return;
    }

    // Live phonetic transliteration at caret
    e.preventDefault();
    if (state.lastTarget !== el) {
      state.buffer = '';
      state.lastOutput = '';
      state.lastTarget = el;
    }
    state.buffer += e.key;
    const converted = transliterate(state.buffer, state.lang, 'phonetic');
    replaceCharsBeforeCaret(el, state.lastOutput.length, converted);
    state.lastOutput = converted;
    updateStatusUi();
  }

  function convertSelection(direction) {
    const el = state.lastTarget && document.body.contains(state.lastTarget) ? state.lastTarget : document.activeElement;
    if (!el || !isEligibleTarget(el)) return { ok: false, reason: 'Focus any editable field first.' };
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      const s = typeof el.selectionStart === 'number' ? el.selectionStart : 0;
      const e = typeof el.selectionEnd === 'number' ? el.selectionEnd : 0;
      const useSel = e > s;
      const src = useSel ? el.value.slice(s, e) : el.value;
      const out = direction === 'uni2anu'
        ? unicodeToAnu(src)
        : (direction === 'anu2uni' ? anuToUnicode(src, state.lang) : transliterate(src, state.lang, state.mode === 'off' ? 'phonetic' : state.mode));
      if (useSel) {
        el.setSelectionRange(s, e);
        replaceCharsBeforeCaret(el, 0, out);
      } else {
        el.value = out;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      state.lastOutput = out;
      updateStatusUi();
      return { ok: true, output: out };
    }
    if (el.isContentEditable) {
      const sel = window.getSelection && window.getSelection();
      const src = (sel && sel.toString()) || el.innerText || '';
      const out = direction === 'uni2anu'
        ? unicodeToAnu(src)
        : (direction === 'anu2uni' ? anuToUnicode(src, state.lang) : transliterate(src, state.lang, state.mode === 'off' ? 'phonetic' : state.mode));
      if (sel && sel.toString()) {
        replaceCharsBeforeCaret(el, 0, out);
      } else {
        el.innerText = out;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      state.lastOutput = out;
      updateStatusUi();
      return { ok: true, output: out };
    }
    return { ok: false, reason: 'Unsupported target.' };
  }

  function updateToggleBtn() {
    const btn = document.getElementById('sdsImeToggleBtn');
    if (!btn) return;
    const info = LANG_MAP[state.lang] || LANGUAGES[0];
    const active = state.mode !== 'off';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.classList.toggle('bg-indigo-600', active);
    btn.classList.toggle('text-white', active);
    btn.classList.toggle('border-indigo-600', active);
    btn.title = active
      ? 'Multi-Language Typing: ' + info.name + ' (' + (state.mode === 'anu' ? 'Anu Keymap' : 'Phonetic') + ')'
      : 'Multi-Language Typing (Off)';
    const lbl = btn.querySelector('.sds-ime-lbl');
    if (lbl) lbl.textContent = active ? info.badge : 'అ/A';
  }

  function updateStatusUi() {
    updateToggleBtn();
    const st = document.getElementById('sdsImeStatus');
    if (!st) return;
    const info = LANG_MAP[state.lang] || LANGUAGES[0];
    if (state.mode === 'off') {
      st.textContent = 'Typing Mode: Off (Normal English)';
    } else {
      st.textContent = info.short + ' • ' + (state.mode === 'anu' ? 'Anu Keymap' : 'Phonetic') + (state.lastOutput ? ' • ' + state.lastOutput.slice(-16) : '');
    }
  }

  function ensurePopover() {
    let pop = document.getElementById('sdsImePopover');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'sdsImePopover';
    pop.className = 'hidden fixed z-[9999] bg-white border border-slate-200 rounded-xl shadow-xl p-3 text-slate-800';
    pop.style.cssText = 'top:54px;right:12px;width:min(300px,calc(100vw - 24px));max-height:calc(100vh - 72px);overflow-y:auto;';
    pop.innerHTML = [
      '<div class="flex items-center justify-between mb-2">',
      '  <span class="text-xs font-bold tracking-tight text-slate-900">Universal Typing Mode</span>',
      '  <button id="sdsImeCloseBtn" type="button" class="text-slate-400 hover:text-slate-700 text-sm px-1" aria-label="Close">×</button>',
      '</div>',
      '<label class="block text-[11px] font-medium text-slate-600 mb-1" for="sdsImeModeSelect">Input Mode</label>',
      '<select id="sdsImeModeSelect" class="w-full mb-2 text-xs rounded-lg border border-slate-300 px-2 py-1.5 bg-white">',
      '  <option value="off">Off (English)</option>',
      '  <option value="phonetic">Transliterate (Phonetic)</option>',
      '  <option value="anu">Anu / Keymap (Direct Unicode)</option>',
      '</select>',
      '<label class="block text-[11px] font-medium text-slate-600 mb-1" for="sdsImeLangSelect">Language (12 Scripts)</label>',
      '<select id="sdsImeLangSelect" class="w-full mb-2 text-xs rounded-lg border border-slate-300 px-2 py-1.5 bg-white">' +
        LANGUAGES.map((l) => '<option value="' + l.code + '">' + l.name + '</option>').join('') +
      '</select>',
      '<div id="sdsImeStatus" class="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2 py-1 mb-2 truncate">Typing Mode: Off</div>',
      '<div class="grid grid-cols-2 gap-1.5">',
      '  <button id="sdsImeConvertSelBtn" type="button" class="text-[11px] font-medium rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2 py-1.5">Convert Selection</button>',
      '  <button id="sdsImeAnuUnicodeBtn" type="button" class="text-[11px] font-medium rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2 py-1.5">Anu ↔ Unicode</button>',
      '</div>',
      '<p class="mt-2 text-[10px] text-slate-500 leading-snug">Offline pure-JS Unicode engine. Try <b>namaskaram</b> → నమస్కారం. Works in Word, Sheet, Slides &amp; PDF Edit Text.</p>',
    ].join('');
    document.body.appendChild(pop);

    const modeSel = pop.querySelector('#sdsImeModeSelect');
    const langSel = pop.querySelector('#sdsImeLangSelect');
    modeSel.value = state.mode;
    langSel.value = state.lang;
    modeSel.addEventListener('change', () => setMode(modeSel.value));
    langSel.addEventListener('change', () => setLang(langSel.value));
    pop.querySelector('#sdsImeCloseBtn').addEventListener('click', closePopover);
    pop.querySelector('#sdsImeConvertSelBtn').addEventListener('click', () => convertSelection('auto'));
    pop.querySelector('#sdsImeAnuUnicodeBtn').addEventListener('click', () => {
      const el = state.lastTarget || document.activeElement;
      const sample = (el && (el.value || el.innerText)) || '';
      const hasTelugu = /[\u0C00-\u0C7F]/.test(sample);
      convertSelection(hasTelugu ? 'uni2anu' : 'anu2uni');
    });
    updateStatusUi();
    return pop;
  }

  function openPopover() {
    const pop = ensurePopover();
    pop.classList.remove('hidden');
    updateStatusUi();
  }
  function closePopover() {
    const pop = document.getElementById('sdsImePopover');
    if (pop) pop.classList.add('hidden');
  }
  function togglePopover() {
    const pop = ensurePopover();
    pop.classList.toggle('hidden');
    updateStatusUi();
  }

  function setMode(mode) {
    if (mode !== 'off' && mode !== 'phonetic' && mode !== 'anu') return;
    state.mode = mode;
    state.buffer = '';
    state.lastOutput = '';
    saveState();
    const sel = document.getElementById('sdsImeModeSelect');
    if (sel) sel.value = mode;
    if (state.lastTarget) applyDirection(state.lastTarget);
    updateStatusUi();
  }

  function setLang(lang) {
    if (!LANG_MAP[lang]) return;
    state.lang = lang;
    state.buffer = '';
    state.lastOutput = '';
    saveState();
    const sel = document.getElementById('sdsImeLangSelect');
    if (sel) sel.value = lang;
    if (state.lastTarget) applyDirection(state.lastTarget);
    updateStatusUi();
  }

  function runSelfTest() {
    const checks = [];
    const assert = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail || '' });
    assert('te_namaskaram', transliterate('namaskaram', 'te', 'phonetic') === 'నమస్కారం', transliterate('namaskaram', 'te', 'phonetic'));
    assert('te_telugu', transliterate('telugu', 'te', 'phonetic') === 'తెలుగు', transliterate('telugu', 'te', 'phonetic'));
    assert('te_conjunct_kr', transliterate('krishna', 'te', 'phonetic').includes('్'), transliterate('krishna', 'te', 'phonetic'));
    assert('hi_namaste', transliterate('namaste', 'hi', 'phonetic') === 'नमस्ते', transliterate('namaste', 'hi', 'phonetic'));
    assert('ta_vanakkam', transliterate('vanakkam', 'ta', 'phonetic') === 'வணக்கம்', transliterate('vanakkam', 'ta', 'phonetic'));
    assert('kn_namaskara', transliterate('namaskara', 'kn', 'phonetic') === 'ನಮಸ್ಕಾರ', transliterate('namaskara', 'kn', 'phonetic'));
    assert('ml_namaskaram', transliterate('namaskaram', 'ml', 'phonetic') === 'നമസ്കാരം', transliterate('namaskaram', 'ml', 'phonetic'));
    assert('bn_bangla', transliterate('bangla', 'bn', 'phonetic') === 'বাংলা', transliterate('bangla', 'bn', 'phonetic'));
    assert('gu_output', /[\u0A80-\u0AFF]/.test(transliterate('kamal', 'gu', 'phonetic')), transliterate('kamal', 'gu', 'phonetic'));
    assert('mr_output', /[\u0900-\u097F]/.test(transliterate('marathi', 'mr', 'phonetic')), transliterate('marathi', 'mr', 'phonetic'));
    assert('or_output', /[\u0B00-\u0B7F]/.test(transliterate('odia', 'or', 'phonetic')), transliterate('odia', 'or', 'phonetic'));
    assert('pa_output', /[\u0A00-\u0A7F]/.test(transliterate('punjab', 'pa', 'phonetic')), transliterate('punjab', 'pa', 'phonetic'));
    assert('ur_rtl_output', /[\u0600-\u06FF]/.test(transliterate('salam', 'ur', 'phonetic')), transliterate('salam', 'ur', 'phonetic'));
    assert('ar_rtl_output', /[\u0600-\u06FF]/.test(transliterate('marhaba', 'ar', 'phonetic')), transliterate('marhaba', 'ar', 'phonetic'));
    assert('anu_roundtrip', anuToUnicode('kl', 'te') === 'కల' && unicodeToAnu('కల') === 'kl', anuToUnicode('kl', 'te'));
    assert('off_passthrough', transliterate('hello', 'te', 'off') === 'hello', 'ok');
    const fakePwd = { tagName: 'INPUT', type: 'password', disabled: false, readOnly: false };
    const fakeNum = { tagName: 'INPUT', type: 'number', disabled: false, readOnly: false };
    const fakeDate = { tagName: 'INPUT', type: 'date', disabled: false, readOnly: false };
    const fakeTxt = { tagName: 'INPUT', type: 'text', disabled: false, readOnly: false };
    assert('skip_sensitive_inputs', !isEligibleTarget(fakePwd) && !isEligibleTarget(fakeNum) && !isEligibleTarget(fakeDate) && isEligibleTarget(fakeTxt), 'ok');
    const passed = checks.filter((c) => c.ok).length;
    return { module: 'sds-ime-transliterate', version: '1.0.0', passed, total: checks.length, ok: passed === checks.length, checks };
  }

  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('focusin', (e) => {
    if (isEligibleTarget(e.target)) {
      state.lastTarget = e.target;
      applyDirection(e.target);
    }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopover();
  });

  window.__sdsIme = {
    version: '1.0.0',
    languages: LANGUAGES,
    getState: () => ({ mode: state.mode, lang: state.lang, lastOutput: state.lastOutput, buffer: state.buffer }),
    setMode,
    setLang,
    transliterate,
    anuToUnicode,
    unicodeToAnu,
    convertSelection,
    openPopover,
    closePopover,
    togglePopover,
    runSelfTest,
  };
  updateToggleBtn();
})();
